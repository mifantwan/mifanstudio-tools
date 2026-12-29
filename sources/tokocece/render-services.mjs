import { themePicture } from './theme-picture.mjs';
import { readFileSync } from 'node:fs';
import { requestFees, videoFee } from './services/fees.mjs';
import { services } from './services/data.mjs';
import { serviceCard, serviceIntro, trustStrip, faq } from './services/sections.mjs';
import { assemblyFee, builderOptions, monitorOptions } from './services/parts.mjs';
import { formatRupiah, applyPageShell, renderBreadcrumbs } from './ssr/format.mjs';

function template(id) {
  return readFileSync(new URL('./pages/services/' + id + '.html', import.meta.url), 'utf8');
}

export function servicesPage(start, end) {
  const markup = template('index')
    .replace('{{cards}}', services.map(serviceCard).join('\n'))
    .replace('{{trust}}', trustStrip())
    .replace('{{faq}}', faq(services.map(service => service.faq[0])));
  return serviceShell(
    start,
    end,
    markup,
    'Layanan Titip Cari, Inspeksi dan Rakit PC · Toko Cece',
    'Pilih layanan Titip Cari, Inspeksi laptop sebelum COD, atau Rakit PC sesuai kebutuhan dan anggaranmu di Toko Cece.',
  );
}

function serviceShell(start, end, markup, title, description, activeId = '') {
  let shell = applyPageShell(start, {
    bodyClass: 'tc-page-services',
    title,
    description,
  });
  if (activeId === 'rakit-pc') {
    shell = shell.replace(
      'href="../pages/services/rakit-pc.html">Rakit PC',
      'href="../pages/services/rakit-pc.html" aria-current="page">Rakit PC',
    );
  }
  return (shell + markup + end)
    .replaceAll('../../assets/', '../../../assets/')
    .replaceAll('../pages/', '../');
}

export function servicePages(start, end) {
  return services.map(service => {
    const { id, name } = service;
    const content =
      id === 'rakit-pc'
        ? template(id)
            .replace('{{workshop}}', themePicture('../../assets/images/brand/pc-workshop.webp'))
            .replaceAll('{{assemblyPrice}}', formatRupiah(assemblyFee))
            .replace('{{assemblyFee}}', String(assemblyFee))
            .replace('{{components}}', builderOptions())
            .replace('{{monitors}}', monitorOptions())
        : template(id)
            .replace('{{summary}}', service.summary)
            .replaceAll('{{requestPrice}}', formatRupiah(requestFees[id]))
            .replaceAll('{{videoPrice}}', formatRupiah(videoFee));
    const markup = `<main id="main-content" class="tc-container tc-services tc-request tc-${id}">
    ${renderBreadcrumbs([
      ['Beranda', '../pages/index.html'],
      ['Layanan', '../pages/services/index.html'],
      [name],
    ])}
    ${
      id === 'rakit-pc'
        ? content
        : `<div class="tc-request-layout">
      ${serviceIntro(service)}
      ${content}
    </div>`
    }
    ${faq(service.faq)}
  </main>\n`;
    return [id, serviceShell(start, end, markup, name + ' · Toko Cece', service.summary, id)];
  });
}
