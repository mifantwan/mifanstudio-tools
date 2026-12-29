import { escapeHtml, formatRupiah, slugify } from './format.mjs';

export const headOfficeAddress = 'Perum Graha Mulia Blok I No. 5, Malang, Jawa Timur';

export const categories = [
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

export const partCategorySet = new Set([
  'prosesor',
  'kartu-grafis',
  'motherboard',
  'ram',
  'ssd-hdd',
]);

// Canonical storefront catalog fixtures (8 homepage items + 16 category coverage items).
export const homeProducts = [
  {
    category: 'laptop',
    brand: 'Apple',
    title: 'MacBook Air M1',
    recurringEligible: true,
    spec: '8 GB RAM · 256 GB',
    price: 9500000,
    oldPrice: 10930000,
    badge: 'Garansi 7 hari',
    ratingScore: '4,9',
    ratingCount: 128,
  },
  {
    category: 'laptop',
    brand: 'Lenovo',
    title: 'ThinkPad T14s Touch',
    spec: '32 GB RAM · 256 GB',
    price: 8500000,
    badge: 'Garansi 7 hari',
    ratingScore: '4,8',
    ratingCount: 86,
  },
  {
    category: 'laptop',
    brand: 'Dell',
    title: 'Dell Latitude 7320',
    spec: '16 GB RAM · 512 GB',
    price: 7500000,
    badge: 'Garansi 7 hari',
    ratingScore: '4,7',
    ratingCount: 42,
  },
  {
    category: 'komputer',
    brand: 'Apple',
    title: 'Mac mini M4',
    spec: '16 GB RAM · 256 GB',
    price: 13500000,
    oldPrice: 15530000,
    badge: 'Garansi 7 hari',
    ratingScore: '4,9',
    ratingCount: 65,
  },
  {
    category: 'prosesor',
    brand: 'AMD',
    title: 'AMD Ryzen 5 5600G',
    spec: 'AM4 · Grafis terintegrasi',
    price: 2000000,
    oldPrice: 2250000,
    badge: 'Harga acuan',
    ratingScore: '4,8',
    ratingCount: 94,
  },
  {
    category: 'prosesor',
    brand: 'Intel',
    title: 'Intel Core i5-12400',
    spec: 'FCLGA1700 · iGPU',
    price: 3000000,
    badge: 'Harga acuan',
    ratingScore: '4,9',
    ratingCount: 72,
  },
  {
    category: 'prosesor',
    brand: 'Intel',
    title: 'Intel Core i9-10900X',
    spec: 'FCLGA2066 · HEDT',
    price: 5000000,
    badge: 'Prapesan',
    ratingScore: '4,7',
    ratingCount: 18,
  },
  {
    category: 'prosesor',
    brand: 'Intel',
    title: 'Intel Core i9-10920X',
    spec: 'FCLGA2066 · HEDT',
    price: 6000000,
    oldPrice: 6610000,
    badge: 'Prapesan',
    ratingScore: '4,8',
    ratingCount: 24,
  },
];

const extraSamples = [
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
].map(([category, brand, title, spec, price, oldPrice]) => ({
  category,
  brand,
  title,
  spec,
  price,
  oldPrice,
  badge: 'Harga acuan',
}));

export const catalogRecords = [...homeProducts, ...extraSamples].map(record => ({
  ...record,
  slug: slugify(record.title),
  old: record.oldPrice > record.price ? formatRupiah(record.oldPrice) : undefined,
  rating: record.ratingScore ? `${record.ratingScore} (${record.ratingCount} ulasan)` : undefined,
}));

export function statusTone(badge = '') {
  if (/^garansi\b/i.test(badge)) return 'ready';
  if (/^prapesan\b/i.test(badge)) return 'preorder';
  return '';
}

export function renderProductCard(
  item,
  { assetsPrefix = '../../assets/', pagesPrefix = '../pages/' } = {},
) {
  const title = escapeHtml(item.title);
  const tone = statusTone(item.badge);
  const statusAttr = tone ? ` data-status="${tone}"` : '';
  const buttons = ['favorite', 'compare']
    .map(
      key =>
        `<button type="button" data-list-action="${key}" data-item="${item.slug}" aria-pressed="false" aria-label="${key === 'favorite' ? 'Favorit' : 'Bandingkan'} · ${title}"></button>`,
    )
    .join('');
  const oldMarkup = item.old
    ? `\n    <s class="tc-old-price" aria-label="Harga sebelumnya ${item.old}">${item.old}</s>`
    : '';
  const ratingMarkup = item.ratingScore
    ? `\n    <div class="tc-rating">\n      <img src="${assetsPrefix}images/icons/star.svg" width="16" height="16" alt="Nilai">\n      <b>${escapeHtml(item.ratingScore)}</b> <span>(${item.ratingCount} ulasan)</span>\n    </div>`
    : '';
  return `<article class="tc-product-card" lang="id">
  <div class="placeholder"><span class="tc-card-tools">${buttons}</span></div>
  <span class="status"${statusAttr}>${escapeHtml(item.badge)}</span>
  <div class="tc-product-info">
    <h3>${title}</h3>
    <small>${escapeHtml(item.spec)}</small>${oldMarkup}
    <strong class="tc-price">${formatRupiah(item.price)}</strong>${ratingMarkup}
  </div>
<a class="tc-product-link" href="${pagesPrefix}products/${item.slug}.html" aria-label="Lihat ${title}"></a></article>`;
}

export const brandDirectory = [
  ['acer', 'Acer'],
  ['alienware', 'Alienware'],
  ['amd', 'AMD'],
  ['apple', 'Apple'],
  ['asus', 'ASUS'],
  ['coolermaster', 'Cooler Master'],
  ['corsair', 'Corsair'],
  ['dell', 'Dell'],
  ['epson', 'Epson'],
  ['hp', 'HP'],
  ['hyperx', 'HyperX'],
  ['intel', 'Intel'],
  ['jbl', 'JBL'],
  ['kingstontechnology', 'Kingston'],
  ['lenovo', 'Lenovo'],
  ['lg', 'LG'],
  ['logitech', 'Logitech'],
  ['mikrotik', 'MikroTik'],
  ['msi', 'MSI'],
  ['nvidia', 'NVIDIA'],
  ['razer', 'Razer'],
  ['samsung', 'Samsung'],
  ['sandisk', 'SanDisk'],
  ['seagate', 'Seagate'],
  ['sony', 'Sony'],
  ['steelseries', 'Steelseries'],
  ['tplink', 'TP-Link'],
  ['ubiquiti', 'Ubiquiti'],
  ['westerndigital', 'Western Digital'],
  ['xiaomi', 'Xiaomi'],
];
