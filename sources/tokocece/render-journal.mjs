import { readFileSync } from 'node:fs';
import { layouts, postFile } from './journal/layouts.mjs';
import { articles } from './journal/articles.mjs';

const assets = '../../assets/images/';
const escapeText = value => value.replaceAll('&', '&amp;');

const headlines = {
  laptop: 'Laptop kuliah Rp5 jutaan, pilih spek apa?',
  rakit: 'Rakit PC gaming Rp7 juta',
  inspeksi: '6 cek wajib saat COD laptop',
};

function story(item, featured = false) {
  const { id, title, category, minutes } = item;
  return `<article class="tc-story" data-story="${id}">
    <a class="tc-story-link" href="../pages/blogs/category/${postFile(item)}">
      <img class="tc-story-art" src="${assets}journal/${item.topic}.webp" width="762" height="506" alt="" ${featured ? '' : 'loading="lazy"'}>
      <div class="tc-story-copy">
      <span class="tc-story-category">${escapeText(category)}</span>
      <h3>${escapeText(featured ? headlines[id] || title : title)}</h3>
      <small><time datetime="${item.iso}">${item.date}</time> · ${minutes} menit baca</small>
    </div>
    </a>
  </article>`;
}

export function journalPage(support) {
  const picks = ['laptop', 'rakit', 'inspeksi'].map(id => articles.find(item => item.id === id));
  const categories = [...new Set(articles.map(item => item.category))].sort();
  return `<main class="tc-container tc-journal">
    <header class="tc-journal-title">
      <h1>Jurnal Toko Cece</h1>
      <div class="tc-journal-filters" role="search" aria-label="Pencarian artikel">
        <label class="tc-search-field"><img src="${assets}icons/search.svg" class="tc-icon" alt=""><input type="search" placeholder="Cari artikel…" aria-label="Cari artikel"></label>
        <select class="tc-select" aria-label="Kategori artikel">
          <option value="">Kategori</option>
          ${categories.map(name => `<option>${escapeText(name)}</option>`).join('')}
        </select>
      </div>
    </header>
    <section class="tc-journal-picks" aria-label="Pilihan redaksi">
      ${picks.map(item => story(item, true)).join('\n')}
    </section>
    <section aria-labelledby="journal-title" data-page-size="9">
      <div class="tc-journal-tools">
        <h2 id="journal-title">Semua artikel</h2>
        <output aria-live="polite">${articles.length} artikel</output>
        <button type="button" data-reset hidden>Hapus filter</button>
      </div>
      <div class="tc-journal-list">
        ${articles.map(item => story(item)).join('\n')}
      </div>
      <nav class="tc-pagination" aria-label="Halaman artikel" hidden></nav>
      <p data-empty hidden>Tidak ada artikel yang cocok. Coba kata kunci lain atau hapus filter.</p>
    </section>
    ${support()}
  </main>`;
}

export function* journalPosts(support) {
  for (const item of articles) {
    const { id, title, category, minutes, excerpt } = item;
    const [template, layout, related] = layouts[item.topic];
    const content =
      item.content ||
      readFileSync(new URL('./journal/templates/' + template + '.html', import.meta.url), 'utf8');
    const more = related.map(key => story(articles.find(entry => entry.id === key))).join('\n');
    const html = `<main class="tc-container tc-post">
      <nav class="tc-crumbs" aria-label="Lokasi">
        <a href="../pages/blogs/index.html">‹ Artikel</a>
        <span aria-hidden="true">/</span> <span aria-current="page">${escapeText(category)}</span>
      </nav>
      <article class="tc-post-layout tc-post--${layout}" data-template="${template}">
        <header class="tc-post-lead">
          <h1>${escapeText(title)}</h1>
          <small>Tim Toko Cece · <time datetime="${item.iso}">${item.date}</time> · ${minutes} menit baca</small>
          <div class="tc-post-summary">
            <img src="${assets}journal/${item.topic}.webp" width="762" height="506" alt="">
            <p>${escapeText(excerpt)}</p>
          </div>
        </header>
        <div class="tc-post-body">${content}</div>
      </article>
      ${support(item)}
      <section class="tc-post-more" aria-labelledby="related-articles">
        <header><h2 id="related-articles">Baca juga</h2><a href="../pages/blogs/index.html">Semua artikel →</a></header>
        <div class="tc-journal-list tc-support-track">${more}</div>
      </section>
    </main>`;
    yield {
      file: postFile(item),
      title: escapeText(title),
      description: escapeText(excerpt),
      html,
    };
  }
}
