import { inspectionReport } from './inspection-report.mjs';
import {
  orderRecord,
  workQueues,
  batchBar,
  printDialog,
  printButton,
  operatorPanel,
  confirmationDialog,
} from './order-tools.mjs';
import { renderBreadcrumbs } from '../ssr/format.mjs';
import { floatingPagination } from '../ssr/pagination.mjs';
import { workflows } from './order-actions.mjs';
import { workThumbnail } from '../ssr/order-thumbnail.mjs';
import { searchSelect } from '../ssr/search-select.mjs';
import { searchField } from '../ssr/search-field.mjs';
import { samples } from './order-samples.mjs';
import { escapeHtml as esc, formatRupiah } from '../ssr/format.mjs';
import { orderBadgeTone } from './order-work.mjs';
import { assignAgent, isExternalSellerRecord } from '../services/seller-visit.mjs';

const types = {
  product: 'Produk',
  inspection: 'Inspeksi',
  sourcing: 'Titip Cari',
  purchase: 'Titip Beli',
};
export function orderFile(id) {
  return 'order-' + id.toLowerCase() + '.html';
}

function orderType(order) {
  if (order.purchase) return 'purchase';
  return order.sourcing ? 'sourcing' : order.service ? 'inspection' : 'product';
}

// The recorded history and the remaining admin actions use the same labels as the status badge.
function progressOptions() {
  const paths = new Map();
  for (const order of samples) {
    const history = order.progress.slice(0, order.step + 1).map(([stage]) => stage);
    const remaining = (workflows[order.id] ?? []).map(([, stage]) => stage);
    for (const stage of [...history, ...remaining]) {
      if (!paths.has(stage)) paths.set(stage, new Set());
      paths.get(stage).add(types[orderType(order)]);
    }
  }
  const groups = new Map();
  for (const [stage, labels] of paths) {
    const label = [...labels].join(' / ');
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(stage);
  }
  return (
    '<option value="">Semua tahap</option>' +
    [...groups]
      .map(
        ([label, stages]) =>
          `<optgroup label="${esc(label)}">${stages.map(stage => `<option data-types="${[...paths.get(stage)].join('|')}" value="${esc(stage)}">${esc(stage)}</option>`).join('')}</optgroup>`,
      )
      .join('')
  );
}

function orderView(order) {
  const type = orderType(order);
  const status = order.progress[order.step][0];
  const total = order.price + order.fee;
  const tone = orderBadgeTone({
    review: !order.paid,
    done: !workflows[order.id]?.length,
    status,
  });
  const badge = `<span class="tc-badge tc-badge--${tone}">${esc(status)}</span>`;
  const record = orderRecord(order, type);
  const externalSeller = isExternalSellerRecord(record);
  const agent = externalSeller
    ? assignAgent({ id: record.id, address: record.address, agentCode: record.agentCode })
    : null;
  const data = esc(JSON.stringify(record));
  const facts = [
    ['Pelanggan', record.customer],
    ['Jenis', types[type]],
    ['Pesanan', order.name],
    ['Spesifikasi', order.spec],
    ['Pembayaran', order.method + ' · ' + (order.paid || 'Menunggu verifikasi')],
    ['Penjual (luar platform)', externalSeller && record.sellerName],
    ['Agen pemeriksa', agent && `${agent.name} (${agent.code} · ${agent.area})`],
    [
      order.venue === 'seller' || type === 'sourcing'
        ? 'Lokasi pertemuan'
        : order.venue === 'store'
          ? 'Lokasi toko'
          : 'Lokasi',
      order.address,
    ],
    ['Pengiriman', order.carrier && order.carrier + ' · ' + order.delivery],
    ['Nomor resi', order.number],
    [
      'Jadwal pertemuan',
      (type === 'inspection' || type === 'sourcing') && (order.eta || 'Belum ditetapkan'),
    ],
    [
      order.purchase ? 'Harga barang' : order.service ? 'Biaya jasa' : 'Harga produk',
      formatRupiah(order.price),
    ],
    ['Ongkir', order.fee && formatRupiah(order.fee)],
    ['Total', formatRupiah(total)],
  ];
  const hasReport = type === 'inspection' || type === 'purchase';
  const reportFile = orderFile(order.id).replace('.html', '-report.html');
  const attrForKey = key => {
    if (key === 'Pembayaran') return ' data-payment';
    if (key === 'Jadwal pertemuan') return ' data-appointment';
    if (key === 'Agen pemeriksa') return ' data-agent-fact';
    if (key === 'Penjual (luar platform)') return ' data-seller-fact';
    if (key === 'Lokasi pertemuan') return ' data-location-fact';
    return '';
  };
  const detail = `<article data-record="${data}" data-order-detail="${order.id}">
 ${renderBreadcrumbs([['Ringkasan', 'index.html'], ['Pesanan kerja', 'order.html', 'class="tc-admin-orders-back"'], [order.id]])}
 <div class="tc-work-title">
 <div class="tc-order-product">${workThumbnail(record)}<div><header><h1>${order.id}</h1>${badge}</header>
 <small data-detail-sub>${order.date} · ${esc(order.name)} · ${formatRupiah(total)}</small></div></div>
 ${printButton}</div>
 ${operatorPanel(record)}
 ${hasReport ? `<a hidden data-report-link class="tc-button tc-button--primary" href="${reportFile}">Tulis laporan</a>` : ''}
 <div class="tc-admin-orders-detail"><section><h2>Rincian pesanan</h2><dl>${facts
   .filter(([, v]) => v)
   .map(([key, v]) => `<div><dt>${key}</dt><dd${attrForKey(key)}>${esc(v)}</dd></div>`)
   .join(
     '',
   )}${!order.service && !order.number ? '<div data-resi hidden><dt>Nomor resi</dt><dd></dd></div>' : ''}</dl></section>
 <section><h2>Riwayat pesanan</h2><ol>${order.progress
   .slice(0, order.step + 1)
   .map(
     ([title, time], i) =>
       `<li><strong>${esc(title)}</strong><small>${i === 0 ? 'Pelanggan' : i === order.step ? record.source : 'Toko Cece'} · ${esc(time)}</small></li>`,
   )
   .join('')}</ol></section></div></article>`;
  const report = hasReport
    ? `<article data-record="${data}" data-order-detail="${order.id}" data-report-page>
  ${renderBreadcrumbs([['Pesanan kerja', 'order.html'], [order.id, orderFile(order.id)], ['Laporan']])}
  <a class="tc-button tc-button--outline" href="${orderFile(order.id)}">← Kembali ke ${order.id}</a>
  <p data-report-status role="status"></p>
  ${inspectionReport(record)}${confirmationDialog(record)}</article>`
    : '';
  return { detail, report, reportFile, record };
}

function renderSessionOrderTemplate() {
  const placeholder = {
    id: 'TC-BARU',
    date: 'Sesi ini',
    name: 'Pesanan layanan baru',
    spec: 'COD di lokasi penjual',
    method: 'Pembayaran online',
    price: 100000,
    fee: 0,
    carrier: 'JNE',
    address: 'Malang Raya',
    number: null,
    delivery: 'Pertemuan di luar platform',
    paid: null,
    type: 'inspection',
    slot: '',
    venue: 'seller',
    category: 'laptop',
    customer: 'Pelanggan',
    sellerName: 'Penjual di luar platform',
    agentCode: 'AG-104',
    status: 'Menunggu verifikasi',
    source: 'Pelanggan',
    sessionTemplate: true,
  };
  const data = esc(JSON.stringify(placeholder));
  const detail = `<article data-record="${data}" data-order-detail="TC-BARU" data-session-order>
 ${renderBreadcrumbs([
   ['Ringkasan', 'index.html'],
   ['Pesanan kerja', 'order.html', 'class="tc-admin-orders-back"'],
   ['Pesanan sesi', '', 'data-crumb-id'],
 ])}
 <div class="tc-work-title">
 <div class="tc-order-product"><span data-order-media></span><div><header><h1 data-detail-id>Pesanan sesi</h1><span class="tc-badge tc-badge--info">Memuat</span></header>
 <small data-detail-sub></small></div></div>
 ${printButton}</div>
 ${operatorPanel(placeholder)}
 <a hidden data-report-link class="tc-button tc-button--primary" href="order-baru-report.html">Tulis laporan</a>
 <div class="tc-admin-orders-detail"><section><h2>Rincian pesanan</h2><dl data-session-facts>
 <div><dt>Pelanggan</dt><dd data-customer-fact>–</dd></div>
 <div><dt>Jenis</dt><dd data-type-fact>–</dd></div>
 <div><dt>Pesanan</dt><dd data-name-fact>–</dd></div>
 <div><dt>Spesifikasi</dt><dd data-spec-fact>–</dd></div>
 <div><dt>Pembayaran</dt><dd data-payment>Menunggu verifikasi</dd></div>
 <div data-seller-row><dt>Penjual (luar platform)</dt><dd data-seller-fact>–</dd></div>
 <div data-agent-row><dt>Agen pemeriksa</dt><dd data-agent-fact>–</dd></div>
 <div><dt>Lokasi pertemuan</dt><dd data-location-fact>–</dd></div>
 <div data-appointment-row><dt>Jadwal pertemuan</dt><dd data-appointment>Belum ditetapkan</dd></div>
 <div data-resi hidden><dt>Nomor resi</dt><dd></dd></div>
 <div><dt>Total</dt><dd data-total-fact>–</dd></div>
 </dl></section>
 <section><h2>Riwayat pesanan</h2><ol><li><strong>Permintaan diterima</strong><small>Pelanggan · Sesi ini</small></li></ol></section></div></article>`;
  const report = `<article data-record="${data}" data-order-detail="TC-BARU" data-report-page data-session-order>
  ${renderBreadcrumbs([['Pesanan kerja', 'order.html'], ['Pesanan', 'order-baru.html', 'data-back-crumb'], ['Laporan']])}
  <a class="tc-button tc-button--outline" data-back-order href="order-baru.html">← Kembali ke pesanan</a>
  <p data-report-status role="status"></p>
  ${inspectionReport(placeholder)}${confirmationDialog(placeholder)}</article>`;
  return {
    id: 'TC-BARU',
    title: 'Pesanan kerja',
    file: 'order-baru.html',
    reportFile: 'order-baru-report.html',
    detail,
    report,
    record: placeholder,
  };
}

export const orderPages = samples.map(order => ({
  id: order.id,
  file: orderFile(order.id),
  ...orderView(order),
}));

export const sessionOrderPage = renderSessionOrderTemplate();

function orderSelect(key, label, options) {
  const id = 'order-' + key;
  return searchSelect({
    id,
    label,
    placeholder: label,
    choiceOnly: true,
    select: `<select class="tc-select" id="${id}" data-${key}>${options}</select>`,
  });
}

export function renderOrders(page) {
  if (page?.reportView) return `<div class="tc-admin-orders" data-orders>${page.report}</div>`;
  if (page) return `<div class="tc-admin-orders" data-orders>${page.detail}${printDialog}</div>`;
  const orders = orderPages;
  return `<div class="tc-admin-orders" data-orders>
 <section id="orders" data-order-list>
 ${renderBreadcrumbs([['Ringkasan', 'index.html'], ['Pesanan kerja']])}
 <header class="tc-image-heading tc-orders-hero">
 <span class="tc-work-identity">Toko Cece <span aria-hidden="true">/</span> <strong data-work-role>Administrator</strong></span>
 <div class="tc-orders-hero-row"><h1>Pesanan kerja</h1><output aria-live="polite">${orders.length} pesanan</output></div>
 <p>Kelola pesanan produk, penugasan agen inspeksi, dan jadwal layanan dari satu antrean kerja.</p>
 </header>
 ${workQueues}
 <div class="tc-work-toolbar"><div class="tc-admin-orders-filters">
 <div><span class="tc-order-search-label">Pencarian<button type="button" data-reset hidden>Atur ulang</button></span>${searchField('Cari pesanan kerja', 'Cari pesanan, jadwal, agen, atau resi').replace('../../assets/', '../../../assets/')}</div>
 ${orderSelect(
   'filter',
   'Filter',
   `<option value="">Semua</option>
 <optgroup label="Jenis"><option value="service">Semua layanan</option>${Object.entries(types)
   .map(([value, label]) => `<option value="${value}">${label}</option>`)
   .join('')}</optgroup>
 <optgroup label="Lokasi inspeksi"><option value="seller">Lokasi penjual</option><option value="store">Toko mitra</option></optgroup>
 <optgroup label="Pembayaran"><option value="true">Lunas</option><option value="false">Belum lunas</option></optgroup><optgroup label="Aktivitas terakhir"><option value="Operator">Operator</option><option value="Otomatis">Otomatis</option><option value="Pelanggan">Pelanggan</option></optgroup>`,
 )}
 ${orderSelect('progress', 'Progres', progressOptions())}
 ${orderSelect('sort', 'Urutkan', `<option value="new">Terbaru</option><option value="schedule">Jadwal terdekat</option><option value="old">Terlama</option><option value="high">Total tertinggi</option><option value="low">Total terendah</option>`)}
 <button type="button" class="tc-button tc-button--outline tc-order-filter-trigger" aria-haspopup="dialog" aria-controls="order-options" aria-expanded="false" aria-label="Filter dan urutkan">
 <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path stroke-width="3" d="M2 7h20M2 17h20"/><g fill="var(--tc-theme-sun-glow)" stroke="none"><circle cx="8" cy="7" r="4"/><circle cx="16" cy="17" r="4"/></g></svg>
 Filter<span hidden></span></button>
 <dialog class="tc-drawer tc-order-filter-drawer" id="order-options" aria-labelledby="order-options-title">
 <div class="tc-dialog-top"><h2 id="order-options-title">Filter dan urutkan</h2><button class="tc-close" aria-label="Tutup" data-dialog-close type="button">×</button></div>
 <div class="tc-order-options"></div>
 <footer><button type="button" class="tc-button tc-button--ghost" data-clear-options>Atur ulang</button>
 <button type="button" class="tc-button tc-button--primary" data-dialog-close data-show-results>Lihat hasil</button></footer>
 </dialog>
 </div>
 ${batchBar}</div>
 <div class="tc-admin-orders-table"><div class="tc-admin-orders-row" aria-hidden="true"><span>Pesanan</span><span>Pesanan / pelanggan</span><span>Status &amp; jadwal</span><span>Total</span><span>Berikutnya</span></div>
 <ul data-order-records="${esc(JSON.stringify(orders.map(({ record, file }) => ({ ...record, file, typeLabel: types[record.type] }))))}"></ul>
 <template data-order-template><li>
 <label class="tc-select-order"><input type="checkbox" data-pick></label>
 <a class="tc-admin-orders-row">
 <span><strong data-number></strong><small data-created></small></span>
 <span class="tc-order-product"><span data-order-media></span><span><strong data-item-title></strong><small data-customer></small></span></span>
 <span><span class="tc-badge"></span><small data-source></small></span>
 <span class="tc-order-total"><strong data-value></strong><small data-paid-label></small></span><span class="tc-work-next" data-task></span>
 </a></li></template>
 <p data-empty hidden><strong>Tidak ada pesanan yang cocok.</strong><br><button type="button" class="tc-button tc-button--ghost">Hapus pencarian dan filter</button></p></div>
 ${floatingPagination('Halaman pesanan', { jump: true })}</section>${printDialog}</div>`;
}
