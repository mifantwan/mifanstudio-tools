import { floatingPagination } from '../ssr/pagination.mjs';
import { orderThumbnail as thumbnail } from '../ssr/order-thumbnail.mjs';
import { searchField } from '../ssr/search-field.mjs';
import { account, page } from './components.mjs';
import { escapeHtml as esc, formatRupiah as money } from '../ssr/format.mjs';
import { samples, recent } from './order-samples.mjs';
import { orderRecord } from '../administrator/order-tools.mjs';
import { workflows } from '../administrator/order-actions.mjs';

const icon = name => `<img class="tc-icon" src="../../assets/images/icons/${name}.svg" alt="">`;
const path = (o, tab) => 'user/orders/' + (o.recent ? 'recent' : o.id.toLowerCase()) + '/' + tab;
const tabs = { details: 'Detail pesanan', payment: 'Status pembayaran', tracking: 'Pelacakan' };
const label = (o, tab) => (tab === 'tracking' && o.service ? 'Progres layanan' : tabs[tab]);
const state = o => o.progress[o.step][0];
const badgeTone = o => (!o.paid ? 'warning' : o.step >= o.progress.length - 1 ? 'success' : 'info');
const badge = o => `<span class="tc-badge tc-badge--${badgeTone(o)}">${state(o)}</span>`;
const number = o => `<span data-order-id>${o.id}</span>`;
const name = o => `<strong data-order-name title="${o.name}">${o.name}</strong>`;
const anchors = (o, current) =>
  Object.keys(tabs)
    .map(tab => {
      const short = {
        details: 'Detail',
        payment: 'Pembayaran',
        tracking: o.service ? 'Progres' : 'Lacak',
      }[tab];
      return `<a href="${account(path(o, tab))}" data-order-tab="${tab}" aria-label="${label(o, tab)}"${tab === current ? ' aria-current="page"' : ''}>${icon({ details: 'document', payment: 'payment', tracking: 'pin' }[tab])}<span>${short}</span></a>`;
    })
    .join('');

function row(o) {
  const price = o.recent ? '' : money(o.price + o.fee);
  const status = o.paid ? 'Lunas' : 'Belum lunas';
  return `<article class="tc-member-order" data-kind="${(o.service ? 'service' : 'product') + (o.paid ? '' : ' payment')}" ${o.recent ? 'data-recent-order hidden' : ''}>
  <a class="tc-order-link" href="${account(path(o, 'details'))}">
   ${thumbnail(o)}
   <span class="tc-order-name">${name(o)}<small>${number(o)}<span data-order-date>${o.date ? ' · ' + o.date : ''}</span></small></span>
   <span class="tc-order-cost"><b data-order-amount>${price}</b><small data-order-payment>${o.recent ? '' : status}</small></span>
   ${badge(o)}${icon('right')}
  </a>
 </article>`;
}

export function customerOverview(history = false) {
  return `<section class="tc-member-activity" ${history ? 'data-order-history' : ''}>
 ${
   history
     ? `<search class="tc-order-tools" data-order-tools aria-label="Pesanan dan layanan" hidden>
 ${searchField('Cari pesanan dan layanan', 'Cari nama atau nomor pesanan')}
 <div role="group" aria-label="Filter pesanan">${[
   ['all', 'Semua'],
   ['product', 'Produk'],
   ['service', 'Layanan'],
   ['payment', 'Belum lunas'],
   ['cancelled', 'Dibatalkan'],
 ]
   .map(
     ([key, text]) =>
       `<button type="button" data-order-filter="${key}"${key === 'cancelled' ? ' hidden' : ''} aria-pressed="${key === 'all'}">${text}</button>`,
   )
   .join('')}</div>
 <output tabindex="-1" class="tc-order-count" aria-live="polite" aria-atomic="true"></output></search>`
     : `<div class="tc-member-heading"><h2>Pesanan dan layanan</h2><a href="${account('user/orders')}">Semua pesanan →</a></div>`
 }
 <div data-order-rows>${row(recent)}${samples
   .slice(0, history ? samples.length : 2)
   .map(row)
   .join('')}</div>
 ${
   history
     ? `<div data-order-empty hidden><p>Tidak ada pesanan yang cocok.</p><button type="button" class="tc-button" data-reset-orders>Atur ulang pencarian dan filter</button></div>
 ${floatingPagination('Halaman riwayat pesanan', { jump: true })}
 <details class="tc-order-help-links"><summary>${icon('chat')} Bantuan pesanan</summary><nav class="tc-shop-actions" aria-label="Bantuan pesanan">
 ${[
   ['tracking', 'Lacak pesanan lain'],
   ['support/subscriptions', 'Kelola langganan'],
   ['support/returns', 'Retur dan penukaran'],
   ['support/warranty', 'Klaim garansi'],
 ]
   .map(([url, text]) => `<a href="${page(url + '.html')}">${text} →</a>`)
   .join('')}
 </nav></details>`
     : ''
 }
 </section>`;
}
function facts(entries) {
  return `<dl class="tc-account-summary">${entries
    .filter(([, v]) => v)
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join('')}</dl>`;
}
const help = (slug, text) =>
  `<a class="tc-order-help" href="${page(slug + '.html')}">${text} →</a>`;
function sampleSellerBlock(o) {
  if (!(o.service && o.venue === 'seller') && !o.sourcing) return '';
  const type = o.sourcing ? 'sourcing' : 'inspection';
  const record = { ...orderRecord(o, type), workflowSteps: workflows[o.id] || [] };
  return `<div data-seller-handoff data-sample-visit="${esc(JSON.stringify(record))}" data-store="../pages/" hidden></div>`;
}
function details(o) {
  return `<h2>Rincian ${o.service ? 'layanan' : 'produk'}</h2>
 ${facts([
   ['Pilihan', o.spec],
   ['Jumlah', '1 × ' + money(o.price)],
   ['Ongkos kirim', o.fee ? money(o.fee) : ''],
   ['Total', money(o.price + o.fee)],
 ])}
 <h2>${o.sourcing ? 'Kebutuhan pencarian' : o.service ? 'Pertemuan' : 'Pengiriman'}</h2>
 ${facts([
   ['Anggaran perangkat', o.sourcing ? 'Maks. Rp 7.000.000' : null],
   ['Lokasi', o.address],
   ['Metode', o.delivery],
   [o.service ? 'Jadwal' : o.step === 3 ? 'Diterima' : 'Estimasi tiba', o.eta],
 ])}
 ${sampleSellerBlock(o)}
 ${o.sourcing ? 'Harga perangkat dibayar terpisah dari jasa pencarian.' : o.service ? help('support/cod', 'Persiapan sebelum COD') : o.step === 3 ? help('products/logitech-m331', 'Beli lagi') : help('support/warranty', 'Ketentuan garansi')}`;
}
function payment(o) {
  return `<h2>${o.paid ? 'Lunas' : 'Menunggu verifikasi'}</h2>
 <p>${o.paid ? 'Pembayaran sudah diterima.' : 'Pencarian dimulai setelah pembayaran terverifikasi. Jika sudah transfer, tunggu konfirmasi dan jangan membayar dua kali.'}</p>
 ${facts([
   ['Metode', 'DOKU (simulasi) · ' + o.method],
   ['Diterima pada', o.paid],
   ['Total', money(o.price + o.fee)],
   ['Pembayaran terverifikasi', money(o.paid ? o.price + o.fee : 0)],
   [o.paid ? 'Sisa tagihan' : 'Menunggu verifikasi', money(o.paid ? 0 : o.price + o.fee)],
 ])}
 ${help('support/payment', 'Bantuan pembayaran')}`;
}
function timeline(o) {
  return `<ol class="tc-order-timeline">${o.progress.map(([event, time], i) => `<li${i === o.step ? ' aria-current="step"' : i < o.step ? ' class="tc-order-done"' : ''}><strong>${event}</strong><small>${time}</small></li>`).join('')}</ol>`;
}
function tracking(o) {
  if (o.sourcing)
    return `<h2>Tahap pencarian</h2>${sampleSellerBlock(o)}${timeline(o)}<a class="tc-order-help" href="${account(path(o, 'payment'))}">Cek status pembayaran →</a>`;
  return `<h2>${o.service ? 'Jadwal inspeksi' : 'Informasi pengiriman'}</h2>
 ${facts([
   ['Kurir', o.carrier],
   ['Nomor resi', o.number],
   [o.service ? 'Lokasi' : 'Tujuan', o.address],
   [o.service ? 'Waktu' : o.step === 3 ? 'Diterima' : 'Estimasi tiba', o.eta],
 ])}
 ${sampleSellerBlock(o)}
 ${timeline(o)}
 ${o.service ? help('support/contact', 'Hubungi tim layanan') : help('support/delivery', 'Bantuan pengiriman')}`;
}
function recentView(tab, o) {
  return `<h2 data-recent-heading>${{ details: 'Rincian pesanan', payment: 'Status pembayaran', tracking: 'Status pesanan' }[tab]}</h2>
 <dl class="tc-account-summary" data-recent-info><dt>Nomor pesanan</dt><dd>${o.id}</dd></dl>
 ${tab !== 'payment' ? '<div data-seller-handoff hidden></div>' : ''}
 ${tab === 'tracking' ? '<div data-recent-progress></div>' : ''}
 ${tab === 'payment' ? help('support/payment', 'Bantuan pembayaran') : help('support/contact', 'Hubungi tim Toko Cece')}`;
}
const views = { details, payment, tracking };
function screen(o, tab) {
  const title = label(o, tab);
  const dynamic = o.recent || !o.paid;
  const content = `<section class="tc-order-view"${!o.recent && !o.paid ? ` data-sample-id="${o.id}"` : ''}${dynamic ? ` data-recent-view="${tab}" data-store="../pages/"` : ''}>
 <a href="${account('user/orders')}">← Pesanan dan layanan</a>
 <div class="tc-order-heading">${thumbnail(o)}<div class="tc-order-name">${name(o)}<small>${number(o)}${o.date ? ' · ' + o.date : ''}</small></div>${badge(o)}</div>
 <nav class="tc-order-tabs" aria-label="Informasi pesanan">${anchors(o, tab)}</nav>
 ${dynamic ? recentView(tab, o) : views[tab](o)}
 ${!dynamic && tab === 'details' ? help(o.step === o.progress.length - 1 ? 'support/returns' : 'support/orders', o.step === o.progress.length - 1 ? 'Retur atau tukar barang' : 'Ajukan perubahan pesanan').replace('.html"', '.html?order=' + o.id + '"') : ''}
 </section>`;
  return [title, '', content];
}
export const orderPages = Object.fromEntries(
  [...samples, recent].flatMap(o => Object.keys(tabs).map(tab => [path(o, tab), screen(o, tab)])),
);
