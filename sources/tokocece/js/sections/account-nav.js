import { workFile } from '../../accounts/work-path.mjs';
import { renderEnrollment } from '../components/enrollment.js';
import {
  identity,
  demoLogin,
  permittedRoles,
  preferredWork,
  rememberWork,
} from '../components/role-applications.js';
import { refreshAvatars } from '../components/avatar.js';
import {
  activeRole,
  currentRole,
  dashboardPath,
  pendingRole,
  workRoles,
} from '../components/account-view.js';

const mounted = new WeakSet();

function updateMenu(menu, drawer, role, account, base) {
  const signedIn = Boolean(role);
  for (const scope of [menu, drawer]) {
    if (!scope) continue;
    for (const element of scope.querySelectorAll('[data-signed-in]')) element.hidden = !signedIn;
  }
  const label = menu.querySelector('.tc-member-identity small');
  label.textContent = { user: 'Pelanggan', ...workRoles }[role] || '';
  if (role === 'partner') {
    for (const link of menu.querySelectorAll('a[href]')) {
      const path = new URL(link.href).pathname.split('/accounts/')[1];
      const route = {
        'user/wishlist.html': 'wishlist',
        'user/compare.html': 'compare',
        'roles.html': 'buyer',
      }[path];
      if (route) link.href = new URL('../partner/' + route + '.html', base);
    }
  }
  const work = menu.querySelector('[data-work-profile]');
  work.hidden = !['agen', 'mitra', 'partner'].includes(role);
  if (!work.hidden)
    work.href = new URL(
      role === 'agen' || role === 'mitra'
        ? `../administrator/${role}-profile.html`
        : '../partner/profile.html',
      base,
    ).href;
  for (const link of menu.querySelectorAll('[data-login-next]')) {
    const next = link.dataset.loginNext;
    if (role === 'partner' && !link.hasAttribute('data-account-home')) {
      const path = {
        orders: 'buyer.html',
        'profile-address': 'addresses.html',
        security: 'profile.html?view=3',
      }[next];
      link.hidden = !path;
      if (path) link.href = new URL('../partner/' + path, base);
      continue;
    }
    link.href = signedIn
      ? link.hasAttribute('data-account-home')
        ? account.href
        : new URL(
            role !== 'partner' && Object.hasOwn(workRoles, role)
              ? '../administrator/' + workFile('user/' + next)
              : 'user/' + next + '.html',
            base,
          ).href
      : account.href + '?next=' + next;
  }
}

export default function initAccountNav(root = document) {
  if (mounted.has(root)) return () => {};
  const account = root.querySelector('.tc-header a.account');
  const member = root.querySelector('[data-member]');
  if (root.querySelector('[data-client-page]')) return () => {};
  if (root.querySelector('.tc-page-account')) {
    if (/\/(login|signup|password)\.html$/.test(location.pathname)) {
      identity.write('');
      demoLogin.write('');
    }
    activeRole.write('');
    if (!location.pathname.endsWith('/verify.html')) pendingRole.write('');
  }
  if (!account) return () => {};
  mounted.add(root);

  const base = new URL(account.href.replace(/accounts\/.+$/, 'accounts/'));
  const menu = root.querySelector('[data-account-menu]');
  const drawer = root.querySelector('#account-menu');
  const toggle = root.querySelector('[data-account-toggle]');
  const compact = matchMedia('(max-width: 58.75rem)');
  const layout = member?.querySelector('.tc-member-layout');
  const body = drawer?.querySelector('.tc-mobile-body');
  // Personal shopping belongs to the same account, independent of its current work role.
  const preferred = preferredWork();
  if (preferred && !currentRole()) activeRole.write(preferred);
  const role = currentRole();
  const key = location.pathname.split('/accounts/')[1]?.replace(/\.html$/, '');
  if (member && role === 'partner' && key?.startsWith('user/')) {
    const order = key.match(/^user\/orders\/([\w-]+)\/(details|tracking|payment)$/);
    const page = order
      ? 'personal-' + order[1] + '-' + order[2]
      : {
          'user/index': 'buyer',
          'user/orders': 'buyer',
          'user/wishlist': 'wishlist',
          'user/compare': 'compare',
          'user/profile-address': 'addresses',
          'user/security': 'profile',
        }[key] || 'index';
    location.replace(new URL('../partner/' + page + '.html' + location.search, base));
    return () => {};
  }
  if (member && role !== 'partner' && Object.hasOwn(workRoles, role)) {
    const file = workFile(key);
    if (file) {
      mounted.delete(root);
      location.replace(new URL('../administrator/' + file + location.search + location.hash, base));
      return () => {};
    }
  }
  renderEnrollment(root);
  const profileRole = member?.dataset.member;
  const allowed = permittedRoles();
  if (allowed && profileRole && !allowed.has(profileRole)) {
    mounted.delete(root);
    location.replace(new URL('user/upgrade.html', base));
    return () => {};
  }
  const roleOnPage = member ? profileRole || role || 'user' : '';
  const accountHome = dashboardPath;
  if (roleOnPage) activeRole.write(roleOnPage);
  if (member && roleOnPage !== 'partner' && Object.hasOwn(workRoles, roleOnPage)) {
    mounted.delete(root);
    location.replace(
      new URL('../administrator/' + workFile(key) + location.search + location.hash, base),
    );
    return () => {};
  }
  const roleOptions = member?.querySelectorAll('[data-role-option]') ?? [];
  function selectRole(event) {
    const role = event.currentTarget.dataset.roleOption;
    rememberWork(role);
    activeRole.write(role);
  }
  for (const option of roleOptions) {
    if (
      option.dataset.roleOption === 'user' &&
      !allowed?.has('partner') &&
      (preferred || demoLogin.read())
    ) {
      option.href = new URL('../administrator/personal.html', base).href;
      option.querySelector('strong').textContent = 'Belanja pribadi';
      option.removeAttribute('aria-current');
      option.querySelector('[data-role-active]').hidden = true;
      option.removeAttribute('data-role-option');
      continue;
    }
    if (allowed && !allowed.has(option.dataset.roleOption)) option.hidden = true;
    else option.addEventListener('click', selectRole);
  }
  const initialIdentity = identity.read();
  function syncLink(event) {
    if (
      event?.persisted &&
      member &&
      (identity.read() !== initialIdentity ||
        member.querySelector(
          '.tc-application,[data-apply-option],[data-role-option],[data-address-book],[data-profile-form]',
        ))
    ) {
      location.reload();
      return;
    }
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
      if (role !== 'partner' && Object.hasOwn(workRoles, role)) {
        for (const a of menu.querySelectorAll('a[href]')) {
          const path = new URL(a.href).pathname.split('/accounts/')[1];
          if (!path) continue;
          const file = workFile(path.replace(/\.html$/, ''));
          if (file) a.href = new URL('../administrator/' + file, base).href;
        }
      }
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
  const activity = new AbortController();
  if (member && roleOnPage === 'user') {
    import(/* webpackChunkName: "tc-activity" */ './activity.js').then(({ bindActivity }) =>
      bindActivity(member, 'user', activity.signal),
    );
  }
  window.addEventListener('pageshow', syncLink);
  compact.addEventListener('change', syncLayout);
  return () => {
    activity.abort();
    mounted.delete(root);
    for (const option of roleOptions) {
      option.hidden = false;
      option.removeEventListener('click', selectRole);
    }
    window.removeEventListener('pageshow', syncLink);
    compact.removeEventListener('change', syncLayout);
    if (toggle) delete toggle.dataset.ready;
    if (layout && menu) layout.prepend(menu);
  };
}
