import { paymentLedger } from './payments.mjs';
import { searchSelect } from '../ssr/search-select.mjs';
import { escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';
import { orderPages } from './orders.mjs';

export const icon = name =>
  `<img class="tc-icon" src="../../../assets/images/icons/${name}.svg" alt="">`;
export function workLink(url, image, title, note, attrs = '') {
  return `<a class="tc-work-link" href="${url}" ${attrs}>${icon(image)}<span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(note)}</small></span>${icon('right')}</a>`;
}
export function overview() {
  return `<div class="tc-member-overview tc-work-home" data-inspection-home>
 ${renderBreadcrumbs([
   ['Dasbor', 'index.html'],
   ['Ringkasan', '', 'data-overview-crumb'],
 ])}
 <div class="tc-work-grid">
 <div data-preview-staff hidden>${searchSelect({ id: 'preview-operator', label: 'Pratinjau petugas', choiceOnly: true, placeholder: 'Pilih petugas', select: '<select id="preview-operator"></select>' })}</div>
 <header class="tc-image-heading">
 <span class="tc-work-identity">Toko Cece <span aria-hidden="true">/</span> <strong data-work-role>Administrator</strong></span>
 <h1>Ringkasan pesanan</h1>
 <p data-summary></p>
 <a class="tc-button tc-button--primary" href="order.html?queue=all">Pesanan kerja ${icon('arrow')}</a>
 </header>
${workPanels()}</div></div>`;
}

export function partnerPanels() {
  return `<template data-partner-panels>
  <section class="tc-work-tile" id="layanan-toko">
    <div class="tc-member-heading"><h2>Layanan toko</h2><a href="../administrator/order.html">Pesanan kerja →</a></div>
    <p data-summary></p>
  </section>
  ${workPanels('../administrator/')}</template>`;
}
function workPanels(prefix = '') {
  const counters = [
    ['review', 'Perlu ditinjau', 'payment'],
    ['report', 'Menunggu laporan', 'document'],
    ['service', prefix ? 'Tugas toko aktif' : 'Layanan aktif', 'shield'],
    ['done', 'Selesai', 'box'],
  ];
  const records = orderPages.map(({ record, file, reportFile }) => ({
    ...record,
    file,
    reportFile,
  }));
  return `<nav class="tc-work-counts" aria-label="Antrean pesanan">${counters.map(([key, title, image]) => `<a href="${prefix}order.html?${key === 'service' ? 'type=service' : 'queue=' + key}"><strong data-count="${key}">–</strong>${icon(image)}<span>${title}</span></a>`).join('')}</nav>
 <section class="tc-work-tile tc-agen-readiness" data-agen-readiness hidden aria-label="Kesiapan operasional Agen"></section>
 <section class="tc-work-tile tc-role-offer-tile" data-role-offer hidden aria-label="Penawaran tingkatkan peran"></section>
 <section class="tc-monthly" data-monthly="${paymentLedger()}" aria-labelledby="monthly-title">
  <div class="tc-member-heading">
   <h2 id="monthly-title">${prefix ? 'Laporan bulanan pribadi' : 'Laporan bulanan'}</h2>
   <div class="tc-month-nav">
    <button type="button" class="tc-button tc-button--outline" data-month-prev aria-label="Bulan sebelumnya">‹</button>
    <strong data-month-label aria-live="polite"></strong>
    <button type="button" class="tc-button tc-button--outline" data-month-next aria-label="Bulan berikutnya">›</button>
   </div>
  </div>
  <dl class="tc-month-totals">
   <div><dt><i></i>Uang masuk</dt><dd data-in></dd></div>
   <div><dt><i></i>Uang keluar</dt><dd data-out></dd></div>
   <div><dt>Selisih</dt><dd data-net></dd></div>
  </dl>
  <div class="tc-month-plot" data-plot role="group" aria-label="Arus kas per rentang tanggal"></div>
  <p data-empty-month hidden>Belum ada transaksi pada bulan ini.</p>
  <div class="tc-month-footer"><div><output data-week-summary></output><p data-month-note></p></div>
  <button class="tc-button tc-button--outline" type="button" data-month-export>Unduh CSV</button></div>
 </section>
 <section class="tc-work-tile tc-work-priorities"><div class="tc-member-heading"><h2>${prefix ? 'Tugas toko' : 'Perlu tindakan'}</h2><a href="${prefix}order.html?queue=active">Lihat semua →</a></div>
 <div class="tc-work-list" data-priorities data-records="${escapeHtml(JSON.stringify(records))}"></div>
 <template data-task-template><a class="tc-work-link">
 <span data-order-media></span><span><strong></strong><small></small></span><span class="tc-badge"></span>${icon('right')}</a></template>
 </section>
 <section class="tc-work-tile tc-work-shortcuts"><div class="tc-member-heading"><h2>Akses cepat</h2></div>
 <nav class="tc-work-list" aria-label="Akses cepat">
 ${workLink(prefix + 'order.html?queue=unscheduled', 'clock', 'Jadwal layanan', 'Atur jadwal dan kunjungan hari ini', 'data-bookings')}
 ${workLink(prefix + 'order.html?type=inspection', 'shield', 'Inspeksi', 'Pemeriksaan dan laporan', 'data-inspections')}
 ${workLink(prefix + 'order.html?type=purchase', 'cart', 'Titip beli', 'Pembelian dan serah terima', 'data-purchase-link')}
 ${workLink(prefix + 'order.html?type=sourcing', 'search', 'Titip cari', 'Pencarian perangkat', 'data-wide-role')}
 ${workLink(prefix + 'payments.html', 'payment', 'Laporan pembayaran', 'Uang masuk dan keluar')}
 </nav></section>
 <section class="tc-work-tile tc-work-shopping"><div class="tc-member-heading"><h2>Belanja pribadi</h2><a href="../index.html">Lihat toko →</a></div>
 <nav class="tc-work-personal" aria-label="Belanja pribadi">
 ${workLink('../collection/index.html', 'box', 'Beli produk', 'Jelajahi katalog')}
 ${workLink('../services/index.html', 'shield', 'Pesan layanan', 'Inspeksi, titip cari dan rakit PC')}
 ${workLink(prefix + 'personal.html', 'cart', 'Riwayat belanja', 'Pembelian dan layanan pribadi', 'data-cart-graphic')}
 </nav></section>`;
}
