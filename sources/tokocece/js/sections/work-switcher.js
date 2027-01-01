import { activeRole, workRoles, currentRole } from '../components/account-view.js';
import { permittedRoles, rememberWork } from '../components/role-applications.js';

// The unbound wireframe cycles through sample roles. Approved accounts use their grants.
export function bindWorkSwitcher(shell, role, signal, navigate) {
  const switcher = shell.querySelector('.tc-role-switch');
  const allowed = permittedRoles();
  const cycle = ['agen', 'mitra', 'partner', 'administrator'].filter(
    key => !allowed || allowed.has(key),
  );
  const next = cycle[(cycle.indexOf(role) + 1) % cycle.length];
  switcher.textContent = { agen: 'AG', mitra: 'MT', partner: 'PW', administrator: 'AD' }[role];
  switcher.title = workRoles[role] + ' · Ganti ke ' + (workRoles[next] || 'Pelanggan');
  switcher.setAttribute('aria-label', switcher.title);
  switcher.hidden = cycle.length < 2;
  switcher.addEventListener(
    'click',
    () => {
      if (
        cycle.length < 2 ||
        permittedRoles()?.has(next) === false ||
        (currentRole() || 'administrator') !== role
      )
        return;
      if (!activeRole.write(next)) {
        switcher.title = 'Tidak dapat menyimpan peran di browser.';
        return;
      }
      rememberWork(next);
      navigate(next);
    },
    { signal },
  );
}
