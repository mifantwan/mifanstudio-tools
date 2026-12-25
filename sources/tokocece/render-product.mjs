import { reviewContent } from './render-reviews.mjs';
import { productInfo } from './product-info.mjs';

const photos = [1, 2, 3, 4, 5];
// Product finishes and their swatch colors. Replace with CMS variant data.
const finishes = [
  ['Space Gray', '#88898d'],
  ['Silver', '#dedfe1'],
  ['Gold', '#e6c5ae'],
];
const slug = title => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function linkCards(html, prefix) {
  return html.replace(
    /(<(?:article class="tc-product-card"|li class="tc-cart-suggestion")[^>]*>)([\s\S]*?)(?=<\/(?:article|li)>)/g,
    (match, tag, body) => {
      const title = body.match(/<h[34]>(.*?)<\/h[34]>/)?.[1];
      if (!title) return match;
      const link = `<a class="tc-product-link" href="${prefix}product.html?produk=${slug(title)}" aria-label="Lihat ${title}"></a>`;
      return tag + body.replace(/<a class="tc-product-link".*?<\/a>/g, '') + link;
    },
  );
}

function gallery(large) {
  const slides = photos.map(n =>
    large
      ? `<div role="img" aria-label="Foto ${n}">0${n}</div>`
      : `<button aria-haspopup="dialog" aria-controls="photo-popup" aria-label="Perbesar foto ${n}">0${n}</button>`,
  );
  return `<div class="tc-gallery">
    <div class="tc-stage">
      <div class="tc-slides">${slides.join('')}</div>
      <button data-step="-1" aria-label="Foto sebelumnya">‹</button>
      <button data-step="1" aria-label="Foto berikutnya">›</button>
      <span class="tc-photo-group" data-photo-group></span>
      <output aria-label="Posisi foto">1 / ${photos.length}</output>
    </div>
    <div class="tc-thumbs">${photos.map(n => `<button data-photo="${n - 1}" aria-label="Lihat foto ${n}" aria-pressed="${n === 1}">0${n}</button>`).join('')}</div>
  </div>`;
}

function variant(label, name, choices) {
  const options = choices.map(([title, amount], i) => {
    const delta = amount
      ? (amount > 0 ? '+' : '−') + 'Rp ' + Math.abs(amount).toLocaleString('id-ID')
      : 'Harga dasar';
    return `<label><input type="radio" name="options[${name}]" value="${title}" data-extra="${amount}"${i ? '' : ' checked'}>
      <span>${title}<small>${delta}</small></span></label>`;
  });
  return `<fieldset><legend>${label}</legend><div class="tc-option-list">${options.join('')}</div></fieldset>`;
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
    </fieldset>
  </fieldset>`;
}

export function productPage(products, categories) {
  const data = products.map(({ html, category, brand, price }) => {
    const doc = html.replace(/<a class="tc-product-link".*?<\/a>/, '');
    const title = doc.match(/<h3>(.*?)<\/h3>/)[1];
    return {
      title,
      slug: slug(title),
      category,
      brand,
      price: Number(price),
      group: categories.find(([key]) => key === category)[1].replace('&amp;', '&'),
      badge: doc.match(/class="status">([^<]+)/)[1],
      spec: doc.match(/<small>(.*?)<\/small>/)[1],
      old: doc.match(/<s class="tc-old-price"[^>]*>(.*?)<\/s>/)?.[1],
      rating: doc
        .match(/<div class="tc-rating">([\s\S]*?)<\/div>/)?.[1]
        .replace(/<[^>]*>/g, ' ')
        .trim()
        .replace(/\s+/g, ' '),
    };
  });
  const details = data.map(item => ({ ...item, ...productInfo(item) }));
  return `<main class="tc-detail tc-container">
    <script type="application/json" data-products>${JSON.stringify(details).replaceAll('<', '\\u003c')}</script>
    <nav class="tc-crumbs" aria-label="Lokasi"><a href="index.html">Beranda</a> / <a href="collection/index.html">Katalog</a> / <a data-group></a></nav>
    <div class="tc-detail-grid">
      <section aria-label="Galeri produk">
        ${gallery(false)}
        <dialog id="photo-popup" class="tc-photo-popup" aria-label="Perbesar foto produk">
          <div class="tc-dialog-top"><strong data-title></strong><button data-dialog-close aria-label="Tutup foto"></button></div>
          ${gallery(true)}
        </dialog>
      </section>
      <form class="tc-buy">
        <div class="tc-tags"><span data-brand></span><span data-badge></span></div>
        <h1 data-title></h1>
        <div class="tc-meta"><span data-spec></span><span class="tc-rating"><img src="../../assets/images/icons/star.svg" alt="Rating"><b data-rating></b></span></div>
        <div class="tc-detail-price"><strong data-price></strong> <s data-old></s></div>
        <template data-hardware="macbook-air-m1">
          ${variant('RAM', 'ram', [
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
                <input type="radio" name="options[color]" value="${color}" data-extra="0"${i ? '' : ' checked'}>
                <span class="tc-swatch" style="--tc-finish:${swatch}" aria-hidden="true"></span>${color}
              </label>`,
                )
                .join('')}
            </div>
          </fieldset>
        </template>
        <div class="tc-variants">
          ${variant('Kondisi', 'condition', [
            ['Standar', 0],
            ['Open box', -25000],
            ['Rekondisi', -50000],
          ])}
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
        </div>
        ${sellingPlan()}
        <div class="tc-order-row">
          <div class="tc-quantity"><button type="button" data-delta="-1" aria-label="Kurangi jumlah">−</button><output aria-label="Jumlah">1</output><button type="button" data-delta="1" aria-label="Tambah jumlah">+</button></div>
          <div><small data-period></small><strong aria-live="polite" data-total></strong></div>
        </div>
        <div class="tc-detail-actions">
          <button type="button" class="tc-button tc-button--outline" disabled><img class="tc-icon" src="../../assets/images/icons/chat.svg" alt="Chat"></button>
          <button type="button" class="tc-button tc-button--outline" data-add-product>+ Keranjang</button>
          <button type="button" class="tc-button tc-button--primary" data-add-product>Beli sekarang</button>
        </div>
      </form>
    </div>
    <div class="tc-product-overview">
      <section aria-labelledby="description-title">
        <h2 id="description-title">Deskripsi produk</h2>
        <p data-description></p>
      </section>
      <section aria-labelledby="specs-title">
        <h2 id="specs-title">Spesifikasi perangkat</h2>
        <dl data-specs></dl>
      </section>
    </div>
    <section class="tc-reviews tc-related" aria-labelledby="related-title">
      <div class="tc-reviews-head">
        <div class="tc-reviews-title"><h2 id="related-title">Rekomendasi produk</h2></div>
        <a class="tc-reviews-all" href="collection/index.html">Lihat semua <img class="tc-icon" src="../../assets/images/icons/arrow.svg" alt=""></a>
      </div>
      <template data-card-library>${products.map(product => product.html).join('')}</template>
      <div class="tc-product-grid" data-picks tabindex="0" role="region" aria-labelledby="related-title"></div>
    </section>
    <section class="tc-reviews" id="ulasan" data-product-reviews aria-labelledby="reviews-title">
      ${reviewContent('../../assets/', { product: true })}
    </section>
    <aside class="tc-buy-bar" aria-label="Ringkasan pembelian" inert>
      <div class="tc-bar-product"><strong data-title></strong><span data-summary></span></div>
      <div class="tc-bar-price"><strong data-bar-total></strong><span data-bar-plan></span></div>
      <button type="button" class="tc-button tc-button--primary" data-edit>Ubah pilihan</button>
    </aside>
  </main>`;
}
