import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncInstallGuide } from './install/render.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const preview = join(root, 'preview/tokocece');
if (!process.argv[2]) throw new Error('Pass a new release directory for the static review.');
const release = resolve(process.argv[2]);
const site = join(release, 'tokocece');

// Only the public snapshot carries these restrictions. Keep disk-based design previews usable.
const reviewHead = `
  <meta name="robots" content="noindex, nofollow, noarchive">
  <style>
    html[data-review-copy] body { display: none !important }
    html[data-review-copy]::before {
      display: block; padding: 2rem; font: 1rem/1.5 system-ui;
      content: "Buka pratinjau di https://ui-preview.tokocece.com/";
    }
  </style>
  <script>
    if (!['https://ui-preview.tokocece.com', 'http://127.0.0.1:8082'].includes(location.origin)) {
      document.documentElement.setAttribute('data-review-copy', '');
    } else {
      window.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
          event.preventDefault();
        }
      });
    }
  </script>`;

// Encore cleans its output. Reserve a fresh directory outside the live preview.
mkdirSync(release, { recursive: true });
mkdirSync(site);
execFileSync('npm', ['run', 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    THEME: 'tokocece-dists',
    PROJECT_DOMAIN: 'tokocece',
    PROJECT_SOURCE: 'sources',
    PROJECT_DEST: release,
  },
});

// Use the rendered pages and their review notes, never the dev server's asset directory.
const files = ['index.html', 'favicon.ico'];
for (const folder of ['docs', 'install']) {
  for (const entry of readdirSync(join(preview, folder), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !/\.(html|css|js|md|rss|atom)$/.test(entry.name)) continue;
    files.push(join(relative(preview, entry.parentPath), entry.name));
  }
}
let count = 0;
for (const file of files) {
  const source = join(preview, file);
  const target = join(site, file);
  mkdirSync(dirname(target), { recursive: true });
  if (!file.endsWith('.html')) {
    writeFileSync(target, readFileSync(source));
    continue;
  }
  let html = readFileSync(source, 'utf8');
  if (file === join('docs', 'index.html')) html = syncInstallGuide(html);
  html = html.replace(/Pratinjau (?:privat|pribadi)/g, 'Demo Toko Cece');
  if (html.includes('id="account-email"') || html.includes('type="password"')) {
    html = html.replace(
      '<form class="tc-account-form" data-account-form',
      '<p class="tc-account-note">Demo · Gunakan data contoh saja.</p>$&',
    );
  }
  html = html.replace(/<meta name="(?:robots|googlebot|bingbot)"[^>]*>\s*/gi, '');
  html = html.replace(/<meta charset="utf-8"\s*\/?>/i, '$&' + reviewHead);
  if (!html.includes(reviewHead)) throw new Error(`Missing review metadata in ${file}`);
  writeFileSync(target, html);
  count++;
}
writeFileSync(join(site, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`Built ${count} review pages in ${site}`);
