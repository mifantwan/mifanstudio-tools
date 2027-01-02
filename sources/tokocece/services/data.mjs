import { requestFees, videoFee } from './fees.mjs';
import { assemblyFee } from './parts.mjs';
import { formatRupiah } from '../ssr/format.mjs';
export const services = [
  {
    id: 'titip-cari',
    name: 'Titip Cari',
    icon: 'search',
    action: 'Mulai titip cari',
    summary:
      'Belum tahu model yang cocok? Ceritakan kebutuhanmu dan bandingkan pilihan perangkat yang kami carikan.',
    fact: `Jasa pencarian ${formatRupiah(requestFees['titip-cari'])}`,
    detail: 'Bayar jasa sebelum pencarian dimulai',
    process: 'Dari pencarian sampai serah terima',
    steps: [
      [
        'Tentukan kebutuhan',
        'Tentukan kebutuhan dan anggaran perangkat. Bayar jasa di checkout agar tim mulai mencari.',
      ],
      [
        'Periksa hasil pencarian',
        'Tim mengajukan minimal satu barang terverifikasi. Periksa kondisi, harga aktual dan bukti sebelum memutuskan.',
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
        'Tidak. Kamu hanya membayar jasa pencarian di awal. Jika kamu setuju membeli dari penjual luar, bayar harga perangkat langsung kepada penjual. Transaksi barang itu di luar perlindungan Toko Cece.',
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
      'Pilih Agen untuk COD laptop di titik temu atau Mitra untuk mengecek laptop, komponen PC, dan aksesori di toko.',
    fact: `${formatRupiah(requestFees.inspeksi)} per inspeksi`,
    detail: 'Tarif contoh · perangkat dibayar terpisah',
    process: 'COD laptop atau kunjungan toko',
    steps: [
      ['Sepakati jadwal', 'Sepakati pertemuan dengan penjual atau pilih toko Mitra.'],
      [
        'Bayar jasa inspeksi',
        'Agen menghubungi penjual untuk COD. Di toko, kamu bisa membawa perangkat sendiri atau meminta Mitra mengundang penjual.',
      ],
      [
        'Putuskan setelah melihat hasil',
        'Baca laporan lewat akun, email, atau WhatsApp. Jika setuju membeli saat COD, bayar harga perangkat kepada penjual luar. Transaksi barang itu di luar perlindungan Toko Cece.',
      ],
    ],
    faq: [
      [
        'Apakah teknisi bisa datang ke kotaku?',
        'Cari kota atau kabupaten di Wilayah. Agen hanya memeriksa laptop di titik temu yang disepakati dengan penjual. Untuk laptop, komponen PC, atau aksesori di toko, pilih Mitra.',
      ],
      [
        'Kapan saya membayar jasa inspeksi?',
        'Periksa rincian lalu bayar jasa saat checkout. Tugas dikirim ke Agen atau Mitra setelah pembayaran terverifikasi.',
      ],
      [
        'Bagaimana kalau saya tidak bisa hadir?',
        `Pilih panggilan video dengan tambahan ${formatRupiah(videoFee)} untuk mengikuti pemeriksaan dari jarak jauh.`,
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
    fact: `Jasa rakit ${formatRupiah(assemblyFee)} per PC`,
    detail: 'Stok dan kecocokan dicek tim',
    process: 'Sebelum PC dirakit',
    steps: [
      ['Pilih titik awal', 'Gunakan contoh sesuai kebutuhan atau tentukan komponen sendiri.'],
      ['Sesuaikan biaya', 'Bandingkan harga komponen dan cek perkiraan kebutuhan daya.'],
      [
        'Konfirmasi rakitan',
        'Tim memeriksa stok dan kecocokan. Spesifikasi dikunci setelah pembayaran terverifikasi. Penggantian komponen memerlukan persetujuanmu.',
      ],
    ],
    faq: [
      [
        'Apakah total yang muncul sudah final?',
        `Estimasi mencakup komponen pilihan dan jasa rakit ${formatRupiah(assemblyFee)} per PC. Tim akan mengonfirmasi stok dan harga akhir.`,
      ],
      [
        'Apakah semua komponen pasti cocok?',
        'Pilihan di formulir belum menjamin kompatibilitas. Tim akan mengecek kembali soket, jenis memori, daya, dan ukuran komponen.',
      ],
      [
        'Apa saja yang termasuk dalam estimasi?',
        'Setiap komponen dan jasa rakit dicantumkan terpisah di keranjang. Monitor, aksesori, dan sistem operasi hanya dihitung jika dipilih. Estimasi daya hanya mencakup komponen internal PC.',
      ],
    ],
  },
];
