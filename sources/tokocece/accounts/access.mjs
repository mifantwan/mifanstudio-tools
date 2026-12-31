import { signupRoles } from './enrollment.mjs';
import { page, link, form, field, email, password, code } from './components.mjs';

const privacy = `<p class="tc-account-note">Pelajari cara kami menggunakan data di <a href="${page('policies/privacy.html')}">Kebijakan Privasi</a>.</p>`;
const guest = `<a class="tc-account-guest" href="${page('collection/index.html')}">Belanja tanpa masuk <span aria-hidden="true">→</span></a>`;
const help = `<a href="${page('support/contact.html')}">Hubungi tim Toko Cece</a>`;
function verification(from, next, label, title = 'Periksa emailmu') {
  return [
    title,
    'Masukkan 6 digit dari email Toko Cece. Kamu bisa menempelkan seluruh kode sekaligus.',
    '<p class="tc-account-note">Pratinjau privat · Gunakan kode contoh 123456. Email tidak dikirim.</p>' +
      form(next, code(), label) +
      `<div class="tc-account-between">${link(from, 'Ubah email')}<button type="button" data-resend hidden>Kirim ulang kode</button></div>
    <details class="tc-account-hint"><summary>Kode belum masuk?</summary><p>Periksa folder spam dan ejaan alamat email. Jika kamu menerima beberapa kode, gunakan yang terbaru. ${help} jika masih terkendala.</p></details>`,
  ];
}

export const accessPages = {
  login: [
    'Masuk ke Toko Cece',
    'Akses favorit, pesanan, dan jadwal layanan dengan kode dari emailmu.',
    form('verify', email(), 'Kirim kode masuk') +
      `<div class="tc-account-divider">atau</div>
    ${link('password', 'Masuk dengan kata sandi', 'tc-button tc-button--outline')}
    <p class="tc-account-center">Belum punya akun? ${link('signup', 'Daftar')}</p>${guest}`,
  ],
  verify: verification('login', 'user/index', 'Verifikasi dan masuk'),
  signup: [
    'Buat akun',
    'Pilih peran awal dan verifikasi emailmu.',
    form('verify-signup', signupRoles() + email(), 'Kirim kode verifikasi') +
      `<p class="tc-account-note">Dengan mendaftar, kamu menyetujui <a href="${page('policies/terms.html')}">Syarat dan Ketentuan</a>. Baca juga <a href="${page('policies/privacy.html')}">Kebijakan Privasi</a>.</p>
    <p class="tc-account-center">Sudah punya akun? ${link('login', 'Masuk')}</p>${guest}`,
  ],
  'verify-signup': verification('signup', 'complete-profile', 'Verifikasi email'),
  'complete-profile': [
    'Lengkapi profil',
    'Nama ini akan tampil di akunmu. Alamat pengiriman bisa ditambahkan nanti.',
    form(
      'user/index',
      field('display-name', 'Nama lengkap', { fill: 'name' }),
      'Simpan dan lanjutkan',
    ) + link('user/index', 'Lengkapi nanti', 'tc-account-center'),
  ],
  password: [
    'Masuk dengan kata sandi',
    'Gunakan email yang terhubung dengan akunmu.',
    form(
      'user/index',
      email() + password() + link('recovery', 'Lupa kata sandi?', 'tc-account-end'),
      'Masuk',
    ) +
      link('login', 'Gunakan kode email', 'tc-button tc-button--outline') +
      guest,
  ],
  recovery: [
    'Pulihkan akun',
    'Jika email ini terdaftar, gunakan kode verifikasi untuk membuat kata sandi baru.',
    form('verify-recovery', email(), 'Kirim kode pemulihan') +
      link('login', 'Kembali ke halaman masuk', 'tc-account-center') +
      `<p class="tc-account-note">Tidak bisa membuka email lama? ${help}.</p>`,
  ],
  'verify-recovery': verification(
    'recovery',
    'reset-password',
    'Lanjutkan',
    'Verifikasi pemulihan',
  ),
  'reset-password': [
    'Atur ulang kata sandi',
    'Pilih kata sandi baru yang hanya kamu gunakan di Toko Cece.',
    form('password', password(true), 'Simpan dan masuk kembali', { cancel: 'login' }),
  ],
  'request-review': [
    'Peninjauan permintaan',
    'Tim Toko Cece perlu memeriksa kepemilikan akun dan transaksi yang masih berlangsung sebelum penghapusan.',
    `<p data-request-review>Periksa email untuk langkah berikutnya. Jika kamu berubah pikiran, hubungi tim sebelum penghapusan selesai.</p>
    <a class="tc-button tc-button--primary" href="${page('support/contact.html')}">Hubungi tim Toko Cece</a>
    <a class="tc-account-center" href="${page('index.html')}">Kembali ke toko</a>` + privacy,
  ],
};
