export const relatedCategories = {
  laptop: ['aksesori', 'monitor', 'audio'],
  komputer: ['monitor', 'aksesori', 'ram'],
  prosesor: ['motherboard', 'ram', 'kartu-grafis'],
  motherboard: ['prosesor', 'ram', 'ssd-hdd'],
  'kartu-grafis': ['monitor', 'prosesor', 'ram'],
  ram: ['ssd-hdd', 'motherboard', 'prosesor'],
  'ssd-hdd': ['ram', 'motherboard', 'komputer'],
  monitor: ['komputer', 'aksesori', 'kartu-grafis'],
  audio: ['elektronik', 'aksesori', 'laptop'],
  elektronik: ['audio', 'aksesori', 'laptop'],
  aksesori: ['audio', 'monitor', 'laptop'],
};

// Illustrative feedback for the local wireframe.
export const categoryComments = {
  laptop:
    'Saya pakai untuk rapat video sambil membuka dokumen. Suara lawan bicara tetap jelas dan berpindah aplikasi terasa lancar.',
  komputer:
    'Ukurannya pas untuk meja kerja saya yang sempit. Masih ada ruang untuk monitor dan buku catatan.',
  prosesor:
    'Saya sempat ragu soal versi BIOS. Setelah dibantu cek seri motherboard, proses pemasangannya lancar.',
  motherboard:
    'Posisi slot memori mudah dijangkau saat merakit. RAM langsung terbaca saat PC dinyalakan.',
  'kartu-grafis':
    'Sebelum pesan, saya ukur ruang di casing. Kartunya pas dan masih ada ruang untuk kabel daya.',
  ram: 'Setelah dipasang, kapasitas memori langsung terbaca. Sekarang bisa membuka lebih banyak tab saat bekerja.',
  'ssd-hdd':
    'Kapasitasnya cukup untuk menyimpan koleksi foto dan video keluarga. Pemindahan berkas berjalan lancar.',
  monitor:
    'Teks terlihat jelas saat saya membuka dua dokumen berdampingan. Ukurannya pas untuk meja kerja.',
  audio: 'Mudah dipasangkan dengan ponsel. Suara percakapan di podcast terdengar jelas.',
  elektronik: 'Layar mudah dibaca saat jalan pagi. Menghubungkannya ke ponsel juga cepat.',
  aksesori: 'Meja jadi lebih rapi tanpa tambahan kabel. Saya pakai setiap hari untuk bekerja.',
};
