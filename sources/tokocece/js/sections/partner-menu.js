import { modules } from '../../regional/pages.mjs';
import { renderSidebarButton, renderShortcuts } from '../../administrator/shortcuts.mjs';
import { directPartner } from '../components/regional-directory.js';
import { bindAdminShortcuts } from './admin-shortcuts.js';
import { bindAdminSidebar } from './admin-sidebar.js';

const operations = [
  ['jobs', 'Pesanan kerja', 'clipboard', 'order.html'],
  ['income', 'Penghasilan saya', 'income', 'payments.html'],
  ['personal', 'Belanja pribadi', 'cart', 'personal.html'],
  ['expenses', 'Pembayaran pribadi', 'wallet', 'payments.html?view=1'],
].map(([key, label, icon, file]) => ({ key, label, title: label, icon, file }));

const settings = [
  ['brand', 'Profil toko', 'storefront', 'mitra-store.html'],
  ['account', 'Profil pribadi', 'identity', 'mitra-profile.html'],
  ['addresses', 'Alamat pengiriman', 'truck', 'mitra-addresses.html'],
  ['security', 'Keamanan', 'shield', 'mitra-security.html'],
].map(([key, label, icon, file]) => ({ key, label, icon, file }));

export function bindPartnerMenu(shell, signal, key) {
  const direct = directPartner();
  const list = modules.slice(0, -1);
  if (direct) {
    const [jobs, ...financesAndShopping] = operations;
    list.splice(
      list.findIndex(item => item.key === 'payments'),
      0,
      jobs,
    );
    list.splice(
      list.findIndex(item => item.key === 'team'),
      0,
      ...financesAndShopping,
    );
  }
  const base = modules.at(-1);
  const [contact, partnerSecurity, close] = base.sections;
  const extras = direct ? settings : [];
  const profile = {
    ...base,
    overview: false,
    sections: direct
      ? [contact, ...extras.map(({ label, icon }) => [label, icon, label]), close]
      : [contact, partnerSecurity, close],
  };
  const setting = extras.find(entry => entry.key === key);
  const selected = setting ? profile : [...list, profile].find(item => item.key === key);
  const menu = shell.querySelector('#admin-menu');
  menu.toggleAttribute('data-with-mitra', Boolean(direct));
  menu.innerHTML = list.map(item => renderSidebarButton(item, selected)).join('');
  for (const group of ['payments', 'personal', 'team']) {
    menu
      .querySelector('[data-item="' + group + '"]')
      ?.insertAdjacentHTML(
        'beforebegin',
        '<span class="tc-partner-divider" role="separator"></span>',
      );
  }
  shell.querySelector('.tc-admin-sidebar footer').innerHTML = renderSidebarButton(
    profile,
    selected,
    'Partner Wilayah',
  );
  const host = shell.querySelector('.tc-admin-shortcuts');
  host.querySelectorAll('[data-section]').forEach(el => el.remove());
  host
    .querySelector('.tc-admin-signout')
    .insertAdjacentHTML(
      'beforebegin',
      [...list, profile].map(item => renderShortcuts(item, selected)).join(''),
    );
  bindAdminSidebar(shell, signal);
  const current = shell.querySelector('.tc-admin-item[aria-pressed="true"]');
  const accountMenu = host.querySelector('[data-section="profile"]');
  // Preserve regional bookmarks: view=1 (Kontak kerja), view=3 (Keamanan & 2FA), view=2 (Penutupan akun).
  accountMenu.firstElementChild.dataset.view = '1';
  accountMenu.lastElementChild.dataset.view = '2';
  accountMenu.lastElementChild.setAttribute('data-group-start', '');
  if (direct) {
    extras.forEach(({ key: extraKey }, index) => {
      const button = accountMenu.children[index + 1];
      button.dataset.view = extraKey;
      if (extraKey === 'account' || extraKey === 'security') {
        button.setAttribute('data-group-start', '');
      }
    });
  } else if (accountMenu.children[1]) {
    accountMenu.children[1].dataset.view = '3';
  }
  for (const [name, view] of [
    ['notifications', 3],
    ['notifications', 5],
    ['payments', 3],
    ['team', 3],
    ['regions', 2],
    ['orders', 3],
  ]) {
    host
      .querySelector('[data-section="' + name + '"] [data-view="' + view + '"]')
      ?.setAttribute('data-group-start', '');
  }
  const section = host.querySelector('[data-section="' + selected.key + '"]');
  const requestedView = setting?.key || new URLSearchParams(location.search).get('view');
  const choice =
    Array.from(section?.children || []).find(button => button.dataset.view === requestedView) ||
    section?.firstElementChild;
  const tab = setting ? 0 : Number(requestedView || choice?.dataset.view || 0);

  function navigate(item, option) {
    const view = option?.dataset.view || 0;
    const destination =
      item.dataset.item === 'profile'
        ? extras.find(entry => entry.key === view)
        : list.find(entry => entry.key === item.dataset.item);
    if (destination?.file) return location.assign('../administrator/' + destination.file);
    location.assign('../partner/' + item.dataset.item + '.html' + (option ? '?view=' + view : ''));
  }

  const show = bindAdminShortcuts(shell, signal, navigate);
  function restore() {
    show(current, false);
    if (section) {
      for (const option of section.children) {
        option.setAttribute('aria-pressed', String(option === choice));
      }
    }
  }
  restore();
  shell.querySelector('#admin-shortcuts').addEventListener('close', restore, { signal });
  for (const item of shell.querySelectorAll('.tc-admin-item')) {
    item.addEventListener(
      'click',
      () => {
        if (item.hasAttribute('aria-haspopup')) show(item, true);
        else navigate(item);
      },
      { signal },
    );
  }
  const label =
    requestedView === '3' && selected.key === 'profile'
      ? 'Keamanan & 2FA'
      : tab && choice
        ? choice.dataset.heading
        : selected.label;
  return { tab, label };
}

export function mitraPage(shell) {
  if (shell.querySelector('[data-personal-orders]')) return 'personal';
  if (shell.querySelector('[data-orders]')) return 'jobs';
  if (shell.querySelector('[data-payments]'))
    return new URLSearchParams(location.search).get('view') === '1' ? 'expenses' : 'income';
  if (shell.querySelector('[data-work-settings]')) return 'security';
  const page = shell.querySelector('[data-agent-profile]');
  if (!page) return 'index';
  return (
    { 0: 'account', 2: 'addresses', 4: 'security', 6: 'brand' }[page.dataset.agentProfile] ??
    'account'
  );
}
