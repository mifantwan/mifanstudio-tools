import { resolveAssetsPrefix } from './asset-icon.js';

// Catalog products keep a blank image slot. Services use the same artwork in every view.
const services = {
  inspeksi: 'shield',
  'titip-cari': 'search',
  'rakit-pc': 'desktop',
  'titip-beli': 'cart',
};
export function serviceIcon(line) {
  return (
    (Object.hasOwn(services, line.service) && services[line.service]) ||
    (line.prepaidService ? 'desktop' : line.booking || line.service ? 'shield' : '')
  );
}

export function itemMedia(line) {
  const key = serviceIcon(line);
  const el = document.createElement(key ? 'img' : 'div');
  el.className = 'tc-item-media ' + (key ? 'tc-icon' : 'tc-product-placeholder');
  el.setAttribute('aria-hidden', 'true');
  if (key) {
    el.alt = '';
    const refIcon = document.querySelector('.tc-header .account img, .tc-admin-item img')?.src;
    el.src = refIcon
      ? new URL(key + '.svg', refIcon).href
      : resolveAssetsPrefix(document) + 'images/icons/' + key + '.svg';
  }
  return el;
}
export function serviceSummary(item) {
  return (
    item.rows?.find(([key]) => key === 'Perangkat' || key === 'Laptop')?.[1] || item.spec || ''
  );
}
export function oneLine(tag, value) {
  const el = document.createElement(tag);
  el.className = 'tc-item-title';
  el.textContent = value;
  el.title = value;
  return el;
}
export function lineSummary(item, price) {
  const row = document.createElement('div');
  row.className = 'tc-line-summary';
  const info = document.createElement('div');
  const details = document.createElement('small');
  details.textContent = [serviceSummary(item), item.plan, price].filter(Boolean).join(' · ');
  info.append(oneLine('strong', item.quantity + ' × ' + item.name), details);
  row.append(itemMedia(item), info);
  return row;
}
