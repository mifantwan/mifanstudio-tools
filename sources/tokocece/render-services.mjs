import { regionField } from './ssr/region-field.mjs';
import { calendarDialog, calendarField } from './ssr/calendar.mjs';
import { timeField, timeDialog } from './ssr/time-field.mjs';
import { categories, shippingNote } from './services/dispatch.mjs';
import { searchSelect } from './ssr/search-select.mjs';
function choice(name, label, values) {
  return searchSelect({
    id: 'request-' + name,
    label,
    placeholder: 'Pilih',
    choiceOnly: true,
    select: `<select id="request-${name}" name="${name}">${Object.entries(values)
      .map(([value, text]) => `<option value="${value}">${text}</option>`)
      .join('')}</select>`,
  });
}
import { themePicture } from './theme-picture.mjs';
import { readFileSync } from 'node:fs';
import { requestFees, videoFee } from './services/fees.mjs';
import { services } from './services/data.mjs';
import { serviceCard, serviceIntro, trustStrip, faq } from './services/sections.mjs';
import { assemblyFee, builderOptions, monitorOptions } from './services/parts.mjs';
import { formatRupiah, applyPageShell, renderBreadcrumbs } from './ssr/format.mjs';
import { publicPageUrl, serviceSchema } from './ssr/metadata.mjs';

function template(id) {
  return readFileSync(new URL('./pages/services/' + id + '.html', import.meta.url), 'utf8');
}

function feeForService(id) {
  return id === 'rakit-pc' ? assemblyFee : requestFees[id];
}

export function servicesPage(start, end) {
  const faqItems = services.map(service => service.faq[0]);
  const markup = template('index')
    .replace('{{cards}}', services.map(serviceCard).join('\n'))
    .replace('{{trust}}', trustStrip())
    .replace('{{faq}}', faq(faqItems));
  return serviceShell(start, end, markup, {
    file: 'services/index.html',
    title: 'Layanan Titip Cari, Inspeksi dan Rakit PC · Toko Cece',
    description:
      'Pilih layanan Titip Cari, inspeksi laptop saat COD atau pemeriksaan perangkat di toko Mitra, atau Rakit PC sesuai kebutuhan dan anggaranmu di Toko Cece.',
    keywords:
      'layanan Toko Cece, titip cari laptop, inspeksi laptop COD Malang, jasa rakit PC, cek laptop bekas',
    breadcrumbs: [['Beranda', 'index.html'], ['Layanan']],
    faq: faqItems,
    schemaNodes: services.map(service =>
      serviceSchema({
        service,
        fee: feeForService(service.id),
        url: publicPageUrl(`services/${service.id}.html`),
      }),
    ),
  });
}

function serviceShell(start, end, markup, metaOptions, activeId = '') {
  let shell = applyPageShell(start, {
    bodyClass: 'tc-page-services',
    ...metaOptions,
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
            .replace(
              '{{area}}',
              regionField({
                id: 'request-area',
                name: 'area',
                label: 'Wilayah *',
                placeholder: 'Cari kota atau kabupaten',
              }),
            )
            .replace('{{category}}', choice('category', 'Jenis perangkat *', categories))
            .replace('{{date}}', calendarField('visit-date', 'Tanggal *', 'name="day"'))
            .replace('{{time}}', timeField())
            .replace('{{shipping}}', shippingNote)
            .replace('{{dialogs}}', calendarDialog() + timeDialog())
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
    const file = `services/${id}.html`;
    const url = publicPageUrl(file);
    const node = serviceSchema({ service, fee: feeForService(id), url });
    return [
      id,
      serviceShell(
        start,
        end,
        markup,
        {
          file,
          title: `${name} · Toko Cece`,
          description: service.summary,
          keywords: `${name}, layanan Toko Cece, ${service.fact}, komputer Malang, Indonesia`,
          breadcrumbs: [['Beranda', 'index.html'], ['Layanan', 'services/index.html'], [name]],
          faq: service.faq,
          mainEntityId: node['@id'],
          schemaNodes: [node],
        },
        id,
      ),
    ];
  });
}
