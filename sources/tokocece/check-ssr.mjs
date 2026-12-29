// Run after building both Toko Cece profiles. No browser or runtime dependencies.
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';

import { categories, catalogRecords } from './ssr/catalog-data.mjs';
import { escapeHtml } from './ssr/format.mjs';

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

const manifest = JSON.parse(read(new URL('manifest.json', assets)));
for (const [name, file] of Object.entries(manifest)) {
  if (/^assets\/tc-.*\.js$/.test(name)) check(new URL(file, assets));
}

const pages = new URL('docs/pages/', preview);
const paths = readdirSync(pages, { recursive: true }).filter(path => path.endsWith('.html'));
const checked = new Set();
let rendered = 0;
for (const file of paths) {
  const url = new URL(file, pages);
  const html = read(url);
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
      'accounts/mitra/apply.html',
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
    assert.match(row, /\/details\.html"/, file);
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
  assert.equal(html.match(/class="tc-theme-switch"/g)?.length, 1, file);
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

const installDir = new URL('install/', preview);
for (const file of ['index.html', 'administrator.html']) {
  const url = new URL(file, installDir);
  const html = read(url);
  assert.match(html, /<a class="tc-skip-link" href="#main-content">/, 'install/' + file);
  assert.match(html, /<main id="main-content"/, 'install/' + file);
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

console.log(
  'Homepage copies match. Checked',
  paths.length + 2,
  'HTML files,',
  rendered + 2,
  'rendered pages and',
  files.size,
  'release files.',
);
