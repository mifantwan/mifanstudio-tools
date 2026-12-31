import { personalFile } from './order-path.mjs';

// Paths relative to administrator/. Login and recovery keep their standalone layout.
export function workFile(key) {
  if (key.endsWith('/index')) return 'index.html';
  const order = key.match(/^user\/orders(?:\/([\w-]+)\/(details|tracking|payment))?$/);
  if (order) return personalFile(order[1], order[2]);
  if (key === 'roles' || /^(user|partner|mitra|agen)\/[\w-]+$/.test(key))
    return 'account-' + key.replace('/', '-') + '.html';
  return '';
}
export function workLink(path) {
  return path.replace(/\.\.\/accounts\/([\w/-]+)\.html/g, (url, key) => workFile(key) || url);
}
