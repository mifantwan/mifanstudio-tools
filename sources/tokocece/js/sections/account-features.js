import { currentRole, lastOrder, personalPath, workRoles } from '../components/account-view.js';

const destinations = new Map([
  ['index', 'Buka ringkasan akunmu.'],
  ['profile-address', 'Kelola profil dan alamat pengirimanmu.'],
  ['security', 'Kelola keamanan dan privasi akunmu.'],
  ['upgrade', 'Lihat pilihan peran untuk akunmu.'],
  ['wishlist', 'Temukan kembali produk yang kamu simpan di Favorit.'],
  ['compare', 'Lanjutkan membandingkan harga dan spesifikasi pilihanmu.'],
  ['orders', 'Pantau pesanan dan layananmu dari satu tempat.'],
]);

function resumeAccess(root) {
  const next = new URLSearchParams(location.search).get('next');
  if (!destinations.has(next)) return;
  const intro = root.querySelector('.tc-account-intro p');
  if (intro && /\/(signup|login)\.html$/.test(location.pathname)) {
    intro.textContent = destinations.get(next) + ' Gunakan kode dari emailmu.';
  }
  for (const item of root.querySelectorAll('main a[href], main form[action]')) {
    const attr = item.tagName === 'FORM' ? 'action' : 'href';
    const url = new URL(item[attr]);
    if (!url.pathname.includes('/accounts/')) continue;
    if (
      /\/accounts\/user\/index\.html$/.test(url.pathname) ||
      (item.tagName === 'FORM' && url.pathname.endsWith('/complete-profile.html'))
    ) {
      item[attr] = new URL('user/' + next + '.html', location.href).href;
    } else {
      url.searchParams.set('next', next);
      item[attr] = url.href;
    }
  }
}

export default function initAccountFeatures(root = document) {
  if (root.querySelector('.tc-page-account')) {
    if (new URLSearchParams(location.search).get('next') !== 'orders') lastOrder.write('');
    resumeAccess(root);
    return;
  }
  const account = root.querySelector('.tc-header a.account');
  if (!account) return;
  const controller = new AbortController();
  const { signal } = controller;

  const prompts = root.querySelectorAll('[data-join="orders"]');
  const links = root.querySelectorAll('a[href$="/wishlist.html"], a[href$="/compare.html"]');
  const tracking = root.querySelectorAll('footer a[href$="/tracking.html"]');
  function refresh() {
    const signedIn = !!currentRole() || !!root.querySelector('[data-member]');
    for (const link of tracking) {
      link.href = account.href.replace(
        /(?:accounts|administrator|partner)\/.+$/,
        signedIn ? personalPath(currentRole()) : 'tracking.html',
      );
      link.textContent = signedIn ? 'Pesanan dan layanan' : 'Lacak pesanan';
    }
    root.body?.toggleAttribute('data-member-active', signedIn);
    for (const link of links) {
      const file = link.href
        .split('/')
        .pop()
        .replace(/^account-user-/, '');
      link.href = account.href.replace(
        /(?:accounts|administrator|partner)\/.+$/,
        (currentRole() === 'partner'
          ? 'partner/'
          : Object.hasOwn(workRoles, currentRole())
            ? 'administrator/account-user-'
            : signedIn
              ? 'accounts/user/'
              : '') + file,
      );
    }
    for (const prompt of prompts) prompt.hidden = signedIn;
  }
  for (const prompt of prompts) {
    prompt.addEventListener(
      'click',
      e => {
        if (e.target.closest('a')) lastOrder.write(prompt.dataset.orderId || '');
      },
      { signal },
    );
  }

  refresh();

  window.addEventListener('pageshow', refresh, { signal });
  return () => controller.abort();
}
