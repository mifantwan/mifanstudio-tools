import { themePicture } from '../theme-picture.mjs';
const icon = name => `<img class="tc-icon" src="../../assets/images/icons/${name}.svg" alt="">`;
const scene = id => (id === 'rakit-pc' ? 'pc-workshop' : 'header-' + id);
const art = id =>
  `<div class="tc-service-art">${themePicture(`../../assets/images/brand/${scene(id)}.webp`, '')}</div>`;

export function serviceCard({ id, name, summary, fact, detail, action, icon: mark }) {
  return `<article class="tc-service tc-${id}" id="${id}" aria-labelledby="${id}-title">
    ${art(id)}
    <div class="tc-service-copy">
      <h2 id="${id}-title">${icon(mark)}${name}</h2>
      <p>${summary}</p>
      <div class="tc-fact"><strong>${fact}</strong><small>${detail}</small></div>
      <a class="tc-button" href="${id}.html">${action}<span aria-hidden="true">→</span></a>
    </div>
  </article>`;
}

export function serviceIntro({ name, id, steps, process, fact }) {
  return `<div class="tc-service-rail">
  <section class="tc-service-lead" aria-labelledby="request-heading">
    <div class="tc-lead-copy"><h1 id="request-heading">${name}</h1>
      <strong>${fact}</strong>
    </div>
    ${themePicture(`../../assets/images/brand/${scene(id)}.webp`, 'fetchpriority="high"')}
  </section>
  </div>
  <section class="tc-service-process" aria-labelledby="process-heading">
    <h2 id="process-heading">${process}</h2>
    <ol class="tc-service-slides" tabindex="0" aria-labelledby="process-heading">${steps.map(([title, text]) => `<li><strong>${title}</strong><p>${text}</p></li>`).join('')}</ol>
  </section>`;
}

export function faq(items) {
  return `<section class="tc-service-faq" aria-labelledby="faq-title">
    <h2 id="faq-title">Pertanyaan umum</h2>
    <div>${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
  </section>`;
}

export function trustStrip() {
  return `<section class="tc-trust tc-service-slides" tabindex="0" aria-label="Tentang pesanan layanan">
    <div>${icon('document')}<div><strong>Periksa sebelum memesan</strong><p>Ubah detail dan tinjau biaya di ringkasan.</p></div></div>
    <div>${icon('shield')}<div><strong>Pembayaran di awal</strong><p>Tim mulai bekerja setelah pembayaran jasa terverifikasi.</p></div></div>
    <div>${icon('user')}<div><strong>Bantuan setelah memesan</strong><p>Simpan nomor pesanan agar tim kami bisa membantu lebih cepat.</p></div></div>
  </section>`;
}
