import { escapeHtml } from './ssr/format.mjs';

// Illustrative customer feedback for the local wireframe.
const reviews = [
  [
    'Raka Pratama',
    'Surabaya',
    'ThinkPad T14s',
    'Garansi',
    'Layar sentuh responsif dan kondisi unit sesuai laporan pemeriksaan.',
  ],
  [
    'Nadya Kusuma',
    'Bandung',
    'MacBook Air M1',
    'Stok toko',
    'Tim membantu memilih spesifikasi untuk desain. Semua port berfungsi.',
  ],
  [
    'Dimas Saputra',
    'Malang',
    'Inspeksi',
    'Cek COD',
    'Laporan kondisi SSD dan baterai membantu saya memutuskan sebelum bayar.',
  ],
  [
    'Sinta Maharani',
    'Medan',
    'Ryzen 5 5600G',
    'Rakit PC',
    'Kabel tertata rapi. Hasil uji suhu juga disertakan bersama rakitan.',
  ],
  [
    'Rani Putri',
    'Bogor',
    'Laptop kuliah',
    'Titip Cari',
    'Dua pilihan masuk anggaran. Saya pilih yang lebih ringan untuk dibawa ke kampus.',
  ],
  [
    'Arif Wijaya',
    'Semarang',
    'SSD 1 TB',
    'Komponen',
    'SSD langsung terbaca. Pengiriman terlambat sehari, tapi resinya mudah dilacak.',
    4,
  ],
  [
    'Maya Sari',
    'Denpasar',
    'Monitor 24 inci',
    'Pengiriman',
    'Sudut layar dilindungi dengan baik. Panel aman saat dibuka.',
  ],
  [
    'Bayu Hadi',
    'Makassar',
    'RAM DDR4',
    'Komponen',
    'Tim membantu cek tipe memori sebelum saya memesan. RAM cocok di laptop saya.',
  ],
  [
    'Lina Wati',
    'Solo',
    'Mini PC',
    'Stok toko',
    'Ukurannya pas di meja kasir dan sudah saya pakai untuk cetak struk.',
  ],
  [
    'Rio Akbar',
    'Depok',
    'PC desain',
    'Rakit PC',
    'Saya bisa mengganti kapasitas SSD sekaligus melihat selisih harga.',
  ],
  [
    'Ayu Lestari',
    'Malang',
    'Laptop bekas',
    'Inspeksi',
    'Teknisi menunjukkan kondisi engsel dan layar lewat panggilan video.',
  ],
  [
    'Rizky Ananda',
    'Bandung',
    'Headphone',
    'Audio',
    'Paket tiba dengan bantalan lengkap. Koneksi ke laptop lancar.',
  ],
];

const feedback = [
  ['Dina', 'Malang', '', 'Pemakaian', ''],
  [
    'Rizky',
    'Bandung',
    '',
    'Pengiriman',
    'Barang sampai dalam kondisi baik. Pengiriman mundur sehari, tapi tim Toko Cece membantu mengecek resinya.',
    4,
  ],
  [
    'Ayu',
    'Surabaya',
    '',
    'Kelengkapan',
    'Saya tanya isi paket sebelum membeli. Jawabannya jelas dan semua yang saya pilih ada di dalam kotak.',
  ],
  [
    'Amira',
    'Depok',
    '',
    'Pesanan',
    'Pesanan sesuai pilihan. Saya bisa mengecek detailnya sebelum paket dikirim.',
  ],
  [
    'Andi',
    'Semarang',
    '',
    'Kemasan',
    'Paket terlindungi dengan baik dan nomor resi mudah dilacak.',
  ],
  [
    'Tia',
    'Bekasi',
    '',
    'Garansi',
    'Balasan agak lama, tetapi penjelasan tentang garansinya lengkap.',
    4,
  ],
];

function reviewItem(assets, [name, city, product, tag, comment, score = 5]) {
  const star = `<img src="${assets}images/icons/star.svg" alt="">`;
  return `<article class="tc-review-body">
      <div class="tc-review-meta">
        <span class="tc-review-stars" role="img" aria-label="${score} dari 5 bintang">${star.repeat(score)}</span>
        <span class="tc-review-tag">${escapeHtml(tag)}</span>
      </div>
      <p${comment ? '' : ' data-comment'}>${escapeHtml(comment)}</p>
      <div class="tc-review-author">
        <span class="tc-review-avatar" aria-hidden="true">${escapeHtml(
          name
            .split(' ')
            .map(word => word[0])
            .join(''),
        )}</span>
        <div><strong>${escapeHtml(name)}</strong><small>${escapeHtml(city)}${product ? ' · ' + escapeHtml(product) : ''}</small></div>
      </div>
  </article>`;
}

export function reviewContent(
  assets,
  { product = null, comment = '', all = false, href = '', prefix = '', limit = 8 } = {},
) {
  const items = product
    ? feedback.map(([name, city, model, tag, text, rating]) => [
        name,
        city,
        model,
        tag,
        text || comment,
        rating ?? 5,
      ])
    : reviews;
  const heading = all ? 'h1' : 'h2';
  const id = prefix + 'reviews-title';
  const score = (items.reduce((sum, row) => sum + (row[5] ?? 5), 0) / items.length)
    .toFixed(1)
    .replace('.', ',');
  const entries = all ? items : items.slice(0, limit);
  return `<div class="tc-reviews-head">
    <div class="tc-reviews-title">
      <${heading} id="${id}">Ulasan pembeli</${heading}>
      <span class="tc-reviews-summary"><img class="tc-icon" src="${assets}images/icons/star.svg" alt="Nilai"><strong${product ? ' data-score' : ''}>${escapeHtml(product?.rating || `${score} (${items.length} ulasan)`)}</strong></span>
    </div>
    ${product ? `<span data-review-title>${escapeHtml(product.title)}</span>` : ''}
    ${href ? `<a class="tc-reviews-all" href="${href}" aria-label="Lihat semua ulasan pembeli">Lihat semua <img class="tc-icon" src="${assets}images/icons/arrow.svg" alt=""></a>` : ''}
${
  all
    ? ''
    : `    <div class="tc-review-nav" hidden>
      <button type="button" aria-controls="${prefix}daftar-ulasan" aria-label="Ulasan sebelumnya">‹</button>
      <button type="button" aria-controls="${prefix}daftar-ulasan" aria-label="Ulasan berikutnya">›</button>
    </div>`
}
  </div>
  <div class="tc-reviews-list" id="${prefix}daftar-ulasan" role="region" aria-labelledby="${id}"${all ? '' : ' tabindex="0"'}>
    ${entries.map(row => reviewItem(assets, row)).join('\n    ')}
  </div>`;
}
