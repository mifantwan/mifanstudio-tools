import { mkdirSync, writeFileSync } from 'node:fs';
import { applyPageShell, escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';
import { policies } from './content.mjs';

const entries = Object.entries(policies);
const url = key => 'policies/' + key + '.html';
export function policyFooter(html, prefix) {
  const links = entries
    .map(([key, page]) => `<a href="${prefix}${url(key)}">${escapeHtml(page.label)}</a>`)
    .join('\n    ');
  return html.replace(
    /(<div class="tc-footer-legal">\s*<span>[^<]*<\/span>)[\s\S]*?<\/div>/,
    '$1\n    ' + links + '\n  </div>',
  );
}

function preferences() {
  return `<form data-preferences class="tc-policy-options">
  <label><input type="checkbox" name="analytics"><span><strong>Analitik</strong>Pelajari halaman yang sering dibuka untuk memperbaiki pengalaman belanja.</span></label>
  <label><input type="checkbox" name="marketing"><span><strong>Pemasaran</strong>Sesuaikan promosi berdasarkan produk yang dilihat.</span></label>
  <div class="tc-policy-actions"><button class="tc-button tc-button--primary" type="submit">Simpan pilihan</button>
  <button class="tc-button tc-button--outline" type="button" data-essential>Hanya yang diperlukan</button></div>
  <output aria-live="polite"></output></form>`;
}

export function writePolicies({ start, end, pages, guide, read }) {
  mkdirSync(new URL('policies/', pages), { recursive: true });
  for (const [key, page] of entries) {
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-policy',
      file: url(key),
      title: page.title + ' · Toko Cece',
      description: page.intro,
      breadcrumbs: [
        ['Beranda', 'index.html'],
        ['Kebijakan', 'policies/privacy.html'],
        [page.title],
      ],
    });
    const navigation = entries
      .map(
        ([id, item]) =>
          `<a href="${id}.html"${key === id ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`,
      )
      .join('');
    const main = `<main id="main-content" class="tc-container tc-help tc-policy">
    ${renderBreadcrumbs([['Beranda', '../index.html'], ['Kebijakan', 'privacy.html'], [page.title]])}
    <header class="tc-help-title tc-image-heading"><div><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.intro)}</p></div></header>
    <div class="tc-help-layout"><nav class="tc-help-links" aria-label="Kebijakan toko">${navigation}</nav>
    <article>${page.sections.map(([heading, text]) => `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></section>`).join('')}
    ${key === 'cookies' ? preferences() : ''}
    <nav class="tc-policy-next" aria-label="Tautan terkait">${page.links.map(([path, label]) => `<a href="../${path}.html">${escapeHtml(label)} →</a>`).join('')}</nav>
    </article></div></main>`;
    writeFileSync(
      new URL(url(key), pages),
      (shell + main + end)
        .replaceAll('../../assets/', '../../../assets/')
        .replaceAll('../pages/', '../'),
    );
  }
  const links = entries
    .map(
      ([id, p]) =>
        `<li><a href="pages/${url(id)}" target="_blank" rel="noopener">${escapeHtml(p.title)} <span>↗</span></a></li>`,
    )
    .join('\n');
  const doc = policyFooter(read(guide), 'pages/').replace(
    /<article data-policy-guide>[\s\S]*?<\/article>\s*/,
    '',
  );
  writeFileSync(
    guide,
    doc.replace(
      '<article data-company-guide>',
      `<article data-policy-guide><h3>Policies &amp; Legal</h3><ul>${links}</ul></article>\n      $&`,
    ),
  );
}
