import { accountDrawer } from '../accounts/menu.mjs';
const links = [
  ['search.html', 'Cari produk'],
  ['brands/index.html', 'Semua merek'],
  ['promotions.html', 'Promo'],
  ['compare.html', 'Bandingkan'],
  ['wishlist.html', 'Favorit'],
];
export function storeNavigation(html, prefix, assets) {
  const drawer = accountDrawer()
    .replaceAll('../pages/', prefix)
    .replaceAll('../../assets/', assets);
  const link = ([path, label]) => '<a href="' + prefix + path + '">' + label + '</a>';
  const menu = links
    .slice(1)
    .map(entry => '<li>' + link(entry) + '</li>')
    .join('');
  const shortcuts = [
    ['favorite', 'wishlist', 'Favorit'],
    ['compare', 'compare', 'Bandingkan'],
  ]
    .map(
      ([key, file, label]) =>
        `<a class="tc-list-link" data-list-link="${key}" href="${prefix}${file}.html" title="${label}" aria-label="${label}"><span data-list-count>0</span></a>`,
    )
    .join('');
  return html
    .replace(/<dialog id="account-menu"[^]*?<\/dialog>\s*/, '')
    .replace('<dialog id="mobile-menu"', drawer + '\n$&')
    .replace(/<button data-account-toggle[^]*?<\/button>/, '')
    .replace(
      /<(?:button|a) class="account"[^>]*>(.*?)<\/(?:button|a)>/,
      `<a class="account" href="${prefix}accounts/login.html" aria-label="Masuk ke akun">$1</a><button data-account-toggle data-mobile-menu-toggle class="account" type="button" aria-label="Menu akun" aria-haspopup="dialog" aria-controls="account-menu" aria-expanded="false">$1</button>`,
    )
    .replace(
      /(?:<a class="tc-list-link".*?<\/a>)*(<(?:button|a) class="account")/,
      shortcuts + '$1',
    )
    .replace(
      'collection/index.html">Semua kategori</a>',
      'collection/categories.html">Semua kategori</a>',
    )
    .replace(
      /<h3>(Merek dan seri|Jelajahi toko)<\/h3>\s*<ul>.*?<\/ul>/,
      '<h3>Jelajahi toko</h3>\n            <ul>' + menu + '</ul>',
    )
    .replace(
      /<h2>Merek pilihan<\/h2>/,
      '<h2>' + link(['brands/index.html', 'Merek pilihan →']) + '</h2>',
    )
    .replace(
      /(<section class="tc-mobile-section" data-store-links>[\s\S]*?<\/section>\s*)?(<section class="tc-mobile-section" aria-label="Kategori populer">)/,
      '<section class="tc-mobile-section" data-store-links><h2 class="tc-mobile-eyebrow">Belanja</h2><div class="tc-mobile-chips">' +
        links.map(link).join('') +
        '</div></section>\n    $2',
    )
    .replace(
      /<a href="[^"]+"(>\s*<span class="tc-mobile-thumb" data-scene="center"[^>]*><\/span>\s*<div><strong>Kategori<\/strong><small>)[^<]*/,
      '<a href="' + prefix + 'collection/categories.html"$1Semua kategori',
    )
    .replace(
      /<h3>Laptop &(?:amp;)? komputer<\/h3>\s*<ul>.*?<\/ul>/,
      '<h3>Laptop &amp; komputer</h3>\n            <ul>' +
        [
          ['collection/category/laptop.html', 'Laptop'],
          ['search.html?q=macbook', 'MacBook'],
          ['collection/category/komputer.html', 'Mini PC'],
          ['collection/categories.html', 'Semua kategori →'],
        ]
          .map(entry => '<li>' + link(entry) + '</li>')
          .join('') +
        '</ul>',
    )
    .replace(
      /<h3>Pilih sesuai kebutuhan<\/h3>\s*<ul>.*?<\/ul>/,
      '<h3>Pilih sesuai kebutuhan</h3>\n            <ul>' +
        [
          ['search.html?kategori=laptop&amp;q=16', 'Kerja dan kuliah'],
          ['search.html?q=macbook', 'Desain dan konten'],
          ['collection/category/index.html', 'Upgrade komputer'],
          ['services/rakit-pc.html', 'Rakit PC'],
        ]
          .map(entry => '<li>' + link(entry) + '</li>')
          .join('') +
        '</ul>',
    );
}
export function storeGuide(html) {
  const items = [
    ['collection/categories.html', 'All categories'],
    ['search.html', 'Search products'],
    ['brands/index.html', 'All brands'],
    ['promotions.html', 'Promotions'],
    ['compare.html', 'Compare products'],
    ['wishlist.html', 'Favorites'],
    ['brands/apple.html', 'Single brand'],
  ];
  const menu = items
    .map(
      ([path, name]) =>
        '<li><a href="pages/' +
        path +
        '" target="_blank" rel="noopener">' +
        name +
        ' <span>↗</span></a></li>',
    )
    .join('\n          ');
  return html
    .replace(/<h2>Pages · \d+<\/h2>/, '<h2>Pages</h2>')
    .replace(
      'The homepage is a static sample. Other templates are empty. Each opens in a new tab.',
      'Open a wireframe in a new tab.',
    )
    .replace(
      /(<!-- storefront links -->[\s\S]*?<!-- end storefront -->\s*)?(<li><a href="pages\/reviews\/index.html")/,
      '<!-- storefront links -->' + menu + '<!-- end storefront -->\n          $2',
    );
}
