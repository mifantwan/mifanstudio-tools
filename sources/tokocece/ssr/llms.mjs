import { existsSync, writeFileSync } from 'node:fs';
import { pages as companyPages } from '../company/content.mjs';
import { articles } from '../journal/articles.mjs';
import { author } from '../journal/publications.mjs';
import { authorFile, feeds, journalFile, postFile } from '../journal/routes.mjs';
import { policies } from '../policies/content.mjs';
import { services } from '../services/data.mjs';
import { questions, topics } from '../support/topics.mjs';
import { categories, headOfficeAddress } from './catalog-data.mjs';
import { formatRupiah } from './format.mjs';
import {
  defaultDescription,
  llmsFullUrl,
  llmsUrl,
  publicPageUrl,
  siteName,
  siteOrigin,
} from './metadata.mjs';

const clean = text => String(text).replaceAll('&amp;', '&');

export function renderLlmsTxt() {
  const categoryLines = categories.map(
    ([slug, label]) =>
      `- [${clean(label)}](${publicPageUrl(`collection/category/${slug}.html`)}): Katalog ${clean(label).toLowerCase()} di ${siteName}.`,
  );

  const serviceLines = services.map(
    service =>
      `- [${service.name}](${publicPageUrl(`services/${service.id}.html`)}): ${service.summary} (${service.fact}).`,
  );

  const supportKeys = [
    'index',
    'guide',
    'shipping',
    'pickup',
    'cod',
    'payment',
    'warranty',
    'returns',
    'contact',
  ];
  const supportLines = supportKeys.map(key => {
    const [title, , summary] = topics[key];
    return `- [${title}](${publicPageUrl(`support/${key}.html`)}): ${summary}`;
  });

  const companyLines = Object.entries(companyPages).map(
    ([key, [label, , summary]]) =>
      `- [${label}](${publicPageUrl(`company/${key}.html`)}): ${summary}`,
  );

  const policyLines = Object.entries(policies).map(
    ([key, item]) => `- [${item.title}](${publicPageUrl(`policies/${key}.html`)}): ${item.intro}`,
  );

  const featuredArticles = articles
    .slice(0, 6)
    .map(item => `- [${item.title}](${publicPageUrl(postFile(item))}): ${item.excerpt}`);

  return [
    `# ${siteName}`,
    '',
    `> ${defaultDescription}`,
    '',
    `Kantor pusat ${siteName} berlokasi di ${headOfficeAddress}. Seluruh harga menggunakan Rupiah (IDR). Pembeli dapat berbelanja langsung tanpa wajib membuat akun, memilih pengiriman ekspedisi ke 514 kota/kabupaten di 38 provinsi Indonesia atau ambil pesanan gratis di Malang, serta membayar melalui Transfer Bank (Virtual Account), QRIS, Dompet Digital, atau Kartu Hadiah.`,
    '',
    '## Katalog & Belanja',
    '',
    `- [Beranda ${siteName}](${siteOrigin}/): Ringkasan produk pilihan, komponen PC, layanan, dan ulasan pembeli.`,
    `- [Semua produk](${publicPageUrl('collection/index.html')}): Katalog lengkap 24 perangkat contoh dalam 11 kategori.`,
    `- [Komponen PC](${publicPageUrl('collection/category/index.html')}): Prosesor, kartu grafis, motherboard, RAM, serta SSD & HDD.`,
    `- [Promo pilihan](${publicPageUrl('promotions.html')}): Perbandingan harga awal dan harga promo perangkat pilihan.`,
    `- [Semua kategori](${publicPageUrl('collection/categories.html')}): Direktori seluruh kategori perangkat keras dan elektronik.`,
    `- [Semua merek](${publicPageUrl('brands/index.html')}): Direktori 30 merek perangkat keras, komponen PC, audio, dan jaringan.`,
    `- [Bandingkan produk](${publicPageUrl('compare.html')}): Perbandingan harga dan spesifikasi hingga tiga perangkat berdampingan.`,
    ...categoryLines,
    '',
    '## Layanan',
    '',
    `- [Semua layanan](${publicPageUrl('services/index.html')}): Ringkasan alur Titip Cari, Inspeksi sebelum COD, dan Rakit PC.`,
    ...serviceLines,
    '',
    '## Bantuan & Pelacakan',
    '',
    ...supportLines,
    `- [Lacak pesanan](${publicPageUrl('tracking.html')}): Lacak status pesanan tanpa akun menggunakan nomor pesanan dan kontak checkout.`,
    `- [Kartu hadiah](${publicPageUrl('gift-card.html')}): Informasi saldo dan pemakaian kode kartu hadiah saat checkout.`,
    `- [Ulasan pembeli](${publicPageUrl('reviews/index.html')}): Pengalaman pembeli laptop, komponen PC, inspeksi COD, dan rakit PC.`,
    '',
    '## Perusahaan & Kebijakan',
    '',
    ...companyLines,
    ...policyLines,
    '',
    '## Jurnal & Panduan',
    '',
    `- [Jurnal ${siteName}](${publicPageUrl(journalFile)}): Panduan belanja, komparasi perangkat, tips inspeksi COD, dan inspirasi rakit PC.`,
    `- [${author.name}](${publicPageUrl(authorFile)}): ${author.description}`,
    ...featuredArticles,
    '',
    '## Optional',
    '',
    `- [Konteks lengkap ${siteName} (llms-full.txt)](${llmsFullUrl}): Spesifikasi katalog lengkap, rincian biaya layanan, daftar FAQ bantuan, dan ringkasan seluruh artikel Jurnal.`,
    ...feeds.map(
      feed =>
        `- [Umpan ${feed.label} Jurnal ${siteName}](${publicPageUrl(feed.file)}): Umpan sindikasi artikel (${feed.type}).`,
    ),
    '',
  ].join('\n');
}

export function renderLlmsFullTxt(details = []) {
  const productBlocks = details.map(item => {
    const specPairs = Object.entries(item.specs || {})
      .filter(([, val]) => Boolean(val))
      .map(([key, val]) => `${key}: ${val}`)
      .join(' · ');
    const priceLine = item.old
      ? `${formatRupiah(item.price)} (harga sebelumnya ${item.old})`
      : formatRupiah(item.price);
    const ratingLine = item.rating ? ` · Nilai: ${item.rating}` : '';
    return [
      `### ${item.title} (${item.brand})`,
      `- URL: ${publicPageUrl(`products/${item.slug}.html`)}`,
      `- Kategori: ${item.group} · Status: ${item.badge}`,
      `- Harga: ${priceLine}${ratingLine}`,
      `- Ringkasan: ${item.description}`,
      specPairs ? `- Spesifikasi: ${specPairs}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const serviceBlocks = services.map(service => {
    const steps = service.steps
      .map(([title, copy], idx) => `  ${idx + 1}. ${title}: ${copy}`)
      .join('\n');
    const faqs = service.faq.map(([q, a]) => `  - **${q}** ${a}`).join('\n');
    return [
      `### ${service.name}`,
      `- URL: ${publicPageUrl(`services/${service.id}.html`)}`,
      `- Biaya & Ketentuan: ${service.fact} (${service.detail})`,
      `- Ringkasan: ${service.summary}`,
      `- Tahapan:`,
      steps,
      `- Tanya Jawab:`,
      faqs,
    ].join('\n');
  });

  const faqBlocks = questions.map(([topicKey, q, a]) => {
    const topicTitle = topics[topicKey]?.[0] || topicKey;
    return `- **[${topicTitle}] ${q}**\n  ${a}`;
  });

  const policyBlocks = Object.entries(policies).map(([key, item]) => {
    const points = item.sections.map(([h, p]) => `  - ${h}: ${p}`).join('\n');
    return [
      `### ${item.title}`,
      `- URL: ${publicPageUrl(`policies/${key}.html`)}`,
      `- Ringkasan: ${item.intro}`,
      points,
    ].join('\n');
  });

  const articleBlocks = articles.map(
    item =>
      `- **[${item.title}](${publicPageUrl(postFile(item))})** (${item.category} · ${item.iso} · ${item.minutes} menit baca): ${item.excerpt}`,
  );

  return [
    `# ${siteName} — Dokumentasi Konteks Lengkap (llms-full.txt)`,
    '',
    `> ${defaultDescription}`,
    '',
    `- Indeks ringkas: ${llmsUrl}`,
    `- Situs utama: ${siteOrigin}/`,
    `- Kantor pusat: ${headOfficeAddress}`,
    `- Bahasa utama: Indonesia (id-ID)`,
    `- Mata uang: Rupiah (IDR)`,
    '- Jangkauan pengiriman: 514 kota/kabupaten di 38 provinsi Indonesia, ditambah opsi Ambil di Malang gratis.',
    '- Jangkauan Inspeksi COD: Malang Raya (dan konfirmasi jadwal/biaya untuk lokasi lain atau via panggilan video).',
    '- Metode pembayaran: Transfer Bank (Virtual Account BCA, Mandiri, BNI, BRI), QRIS, Dompet Digital (GoPay, OVO, DANA, ShopeePay), dan Kartu Hadiah.',
    '',
    '## 1. Layanan Utama & Tanya Jawab Layanan',
    '',
    ...serviceBlocks.flatMap(block => [block, '']),
    '## 2. Katalog Produk & Spesifikasi',
    '',
    ...productBlocks.flatMap(block => [block, '']),
    '## 3. Tanya Jawab Pusat Bantuan (AEO Knowledge Base)',
    '',
    ...faqBlocks,
    '',
    '## 4. Ringkasan Kebijakan Toko',
    '',
    ...policyBlocks.flatMap(block => [block, '']),
    '## 5. Arsip Artikel Jurnal & Panduan Belanja',
    '',
    ...articleBlocks,
    '',
  ].join('\n');
}

export function writeLlmsFiles({ preview, release, details }) {
  const llms = renderLlmsTxt();
  const llmsFull = renderLlmsFullTxt(details);
  writeFileSync(new URL('llms.txt', preview), llms);
  writeFileSync(new URL('llms-full.txt', preview), llmsFull);
  if (release && existsSync(release)) {
    writeFileSync(new URL('llms.txt', release), llms);
    writeFileSync(new URL('llms-full.txt', release), llmsFull);
  }
}
