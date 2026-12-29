import { themePicture } from '../theme-picture.mjs';
import { formatRupiah } from '../ssr/format.mjs';
import { services, recommendations } from './recommendations.mjs';
import { articles } from './articles.mjs';
import { postFile } from './routes.mjs';

const images = '../../assets/images/';

export function journalSupport(products, categories) {
  const catalog = new Map(
    products.map(item => {
      const icon = categories.find(([slug]) => slug === item.category)[2];
      return [
        item.slug,
        {
          href: '../pages/products/' + item.slug + '.html',
          name: item.title,
          info: item.spec,
          tag: 'Produk',
          image: 'icons/' + icon + '.svg',
          price: formatRupiah(item.price),
        },
      ];
    }),
  );

  function destination(key) {
    if (services[key]) {
      const [slug, name, info] = services[key];
      return {
        name,
        info,
        tag: 'Layanan',
        href: '../pages/services/' + slug + '.html',
        image: 'brand/service-' + slug + '.webp',
      };
    }
    if (key.startsWith('guide:')) {
      const guide = articles.find(item => item.id === key.slice(6));
      return {
        name: guide.title,
        info: guide.minutes + ' menit baca',
        tag: 'Panduan',
        href: '../pages/' + postFile(guide),
        image: 'journal/' + guide.topic + '.webp',
      };
    }
    if (!catalog.has(key)) throw new Error('Missing journal product ' + key);
    return catalog.get(key);
  }

  function suggestion(key) {
    const { name, tag, info, image, href, price } = destination(key);
    return `<li>
      <a href="${href}">
        ${price ? `<img class="tc-support-art tc-support-icon" loading="lazy" src="${images}${image}" alt="">` : themePicture(images + image, 'class="tc-support-art" loading="lazy"')}
        <div><small>${tag}</small><h3>${name}</h3><p>${info}</p>${price ? `<strong>${price}</strong>` : ''}</div>
        <img class="tc-icon" src="${images}icons/right.svg" alt="">
      </a>
    </li>`;
  }

  return (item = { id: 'index' }) => {
    const [reason, ...keys] = recommendations[item.id] || recommendations[item.topic];
    return `<aside class="tc-journal-support" aria-labelledby="support-title">
      <header>
        <div><h2 id="support-title">Pilihan Toko Cece</h2><p>${reason}</p></div>
        <a href="../pages/collection/index.html">Lihat katalog →</a>
      </header>
      <ul class="tc-support-track">${keys.map(suggestion).join('\n')}</ul>
    </aside>`;
  };
}
