import { profilePhoto, refreshAvatars } from '../components/avatar.js';
import {
  activeRole,
  currentRole,
  dashboardPath,
  pendingRole,
  personalPath,
  workRoles,
} from '../components/account-view.js';

function updateMenu(menu, drawer, role, account, base) {
  const signedIn = Boolean(role);
  for (const scope of [menu, drawer]) {
    if (!scope) continue;
    for (const element of scope.querySelectorAll('[data-signed-in]')) element.hidden = !signedIn;
  }
  const label = menu.querySelector('.tc-member-identity small');
  label.textContent = { user: 'Pelanggan', ...workRoles }[role] || '';
  const work = menu.querySelector('[data-work-profile]');
  work.hidden = role !== 'mitra' && role !== 'partner';
  if (!work.hidden) work.href = new URL(role + '/profile-address.html', base).href;
  for (const link of menu.querySelectorAll('[data-login-next]')) {
    const next = link.dataset.loginNext;
    link.href = signedIn
      ? link.hasAttribute('data-account-home')
        ? account.href
        : new URL(next === 'orders' ? '../' + personalPath(role) : 'user/' + next + '.html', base)
            .href
      : account.href + '?next=' + next;
  }
}

export default function initAccountNav(root = document) {
  const account = root.querySelector('.tc-header a.account');
  const member = root.querySelector('[data-member]');
  if (root.querySelector('.tc-page-account')) {
    activeRole.write('');
    if (!location.pathname.endsWith('/verify.html')) pendingRole.write('');
    profilePhoto.write('');
  }
  if (!account) return;
  const base = new URL(account.href.replace(/accounts\/.+$/, 'accounts/'));
  const menu = root.querySelector('[data-account-menu]');
  const drawer = root.querySelector('#account-menu');
  const toggle = root.querySelector('[data-account-toggle]');
  const compact = matchMedia('(max-width: 58.75rem)');
  const layout = member?.querySelector('.tc-member-layout');
  const body = drawer?.querySelector('.tc-mobile-body');
  // Personal shopping belongs to the same account, independent of its current work role.
  const profileRole = member?.dataset.member;
  const roleOnPage = member
    ? profileRole && profileRole !== 'user'
      ? profileRole
      : currentRole() || 'user'
    : '';
  const accountHome = dashboardPath;
  if (roleOnPage) activeRole.write(roleOnPage);
  if (member && roleOnPage !== 'user') {
    const route = location.pathname.match(
      /\/accounts\/(?:user|mitra|partner)\/(index|orders)(?:\/([\w-]+)\/(details|tracking|payment))?\.html$/,
    );
    if (route) {
      const path =
        route[1] === 'index'
          ? accountHome(roleOnPage)
          : '../' + personalPath(roleOnPage, route[2], route[3]);
      location.replace(new URL(path + location.search + location.hash, base));
      return;
    }
    // Shared settings return to the active work dashboard.
    for (const link of member.querySelectorAll(
      'a[href$="accounts/user/index.html"]:not(.tc-account-row)',
    )) {
      link.href = new URL(accountHome(roleOnPage), base).href;
    }
    const form = member.querySelector('form[action$="accounts/user/index.html"]');
    if (form) form.action = new URL(accountHome(roleOnPage), base).href;
  }

  const roleOptions = member?.querySelectorAll('[data-role-option]') ?? [];
  function selectRole(event) {
    activeRole.write(event.currentTarget.dataset.roleOption);
  }
  for (const option of roleOptions) option.addEventListener('click', selectRole);
  function syncLink() {
    const role = roleOptions.length ? currentRole() : roleOnPage || currentRole();
    if (role) refreshAvatars(root);
    const target = role ? accountHome(role) : 'login.html';
    account.href = new URL(target, base).href;
    account.setAttribute('aria-label', role ? 'Akun saya' : 'Masuk atau buat akun');
    const label = account.querySelector('span');
    if (label) label.textContent = role ? 'Akun' : 'Masuk';
    // Leave the regular login link visible until a member can use the drawer.
    toggle?.toggleAttribute('data-ready', Boolean(role && drawer?.showModal));
    if (!role && drawer?.open) drawer.close();
    if (menu) {
      updateMenu(menu, drawer, role, account, base);
      const home = menu.querySelector('[data-account-home]');
      if (home && Object.hasOwn(workRoles, role)) {
        home.lastChild.textContent = 'Dasbor kerja';
        home.removeAttribute('aria-current');
      }
    }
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
    for (const option of roleOptions) option.removeEventListener('click', selectRole);
    window.removeEventListener('pageshow', syncLink);
    compact.removeEventListener('change', syncLayout);
    if (toggle) delete toggle.dataset.ready;
    if (layout && menu) layout.prepend(menu);
  };
}
