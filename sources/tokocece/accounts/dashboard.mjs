import { photoField, photoEditor } from './photo.mjs';
import { menu, listName, count, counter } from './menu.mjs';
import { renderBreadcrumbs, escapeHtml } from '../ssr/format.mjs';
import { account, page } from './components.mjs';

const icon = name => `<img class="tc-icon" src="../../assets/images/icons/${name}.svg" alt="">`;
function shortcuts() {
  return `<nav class="tc-member-shortcuts" aria-label="Akses cepat akun">
    ${[
      ['user/wishlist', 'Favorit', 'favorite'],
      ['user/compare', 'Bandingkan', 'compare'],
      ['user/profile-address', 'Profil & alamat', 'user'],
      ['user/security', 'Keamanan', 'shield'],
    ]
      .map(
        ([key, label, image]) =>
          `<a href="${account(key)}"${counter(key, label)}>${icon(image)}<span>${label}</span>${count(key)}</a>`,
      )
      .join('')}
  </nav>`;
}
function shopping(products) {
  const services = [
    ['search', 'Titip Cari', 'titip-cari'],
    ['shield', 'Inspeksi', 'inspeksi'],
    ['desktop', 'Rakit PC', 'rakit-pc'],
  ];
  return `<section>
    <div class="tc-member-heading"><h2>Pilihan untukmu</h2><a href="${page('collection/index.html')}">Lihat semua →</a></div>
    <div class="tc-product-grid" role="region" aria-label="Rekomendasi produk" tabindex="0">${products
      .slice(0, 6)
      .map(item => item.html)
      .join('')}</div>
  </section>
  <section><div class="tc-member-heading"><h2>Layanan Toko Cece</h2><a href="${page('services/index.html')}">Semua layanan →</a></div>
    <nav class="tc-member-services" aria-label="Pesan layanan">${services.map(([image, label, slug]) => `<a href="${page('services/' + slug + '.html')}">${icon(image)}${label} →</a>`).join('')}</nav>
  </section>`;
}

export function dashboardRole(key) {
  if (key === 'user/index') return 'user';
  return /^(mitra|partner)\/(index|profile-address)$/.test(key) ? key.split('/')[0] : '';
}

export function dashboard(key, [title, description, content], products) {
  const profile = key.endsWith('/profile-address');
  const selected = dashboardRole(key);
  const role = selected || 'user';
  const overview = key === role + '/index';
  const trail = [['Beranda', page('index.html')]];
  if (!overview) trail.push(['Akun saya', account(role + '/index')]);
  if (key.startsWith('user/orders/')) trail.push(['Pesanan dan layanan', account('user/orders')]);
  trail.push([title]);
  const main = overview
    ? `<section class="tc-member-overview">
    <div class="tc-image-heading">
      <h1>${role === 'user' ? 'Halo, Ayu!' : escapeHtml(title)}</h1>
      <p>${escapeHtml(description)}</p>
      <a class="tc-button tc-button--primary" href="${role === 'user' ? page('collection/index.html') : account(role + '/profile-address')}">${role === 'user' ? 'Lanjut belanja' : 'Kelola profil kerja'} ${icon('arrow')}</a>
    </div>
    ${content}
    ${role === 'user' ? `<a class="tc-account-row tc-enroll-link" href="${account('user/upgrade')}">${icon('star')}<span><strong>Tingkatkan peran</strong><small>Daftar sebagai Agen, Mitra atau Partner Wilayah</small></span><span aria-hidden="true">›</span></a>` : ''}
    ${shortcuts()}
    ${shopping(products)}
  </section>`
    : listName[key]
      ? `<section class="tc-store" data-product-route="../pages/products/"><h1>${escapeHtml(title)}</h1>${content}</section>`
      : `<section class="tc-account-panel${key.startsWith('user/orders') ? ' tc-order-panel' : ''}" aria-labelledby="account-title">
    <div class="tc-account-intro"><h1 id="account-title">${escapeHtml(title)}</h1>${description ? `<p>${escapeHtml(description)}</p>` : ''}</div>
    ${profile ? photoField : ''}${content}
  </section>`;
  return `<main class="tc-member tc-container" id="main-content" data-member="${selected}" data-role-preview>
    ${renderBreadcrumbs(trail)}
    <div class="tc-member-layout">${menu(key, role)}${main}</div>
  </main>
  ${profile ? photoEditor : ''}
  <button type="button" class="tc-member-menu-button tc-floating-action" aria-label="Menu akun" title="Menu akun" aria-haspopup="dialog" aria-controls="account-menu" aria-expanded="false">${icon('user')}</button>`;
}
