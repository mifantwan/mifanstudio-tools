import { activeRole, dashboardPath, pendingRole, workRoles } from './account-view.js';

// Static preview only. The server must resolve roles from authenticated accounts.
export const previewAccounts = new Map([
  ['admin@contoh.com', 'administrator'],
  ['administrator@contoh.com', 'administrator'],
  ['agen@contoh.com', 'agen'],
  ['mitra@contoh.com', 'mitra'],
  ['partner@contoh.com', 'partner'],
]);

export function loginDestination(form) {
  const page = location.pathname.split('/').pop();
  if (!['login.html', 'password.html', 'verify.html'].includes(page)) return form.action;

  const role =
    page === 'verify.html'
      ? pendingRole.read()
      : previewAccounts.get(form.querySelector('#account-email').value.trim().toLowerCase());
  if (page === 'login.html') {
    pendingRole.write(role || '');
    return form.action;
  }

  pendingRole.write('');
  if (!Object.hasOwn(workRoles, role)) return form.action;
  activeRole.write(role);
  return new URL(dashboardPath(role), location.href).href;
}
