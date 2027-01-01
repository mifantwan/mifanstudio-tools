import { modules } from '../../regional/pages.mjs';
import { renderSidebarButton, renderShortcuts } from '../../administrator/shortcuts.mjs';
import { directPartner } from '../components/regional-directory.js';
import { bindAdminShortcuts } from './admin-shortcuts.js';
import { bindAdminSidebar } from './admin-sidebar.js';

const operations = [
  ['jobs', 'Pesanan kerja', 'clipboard', 'order.html', 'order', 'buyer.html'],
  ['income', 'Penghasilan saya', 'income', 'payments.html', 'payments', 'expenses.html'],
].map(([key, label, icon, file, shortcutKey, personalFile]) => ({
  key,
  label,
  title: label,
  icon,
  file,
  shortcutKey,
  personalFile,
  overview: false,
}));

// Keep shipping addresses exclusively under Belanja pribadi (partner/addresses.html)
// and preserve direct access to cluster Keamanan & 2FA (profile.html?view=3) in both modes.
const settings = [
  ['brand', 'Profil toko', 'storefront', 'mitra-store.html'],
  ['account', 'Profil pribadi', 'identity', 'mitra-profile.html'],
  ['security', 'Keamanan toko', 'shield', 'mitra-security.html'],
].map(([key, label, icon, file]) => ({ key, label, icon, file }));

export function bindPartnerMenu(shell, signal, key) {
  const direct = directPartner();
  const list = modules.slice(0, -1);
  if (direct) {
    const [jobs, income] = operations;
    list.splice(
      list.findIndex(item => item.key === 'payments'),
      0,
      jobs,
    );
    list.splice(
      list.findIndex(item => item.key === 'team'),
      0,
      income,
    );
  }
  const base = modules.at(-1);
  const [contact, partnerSecurity, close] = base.sections;
  const extras = direct ? settings : [];
  const connection = ['Server utama', 'desktop', 'Koneksi server utama'];
  const profile = {
    ...base,
    overview: false,
    sections: direct
      ? [
          contact,
          ...extras.map(({ label, icon }) => [label, icon, label]),
          partnerSecurity,
          connection,
          close,
        ]
      : [contact, partnerSecurity, connection, close],
  };
  const setting = extras.find(entry => entry.key === key);
  const selected = setting ? profile : [...list, profile].find(item => item.key === key);
  const menu = shell.querySelector('#admin-menu');
  menu.toggleAttribute('data-with-mitra', Boolean(direct));
  menu.innerHTML = list.map(item => renderSidebarButton(item, selected)).join('');
  for (const group of ['payments', 'buyer', 'team']) {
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
  // Preserve regional bookmarks: view=1 (Kontak & Mitra saya), view=3 (Keamanan & 2FA), view=2 (Penutupan akun).
  accountMenu.firstElementChild.dataset.view = '1';
  accountMenu.lastElementChild.previousElementSibling.dataset.view = 'connect';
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
    const clusterSecBtn = accountMenu.children[extras.length + 1];
    if (clusterSecBtn) clusterSecBtn.dataset.view = '3';
  } else if (accountMenu.children[1]) {
    accountMenu.children[1].dataset.view = '3';
  }
  for (const [name, view] of [
    ['notifications', 3],
    ['notifications', 5],
    ['payments', 3],
    ['team', 2],
    ['regions', 2],
    ['orders', 3],
  ]) {
    host
      .querySelector('[data-section="' + name + '"] [data-view="' + view + '"]')
      ?.setAttribute('data-group-start', '');
  }
  const section = host.querySelector('[data-section="' + selected.key + '"]');
  const requestedView =
    shell.querySelector('[data-buyer-view]')?.dataset.buyerView ||
    setting?.key ||
    new URLSearchParams(location.search).get('view');
  const choice =
    Array.from(section?.children || []).find(button => button.dataset.view === requestedView) ||
    section?.firstElementChild;
  const tab =
    key === 'index'
      ? ['1', '2'].includes(requestedView)
        ? Number(requestedView)
        : 0
      : setting
        ? 0
        : Number(choice?.dataset.view || 0);

  function navigate(item, option) {
    const view = option?.dataset.view || 0;
    if (item.dataset.item === 'profile' && view === 'connect')
      return location.assign('../accounts/client-connect.html');
    if (item.dataset.item === 'buyer') {
      const page =
        ['buyer', 'expenses', 'wishlist', 'compare', 'addresses'][Number(view)] || 'buyer';
      return location.assign('../partner/' + page + '.html');
    }
    const destination =
      item.dataset.item === 'profile'
        ? extras.find(entry => entry.key === view)
        : list.find(entry => entry.key === item.dataset.item);
    if (destination?.personalFile && view === '1')
      return location.assign('../partner/' + destination.personalFile);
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
  return { 0: 'account', 4: 'security', 6: 'brand' }[page.dataset.agentProfile] ?? 'account';
}
