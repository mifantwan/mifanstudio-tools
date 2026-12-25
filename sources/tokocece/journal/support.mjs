import { services, recommendations } from './recommendations.mjs';
import { articles } from './articles.mjs';
import { postFile } from './layouts.mjs';

const images = '../../assets/images/';

export function journalSupport(products, categories) {
  const catalog = new Map(
    products.map(({ html, category, price }) => {
      const [, href, key] = html.match(/class="tc-product-link" href="([^"]+\?produk=([^"]+))"/);
      const name = html.match(/<h3>(.*?)<\/h3>/)[1];
      const spec = html.match(/<small>(.*?)<\/small>/)[1];
      const icon = categories.find(([slug]) => slug === category)[2];
      return [
        key,
        {
          href,
          name,
          info: spec,
          tag: 'Produk',
          image: 'icons/' + icon + '.svg',
          price: 'Rp ' + Number(price).toLocaleString('id-ID'),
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
        href: '../pages/blogs/category/' + postFile(guide),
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
        <img class="tc-support-art${price ? ' tc-support-icon' : ''}" loading="lazy" src="${images}${image}" alt="">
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
