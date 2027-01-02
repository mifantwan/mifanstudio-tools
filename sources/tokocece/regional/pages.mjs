import { renderBreadcrumbs } from '../ssr/format.mjs';

const sections = {
  buyer: [
    ['Pesanan saya', 'box'],
    ['Pembayaran pribadi', 'wallet'],
    ['Favorit', 'favorite'],
    ['Bandingkan', 'compare'],
    ['Alamat pengiriman', 'truck'],
  ],
  regions: [
    ['Wilayah aktif', 'map'],
    ['Daftarkan wilayah', 'compare'],
  ],
  team: [
    ['Direktori tim', 'identity'],
    ['Daftarkan anggota', 'invite'],
  ],
  orders: [
    ['Perlu tindakan', 'attention'],
    ['Tugas saya', 'star'],
    ['Riwayat', 'document'],
  ],
  payments: [
    ['Verifikasi bukti', 'shield'],
    ['Rekonsiliasi', 'document'],
    ['Alamat pembayaran', 'bank'],
  ],
  notifications: [
    ['Langganan', 'config'],
    ['Riwayat aktivitas', 'document'],
    ['Klien WhatsApp', 'chat'],
    ['Server email', 'mail'],
    ['Antrean pengiriman', 'clock'],
  ],
  profile: [
    ['Kontak & Mitra saya', 'phone'],
    ['Keamanan & 2FA', 'shield'],
    ['Penutupan akun', 'power'],
  ],
};

export const modules = [
  ['index', 'Ringkasan', 'grid'],
  ['orders', 'Pesanan wilayah', 'box'],
  ['payments', 'Pembayaran wilayah', 'payment'],
  ['team', 'Tim', 'people'],
  ['regions', 'Wilayah', 'pin'],
  ['notifications', 'Notifikasi', 'bell'],
  ['buyer', 'Belanja pribadi', 'cart'],
  ['profile', 'Profil', 'user'],
].map(([key, label, icon]) => ({
  key,
  label,
  icon,
  title: label,
  overview: key !== 'buyer',
  sections: sections[key]?.map(([name, image]) => [name, image, name]),
}));

export function regionalMain(item) {
  return `<div class="tc-member-overview tc-work-home" data-regional="${item.key}">
 ${renderBreadcrumbs([['Dasbor', 'index.html'], [item.key === 'index' ? 'Ringkasan Partner Wilayah' : item.label]])}
 <div data-regional-view></div>
 <p role="status" tabindex="-1" class="tc-regional-status" hidden></p>
 </div>`;
}
