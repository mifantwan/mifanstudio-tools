import { renderBreadcrumbs } from '../ssr/format.mjs';

const sections = {
  regions: [
    ['Wilayah aktif', 'map'],
    ['Daftarkan wilayah', 'compare'],
  ],
  team: [
    ['Direktori tim', 'identity'],
    ['Daftarkan anggota', 'invite'],
    ['Arsip anggota', 'disk'],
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
    ['Kontak kerja', 'phone'],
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
  ['profile', 'Profil', 'user'],
].map(([key, label, icon]) => ({
  key,
  label,
  icon,
  title: label,
  sections: sections[key]?.map(([name, image]) => [name, image, name]),
}));

export function regionalMain(item) {
  return `<div class="tc-member-overview tc-work-home" data-regional="${item.key}">
 ${renderBreadcrumbs([['Partner Wilayah', 'index.html'], [item.label]])}
 <div data-regional-view></div>
 <p role="status" tabindex="-1" class="tc-regional-status"></p>
 </div>`;
}
