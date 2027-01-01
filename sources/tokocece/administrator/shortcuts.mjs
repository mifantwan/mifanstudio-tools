import { escapeHtml } from '../ssr/format.mjs';

export function renderSidebarButton(item, selected, roleLabel = '') {
  const { key, label, title, icon } = item;
  return `      <button type="button" class="tc-admin-item" aria-label="${escapeHtml(label)}" aria-pressed="${item === selected}"
        data-item="${key}" data-heading="${escapeHtml(title)}">
        <img class="tc-icon" src="../../../assets/images/icons/${icon}.svg" width="24" height="24" alt="">
        <span>${escapeHtml(label)}${roleLabel ? '<small>' + escapeHtml(roleLabel) + '</small>' : ''}</span>
      </button>`;
}

const shortcuts = {
  order: [
    ['Pesanan kerja', 'cart', 'Pesanan kerja'],
    ['Belanja pribadi', 'box', 'Belanja pribadi'],
  ],
  payments: [
    ['Penghasilan saya', 'payment', 'Penghasilan saya'],
    ['Belanja pribadi', 'cart', 'Belanja pribadi'],
  ],
  product: [
    ['Varian', 'grid', 'Varian produk', 'Atur pilihan spesifikasi untuk setiap produk.'],
    ['Harga', 'payment', 'Harga produk', 'Tinjau harga jual setiap produk dan variannya.'],
    ['Stok', 'box', 'Stok produk', 'Periksa ketersediaan produk dan varian di katalog.'],
  ],
  post: [
    ['Draf', 'document', 'Draf artikel', 'Lanjutkan tulisan yang belum diterbitkan.'],
    ['Terbit', 'desktop', 'Artikel terbit', 'Tinjau artikel yang tampil di Jurnal Toko Cece.'],
    [
      'Kategori',
      'grid',
      'Kategori artikel',
      'Kelompokkan panduan belanja dan ulasan berdasarkan topik.',
    ],
  ],
  'template-generator': [
    ['Halaman', 'desktop', 'Templat halaman', 'Susun bagian dan tata letak halaman toko.'],
    ['Katalog', 'grid', 'Templat katalog', 'Atur tampilan daftar produk dan kategori.'],
  ],
  network: [
    ['Partner', 'pin', 'Kelola Partner'],
    ['Mitra', 'shield', 'Kelola Mitra'],
    ['Agen', 'user', 'Kelola Agen'],
  ],
  config: [
    ['Profil toko', 'desktop', 'Profil toko'],
    ['Notifikasi', 'bell', 'Notifikasi'],
    ['Metode pembayaran', 'payment', 'Metode pembayaran'],
    ['Penyimpanan media', 'disk', 'Penyimpanan media'],
  ],
  profile: [
    ['Kontak', 'phone', 'Informasi kontak', 'Kelola alamat email dan nomor telepon akun.'],
    ['Akses', 'shield', 'Keamanan akun', 'Kelola kata sandi dan verifikasi dua langkah.'],
  ],
};

export function renderShortcuts(item, selected) {
  const entries = item.sections || shortcuts[item.shortcutKey ?? item.key];
  if (!entries) return '';
  const hasOverview = item.overview !== false;
  const options = hasOverview ? [['Utama', 'menu', item.title], ...entries] : entries;
  const buttons = options
    .map(
      ([label, icon, title], index) => `
      <button class="tc-admin-subitem" type="button" aria-pressed="${index === 0}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"
        data-view="${index}"${!item.sections && item.key === 'payments' ? ` data-scope="${index === 0 ? 'work' : 'personal'}"` : ''} data-heading="${escapeHtml(title)}"${item.key === 'order' && index === 0 ? ' data-order-list-link' : ''}${hasOverview && index === 0 ? ' data-overview' : ''}>
        <img class="tc-icon" src="../../../assets/images/icons/${icon}.svg" width="24" height="24" alt="">
        <span>${escapeHtml(label)}</span>
      </button>`,
    )
    .join('');
  return `    <nav class="tc-admin-subnav" data-section="${item.key}" aria-label="Pilihan ${escapeHtml(item.label)}"${item === selected ? '' : ' hidden'}>${buttons}
    </nav>`;
}
