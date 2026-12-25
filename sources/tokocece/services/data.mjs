export const services = [
  {
    id: 'titip-cari',
    name: 'Titip Cari',
    icon: 'search',
    action: 'Mulai titip cari',
    summary:
      'Belum tahu model yang cocok? Ceritakan kebutuhanmu dan bandingkan pilihan perangkat yang kami carikan.',
    fact: 'Sesuai anggaranmu',
    detail: 'Kamu pilih unit sebelum membeli',
    process: 'Dari pencarian sampai serah terima',
    steps: [
      ['Tentukan kebutuhan', 'Sebutkan aktivitas, spesifikasi penting, dan batas harga.'],
      [
        'Bandingkan pilihan',
        'Tinjau kondisi dan harga perangkat yang ditemukan. Kamu yang memilih unitnya.',
      ],
      [
        'Cek sebelum dikirim',
        'Tim memeriksa perangkat pilihanmu sebelum mengatur pengiriman atau serah terima.',
      ],
    ],
    faq: [
      [
        'Bagaimana kalau belum tahu modelnya?',
        'Sebutkan aplikasi atau pekerjaan yang paling sering kamu lakukan. Misalnya, laptop untuk kelas daring dan mengolah laporan.',
      ],
      [
        'Apakah anggaran langsung ditagihkan?',
        'Tidak. Anggaran adalah batas pencarian. Kamu meninjau harga dan kondisi unit sebelum memutuskan untuk membeli.',
      ],
      [
        'Apa yang dicek pada laptop bekas?',
        'Tim mengecek kondisi fisik, performa, baterai, dan fungsi port sebelum serah terima.',
      ],
    ],
  },
  {
    id: 'inspeksi',
    name: 'Inspeksi',
    icon: 'shield',
    action: 'Atur inspeksi',
    summary:
      'Sudah menemukan laptop bekas? Ajak teknisi mengecek enam bagian laptop saat COD sebelum kamu membayar.',
    fact: 'Rp 100.000 di Malang Kota',
    detail: 'Konfirmasi biaya untuk lokasi lain',
    process: 'Saat bertemu penjual',
    steps: [
      ['Sepakati jadwal', 'Tim mengonfirmasi lokasi COD, ketersediaan teknisi, dan biaya.'],
      [
        'Periksa bersama',
        'Teknisi menguji laptop dan menjelaskan temuan. Kamu juga bisa ikut lewat panggilan video.',
      ],
      [
        'Putuskan setelah melihat hasil',
        'Jika jadi membeli, bayarkan harga laptop langsung ke penjual.',
      ],
    ],
    faq: [
      [
        'Apakah teknisi bisa datang ke kotaku?',
        'Pemeriksaan tersedia di Malang Raya. Di luar Malang Kota, konfirmasikan jangkauan dan biaya sebelum membuat janji dengan penjual.',
      ],
      [
        'Kapan saya membayar jasa inspeksi?',
        'Biaya jasa dibayar setelah teknisi hadir di lokasi. Biaya ini terpisah dari harga laptop.',
      ],
      [
        'Bagaimana kalau saya tidak bisa hadir?',
        'Pilih panggilan video dengan tambahan Rp 20.000 untuk mengikuti pemeriksaan dari jarak jauh.',
      ],
    ],
  },
  {
    id: 'rakit-pc',
    name: 'Rakit PC',
    icon: 'desktop',
    action: 'Susun rakitan',
    summary:
      'Pilih rakitan untuk kerja atau bermain gim. Ganti komponen dan lihat perubahan biaya serta perkiraan daya.',
    fact: 'Estimasi per komponen',
    detail: 'Stok dan kecocokan dicek tim',
    process: 'Sebelum PC dirakit',
    steps: [
      ['Pilih titik awal', 'Gunakan contoh sesuai kebutuhan atau tentukan komponen sendiri.'],
      ['Sesuaikan biaya', 'Bandingkan harga komponen dan cek perkiraan kebutuhan daya.'],
      ['Konfirmasi rakitan', 'Tim memeriksa kecocokan, stok, dan harga akhir sebelum perakitan.'],
    ],
    faq: [
      [
        'Apakah total yang muncul sudah final?',
        'Total dihitung dari komponen yang kamu pilih. Stok dan harga akhir perlu dikonfirmasi dengan tim.',
      ],
      [
        'Apakah semua komponen pasti cocok?',
        'Pilihan di formulir belum menjamin kompatibilitas. Tim akan mengecek kembali soket, jenis memori, daya, dan ukuran komponen.',
      ],
      [
        'Apa saja yang termasuk dalam estimasi?',
        'Estimasi mencakup komponen yang tertera pada ringkasan. Monitor, aksesori, dan sistem operasi hanya dihitung jika dipilih. Estimasi daya hanya mencakup komponen internal PC.',
      ],
    ],
  },
];
