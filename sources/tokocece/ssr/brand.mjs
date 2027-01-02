import { escapeHtml } from './format.mjs';

// Geometry is shared by every surface. Keep the inline mark on one line for static shells.
export function renderBrandWordmark() {
  const e = 'M-11 0H10C10 -6 6 -11 0 -11C-6.5 -11 -11 -6 -11 0C-11 10 -1 14 8 9';
  return `<svg class="tc-brand-wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 254 44" role="img" aria-label="Toko Cece" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 6H28M16.5 6V38M61 5V38M62 29L78 15M68 24L79 38"/>
    <circle cx="39" cy="26.5" r="11.5"/>
    <path d="M92 18A12 12 0 1 0 109 18"/>
    <g class="tc-brand-cece">
      <path d="M100.5 9V24M155 10A16.5 16.5 0 1 0 155 34M216 18A11.5 11.5 0 1 0 216 35"/>
      <path transform="translate(176 26.5)" stroke-width="7.25" d="${e}"/>
      <path transform="translate(239 26.5)" stroke-width="7.25" d="${e}"/>
    </g>
  </svg>`.replace(/\s+</g, '<');
}

export function renderHeaderBrand({
  assetsPrefix = 'assets/',
  href = '',
  logoSrc = '',
  tag = 'Komputer &amp; Layanan',
  size = 44,
  label,
} = {}) {
  const src = logoSrc || `${assetsPrefix}images/brand/tokocece.jpg`;
  const inner = `<img class="tc-brand-mark" src="${src}" width="${size}" height="${size}" alt=""><span class="tc-brand-copy">${renderBrandWordmark()}<small class="tc-brand-tag">${tag}</small></span>`;
  return href
    ? `<a class="brand tc-brand" href="${href}"${label ? ' aria-label="' + escapeHtml(label) + '"' : ''}>${inner}</a>`
    : `<div class="brand tc-brand">${inner}</div>`;
}

export function renderMobileBrand(assetsPrefix = 'assets/') {
  return `<div class="tc-mobile-brand tc-brand" id="mobile-menu-title">
      <img class="tc-brand-mark" src="${assetsPrefix}images/brand/tokocece.jpg" width="36" height="36" alt="">
      <span class="tc-brand-copy">
        ${renderBrandWordmark()}
        <small class="tc-brand-tag">Komputer &amp; Layanan · Seluruh Indonesia</small>
      </span>
    </div>`;
}

export function renderFooterBrand(assetsPrefix = 'assets/') {
  return `<div class="tc-footer-brand tc-brand tc-brand--inverse">
        <img class="tc-brand-mark" src="${assetsPrefix}images/brand/tokocece.jpg" alt="" width="48" height="48">
        <div class="tc-brand-copy">${renderBrandWordmark()}<p>Komputer, komponen PC &amp; layanan inspeksi untuk seluruh Indonesia.</p></div>
      </div>`;
}

export function renderGiftBrand(assetsPrefix = '../../assets/') {
  return `<div class="tc-brand tc-brand--inverse"><img class="tc-brand-mark" src="${assetsPrefix}images/brand/tokocece.jpg" width="44" height="44" alt=""><span class="tc-brand-copy">${renderBrandWordmark()}<small class="tc-brand-tag">Kartu Hadiah Resmi</small></span></div>`;
}

export function syncBrandLockups(html, { assetsPrefix = 'assets/', headerHref = '' } = {}) {
  return html
    .replace(
      /<(div|a) class="brand(?:\s+tc-brand)?"([^>]*)>[\s\S]*?<\/\1>/,
      renderHeaderBrand({ assetsPrefix, href: headerHref }),
    )
    .replace(
      /<div class="tc-footer-brand(?:\s+tc-brand[^"]*)?">[\s\S]*?<\/div>\s*(?=<address>)/,
      renderFooterBrand(assetsPrefix) + '\n      ',
    )
    .replace(
      /<div class="tc-mobile-brand(?:\s+tc-brand)?" id="mobile-menu-title">[\s\S]*?<\/div>\s*(?=<button type="button" class="tc-close")/,
      renderMobileBrand(assetsPrefix) + '\n    ',
    );
}
