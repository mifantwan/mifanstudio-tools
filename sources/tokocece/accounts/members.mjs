import { regionField } from '../ssr/region-field.mjs';
import { customerOverview } from './orders.mjs';
import {
  account,
  page,
  link,
  row,
  form,
  field,
  email,
  password,
  consent,
  code,
} from './components.mjs';

const home = 'user/index';
const profile = 'user/profile-address';
const security = 'user/security';
const name = 'Ayu Pratiwi';
const mail = 'ayu@example.com';
const phone = () =>
  field('mobile', 'Nomor ponsel', { type: 'tel', fill: 'tel', value: '0812 0000 0012' });
const personal =
  field('full-name', 'Nama lengkap', { fill: 'name', value: name }) + email(mail) + phone();
const address = (edit = false) =>
  field('recipient', 'Nama penerima', { fill: 'name', value: edit ? name : '' }) +
  (edit ? phone() : field('mobile', 'Nomor ponsel', { type: 'tel', fill: 'tel' })) +
  field('street', 'Alamat lengkap', {
    fill: 'street-address',
    value: edit ? 'Jl. Melati 12, Lowokwaru' : '',
    placeholder: 'Jalan, nomor, kelurahan, kecamatan',
  }) +
  regionField({ value: edit ? 'Kota Malang' : '' }) +
  field('province', 'Provinsi', { fill: 'address-level1', value: edit ? 'Jawa Timur' : '' }) +
  field('postal', 'Kode pos', {
    fill: 'postal-code',
    value: edit ? '65141' : '',
    attrs: 'inputmode="numeric" pattern="[0-9]{5}"',
  }) +
  `<label class="tc-account-check"><input type="checkbox"${edit ? ' checked' : ''}>Jadikan alamat utama</label>`;

export const userPages = {
  'user/index': ['Akun saya', 'Pantau pesanan dan layananmu di satu tempat.', customerOverview()],
  'user/orders': ['Pesanan dan layanan', '', customerOverview(true)],
  'user/profile-address': [
    'Profil dan alamat',
    'Kontak ini digunakan untuk pembelian produk dan pemesanan layanan.',
    form(home, personal, 'Simpan profil', { cancel: home }) +
      `<section class="tc-account-address"><div class="tc-account-between"><div class="tc-account-address-title"><h2>Alamat tersimpan</h2><span class="tc-badge tc-badge--info">Utama</span></div>${link('user/add-address', '+ Tambah alamat')}</div>
    <p><strong>${name}</strong><br>Jl. Melati 12, Lowokwaru<br>Kota Malang, Jawa Timur 65141</p>
    <div class="tc-account-between">${link('user/edit-address', 'Ubah alamat')}${link('user/remove-address', 'Hapus alamat', 'tc-account-warn')}</div></section>`,
  ],
  'user/security': [
    'Keamanan dan privasi',
    mail + ' · Berlaku untuk semua peran.',
    `<nav class="tc-account-list" aria-label="Keamanan">
    ${row(account('user/change-password'), 'shield', 'Ubah kata sandi', 'Perbarui cara masuk dengan kata sandi')}
    ${row(page('policies/cookies.html'), 'document', 'Preferensi cookie', 'Atur penyimpanan di perangkat ini')}
    ${row(page('support/contact.html'), 'chat', 'Minta salinan data', 'Hubungi tim sebelum menutup akun')}
    ${row(account('user/delete-account'), 'user', 'Hapus akun', 'Tinjau dampaknya pada seluruh peran')}
    </nav>${link(home, 'Kembali ke akun', 'tc-account-center')}`,
  ],
  'user/logout': [
    'Keluar dari akun?',
    'Semua peran di perangkat ini akan keluar. Masuk kembali dengan ' + mail + '.',
    form('login', '', 'Keluar', { cancel: home }),
  ],
  'user/delete-account': [
    'Hapus akun',
    'Tinjau dampak penghapusan untuk ' + mail + '.',
    `<ul class="tc-account-effects"><li>Semua peran, profil, dan alamat tersimpan tidak bisa diakses lagi.</li>
    <li>Penghapusan akun tidak membatalkan pesanan, langganan, atau penugasan aktif.</li>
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
    'Gunakan kata sandi yang berbeda dari sebelumnya.',
    form(security, password() + password(true), 'Simpan kata sandi', { cancel: security }) +
      link('recovery', 'Lupa kata sandi?', 'tc-account-center'),
  ],
  'user/add-address': [
    'Tambah alamat',
    'Cantumkan detail yang memudahkan kurir menemukan alamatmu.',
    form(profile, address(), 'Simpan alamat', { cancel: profile }),
  ],
  'user/edit-address': [
    'Ubah alamat',
    'Perubahan berlaku untuk pesanan berikutnya.',
    form(profile, address(true), 'Simpan perubahan', { cancel: profile }),
  ],
  'user/remove-address': [
    'Hapus alamat?',
    'Jl. Melati 12, Lowokwaru, Kota Malang, Jawa Timur 65141.',
    form(profile, '', 'Hapus alamat', { cancel: profile, danger: true }),
  ],
};
