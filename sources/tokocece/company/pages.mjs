import { regionField } from '../ssr/region-field.mjs';
import { partnership } from './partnership.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { contactField } from '../shopping/guest.mjs';
import { headOfficeAddress } from '../ssr/catalog-data.mjs';
import { applyPageShell, escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';
import { opportunities, pages as info } from './content.mjs';

const entries = Object.entries(info);
const url = key => 'company/' + key + '.html';
const link = (path, text, style = '') =>
  `<a${style ? ` class="${style}"` : ''} href="../pages/${path}.html">${text}</a>`;
const icon = name => `<img class="tc-icon" src="../../assets/images/icons/${name}.svg" alt="">`;
const action = 'tc-button tc-button--primary';

function navigation(prefix, current) {
  const short = { about: 'Profil', location: 'Lokasi' };
  return entries.map(
    ([key, [label]]) =>
      `<a href="${prefix}${url(key)}"${key === current ? ' aria-current="page"' : ''}>${escapeHtml(current ? (short[key] ?? label) : label)}</a>`,
  );
}

export function companyLinks(html, prefix) {
  const links = navigation(prefix);
  return html
    .replace(
      /<ul id="footer-about">[\s\S]*?<\/ul>/,
      `<ul id="footer-about">
        ${links.map(a => '<li>' + a + '</li>').join('\n        ')}
      </ul>`,
    )
    .replace(
      /(<section data-company-nav[\s\S]*?<\/section>\s*)?(<section data-help-nav )/,
      `<section data-company-nav class="tc-mobile-section"><h2 class="tc-mobile-eyebrow">Tentang kami</h2><div class="tc-mobile-chips">${links.join('')}</div></section>\n    $2`,
    );
}

function serviceLinks(items) {
  return `<div class="tc-company-services">${items.map(([art, label, copy, path, cta]) => `<section>${icon(art)}<h2>${label}</h2><p>${copy}</p>${link(path, cta + ' →')}</section>`).join('')}</div>`;
}

function about() {
  return (
    `<section class="tc-company-split">
      <div class="tc-company-panel"><h2>Dari Malang untuk seluruh Indonesia</h2>
      <p>Laptop untuk kuliah, komputer kasir, dan PC untuk menyunting video punya kebutuhan berbeda. Ceritakan aplikasi yang kamu pakai, perangkat yang sudah ada, dan batas anggaranmu.</p>
      ${link('support/contact', 'Konsultasikan kebutuhanmu →')}</div>
      <div class="tc-company-panel"><h2>Cara kami membantu memilih</h2>
      <p>Bandingkan harga dan spesifikasi, lalu periksa kondisi serta cakupan garansi setiap perangkat. Untuk pembelian dari penjual lain, kamu bisa meminta inspeksi sebelum transaksi.</p>
      <div class="tc-company-actions">${link('compare', 'Bandingkan produk →')}${link('support/warranty', 'Garansi toko →')}</div></div>
    </section>` +
    serviceLinks([
      [
        'search',
        'Titip Cari',
        'Sebutkan kebutuhan dan batas harga. Kami bantu mencarikan pilihan yang sesuai.',
        'services/titip-cari',
        'Mulai pencarian',
      ],
      [
        'shield',
        'Inspeksi',
        'Minta bantuan memeriksa kondisi laptop sebelum membayar saat COD.',
        'services/inspeksi',
        'Standar pemeriksaan',
      ],
      [
        'desktop',
        'Rakit PC',
        'Pilih komponen dan lihat perkiraan biaya untuk PC kerja atau bermain.',
        'services/rakit-pc',
        'Rakit PC',
      ],
    ]) +
    `<section class="tc-company-note">${icon('document')}<div><h2>Sebelum memilih perangkat</h2><p>Baca pengalaman pembeli dan panduan dari tim kami untuk menentukan spesifikasi yang kamu perlukan.</p></div>
 ${link('reviews/index', 'Ulasan pembeli')}${link('blogs/jurnal', 'Panduan belanja →')}</section>`
  );
}

function location(address) {
  return `<div class="tc-company-split">
 <section class="tc-company-panel">${icon('pin')}<h2>Alamat kantor pusat</h2>
 <p>Gunakan alamat kantor untuk mencari rute. Untuk pengambilan pesanan, ikuti titik temu yang dikonfirmasi oleh tim.</p><address data-address-text>${escapeHtml(address)}</address>
 <div class="tc-company-actions"><a class="tc-button" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(address)}" target="_blank" rel="noopener noreferrer">Cari di Google Maps ↗</a>
 <button class="tc-button tc-button--outline" type="button" data-copy-address>Salin alamat</button></div><small role="status"></small></section>
 <section class="tc-company-panel"><h2>Ambil pesanan di Malang</h2>
 <ol><li>Pilih <strong>Ambil di Malang</strong> di halaman checkout.</li><li>Isi nama dan email atau nomor ponsel yang aktif.</li><li>Tunggu konfirmasi lokasi dan waktu pengambilan. Siapkan nomor pesanan saat datang.</li></ol>
 <div class="tc-company-actions">${link('support/pickup', 'Panduan pengambilan →')}${link('tracking', 'Lacak pesanan tanpa akun →')}</div></section></div>
 <aside class="tc-company-note">${icon('box')}<div><h2>Di luar Malang?</h2><p>Lengkapi alamat tujuan untuk melihat estimasi ongkir sebelum membayar.</p></div>${link('support/shipping', 'Cek ongkir →')}${link('support/cod', 'Jangkauan COD →')}</aside>`;
}

function interest(key) {
  const choices = opportunities[key];
  if (key === 'partnership') {
    const plan = `<form class="tc-company-panel" data-plan><h2>Rencana kemitraan</h2>
 <fieldset class="tc-plan-options"><legend>Jenis kemitraan</legend>${choices.map(([title, fee, guide], i) => `<label><input type="radio" name="choice" value="${i}" data-fee="${fee}" data-guide="${escapeHtml(guide)}" ${i === 0 ? 'checked' : ''}>${title}</label>`).join('')}</fieldset>
 ${regionField({ id: 'work-city', label: 'Kabupaten atau kota', placeholder: 'Cari wilayah kerja' })}
 <p data-choice-guide></p>
 <p>Biaya pendaftaran · <strong data-fee-label></strong></p>
 <p>Bayar untuk membuka formulir. Kamu bisa menggunakan akun pelanggan yang sudah ada.</p>
 <button type="submit" class="${action}">Lanjut ke pendaftaran</button></form>`;
    return partnership(plan, icon);
  }
  const form = `<form class="tc-company-panel" data-interest><h2>Perkenalkan dirimu</h2>
 <label>Posisi<select class="tc-select" name="choice">${choices.map(([name, , copy]) => '<option data-guide="' + escapeHtml(copy) + '">' + escapeHtml(name) + '</option>').join('')}</select></label>
 <div class="tc-company-pair"><label>Nama lengkap<input required name="sender" maxlength="80" placeholder="Nama kamu"></label>${regionField()}</div>
 ${contactField}
 <label>Pengalaman yang relevan<small id="choice-guide" data-choice-guide>${escapeHtml(choices[0][2])}</small><textarea aria-describedby="choice-guide" name="message" rows="3" maxlength="800" required placeholder="Ceritakan secara singkat"></textarea></label>
 <button type="submit" class="${action}">Kirim profil</button>
 <section class="tc-company-review" data-review hidden tabindex="-1" aria-labelledby="review-title">
 <h2 id="review-title">Profil tercatat (pratinjau)</h2><dl></dl>
 <button type="button" class="tc-company-pick" data-edit>Ubah rincian</button></section></form>`;
  return `<div class="tc-company-split"><section class="tc-company-panel"><h2>Bidang pekerjaan</h2>
 <p>Pilih posisi untuk melihat tugas dan pengalaman yang dibutuhkan.</p>
 ${choices
   .map(
     (
       [name, sub, copy],
       i,
     ) => `<details ${i === 0 ? 'open' : ''}><summary>${escapeHtml(name)}</summary><small>${escapeHtml(sub)}</small><p>${escapeHtml(copy)}</p>
 <button type="button" class="tc-company-pick" data-pick="${i}">Pilih posisi ini →</button></details>`,
   )
   .join('')}</section>
 ${form}</div>`;
}

export function writeCompany({ start, end, pages, guide, read }) {
  mkdirSync(new URL('company/', pages), { recursive: true });
  for (const [key, [label, title, copy]] of entries) {
    const main = `<main id="main-content" class="tc-container tc-company" data-company="${key}">
  ${renderBreadcrumbs([['Beranda', '../pages/index.html'], [label]])}
  <nav class="tc-company-nav" aria-label="Tentang kami">${navigation('../pages/', key).join('')}</nav>
  <header class="tc-company-hero tc-image-heading"><div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(copy)}</p>
  ${key === 'about' ? link('collection/index', 'Jelajahi produk', action) : key === 'location' ? link('support/contact', 'Hubungi tim kami →') : key === 'partnership' ? '<a class="tc-button tc-button--primary" href="#pengajuan">Cari wilayah kerja ↓</a>' : ''}</div>
  </header>
  ${key === 'about' ? about() : key === 'location' ? location(headOfficeAddress) : interest(key)}
  </main>`;
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-company',
      file: url(key),
      title: label + ' · Toko Cece',
      description: copy,
      pageType: key === 'about' ? 'AboutPage' : 'WebPage',
      breadcrumbs: [['Beranda', 'index.html'], [label]],
    });
    const html = (shell + main + end)
      .replaceAll('../../assets/', '../../../assets/')
      .replaceAll('../pages/', '../');
    writeFileSync(new URL(url(key), pages), html);
  }
  const links = entries
    .map(
      ([key, [label]]) =>
        `<li><a href="pages/${url(key)}" target="_blank" rel="noopener">${escapeHtml(label)} <span>↗</span></a></li>`,
    )
    .join('\n');
  const doc = companyLinks(read(guide), 'pages/').replace(
    /<article data-company-guide>[\s\S]*?<\/article>\s*/,
    '',
  );
  writeFileSync(
    guide,
    doc.replace(
      /<article>\s*<h3>Services<\/h3>/,
      `<article data-company-guide><h3>Company</h3><ul>${links}</ul></article>\n      $&`,
    ),
  );
}
