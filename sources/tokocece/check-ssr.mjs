// Run after building both Toko Cece profiles. No browser or runtime dependencies.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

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
console.log('Homepage copies match. Checked', ids.length, 'IDs and', files.size, 'release files.');
