import { contactFields, deliveryFields, addressBook } from './profile.mjs';
import { customerOverview } from './orders.mjs';
import {
  account,
  page,
  link,
  row,
  form,
  field,
  password,
  confirmPassword,
  consent,
  code,
} from './components.mjs';

const home = 'user/index';
const profile = 'user/profile-address';
const security = 'user/security';
const mail = 'ayu@example.com';
export const userPages = {
  'user/index': ['Akun saya', 'Pantau pesanan dan layananmu di satu tempat.', customerOverview()],
  'user/orders': ['Pesanan dan layanan', '', customerOverview(true)],
  'user/profile-address': [
    'Profil dan alamat',
    'Kontak ini digunakan untuk pembelian produk dan pemesanan layanan.',
    form(home, contactFields, 'Simpan profil', { cancel: home }) + addressBook(),
  ],
  'user/security': [
    'Keamanan dan privasi',
    mail + ' · Berlaku untuk semua peran.',
    `<div data-security-hub></div>
    <nav class="tc-account-list" aria-label="Keamanan">
    ${row(account('user/change-password'), 'shield', 'Ubah kata sandi', 'Perbarui cara masuk dengan kata sandi')}
    ${row(page('policies/cookies.html'), 'document', 'Preferensi cookie', 'Atur penyimpanan di perangkat ini')}
    ${row(page('support/contact.html'), 'chat', 'Minta salinan data', 'Hubungi tim sebelum menutup akun')}
    ${row(account('user/delete-account'), 'user', 'Hapus akun', 'Tinjau dampaknya pada seluruh peran')}
    </nav>${link(home, 'Kembali ke akun', 'tc-account-center')}`,
  ],
  'user/logout': [
    'Keluar dari akun?',
    'Semua peran di perangkat ini akan keluar. Masuk kembali dengan ' + mail + '.',
    form('login', '', 'Keluar', { cancel: home, icon: 'logout' }),
  ],
  'user/delete-account': [
    'Hapus akun',
    'Tinjau dampak penghapusan untuk ' + mail + '.',
    `<div data-delete-guard></div>
    <ul class="tc-account-effects"><li>Semua peran, profil, dan alamat tersimpan tidak bisa diakses lagi.</li>
    <li>Akun tidak dapat dihapus selama masih ada pesanan produk atau layanan yang aktif.</li>
    <li>Catatan transaksi tertentu mungkin tetap disimpan. <a href="${page('policies/privacy.html')}">Baca kebijakan privasi</a>.</li></ul>
    ${link(security, 'Pertahankan akun', 'tc-button tc-button--outline')}
    ${link('user/confirm-delete', 'Lanjut ke konfirmasi', 'tc-account-warn tc-account-center')}`,
  ],
  'user/confirm-delete': [
    'Konfirmasi penghapusan',
    'Masukkan kode 6 digit dari email ' + mail + ' untuk mengajukan permintaan.',
    form(
      'request-review',
      code() +
        consent(
          'acknowledge',
          'Saya memahami bahwa akun yang sudah dihapus tidak bisa dipulihkan.',
        ),
      'Ajukan penghapusan',
      { cancel: security, danger: true },
    ) + '<button type="button" data-resend hidden>Kirim ulang kode</button>',
  ],
  'user/change-password': [
    'Ubah kata sandi',
    'Gunakan kata sandi yang berbeda dari sebelumnya untuk mencegah pengambilalihan akun.',
    form(
      security,
      `<div class="tc-antitheft-banner" role="note">
        <strong>Perlindungan anti-pembajakan akun</strong>
        <span>Tim Toko Cece tidak pernah meminta kata sandi atau kode 2FA melalui WhatsApp/telepon. Mengganti kata sandi akan mengakhiri sesi mencurigakan di perangkat lain.</span>
      </div>` +
        field('current-password', 'Kata sandi saat ini', {
          type: 'password',
          fill: 'current-password',
        }) +
        `<div class="tc-password-pair" data-password-pair>${password(true)}${confirmPassword()}</div>` +
        `<div class="tc-password-meter" id="password-rules-hint" data-password-meter aria-live="polite">
          <span data-rule="len">8+ karakter</span>
          <span data-rule="mix">Huruf &amp; angka</span>
          <span data-rule="match">Konfirmasi sama</span>
          <span class="tc-sr-only" data-password-status></span>
        </div>` +
        '<label class="tc-account-check"><input type="checkbox" id="revoke-on-password" checked><span>Akhiri semua sesi login di perangkat lain (disarankan)</span></label>',
      'Simpan kata sandi',
      {
        cancel: security,
        icon: 'shield',
      },
    ) + link('recovery', 'Lupa kata sandi?', 'tc-account-center'),
  ],
  'user/add-address': [
    'Tambah alamat',
    'Cantumkan detail yang memudahkan kurir menemukan alamatmu.',
    form(profile, deliveryFields, 'Simpan alamat', { cancel: profile, icon: 'box' }),
  ],
  'user/edit-address': [
    'Ubah alamat',
    'Perubahan berlaku untuk pesanan berikutnya.',
    form(profile, deliveryFields, 'Simpan perubahan', { cancel: profile, icon: 'box' }),
  ],
  'user/remove-address': [
    'Hapus alamat?',
    'Alamat ini akan dihapus dari buku alamat bersama.',
    form(profile, '<p data-remove-info></p>', 'Hapus alamat', {
      cancel: profile,
      danger: true,
      icon: 'box',
    }),
  ],
};
