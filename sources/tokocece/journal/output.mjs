import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { journalArchives, journalPage, journalPosts } from '../render-journal.mjs';
import { applyPageShell } from '../ssr/format.mjs';
import { feeds, journalFile, publicUrl } from './routes.mjs';
import { journalHeadOptions, feedXml } from './metadata.mjs';

function redirect({ file, legacy }) {
  const dest = posix.relative(posix.dirname(legacy), file);
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>Jurnal Toko Cece</title><link rel="canonical" href="${publicUrl(file)}">
<script>location.replace('${dest}'+location.search+location.hash)</script>
</head><body><a href="${dest}">Buka artikel</a></body></html>\n`;
}

export function writePublications({ pages, guide, start, end, support }) {
  const home = {
    file: journalFile,
    legacy: 'blogs/index.html',
    title: 'Jurnal Toko Cece',
    description:
      'Panduan belanja, review perangkat, tips inspeksi, dan inspirasi rakit PC dari Toko Cece.',
    image: 'journal/laptop.webp',
    html: journalPage(support),
  };
  const entries = [home, ...journalPosts(support), ...journalArchives(support)];
  if (new Set(entries.map(e => e.file)).size !== entries.length)
    throw new Error('Duplicate journal path');
  const baseShell = start.replace('tc-page-catalog', 'tc-page-journal');
  let docs = readFileSync(guide, 'utf8');
  for (const entry of entries) {
    const { file, legacy, html } = entry;
    const target = new URL(file, pages);
    mkdirSync(new URL('.', target), { recursive: true });
    const prefix = '../'.repeat(file.split('/').length - 1);
    const currentAttr = file === journalFile ? ' aria-current="page"' : ' aria-current="true"';
    const head = applyPageShell(baseShell, {
      bodyClass: 'tc-page-journal',
      ...journalHeadOptions(entry),
    }).replace(
      'href="../pages/' + journalFile + '">Artikel',
      'href="../pages/' + journalFile + '"' + currentAttr + '>Artikel',
    );
    const output = (head + html + end)
      .replaceAll('../../assets/', prefix + '../../assets/')
      .replaceAll('../pages/', prefix);
    writeFileSync(target, output);
    mkdirSync(new URL('.', new URL(legacy, pages)), { recursive: true });
    writeFileSync(new URL(legacy, pages), redirect(entry));
    docs = docs.replaceAll('href="pages/' + legacy + '"', 'href="pages/' + file + '"');
  }
  for (const feed of feeds) writeFileSync(new URL(feed.file, pages), feedXml(feed));
  writeFileSync(guide, docs);
}
