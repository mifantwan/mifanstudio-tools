import { writeAdministrator } from './administrator/pages.mjs';
import { writeAccounts } from './accounts/pages.mjs';
import { writeInstall } from './install/render.mjs';
import { syncThemeSwitch } from './ssr/theme.mjs';
import { writeSystem } from './system/pages.mjs';
import { policyFooter, writePolicies } from './policies/pages.mjs';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { companyLinks, writeCompany } from './company/pages.mjs';
import { writePublications } from './journal/output.mjs';
import { feeds, journalFile } from './journal/routes.mjs';
import { journalSupport } from './journal/support.mjs';
import { linkCards, productDetails, productPage } from './render-product.mjs';
import { reviewContent } from './render-reviews.mjs';
import { servicePages, servicesPage } from './render-services.mjs';
import { writeSellerPages } from './services/seller-pages.mjs';
import { shoppingLinks, writeShopping } from './shopping/pages.mjs';
import { syncBrandLockups } from './ssr/brand.mjs';
import {
  catalogRecords,
  categories,
  homeProducts,
  partCategorySet as parts,
  renderProductCard,
} from './ssr/catalog-data.mjs';
import {
  applyPageShell,
  escapeHtml,
  renderBreadcrumbs,
  resolveRelativePaths,
} from './ssr/format.mjs';
import { writeLlmsFiles } from './ssr/llms.mjs';
import {
  defaultDescription,
  itemListSchema,
  productSchema,
  publicPageUrl,
  replaceHeadMeta,
  siteOrigin,
} from './ssr/metadata.mjs';
import { storeGuide, storeNavigation } from './storefront/navigation.mjs';
import { writeStorefront } from './storefront/pages.mjs';
import { helpLinks, writeHelp } from './support/pages.mjs';

const preview = new URL('../../preview/tokocece/', import.meta.url);
const pages = new URL('docs/pages/', preview);
const read = file => readFileSync(file, 'utf8');

for (const [file, prefix] of [
  ['index.html', 'docs/pages/'],
  ['docs/index.html', 'pages/'],
  ['docs/pages/index.html', '../pages/'],
]) {
  const url = new URL(file, preview);
  const original = read(url);
  const linked = linkCards(original, prefix).replaceAll('blogs/index.html', journalFile);
  if (linked !== original) writeFileSync(url, linked);
}

function replaceReviews(html, content) {
  return html.replace(
    /(<section class="tc-reviews tc-container"[^>]*>)[\s\S]*?<\/section>/,
    (_, open) => open + '\n  ' + content + '\n</section>',
  );
}

const guide = new URL('docs/index.html', preview);
const example = reviewContent('../assets/', {
  prefix: 'demo-',
  href: 'pages/reviews/index.html',
  limit: 4,
});
writeFileSync(
  guide,
  replaceHeadMeta(
    syncBrandLockups(storeGuide(replaceReviews(read(guide), example)), {
      assetsPrefix: '../assets/',
      headerHref: '../index.html',
    }),
    {
      file: 'docs/index.html',
      assetsPrefix: '../assets/',
      title: 'Wireframe library | Toko Cece',
      description:
        'Toko Cece design library: brand lockup, color tokens, fluid typography, flat 3D icons, elements, components, sections, and storefront page wireframes.',
      keywords:
        'Toko Cece design system, wireframe library, CSS layers, light-dark tokens, SSR components',
      locale: 'en_US',
      hreflang: 'en',
      inLanguage: 'en',
      feeds: feeds.map(feed => ({
        type: feed.type,
        title: `Jurnal Toko Cece · ${feed.label}`,
        href: `pages/${feed.file}`,
      })),
    },
  ),
);

const homeTitle = 'Toko Cece Indonesia | Komputer, Komponen PC, Elektronik & Aksesori';
const homeListNode = itemListSchema({
  url: `${siteOrigin}/`,
  name: 'Produk unggulan Toko Cece',
  items: homeProducts.map(item => ({
    ...item,
    slug: catalogRecords.find(r => r.title === item.title)?.slug,
  })),
});

const metaComponent = new URL('components/meta.html', preview);
writeFileSync(
  metaComponent,
  replaceHeadMeta(read(metaComponent).replace('<html lang="en">', '<html lang="id">'), {
    file: 'index.html',
    assetsPrefix: '../assets/',
    title: homeTitle,
    description: defaultDescription,
    feeds: feeds.map(feed => ({
      type: feed.type,
      title: `Jurnal Toko Cece · ${feed.label}`,
      href: `../docs/pages/${feed.file}`,
    })),
    schemaNodes: homeListNode ? [homeListNode] : [],
  }),
);

// Keep the same search options and head metadata in the two static homepage entry points.
for (const [file, prefix] of [
  ['index.html', 'docs/pages/'],
  ['docs/pages/index.html', '../pages/'],
]) {
  const path = new URL(file, preview);
  const html = read(path);
  const assets = file === 'index.html' ? 'assets/' : '../../assets/';
  const search = `<form class="search tc-search-field" role="search" action="${prefix}search.html">
        <img class="tc-icon" src="${assets}images/icons/search.svg" width="24" height="24" alt="">
        <input type="search" name="q" aria-label="Cari produk" placeholder="Cari perangkat…" enterkeyhint="search">
        <select class="tc-select" name="kategori" aria-label="Kategori pencarian">
          <option value="all">Semua kategori</option>
          ${categories.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}
        </select>
        <button type="submit" class="tc-button tc-button--primary">Cari <img class="tc-icon" src="${assets}images/icons/arrow.svg" width="24" height="24" alt=""></button>
      </form>`;
  const reviews = reviewContent(assets, { href: prefix + 'reviews/index.html' });
  const synced = replaceHeadMeta(syncBrandLockups(html, { assetsPrefix: assets }), {
    file: 'index.html',
    assetsPrefix: assets,
    title: homeTitle,
    description: defaultDescription,
    feeds: feeds.map(feed => ({
      type: feed.type,
      title: `Jurnal Toko Cece · ${feed.label}`,
      href: `${prefix}${feed.file}`,
    })),
    schemaNodes: homeListNode ? [homeListNode] : [],
  });
  const next = replaceReviews(
    companyLinks(
      helpLinks(
        shoppingLinks(
          storeNavigation(policyFooter(syncThemeSwitch(synced), prefix), prefix, assets),
          prefix,
        ),
        prefix,
      ),
      prefix,
    ),
    reviews,
  ).replace(
    /<(?:form|div) class="search(?: tc-search-field)?"[^>]*>[\s\S]*?<\/(?:form|div)>/,
    search,
  );
  if (next !== html) writeFileSync(path, next);
}

const home = read(new URL('index.html', pages));
const categoryURL = slug => 'collection/category/' + slug + '.html';
const icon = name =>
  '<img class="tc-icon" src="../../assets/images/icons/' + name + '.svg" alt="">';

const products = catalogRecords.map(record => ({
  ...record,
  html: renderProductCard(record, {
    assetsPrefix: '../../assets/',
    pagesPrefix: '../pages/',
  }),
}));

function categoryLink(slug, label, image) {
  const href =
    slug === 'all'
      ? 'collection/index.html'
      : slug === 'komponen-pc'
        ? 'collection/category/index.html'
        : categoryURL(slug);
  return (
    '<a data-category="' +
    slug +
    '" href="../pages/' +
    href +
    '">' +
    icon(image) +
    '<span>' +
    label +
    '</span></a>'
  );
}

const start = home
  .slice(0, home.indexOf('<main '))
  .replace('class="tc-page-home"', 'class="tc-page-catalog"')
  .replace(
    /<div class="brand(?:\s+tc-brand)?">(.*?)<\/div>/,
    '<a class="brand tc-brand" href="../pages/index.html">$1</a>',
  )
  .replace('href="#rekomendasi"', 'href="../pages/collection/index.html"')
  .replace('href="#komponen"', 'href="../pages/collection/category/index.html"')
  .replace('href="#panduan"', 'href="../pages/' + journalFile + '"');
const end = home.slice(home.indexOf('<section class="tc-brands '));

const reviewsPage =
  applyPageShell(start, {
    bodyClass: 'tc-page-reviews',
    file: 'reviews/index.html',
    title: 'Ulasan pembeli · Toko Cece',
    description:
      'Baca pengalaman pembeli laptop, komponen PC, inspeksi COD, dan rakit PC di Toko Cece.',
    pageType: 'CollectionPage',
    breadcrumbs: [['Beranda', 'index.html'], ['Ulasan pembeli']],
  }) +
  `
  <main id="main-content" class="tc-container tc-review-index">
    ${renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Ulasan pembeli']])}
    ${reviewContent('../../assets/', { all: true })}
  </main>` +
  end;
writeFileSync(
  new URL('reviews/index.html', pages),
  resolveRelativePaths(reviewsPage, 'reviews/index.html'),
);

const catalogDescriptions = {
  'search.html':
    'Cari laptop, komputer, komponen PC, monitor, elektronik, audio, dan aksesori di Toko Cece.',
  'promotions.html':
    'Bandingkan harga awal dan harga promo perangkat pilihan di katalog Toko Cece.',
  'collection/index.html':
    'Jelajahi katalog lengkap laptop, komputer, komponen PC, elektronik, dan aksesori di Toko Cece.',
  'collection/category/index.html':
    'Pilih komponen PC mulai dari prosesor, motherboard, kartu grafis, RAM, hingga SSD dan HDD di Toko Cece.',
  'collection/category/products.html':
    'Filter produk berdasarkan kategori, merek, spesifikasi, dan rentang harga di Toko Cece.',
};

const categoryFiles = new Map(
  categories.map(([slug, label]) => [categoryURL(slug), { slug, label }]),
);
for (const file of [...Object.keys(catalogDescriptions), ...categoryFiles.keys()]) {
  const category = categoryFiles.get(file);
  const isParts = file.endsWith('category/index.html');
  const promo = file === 'promotions.html';
  const searching = file === 'search.html';
  const list = products.filter(p => {
    if (category) return p.category === category.slug;
    if (promo) return Boolean(p.old);
    return !isParts || parts.has(p.category);
  });
  const title = category
    ? category.label
    : promo
      ? 'Promo pilihan'
      : searching
        ? 'Hasil pencarian'
        : isParts
          ? 'Komponen PC'
          : 'Semua produk';
  const crumbs = promo
    ? renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Promo pilihan']])
    : searching
      ? renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Hasil pencarian']])
      : isParts
        ? renderBreadcrumbs([
            ['Beranda', '../pages/index.html'],
            ['Katalog', '../pages/collection/index.html'],
            ['Komponen PC'],
          ])
        : category || file.endsWith('products.html')
          ? renderBreadcrumbs([
              ['Beranda', '../pages/index.html'],
              ['Katalog', '../pages/collection/index.html'],
              ['Semua kategori', '../pages/collection/categories.html'],
              category
                ? [category.label.replaceAll('&amp;', '&')]
                : ['Produk kategori', '', 'data-current-category'],
            ])
          : renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Semua produk']]);
  const cards = list.map(p =>
    p.html.replace(
      '<article ',
      '<article ' +
        (parts.has(p.category) ? 'data-part="true" ' : '') +
        'data-kind="' +
        p.category +
        '" data-brand="' +
        p.brand +
        '" data-price="' +
        p.price +
        '" ',
    ),
  );
  const links = [
    ['all', 'Semua produk', 'grid'],
    ['komponen-pc', 'Komponen PC', 'box'],
    ...categories,
  ];
  const markup = `
  <main id="main-content" class="tc-catalog tc-container" data-view="${promo ? 'promo' : searching ? 'search' : 'catalog'}" data-default="${category?.slug ?? (isParts ? 'komponen-pc' : 'all')}">
    ${crumbs}
${promo ? '<section class="tc-promo-banner tc-image-heading"><div><p><strong>Harga turun, pilihan lebih luas</strong></p><p>Bandingkan harga awal dan harga promo sebelum memilih perangkat.</p></div></section>' : ''}
    <nav class="tc-category-list" aria-label="Kategori produk">
      ${links
        .filter(
          ([slug]) =>
            !promo ||
            slug === 'all' ||
            list.some(p => (slug === 'komponen-pc' ? parts.has(p.category) : p.category === slug)),
        )
        .map(args =>
          promo || searching
            ? categoryLink(...args).replace(
                /href="[^"]+"/,
                'href="../pages/' + file + '?kategori=' + args[0] + '"',
              )
            : categoryLink(...args),
        )
        .join('\n      ')}
    </nav>
    <div class="tc-catalog-tools">
      <button type="button" class="tc-button tc-open-filters" aria-haspopup="dialog" aria-controls="catalog-filters" aria-expanded="false">Filter</button>
      <form role="search" class="tc-catalog-search tc-search-field">
        ${icon('search')}
        <input type="search" name="q" enterkeyhint="search" aria-label="Cari produk" placeholder="Cari produk…">
        <button type="submit" class="tc-button tc-button--primary">Cari</button>
      </form>
    </div>
    <div class="tc-catalog-layout">
      <aside class="tc-filter-rail" aria-label="Filter produk">
        <form class="tc-filters" id="product-filters">
          <div class="tc-filter-heading"><h2>Filter</h2><button type="reset">Atur ulang</button></div>
          <details open>
            <summary>Harga (Rp)<span></span></summary>
            ${[
              ['min', 'Harga minimum', '0'],
              ['max', 'Harga maksimum', 'Tanpa batas'],
            ]
              .map(
                ([key, label, hint]) => `<div class="tc-range">
              <label>${label}<span class="tc-currency"><span>Rp</span><input name="${key}" data-amount inputmode="numeric" autocomplete="off" maxlength="19" placeholder="${hint}" data-error="error-${key}" aria-describedby="error-${key}"></span></label>
              <span class="tc-field-error" id="error-${key}" aria-live="polite"></span>
            </div>`,
              )
              .join('')}
          </details>
          <div data-facets></div>
        </form>
      </aside>
      <section class="tc-results" aria-labelledby="catalog-title">
        <div class="tc-results-head">
          <div><h1 id="catalog-title">${title}</h1><span role="status">${cards.length} produk</span></div>
          <select class="tc-select" aria-label="Urutkan produk">
            <option value="default">Rekomendasi</option>
            <option value="low">Harga terendah</option>
            <option value="high">Harga tertinggi</option>
            <option value="name">Nama A–Z</option>
          </select>
        </div>
        <h2 class="tc-sr-only">Daftar produk</h2>
        <div class="tc-product-grid" id="catalog-products">
          ${cards.join('\n          ')}
        </div>
        <button type="button" class="tc-button tc-button--outline tc-load-more" aria-controls="catalog-products" hidden>Muat lebih banyak</button>
        <div class="tc-no-results" hidden><h2>Produk tidak ditemukan</h2><p>Belum ketemu perangkat yang kamu cari? Coba hapus filter atau minta tim mencarikan lewat Titip Cari.</p><div class="tc-no-results-actions"><button type="button" class="tc-button tc-button--outline">Hapus pencarian dan filter</button><a class="tc-button tc-button--primary" href="../pages/services/titip-cari.html">Gunakan Titip Cari →</a></div></div>
      </section>
    </div>
    <dialog class="tc-mobile-drawer tc-filter-drawer" id="catalog-filters" aria-label="Filter produk">
      <div class="tc-mobile-top"><strong>Filter produk</strong><button type="button" class="tc-close" data-dialog-close aria-label="Tutup filter">×</button></div>
      <div class="tc-mobile-body"></div>
      <div class="tc-mobile-foot"><button type="submit" class="tc-button tc-button--primary tc-filter-apply" form="product-filters">Lihat hasil</button></div>
    </dialog>
  </main>
`;
  const cleanTitle = title.replaceAll('&amp;', '&');
  const legacyCatalog = file.endsWith('products.html');
  const canonical = legacyCatalog ? publicPageUrl('collection/index.html') : publicPageUrl(file);
  const crumbTrail = promo
    ? [['Beranda', 'index.html'], ['Promo pilihan']]
    : searching
      ? [['Beranda', 'index.html'], ['Hasil pencarian']]
      : isParts
        ? [['Beranda', 'index.html'], ['Katalog', 'collection/index.html'], ['Komponen PC']]
        : category || legacyCatalog
          ? [
              ['Beranda', 'index.html'],
              ['Katalog', 'collection/index.html'],
              ['Semua kategori', 'collection/categories.html'],
              [category ? cleanTitle : 'Produk kategori'],
            ]
          : [['Beranda', 'index.html'], ['Semua produk']];
  const catalogListNode = !searching
    ? itemListSchema({
        url: canonical,
        name: `${cleanTitle} · Toko Cece`,
        items: list,
      })
    : null;
  const shell = applyPageShell(start, {
    bodyClass: 'tc-page-catalog',
    file,
    canonical,
    title: cleanTitle + ' · Toko Cece',
    description: category
      ? 'Jelajahi pilihan ' + cleanTitle + ' di Toko Cece.'
      : catalogDescriptions[file],
    keywords: `${cleanTitle}, katalog Toko Cece, harga ${cleanTitle.toLowerCase()}, komputer Malang, belanja perangkat Indonesia`,
    robots: searching || legacyCatalog ? 'noindex, follow' : '',
    pageType: searching ? 'SearchResultsPage' : 'CollectionPage',
    breadcrumbs: crumbTrail,
    schemaNodes: catalogListNode ? [catalogListNode] : [],
  });
  writeFileSync(new URL(file, pages), resolveRelativePaths(shell + markup + end, file));
}

const lists = writeStorefront({ start, end, products, categories, pages });

mkdirSync(new URL('products/', pages), { recursive: true });
const details = productDetails(products, categories);
function writeProduct(file, item, legacy = false) {
  const canonicalFile = 'products/' + item.slug + '.html';
  const url = publicPageUrl(canonicalFile);
  const node = productSchema({ item, url });
  const availability = /^prapesan\b/i.test(item.badge || '') ? 'preorder' : 'in stock';
  const shell = applyPageShell(start, {
    bodyClass: 'tc-page-product',
    file: canonicalFile,
    canonical: url,
    title: item.title + ' · Toko Cece',
    description: item.description,
    keywords: `${item.title}, ${item.brand}, ${item.group}, ${item.spec}, harga ${item.title}, Toko Cece`,
    robots: legacy ? 'noindex, follow' : '',
    ogType: 'product',
    ogExtra: [
      ['product:brand', item.brand],
      ['product:price:amount', item.price],
      ['product:price:currency', 'IDR'],
      ['product:availability', availability],
      ['product:condition', 'new'],
    ],
    pageType: 'ItemPage',
    breadcrumbs: [
      ['Beranda', 'index.html'],
      ['Katalog', 'collection/index.html'],
      [item.group, 'collection/category/' + item.category + '.html'],
      [item.title],
    ],
    mainEntityId: node['@id'],
    schemaNodes: [node],
  });
  const aliases = legacy ? details.map(product => product.slug) : [];
  writeFileSync(
    new URL(file, pages),
    resolveRelativePaths(shell + productPage(item, products, aliases) + end, file),
  );
}
writeProduct('product.html', details[0], true);
for (const item of details) writeProduct('products/' + item.slug + '.html', item);

const samples = [
  ['Product categories', categories.map(([slug, label]) => [categoryURL(slug), label])],
  [
    'Product samples',
    details.map(item => ['products/' + item.slug + '.html', escapeHtml(item.title)]),
  ],
]
  .map(
    ([title, links]) =>
      `<details><summary>${title} (${links.length})</summary><ul>${links
        .map(
          ([file, label]) =>
            `<li><a href="pages/${file}" target="_blank" rel="noopener">${label} <span>↗</span></a></li>`,
        )
        .join('')}</ul></details>`,
  )
  .join('');
writeFileSync(
  guide,
  read(guide).replace(
    /(<h3>Storefront<\/h3>\s*<ul>[\s\S]*?<\/ul>)(?:\s*<div data-catalog-samples>[\s\S]*?<\/div>)?/,
    '$1\n        <div data-catalog-samples>' + samples + '</div>',
  ),
);

writeFileSync(new URL('services/index.html', pages), servicesPage(start, end));

for (const [id, html] of servicePages(start, end)) {
  writeFileSync(new URL('services/' + id + '.html', pages), html);
}
writeSellerPages({ start, end, pages, guide, read });

const support = journalSupport(products, categories);
writePublications({ pages, guide, start, end, support });

writeShopping({ start, end, pages, guide, read });

writeHelp({ start, end, pages, guide, read });

writeCompany({ start, end, pages, guide, read });
writePolicies({ start, end, pages, guide, read });
writeSystem({ start, end, pages, guide, read });

writeAccounts({ start, end, products, pages, guide, read, lists });
writeAdministrator(pages, { guide, read, lists });
await writeInstall({ guide, read });
const releaseDir = process.argv.includes('--preview-only')
  ? null
  : new URL('../../dists/tokocece/', import.meta.url);
const faviconSrc = new URL('./images/brand/favicon.ico', import.meta.url);
copyFileSync(faviconSrc, new URL('favicon.ico', preview));
if (releaseDir && existsSync(releaseDir)) {
  copyFileSync(faviconSrc, new URL('favicon.ico', releaseDir));
}
writeLlmsFiles({
  preview,
  release: releaseDir,
  details,
});
