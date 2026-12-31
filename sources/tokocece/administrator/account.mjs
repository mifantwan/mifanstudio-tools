import { rolePages } from '../accounts/roles.mjs';
import { userPages } from '../accounts/members.mjs';
import { photoField, photoEditor } from '../accounts/photo.mjs';
import { workFile, workLink } from '../accounts/work-path.mjs';
import { resolveRelativePaths, escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';

export function workAccounts(lists) {
  const pages = [];
  for (const [key, [title, description, content]] of Object.entries({
    ...userPages,
    ...rolePages,
    ...lists,
  })) {
    const file = workFile(key);
    if (!file.startsWith('account-')) continue;
    const list = Object.hasOwn(lists, key);
    const photo = key.endsWith('/profile-address');
    const body = content
      .replace('data-prefix=""', 'data-prefix="account-user-"')
      .replace('href="add-address.html"', 'href="account-user-add-address.html"')
      .replace('href="../pages/wishlist.html"', 'href="account-user-wishlist.html"');
    const crumbs = renderBreadcrumbs([
      ['Ringkasan', 'index.html'],
      ['Profil', 'profile.html', 'data-settings-parent-crumb'],
      [title],
    ]);
    const scene =
      key.startsWith('partner/') || key === 'user/upgrade'
        ? 'network'
        : key.startsWith('agen/')
          ? 'inspection'
          : key.startsWith('mitra/')
            ? 'workshop'
            : /address|wishlist|compare/.test(key)
              ? 'shopping'
              : 'work';
    const html = `<section class="tc-member-overview tc-work-settings" data-work-settings="${key}" data-work-scene="${scene}">
 ${crumbs}
 <header class="tc-image-heading"><span class="tc-work-identity">Profil / <strong data-work-role></strong></span>
 <h1>${escapeHtml(title)}</h1><p data-settings-description>${escapeHtml(description)}</p></header>
 <div class="tc-profile-card ${list ? 'tc-store' : 'tc-account-panel'}" data-product-route="../pages/products/">
 ${photo ? photoField : ''}${body}
 ${key === 'user/profile-address' ? '<a href="account-roles.html">Kelola peran →</a>' : ''}
 </div>${photo ? photoEditor : ''}</section>`;
    pages.push({
      title,
      file,
      profile: workLink(resolveRelativePaths(html, 'administrator/' + file)),
    });
  }
  return pages;
}
