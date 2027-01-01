import { bindRolePreview } from './role-preview.js';
import { activeRole, workRoles, currentRole } from '../components/account-view.js';
import { permittedRoles, rememberWork } from '../components/role-applications.js';

// The sample picker is exclusive to explicitly marked wireframes.
export function bindWorkSwitcher(shell, role, signal, navigate) {
  if (shell.dataset.connectionMode === 'preview') return bindRolePreview(shell, role, signal);
  const switcher = shell.querySelector('.tc-role-switch');
  const allowed = permittedRoles();
  if (role === 'partner') {
    const shopping = !!shell.querySelector('[data-buyer-view]');
    switcher.textContent = shopping ? 'PB' : 'PW';
    switcher.title = shopping
      ? 'Belanja pribadi · Kembali ke Partner Wilayah'
      : 'Partner Wilayah · Buka belanja pribadi';
    switcher.setAttribute('aria-label', switcher.title);
    switcher.hidden = false;
    switcher.addEventListener(
      'click',
      () => {
        if (currentRole() !== 'partner' || permittedRoles()?.has('partner') === false) return;
        location.assign('../partner/' + (shopping ? 'index' : 'buyer') + '.html');
      },
      { signal },
    );
    return;
  }
  const cycle = ['agen', 'mitra', 'partner', 'administrator'].filter(
    key => !allowed || allowed.has(key),
  );
  const next = cycle[(cycle.indexOf(role) + 1) % cycle.length];
  switcher.textContent = { agen: 'AG', mitra: 'MT', partner: 'PW', administrator: 'AD' }[role];
  switcher.title = workRoles[role] + ' · Ganti ke ' + (workRoles[next] || 'Pembeli');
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
