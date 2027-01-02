// Run after building both Toko Cece profiles. No browser or runtime dependencies.
import { orderPages, sessionOrderPage } from './administrator/orders.mjs';
import { personalPages } from './administrator/personal.mjs';
import { isExternalSellerRecord } from './services/seller-visit.mjs';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';

import { categories, catalogRecords } from './ssr/catalog-data.mjs';
import { escapeHtml } from './ssr/format.mjs';
import { themeSwitch } from './ssr/theme.mjs';

const preview = new URL('../../preview/tokocece/', import.meta.url);
const release = new URL('../../dists/tokocece/', import.meta.url);
const read = url => readFileSync(url, 'utf8');
const body = url => read(url).split('<body')[1]?.trim();
const home = body(new URL('index.html', preview));
const example = body(new URL('docs/pages/index.html', preview));
assert.ok(home && example, 'Missing preview body');
const normalized = example
  .replaceAll('../../assets/', 'assets/')
  .replaceAll('href="../pages/', 'href="docs/pages/')
  .replaceAll('data-route="../pages/', 'data-route="docs/pages/')
  .replaceAll('action="../pages/', 'action="docs/pages/');
assert.ok(normalized === home, 'Homepage bodies differ after normalizing preview paths');

const ids = [...home.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate homepage ID');
for (const [, id] of home.matchAll(/(?:aria-controls="|href="#)([^"]+)"/g)) {
  assert.ok(ids.includes(id), 'Missing target ' + id);
}
const assets = new URL('assets/', release);
const { entrypoints } = JSON.parse(read(new URL('entrypoints.json', assets)));
const layers = ['tokens', 'elements', 'components', 'sections', 'pages'];
const files = new Set();
function check(url) {
  assert.ok(url.href.startsWith(assets.href), 'Unexpected asset location ' + url);
  assert.ok(statSync(url).isFile(), 'Expected a file ' + url);
  files.add(url.href);
}
for (const layer of layers) {
  const entry = entrypoints['tokocece-' + layer];
  assert.ok(entry?.css?.length, 'Missing style for ' + layer);
  if (layer !== 'tokens') assert.ok(entry.js?.length, 'Missing script for ' + layer);
  for (const path of [...entry.css, ...(entry.js || [])]) {
    assert.ok(path.startsWith('/assets/'), 'Expected root-relative entry ' + path);
    const file = new URL(path.slice(1), release);
    check(file);
    if (!path.endsWith('.css')) continue;
    for (const [, ref] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (!ref.startsWith('data:') && !ref.startsWith('#')) check(new URL(ref, file));
    }
  }
}
for (const [, src] of home.matchAll(/src="(assets\/[^"]+)"/g)) check(new URL(src, release));
for (const brandAsset of [
  'images/brand/blank.png',
  'images/brand/favicon.ico',
  'images/brand/favicon-dark.ico',
  'images/brand/favicon-32x32.png',
  'images/brand/favicon-dark-32x32.png',
  'images/brand/favicon-192x192.png',
  'images/brand/favicon-dark-192x192.png',
  'images/brand/apple-touch-icon.png',
]) {
  check(new URL(brandAsset, assets));
}
assert.ok(
  statSync(new URL('favicon.ico', preview)).isFile(),
  'Missing preview/tokocece/favicon.ico',
);
assert.ok(statSync(new URL('favicon.ico', release)).isFile(), 'Missing dists/tokocece/favicon.ico');

const manifest = JSON.parse(read(new URL('manifest.json', assets)));
for (const [name, file] of Object.entries(manifest)) {
  if (/^assets\/tc-.*\.js$/.test(name)) check(new URL(file, assets));
}

// A stale release can still have a valid manifest but lack the submenu controller.
const adminChunk = manifest['assets/tc-administrator.js'];
assert.ok(adminChunk, 'Missing administrator entry in the release manifest');
const regionalChunk = manifest['assets/tc-regional.js'];
assert.ok(regionalChunk, 'Missing regional entry in the release manifest');
assert.match(
  read(new URL(adminChunk, assets)),
  /#admin-shortcuts/,
  'Rebuild the administrator script',
);
assert.match(
  read(new URL(regionalChunk, assets)),
  /Partner Wilayah/,
  'Rebuild the regional partner script',
);
assert.match(
  read(new URL('tokocece-pages.css', assets)),
  /\.tc-admin-shortcuts/,
  'Rebuild the administrator styles',
);
assert.match(
  read(new URL('tokocece-pages.css', assets)),
  /\.tc-regional-kpis/,
  'Rebuild the regional partner styles',
);

const pages = new URL('docs/pages/', preview);
const paths = readdirSync(pages, { recursive: true }).filter(path => path.endsWith('.html'));
for (const role of ['agen', 'mitra']) {
  for (const [i, slug] of ['profile', 'region', 'addresses', 'payout', 'security'].entries()) {
    const page = read(new URL('administrator/' + role + '-' + slug + '.html', pages));
    assert.ok(page.includes('data-agent-profile="' + i + '"'), slug);
    if (slug === 'payout' || slug === 'security')
      assert.match(page, /autocomplete="one-time-code"/, slug);
  }
}
assert.match(read(new URL('administrator/mitra-store.html', pages)), /data-store-photo-editor/);
const signup = read(new URL('accounts/signup.html', pages));
const upgrade = read(new URL('accounts/user/upgrade.html', pages));
assert.match(signup, /name="role" value="user" checked/);
assert.doesNotMatch(signup, /name="role" value="administrator"/);
for (const role of ['agen', 'mitra', 'partner']) {
  assert.ok(signup.includes('name="role" value="' + role + '"'), role);
  assert.ok(upgrade.includes('data-apply-option="' + role + '"'), role);
  const form = read(new URL('accounts/' + role + '/apply.html', pages));
  assert.match(
    form,
    /data-role-payment data-fee="Rp [0-9.]+"[\s\S]*data-pay-role[\s\S]*hidden data-paid-form/,
    role,
  );
  assert.equal(form.includes('id="store-name"'), role === 'mitra');
  assert.equal(form.includes('id="network-plan"'), role === 'partner');
  assert.ok(form.includes('accounts/' + role + '/review.html'), role);
  assert.ok(
    read(new URL('accounts/' + role + '/review.html', pages)).includes(
      'data-review-role="' + role + '"',
    ),
    role,
  );
}
const checked = new Set();
let rendered = 0;
for (const file of paths) {
  const url = new URL(file, pages);
  const html = read(url);
  if (/<body[^>]*\btc-page-(admin|member)\b/.test(html)) {
    for (const [dialog, heading] of html.matchAll(
      /<dialog\b[^>]*aria-labelledby="([^"]+)"[^>]*>.*?<\/dialog>/gs,
    )) {
      // The mobile shortcuts dialog borrows its header from the desktop rail.
      const content = heading === 'admin-drawer-title' ? html : dialog;
      assert.ok(content.includes('id="' + heading + '"'), file + ' · ' + heading);
      assert.ok(
        /<button[^>]*class="tc-close"[^>]*data-dialog-close[^>]*aria-label="[^"]+"/.test(content),
        file + ' · ' + heading,
      );
      assert.ok(!dialog.includes('autofocus'), file + ' · focus only on open');
    }
  }
  if (file === 'blogs/jurnal.html') {
    const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1];
    assert.ok(main, file);
    assert.equal(main.match(/role="search"/g)?.length, 1, file);
    const [front, list] = main.split('<div class="tc-journal-list">');
    const featured = [...front.matchAll(/data-story="([^"]+)"/g)].map(match => match[1]);
    const entries = [...list.matchAll(/data-story="([^"]+)"( hidden)?/g)];
    assert.equal(new Set(featured).size, 3);
    assert.equal(new Set(entries.map(match => match[1])).size, entries.length);
    assert.deepEqual(
      new Set(entries.filter(match => match[2]).map(match => match[1])),
      new Set(featured),
    );
  }
  if (html.includes('<header class="tc-header ')) {
    assert.equal((html.match(/data-account-toggle/g) || []).length, 1, file);
    assert.equal((html.match(/id="account-menu"/g) || []).length, 1, file);
    assert.equal((html.match(/data-account-menu/g) || []).length, 1, file);
    assert.equal(
      (html.match(/class="tc-mobile-foot tc-account-drawer-foot"/g) || []).length,
      1,
      file,
    );
    assert.match(html, /images\/icons\/logout\.svg/, file);
  }
  if (file.startsWith('administrator/')) {
    const sidebar = html.match(/<aside class="tc-admin-sidebar"[^>]*>(.*?)<\/aside>/s)?.[1];
    assert.ok(sidebar, file);
    const sidebarMenu = sidebar.match(/<nav\b[^>]*>[\s\S]*<\/footer>/)?.[0] || '';
    assert.doesNotMatch(sidebarMenu, /<a\s/, file);
    assert.match(sidebar, /tc-admin-toggle tc-disclosure-icon/, file);
    assert.match(sidebar, /aria-controls="admin-menu"/, file);
    assert.match(sidebar, /<footer>.*data-item="profile"/s, file);
    const selected = [...sidebar.matchAll(/aria-pressed="true"\s+data-item="([^"]+)"/g)];
    assert.equal(selected.length, 1, file);
    assert.match(html, /<dialog id="admin-shortcuts"/, file);
    assert.match(html, /class="tc-admin-shortcuts"/, file);
    const sections = [...sidebar.matchAll(/data-item="([^"]+)"/g)].map(match => match[1]);
    const shortcuts = [...html.matchAll(/class="tc-admin-subnav" data-section="([^"]+)"/g)].map(
      match => match[1],
    );
    assert.deepEqual(
      shortcuts,
      sections.filter(key => key !== 'index'),
      file,
    );
    const orderSubnav = html.match(
      /<nav class="tc-admin-subnav" data-section="order"[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1];
    assert.ok(orderSubnav, file);
    assert.equal((orderSubnav.match(/class="tc-admin-subitem"/g) || []).length, 2, file);
    assert.doesNotMatch(orderSubnav, /Booking layanan/, file);
    assert.match(html, /data-section="order"[^>]*>\s*<button[^>]*data-order-list-link/, file);
    const activeKey = selected[0][1];
    const allAdminOrders = [...orderPages, sessionOrderPage];
    const detail = allAdminOrders.find(page => file === 'administrator/' + page.file);
    const report = allAdminOrders.find(
      page => page.report && file === 'administrator/' + page.reportFile,
    );
    const personal = personalPages.find(page => file === 'administrator/' + page.file);
    if (detail) {
      assert.equal(activeKey, 'order');
      assert.deepEqual(
        [...html.matchAll(/data-order-detail="([^"]+)"/g)].map(match => match[1]),
        [detail.id],
      );
      assert.match(html, /data-advance/);
      assert.doesNotMatch(html, /autofocus|<h1[^>]*tabindex/);
      if (isExternalSellerRecord(detail.record)) {
        assert.match(html, /data-seller-handoff/, file);
      }
    } else if (report) {
      assert.equal(activeKey, 'order');
      assert.match(html, /data-report-page/, file);
    } else if (personal) {
      assert.equal(activeKey, 'order');
      assert.match(html, /data-personal-orders/, file);
    } else if (activeKey === 'order') {
      assert.equal(file, 'administrator/order.html');
      assert.match(html, /data-order-records="/, file);
      assert.match(html, /data-order-template/, file);
      assert.doesNotMatch(html, /data-booking-queues/, file);
      assert.doesNotMatch(html, /data-order-detail/);
    } else if (activeKey === 'index') {
      assert.equal(file, 'administrator/index.html');
      assert.match(html, /data-inspection-home/, file);
      assert.doesNotMatch(html, /order\.html\?view=2/, file);
    } else if (activeKey === 'payments') {
      assert.equal(file, 'administrator/payments.html');
      assert.match(html, /data-payments/, file);
    } else if (activeKey === 'profile' && file.startsWith('administrator/account-')) {
      assert.match(html, /data-work-settings=/, file);
      assert.doesNotMatch(html, /href="\.\.\/accounts\/(?:user|partner|mitra|agen)\//, file);
    } else if (activeKey === 'profile' && /^administrator\/(agen|mitra)-/.test(file)) {
      assert.match(html, /data-agent-profile=/, file);
    } else {
      assert.equal(file, 'administrator/' + activeKey + '.html');
      assert.match(html, new RegExp(`data-directory-admin="${activeKey}"`), file);
    }
  } else if (file.startsWith('partner/')) {
    const slug = file.slice('partner/'.length, -'.html'.length);
    const key =
      /^(personal-.*|expenses|wishlist|compare|addresses|(?:add|edit|remove)-address)$/.test(slug)
        ? 'buyer'
        : slug;
    if (key === 'buyer') {
      assert.match(html, /data-buyer-view=/, file);
      assert.doesNotMatch(html, /href="[^"]*accounts\/user\//, file);
    }
    assert.ok(
      [
        'index',
        'orders',
        'payments',
        'team',
        'regions',
        'notifications',
        'buyer',
        'profile',
      ].includes(key),
      'Unexpected partner module ' + file,
    );
    assert.match(html, new RegExp('data-regional="' + key + '"'), file);
    assert.match(html, /class="tc-admin-sidebar"/, file);
    assert.match(
      html,
      key === 'index' ? /class="tc-admin-rail" hidden>/ : /class="tc-admin-rail">/,
      file,
    );
    assert.doesNotMatch(html, /data-section="index"/, file);
    assert.match(html, /data-item="buyer"/, file);
    assert.match(html, /<dialog id="admin-shortcuts"/, file);
    assert.match(html, /name="robots" content="noindex, nofollow"/, file);
    assert.doesNotMatch(html, /data-directory-admin|data-work-settings|data-inspection-home/, file);
    if (key === 'index') assert.match(html, /<template data-partner-panels>/, file);
  } else {
    assert.doesNotMatch(html, /class="tc-admin-sidebar"/, file);
  }
  if (file.startsWith('services/penjual/')) {
    assert.match(html, /data-seller-visit/, file);
    assert.match(html, /data-visit-agent-name/, file);
    assert.match(html, /data-visit-agent-code/, file);
    assert.match(html, /data-visit-schedule/, file);
    assert.match(html, /data-visit-location/, file);
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/, file);
    assert.doesNotMatch(html, /class="tc-page-member"/, file);
  }
  if (html.includes('class="tc-page-member"')) {
    assert.equal((html.match(/tc-member-menu-button/g) || []).length, 1, file);
    assert.ok(!html.includes('tc-member-bar'), file);
  }
  if (
    ['payment', 'payment-failed', 'payment-pending', 'tracking'].some(key => file === key + '.html')
  )
    assert.match(html, /data-cancel-order/);
  if (file === 'order-cancelled.html')
    assert.doesNotMatch(html, /data-paid|data-cancel-order|data-proceed/);
  if (
    [
      'checkout.html',
      'support/cod.html',
      'support/shipping.html',
      'company/careers.html',
      'company/partnership.html',
      'accounts/agen/apply.html',
      'accounts/mitra/apply.html',
      'accounts/partner/apply.html',
      'accounts/user/add-address.html',
      'accounts/user/edit-address.html',
    ].includes(file)
  ) {
    const region = html.match(/<select [^>]*data-region[^>]*>([\s\S]*?)<\/select>/);
    assert.ok(region, file);
    assert.equal((region[1].match(/<optgroup /g) || []).length, 38, file);
    assert.equal((region[1].match(/<option[ >]/g) || []).length, 515, file);
    assert.match(html, /role="combobox"/, file);
  }
  if (file === 'company/partnership.html') {
    assert.equal((html.match(/role="combobox"/g) || []).length, 2, file);
    assert.equal((html.match(/role="listbox"/g) || []).length, 2, file);
  }
  if (/^accounts\/(user|mitra|partner)\/profile-address\.html$/.test(file)) {
    assert.equal((html.match(/id="photo-editor"/g) || []).length, 1, file);
    assert.match(html, /data-photo-save disabled/);
    assert.match(html, /type="file" accept="image\/jpeg,image\/png,image\/webp"/);
  }
  if (file.startsWith('accounts/user/orders/')) {
    assert.equal((html.match(/class="tc-order-tabs"/g) || []).length, 1, file);
    const nav = html.match(/<nav class="tc-order-tabs"[^>]*>(.*?)<\/nav>/s)?.[1];
    const links = [...nav.matchAll(/href="([^"]+)"/g)];
    assert.equal(links.length, 3, file);
    assert.equal((nav.match(/aria-current="page"/g) || []).length, 1, file);
    for (const [, target] of links)
      assert.equal(new URL('.', new URL(target, url)).href, new URL('.', url).href, file);
    if (file.includes('/tc-1042/') || file.includes('/tc-1035/'))
      assert.match(html, /class="tc-product-placeholder"/);
  }
  for (const [, row] of html.matchAll(/<article class="tc-member-order"([^]*?)<\/article>/g)) {
    assert.equal((row.match(/<a /g) || []).length, 1, file + ' should have one link per order');
    assert.match(row, /[/-]details\.html"/, file);
  }
  const pageIds = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  const targets = new Set(pageIds);
  assert.equal(targets.size, pageIds.length, 'Duplicate ID in ' + file);
  for (const [, id] of html.matchAll(/(?:aria-controls="|href="#)([^"]+)"/g)) {
    assert.ok(targets.has(id), file + ' missing target ' + id);
  }
  for (const [, path] of html.matchAll(/\s(?:href|src|srcset|action|data-route)="([^"\s?#]+)/g)) {
    const target = new URL(path, url);
    if (target.protocol !== 'file:' || checked.has(target.href)) continue;
    assert.ok(statSync(target).isFile(), file + ' missing ' + path);
    checked.add(target.href);
  }
  if (html.includes('<body class="tc-page-member"')) {
    assert.equal(
      (html.match(/class="tc-member-menu-button tc-floating-action"/g) || []).length,
      1,
      file,
    );
    assert.doesNotMatch(html, /class="tc-member-bar"/, file);
  } else {
    assert.doesNotMatch(html, /tc-member-menu-button/, file);
  }
  if (!html.includes('<body class="tc-page-')) continue;
  rendered++;
  const sellerVisit = file.startsWith('services/penjual/');
  if (sellerVisit) {
    assert.match(html, /data-seller-visit/, file);
    assert.match(html, /<meta name="referrer" content="no-referrer">/, file);
    assert.doesNotMatch(html, /data-account-menu|class="tc-theme-switch"/, file);
  } else {
    assert.equal(html.match(/class="tc-theme-switch"/g)?.length, 1, file);
    assert.ok(html.includes(themeSwitch), `Unexpected theme switch in ${file}`);
  }
  assert.equal((html.match(/<meta name="description" /g) || []).length, 1, file);
  assert.equal((html.match(/<meta name="robots" /g) || []).length, 1, file);
  assert.match(html, /<meta name="color-scheme" content="light dark">/, file);
  assert.match(
    html,
    /<link rel="icon" href="[^"]+images\/brand\/favicon\.ico" media="\(prefers-color-scheme: light\)"/,
    file,
  );
  assert.match(
    html,
    /<link rel="icon" href="[^"]+images\/brand\/favicon-dark\.ico" media="\(prefers-color-scheme: dark\)"/,
    file,
  );
  assert.match(html, /<link rel="apple-touch-icon" [^>]*apple-touch-icon\.png"/, file);
  const isPrivate =
    sellerVisit ||
    html.includes('<body class="tc-page-member"') ||
    file.startsWith('partner/') ||
    file.startsWith('accounts/client-') ||
    file.startsWith('administrator/');
  if (isPrivate) {
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/, file);
    assert.doesNotMatch(html, /<link rel="canonical"|property="og:url"/, file);
  } else {
    assert.equal((html.match(/<link rel="canonical" /g) || []).length, 1, file);
    assert.match(html, /<meta name="geo\.region" content="ID-JI">/, file);
    assert.match(
      html,
      /<link rel="describedby" type="text\/markdown"[^>]*href="https:\/\/tokocece\.com\/llms\.txt">/,
      file,
    );
    assert.match(
      html,
      /<link rel="alternate" type="text\/markdown"[^>]*href="https:\/\/tokocece\.com\/llms-full\.txt">/,
      file,
    );
    assert.match(
      html,
      /<meta property="og:image" content="https:\/\/tokocece\.com\/assets\/images\/brand\/blank\.png">/,
      file,
    );
    assert.match(
      html,
      /<meta name="twitter:image" content="https:\/\/tokocece\.com\/assets\/images\/brand\/blank\.png">/,
      file,
    );
    assert.match(html, /<meta property="og:title" /, file);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, file);
    const ldMatches = [
      ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
    ];
    assert.equal(ldMatches.length, 1, file + ' JSON-LD block');
    const parsedLd = JSON.parse(ldMatches[0][1]);
    assert.equal(parsedLd['@context'], 'https://schema.org', file);
    assert.ok(Array.isArray(parsedLd['@graph']) && parsedLd['@graph'].length >= 3, file);
  }
  assert.doesNotMatch(
    html,
    /<title>[^<]*&amp;amp;|href="[^"]*(?:product\.html\?produk|products\.html\?kategori)=/,
    file,
  );
}
for (const item of catalogRecords) {
  const html = read(new URL('products/' + item.slug + '.html', pages));
  assert.ok(html.includes('<h1 data-title>' + escapeHtml(item.title) + '</h1>'), item.slug);
  assert.match(html, /<p data-description>[^<]+<\/p>/);
  assert.match(html, /<dl data-specs><dt>/);
  assert.match(html, /data-picks[^>]*><article/);
}
for (const [slug] of categories) {
  const html = read(new URL('collection/category/' + slug + '.html', pages));
  const kinds = [...html.matchAll(/<article [^>]*data-kind="([^"]+)"/g)].map(match => match[1]);
  assert.ok(kinds.length && kinds.every(kind => kind === slug), slug);
}
for (const { record } of orderPages.filter(p => isExternalSellerRecord(p.record))) {
  const sellerUrl = new URL(`services/penjual/${record.id.toLowerCase()}.html`, pages);
  assert.ok(statSync(sellerUrl).isFile(), 'Missing seller page for ' + record.id);
}
assert.ok(
  statSync(new URL('services/penjual/pesanan.html', pages)).isFile(),
  'Missing dynamic session seller page',
);

const installDir = new URL('install/', preview);
for (const file of ['index.html', 'administrator.html']) {
  const url = new URL(file, installDir);
  const html = read(url);
  assert.match(html, /<a class="tc-skip-link" href="#main-content">/, 'install/' + file);
  assert.match(html, /<main id="main-content"/, 'install/' + file);
  assert.match(html, /<details class="tc-install-help">/, 'install/' + file);
  assert.equal((html.match(/class="tc-theme-switch"/g) || []).length, 1, 'install/' + file);
  assert.ok(statSync(url).size < 1_900_000, 'Unexpected duplicate payload in install/' + file);
  const pageIds = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  const targets = new Set(pageIds);
  assert.equal(targets.size, pageIds.length, 'Duplicate ID in install/' + file);
  for (const [, id] of html.matchAll(/(?:aria-controls="|aria-labelledby="|href="#)([^"]+)"/g)) {
    assert.ok(targets.has(id), 'install/' + file + ' missing target ' + id);
  }
  for (const [, path] of html.matchAll(/\s(?:href|src|action|data-complete-route)="([^"\s?#]+)/g)) {
    const target = new URL(path, url);
    if (target.protocol !== 'file:' || checked.has(target.href)) continue;
    assert.ok(statSync(target).isFile(), 'install/' + file + ' missing ' + path);
    checked.add(target.href);
  }
  if (file === 'index.html') {
    const markup = html.slice(html.indexOf('<body'), html.lastIndexOf('<script>'));
    const inputs = [...markup.matchAll(/<input\s+([^>]+)>/g)].map(match => match[1]);
    assert.equal(inputs.length, 25, 'Expected 25 installer inputs');
    for (const attrs of inputs) {
      const id = attrs.match(/\bid="([^"]+)"/)?.[1];
      const name = attrs.match(/\bname="([^"]+)"/)?.[1];
      assert.ok(id && name, 'Installer input missing id or name');
      assert.ok(markup.includes(`for="${id}"`), 'Missing label for ' + id);
    }
    assert.equal(
      (markup.match(/<button type="button" data-reveal\b/g) || []).length,
      6,
      'Expected 6 password reveals',
    );
  } else {
    assert.match(html, /data-install-complete/);
    assert.equal(
      (html.match(/<li><code>[A-Z0-9]{4}-[A-Z0-9]{4}<\/code><\/li>/g) || []).length,
      8,
      'Expected 8 recovery codes',
    );
    assert.match(html, /href="\.\.\/docs\/pages\/administrator\/index\.html"/);
  }
}

for (const dir of [preview, release]) {
  const llms = read(new URL('llms.txt', dir));
  const llmsFull = read(new URL('llms-full.txt', dir));
  assert.match(llms, /^# Toko Cece\n\n> /);
  assert.match(llms, /https:\/\/tokocece\.com\/llms-full\.txt/);
  assert.match(llmsFull, /^# Toko Cece — Dokumentasi Konteks Lengkap \(llms-full\.txt\)/);
  assert.match(llmsFull, /MacBook Air M1/);
  assert.match(llmsFull, /Titip Cari/);
}

for (const rootHtml of ['index.html', 'docs/index.html', 'components/meta.html']) {
  const html = read(new URL(rootHtml, preview));
  assert.match(html, /<link rel="describedby" type="text\/markdown"[^>]*llms\.txt"/, rootHtml);
  assert.match(
    html,
    /<meta property="og:image" content="https:\/\/tokocece\.com\/assets\/images\/brand\/blank\.png">/,
    rootHtml,
  );
  assert.match(html, /<meta property="og:title"/, rootHtml);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, rootHtml);
  assert.match(html, /<script type="application\/ld\+json">/, rootHtml);
}

console.log(
  'Homepage copies match. Checked',
  paths.length + 2,
  'HTML files,',
  rendered + 2,
  'rendered pages and',
  files.size,
  'release files.',
);
