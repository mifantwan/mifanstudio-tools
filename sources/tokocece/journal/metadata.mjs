import { feeds, journalFile, postFile, publicUrl, origin, authorFile } from './routes.mjs';
import { articles } from './articles.mjs';
import { author } from './publications.mjs';
import { escapeHtml as escape } from '../ssr/format.mjs';

const name = 'Jurnal Toko Cece';
const published = item => item.iso + 'T00:00:00Z';

export function metadata({ file, title, description, image, item }) {
  const url = publicUrl(file);
  const type = item ? 'article' : file === authorFile ? 'profile' : 'website';
  const properties = {
    'og:type': type,
    'og:locale': 'id_ID',
    'og:site_name': 'Toko Cece',
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:image': origin + '/assets/images/' + image,
  };
  if (item)
    Object.assign(properties, {
      'article:published_time': published(item),
      'article:author': publicUrl(authorFile),
      'article:section': item.category,
    });
  return [
    '<title>' + escape(title) + (file === journalFile ? '' : ' · Toko Cece') + '</title>',
    '<meta name="description" content="' + escape(description) + '">',
    '<link rel="canonical" href="' + url + '">',
    ...Object.entries(properties).map(
      ([key, value]) => '<meta property="' + key + '" content="' + escape(value) + '">',
    ),
    ...feeds.map(
      feed =>
        '<link rel="alternate" type="' +
        feed.type +
        '" title="' +
        name +
        ' · ' +
        feed.label +
        '" href="../pages/' +
        feed.file +
        '">',
    ),
  ].join('\n  ');
}

export function feedXml(feed) {
  const atom = feed.type === 'application/atom+xml';
  const self = publicUrl(feed.file);
  const home = publicUrl(journalFile);
  const entries = articles
    .map(item => {
      const href = publicUrl(postFile(item));
      const title = escape(item.title);
      const summary = escape(item.excerpt);
      const category = escape(item.category);
      return atom
        ? `<entry><title>${title}</title><id>${href}</id><link href="${href}"/><updated>${published(item)}</updated><category term="${category}"/><summary>${summary}</summary></entry>`
        : `<item><title>${title}</title><link>${href}</link><guid>${href}</guid><pubDate>${new Date(published(item)).toUTCString()}</pubDate><category>${category}</category><description>${summary}</description></item>`;
    })
    .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    (atom
      ? `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="id"><title>${name}</title><id>${home}</id><link href="${home}"/><link rel="self" href="${self}"/><updated>${published(articles[0])}</updated><author><name>${escape(author.name)}</name></author>
${entries}
</feed>`
      : `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${name}</title><link>${home}</link><description>Panduan perangkat dan belanja dari Toko Cece</description><language>id</language><atom:link href="${self}" rel="self" type="${feed.type}"/>
${entries}
</channel></rss>`)
  );
}
