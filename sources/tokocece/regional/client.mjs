import { field } from '../accounts/components.mjs';
// Sample values belong only to the static installation preview.
export const installation = {
  id: 'PW-01',
  client: 'malang.tokocece.example',
  master: 'auth.tokocece.example',
};
export const services = {
  regions: 'Wilayah',
  team: 'Agen dan Mitra',
  orders: 'Pesanan',
  payments: 'Keuangan',
  notifications: 'Email dan WhatsApp',
  profile: 'Profil',
  buyer: 'Belanja pribadi',
  mitra: 'Ketersediaan Mitra',
};
export const sampleKeys = { keyId: 'DEMO-PW-01', pairingKey: 'MALANG-DEMO' };
const { id, client, master } = installation;
const action = (key, label, variant = 'primary') =>
  `<button class="tc-button tc-button--${variant}" type="button" data-connect-action="${key}">${label}</button>`;
const info = `<dl class="tc-account-summary"><dt>Klien</dt><dd>${client}</dd><dt>Partner</dt><dd>Malang Raya · ${id}</dd><dt>Server utama</dt><dd>${master}</dd></dl>`;
const back = '<a class="tc-account-center" href="client-connect.html">Kembali ke koneksi</a>';
const check = action('check', 'Periksa dan sinkronkan');
const views = {
  connect: [
    'Hubungkan server Partner',
    'Masukkan kunci dari server utama. Layanan aktif setelah Administrator menyetujui instalasi dan sinkronisasi selesai.',
    info +
      `<form class="tc-account-form" data-pair method="post" autocomplete="off">
    ${field('client-key-id', 'ID kunci', { attrs: 'maxlength="128" spellcheck="false" data-key-id' })}
    ${field('client-pairing-key', 'Kunci pemasangan', { type: 'password', attrs: 'maxlength="256" data-pairing-key' })}
    ${action('sample', 'Isi kunci contoh', 'outline')}
    <button type="submit" class="tc-button tc-button--primary">Ajukan koneksi</button></form>` +
      action('check', 'Periksa koneksi', 'outline'),
  ],
  pending: [
    'Menunggu Administrator',
    'Kunci telah diterima. Semua layanan masih terkunci sampai Administrator menyetujui server ini.',
    info +
      check +
      '<details data-preview-help><summary>Uji persetujuan di pratinjau</summary><p>Buka tab baru di peramban yang sama. Masuk sebagai admin@contoh.com dengan kode 123456. Tinjau koneksi di Ringkasan, lalu kembali ke sini.</p><a href="login.html" target="_blank" rel="noopener">Masuk sebagai Administrator di tab baru ↗</a></details>',
  ],
  connected: [
    'Koneksi aktif',
    'Administrator telah menyetujui instalasi. Semua layanan telah disinkronkan.',
    info +
      '<details><summary>Layanan tersinkron</summary><ul>' +
      Object.values(services)
        .map(label => '<li>' + label + '</li>')
        .join('') +
      '</ul></details>' +
      action('open', 'Buka dasbor') +
      action('check', 'Sinkronkan lagi', 'outline') +
      action('disconnect', 'Putuskan koneksi', 'outline'),
  ],
  denied: [
    'Koneksi ditolak',
    'Periksa kunci dan izin instalasi dengan Administrator sebelum mengajukan ulang.',
    back,
  ],
  expired: [
    'Koneksi berakhir',
    'Kunci kedaluwarsa atau izin telah dicabut. Ajukan koneksi baru untuk mengaktifkan layanan.',
    back,
  ],
  offline: [
    'Sinkronisasi tertunda',
    'Layanan dikunci sampai server utama dapat memverifikasi dan menyinkronkan semua layanan.',
    check + back,
  ],
  // Old bookmarks cannot authorize a client.
  ...Object.fromEntries(
    ['signin', 'authorize', 'callback'].map(key => [
      key,
      ['Koneksi dengan kunci', 'Gunakan kunci pemasangan dan persetujuan Administrator.', back],
    ]),
  ),
};
export const clientPages = Object.fromEntries(
  Object.entries(views).map(([key, [title, description, body]]) => [
    'client-' + key,
    [
      title,
      description,
      `<div class="tc-account-form" data-client-page="${key}" data-connection-mode="preview">
    <p class="tc-account-note" data-preview-help>Simulasi · Gunakan kunci contoh saja.</p>
    ${body}<p role="status" tabindex="-1" hidden></p></div>`,
    ],
  ]),
);
