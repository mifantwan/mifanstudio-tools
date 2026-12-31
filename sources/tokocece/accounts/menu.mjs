import { avatar } from './photo.mjs';
import { account, page } from './components.mjs';
const icon = name => `<img class="tc-icon" src="../../assets/images/icons/${name}.svg" alt="">`;
const labels = { user: 'Pelanggan', mitra: 'Mitra', partner: 'Partner Wilayah' };

export const listName = { 'user/wishlist': 'favorite', 'user/compare': 'compare' };
export function count(key) {
  return listName[key] ? '<span data-list-count>0</span>' : '';
}
export function counter(key, label) {
  return listName[key] ? ` data-list-link="${listName[key]}" title="${label}"` : '';
}
export function menu(key, role) {
  const work = (role === 'user' ? 'mitra' : role) + '/profile-address';
  const home = role + '/index';
  const access = to => {
    if (to === home) return ' data-account-home data-login-next="index"';
    if (['user/orders', 'user/profile-address', 'user/security', 'user/upgrade'].includes(to))
      return ' data-login-next="' + to.slice(5) + '"';
    return '';
  };
  const groups = [
    [
      ['grid', 'Ringkasan', home],
      ['pin', 'Profil kerja', work],
      ['box', 'Pesanan dan layanan', 'user/orders'],
      ['favorite', 'Favorit', 'user/wishlist'],
      ['compare', 'Bandingkan', 'user/compare'],
    ],
    [
      ['user', 'Profil dan alamat', 'user/profile-address'],
      ['shield', 'Keamanan dan privasi', 'user/security'],
      ['star', 'Tingkatkan peran', 'user/upgrade'],

      ['chat', 'Pusat bantuan', page('support/index.html')],
    ],
  ];
  const current = key.startsWith('user/orders/')
    ? 'user/orders'
    : {
        'user/add-address': 'user/profile-address',
        'user/edit-address': 'user/profile-address',
        'user/remove-address': 'user/profile-address',
        'user/delete-account': 'user/security',
        'user/confirm-delete': 'user/security',
        'user/change-password': 'user/security',
        'agen/apply': 'user/upgrade',
        'agen/review': 'user/upgrade',
        'partner/apply': 'user/upgrade',
        'partner/review': 'user/upgrade',
        'mitra/apply': 'user/upgrade',
        'mitra/review': 'user/upgrade',
        'partner/invitation': 'user/upgrade',
      }[key] || key;
  return `<aside class="tc-member-sidebar" data-account-menu>
      <div class="tc-member-identity" data-signed-in>
        ${avatar}<div><strong>Ayu Pratiwi</strong><small>${labels[role]}</small></div>
        <a href="${account('roles')}"${key === 'roles' ? ' aria-current="page"' : ''}>Ganti peran</a>
      </div>
      <nav aria-label="Menu akun">${groups
        .map(
          group =>
            `<div>${group
              .map(
                ([image, label, to]) =>
                  `<a${access(to)}${counter(to, label)}${to === work ? ' data-work-profile' + (role === 'user' ? ' hidden' : '') : ''} href="${to.startsWith('../') ? to : account(to)}"${to === current ? ` aria-current="${to === key ? 'page' : 'true'}"` : ''}>${icon(image)}${label}${count(to)}</a>`,
              )
              .join('')}</div>`,
        )
        .join('')}
        <a class="tc-account-logout" data-signed-in href="${account('user/logout')}"${key === 'user/logout' ? ' aria-current="page"' : ''}>${icon('logout')}<span>Keluar dari akun</span></a>
      </nav>
  </aside>`;
}

// Dashboard pages move their existing sidebar here at the mobile breakpoint.
export function accountDrawer(currentKey = '') {
  const onDashboard = Boolean(currentKey);
  return `<dialog id="account-menu" class="tc-mobile-drawer tc-account-drawer" aria-labelledby="account-menu-title" lang="id">
   <div class="tc-mobile-top">
    <h2 class="tc-account-drawer-title" id="account-menu-title">${icon('user')}Menu akun</h2>
    <button type="button" class="tc-close" data-dialog-close aria-label="Tutup menu akun">×</button>
   </div>
   <div class="tc-mobile-body">${onDashboard ? '' : menu('', 'user')}</div>
   <div class="tc-mobile-foot tc-account-drawer-foot" data-signed-in>
    <a class="tc-account-logout" href="${account('user/logout')}"${currentKey === 'user/logout' ? ' aria-current="page"' : ''}>${icon('logout')}<span>Keluar dari akun</span></a>
   </div>
 </dialog>`;
}
