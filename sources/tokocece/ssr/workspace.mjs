import { escapeHtml } from './format.mjs';

const DEFAULT_ASSETS_PREFIX = '../../../assets/';

export const icon = (name, assetsPrefix = DEFAULT_ASSETS_PREFIX) =>
  `<img class="tc-icon" src="${assetsPrefix}images/icons/${name}.svg" alt="">`;

export function workLink(
  url,
  image,
  title,
  note,
  attrs = '',
  badge = '',
  assetsPrefix = DEFAULT_ASSETS_PREFIX,
) {
  const attrPart = attrs ? ' ' + attrs.trim() : '';
  return `<a class="tc-work-link" href="${url}"${attrPart}>${icon(image, assetsPrefix)}<span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(note)}</small></span>${badge}${icon('right', assetsPrefix)}</a>`;
}

export function shoppingPanel(history = 'personal.html', assetsPrefix = DEFAULT_ASSETS_PREFIX) {
  return ` <section class="tc-work-tile tc-work-shopping"><div class="tc-member-heading"><h2>Belanja pribadi</h2><a href="../index.html">Lihat toko →</a></div>
 <nav class="tc-work-personal" aria-label="Belanja pribadi">
 ${workLink('../collection/index.html', 'box', 'Beli produk', 'Jelajahi katalog', '', '', assetsPrefix)}
 ${workLink('../services/index.html', 'shield', 'Pesan layanan', 'Inspeksi, titip cari dan rakit PC', '', '', assetsPrefix)}
 ${workLink(history, 'cart', 'Riwayat belanja', 'Pembelian dan layanan pribadi', '', '', assetsPrefix)}
 </nav></section>`;
}

export function readinessCard(
  href,
  label,
  value,
  tone,
  badgeLabel = tone === 'success' ? 'Aktif' : tone === 'warning' ? 'Periksa' : 'Tersimpan',
) {
  return `<a class="tc-readiness-item" href="${href}"><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong><span class="tc-badge tc-badge--${tone}">${escapeHtml(badgeLabel)}</span></a>`;
}

export function counterPanel(label, items, assetsPrefix = DEFAULT_ASSETS_PREFIX) {
  return `<nav class="tc-work-counts" aria-label="${escapeHtml(label)}">${items.map(([url, image, title, count, attrs = '']) => `<a href="${url}"><strong${attrs}>${count}</strong>${icon(image, assetsPrefix)}<span>${escapeHtml(title)}</span></a>`).join('')}</nav>`;
}

export const tile = (title, body, action = '', style = '') =>
  `<section class="tc-work-tile${style ? ' ' + style : ''}"><div class="tc-member-heading"><h2>${title}</h2>${action}</div>${body}</section>`;

export function quickLinks(items, assetsPrefix) {
  const links = items
    .map(([url, image, title, note, attrs]) =>
      workLink(url, image, title, note, attrs, '', assetsPrefix),
    )
    .join('');
  return tile(
    'Akses cepat',
    `<nav class="tc-work-list" aria-label="Akses cepat">${links}</nav>`,
    '',
    'tc-work-shortcuts',
  );
}
