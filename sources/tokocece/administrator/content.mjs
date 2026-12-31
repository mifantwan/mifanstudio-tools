export const adminPages = [
  {
    key: 'index',
    label: 'Ringkasan',
    title: 'Dasbor administrator',
    summary: 'Ringkasan operasional katalog, pesanan, layanan, dan publikasi Toko Cece.',
    icon: 'grid',
    sectionTitle: 'Status operasional platform',
    status: { label: 'Ringkasan hari ini', tone: 'info' },
    metrics: [
      ['Katalog aktif', '24 produk', '11 kategori perangkat & komponen PC'],
      ['Layanan toko', '3 alur layanan', 'Titip Cari, Inspeksi COD, dan Rakit PC'],
      ['Publikasi', '24 artikel Jurnal', '12 kategori & 8 tag panduan belanja'],
    ],
    disclosures: [
      [
        'Cakupan operasional harian',
        'Pantau antrean pembayaran masuk, penjadwalan agen inspeksi COD, ketersediaan komponen rakitan PC, serta pembaruan stok garansi toko 7 hari dari satu ruang kerja.',
      ],
      [
        'Integrasi data & penyimpanan',
        ' pada produksi Rust SSR, ringkasan ini membaca transaksi relasional dari PostgreSQL, katalog dokumen dari MongoDB, sesi aktif dari KeyDB, dan replikasi audit dari CouchDB.',
      ],
      [
        'Peran kerja bersama',
        'Shell ruang kerja yang sama melayani Agen, Mitra, Partner Wilayah, dan Administrator dengan pembatasan cakupan menu serta tindakan di sisi server.',
      ],
    ],
  },
  {
    key: 'order',
    label: 'Pesanan',
    title: 'Semua pesanan',
    overview: false,
    summary:
      'Tinjau pesanan masuk, konfirmasi stok, jadwal inspeksi, dan status pengiriman Toko Cece.',
    icon: 'cart',
    sectionTitle: 'Alur pemenuhan pesanan & layanan',
    status: { label: 'Verifikasi pembayaran', tone: 'warning' },
    metrics: [
      ['Pesanan', '4 pesanan', 'TC-1042, TC-1041, TC-1039, dan TC-1035'],
      ['Jasa layanan', 'Rp 100.000–200.000', 'Biaya dibayar di muka sebelum penugasan'],
      ['Pengiriman & ambil', '514 kota/kabupaten', 'Kurir ekspedisi, COD terverifikasi & Malang'],
    ],
    disclosures: [
      [
        'Verifikasi pembayaran sebelum pengerjaan',
        'Pesanan produk maupun layanan (Titip Cari, Inspeksi, dan Rakit PC) hanya diteruskan ke tahap pengemasan atau penjadwalan teknisi setelah pembayaran terkonfirmasi.',
      ],
      [
        'Pemisahan status pembayaran dan pelacakan',
        'Setiap nomor pesanan memisahkan rincian barang, riwayat pembayaran, serta tonggak pengiriman kurir atau progres pengerjaan layanan.',
      ],
      [
        'Pembatalan dan retur terstruktur',
        'Permintaan pembatalan, penukaran unit bergaransi 7 hari, dan pengembalian dana dicatat beserta alasan dan bukti pemeriksaan.',
      ],
    ],
  },
  {
    key: 'payments',
    overview: false,
    label: 'Pembayaran',
    title: 'Laporan pembayaran',
    icon: 'payment',
  },
  {
    key: 'product',
    label: 'Produk',
    title: 'Kelola produk',
    summary: 'Kelola daftar produk, varian spesifikasi, harga, dan status stok katalog Toko Cece.',
    icon: 'box',
    sectionTitle: 'Standar data katalog & spesifikasi',
    status: { label: '24 produk', tone: 'success' },
    metrics: [
      ['Perangkat & komponen', '11 kategori', 'Laptop, mini PC, prosesor, GPU, RAM, SSD, audio'],
      ['Label ketersediaan', '3 status stok', 'Garansi 7 hari, prapesan, dan referensi harga'],
      ['Opsi pembelian', 'Varian & langganan', 'Kondisi unit, garansi tambahan, kemasan & jadwal'],
    ],
    disclosures: [
      [
        'Urutan spesifikasi yang mudah dibandingkan',
        'Cantumkan kapasitas RAM sebelum penyimpanan pada ringkasan kartu produk agar pembeli dapat membandingkan perangkat langsung dari daftar katalog.',
      ],
      [
        'Registri pemformat kategori (Open/Closed)',
        'Modul spesifikasi menggunakan registri pemformat per kategori perangkat sehingga penambahan kategori perangkat keras baru tidak mengubah templat kartu produk.',
      ],
      [
        'Harga promo dan transparansi kondisi',
        'Tampilkan harga sebelumnya secara jelas saat promo aktif, serta bedakan penyesuaian harga unit standar, open box, dan rekondisi.',
      ],
    ],
  },
  {
    key: 'post',
    label: 'Artikel',
    title: 'Kelola artikel jurnal',
    summary: 'Tulis dan kelola panduan belanja, ulasan perangkat, dan kategori Jurnal Toko Cece.',
    icon: 'document',
    sectionTitle: 'Redaksi Jurnal & keterkaitan katalog',
    status: { label: '24 artikel terbit', tone: 'info' },
    metrics: [
      ['Kategori redaksi', '12 topik utama', 'Panduan belanja, komparasi, rakit PC & inspeksi'],
      ['Penanda topik', '8 tag aktif', '#Laptop, #Anggaran, #Upgrade, #COD & lainnya'],
      ['Moderasi diskusi', 'Tinjauan komentar', 'Komentar pembaca ditinjau sebelum ditayangkan'],
    ],
    disclosures: [
      [
        'Rekomendasi produk kontekstual di dalam artikel',
        'Setiap artikel Jurnal menautkan perangkat dan layanan yang relevan dari data katalog yang sama tanpa menyalin ulang harga secara manual.',
      ],
      [
        'Ilustrasi tema terang dan gelap otomatis',
        'Sampul artikel mendukung pasangan aset siang dan malam yang mengikuti pilihan tema pembaca tanpa pergeseran tata letak.',
      ],
      [
        'Moderasi komentar pembaca',
        'Formulir komentar pada halaman artikel menyediakan pratinjau lokal dan membutuhkan persetujuan redaksi pada server sebelum dipublikasikan.',
      ],
    ],
  },
  {
    key: 'template-generator',
    label: 'Generator templat',
    title: 'Generator templat',
    summary: 'Susun templat halaman dan konten katalog Toko Cece.',
    icon: 'desktop',
    sectionTitle: 'Arsitektur 5 lapisan & handoff Rust SSR',
    status: { label: '5 lapisan aset', tone: 'success' },
    metrics: [
      ['Lapisan CSS', '5 bundel terurut', 'tokens → elements → components → sections → pages'],
      [
        'Interaksi JS',
        'Pemuatan sesuai kebutuhan',
        'Hanya memuat modul yang cocok dengan markup halaman',
      ],
      [
        'Pemeriksaan statis',
        'Bebas runtime Node',
        'HTML murni, CSS light-dark() & JS browser asli',
      ],
    ],
    disclosures: [
      [
        'Urutan pemuatan bundel lapisan',
        'Muat kelima lembar gaya secara berurutan agar tata letak halaman langsung stabil sebelum skrip deferred selesai dijalankan oleh peramban.',
      ],
      [
        'Pemetaan manifest dan entrypoint rilis',
        'Server Rust membaca entrypoints.json sekali saat rilis untuk menyusun tautan CSS/JS, serta memetakan aset gambar melalui manifest.json.',
      ],
      [
        ' Kontrak komponen seragam (SOLID)',
        'Setiap penginisialisasi lapisan mengikuti tanda tangan mount/cleanup yang idempoten, menggunakan token --tc-*, dan memisahkan data dari templat tampilan.',
      ],
    ],
  },
];

const network = {
  key: 'network',
  label: 'Jaringan',
  title: 'Kelola jaringan',
  icon: 'people',
  overview: false,
};

const config = {
  overview: false,
  key: 'config',
  label: 'Konfigurasi',
  title: 'Konfigurasi toko',
  icon: 'config',
};

export const adminMenu = [...adminPages, network, config];

export const adminProfile = {
  key: 'profile',
  label: 'Profil',
  title: 'Profil administrator',
  summary: 'Kelola informasi akun dan keamanan akses administrator.',
  icon: 'user',
  sectionTitle: 'Identitas sesi & keamanan akses',
  status: { label: '2FA TOTP aktif', tone: 'success' },
  metrics: [
    ['Peran aktif', 'Administrator', 'Peran kerja saat ini'],
    [
      'Verifikasi masuk',
      'TOTP & kode email',
      'Perlindungan autentikasi dua langkah & kode darurat',
    ],
    ['Penyimpanan sesi', 'Terbatas per tab', 'Tidak menyimpan kredensial asli di peramban'],
  ],
  disclosures: [
    [
      'Perlindungan autentikasi dua langkah (2FA)',
      'Akun utama yang dibuat melalui panduan instalasi awal diamankan dengan aplikasi autentikator TOTP 6 digit serta 8 kode pemulihan darurat sekali pakai.',
    ],
    ['Ganti akun', 'Pilih Ganti akun untuk masuk kembali dengan akun kerja lain.'],
  ],
};

export const adminWorkspaces = [...adminMenu, adminProfile];
