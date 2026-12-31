import { floatingPagination } from '../ssr/pagination.mjs';
import { catalogRecords, categories } from '../ssr/catalog-data.mjs';
import { articles } from '../journal/articles.mjs';
import { categories as topics } from '../journal/publications.mjs';
import { postFile } from '../journal/routes.mjs';
import { searchField } from '../ssr/search-field.mjs';
import { escapeHtml as esc, formatRupiah, renderBreadcrumbs } from '../ssr/format.mjs';
import { workLink } from './overview.mjs';

function productList() {
  const images = new Map(categories.map(([key, , icon]) => [key, icon]));
  return catalogRecords
    .map(p =>
      workLink(
        '../products/' + p.slug + '.html',
        images.get(p.category),
        p.title,
        p.spec + ' · ' + formatRupiah(p.price),
        `data-detail-Varian="${esc(p.spec)}" data-detail-Harga="${formatRupiah(p.price)}" data-detail-default="${esc(p.spec + ' · ' + formatRupiah(p.price))}"`,
      ),
    )
    .join('');
}

// Declarative Open/Closed workspace directory registry: adding a new directory
// workspace or sub-view requires no branches in js/pages/admin-directory.js.
const directoryRegistry = {
  product: {
    heading: 'Produk',
    listTitle: 'Katalog toko',
    note: 'Periksa spesifikasi dan harga di katalog toko.',
    searchable: true,
    emptyGroups: { Stok: 'Data persediaan belum terhubung.' },
    renderItems: productList,
  },
  post: {
    heading: 'Jurnal',
    listTitle: 'Daftar artikel',
    note: 'Buka artikel atau telusuri topik di Jurnal Toko Cece.',
    searchable: true,
    groupTitles: { Kategori: 'Topik jurnal' },
    emptyGroups: { Draf: 'Belum ada draf artikel.' },
    renderItems: () =>
      articles
        .map(a =>
          workLink(
            '../' + postFile(a),
            'document',
            a.title,
            a.category + ' · ' + a.date,
            'data-group="Terbit"',
          ),
        )
        .join('') +
      topics
        .map(t =>
          workLink(
            '../' + t.file,
            'grid',
            t.name,
            t.items.length + ' artikel',
            'data-group="Kategori"',
          ),
        )
        .join(''),
  },
  'template-generator': {
    heading: 'Pratinjau templat',
    listTitle: 'Halaman toko',
    note: 'Pilih halaman untuk melihat tampilan yang dilihat pelanggan.',
    items: [
      ['Halaman toko', 'desktop', 'Beranda', 'Susunan halaman utama', 'index.html'],
      ['Halaman toko', 'document', 'Jurnal', 'Daftar artikel dan kategori', 'blogs/jurnal.html'],
      ['Halaman toko', 'shield', 'Layanan', 'Layanan dan alur pemesanan', 'services/index.html'],
      ['Katalog', 'grid', 'Koleksi', 'Kategori dan daftar produk', 'collection/index.html'],
      ['Katalog', 'laptop', 'Detail produk', 'MacBook Air M1', 'products/macbook-air-m1.html'],
    ],
  },
  network: {
    heading: 'Jaringan',
    listTitle: 'Layanan',
    note: 'Buka layanan sesuai peran dan lokasi pemeriksaan.',
    items: [
      [
        'Partner',
        'pin',
        'Partner Wilayah',
        'Koordinasi wilayah dan titik layanan',
        'company/partnership.html#partner-wilayah',
      ],
      [
        'Mitra',
        'shield',
        'Inspeksi di toko',
        'Laptop, komponen PC dan aksesori',
        'administrator/order.html?type=inspection&venue=store',
      ],
      [
        'Mitra',
        'cart',
        'Titip beli',
        'Pembelian atas persetujuan pelanggan',
        'administrator/order.html?type=purchase',
      ],
      [
        'Agen',
        'user',
        'Inspeksi COD',
        'Laptop di lokasi penjual',
        'administrator/order.html?type=inspection&venue=seller',
      ],
    ],
  },
  config: {
    heading: 'Pengaturan toko',
    listTitle: 'Referensi toko',
    note: 'Tinjau informasi dan layanan toko.',
    items: [
      [
        'Profil toko',
        'desktop',
        'Tentang toko',
        'Informasi yang ditampilkan kepada pelanggan',
        'company/about.html',
      ],
      ['Profil toko', 'pin', 'Lokasi toko', 'Alamat dan jam layanan', 'company/location.html'],
      [
        'Notifikasi',
        'bell',
        'Pesanan perlu ditinjau',
        'Pembayaran dan permintaan pelanggan',
        'administrator/order.html?queue=review',
      ],
      [
        'Metode pembayaran',
        'payment',
        'Panduan pembayaran',
        'Pilihan dan langkah pembayaran pelanggan',
        'support/payment.html',
      ],
      [
        'Penyimpanan media',
        'document',
        'Gambar katalog',
        'Periksa tampilan media di halaman koleksi',
        'collection/index.html',
      ],
    ],
  },
  profile: {
    heading: 'Profil kerja',
    listTitle: 'Akun saya',
    note: 'Buka profil, alamat dan keamanan akun.',
    items: [
      [
        'Kontak',
        'user',
        'Profil dan alamat',
        'Data kontak dan alamat akun',
        'administrator/account-user-profile-address.html',
      ],
      [
        'Akses',
        'shield',
        'Keamanan akun',
        'Kata sandi dan pengaturan akun',
        'administrator/account-user-security.html',
      ],
    ],
  },
};

export function directory({ key }) {
  const entry = directoryRegistry[key];
  const body = entry.renderItems
    ? entry.renderItems()
    : entry.items
        .map(([group, image, title, note, file]) =>
          workLink('../' + file, image, title, note, `data-group="${group}"`),
        )
        .join('');
  const clientMeta = {
    listTitle: entry.listTitle,
    note: entry.note,
    groupTitles: entry.groupTitles || {},
    emptyGroups: entry.emptyGroups || {},
  };
  return `<section class="tc-member-overview tc-work-directory" data-directory-admin="${key}" data-directory-config="${esc(JSON.stringify(clientMeta))}">
 ${renderBreadcrumbs([
   ['Ringkasan', 'index.html'],
   [entry.heading, '', 'data-directory-crumb'],
 ])}
 <header class="tc-image-heading"><span class="tc-work-identity">Toko Cece <span aria-hidden="true">/</span> <strong data-work-role></strong></span><h1>${entry.heading}</h1>
 <p data-directory-note>${esc(entry.note)}</p></header>
 <div class="tc-member-heading"><h2 data-directory-title>${esc(entry.listTitle)}</h2>
 ${entry.searchable ? searchField('Cari ' + entry.heading.toLowerCase()).replace('../../assets/', '../../../assets/') : ''}
 <output tabindex="-1" aria-live="polite"></output></div>
 <div class="tc-work-list">${body}</div>
 ${floatingPagination('Halaman daftar', { jump: true })}
 <p data-empty hidden></p></section>`;
}
