import { customerOverview, orderPages } from '../accounts/orders.mjs';
import { personalFile } from '../accounts/order-path.mjs';
import { resolveRelativePaths } from '../ssr/format.mjs';

function personalPage(file, title, content) {
  const body = resolveRelativePaths(content, 'administrator/' + file).replace(
    /href="\.\.\/accounts\/user\/orders(?:\/([\w-]+)\/(details|payment|tracking))?\.html"/g,
    (_, key, tab) => 'href="' + personalFile(key, tab) + '"',
  );
  return {
    file,
    title,
    personal: `<section class="tc-member tc-member-overview" data-personal-orders>
  <header class="tc-image-heading">
  <span class="tc-work-identity">Pesanan / <strong data-work-role></strong></span>
  <h1>${title}</h1>${file === personalFile() ? '<p>Lacak pengiriman produk, pembayaran, dan progres layanan pribadi.</p>' : ''}
  </header>${body}</section>`,
  };
}

export const personalPages = [
  personalPage(personalFile(), 'Belanja pribadi', customerOverview(true)),
  ...Object.entries(orderPages).map(([path, [title, , content]]) => {
    const [key, tab] = path.split('/').slice(-2);
    return personalPage(personalFile(key, tab), title, content);
  }),
];
