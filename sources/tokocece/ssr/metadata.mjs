const headOfficeAddress = 'Perum Graha Mulia Blok I No. 5, Malang, Jawa Timur';

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export const siteOrigin = 'https://tokocece.com';
export const siteName = 'Toko Cece';
export const siteHandle = '@tokocece';
export const llmsUrl = siteOrigin + '/llms.txt';
export const llmsFullUrl = siteOrigin + '/llms-full.txt';
export const blankImage = 'brand/blank.png';
export const blankImageUrl = `${siteOrigin}/assets/images/${blankImage}`;

export const defaultDescription =
  'Toko Cece berkantor pusat di Malang dan melayani semua kota di Indonesia. Belanja laptop, komponen PC, elektronik, dan aksesori atau gunakan layanan cek COD, titip cari, dan rakit PC.';

export const defaultKeywords =
  'Toko Cece, komputer Malang, laptop bekas bergaransi, komponen PC, rakit PC, inspeksi laptop COD, titip cari perangkat, monitor, elektronik, aksesori komputer Indonesia';

const publicRobots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const knownImages = {
  'brand/blank.png': { width: 1200, height: 630, type: 'image/png' },
};

export function publicPageUrl(file = '') {
  if (!file || file === 'index.html') return siteOrigin + '/';
  if (file.startsWith('http://') || file.startsWith('https://')) return file;
  const normalized = file.startsWith('author/') ? 'pages/' + file : file;
  return new URL(normalized, siteOrigin + '/').href;
}

export function resolveImageMeta(image = blankImage) {
  const clean = (image || blankImage).replace(/^\/?assets\/images\//, '');
  const info = knownImages[clean] || { width: 1200, height: 630, type: 'image/png' };
  const url =
    image.startsWith('http://') || image.startsWith('https://')
      ? image
      : `${siteOrigin}/assets/images/${clean}`;
  return { url, ...info };
}

export function organizationSchema() {
  return {
    '@type': ['ComputerStore', 'OnlineStore'],
    '@id': `${siteOrigin}/#organization`,
    name: siteName,
    url: `${siteOrigin}/`,
    logo: {
      '@type': 'ImageObject',
      url: blankImageUrl,
      width: 1200,
      height: 630,
    },
    image: blankImageUrl,
    description: defaultDescription,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Perum Graha Mulia Blok I No. 5',
      addressLocality: 'Malang',
      addressRegion: 'Jawa Timur',
      addressCountry: 'ID',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: -7.9666,
      longitude: 112.6326,
    },
    areaServed: {
      '@type': 'Country',
      name: 'Indonesia',
    },
    currenciesAccepted: 'IDR',
    paymentAccepted: 'Transfer Bank (Virtual Account), QRIS, Dompet Digital, Kartu Hadiah',
    priceRange: 'Rp 100.000 - Rp 20.000.000',
    knowsLanguage: ['id-ID'],
    knowsAbout: [
      'Laptop & Komputer',
      'Komponen PC (Prosesor, Kartu Grafis, Motherboard, RAM, SSD & HDD)',
      'Monitor, Elektronik, Audio & Aksesori',
      'Inspeksi Laptop sebelum COD',
      'Titip Cari Perangkat',
      'Rakit PC Kerja & Gaming',
    ],
    subjectOf: {
      '@type': 'CreativeWork',
      name: 'Toko Cece LLMs Context',
      encodingFormat: 'text/markdown',
      url: llmsUrl,
    },
  };
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': `${siteOrigin}/#website`,
    url: `${siteOrigin}/`,
    name: siteName,
    description: defaultDescription,
    inLanguage: 'id-ID',
    publisher: { '@id': `${siteOrigin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteOrigin}/search.html?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbSchema(pageUrl, items = []) {
  if (!items.length) return null;
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map(([label, href], index) => {
      const target = href
        ? publicPageUrl(href.replace(/^(?:\.\.\/)+pages\//, '').replace(/^\.\//, ''))
        : pageUrl;
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: String(label).replaceAll('&amp;', '&'),
        item: target,
      };
    }),
  };
}

export function faqQuestionsSchema(pairs = []) {
  return pairs
    .filter(([q, a]) => q && a)
    .map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    }));
}

export function productSchema({ item, url }) {
  const availability = /^prapesan\b/i.test(item.badge || '')
    ? 'https://schema.org/PreOrder'
    : 'https://schema.org/InStock';
  const node = {
    '@type': 'Product',
    '@id': `${url}#product`,
    url,
    sku: item.slug,
    name: item.title,
    description: item.description,
    category: item.group || item.category,
    image: blankImageUrl,
    brand: {
      '@type': 'Brand',
      name: item.brand,
    },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'IDR',
      price: Number(item.price),
      availability,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${siteOrigin}/#organization` },
    },
  };
  const score = item.ratingScore ? Number(String(item.ratingScore).replace(',', '.')) : 0;
  const count = item.ratingCount ? Number(item.ratingCount) : 0;
  if (score > 0 && count > 0) {
    node.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: score,
      reviewCount: count,
      bestRating: 5,
      worstRating: 1,
    };
  }
  if (item.specs && typeof item.specs === 'object') {
    const props = Object.entries(item.specs)
      .filter(([, value]) => Boolean(value))
      .map(([name, value]) => ({
        '@type': 'PropertyValue',
        name,
        value: String(value),
      }));
    if (props.length) node.additionalProperty = props;
  }
  return node;
}

export function serviceSchema({ service, fee, url }) {
  const node = {
    '@type': 'Service',
    '@id': `${url}#service`,
    url,
    name: service.name,
    serviceType: service.name,
    description: service.summary,
    provider: { '@id': `${siteOrigin}/#organization` },
    areaServed: {
      '@type': 'Country',
      name: 'Indonesia',
    },
  };
  if (Number.isFinite(fee) && fee > 0) {
    node.offers = {
      '@type': 'Offer',
      url,
      priceCurrency: 'IDR',
      price: Number(fee),
      description: service.fact,
    };
  }
  return node;
}

export function itemListSchema({ url, name, items = [] }) {
  const slice = items.slice(0, 12);
  if (!slice.length) return null;
  return {
    '@type': 'ItemList',
    '@id': `${url}#itemlist`,
    name,
    numberOfItems: items.length,
    itemListElement: slice.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: entry.url || publicPageUrl(`products/${entry.slug}.html`),
      name: entry.title || entry.name,
    })),
  };
}

export function articleSchema({ item, title, description, url, imageUrl, authorUrl, tags = [] }) {
  const published = `${item.iso}T00:00:00Z`;
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    headline: title,
    description,
    image: imageUrl,
    inLanguage: 'id-ID',
    datePublished: published,
    dateModified: published,
    articleSection: item.category,
    timeRequired: `PT${item.minutes}M`,
    keywords: tags.length ? tags.join(', ') : item.category,
    author: {
      '@type': 'Organization',
      name: 'Tim Toko Cece',
      url: authorUrl,
    },
    publisher: { '@id': `${siteOrigin}/#organization` },
  };
}

export function buildStructuredData({
  url,
  title,
  description,
  inLanguage = 'id-ID',
  pageType = 'WebPage',
  breadcrumbs = [],
  faq = [],
  mainEntityId = '',
  schemaNodes = [],
}) {
  const crumbsNode = breadcrumbSchema(url, breadcrumbs);
  const faqEntities = faqQuestionsSchema(faq);
  const hasSeparateEntity = Boolean(mainEntityId);
  const resolvedPageType =
    faqEntities.length && !hasSeparateEntity && pageType === 'WebPage' ? 'FAQPage' : pageType;

  const webPage = {
    '@type': resolvedPageType,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage,
    isPartOf: { '@id': `${siteOrigin}/#website` },
    about: { '@id': `${siteOrigin}/#organization` },
  };
  if (crumbsNode) webPage.breadcrumb = { '@id': crumbsNode['@id'] };
  if (mainEntityId) {
    webPage.mainEntity = { '@id': mainEntityId };
  } else if (faqEntities.length && resolvedPageType === 'FAQPage') {
    webPage.mainEntity = faqEntities;
  }

  const graph = [organizationSchema(), websiteSchema(), webPage];
  if (crumbsNode) graph.push(crumbsNode);
  graph.push(...schemaNodes.filter(Boolean));
  if (faqEntities.length && resolvedPageType !== 'FAQPage') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      url,
      name: `Pertanyaan umum · ${title}`,
      inLanguage,
      isPartOf: { '@id': `${url}#webpage` },
      mainEntity: faqEntities,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function renderHeadMeta({
  title = `${siteName} Indonesia | Komputer, Komponen PC, Elektronik & Aksesori`,
  socialTitle = '',
  description = defaultDescription,
  keywords = defaultKeywords,
  author = siteName,
  file = 'index.html',
  canonical = '',
  image = blankImage,
  imageAlt = '',
  ogType = 'website',
  locale = 'id_ID',
  hreflang = 'id-ID',
  inLanguage = 'id-ID',
  viewport = 'width=device-width, initial-scale=1',
  assetsPrefix = '../../assets/',
  faviconHref = '',
  faviconDarkHref = '',
  robots = '',
  noindex = false,
  privatePage = false,
  csp = '',
  feeds = [],
  ogExtra = [],
  pageType = 'WebPage',
  breadcrumbs = [],
  faq = [],
  mainEntityId = '',
  schemaNodes = [],
} = {}) {
  const resolvedRobots = robots || (privatePage || noindex ? 'noindex, nofollow' : publicRobots);
  const isNoindex = /\bnoindex\b/i.test(resolvedRobots);

  const iconLinks = faviconHref
    ? [
        `<link rel="icon" type="image/png" sizes="32x32" href="${escapeHtml(faviconHref)}" media="(prefers-color-scheme: light)">`,
        `<link rel="icon" type="image/png" sizes="32x32" href="${escapeHtml(faviconDarkHref || faviconHref)}" media="(prefers-color-scheme: dark)">`,
      ]
    : [
        `<link rel="icon" href="${escapeHtml(assetsPrefix)}images/brand/favicon.ico" media="(prefers-color-scheme: light)" sizes="48x48">`,
        `<link rel="icon" href="${escapeHtml(assetsPrefix)}images/brand/favicon-dark.ico" media="(prefers-color-scheme: dark)" sizes="48x48">`,
        `<link rel="icon" type="image/png" sizes="32x32" href="${escapeHtml(assetsPrefix)}images/brand/favicon-32x32.png" media="(prefers-color-scheme: light)">`,
        `<link rel="icon" type="image/png" sizes="32x32" href="${escapeHtml(assetsPrefix)}images/brand/favicon-dark-32x32.png" media="(prefers-color-scheme: dark)">`,
        `<link rel="icon" type="image/png" sizes="192x192" href="${escapeHtml(assetsPrefix)}images/brand/favicon-192x192.png" media="(prefers-color-scheme: light)">`,
        `<link rel="icon" type="image/png" sizes="192x192" href="${escapeHtml(assetsPrefix)}images/brand/favicon-dark-192x192.png" media="(prefers-color-scheme: dark)">`,
        `<link rel="apple-touch-icon" sizes="180x180" href="${escapeHtml(assetsPrefix)}images/brand/apple-touch-icon.png">`,
      ];

  const lines = [
    '<meta charset="utf-8">',
    `<meta name="viewport" content="${escapeHtml(viewport)}">`,
    '<meta name="color-scheme" content="light dark">',
    '<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f7f8">',
    '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#18191b">',
    '<meta name="format-detection" content="telephone=no">',
    ...iconLinks,
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
  ];

  if (!privatePage && keywords) {
    lines.push(`<meta name="keywords" content="${escapeHtml(keywords)}">`);
  }

  lines.push(
    `<meta name="author" content="${escapeHtml(author)}">`,
    `<meta name="publisher" content="${escapeHtml(siteName)}">`,
    `<meta name="application-name" content="${escapeHtml(siteName)}">`,
    `<meta name="robots" content="${escapeHtml(resolvedRobots)}">`,
    `<meta name="googlebot" content="${escapeHtml(resolvedRobots)}">`,
  );

  if (!isNoindex) {
    lines.push(`<meta name="bingbot" content="${escapeHtml(resolvedRobots)}">`);
  }

  if (csp) {
    lines.push(`<meta http-equiv="Content-Security-Policy" content="${escapeHtml(csp)}">`);
  }

  if (privatePage) {
    return lines.join('\n  ');
  }

  const url = canonical || publicPageUrl(file);
  const img = resolveImageMeta(image);
  const cardTitle = socialTitle || title;
  const resolvedAlt = imageAlt || `${cardTitle} — ${siteName} (${headOfficeAddress})`;

  lines.push(
    '<meta name="geo.region" content="ID-JI">',
    '<meta name="geo.placename" content="Malang, Jawa Timur, Indonesia">',
    '<meta name="geo.position" content="-7.9666;112.6326">',
    '<meta name="ICBM" content="-7.9666, 112.6326">',
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<link rel="alternate" hreflang="${escapeHtml(hreflang)}" href="${escapeHtml(url)}">`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(url)}">`,
    `<link rel="describedby" type="text/markdown" title="${escapeHtml(siteName)} · llms.txt" href="${llmsUrl}">`,
    `<link rel="alternate" type="text/markdown" title="${escapeHtml(siteName)} · llms-full.txt" href="${llmsFullUrl}">`,
  );

  for (const feed of feeds) {
    lines.push(
      `<link rel="alternate" type="${escapeHtml(feed.type)}" title="${escapeHtml(feed.title)}" href="${escapeHtml(feed.href)}">`,
    );
  }

  lines.push(
    `<meta property="og:type" content="${escapeHtml(ogType)}">`,
    `<meta property="og:locale" content="${escapeHtml(locale)}">`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}">`,
    `<meta property="og:title" content="${escapeHtml(cardTitle)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:image" content="${escapeHtml(img.url)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(resolvedAlt)}">`,
    `<meta property="og:image:type" content="${escapeHtml(img.type)}">`,
    `<meta property="og:image:width" content="${img.width}">`,
    `<meta property="og:image:height" content="${img.height}">`,
  );

  for (const [prop, val] of ogExtra) {
    if (val !== undefined && val !== null && val !== '') {
      lines.push(`<meta property="${escapeHtml(prop)}" content="${escapeHtml(String(val))}">`);
    }
  }

  lines.push(
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:site" content="${siteHandle}">`,
    `<meta name="twitter:creator" content="${siteHandle}">`,
    `<meta name="twitter:title" content="${escapeHtml(cardTitle)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(img.url)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtml(resolvedAlt)}">`,
    '<meta name="pinterest-rich-pin" content="true">',
  );

  const structuredData = buildStructuredData({
    url,
    title: cardTitle,
    description,
    inLanguage,
    pageType,
    breadcrumbs,
    faq,
    mainEntityId,
    schemaNodes,
  });
  const jsonLd = JSON.stringify(structuredData).replaceAll('<', '\\u003c');
  lines.push(`<script type="application/ld+json">${jsonLd}</script>`);

  return lines.join('\n  ');
}

export function replaceHeadMeta(html, options = {}) {
  const headBlock = `<head>\n  ${renderHeadMeta(options)}\n`;
  return html.replace(
    /<head>[\s\S]*?(?=[ \t]*(?:<!-- Encore assets -->|<link rel="stylesheet"|<style>|<\/head>))/,
    headBlock,
  );
}
