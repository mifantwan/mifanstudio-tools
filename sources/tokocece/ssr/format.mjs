import { replaceHeadMeta } from './metadata.mjs';

const rupiahFormatter = new Intl.NumberFormat('id-ID');

export function formatRupiah(value) {
  return 'Rp ' + rupiahFormatter.format(Number(value));
}

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function renderBreadcrumbs(items) {
  const trail = items
    .map(([label, href, extraAttrs = '']) => {
      const text = escapeHtml(label);
      if (href) {
        const attrs = extraAttrs ? ' ' + extraAttrs.trim() : '';
        return `<a href="${href}"${attrs}>${text}</a>`;
      }
      const attrs = extraAttrs ? ' ' + extraAttrs.trim() : '';
      return `<span aria-current="page"${attrs}>${text}</span>`;
    })
    .join(' <span aria-hidden="true">/</span> ');
  return `<nav class="tc-crumbs" aria-label="Lokasi">${trail}</nav>`;
}

export function resolveRelativePaths(html, file) {
  const depth = file.split('/').length - 1;
  const assetPrefix = '../'.repeat(depth + 2) + 'assets/';
  const pagePrefix = depth ? '../'.repeat(depth) : './';
  return html.replaceAll('../../assets/', assetPrefix).replaceAll('../pages/', pagePrefix);
}

export function applyPageShell(shell, options = {}) {
  const { bodyClass, title, description } = options;
  let next = shell;
  if (bodyClass) {
    next = next.replace(/<body class="[^"]+"/, `<body class="${escapeHtml(bodyClass)}"`);
  }
  if (title || description || options.file || options.privatePage || options.noindex) {
    const currentTitle =
      title ||
      next
        .match(/<title>([\s\S]*?)<\/title>/)?.[1]
        ?.replaceAll('&amp;', '&')
        .replaceAll('&quot;', '"') ||
      'Toko Cece';
    const currentDescription =
      description ||
      next
        .match(/<meta name="description" content="([^"]*)"/)?.[1]
        ?.replaceAll('&amp;', '&')
        .replaceAll('&quot;', '"') ||
      '';
    next = replaceHeadMeta(next, {
      ...options,
      title: currentTitle,
      description: currentDescription,
    });
  }
  return next;
}
