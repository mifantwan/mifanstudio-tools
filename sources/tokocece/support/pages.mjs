import { regionField } from '../ssr/region-field.mjs';
import { searchField } from '../ssr/search-field.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { addressFields, contactField } from '../shopping/guest.mjs';
import { applyPageShell, escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';
import { questions, topics } from './topics.mjs';

const icon = key => `<img class="tc-icon" src="../../assets/images/icons/${key}.svg" alt="">`;
const path = key => 'support/' + key + '.html';
const link = (file, label) => `<a href="../pages/${file}">${label}</a>`;
function topicLink(key, current) {
  const [title, art] = topics[key];
  const name = current && key === 'returns' ? 'Retur & pengembalian dana' : title;
  return `<a href="../pages/${path(key)}"${current === key ? ' aria-current="page"' : ''}>${icon(art)}${escapeHtml(name)}</a>`;
}
const keys = Object.keys(topics);

function navigation(current) {
  return `<nav class="tc-help-links" aria-label="Topik bantuan">${keys
    .map(key => topicLink(key, current))
    .join('')}${link('reviews/index.html', icon('star') + 'Ulasan pembeli')}</nav>`;
}

function faq(key) {
  return `<section class="tc-help-faq"><h2>Pertanyaan umum</h2>
 ${questions
   .filter(([topic]) => key === 'index' || topic === key)
   .map(
     ([topic, q, a]) =>
       `<details data-topic="${escapeHtml(topics[topic][0])}"><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p>${key === 'index' ? topicLink(topic) : ''}</details>`,
   )
   .join('')}
 <p data-empty hidden>Tidak ada jawaban yang cocok. Coba kata lain atau ${link(path('contact'), 'hubungi kami')}.</p></section>`;
}

function request(key) {
  const labels = {
    contact: ['Topik', ['Konsultasi produk', 'Pesanan', 'Pembayaran', 'Layanan']],
    delivery: [
      'Kendala',
      ['Paket terlambat', 'Resi belum diperbarui', 'Paket belum diterima', 'Kemasan rusak'],
    ],
    orders: [
      'Jenis permintaan',
      ['Ubah alamat', 'Ubah produk atau jumlah', 'Ubah jadwal layanan', 'Batalkan pesanan'],
    ],
    subscriptions: [
      'Permintaan langganan',
      ['Ubah jadwal pengiriman', 'Ubah alamat', 'Berhenti berlangganan'],
    ],
    returns: [
      'Jenis pengajuan',
      [
        'Tukar barang',
        'Barang tidak sesuai',
        'Kerusakan saat diterima',
        'Barang tidak lengkap',
        'Pengembalian dana',
      ],
    ],
    warranty: [
      'Jenis kendala',
      ['Tidak menyala', 'Layar atau baterai', 'Komponen bermasalah', 'Lainnya'],
    ],
  };
  const [label, choices] = labels[key];
  const detail = {
    contact: 'Pertanyaan',
    delivery: 'Kronologi, status terakhir, dan nomor resi jika ada',
    orders: 'Perubahan yang diinginkan atau alasan pembatalan',
    subscriptions: 'Produk dan perubahan langganan yang diinginkan',
    returns: 'Barang yang diterima dan penyelesaian yang diinginkan',
    warranty: 'Rincian produk dan kendala',
  }[key];
  return `<form class="tc-help-form" data-request>
 <h2>${key === 'contact' ? 'Tulis pertanyaan' : 'Siapkan pengajuan'}</h2>
 <div class="tc-flow-fields">
 <label>Nama lengkap<input name="customer" required maxlength="80" pattern=".*[^ ].*" placeholder="Nama kamu"></label>${contactField}
 <label>${label}<select class="tc-select" name="topic">${choices.map(choice => '<option>' + escapeHtml(choice) + '</option>').join('')}</select></label>
 <label>Nomor pesanan${key === 'contact' ? ' <small>Opsional</small>' : ''}<input name="order" maxlength="32" ${key === 'contact' ? '' : 'required pattern=".*[^ ].*"'} placeholder="TC-1024"></label></div>
 <label>${detail}<textarea name="message" rows="3" required maxlength="800" placeholder="Tuliskan hal yang ingin kamu sampaikan"></textarea></label>
 <button type="submit" class="tc-button tc-button--primary">Kirim ${key === 'contact' ? 'pesan' : 'pengajuan'}</button><output aria-live="polite" hidden></output></form>`;
}

function guide(heading, steps) {
  return `<section class="tc-help-form"><h2>${escapeHtml(heading)}</h2><ol class="tc-help-steps">${steps.map(([title, copy, file, label]) => `<li><strong>${escapeHtml(title)}</strong><p>${escapeHtml(copy)}</p>${link(file, label + ' →')}</li>`).join('')}</ol></section>`;
}

function content(key) {
  if (key === 'guide') {
    const steps = [
      [
        'Pilih produk atau layanan',
        'Periksa varian, jumlah, dan pilihan pembelian. Untuk layanan, isi kebutuhanmu sebelum menambahkannya ke keranjang.',
        'collection/index.html',
        'Jelajahi produk',
      ],
      [
        'Periksa keranjang',
        'Pastikan produk, layanan, dan jumlahnya sesuai. Pilih checkout untuk melanjutkan tanpa akun.',
        'cart.html',
        'Buka keranjang',
      ],
      [
        'Lengkapi kontak dan alamat',
        'Masukkan nama dan email atau nomor ponsel aktif. Untuk pengiriman, lengkapi alamat dan kode pos agar ongkir muncul.',
        path('shipping'),
        'Cek ongkir',
      ],
      [
        'Pilih pembayaran',
        'Periksa total dan metode pembayaran. Simpan nomor pesanan untuk melacak status dengan kontak yang sama.',
        path('payment'),
        'Lihat cara pembayaran',
      ],
    ];
    return guide('Belanja tanpa akun', steps);
  }
  if (key === 'pickup') {
    return guide('Cara mengambil pesanan', [
      [
        'Pilih Ambil di Malang',
        'Isi nama dan email atau nomor ponsel aktif. Pilih Ambil di Malang pada bagian pengiriman. Kamu tidak perlu mengisi alamat kirim.',
        'cart.html',
        'Buka keranjang',
      ],
      [
        'Periksa waktu dan lokasi',
        'Simpan nomor pesanan. Tunggu kabar bahwa barang siap diambil sebelum menuju titik temu.',
        'tracking.html',
        'Lacak pesanan',
      ],
      [
        'Tunjukkan nomor pesanan',
        'Cocokkan model, varian, dan kelengkapan produk saat mengambil barang. Jika jadwal berubah, hubungi tim terlebih dahulu.',
        path('contact'),
        'Hubungi tim',
      ],
    ]);
  }
  if (key === 'delivery') {
    return (
      request(key) + link(path('returns'), 'Produk rusak atau tidak lengkap? Lihat panduan retur →')
    );
  }
  if (key === 'shipping') {
    return `<form class="tc-help-form" data-estimate><h2>Estimasi ongkir</h2>${addressFields}
 <button type="submit" class="tc-button tc-button--primary">Hitung ongkir</button><output aria-live="polite" hidden></output></form>
    <div class="tc-flow-fields">${link(path('pickup'), 'Ambil di Malang →')}${link(path('delivery'), 'Kendala pengiriman →')}</div>`;
  }
  if (key === 'cod') {
    return `<form class="tc-help-form" data-city><h2>Cek lokasi pertemuan</h2><small>Konfirmasikan jadwal dengan teknisi.</small>${regionField()}
 <button type="submit" class="tc-button tc-button--primary">Cek jangkauan</button><output aria-live="polite" hidden></output>${link('services/inspeksi.html', 'Pilih jadwal inspeksi →')}</form>`;
  }
  if (key === 'payment') {
    return `<section class="tc-help-form"><h2>Pembayaran saat checkout</h2>${[
      ['Transfer bank', 'Periksa nominal dan nomor virtual account.'],
      ['QRIS', 'Pindai kode menggunakan aplikasi pembayaran pilihanmu.'],
      ['Dompet digital', 'Periksa detail dan konfirmasi dari aplikasi dompet digital.'],
    ]
      .map(([title, copy]) => `<div><strong>${title}</strong><p>${copy}</p></div>`)
      .join(
        '',
      )}${link('gift-card.html', 'Cara menggunakan kartu hadiah →')}${link('cart.html', 'Buka keranjang →')}</section>`;
  }
  return (
    request(key) +
    (key === 'orders' ? link(path('returns'), 'Paket sudah dikirim? Lihat panduan retur →') : '')
  );
}

function body(key) {
  const [name, , description] = topics[key];
  const crumbs =
    key === 'index'
      ? renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Pusat bantuan']])
      : renderBreadcrumbs([
          ['Beranda', '../pages/index.html'],
          ['Pusat bantuan', '../pages/' + path('index')],
          [name],
        ]);
  const heading = `${crumbs}
 <header class="tc-help-title tc-image-heading"><div><h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p>${link('tracking.html', 'Lacak pesanan tanpa akun →')}</div></header>`;
  const search = `<div class="tc-help-search">${searchField('Cari jawaban')}<output aria-live="polite">${questions.length} pertanyaan</output></div>`;
  return `<main id="main-content" class="tc-container tc-help" data-help="${key}">${heading}${key === 'index' ? search : ''}
 <div class="tc-help-layout">${navigation(key)}<div>${key === 'index' ? '' : content(key)}${faq(key)}
 ${key === 'contact' ? '' : `<aside>Masih butuh bantuan? ${link(path('contact'), 'Hubungi kami →')}</aside>`}</div></div></main>`;
}

export function helpLinks(html, prefix) {
  const a = (key, label) => `<a href="${prefix}${path(key)}">${label}</a>`;
  return html
    .replaceAll(
      /<li>(?:Garansi toko|<a href="[^"]*support\/warranty\.html">Garansi toko<\/a>)<\/li>/g,
      '<li>' + a('warranty', 'Garansi toko') + '</li>',
    )
    .replace(
      /<li>(?:Pengiriman ke seluruh Indonesia|<a href="[^"]*support\/shipping\.html">Pengiriman ke seluruh Indonesia<\/a>)<\/li>/,
      '<li>' + a('shipping', 'Pengiriman ke seluruh Indonesia') + '</li>',
    )
    .replaceAll(
      '<a href="' + prefix + 'services/index.html#faq-title">Pertanyaan umum</a>',
      a('index', 'Pusat bantuan'),
    )
    .replace(
      /(?:<button disabled>Tanya tim kami<\/button>|<a class="tc-button" href="[^"]*support\/contact\.html">Tanya tim kami<\/a>)/,
      `<a class="tc-button" href="${prefix}support/contact.html">Tanya tim kami</a>`,
    )
    .replace('services/inspeksi.html">Cek COD</a>', 'support/cod.html">Cek COD</a>')
    .replace('services/inspeksi.html">Pilih jadwal <img', 'support/cod.html">Cek jangkauan <img')
    .replace('<li>Laporan pemeriksaan</li>', '<li>' + a('cod', 'Cek jangkauan COD') + '</li>')
    .replace(
      /(<section data-help-nav[\s\S]*?<\/section>\s*)?(<div class="tc-mobile-promo">)/,
      `<section data-help-nav class="tc-mobile-section"><h2 class="tc-mobile-eyebrow">Bantuan</h2><div class="tc-mobile-chips">${a('index', 'Pusat bantuan')}${a('contact', 'Hubungi kami')}<a href="${prefix}tracking.html">Lacak pesanan</a></div></section>\n    $2`,
    );
}

export function writeHelp({ start, end, pages, guide, read }) {
  mkdirSync(new URL('support/', pages), { recursive: true });
  for (const key of keys) {
    const [name, , description] = topics[key];
    const topicFaq = questions
      .filter(([topic]) => key === 'index' || topic === key)
      .map(([, q, a]) => [q, a]);
    const breadcrumbs =
      key === 'index'
        ? [['Beranda', 'index.html'], ['Pusat bantuan']]
        : [['Beranda', 'index.html'], ['Pusat bantuan', path('index')], [name]];
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-help',
      file: path(key),
      title: name + ' · Toko Cece',
      description,
      pageType: key === 'contact' ? 'ContactPage' : 'FAQPage',
      breadcrumbs,
      faq: topicFaq,
    });
    const html = (shell + body(key) + end)
      .replaceAll('../../assets/', '../../../assets/')
      .replaceAll('../pages/', '../');
    writeFileSync(new URL(path(key), pages), html);
  }
  const links = keys
    .map(
      key =>
        `<li><a href="pages/${path(key)}" target="_blank" rel="noopener">${escapeHtml(topics[key][0])} <span>↗</span></a></li>`,
    )
    .join('\n');
  const extraLinks = [
    ['pages/tracking.html', 'Lacak pesanan'],
    ['pages/reviews/index.html', 'Ulasan pembeli'],
  ]
    .map(
      ([href, label]) =>
        `<li><a href="${href}" target="_blank" rel="noopener">${label} <span>↗</span></a></li>`,
    )
    .join('\n');
  const doc = read(guide).replace(/<article data-help-guide>[\s\S]*?<\/article>\s*/, '');
  writeFileSync(
    guide,
    doc.replace(
      /<article>\s*<h3>Services<\/h3>/,
      `<article data-help-guide><h3>Customer Support</h3><ul>${links}\n${extraLinks}</ul></article>\n      $&`,
    ),
  );
}
