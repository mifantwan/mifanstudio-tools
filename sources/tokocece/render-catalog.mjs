import { journalSupport } from './journal/support.mjs';
import { journalPage, journalPosts } from './render-journal.mjs';
import { reviewContent } from './render-reviews.mjs';
// Generate static wireframes from the homepage shell and card markup.
import { readFileSync, writeFileSync } from 'node:fs';
const preview = new URL('../../preview/tokocece/', import.meta.url);
const pages = new URL('docs/pages/', preview);
const read = file => readFileSync(file, 'utf8');
import { servicesPage, servicePages } from './render-services.mjs';
import { linkCards, productPage } from './render-product.mjs';
for (const [file, prefix] of [
  ['index.html', 'docs/pages/'],
  ['docs/index.html', 'pages/'],
  ['docs/pages/index.html', '../pages/'],
]) {
  const url = new URL(file, preview);
  const original = read(url);
  const linked = linkCards(original, prefix);
  if (linked !== original) writeFileSync(url, linked);
}
const categories = [
  ['laptop', 'Laptop', 'laptop'],
  ['komputer', 'Komputer &amp; PC', 'desktop'],
  ['prosesor', 'Prosesor', 'chip'],
  ['kartu-grafis', 'Kartu grafis', 'gpu'],
  ['motherboard', 'Motherboard', 'motherboard'],
  ['ram', 'RAM', 'ram'],
  ['ssd-hdd', 'SSD &amp; HDD', 'disk'],
  ['monitor', 'Monitor', 'monitor'],
  ['elektronik', 'Elektronik', 'phone'],
  ['audio', 'Audio', 'headphones'],
  ['aksesori', 'Aksesori', 'keyboard'],
];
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
writeFileSync(guide, replaceReviews(read(guide), example));

// Keep the same search options in the two static homepage entry points.
for (const [file, prefix] of [
  ['index.html', 'docs/pages/'],
  ['docs/pages/index.html', '../pages/'],
]) {
  const path = new URL(file, preview);
  const html = read(path);
  const search = `<form class="search tc-search-field" role="search" action="${prefix}collection/index.html">
        <img class="tc-icon" src="${prefix === 'docs/pages/' ? '' : '../../'}assets/images/icons/search.svg" width="24" height="24" alt="">
        <input type="search" name="q" aria-label="Cari produk" placeholder="Cari perangkat…" enterkeyhint="search">
        <select class="tc-select" name="kategori" aria-label="Kategori pencarian">
          <option value="all">Semua kategori</option>
          ${categories.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}
        </select>
        <button type="submit" class="primary">Cari <img class="tc-icon" src="${prefix === 'docs/pages/' ? '' : '../../'}assets/images/icons/arrow.svg" width="24" height="24" alt=""></button>
      </form>`;
  const assets = file === 'index.html' ? 'assets/' : '../../assets/';
  const reviews = reviewContent(assets, { href: prefix + 'reviews/index.html' });
  const next = replaceReviews(html, reviews).replace(
    /<(?:form|div) class="search(?: tc-search-field)?"[^>]*>[\s\S]*?<\/(?:form|div)>/,
    search,
  );
  if (next !== html) writeFileSync(path, next);
}
const home = read(new URL('index.html', pages));
const parts = new Set(['prosesor', 'kartu-grafis', 'motherboard', 'ram', 'ssd-hdd']);
const productURL = slug => 'collection/category/products.html?kategori=' + slug;
const icon = name =>
  '<img class="tc-icon" src="../../assets/images/icons/' + name + '.svg" alt="">';
const sourceCards = [
  ...home.matchAll(/<article class="tc-product-card"[^>]*>[\s\S]*?<\/article>/g),
].map(m => m[0]);
const features = display => display.replace(/[^\d]/g, '');
const products = sourceCards.map((html, i) => ({
  html,
  category: i < 3 ? 'laptop' : i === 3 ? 'komputer' : 'prosesor',
  brand: ['Apple', 'Lenovo', 'Dell', 'Apple', 'AMD', 'Intel', 'Intel', 'Intel'][i],
  price: features(html.match(/class="tc-price">([^<]+)/)[1]),
}));
// Additional illustrative products for testing category coverage. No inventory feed.
const samples = [
  ['kartu-grafis', 'ASUS', 'ASUS Dual RTX 4060', '8 GB · GDDR6', 5150000, 5930000],
  ['monitor', 'LG', 'LG UltraGear 24GN60R', '24 inci · IPS 144 Hz', 2199000],
  ['ram', 'Kingston', 'Kingston Fury Beast', '16 GB · DDR4 3200', 650000],
  ['ssd-hdd', 'Samsung', 'Samsung 980', '1 TB · NVMe', 1250000, 1380000],
  ['motherboard', 'MSI', 'MSI B550M PRO-VDH', 'AM4 · DDR4', 1650000],
  ['audio', 'Sony', 'Sony WH-CH520', 'Bluetooth · On-ear', 699000],
  ['aksesori', 'Logitech', 'Logitech M331', 'Mouse · Nirkabel', 185000, 210000],
  ['elektronik', 'Xiaomi', 'Xiaomi Smart Band 9', 'AMOLED · Bluetooth', 499000],
  ['komputer', 'ASUS', 'ASUS Mini PC PN64', '16 GB RAM · 512 GB', 7900000],
  ['laptop', 'Lenovo', 'ThinkPad T16 Touch', '16 GB RAM · 256 GB', 7100000],
  ['ssd-hdd', 'Seagate', 'Seagate BarraCuda', '2 TB · SATA', 995000],
  ['aksesori', 'Logitech', 'Logitech K380', 'Keyboard · Bluetooth', 459000],
  ['ram', 'Kingston', 'Kingston Fury Impact', '8 GB · DDR4 3200', 360000],
  ['audio', 'JBL', 'JBL Go 4', 'Speaker · Bluetooth', 585000, 640000],
  ['kartu-grafis', 'MSI', 'MSI GeForce RTX 3060', '12 GB · GDDR6', 4250000, 4770000],
  ['monitor', 'Samsung', 'Samsung Essential S3', '24 inci · IPS 100 Hz', 1599000],
];
for (const [category, brand, title, spec, price, oldPrice] of samples) {
  const previous = oldPrice > price ? 'Rp ' + oldPrice.toLocaleString('id-ID') : '';
  const oldLabel = previous
    ? '<s class="tc-old-price" aria-label="Harga sebelumnya ' + previous + '">' + previous + '</s>'
    : '';
  const html = sourceCards[0]
    .replace(/<s class="tc-old-price".*?<\/s>\s*/, '')
    .replace('Garansi 7 hari', 'Harga acuan')
    .replace(/<h3>.*?<\/h3>/, '<h3>' + title + '</h3>')
    .replace(/<small>.*?<\/small>/, '<small>' + spec + '</small>')
    .replace(
      /<strong class="tc-price">.*?<\/strong>/,
      oldLabel + '<strong class="tc-price">Rp ' + price.toLocaleString('id-ID') + '</strong>',
    )
    .replace(/<div class="tc-rating">[\s\S]*?<\/div>/, '');
  products.push({ html: linkCards(html, '../pages/'), category, brand, price });
}
function categoryLink(slug, label, image) {
  const href =
    slug === 'all'
      ? 'collection/index.html'
      : slug === 'komponen-pc'
        ? 'collection/category/index.html'
        : productURL(slug);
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
  .replace(/<div class="brand">(.*?)<\/div>/, '<a class="brand" href="../pages/index.html">$1</a>')
  .replace('href="#rekomendasi"', 'href="../pages/collection/index.html"')
  .replace('href="#komponen"', 'href="../pages/collection/category/index.html"')
  .replace('href="#panduan"', 'href="../pages/blogs/index.html"');
const end = home.slice(home.indexOf('<section class="tc-brands '));
const reviewsPage =
  start.replace(/<title>.*?<\/title>/, '<title>Ulasan pembeli · Toko Cece</title>') +
  `
  <main class="tc-container tc-review-index">
    <nav class="tc-crumbs" aria-label="Lokasi"><a href="../pages/index.html">Beranda</a> / Ulasan</nav>
    ${reviewContent('../../assets/', { all: true })}
  </main>` +
  end;
writeFileSync(
  new URL('reviews/index.html', pages),
  reviewsPage.replaceAll('../../assets/', '../../../assets/').replaceAll('../pages/', '../'),
);

for (const file of [
  'collection/index.html',
  'collection/category/index.html',
  'collection/category/products.html',
]) {
  const isParts = file.endsWith('category/index.html');
  const prefix = file.includes('category/') ? '../../' : '../';
  const list = products.filter(p => !isParts || parts.has(p.category));
  const title = isParts ? 'Komponen PC' : 'Semua produk';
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
  <main class="tc-catalog tc-container" data-default="${isParts ? 'komponen-pc' : 'all'}">
    <nav class="tc-crumbs" aria-label="Lokasi"><a href="../pages/index.html">Beranda</a> / <a href="../pages/collection/index.html">Katalog</a></nav>
    <nav class="tc-category-list" aria-label="Kategori produk">
      ${links.map(args => categoryLink(...args)).join('\n      ')}
    </nav>
    <div class="tc-catalog-tools">
      <button class="tc-button tc-open-filters" aria-haspopup="dialog" aria-controls="catalog-filters" aria-expanded="false">Filter</button>
      <form role="search" class="tc-catalog-search tc-search-field">
        ${icon('search')}
        <input type="search" name="q" enterkeyhint="search" aria-label="Cari produk" placeholder="Cari produk…">
        <button class="tc-button tc-button--primary">Cari</button>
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
        <div class="tc-product-grid" id="catalog-products">
          ${cards.join('\n          ')}
        </div>
        <button type="button" class="tc-button tc-button--outline tc-load-more" aria-controls="catalog-products" hidden>Muat lebih banyak</button>
        <div class="tc-no-results" hidden><h2>Produk tidak ditemukan</h2><button class="tc-button">Hapus pencarian dan filter</button></div>
      </section>
    </div>
    <dialog class="tc-mobile-drawer tc-filter-drawer" id="catalog-filters" aria-label="Filter produk">
      <div class="tc-mobile-top"><strong>Filter produk</strong><button class="tc-close" data-dialog-close aria-label="Tutup filter">×</button></div>
      <div class="tc-mobile-body"></div>
      <div class="tc-mobile-foot"><button class="tc-button tc-button--primary tc-filter-apply" form="product-filters">Lihat hasil</button></div>
    </dialog>
  </main>
`;
  const html = (start + markup + end)
    .replace(/<title>.*?<\/title>/, '<title>' + title + ' · Toko Cece</title>')
    .replaceAll('../../assets/', prefix + '../../assets/')
    .replaceAll('../pages/', prefix);
  writeFileSync(new URL(file, pages), html);
}

const detail = start
  .replace('tc-page-catalog', 'tc-page-product')
  .replace(/<title>.*?<\/title>/, '<title>Produk · Toko Cece</title>');
writeFileSync(new URL('product.html', pages), detail + productPage(products, categories) + end);

writeFileSync(new URL('services/index.html', pages), servicesPage(start, end));

for (const [id, html] of servicePages(start, end)) {
  writeFileSync(new URL('services/' + id + '.html', pages), html);
}

const support = journalSupport(products, categories);
const journal = start
  .replace('tc-page-catalog', 'tc-page-journal')
  .replace(/<title>.*?<\/title>/, '<title>Jurnal Toko Cece · Artikel</title>')
  .replace(
    /<meta name="description".*?>/,
    '<meta name="description" content="Panduan belanja, review perangkat, tips inspeksi, dan inspirasi rakit PC dari Toko Cece.">',
  )
  .replace(
    'href="../pages/blogs/index.html">Artikel',
    'href="../pages/blogs/index.html" aria-current="page">Artikel',
  );
writeFileSync(
  new URL('blogs/index.html', pages),
  (journal + journalPage(support) + end)
    .replaceAll('../../assets/', '../../../assets/')
    .replaceAll('../pages/', '../'),
);

for (const post of journalPosts(support)) {
  const head = journal
    .replace(/<title>.*?<\/title>/, '<title>' + post.title + ' · Toko Cece</title>')
    .replace(
      /<meta name="description".*?>/,
      '<meta name="description" content="' + post.description + '">',
    );
  writeFileSync(
    new URL('blogs/category/' + post.file, pages),
    (head + post.html + end)
      .replaceAll('../../assets/', '../../../../assets/')
      .replaceAll('../pages/', '../../'),
  );
}
