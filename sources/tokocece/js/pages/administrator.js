import { bindInspectionSwitch } from './inspection-switch.js';
import { initWorkSettings, settingsTab } from './admin-account.js';
import { agentMenu, agentRoute } from './agent-profile.js';
import {
  demoLogin,
  identity,
  permittedRoles,
  rememberWork,
  preferredWork,
} from '../components/role-applications.js';
import { bindPayments } from './admin-payments.js';
import { bindDirectory } from './admin-directory.js';
import { bindDashboardFocus } from '../sections/admin-focus.js';
import { bindOverview } from './admin-overview.js';
import { visibleOrder } from '../components/preview-staff.js';
import { bindSearchSelect } from '../components/search-select.js';
import { bindOrders } from './admin-orders.js';
import { bindAdminShortcuts } from '../sections/admin-shortcuts.js';
import { activeRole, currentRole, pendingRole, workRoles } from '../components/account-view.js';
import { bindAdminSidebar } from '../sections/admin-sidebar.js';

// Open/Closed + Interface-Segregated workspace view registry:
// Each binder mounts only on its own matching container element.
const viewBinders = [
  ['[data-inspection-home]', (el, { role, signal }) => bindOverview(el, role, signal)],
  ['[data-orders]', (el, { signal }) => bindOrders(el, signal)],
  [
    '[data-payments]',
    (el, { role, choice, signal }) => {
      el.querySelector('h1').textContent = choice.dataset.heading;
      const crumb = el.querySelector('[data-payment-crumb]');
      if (crumb) crumb.textContent = choice.dataset.heading;
      bindPayments(el, role, choice.dataset.scope, signal);
    },
  ],
  ['[data-directory-admin]', (el, { choice, signal }) => bindDirectory(el, choice, signal)],
];

const mounted = new WeakSet();

function renderIdentity(shell, label) {
  const brandTag = shell.querySelector('.tc-brand-tag');
  const footerRole = shell.querySelector('footer small');
  if (brandTag) brandTag.textContent = label;
  if (footerRole) footerRole.textContent = label;
  shell.querySelector('aside')?.setAttribute('aria-label', label + ' Toko Cece');
  shell.querySelector('aside nav')?.setAttribute('aria-label', 'Menu ' + label);
}

function bindViews(shell, role, signal) {
  const label = workRoles[role];
  const orders = shell.querySelector('[data-orders]');
  const items = shell.querySelectorAll('.tc-admin-item');

  function updateTitle(item, shortcut) {
    let title = item.dataset.heading;
    if (item.dataset.item === 'order')
      title =
        (orders?.querySelector('[data-report-page]') ? 'Laporan · ' : '') +
        (orders?.querySelector('[data-order-detail]')?.dataset.orderDetail ?? title);
    if (label !== workRoles.administrator) {
      if (item.dataset.item === 'index') title = 'Dasbor ' + label;
      if (item.dataset.item === 'profile') title = 'Profil ' + label;
    }
    shell.ownerDocument.title =
      (shortcut?.dataset.heading || title) + ' · ' + label + ' · Toko Cece';
  }

  const selected = shell.querySelector('.tc-admin-item[aria-pressed="true"]');
  const name = selected.dataset.item;
  const menu = shell.querySelector('[data-section="' + name + '"]');
  const params = new URLSearchParams(location.search);
  const personal = shell.querySelector('[data-personal-orders]');
  const agent = shell.querySelector('[data-agent-profile]');
  const settings = shell.querySelector('[data-work-settings]');
  const index = settings
    ? settingsTab(settings.dataset.workSettings, role)
    : ['agen', 'mitra'].includes(role) && name === 'profile'
      ? Number(agent?.dataset.agentProfile ?? 3)
      : name === 'order'
        ? personal
          ? 1
          : 0
        : Number(params.get('view'));
  const choice = menu?.children[index] || menu?.firstElementChild;
  function navigate(item, index = '0') {
    if (['agen', 'mitra'].includes(role) && item.dataset.item === 'profile')
      return location.assign(agentRoute(index, role));
    if (item.dataset.item === 'order' && index === '1') return location.assign('./personal.html');
    const url = './' + item.dataset.item + '.html' + (index === '0' ? '' : '?view=' + index);
    location.assign(url);
  }
  const showShortcuts = bindAdminShortcuts(shell, signal, (item, shortcut) =>
    navigate(item, shortcut?.dataset.view),
  );
  function restore() {
    showShortcuts(selected, false);
    if (menu)
      for (const option of menu.children)
        option.setAttribute('aria-pressed', String(option === choice));
  }
  restore();
  shell.querySelector('#admin-shortcuts').addEventListener('close', restore, { signal });
  const roleText = shell.querySelector('[data-work-role]');
  if (roleText) roleText.textContent = label;
  if (personal || settings || agent)
    shell.ownerDocument.title =
      (personal || settings || agent).querySelector('h1').textContent +
      ' · ' +
      label +
      ' · Toko Cece';
  else updateTitle(selected, choice?.hasAttribute('data-overview') || orders ? null : choice);

  const ctx = { role, choice, signal };
  for (const [selector, mountView] of viewBinders) {
    const target = shell.querySelector(selector);
    if (target) mountView(target, ctx);
  }

  for (const item of items) {
    item.addEventListener(
      'click',
      () => {
        if (item.hasAttribute('aria-haspopup')) showShortcuts(item, true);
        else navigate(item);
      },
      { signal },
    );
  }
}

function bindSignOut(shell, signal) {
  for (const link of shell.querySelectorAll('[data-admin-signout]')) {
    link.addEventListener(
      'click',
      () => {
        activeRole.write('');
        pendingRole.write('');
        identity.write('');
        demoLogin.write('');
      },
      { signal },
    );
  }
}

export default function initAdministrator(root = document) {
  if(root.querySelector('[data-regional]'))return ()=>{};
  const shell = root.querySelector('.tc-admin');
  if (!shell || mounted.has(shell)) return () => {};
  const agentPage = shell.querySelector('[data-agent-profile]');
  if ((!currentRole() || currentRole() === 'user') && preferredWork())
    activeRole.write(preferredWork());
  const pageRole = agentPage?.dataset.workProfileRole;
  const role = currentRole() || (pageRole ?? 'administrator');
  if(role==='partner'){
   rememberWork(role);
   shell.querySelector('.tc-admin-main').replaceChildren();
   const key=shell.querySelector('.tc-admin-item[aria-pressed=true]')?.dataset.item;
   const dest={order:'orders',payments:'payments',profile:'profile',network:'team'}[key]||'index';
   location.replace('../partner/'+dest+'.html');
   return ()=>{};
  }
  const limited = role === 'agen' || role === 'mitra';
  if (agentPage && role !== pageRole) {
    const file = location.pathname
      .split('/')
      .pop()
      .replace(/^(agen|mitra)-/, role + '-');
    location.replace(
      limited
        ? file === 'agen-store.html'
          ? './agen-profile.html'
          : './' + file
        : role === 'user'
          ? '../accounts/user/profile-address.html'
          : './profile.html',
    );
    return () => {};
  }
  if (limited && shell.querySelector('[data-directory-admin=profile]')) {
    location.replace(location.search === '?view=1' ? agentRoute(4, role) : agentRoute(0, role));
    return () => {};
  }
  if (agentPage && !currentRole() && !permittedRoles()) activeRole.write(role);
  shell.dataset.inspectionRole = limited ? role : '';
  const label = workRoles[role];
  const detail = shell.querySelector('[data-order-detail]');
  const selected = shell.querySelector('.tc-admin-item[aria-pressed=true]').dataset.item;
  const allowed = ['index', 'order', 'payments', 'profile'];
  const sessionDetail = detail?.hasAttribute('data-session-order');
  if (
    !label ||
    (limited && !allowed.includes(selected)) ||
    (detail && !sessionDetail && !visibleOrder(role, JSON.parse(detail.dataset.record)))
  ) {
    shell.querySelector('.tc-admin-main').replaceChildren();
    location.replace(
      !label
        ? '../accounts/user/index.html'
        : selected === 'order'
          ? './order.html'
          : './index.html',
    );
    return () => {};
  }
  const switcher = shell.querySelector('.tc-role-switch');
  const allowedRoles = permittedRoles();
  const cycle = ['agen', 'mitra', 'partner', 'administrator'].filter(
    key => !allowedRoles || allowedRoles.has(key),
  );
  if (allowedRoles) {
    if (!allowedRoles.has(role)) {
      location.replace('../accounts/user/upgrade.html');
      return () => {};
    }
    rememberWork(role);
  }
  mounted.add(shell);
  const events = new AbortController();
  const next = cycle[(cycle.indexOf(role) + 1) % cycle.length];
  switcher.textContent = { agen: 'AG', mitra: 'MT', partner: 'PW', administrator: 'AD' }[role];
  switcher.title = label + ' · Ganti ke ' + (workRoles[next] || 'Pelanggan');
  switcher.setAttribute('aria-label', switcher.title);
  switcher.hidden = cycle.length < 2;
  switcher.addEventListener(
    'click',
    () => {
      if (!activeRole.write(next)) {
        switcher.title = 'Tidak dapat menyimpan peran di browser.';
        return;
      }
      rememberWork(next);
      if (agentPage) return location.assign('./profile.html');
      if (detail && !sessionDetail && !visibleOrder(next, JSON.parse(detail.dataset.record)))
        location.assign('./order.html');
      else if (['agen', 'mitra'].includes(next) && !allowed.includes(selected))
        location.assign('./index.html');
      else if (shell.querySelector('[data-order-list]')) location.assign('./order.html');
      else location.reload();
    },
    { signal: events.signal },
  );
  const removedNodes = [];
  const detachNode = node => {
    removedNodes.push([node, node.parentNode, node.nextSibling]);
    node.remove();
  };
  if (limited) {
    for (const item of shell.querySelectorAll('.tc-admin-item'))
      if (!allowed.includes(item.dataset.item)) detachNode(item);
    for (const menu of shell.querySelectorAll('[data-section]'))
      if (!allowed.includes(menu.dataset.section)) detachNode(menu);
  }
  if (role === 'administrator') {
    const verify = shell.querySelector('[data-scope="work"]');
    if (verify) {
      verify.dataset.scope = 'verify';
      verify.dataset.heading = 'Verifikasi pembayaran';
      verify.title = 'Verifikasi pembayaran';
      verify.setAttribute('aria-label', verify.title);
      verify.querySelector('span').textContent = 'Verifikasi';
    }
  }
  window.addEventListener(
    'pageshow',
    event => {
      if (
        event.persisted &&
        (agentPage ||
          selected === 'profile' ||
          selected === 'network' ||
          (currentRole() || 'administrator') !== role)
      )
        location.reload();
    },
    { signal: events.signal },
  );
  if (limited) {
    bindInspectionSwitch(shell, role, events.signal);
    agentMenu(shell, role, events.signal);
  }
  initWorkSettings(shell, role, events.signal);
  bindDashboardFocus(shell, events.signal);
  renderIdentity(shell, label);
  bindAdminSidebar(shell, events.signal);
  bindViews(shell, role, events.signal);
  // Bind after each view has restored its filter values or report draft.
  for (const select of shell.querySelectorAll('.tc-search-select > select')) {
    if (!select.closest('[data-account-form]')) bindSearchSelect(select, events.signal);
  }
  bindSignOut(shell, events.signal);
  return () => {
    events.abort();
    for (const [node, parent, nextSibling] of removedNodes.reverse()) {
      parent?.insertBefore(node, nextSibling);
    }
    mounted.delete(shell);
  };
}
