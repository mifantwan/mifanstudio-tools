import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundleScript, createOfflineAssets } from './bundler.mjs';
import { installSteps, totpConfig } from './content.mjs';
import { renderCompletePage, renderInstallPage } from './templates.mjs';

const CSS_MODULES = [
  '../css/tokens.css',
  '../css/elements.css',
  '../css/components/fields.css',
  '../css/components/account-fields.css',
  '../css/components/theme-switch.css',
  '../css/pages/system.css',
  './install.css',
];

export function syncInstallGuide(doc) {
  const block = `<article data-install-guide><h3>Installation</h3><ul><li><a href="../install/index.html" target="_blank" rel="noopener">Instalasi awal platform <span>↗</span></a></li>
<li><a href="../install/administrator.html" target="_blank" rel="noopener">Instalasi selesai &amp; pemulihan 2FA <span>↗</span></a></li></ul></article>`;
  return doc
    .replace(/<article data-install-guide>[\s\S]*?<\/article>\s*/g, '')
    .replace(/<article(?: data-admin-guide)?>\s*<h3>Administrator<\/h3>/, block + '\n      $&');
}

export async function writeInstall({ guide, read = file => readFileSync(file, 'utf8') } = {}) {
  const { inlineAsset, bundleCss } = createOfflineAssets();
  const css = bundleCss(CSS_MODULES, import.meta.url);
  const script = await bundleScript(new URL('flow.js', import.meta.url));
  const logoSrc = inlineAsset(new URL('../images/brand/tokocece.jpg', import.meta.url));
  const faviconHref = inlineAsset(new URL('../images/brand/favicon-32x32.png', import.meta.url));
  const faviconDarkHref = inlineAsset(
    new URL('../images/brand/favicon-dark-32x32.png', import.meta.url),
  );
  const iconAsset = name => inlineAsset(new URL(`../images/${name}.svg`, import.meta.url));

  const dest = new URL('../../../preview/tokocece/install/', import.meta.url);
  mkdirSync(dest, { recursive: true });

  writeFileSync(
    new URL('index.html', dest),
    renderInstallPage({
      steps: installSteps,
      totpConfig,
      css,
      script,
      logoSrc,
      faviconHref,
      faviconDarkHref,
      iconAsset,
    }),
  );

  writeFileSync(
    new URL('administrator.html', dest),
    renderCompletePage({
      steps: installSteps,
      totpConfig,
      css,
      script,
      logoSrc,
      faviconHref,
      faviconDarkHref,
      iconAsset,
    }),
  );

  if (guide) {
    const current = read(guide);
    const updated = syncInstallGuide(current);
    if (updated !== current) writeFileSync(guide, updated);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const guide = new URL('../../../preview/tokocece/docs/index.html', import.meta.url);
  await writeInstall({ guide });
}
