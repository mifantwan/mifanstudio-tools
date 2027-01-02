import { resolveAssetsPrefix } from './asset-icon.js';
import { escapeHtml as esc } from '../../ssr/format.mjs';

// Use the same dimensional SVG family as the storefront and navigation.
const assets = {
  bell: 'bell-ring',
  review: 'clipboard',
  report: 'document',
  secure: 'shield',
  inspect: 'search',
  schedule: 'calendar',
  payment: 'payment',
  ledger: 'income',
  team: 'people',
  region: 'pin',
  shipping: 'truck',
  done: 'complete',
  orders: 'box',
  service: 'laptop',
  sent: 'sent',
  history: 'clock',
  next: 'right',
  add: 'add',
  close: 'close',
};

export function activityIcon(key) {
  const prefix = typeof document === 'undefined' ? '' : resolveAssetsPrefix();
  return `<img class="tc-activity-icon" alt="" src="${esc(prefix)}images/icons/${assets[key] || assets.bell}.svg">`;
}

const kinds = {
  '2fa': 'secure',
  log: 'secure',
  order: 'orders',
  join: 'team',
  close: 'secure',
  move: 'region',
  proof: 'payment',
  payment: 'payment',
  ledger: 'ledger',
  job: 'service',
  assign: 'team',
  transfer: 'region',
  escort: 'shipping',
  shipping: 'shipping',
  reschedule: 'schedule',
  parts: 'service',
  extension: 'schedule',
  capacity: 'region',
  coverage: 'region',
  handoff: 'team',
  safety: 'secure',
};
export function activityKind(row) {
  if (row.review) return 'review';
  if (row.bucket === 'action' && row.actions?.length && !row.actions.includes('shipped'))
    return 'review';
  if (row.bucket === 'action' && row.id.startsWith('order/')) return 'payment';
  return kinds[row.type || row.id.split('/')[0]] || (row.bucket === 'sent' ? 'sent' : 'bell');
}
