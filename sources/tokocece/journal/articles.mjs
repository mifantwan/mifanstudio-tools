import { archive } from './archive.mjs';
// Local fixtures, newest first. The art key also identifies a story across sections.
const latest = [
  [
    'ssd',
    'Komponen PC',
    'SSD atau RAM, mana yang perlu kamu upgrade dulu?',
    5,
    'Perhatikan kapan laptop melambat. Waktu mulai yang lama dan aplikasi yang macet bisa punya penyebab berbeda.',
  ],
  [
    'audio',
    'Review Produk',
    'Mencoba headphone nirkabel untuk rapat seharian',
    4,
    'Kami menguji kenyamanan, mikrofon, dan baterai selama tiga sesi rapat.',
  ],
  [
    'komparasi',
    'Komparasi',
    'ThinkPad atau Latitude untuk kerja di luar kantor?',
    6,
    'Kami membawa dua laptop bisnis bekas untuk mencoba keyboard, port, dan bobotnya saat bepergian.',
  ],
  [
    'keyboard',
    'Tips & Tutorial',
    'Cara membersihkan keyboard mekanis tanpa melepas semua tombol',
    3,
    'Tiga langkah untuk mengangkat debu dan remah tanpa membongkar keyboard.',
  ],
  [
    'laptop',
    'Panduan Belanja',
    'Laptop kuliah Rp5 jutaan, pilih spek apa?',
    6,
    'Pilih laptop berdasarkan aplikasi kuliah dan sisakan anggaran untuk aksesori.',
  ],
  [
    'monitor',
    'Elektronik & Aksesori',
    'Memilih ukuran monitor untuk meja kerja kecil',
    4,
    'Bandingkan lebar panel dan kedalaman dudukan sebelum memilih layar 24 atau 27 inci.',
  ],
  [
    'rakit',
    'Rakit PC',
    'Rakit PC gaming dengan anggaran Rp7 juta',
    7,
    'Lihat pembagian biaya untuk bermain di 1080p dengan monitor yang sudah kamu punya.',
  ],
  [
    'inspeksi',
    'Inspeksi & Keamanan',
    '6 hal yang perlu dicek saat COD laptop bekas',
    5,
    'Pakai daftar ini saat bertemu penjual. Centang setiap bagian sebelum membayar.',
  ],
  [
    'kirim',
    'Cerita Toko Cece',
    'Dari Malang ke Makassar, perjalanan satu paket laptop',
    3,
    'Ikuti satu pesanan dari meja pemeriksaan di Malang sampai ke ruang kelas di Makassar.',
  ],
  [
    'vr',
    'Berita Teknologi',
    'Mengenal headset VR yang bisa dipakai tanpa PC',
    4,
    'Kami mencoba headset yang menjalankan aplikasi langsung di perangkat.',
  ],
  [
    'budget',
    'Harga & Tren Pasar',
    'Mengapa harga dua laptop dengan spek sama bisa berbeda?',
    5,
    'Selisih harga awal bisa hilang setelah biaya penggantian baterai ikut dihitung.',
  ],
  [
    'titip',
    'Laptop & Komputer',
    'Mencari laptop ringan untuk perjalanan dinas lewat Titip Cari',
    4,
    'Lewat Titip Cari, seorang pelanggan mencari laptop yang muat di tas dan siap untuk presentasi.',
  ],
].map(([id, category, title, minutes, excerpt]) => ({
  id,
  topic: id,
  category,
  title,
  minutes,
  excerpt,
}));

const older = archive.map(([id, topic, title, excerpt, heading, first, last]) => ({
  id,
  topic,
  title,
  excerpt,
  minutes: 2,
  category: latest.find(entry => entry.id === topic).category,
  content: `<h2>${heading}</h2><p>${first}</p><aside>${last}</aside>`,
}));

export const articles = [...latest, ...older].map((article, index) => {
  const date = new Date(Date.UTC(2026, 11, 22 - index));
  return {
    ...article,
    iso: date.toISOString().slice(0, 10),
    date: date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
});
