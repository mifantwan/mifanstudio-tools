import { searchField } from '../ssr/search-field.mjs';
import { invitation } from '../accounts/invitation.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { productDetails } from '../render-product.mjs';
import { brandDirectory } from '../ssr/catalog-data.mjs';
import {
  applyPageShell,
  escapeHtml,
  renderBreadcrumbs,
  resolveRelativePaths,
} from '../ssr/format.mjs';
import { itemListSchema, publicPageUrl } from '../ssr/metadata.mjs';

const asset = '../../assets/images/';
const link = (path, text) => `<a href="../pages/${path}">${text}</a>`;
const baseTrail = [
  ['Beranda', '../pages/index.html'],
  ['Katalog', '../pages/collection/index.html'],
];
const grid = items => `<div class="tc-product-grid">${items.map(p => p.html).join('\n')}</div>`;
const directory = (label, items) => `
<div class="tc-directory-tools">
${searchField('Cari ' + label)}
<output aria-live="polite">${items.length} ${label}</output></div>
<nav class="tc-directory" aria-label="Daftar ${label}" data-directory="${label}">${items.join('')}</nav>
<p data-empty hidden>Tidak ditemukan. Coba kata kunci lain atau ${link('services/titip-cari.html', 'gunakan Titip Cari')}.</p>`;

const alternatives = {
  acer: 'laptop',
  alienware: 'laptop',
  hp: 'laptop',
  nvidia: 'kartu-grafis',
  corsair: 'ram',
  sandisk: 'ssd-hdd',
  westerndigital: 'ssd-hdd',
  hyperx: 'audio',
  razer: 'aksesori',
  steelseries: 'aksesori',
};

function brandList(products) {
  return brandDirectory
    .map(([slug, name]) => ({
      slug,
      name,
      logo: `<img src="${asset}brand/logos/${slug}.svg" alt="">`,
      items: products.filter(p => p.brand === name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const assist = brand =>
  `<aside class="tc-store-help"><div><h2>Butuh bantuan mencari produk ${escapeHtml(brand)}?</h2><p>Sampaikan spesifikasi dan anggaranmu. Tim Toko Cece akan membantu mencari perangkatnya.</p></div>${link('services/titip-cari.html', 'Titip Cari →')}</aside>`;

export function writeStorefront({ start, end, products, categories, pages }) {
  function write(file, title, description, content, trail = baseTrail, extraMeta = {}) {
    const target = new URL(file, pages);
    mkdirSync(new URL('.', target), { recursive: true });
    const crumbs = [...trail, [title]];
    const main = `<main id="main-content" class="tc-store tc-container" data-product-route="../pages/products/">
  ${renderBreadcrumbs(crumbs)}
  <h1>${escapeHtml(title)}</h1>${content}</main>`;
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-storefront',
      file,
      title: title + ' · Toko Cece',
      description,
      pageType: 'CollectionPage',
      breadcrumbs: crumbs,
      ...extraMeta,
    });
    writeFileSync(target, resolveRelativePaths(shell + main + end, file));
  }

  const brands = brandList(products);
  write(
    'brands/index.html',
    'Semua merek',
    'Jelajahi daftar merek laptop, komponen PC, elektronik, dan aksesori di Toko Cece.',
    directory(
      'merek',
      brands.map(({ slug, logo, name, items }) =>
        link(
          'brands/' + slug + '.html',
          logo +
            '<strong>' +
            escapeHtml(name) +
            '</strong><small>' +
            (items.length ? items.length + ' produk' : 'Titip Cari') +
            '</small>',
        ),
      ),
    ),
  );

  for (const { slug, name, logo, items } of brands) {
    const related = products.filter(p => p.category === alternatives[slug]);
    const summary = items.length
      ? `${items.length} produk ${name} di katalog Toko Cece.`
      : `Produk ${name} belum tersedia di katalog. Gunakan layanan Titip Cari di Toko Cece.`;
    const body = items.length
      ? `<h2 class="tc-sr-only">Daftar produk ${escapeHtml(name)}</h2>` + grid(items) + assist(name)
      : assist(name) +
        (related.length ? `<h2>Alternatif dari merek lain</h2>${grid(related)}` : '');
    const brandFile = 'brands/' + slug + '.html';
    const brandListNode = items.length
      ? itemListSchema({
          url: publicPageUrl(brandFile),
          name: `Produk ${name} di Toko Cece`,
          items,
        })
      : null;
    write(
      brandFile,
      name,
      summary,
      `<div class="tc-brand-lead">${logo}<p>${items.length ? items.length + ' produk ' + escapeHtml(name) : 'Produk ' + escapeHtml(name) + ' belum tersedia di katalog.'}</p></div>${body}`,
      [...baseTrail, ['Semua merek', '../pages/brands/index.html']],
      {
        keywords: `${name}, produk ${name}, harga ${name}, Toko Cece, komputer Malang`,
        schemaNodes: brandListNode ? [brandListNode] : [],
      },
    );
  }

  write(
    'collection/categories.html',
    'Semua kategori',
    'Jelajahi semua kategori laptop, komputer, komponen PC, monitor, elektronik, audio, dan aksesori di Toko Cece.',
    directory(
      'kategori',
      categories.map(([key, label, icon]) =>
        link(
          'collection/category/' + key + '.html',
          `<img class="tc-category-art" src="${asset}icons/${icon}.svg" alt=""><strong>${label}</strong><small>${products.filter(p => p.category === key).length} produk</small>`,
        ),
      ),
    ) +
      `<aside class="tc-store-help"><div><h2>Komponen PC</h2><p>Pilih prosesor, motherboard, RAM, penyimpanan, dan kartu grafis.</p></div>${link('collection/category/index.html', 'Lihat komponen →')}</aside>`,
  );

  const lists = shoppingLists(products, categories);
  for (const [key, [title, description, content]] of Object.entries(lists)) {
    const name = key.split('/')[1];
    write(
      name + '.html',
      title,
      description,
      invitation(name) + content,
      baseTrail,
      name === 'wishlist' ? { robots: 'noindex, follow' } : {},
    );
  }
  return lists;
}

function shoppingLists(products, categories) {
  const details = productDetails(products, categories);
  const data = items =>
    `<script type="application/json" data-store-products>${JSON.stringify(items).replaceAll('<', '\\u003c')}</script>`;
  return {
    'user/compare': [
      'Bandingkan produk',
      'Bandingkan harga dan spesifikasi hingga tiga perangkat berdampingan di Toko Cece.',
      data(
        details.map(({ slug, title, category, price, specs }) => ({
          slug,
          title,
          category,
          price,
          specs,
        })),
      ) +
        `
 <p>Pilih hingga tiga produk untuk melihat perbedaan harga dan spesifikasi.</p>
 <div class="tc-compare-tools"><label>Kategori <select class="tc-select" data-kind-select><option value="">Semua kategori</option>${categories.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
 <label>Tambah produk <select class="tc-select" data-add-product></select></label><label><input type="checkbox" data-differences> Hanya perbedaan</label></div>
 <div class="tc-comparison" tabindex="0" role="region" aria-label="Perbandingan produk"><table><thead></thead><tbody></tbody></table></div>
 <p role="status"></p>
 <div class="tc-shop-actions">${link('collection/index.html', 'Lihat katalog →')}${link('wishlist.html', 'Buka favorit →')}</div>`,
    ],
    'user/wishlist': [
      'Produk favorit',
      'Simpan dan kelola daftar perangkat favoritmu di Toko Cece.',
      data(details.map(({ slug }) => ({ slug }))) +
        `
 <div class="tc-favorite-tools"><p role="status"></p>${link('collection/index.html', 'Cari produk →')}</div>
 <h2 class="tc-sr-only">Daftar produk favorit</h2>
 <div class="tc-product-grid" data-favorites>${products.map((p, i) => `<div class="tc-saved" data-slug="${details[i].slug}" hidden>${p.html}</div>`).join('')}</div>
 <div data-empty hidden><h2>Belum ada favorit</h2><p>Tekan ikon hati pada produk untuk menyimpannya di sini.</p>${link('collection/index.html', 'Jelajahi produk →')}</div>
 <div class="tc-store-help"><p>Temukan perangkat dengan harga lebih rendah.</p>${link('promotions.html', 'Lihat promo →')}</div>`,
    ],
  };
}
