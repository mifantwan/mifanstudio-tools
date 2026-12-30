import { feeds, journalFile, postFile, publicUrl, authorFile } from './routes.mjs';
import { articles } from './articles.mjs';
import { author, categories, tags } from './publications.mjs';
import { escapeHtml as escape } from '../ssr/format.mjs';
import {
  articleSchema,
  blankImage,
  renderHeadMeta,
  resolveImageMeta,
  siteName,
  siteOrigin,
} from '../ssr/metadata.mjs';

const name = 'Jurnal Toko Cece';
const published = item => item.iso + 'T00:00:00Z';

export function journalHeadOptions({ file, title, description, item }) {
  const url = publicUrl(file);
  const fullTitle = file === journalFile ? title : `${title} · ${siteName}`;
  const isPost = Boolean(item);
  const isAuthor = file === authorFile;
  const ogType = isPost ? 'article' : isAuthor ? 'profile' : 'website';
  const img = resolveImageMeta(blankImage);
  const authorUrl = publicUrl(authorFile);
  const postTags = isPost
    ? tags.filter(tag => tag.items.includes(item)).map(tag => tag.name.replace(/^#/, ''))
    : [];

  const ogExtra = isPost
    ? [
        ['article:published_time', published(item)],
        ['article:modified_time', published(item)],
        ['article:author', authorUrl],
        ['article:section', item.category],
        ...postTags.map(tag => ['article:tag', tag]),
      ]
    : isAuthor
      ? [['profile:username', 'tim-toko-cece']]
      : [];

  const breadcrumbs = isPost
    ? [
        ['Beranda', 'index.html'],
        ['Jurnal', journalFile],
        [item.category, categories.find(entry => entry.topic === item.topic)?.file || journalFile],
        [title],
      ]
    : file === journalFile
      ? [['Beranda', 'index.html'], ['Jurnal']]
      : [['Beranda', 'index.html'], ['Jurnal', journalFile], [title]];

  const schemaNodes = [];
  let mainEntityId = '';
  let pageType = 'CollectionPage';

  if (isPost) {
    pageType = 'WebPage';
    const postNode = articleSchema({
      item,
      title,
      description,
      url,
      imageUrl: img.url,
      authorUrl,
      tags: postTags,
    });
    mainEntityId = postNode['@id'];
    schemaNodes.push(postNode);
  } else if (isAuthor) {
    pageType = 'ProfilePage';
    const teamId = `${url}#author`;
    mainEntityId = teamId;
    schemaNodes.push({
      '@type': 'Organization',
      '@id': teamId,
      name: author.name,
      url,
      description: author.description,
      image: img.url,
      parentOrganization: { '@id': `${siteOrigin}/#organization` },
    });
  } else {
    const blogId = `${publicUrl(journalFile)}#blog`;
    mainEntityId = blogId;
    schemaNodes.push({
      '@type': 'Blog',
      '@id': blogId,
      url: publicUrl(journalFile),
      name,
      description: 'Panduan perangkat, inspeksi COD, rakit PC, dan belanja dari Toko Cece.',
      inLanguage: 'id-ID',
      publisher: { '@id': `${siteOrigin}/#organization` },
    });
  }

  return {
    file,
    canonical: url,
    title: fullTitle,
    socialTitle: title,
    description,
    author: isPost || isAuthor ? author.name : siteName,
    keywords: isPost
      ? [item.category, ...postTags, 'Jurnal Toko Cece', siteName].join(', ')
      : `${title}, Jurnal Toko Cece, panduan laptop, komponen PC, rakit PC, inspeksi COD`,
    image: blankImage,
    imageAlt: `${title} · ${name}`,
    ogType,
    ogExtra,
    feeds: feeds.map(feed => ({
      type: feed.type,
      title: `${name} · ${feed.label}`,
      href: `../pages/${feed.file}`,
    })),
    pageType,
    breadcrumbs,
    mainEntityId,
    schemaNodes,
  };
}

export function metadata(entry) {
  return renderHeadMeta(journalHeadOptions(entry));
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
