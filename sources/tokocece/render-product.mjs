import { savedPrompt } from './accounts/invitation.mjs';
import { relatedProducts } from './ssr/product-extras.mjs';
import { categoryComments } from './ssr/product-fixtures.mjs';
import { productInfo } from './product-info.mjs';
import { reviewContent } from './render-reviews.mjs';
import { statusTone } from './ssr/catalog-data.mjs';
import { escapeHtml, formatRupiah, renderBreadcrumbs, slugify } from './ssr/format.mjs';

const photos = [1, 2, 3, 4, 5];
// Product finishes and their swatch colors. Replace with CMS variant data.
const finishes = [
  ['Space Gray', '#88898d'],
  ['Silver', '#dedfe1'],
  ['Gold', '#e6c5ae'],
];

export function linkCards(html, prefix) {
  return html.replace(
    /(<(?:article class="tc-product-card"|li class="tc-cart-suggestion")[^>]*>)([\s\S]*?)(?=<\/(?:article|li)>)/g,
    (match, tag, body) => {
      const title = body.match(/<h[34]>(.*?)<\/h[34]>/)?.[1];
      if (!title) return match;
      const itemSlug = slugify(title);
      const safeTitle = escapeHtml(title);
      const link = `<a class="tc-product-link" href="${prefix}products/${itemSlug}.html" aria-label="Lihat ${safeTitle}"></a>`;
      if (tag.startsWith('<article')) {
        const buttons = ['favorite', 'compare']
          .map(
            key =>
              `<button type="button" data-list-action="${key}" data-item="${itemSlug}" aria-pressed="false" aria-label="${key === 'favorite' ? 'Favorit' : 'Bandingkan'} · ${safeTitle}"></button>`,
          )
          .join('');
        body = body
          .replace(
            /<div class="placeholder"[^>]*>.*?<\/div>/,
            `<div class="placeholder"><span class="tc-card-tools">${buttons}</span></div>`,
          )
          .replace(/<span class="status"[^>]*>(.*?)<\/span>/, (_, label) => {
            const tone = statusTone(label.trim());
            return `<span class="status"${tone ? ` data-status="${tone}"` : ''}>${label}</span>`;
          });
      }
      return tag + body.replace(/<a class="tc-product-link".*?<\/a>/g, '') + link;
    },
  );
}

function gallery(large) {
  const slides = photos.map(n =>
    large
      ? `<div role="img" aria-label="Foto ${n}">0${n}</div>`
      : `<button type="button" aria-haspopup="dialog" aria-controls="photo-popup" aria-label="Perbesar foto ${n}">0${n}</button>`,
  );
  return `<div class="tc-gallery">
    <div class="tc-stage">
      <div class="tc-slides">${slides.join('')}</div>
      <button type="button" data-step="-1" aria-label="Foto sebelumnya">‹</button>
      <button type="button" data-step="1" aria-label="Foto berikutnya">›</button>
      <span class="tc-photo-group" data-photo-group></span>
      <output aria-label="Posisi foto">1 / ${photos.length}</output>
    </div>
    <div class="tc-thumbs">${photos.map(n => `<button type="button" data-photo="${n - 1}" aria-label="Lihat foto ${n}" aria-pressed="${n === 1}">0${n}</button>`).join('')}</div>
  </div>`;
}

function variant(label, name, choices) {
  const options = choices.map(([title, extra], i) => {
    const delta = extra ? (extra > 0 ? '+' : '−') + formatRupiah(Math.abs(extra)) : 'Harga dasar';
    return `<label><input type="radio" name="options[${name}]" value="${escapeHtml(title)}" data-extra="${extra}"${i ? '' : ' checked'}>
      <span>${escapeHtml(title)}<small>${escapeHtml(delta)}</small></span></label>`;
  });
  return `<fieldset><legend>${escapeHtml(label)}</legend><div class="tc-option-list">${options.join('')}</div></fieldset>`;
}

function hardwareOptions(slug) {
  if (slug !== 'macbook-air-m1') return '';
  return `${variant('RAM', 'ram', [
    ['8 GB', 0],
    ['16 GB', 1500000],
  ])}
          ${variant('Penyimpanan SSD', 'storage', [
            ['256 GB', 0],
            ['512 GB', 1000000],
            ['1 TB', 2500000],
            ['2 TB', 4500000],
          ])}
          <div class="tc-display-size"><strong>Ukuran layar</strong><span data-display>13,3 inci</span></div>
          <fieldset><legend>Warna</legend>
            <div class="tc-option-list tc-finishes">
              ${finishes
                .map(
                  ([color, swatch], i) => `<label>
                <input type="radio" name="options[color]" value="${escapeHtml(color)}" data-extra="0"${i ? '' : ' checked'}>
                <span class="tc-swatch" style="--tc-finish:${swatch}" aria-hidden="true"></span>${escapeHtml(color)}
              </label>`,
                )
                .join('')}
            </div>
          </fieldset>`;
}

function sellingPlan() {
  return `<fieldset class="tc-plan"><legend>Pilihan pembelian</legend>
    <div class="tc-modes">
      <label><input type="radio" name="purchase" value="once" checked>Sekali beli</label>
      <label><input type="radio" name="purchase" value="repeat" aria-controls="delivery">Berlangganan</label>
    </div>
    <fieldset id="delivery" class="tc-delivery" hidden disabled><legend>Kirim setiap</legend>
      <div class="tc-intervals">
        <label><input type="radio" name="selling_plan" value="2w" checked>2 minggu</label>
        <label><input type="radio" name="selling_plan" value="1m">1 bulan</label>
        <label><input type="radio" name="selling_plan" value="4m">4 bulan</label>
      </div>
      <p data-renewal aria-live="polite"></p>
      <a href="../pages/support/subscriptions.html">Cara mengatur langganan →</a>
    </fieldset>
  </fieldset>`;
}

export function productDetails(products, categories) {
  return products.map(item => {
    const group = categories.find(([key]) => key === item.category)[1].replace('&amp;', '&');
    const base = {
      title: item.title,
      slug: item.slug || slugify(item.title),
      category: item.category,
      brand: item.brand,
      price: Number(item.price),
      group,
      recurringEligible: item.recurringEligible,
      badge: item.badge,
      spec: item.spec,
      old: item.old,
      oldPrice: item.oldPrice,
      rating: item.rating,
      ratingScore: item.ratingScore,
      ratingCount: item.ratingCount,
    };
    return { ...base, ...productInfo(base) };
  });
}

export function productPage(initial, products, aliases = []) {
  const { slug, title, category, brand, price, spec } = initial;
  const config = { slug, title, category, brand, price, spec };
  if (aliases.length) config.aliases = aliases;
  const specs = Object.entries(initial.specs)
    .filter(([, value]) => value)
    .map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`)
    .join('');
  const picks = relatedProducts(initial, products)
    .map(p => p.html)
    .join('');
  return `<main id="main-content" class="tc-detail tc-container">
    <script type="application/json" data-product-config>${JSON.stringify(config).replaceAll('<', '\\u003c')}</script>
    ${renderBreadcrumbs([
      ['Beranda', '../pages/index.html'],
      ['Katalog', '../pages/collection/index.html'],
      [initial.group, '../pages/collection/category/' + category + '.html', 'data-group'],
      [initial.title, '', 'data-title'],
    ])}
    <div class="tc-detail-grid">
      <section aria-label="Galeri produk">
        ${gallery(false)}
        <dialog id="photo-popup" class="tc-photo-popup" aria-label="Perbesar foto produk">
          <div class="tc-dialog-top"><strong data-title>${escapeHtml(initial.title)}</strong><button type="button" class="tc-close" data-dialog-close aria-label="Tutup foto">×</button></div>
          ${gallery(true)}
        </dialog>
      </section>
      <form class="tc-buy">
        <div class="tc-tags"><span data-brand>${escapeHtml(initial.brand)}</span><span data-badge>${escapeHtml(initial.badge)}</span></div>
        <h1 data-title>${escapeHtml(initial.title)}</h1>
        <div class="tc-shop-actions" role="group" aria-label="Pilihan produk"><button type="button" data-list-action="favorite" data-list-text data-item="${slug}">Simpan ke favorit</button><button type="button" data-list-action="compare" data-list-text data-item="${slug}">Bandingkan</button></div>
        ${savedPrompt()}
        <div class="tc-meta"><span data-spec>${escapeHtml(initial.spec)}</span><span class="tc-rating"${initial.rating ? '' : ' hidden'}><img src="../../assets/images/icons/star.svg" alt="Nilai"><b data-rating>${escapeHtml(initial.rating || '')}</b></span></div>
        <div class="tc-detail-price"><strong data-price>${escapeHtml(formatRupiah(initial.price))}</strong> <s data-old${initial.old ? ` aria-label="Harga sebelumnya ${escapeHtml(initial.old)}"` : ''}>${escapeHtml(initial.old || '')}</s></div>
        <p class="tc-buy-trust"><span>Unit diperiksa sebelum kirim ·</span> <a href="../pages/support/warranty.html">Cek ketentuan garansi 7 hari →</a></p>
        <div class="tc-variants">${hardwareOptions(slug)}
          ${variant('Kondisi', 'condition', [
            ['Standar', 0],
            ['Open box', -25000],
            ['Rekondisi', -50000],
          ])}
          <details class="tc-buy-extras">
            <summary><span>Tambahan opsional (aksesori, garansi, kemasan)</span><small data-extras-summary>Standar (+Rp 0)</small></summary>
            ${variant('Paket aksesori', 'accessories', [
              ['Unit saja', 0],
              ['Kit pembersih', 35000],
              ['Pelindung', 50000],
              ['Paket lengkap', 85000],
            ])}
            ${variant('Garansi tambahan', 'warranty', [
              ['Tanpa tambahan', 0],
              ['3 bulan', 45000],
              ['6 bulan', 80000],
              ['12 bulan', 125000],
            ])}
            ${variant('Kemasan', 'packaging', [
              ['Reguler', 0],
              ['Bubble wrap', 10000],
              ['Peti kayu', 50000],
            ])}
          </details>
        </div>
${initial.recurringEligible ? '        ' + sellingPlan() : ''}
        <div class="tc-order-row">
          <div class="tc-quantity"><button type="button" data-delta="-1" aria-label="Kurangi jumlah">−</button><output aria-label="Jumlah">1</output><button type="button" data-delta="1" aria-label="Tambah jumlah">+</button></div>
          <div><small data-period>Total</small><strong aria-live="polite" data-total>${escapeHtml(formatRupiah(initial.price))}</strong></div>
        </div>
        <div class="tc-detail-actions">
          <a class="tc-button tc-button--outline" href="../pages/support/contact.html" aria-label="Tanya tim tentang produk ini"><img class="tc-icon" src="../../assets/images/icons/chat.svg" alt=""><span>Tanya</span></a>
          <button type="button" class="tc-button tc-button--outline" data-add-product>+ Keranjang</button>
          <button type="button" class="tc-button tc-button--primary" data-buy-now>Beli sekarang</button>
        </div>
      </form>
    </div>
    <div class="tc-product-overview">
      <section aria-labelledby="description-title">
        <h2 id="description-title">Deskripsi produk</h2>
        <p data-description>${escapeHtml(initial.description)}</p>
      </section>
      <section aria-labelledby="specs-title">
        <h2 id="specs-title">Spesifikasi perangkat</h2>
        <dl data-specs>${specs}</dl>
      </section>
    </div>
    <section class="tc-reviews tc-related" aria-labelledby="related-title">
      <div class="tc-reviews-head">
        <div class="tc-reviews-title"><h2 id="related-title">Rekomendasi produk</h2></div>
        <a class="tc-reviews-all" href="../pages/collection/index.html">Lihat semua <img class="tc-icon" src="../../assets/images/icons/arrow.svg" alt=""></a>
      </div>
      <div class="tc-product-grid" data-picks tabindex="0" role="region" aria-labelledby="related-title">${picks}</div>
    </section>
    <section class="tc-reviews" id="ulasan" data-product-reviews aria-labelledby="reviews-title">
      ${reviewContent('../../assets/', { product: initial, comment: categoryComments[category] })}
    </section>
    <aside class="tc-buy-bar" aria-label="Ringkasan pembelian" inert>
      <div class="tc-bar-product"><strong data-title>${escapeHtml(title)}</strong><span data-summary></span></div>
      <div class="tc-bar-price"><strong data-bar-total></strong><span data-bar-plan></span></div>
      <button type="button" class="tc-button tc-button--primary" data-edit>Ubah pilihan</button>
    </aside>
  </main>`;
}
