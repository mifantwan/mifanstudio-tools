import { personalPages } from '../administrator/personal.mjs';
import { payments } from '../administrator/payments.mjs';
import { userPages } from '../accounts/members.mjs';
import { addressBook } from '../accounts/profile.mjs';
import { resolveRelativePaths, renderBreadcrumbs } from '../ssr/format.mjs';

function shoppingPage(title, content) {
  return `<section class="tc-member-overview tc-work-settings" data-work-scene="shopping">
 ${renderBreadcrumbs([['Partner Wilayah', 'index.html'], ['Belanja pribadi', 'buyer.html'], [title]])}
 <header class="tc-image-heading"><span class="tc-work-identity">Partner Wilayah / Belanja pribadi</span><h1>${title}</h1></header>
 ${content}</section>`;
}
export function buyerPages(lists) {
  const pages = personalPages.map(({ file, personal, title }) => ({
    file: file === 'personal.html' ? 'buyer.html' : file,
    title,
    tab: 0,
    content: personal
      .replaceAll('href="personal.html"', 'href="buyer.html"')
      .replace('<a href="order.html">Pesanan</a> <span aria-hidden="true">/</span> ', '')
      .replace('data-work-role></strong>', 'data-work-role>Partner Wilayah</strong>'),
  }));
  const shop = `<nav class="tc-regional-actions" aria-label="Mulai belanja"><a class="tc-button tc-button--primary" href="../collection/index.html">Belanja produk</a><a class="tc-button tc-button--outline" href="../services/index.html">Pesan layanan</a></nav>`;
  pages[0].content = pages[0].content.replace('</header>', '</header>' + shop);
  pages.push({
    file: 'expenses.html',
    title: 'Pembayaran pribadi',
    tab: 1,
    content: payments(true),
  });
  for (const [i, slug] of ['wishlist', 'compare'].entries()) {
    const entry = lists['user/' + slug];
    if (!entry) continue;
    const [title, , content] = entry;
    const body = resolveRelativePaths(content, 'partner/' + slug + '.html').replaceAll(
      'href="../wishlist.html"',
      'href="wishlist.html"',
    );
    pages.push({
      file: slug + '.html',
      title,
      tab: i + 2,
      content: shoppingPage(
        title,
        `<div class="tc-profile-card tc-store" data-product-route="../products/">${body}</div>`,
      ),
    });
  }
  const title = 'Alamat pengiriman';
  pages.push({
    file: 'addresses.html',
    title,
    tab: 4,
    content: shoppingPage(title, `<div class="tc-profile-card">${addressBook()}</div>`),
  });
  for (const slug of ['add-address', 'edit-address', 'remove-address']) {
    const [name, , content] = userPages['user/' + slug];
    const body = resolveRelativePaths(content, 'partner/' + slug + '.html')
      .replaceAll('../accounts/user/profile-address.html', 'addresses.html')
      .replace('data-account-form', `data-profile-form="${slug}" data-account-form`);
    pages.push({
      file: slug + '.html',
      title: name,
      tab: 4,
      content: shoppingPage(name, `<div class="tc-profile-card tc-account-panel">${body}</div>`),
    });
  }
  return pages;
}
