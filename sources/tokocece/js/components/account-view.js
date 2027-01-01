import { personalFile } from '../../accounts/order-path.mjs';
import { permittedRoles, preferredWork } from './role-applications.js';
import { createTextStorage } from './storage.js';

// Firefox isolates session storage between local HTML files. The offline
// prototype shares only role keys and a receipt reference across files.
const area =
  typeof location !== 'undefined' && location.protocol === 'file:'
    ? 'localStorage'
    : 'sessionStorage';
export const activeRole = createTextStorage('tc-account-view', '', area);
export const lastOrder = createTextStorage('tc-account-order', '', area);
export const pendingRole = createTextStorage('tc-account-pending-role', '', area);
export const workRoles = {
  administrator: 'Administrator',
  agen: 'Agen',
  mitra: 'Mitra',
  partner: 'Partner Wilayah',
};

export function dashboardPath(role) {
  if (role === 'partner') return '../partner/index.html';
  return Object.hasOwn(workRoles, role) ? '../administrator/index.html' : 'user/index.html';
}

export function currentRole() {
  const role = activeRole.read();
  if (!Object.hasOwn(workRoles, role)) return role === 'user' ? role : '';
  const allowed = permittedRoles();
  if (!allowed || allowed.has(role)) return role;
  if (role === 'agen' && allowed.has('mitra')) return 'mitra';
  return preferredWork() || 'user';
}

export function personalPath(role, key, tab) {
  if (role === 'partner') return 'partner/' + (key ? personalFile(key, tab) : 'buyer.html');
  if (Object.hasOwn(workRoles, role)) return 'administrator/' + personalFile(key, tab);
  return 'accounts/user/orders' + (key ? '/' + key + '/' + tab : '') + '.html';
}
