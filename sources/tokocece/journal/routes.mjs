// Paths are relative to docs/pages. Only public metadata uses an absolute origin.
export const origin = 'https://tokocece.com';
export const journalFile = 'blogs/jurnal.html';
export const authorFile = 'author/tim-toko-cece.html';
export const feeds = [
  { file: 'blogs/jurnal.atom', type: 'application/atom+xml', label: 'Atom' },
  { file: 'blogs/jurnal.rss', type: 'application/rss+xml', label: 'RSS' },
];
export const publicUrl = file =>
  new URL((file.startsWith('author/') ? 'pages/' : '') + file, origin).href;
export const route = entry => '../pages/' + entry.file;
export const archiveFile = handle => 'blogs/jurnal/tagged/' + handle + '.html';

// Keep published handles stable when editorial titles or categories change.
const handles = {
  ssd: 'upgrade-ssd-atau-ram',
  audio: 'uji-headphone-nirkabel-untuk-rapat',
  komparasi: 'thinkpad-atau-latitude-untuk-kerja',
  keyboard: 'cara-membersihkan-keyboard-mekanis',
  laptop: 'spek-laptop-kuliah-5-jutaan',
  monitor: 'ukuran-monitor-untuk-meja-kecil',
  rakit: 'rakit-pc-gaming-7-juta',
  inspeksi: 'enam-cek-cod-laptop-bekas',
  kirim: 'perjalanan-laptop-malang-makassar',
  vr: 'headset-vr-tanpa-pc',
  budget: 'perbedaan-harga-laptop-spek-sama',
  titip: 'titip-cari-laptop-perjalanan-dinas',
  dock: 'sambungan-laptop-ke-monitor',
  kelas: 'uji-mikrofon-headset-kelas-daring',
  bersih: 'merawat-tombol-keyboard',
  tas: 'laptop-13-inci-untuk-kerja-mobile',
  upgrade: 'cek-slot-sebelum-menambah-ssd',
  paket: 'isi-paket-pengiriman-laptop',
  'ruang-vr': 'cara-headset-vr-membaca-ruangan',
  kantor: 'merancang-pc-kantor-mudah-diupgrade',
  layar: 'cara-memeriksa-layar-laptop',
  biaya: 'anggaran-laptop-dan-aksesori',
  ukuran: 'layar-13-atau-15-inci-untuk-spreadsheet',
  'titip-cari': 'cara-menulis-permintaan-titip-cari',
};
export function postFile({ id }) {
  if (!handles[id]) throw new Error('Missing article handle: ' + id);
  return 'blogs/jurnal/' + handles[id] + '.html';
}
