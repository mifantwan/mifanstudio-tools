import { clientPages } from '../regional/client.mjs';
import { accountDrawer } from './menu.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderHeaderBrand } from '../ssr/brand.mjs';
import { themeSwitch, dashboardThemeSwitch, syncThemeSwitch } from '../ssr/theme.mjs';
import { applyPageShell, escapeHtml, resolveRelativePaths } from '../ssr/format.mjs';
import { accessPages } from './access.mjs';
import { userPages } from './members.mjs';
import { orderPages } from './orders.mjs';
import { rolePages } from './roles.mjs';
import { dashboard, dashboardRole } from './dashboard.mjs';
import { page, code, password, email } from './components.mjs';

function layout([title, description, content]) {
  return `<body class="tc-page-account">
  <a class="tc-skip-link" href="#main-content">Lewati ke konten utama</a>
  ${themeSwitch}
  <header class="tc-account-header">
    ${renderHeaderBrand({ assetsPrefix: '../../assets/', href: page('index.html') })}
    <nav aria-label="Navigasi akun"><a href="${page('index.html')}">Kembali ke toko</a><a href="${page('support/index.html')}">Bantuan</a></nav>
  </header>
  <main class="tc-account-layout" id="main-content">
    <div class="tc-account-art" aria-hidden="true"></div>
    <section class="tc-account-panel" aria-labelledby="account-title">
      <div class="tc-account-intro">
        <h1 id="account-title">${escapeHtml(title)}</h1>
        <p>${escapeHtml(description)}</p>
      </div>
      ${content}
    </section>
  </main>
  <footer class="tc-account-footer">
    <span>© 2026 Toko Cece</span>
    <a href="${page('policies/privacy.html')}">Privasi</a>
    <a href="${page('policies/terms.html')}">Ketentuan</a>
  </footer>
</body></html>\n`;
}

function guideHtml(doc, lists) {
  const groupLinks = items =>
    Object.entries(items)
      .map(
        ([key, [title]]) =>
          `<li><a href="pages/accounts/${key}.html" target="_blank" rel="noopener">${escapeHtml((items === orderPages ? key.split('/')[2].toUpperCase() + ' · ' : '') + title)} <span>↗</span></a></li>`,
      )
      .join('\n');
  const list = `<article data-accounts-guide><h3>Accounts</h3>${[
    ['Sign-in & recovery', accessPages],
    ['Partner Wilayah · Koneksi server utama', clientPages],
    ['Buyer & service user', { ...userPages, ...lists }],
    ['Order details, payments and tracking', orderPages],
    ['Role applications · Agen, Mitra & Partner', rolePages],
  ]
    .map(
      ([name, items]) =>
        `<details><summary>${name}</summary><ul>${groupLinks(items)}</ul></details>`,
    )
    .join('')}</article>`;
  const demo = [email(), password(), code()].join('').replace(/[ \t]+$/gm, '');
  const block = `<article id="account-fields"><h3>Account fields</h3>
    <div class="demo"><div class="tc-account-form">${demo}</div></div>
    <details><summary>HTML</summary><pre><code>${escapeHtml(demo)}</code></pre></details></article>`;
  return doc
    .replace(/<article>\s*<h3>Accounts \/ (?:User|Partner)<\/h3>[\s\S]*?<\/article>\s*/g, '')
    .replace(/<article data-accounts-guide>[\s\S]*?<\/article>\s*/, '')
    .replace(/<article>\s*<h3>Administrator<\/h3>/, list + '\n      $&')
    .replace(/\s*<article id="account-fields">[\s\S]*?<\/article>/, '')
    .replace('<section id="components"><h2>Components</h2>', '$&\n' + block);
}
export function writeAccounts({ start, end, products, pages, guide, read, lists }) {
  const drawerEnd = key =>
    end.replace(/<dialog id="account-menu"[^]*?<\/dialog>/, accountDrawer(key));
  const allPages = {
    ...accessPages,
    ...clientPages,
    ...userPages,
    ...lists,
    ...orderPages,
    ...rolePages,
  };
  for (const [key, entry] of Object.entries(allPages)) {
    const file = 'accounts/' + key + '.html';
    const target = new URL(file, pages);
    mkdirSync(new URL('.', target), { recursive: true });
    const access = Object.hasOwn(accessPages, key) || Object.hasOwn(clientPages, key);
    const indexableAccess = ['login', 'signup', 'password', 'recovery'].includes(key);
    const shell = applyPageShell(access ? start.slice(0, start.indexOf('<body')) : start, {
      bodyClass: access ? undefined : 'tc-page-member',
      file,
      title: entry[0] + ' · Toko Cece',
      description: entry[1],
      privatePage: !access || Object.hasOwn(clientPages, key),
      robots: access && !indexableAccess ? 'noindex, nofollow' : '',
      breadcrumbs: access ? [['Beranda', 'index.html'], [entry[0]]] : [],
    });
    const html = access
      ? shell + layout(entry)
      : syncThemeSwitch(shell, dashboardThemeSwitch).replace(
          'href="../pages/accounts/login.html" aria-label="Masuk ke akun"',
          `href="../pages/accounts/${dashboardRole(key) || 'user'}/index.html" aria-label="Akun saya"`,
        ) +
        dashboard(key, entry, products) +
        drawerEnd(key);
    writeFileSync(target, resolveRelativePaths(html, file).replace(/[ \t]+$/gm, ''));
  }
  writeFileSync(guide, guideHtml(read(guide), lists));
}
