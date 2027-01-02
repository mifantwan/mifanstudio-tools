import { closeButton } from '../ssr/dialog.mjs';
import { buyerPages } from '../regional/buyer.mjs';
import { modules, regionalMain } from '../regional/pages.mjs';
import { workAccounts } from './account.mjs';
import { workLink } from '../accounts/work-path.mjs';
import { agentProfiles } from '../accounts/profile.mjs';
import { personalPages } from './personal.mjs';
import { payments } from './payments.mjs';
import { directory } from './directory.mjs';
import { overview, partnerPanels } from './overview.mjs';
import { renderOrders, orderPages, sessionOrderPage } from './orders.mjs';
import { renderShortcuts, renderSidebarButton } from './shortcuts.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderHeaderBrand } from '../ssr/brand.mjs';
import { escapeHtml } from '../ssr/format.mjs';
import { renderHeadMeta } from '../ssr/metadata.mjs';
import { floatingAvailabilityMark } from '../ssr/dashboard-icons.mjs';
import { dashboardThemeSwitch } from '../ssr/theme.mjs';
import { adminMenu, adminProfile, adminWorkspaces } from './content.mjs';

function renderPage(selected, order, regional = false) {
  const label = regional ? 'Partner Wilayah' : 'Administrator';
  const brand = renderHeaderBrand({
    assetsPrefix: '../../../assets/',
    tag: label,
    href: '../index.html',
    size: 48,
    label: 'Beranda Toko Cece',
  });
  const headMeta = renderHeadMeta({
    title: `${order?.reportView ? 'Laporan · ' : ''}${order?.title ?? order?.id ?? selected.title} · ${label} · Toko Cece`,
    description: selected.summary || selected.title,
    viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
    assetsPrefix: '../../../assets/',
    privatePage: true,
  });

  return `<!doctype html>
<html lang="id">
<head>
  ${headMeta}
  <link rel="stylesheet" href="../../../assets/tokocece-tokens.css?v=20261231c">
  <link rel="stylesheet" href="../../../assets/tokocece-elements.css?v=20261231c">
  <link rel="stylesheet" href="../../../assets/tokocece-components.css?v=20261231c">
  <link rel="stylesheet" href="../../../assets/tokocece-sections.css?v=20261231c">
  <link rel="stylesheet" href="../../../assets/tokocece-pages.css?v=20270101a">
  <script defer src="../../../assets/tokocece-elements.js?v=20261231c"></script>
  <script defer src="../../../assets/tokocece-components.js?v=20261231c"></script>
  <script defer src="../../../assets/tokocece-sections.js?v=20261231c"></script>
  <script defer src="../../../assets/tokocece-pages.js?v=20270101c"></script>
</head>
<body class="tc-page-admin tc-admin" data-expanded="false" data-connection-mode="preview"${regional ? ' hidden inert' : ''}>
  <a class="tc-skip-link" href="#main-content">Lewati ke konten utama</a>
  <button type="button" class="tc-floating-action tc-inspection-switch tc-availability-toggle" data-inspection-switch data-mode="paused" aria-pressed="false" aria-label="Penerimaan jasa inspeksi" hidden>
    ${floatingAvailabilityMark}
  </button>
  <span class="tc-sr-only" data-inspection-feedback role="status"></span>
  <div class="tc-availability-notice" data-inspection-notice hidden>
    <span class="tc-availability-mark" data-inspection-mark aria-hidden="true"></span>
    <div class="tc-availability-message"><strong data-inspection-title></strong><p data-inspection-message></p></div>
    <button class="tc-button tc-button--outline" type="button" data-inspection-undo hidden>Urungkan</button>
    <button class="tc-close" type="button" data-inspection-dismiss aria-label="Tutup pemberitahuan">×</button>
  </div>
  ${dashboardThemeSwitch}
  <button type="button" class="tc-floating-action tc-role-switch" hidden></button>
  <aside class="tc-admin-sidebar" aria-label="${label} Toko Cece">
    <header>
      ${brand}
      <button type="button" class="tc-admin-toggle tc-disclosure-icon" aria-expanded="false" aria-controls="admin-menu" aria-label="Perluas menu"></button>
    </header>
    <nav id="admin-menu" aria-label="Menu ${regional ? label : 'administrator'}">
${(regional ? modules.slice(0, -1) : adminMenu).map(item => renderSidebarButton(item, selected)).join('\n')}
    </nav>
    <footer>
${regional ? renderSidebarButton(modules.at(-1), selected).replace('</span>', '<small>Partner Wilayah</small></span>') : renderSidebarButton(adminProfile, selected, 'Administrator')}
    </footer>
  </aside>
  <main id="main-content" class="tc-admin-workspace">
    <div class="tc-admin-rail"${selected.key === 'index' ? ' hidden' : ''}>
      <div class="tc-admin-shortcuts">
        <div class="tc-admin-subhead">
          <h2 id="admin-drawer-title">${escapeHtml(selected.label)}</h2>
          ${closeButton('Tutup menu')}
        </div>
${(regional ? modules : adminWorkspaces).map(item => renderShortcuts(item, selected)).join('\n')}
        <div class="tc-admin-signout">
          <a class="tc-account-logout" href="../accounts/login.html" data-admin-signout><img class="tc-icon" src="../../../assets/images/icons/logout.svg" alt="">Keluar</a>
        </div>
      </div>
    </div>
    <dialog id="admin-shortcuts" class="tc-drawer tc-drawer--start tc-admin-drawer" aria-labelledby="admin-drawer-title">
    </dialog>
    <div class="tc-admin-main">${
      regional
        ? order?.content
          ? `<div data-regional="buyer" data-buyer-view="${order.tab}">${order.content}</div>`
          : regionalMain(selected) + (selected.key === 'index' ? partnerPanels() : '')
        : selected.key === 'order'
          ? (order?.personal ?? renderOrders(order))
          : selected.key === 'index'
            ? overview()
            : selected.key === 'payments'
              ? payments()
              : order?.profile
                ? workLink(order.profile)
                : directory(selected)
    }</div>
  </main>
</body>
</html>
`;
}

export function writeAdministrator(pages, { guide, read, lists = {} } = {}) {
  const partner = new URL('partner/', pages);
  mkdirSync(partner, { recursive: true });
  const buyer = modules.find(item => item.key === 'buyer');
  for (const page of buyerPages(lists))
    writeFileSync(new URL(page.file, partner), renderPage(buyer, page, true));
  for (const item of modules.filter(item => item !== buyer))
    writeFileSync(new URL(item.key + '.html', partner), renderPage(item, null, true));
  const directory = new URL('administrator/', pages);
  mkdirSync(directory, { recursive: true });
  for (const profile of [...agentProfiles, ...workAccounts(lists)])
    writeFileSync(new URL(profile.file, directory), renderPage(adminProfile, profile));
  for (const item of adminWorkspaces) {
    writeFileSync(new URL(item.key + '.html', directory), renderPage(item));
    if (item.key === 'order') {
      for (const page of personalPages)
        writeFileSync(new URL(page.file, directory), renderPage(item, page));
      for (const order of [...orderPages, sessionOrderPage]) {
        writeFileSync(new URL(order.file, directory), renderPage(item, order));
        if (order.report)
          writeFileSync(
            new URL(order.reportFile, directory),
            renderPage(item, { ...order, reportView: true }),
          );
      }
    }
  }
  if (guide && read) {
    const adminLinks = [
      ['index.html', 'Ringkasan dasbor'],
      ['../partner/index.html', 'Partner Wilayah · Dasbor regional'],
      ['../partner/buyer.html', 'Partner Wilayah · Belanja pribadi'],
      ['../accounts/client-connect.html', 'Partner Wilayah · Koneksi server utama'],
      ['order.html', 'Pesanan kerja & jadwal layanan'],
      ['personal.html', 'Belanja pribadi'],
      ['order-tc-1041.html', 'Rincian pesanan & penjual luar'],
      ['payments.html', 'Laporan pembayaran'],
      ['product.html', 'Katalog produk'],
      ['post.html', 'Artikel jurnal'],
      ['network.html', 'Jaringan peran'],
      ['config.html', 'Konfigurasi toko'],
      ['profile.html', 'Profil kerja'],
      ...agentProfiles
        .filter(({ file }) =>
          ['profile', 'region', 'addresses', 'payout', 'security', 'store'].some(key =>
            file.endsWith('-' + key + '.html'),
          ),
        )
        .map(({ file, title }) => [file, title]),
      ['template-generator.html', 'Generator templat'],
    ]
      .map(
        ([file, label]) =>
          `          <li><a href="pages/administrator/${file}" target="_blank" rel="noopener">${escapeHtml(label)} <span>↗</span></a></li>`,
      )
      .join('\n');
    const card = `      <article data-admin-guide>\n        <h3>Administrator</h3>\n        <ul>\n${adminLinks}\n        </ul>\n      </article>`;
    let doc = read(guide).replace(
      /<article(?:\s+data-admin-guide)?>\s*<h3>Administrator<\/h3>[\s\S]*?<\/article>/,
      card.trimStart(),
    );
    doc = doc.replace(
      'On <a href="pages/administrator/order.html">Semua pesanan</a>,',
      'On <a href="pages/administrator/order.html">Pesanan kerja</a>,',
    );
    writeFileSync(guide, doc);
  }
}
