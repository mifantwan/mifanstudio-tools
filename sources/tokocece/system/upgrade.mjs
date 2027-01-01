import { escapeHtml } from '../ssr/format.mjs';
import { opportunities } from '../company/content.mjs';

const phone = '0817 519 8575';
const destination = 'https://wa.me/' + phone.replaceAll(' ', '').replace(/^0/, '62');

function chat(message) {
  return destination + '?text=' + encodeURIComponent('Halo Toko Cece, ' + message);
}

const services = [
  [
    'Inspeksi COD',
    'Cek kondisi laptop sebelum bayar.',
    'saya ingin memesan inspeksi laptop saat COD. Apakah ada agen di kota saya?',
  ],
  [
    'Titip Cari',
    'Cari perangkat sesuai anggaran.',
    'saya ingin titip cari perangkat. Informasi apa saja yang perlu saya kirim?',
  ],
  [
    'Jasa Rakit PC',
    'Pilih komponen dan rakit PC.',
    'saya ingin konsultasi rakit PC sesuai kebutuhan dan anggaran saya.',
  ],
];

const tasks = {
  'Agen Pemeriksa': 'Periksa laptop di lokasi COD.',
  'Mitra Toko': 'Layani inspeksi di tokomu.',
  'Partner Wilayah': 'Kembangkan jaringan di kotamu.',
};

function choice(label, detail, message) {
  return `<a class="tc-upgrade-choice" href="${chat(message)}" aria-label="${escapeHtml(label)}. ${escapeHtml(detail)} Buka WhatsApp.">
    <span>${escapeHtml(label)}</span>
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path stroke-width="2.5" stroke-linejoin="round" d="M4 16 16 4M6 4h10v10"/><path stroke-opacity=".4" d="M3 5v10q0 2 2 2h10"/></svg>
  </a>`;
}

function join([role]) {
  return choice(
    role,
    tasks[role],
    'saya ingin mendaftar sebagai ' +
      role +
      '. Apa syarat, biaya, dan ketersediaan di wilayah saya?',
  );
}

export function renderUpgrade() {
  return `<main id="main-content" class="tc-upgrade">
    <picture class="tc-upgrade-scene">
      <source media="(max-aspect-ratio: 1/1)" srcset="../../assets/images/brand/upgrade-tall.webp">
      <img src="../../assets/images/brand/upgrade-wide.webp" width="1672" height="941" fetchpriority="high" alt="">
    </picture>
    <small>Situs baru segera hadir</small>
    <h1>Kami tetap <em>melayanimu.</em></h1>
    <p>Pesan layanan atau daftar kemitraan lewat WhatsApp. Kamu bisa mengedit pesan sebelum mengirimnya.</p>
    <div class="tc-upgrade-contact">
      <a class="tc-button tc-button--whatsapp" href="${chat('saya ingin bertanya tentang layanan Toko Cece.')}">
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path fill="currentColor" fill-opacity=".14" stroke-linejoin="round" d="M3.5 17A10 10 0 1 1 8 21l-6 1Z"/><path fill="currentColor" stroke="none" d="M7 6q-2 1 0 5t6 6q5 2 5-2l-3-2-2 1q-3-1-4-4l1-2-1-2Z"/></svg>
        WhatsApp ${phone}
      </a>
      <a href="mailto:me@mifan.io">me@mifan.io</a>
    </div>
    <div class="tc-upgrade-options">
      <section>
        <h2>Pesan layanan</h2>
        <div>${services.map(args => choice(...args)).join('\n')}</div>
      </section>
      <section>
        <h2>Kemitraan</h2>
        <div>${opportunities.partnership.map(join).join('\n')}</div>
      </section>
    </div>
  </main>`;
}
