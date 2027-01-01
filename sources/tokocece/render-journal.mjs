import { searchField } from './ssr/search-field.mjs';
import { themePicture } from './theme-picture.mjs';
import { categories, tags, author } from './journal/publications.mjs';
import { readFileSync } from 'node:fs';
import { journalFile, postFile, route } from './journal/routes.mjs';
import { layouts } from './journal/layouts.mjs';
import { articles } from './journal/articles.mjs';
import { escapeHtml, renderBreadcrumbs } from './ssr/format.mjs';

import { story } from './journal/story.mjs';
import { editorialPicks, frontPage } from './journal/front-page.mjs';

const assets = '../../assets/images/';
const escapeText = escapeHtml;

function links(entries, current, label) {
  return `<nav class="tc-journal-links" aria-label="${label}">${entries
    .map(
      entry =>
        `<a href="${route(entry)}"${entry === current ? ' aria-current="page"' : ''}>${escapeText(entry.name)}</a>`,
    )
    .join('')}</nav>`;
}

function introduction(entry) {
  const kind = entry === author ? 'Penulis' : entry.topic ? 'Kategori' : 'Topik';
  const scene = entry !== author && entry.image;

  return `<section class="tc-journal-intro${scene ? ' tc-image-heading' : ''}" aria-labelledby="archive-title">
    ${entry.image ? themePicture(assets + entry.image, entry === author ? 'class="tc-author-image"' : 'class="tc-heading-art"') : ''}
    <div><small>${kind}</small><h1 id="archive-title">${escapeText(entry.name)}</h1>
    ${entry.image ? `<p>${escapeText(entry.description)}</p>` : ''}</div>
  </section>`;
}

export function journalPage(support, entry) {
  const items = entry?.items ?? articles;
  const picks = entry ? [] : editorialPicks(items);
  const choices = [...new Set(items.map(item => item.category))].sort();
  const showCategories = entry?.topic;
  const heading =
    entry === author ? 'Artikel penulis' : entry ? 'Artikel terbaru' : 'Artikel lainnya';
  const filters = `<div class="tc-journal-filters" role="search" aria-label="Pencarian artikel">
        ${searchField('Cari artikel')}
        ${
          choices.length > 1
            ? `<select class="tc-select" aria-label="Kategori artikel">
          <option value="">Kategori</option>
          ${choices.map(name => `<option data-route="${route(categories.find(group => group.name === name))}">${escapeText(name)}</option>`).join('')}
        </select>`
            : ''
        }
      </div>`;
  const crumbs = entry
    ? renderBreadcrumbs([
        ['Beranda', '../pages/index.html'],
        ['Jurnal', '../pages/' + journalFile],
        [entry.name],
      ])
    : renderBreadcrumbs([['Beranda', '../pages/index.html'], ['Jurnal']]);
  return `<main id="main-content" class="tc-container tc-journal${entry ? '' : ' tc-edition'}">
    ${crumbs}
    ${entry ? '' : '<h1 class="tc-sr-only">Artikel</h1>' + frontPage(picks)}
    ${
      entry
        ? `<header class="tc-journal-title">
      <a class="tc-journal-back" href="../pages/${journalFile}">‹ Artikel</a>
      ${filters}
    </header>`
        : ''
    }
    ${entry ? introduction(entry) + links(showCategories ? categories : tags, entry, showCategories ? 'Kategori jurnal' : 'Jelajahi jurnal') : ''}
    <section aria-labelledby="journal-title" data-page-size="9">
      <div class="tc-journal-bar">
      <div class="tc-journal-tools">
        <h2 id="journal-title">${heading}</h2>
        <output aria-live="polite">${items.length - picks.length} artikel</output>
        ${choices.length > 1 ? '<a data-category-link hidden>Buka kategori →</a>' : ''}
        <button type="button" data-reset hidden>Hapus filter</button>
      </div>
        ${entry ? '' : filters}
      </div>
      <div class="tc-journal-list">
        ${items.map(item => story(item, { hidden: picks.includes(item) })).join('\n')}
      </div>
      <nav class="tc-pagination" aria-label="Halaman artikel" hidden></nav>
      <p data-empty hidden>Tidak ada artikel yang cocok. Coba kata kunci lain atau hapus filter.</p>
    </section>
    ${entry ? '' : links([...tags, author], entry, 'Jelajahi jurnal')}
    ${support(showCategories ? items[0] : undefined)}
  </main>`;
}

export function* journalArchives(support) {
  for (const entry of [...categories, ...tags, author]) {
    yield {
      file: entry.file,
      legacy: entry.legacy,
      image: entry.image || 'journal/' + entry.items[0].topic + '.webp',
      title: entry.name,
      description: entry.description,
      html: journalPage(support, entry),
    };
  }
}

export function* journalPosts(support) {
  for (const item of articles) {
    const { id, title, category, minutes, excerpt } = item;
    const [template, layout, related] = layouts[item.topic];
    const content =
      item.content ||
      readFileSync(new URL('./journal/templates/' + template + '.html', import.meta.url), 'utf8');
    const more = related.map(key => story(articles.find(entry => entry.id === key))).join('\n');
    const html = `<main id="main-content" class="tc-container tc-post">
      ${renderBreadcrumbs([
        ['Beranda', '../pages/index.html'],
        ['Jurnal', '../pages/' + journalFile],
        [category, route(categories.find(entry => entry.topic === item.topic))],
        [title],
      ])}
      <article class="tc-post-layout tc-post--${layout}" data-template="${template}">
        <header class="tc-post-lead tc-image-heading">
          ${themePicture(assets + 'journal/' + item.topic + '.webp', 'class="tc-heading-art"')}
          <h1>${escapeText(title)}</h1>
          <small><a class="tc-byline" href="${route(author)}">${author.name}</a> · <time datetime="${item.iso}">${item.date}</time> · ${minutes} menit baca</small>
          <div class="tc-post-summary">

            <p>${escapeText(excerpt)}</p>
          </div>
        </header>
        <div class="tc-post-body">${content}
${links(
  tags.filter(tag => tag.items.includes(item)),
  null,
  'Topik artikel',
)}</div>
      </article>
      <details class="tc-comments">
        <summary>Komentar pembaca</summary>
        <form data-comment-preview>
          <label for="comment-text">Tulis komentar</label>
          <textarea rows="3" id="comment-text" required maxlength="600"></textarea>
          <button type="submit" class="tc-button tc-button--primary">Tinjau komentar</button>
          <output aria-live="polite" hidden></output>
        </form>
      </details>
      ${support(item)}
      <section class="tc-post-more" aria-labelledby="related-articles">
        <header><h2 id="related-articles">Baca juga</h2><a href="../pages/${journalFile}">Semua artikel →</a></header>
        <div class="tc-journal-list tc-support-track">${more}</div>
      </section>
    </main>`;
    yield {
      file: postFile(item),
      item,
      image: 'journal/' + item.topic + '.webp',
      legacy:
        'blogs/category/' +
        (item.topic !== item.id ? item.id : item.id === 'laptop' ? 'post' : template) +
        '.html',
      title,
      description: excerpt,
      html,
    };
  }
}
