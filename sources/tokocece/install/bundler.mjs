import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';

const MIME_TYPES = {
  woff2: 'font/woff2',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  png: 'image/png',
};

export function createOfflineAssets() {
  const assetCache = new Map();
  const cssVisited = new Set();

  function inlineAsset(url) {
    const key = url.href;
    let encoded = assetCache.get(key);
    if (!encoded) {
      const ext = url.pathname.split('.').pop();
      const mime = MIME_TYPES[ext];
      if (!mime) throw new Error('Unsupported offline asset type: ' + url.pathname);
      encoded = `data:${mime};base64,${readFileSync(url, 'base64')}`;
      assetCache.set(key, encoded);
    }
    return encoded;
  }

  function inlineCssFile(url) {
    if (cssVisited.has(url.href)) return '';
    cssVisited.add(url.href);
    return readFileSync(url, 'utf8')
      .replace(/url\("(\.\.[^"]+)"\)/g, (_, rel) => `url("${inlineAsset(new URL(rel, url))}")`)
      .replace(/@import "([^"]+)";/g, (_, rel) => inlineCssFile(new URL(rel, url)));
  }

  function bundleCss(relativePaths, baseUrl) {
    cssVisited.clear();
    return relativePaths.map(rel => inlineCssFile(new URL(rel, baseUrl))).join('\n');
  }

  return { inlineAsset, bundleCss };
}

export async function bundleScript(entryUrl) {
  const out = mkdtempSync(join(tmpdir(), 'tc-install-'));
  try {
    await new Promise((resolve, reject) =>
      webpack(
        {
          mode: 'production',
          entry: fileURLToPath(entryUrl),
          output: { path: out, filename: 'flow.js' },
        },
        (error, stats) => {
          if (error || stats.hasErrors()) reject(error || new Error(stats.toString()));
          else resolve();
        },
      ),
    );
    return readFileSync(join(out, 'flow.js'), 'utf8');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}
