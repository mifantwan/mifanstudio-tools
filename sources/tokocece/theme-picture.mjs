// Decorative scenes have a day original and a matching night WebP.
export function themePicture(src, attributes = '') {
  const night = src.replace(/\.(jpe?g|png|webp|avif)(?=$|[?#])/i, '-night.webp');
  const trimmed = attributes.trim();
  const hasAlt = /\balt\s*=/.test(trimmed);
  const imgAttrs = [hasAlt ? '' : 'alt=""', trimmed].filter(Boolean).join(' ');
  const source =
    night !== src ? `<source media="(prefers-color-scheme: dark)" srcset="${night}">` : '';
  return `<picture class="tc-scene">${source}<img src="${src}" ${imgAttrs}></picture>`;
}
