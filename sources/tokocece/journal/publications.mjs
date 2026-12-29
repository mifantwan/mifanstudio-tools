import { archiveFile, authorFile } from './routes.mjs';
import { articles } from './articles.mjs';
import { layouts } from './layouts.mjs';

export const author = {
  file: authorFile,
  legacy: 'blogs/author/index.html',
  name: 'Tim Toko Cece',
  description:
    'Dari Malang, kami menulis panduan memilih laptop, memeriksa unit bekas, dan merakit PC untuk pembaca di seluruh Indonesia.',
  image: 'brand/store-profile.jpg',
  items: articles,
};

const introductions = {
  laptop:
    'Mulai dari kebutuhan kuliah hingga batas anggaran, susun kriteria perangkat yang kamu cari.',
  ssd: 'Kenali slot, kapasitas, dan kompatibilitas komponen sebelum melakukan upgrade.',
  audio: 'Catatan pemakaian perangkat sehari-hari, dari kenyamanan hingga kejernihan suara.',
  komparasi: 'Bandingkan ukuran, fitur, dan kenyamanan perangkat untuk pekerjaanmu.',
  keyboard: 'Langkah praktis untuk menjaga perangkat tetap bersih dan nyaman digunakan.',
  monitor: 'Pilih ukuran layar dan sambungan yang sesuai dengan meja kerjamu.',
  rakit: 'Rencanakan komponen PC untuk kerja dan bermain sesuai anggaran.',
  inspeksi: 'Pelajari apa yang perlu diuji sebelum menyetujui pembelian laptop bekas.',
  kirim: 'Ikuti perjalanan perangkat dari meja pengecekan di Malang sampai ke tujuan.',
  vr: 'Kenali cara kerja teknologi baru dan manfaatnya dalam penggunaan sehari-hari.',
  budget: 'Hitung biaya perangkat dan aksesori sebelum membandingkan penawaran.',
  titip: 'Temukan laptop yang nyaman dibawa untuk bekerja di berbagai tempat.',
};

export const categories = Object.entries(introductions).map(([topic, description]) => {
  const items = articles.filter(item => item.topic === topic);
  return {
    file: archiveFile(layouts[topic][0]),
    legacy:
      'blogs/category/' +
      (topic === 'laptop' ? 'index' : 'kategori-' + layouts[topic][0]) +
      '.html',
    name: items[0].category,
    image: 'journal/' + topic + '.webp',
    description,
    items,
    topic,
  };
});

const topics = [
  [
    'laptop',
    'Laptop',
    'laptop komparasi ssd inspeksi kirim budget titip dock tas upgrade paket layar biaya ukuran titip-cari',
  ],
  ['anggaran', 'Anggaran', 'budget biaya laptop rakit titip-cari'],
  ['upgrade', 'Upgrade', 'ssd upgrade kantor rakit'],
  ['kerja', 'Kerja', 'audio komparasi monitor titip dock tas kantor ukuran'],
  ['aksesori', 'Aksesori', 'audio keyboard monitor dock kelas bersih biaya'],
  ['cod', 'COD', 'inspeksi layar'],
  ['pengiriman', 'Pengiriman', 'kirim paket'],
  ['vr', 'VR', 'vr ruang-vr'],
];

export const tags = topics.map(([slug, name, ids]) => {
  const keys = new Set(ids.split(' '));
  const items = articles.filter(item => keys.has(item.id));
  if (items.length !== keys.size) throw new Error('Unknown article in ' + name);
  return {
    file: archiveFile(slug),
    legacy: 'blogs/tag/' + (slug === 'laptop' ? 'index' : slug) + '.html',
    name: '#' + name,
    items,
    description: 'Kumpulan artikel Toko Cece dengan topik ' + name + '.',
  };
});
