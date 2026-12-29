import { profilePhoto, refreshAvatars } from '../components/avatar.js';
import { activeRole, currentRole } from '../components/account-view.js';

function updateMenu(menu, drawer, role, account) {
  const signedIn = Boolean(role);
  for (const scope of [menu, drawer]) {
    if (!scope) continue;
    for (const element of scope.querySelectorAll('[data-signed-in]')) element.hidden = !signedIn;
  }
  const label = menu.querySelector('.tc-member-identity small');
  label.textContent = { user: 'Pelanggan', mitra: 'Mitra', partner: 'Partner Wilayah' }[role] || '';
  const work = menu.querySelector('[data-work-profile]');
  work.hidden = !signedIn || role === 'user';
  if (!work.hidden)
    work.href = new URL(role + '/profile-address.html', new URL('../', account.href)).href;
  for (const link of menu.querySelectorAll('[data-login-next]')) {
    const next = link.dataset.loginNext;
    link.href = signedIn
      ? link.hasAttribute('data-account-home')
        ? account.href
        : new URL('../user/' + next + '.html', account.href).href
      : account.href + '?next=' + next;
  }
}

export default function initAccountNav(root = document) {
  const account = root.querySelector('.tc-header a.account');
  const member = root.querySelector('[data-member]');
  if (root.querySelector('.tc-page-account')) {
    activeRole.write('');
    profilePhoto.write('');
  }
  if (!account) return;
  const menu = root.querySelector('[data-account-menu]');
  const drawer = root.querySelector('#account-menu');
  const toggle = root.querySelector('[data-account-toggle]');
  const compact = matchMedia('(max-width: 58.75rem)');
  const layout = member?.querySelector('.tc-member-layout');
  const body = drawer?.querySelector('.tc-mobile-body');
  const roleOnPage = member ? member.dataset.member || currentRole() || 'user' : '';
  if (roleOnPage) activeRole.write(roleOnPage);
  if (member && !member.dataset.member && roleOnPage !== 'user') {
    // Shared settings return to the active work dashboard.
    for (const link of member.querySelectorAll(
      'a[href$="accounts/user/index.html"]:not(.tc-account-row)',
    )) {
      link.href = link.href.replace('accounts/user/', 'accounts/' + roleOnPage + '/');
    }
    const form = member.querySelector('form[action$="accounts/user/index.html"]');
    if (form) form.action = form.action.replace('accounts/user/', 'accounts/' + roleOnPage + '/');
  }

  function syncLink() {
    const role = roleOnPage || currentRole();
    if (role) refreshAvatars(root);
    const target = role ? role + '/index.html' : 'login.html';
    account.href = account.href.replace(/accounts\/.+$/, 'accounts/' + target);
    account.setAttribute('aria-label', role ? 'Akun saya' : 'Masuk atau buat akun');
    const label = account.querySelector('span');
    if (label) label.textContent = role ? 'Akun' : 'Masuk';
    // Leave the regular login link visible until a member can use the drawer.
    toggle?.toggleAttribute('data-ready', Boolean(role && drawer?.showModal));
    if (!role && drawer?.open) drawer.close();
    if (menu) updateMenu(menu, drawer, role, account);
    if (member) {
      for (const option of member.querySelectorAll('[data-role-option]')) {
        const active = option.dataset.roleOption === (role || 'user');
        if (active) option.setAttribute('aria-current', 'true');
        else option.removeAttribute('aria-current');
        const pill = option.querySelector('[data-role-active]');
        if (pill) pill.hidden = !active;
      }
    }
  }
  function syncLayout() {
    if (!layout || !body || !menu) return;
    const host = compact.matches ? body : layout;
    if (menu.parentElement !== host) host.prepend(menu);
  }

  syncLink();
  syncLayout();
  window.addEventListener('pageshow', syncLink);
  compact.addEventListener('change', syncLayout);
  return () => {
    window.removeEventListener('pageshow', syncLink);
    compact.removeEventListener('change', syncLayout);
    if (toggle) delete toggle.dataset.ready;
    if (layout && menu) layout.prepend(menu);
  };
}
