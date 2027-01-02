import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { signRelease } from './sign.mjs';
import { releaseDeadline } from './check.js';

const week = 7 * 24 * 60 * 60 * 1000;
const start = Date.now();
const release = signRelease();
const claims = JSON.parse(atob(release.payload));

test('only approved names get permanent access', async () => {
  for (const host of ['tokocece.com', 'WWW.TokoCece.Com.', 'a.b.tokocece.com']) {
    assert.equal(await releaseDeadline(release, host), Infinity, host);
  }
  for (const host of [
    'example.com',
    'eviltokocece.com',
    'tokocece.com.example.org',
    'localhost',
    'themes.mifan.my.id',
    'a..tokocece.com',
    '',
  ]) {
    assert.equal(await releaseDeadline(release, host), claims.expires, host);
  }
  assert.ok(claims.expires >= start + week && claims.expires <= Date.now() + week);
});

test('exact subdomains and wildcard roots remain separate', async () => {
  const custom = signRelease('shop.example.com 1;\n*.example.org 1;');
  for (const host of ['shop.example.com', 'a.b.example.org']) {
    assert.equal(await releaseDeadline(custom, host), Infinity);
  }
  for (const host of ['example.com', 'a.shop.example.com', 'example.org']) {
    assert.notEqual(await releaseDeadline(custom, host), Infinity);
  }
  for (const source of ['', '* 1;', '*.com 1;', 'a..b 1;', 'bad.example/path 1;']) {
    assert.throws(() => signRelease(source));
  }
});

test('changing a signed deadline or substituting another signature fails', async () => {
  const payload = btoa(JSON.stringify({ ...claims, expires: claims.expires + week }));
  assert.equal(await releaseDeadline({ ...release, payload }, 'other.test'), 0);
  const { signature } = signRelease();
  assert.equal(await releaseDeadline({ ...release, signature }, 'other.test'), 0);
});

test('the distribution pairs its CSS rule and script without changing preview', () => {
  const read = (profile, ext) =>
    readFileSync(
      new URL('../../../' + profile + '/tokocece/assets/tokocece-elements.' + ext, import.meta.url),
      'utf8',
    );
  const selector = read('dists', 'css').match(
    /:root\.(tc-[\w-]{12})\s*\{\s*display:\s*none\s*!important/,
  );
  assert.ok(selector);
  assert.ok(read('dists', 'js').includes(selector[1]));
  for (const ext of ['css', 'js']) assert.ok(!read('preview', ext).includes(selector[1]));
});
