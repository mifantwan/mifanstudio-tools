import { renderUpgrade } from './upgrade.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { applyPageShell, escapeHtml } from '../ssr/format.mjs';
import { themeSwitch } from '../ssr/theme.mjs';
import { states } from './content.mjs';

const actions = {
  search: `<form data-required-search role="search" action="../search.html">
    <input type="search" name="q" placeholder="Cari produk" aria-label="Cari produk" required>
    <button class="tc-button tc-button--primary">Cari</button></form>
    <a href="../collection/index.html">Semua produk →</a>
    <a href="../services/titip-cari.html">Titip Cari →</a>`,
  contact:
    '<a class="tc-button tc-button--primary" href="../support/contact.html">Hubungi kami</a>',
  retry: '<a class="tc-button tc-button--primary" href="">Coba lagi</a>',
  wait: '<a class="tc-button tc-button--primary" href="../index.html">Kembali ke beranda</a><a href="">Muat ulang nanti</a>',
  password: `<div class="tc-system-entry"><input type="password" aria-label="Kata sandi toko" placeholder="Kata sandi toko" disabled>
    <button class="tc-button tc-button--primary" disabled>Masuk</button></div>`,
};

// Cell positions in the two-row illustration sheet, independent of route order.
const scenes = {
  403: '0 0',
  404: '25% 0',
  410: '50% 0',
  429: '75% 0',
  500: '100% 0',
  502: '0 100%',
  503: '25% 100%',
  504: '50% 100%',
  offline: '75% 100%',
  password: '100% 100%',
};

function renderState(key, [title, description, action]) {
  if (action === 'store') return renderUpgrade();
  const payment = ['500', '502', '504'].includes(key);
  const resolvedAction = key === '429' ? 'wait' : action;
  return `<main id="main-content" class="tc-system">
    <div class="tc-system-art" aria-hidden="true" style="--tc-scene-position:${scenes[key]}"></div>
    <div class="tc-system-copy">
      <small>${key === 'offline' ? 'Luring' : key === 'password' ? 'Akses toko' : 'Kode ' + key}</small>
      <h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>
      <div class="tc-system-actions">${actions[resolvedAction]}
      ${resolvedAction === 'password' ? '<a href="../support/contact.html">Minta akses →</a>' : resolvedAction === 'wait' ? '' : '<a href="../index.html">Kembali ke beranda →</a>'}</div>
      ${resolvedAction === 'password' ? '<aside>Halaman pratinjau akses terbatas. Kolom sandi diaktifkan saat mode toko privat berjalan.</aside>' : ''}
      ${payment ? '<aside>Baru saja membayar? <a href="../tracking.html">Cek status pesanan</a> sebelum mengulangi pembayaran.</aside>' : ''}
    </div></main>`;
}

function layout(shell, main) {
  const brand = shell.match(/<a class="brand tc-brand"[^>]*>.*?<\/a>/)?.[0] ?? 'Toko Cece';
  return (
    shell.slice(0, shell.indexOf('<body')) +
    `<body class="tc-page-system">
 <a class="tc-skip-link" href="#main-content">Lewati ke konten utama</a>
 ${themeSwitch}
 <header class="tc-system-bar">${brand}</header>
 ${main}
 <footer class="tc-system-bar"><span>© 2026 Toko Cece</span><nav aria-label="Informasi toko">
 <a href="../support/index.html">Bantuan</a><a href="../policies/privacy.html">Privasi</a><a href="../policies/terms.html">Ketentuan</a>
 </nav></footer></body></html>`
  );
}

export function writeSystem({ start, pages, guide, read }) {
  mkdirSync(new URL('system/', pages), { recursive: true });
  const links = [];
  for (const [key, state] of Object.entries(states)) {
    const [title, description] = state;
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-system',
      file: 'system/' + key + '.html',
      title: title + ' · Toko Cece',
      description,
      robots: 'noindex, nofollow',
    });
    const html = layout(shell, renderState(key, state));
    writeFileSync(
      new URL('system/' + key + '.html', pages),
      html.replaceAll('../../assets/', '../../../assets/').replaceAll('../pages/', '../'),
    );
    links.push(
      `<li><a href="pages/system/${key}.html" target="_blank" rel="noopener">${Number(key) ? key + ' · ' : ''}${escapeHtml(title)} <span>↗</span></a></li>`,
    );
  }
  const doc = read(guide).replace(/<article data-system-guide>[\s\S]*?<\/article>\s*/, '');
  writeFileSync(
    guide,
    doc.replace(
      '<article data-policy-guide>',
      `<article data-system-guide><h3>System pages</h3><ul>${links.join('\n')}</ul></article>\n      $&`,
    ),
  );
}
