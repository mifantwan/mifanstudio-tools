export const topics = {
  index: [
    'Pusat bantuan',
    'chat',
    'Temukan jawaban tentang pesanan, pengiriman, dan layanan Toko Cece.',
  ],
  guide: [
    'Cara belanja',
    'cart',
    'Pilih perangkat atau layanan, lalu selesaikan pesanan tanpa membuat akun.',
  ],
  orders: [
    'Ubah atau batalkan pesanan',
    'document',
    'Cek status pesanan sebelum meminta perubahan atau pembatalan.',
  ],
  subscriptions: [
    'Langganan',
    'box',
    'Tinjau jadwal pengiriman, minta perubahan, atau ajukan penghentian langganan.',
  ],
  shipping: ['Pengiriman', 'box', 'Cek estimasi ongkir dari Malang ke alamat tujuanmu.'],
  pickup: [
    'Ambil di Malang',
    'pin',
    'Pilih pengambilan gratis saat checkout dan tunggu konfirmasi sebelum datang.',
  ],
  delivery: [
    'Kendala pengiriman',
    'box',
    'Paket terlambat, belum diterima, atau rusak? Siapkan nomor pesanan dan kontak yang kamu gunakan saat checkout.',
  ],
  payment: ['Cara pembayaran', 'cart', 'Pilih metode pembayaran dan periksa status transaksi.'],
  cod: ['Jangkauan COD', 'pin', 'Cek rencana pertemuan dengan penjual dan kebutuhan inspeksi.'],
  warranty: ['Garansi & klaim', 'shield', 'Siapkan nomor pesanan dan rincian kendala perangkat.'],
  returns: [
    'Retur, penukaran & pengembalian dana',
    'document',
    'Siapkan rincian barang untuk meminta penukaran, retur, atau pengembalian dana.',
  ],
  contact: ['Hubungi kami', 'chat', 'Tanyakan produk atau layanan tanpa membuat akun.'],
};

export const questions = [
  [
    'pickup',
    'Kapan pesanan bisa diambil di Malang?',
    'Tunggu konfirmasi melalui email atau SMS yang berisi waktu dan lokasi pengambilan. Periksa kembali lokasi sebelum berangkat.',
  ],
  [
    'pickup',
    'Bagaimana jika saya perlu mengubah jadwal pengambilan?',
    'Hubungi tim dengan nomor pesanan dan waktu pengganti yang kamu inginkan. Tunggu konfirmasi jadwal baru.',
  ],
  [
    'delivery',
    'Paket terlambat atau resi belum diperbarui, apa yang perlu saya cek?',
    'Periksa estimasi kedatangan dan status terakhir di pelacakan pesanan. Jika estimasi sudah terlewati, sertakan nomor resi jika tersedia dan tanggal pembaruan terakhir.',
  ],
  [
    'delivery',
    'Status paket sudah diterima, tetapi barang belum sampai. Bagaimana?',
    'Periksa alamat pada pesanan dan tanyakan kepada orang di lokasi penerima. Jika paket belum ditemukan, pilih Paket belum diterima dan jelaskan hasil pengecekanmu.',
  ],
  [
    'delivery',
    'Bagaimana jika kemasan rusak saat paket tiba?',
    'Simpan kemasan dan dokumentasikan kondisi paket serta isinya. Jika produk rusak atau tidak lengkap, buka panduan retur dan penukaran.',
  ],
  [
    'guide',
    'Bagaimana cara memesan layanan?',
    'Pilih Titip Cari, Inspeksi, atau Rakit PC. Lengkapi rincian kebutuhan, masukkan layanan ke keranjang, lalu periksa biaya saat checkout.',
  ],
  [
    'orders',
    'Bisakah saya mengubah alamat atau produk?',
    'Sebelum checkout, ubah isi keranjang atau alamat langsung. Setelah memesan, cantumkan nomor pesanan dan rincian yang ingin diubah. Tim perlu memeriksa apakah pesanan sudah diproses.',
  ],
  [
    'orders',
    'Bagaimana cara membatalkan pesanan?',
    'Sebelum membayar, pilih Batalkan pesanan di halaman pembayaran, detail pesanan, atau hasil pelacakan. Konfirmasi untuk menyimpan pembatalan di riwayat. Jika saldo sudah terpotong, hubungi tim. Untuk paket yang sudah diterima, gunakan pengajuan retur.',
  ],
  [
    'subscriptions',
    'Apa bedanya sekali beli dan berlangganan?',
    'Sekali beli berlaku untuk satu pesanan. Untuk produk berlangganan, pilih pengiriman setiap 2 minggu, 1 bulan, atau 4 bulan. Ringkasan checkout menampilkan biaya pengiriman pertama.',
  ],
  [
    'subscriptions',
    'Bagaimana cara mengubah jadwal atau berhenti berlangganan?',
    'Cantumkan nomor pesanan dan kontak yang digunakan saat checkout. Sebutkan produk serta jadwal baru atau tanggal berhenti yang diinginkan. Tunggu konfirmasi sebelum pengiriman berikutnya.',
  ],
  [
    'returns',
    'Bisakah saya menukar barang dengan varian lain?',
    'Pilih Tukar barang, lalu tuliskan varian yang diterima dan pengganti yang diinginkan. Tunggu konfirmasi stok, selisih harga, serta petunjuk pengiriman dari tim.',
  ],
  [
    'contact',
    'Apa yang perlu saya sertakan dalam pertanyaan?',
    'Untuk konsultasi, sertakan kebutuhan dan anggaran. Untuk bantuan pesanan, gunakan kontak saat checkout dan sertakan nomor pesanan.',
  ],

  [
    'guide',
    'Bisakah saya belanja tanpa akun?',
    'Bisa. Isi nama dan satu kontak aktif, yaitu email atau nomor ponsel. Untuk pengiriman, masukkan alamat lengkap sebelum memilih tarif.',
  ],
  [
    'orders',
    'Bagaimana cara melacak pesanan?',
    'Gunakan nomor pesanan dan kontak yang sama dengan saat checkout. Pembaruan mengikuti kontak tersebut melalui email atau SMS.',
  ],
  [
    'shipping',
    'Kapan ongkir dihitung?',
    'Lengkapi provinsi, kota atau kabupaten, kecamatan, kode pos, serta jalan dan nomor rumah. Estimasi akan muncul sebelum kamu melanjutkan ke pembayaran.',
  ],
  [
    'shipping',
    'Bisa ambil sendiri di Malang?',
    'Pilih Ambil di Malang saat checkout. Tunggu konfirmasi lokasi dan waktu sebelum berangkat.',
  ],
  [
    'shipping',
    'Apakah semua layanan perlu alamat kirim?',
    'Titip Cari dan Inspeksi tidak memerlukan pengiriman produk saat dipesan. Untuk Rakit PC, pilih pengiriman atau pengambilan di Malang.',
  ],
  [
    'payment',
    'Metode pembayaran apa saja yang tersedia?',
    'Saat checkout, pilih transfer bank, QRIS, atau dompet digital.',
  ],
  [
    'payment',
    'Apa yang perlu dilakukan jika pembayaran tertunda?',
    'Periksa status di aplikasi pembayaran sebelum mencoba lagi. Jika saldo sudah terpotong, catat nomor transaksi dan hubungi tim kami.',
  ],
  [
    'payment',
    'Bagaimana menggunakan kartu hadiah?',
    'Gunakan sekali untuk produk di checkout. Sisa saldo hangus. Kode tersedia kembali jika pesanan dibatalkan.',
  ],
  [
    'cod',
    'Apakah COD tersedia di semua kota?',
    'Pengiriman nasional dan inspeksi saat COD berbeda. Jadwal inspeksi bergantung pada lokasi pertemuan dan ketersediaan teknisi.',
  ],
  [
    'cod',
    'Apakah biaya inspeksi termasuk harga laptop?',
    'Bayar jasa sebelum teknisi berangkat. Biaya hanya untuk pemeriksaan. Pembayaran laptop dilakukan secara terpisah kepada penjual.',
  ],
  [
    'warranty',
    'Produk mana yang memiliki garansi toko?',
    'Periksa label Garansi 7 hari pada stok Toko Cece dan rincian produk di pesananmu. Untuk barang dari penjual lain, cek ketentuan penjual tersebut.',
  ],
  [
    'warranty',
    'Apa yang perlu saya siapkan untuk klaim?',
    'Siapkan nomor pesanan, video pembukaan paket dan bukti masalah. Ajukan dalam 7 hari sejak barang diterima. Klaim setelah batas waktu ditolak.',
  ],
  [
    'returns',
    'Bagaimana jika barang yang diterima berbeda?',
    'Simpan kemasan, dokumentasikan kondisi barang, lalu jelaskan perbedaannya. Tunggu petunjuk pengembalian sebelum mengirim barang.',
  ],
  [
    'returns',
    'Kapan dana dikembalikan?',
    'Tim perlu meninjau permintaan terlebih dahulu. Jika disetujui, waktu penerimaan dana bergantung pada metode pembayaran.',
  ],
];
