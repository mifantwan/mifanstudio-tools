const laptop = [
  ['Mesin dan suhu', 'Beban kerja, suhu dan respons'],
  ['RAM', 'Kapasitas, durasi uji dan kesalahan memori'],
  ['SSD dan hard disk', 'Kesehatan serta kecepatan baca/tulis'],
  ['Layar', 'Warna, bercak dan piksel mati'],
  ['Baterai', 'Kapasitas dan siklus pengisian'],
  ['Fisik dan koneksi', 'Engsel, keyboard, port, kamera, audio dan jaringan'],
];
const tests = {
  'ssd-hdd': ['Kesehatan penyimpanan', 'Kapasitas, data SMART dan hasil uji baca'],
  ram: ['Uji memori', 'Kapasitas terbaca, frekuensi dan jumlah galat saat pengujian'],
  prosesor: ['Beban dan suhu', 'Jumlah inti terbaca, suhu dan kestabilan saat diberi beban'],
  motherboard: ['Boot dan slot', 'POST, BIOS, slot RAM, PCIe dan port I/O'],
  'kartu-grafis': [
    'Grafis dan pendinginan',
    'Output video, artefak, suhu dan kipas saat uji beban',
  ],
  komputer: ['Sistem dan performa', 'Boot, prosesor, memori, penyimpanan, suhu dan port'],
  audio: ['Kualitas suara', 'Uji suara, distorsi dan respons tombol volume'],
  aksesori: ['Fungsi utama', 'Uji tombol, sensor, respons dan fitur sesuai jenis aksesori'],
  monitor: ['Panel dan gambar', 'Piksel mati, warna, resolusi dan frekuensi penyegaran'],
};
export function inspectionChecks(category) {
  if (category === 'laptop') return { title: 'Laptop', checks: laptop };
  if (['audio', 'aksesori', 'monitor', 'elektronik'].includes(category))
    return {
      title: 'Aksesori',
      checks: [
        ['Kondisi fisik', 'Periksa bodi, kabel, tombol dan bekas kerusakan'],
        ['Koneksi', 'Uji kabel, penerima USB atau pemasangan Bluetooth sesuai perangkat'],
        tests[category] || tests.aksesori,
        ['Daya dan kelengkapan', 'Sumber daya, adaptor dan aksesori bawaan yang dijanjikan'],
      ],
    };
  return {
    title: category === 'komputer' ? 'Komputer' : 'Komponen PC',
    checks: [
      ['Identitas dan spesifikasi', 'Cocokkan model dan spesifikasi dengan pesanan'],
      ['Kondisi fisik', 'Periksa konektor, pin, papan dan tanda kerusakan'],
      ['Kompatibilitas', 'Kecocokan antarmuka, daya dan perangkat uji'],
      ['Deteksi perangkat', 'Pastikan komponen dikenali BIOS atau sistem operasi'],
      tests[category] || ['Uji fungsi', 'Catat metode uji, hasil dan kestabilan komponen'],
    ],
  };
}
