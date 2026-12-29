import { createTextStorage } from './storage.js';

// Firefox isolates session storage between local HTML files. The offline
// prototype shares only the view key and a receipt reference across files.
const area = location.protocol === 'file:' ? 'localStorage' : 'sessionStorage';
export const activeRole = createTextStorage('tc-account-view', '', area);
export const lastOrder = createTextStorage('tc-account-order', '', area);
export function currentRole() {
  const role = activeRole.read();
  return ['user', 'mitra', 'partner'].includes(role) ? role : '';
}
