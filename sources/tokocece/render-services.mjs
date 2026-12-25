import { readFileSync } from 'node:fs';
import { services } from './services/data.mjs';
import { serviceCard, serviceIntro, trustStrip, faq } from './services/sections.mjs';
import { builderOptions, monitorOptions } from './services/parts.mjs';

function template(id) {
  return readFileSync(new URL('./pages/services/' + id + '.html', import.meta.url), 'utf8');
}

export function servicesPage(start, end) {
  const markup = template('index')
    .replace('{{cards}}', services.map(serviceCard).join('\n'))
    .replace('{{trust}}', trustStrip())
    .replace('{{faq}}', faq(services.map(service => service.faq[0])));
  return serviceShell(start, end, markup, 'Layanan Titip Cari, Inspeksi dan Rakit PC · Toko Cece');
}

function serviceShell(start, end, markup, title) {
  return (
    start
      .replace('tc-page-catalog', 'tc-page-services')
      .replace(
        'Kami melayani semua kota di Indonesia · Cek COD di kotamu · Garansi 7 hari untuk stok Toko Cece',
        'Toko Cece · Berbasis di Malang · Pengiriman ke seluruh Indonesia · Inspeksi sesuai jangkauan teknisi',
      )
      .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>') +
    markup +
    end
  )
    .replaceAll('../../assets/', '../../../assets/')
    .replaceAll('../pages/', '../');
}

export function servicePages(start, end) {
  return services.map(service => {
    const { id, name } = service;
    const content =
      id === 'rakit-pc'
        ? template(id)
            .replace('{{components}}', builderOptions())
            .replace('{{monitors}}', monitorOptions())
        : template(id).replace('{{summary}}', service.summary);
    const markup = `<main class="tc-container tc-services tc-request tc-${id}">
    <nav class="tc-crumbs" aria-label="Lokasi"><a href="../pages/index.html">Beranda</a> / <a href="../pages/services/index.html">Layanan</a> / <span aria-current="page">${name}</span></nav>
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
    return [id, serviceShell(start, end, markup, name + ' · Toko Cece')];
  });
}
