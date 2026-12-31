// Shared asset & flat-3D icon URL resolver (Dependency Inversion: prefers explicit
// data-assets-prefix hooks before falling back to document stylesheet prefix).
export function resolveAssetsPrefix(root = document) {
  const doc = root?.ownerDocument || root;
  const hooked =
    root?.closest?.('[data-assets-prefix]') || doc?.querySelector?.('[data-assets-prefix]');
  if (hooked?.dataset?.assetsPrefix) return hooked.dataset.assetsPrefix;
  const href =
    doc?.querySelector?.('link[href*="tokocece-tokens.css"]')?.getAttribute('href') || '';
  return href ? href.replace(/tokocece-tokens\.css.*$/, '') : '../../../assets/';
}

export function assetIcon(name = 'shield', root = document) {
  const prefix = resolveAssetsPrefix(root);
  return `<img class="tc-icon" width="18" height="18" alt="" src="${prefix}images/icons/${name}.svg">`;
}
