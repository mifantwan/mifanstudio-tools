import { floatingPagination } from '../ssr/pagination.mjs';
import { searchSelect } from '../ssr/search-select.mjs';
import { calendarField, calendarDialog } from '../ssr/calendar.mjs';
import { orderPages } from './orders.mjs';
import { samples } from '../accounts/order-samples.mjs';
import { escapeHtml, renderBreadcrumbs } from '../ssr/format.mjs';
import { searchField } from '../ssr/search-field.mjs';

export function paymentLedger() {
  // The preview has a single account with three work roles. Explicit assignments
  // keep other operators' jobs out of its earnings, even on the regional dashboard.
  const assigned = {
    agen: orderPages
      .filter(({ record }) => record.venue === 'seller' && record.category === 'laptop')
      .map(({ record }) => record.id),
    mitra: [
      'TC-1029',
      'TC-1025',
      'TC-1021',
      'TC-1017',
      'TC-1013',
      'TC-1009',
      'TC-1005',
      'TC-997',
      'TC-993',
      'TC-989',
    ],
    partner: ['TC-1041', 'TC-1033', 'TC-1013', 'TC-1005'],
  };
  const work = orderPages
    .filter(o => o.record.type === 'inspection')
    .map(({ record, file }) => {
      const { id, price, name, paid, date } = record;
      return {
        id,
        price,
        name,
        paid,
        date,
        file,
        agentCode: record.agentCode,
        type: record.type,
        venue: record.venue,
        category: record.category,
        roles: Object.keys(assigned).filter(role => assigned[role].includes(id)),
      };
    });
  const personal = samples
    .filter(o => o.paid)
    .map(({ id, name, price, fee, paid, method, service }) => ({
      id,
      name,
      amount: price + fee,
      kind: service ? 'service' : 'product',
      time: paid,
      method,
    }));
  return escapeHtml(JSON.stringify({ work, personal }));
}
export function payments(personal = false) {
  const title = personal ? 'Pembayaran pribadi' : 'Laporan pembayaran';
  return `<section class="tc-member-overview tc-payments" data-payments data-ledger="${paymentLedger()}">
 ${renderBreadcrumbs([
   ['Ringkasan', 'index.html'],
   personal ? ['Belanja pribadi', 'buyer.html'] : ['Pembayaran', 'payments.html'],
   [title, '', 'data-payment-crumb'],
 ])}
 <header class="tc-image-heading">
 <span class="tc-work-identity">Pembayaran / <strong data-work-role>${personal ? 'Partner Wilayah' : ''}</strong></span>
 <h1>${title}</h1>
 <p data-scope-note></p></header>
 <div class="tc-payment-totals" aria-label="Total sesuai filter">
 <span data-income>Diterima<strong></strong></span>
 <span data-estimate>Estimasi belum cair<strong></strong></span>
 <span data-expense hidden>Total belanja lunas<strong></strong></span>
 </div>
 <section class="tc-ledger" aria-labelledby="transactions">
 <div class="tc-member-heading"><h2 id="transactions">Riwayat transaksi</h2>
 <button class="tc-button tc-button--outline" data-export>Unduh CSV</button></div>
 <div class="tc-money-filters">
 ${searchField('Cari pembayaran', 'Cari transaksi').replace('../../assets/', '../../../assets/')}
 <button class="tc-button tc-button--outline" type="button" aria-expanded="false" aria-controls="money-options" data-money-expand>Filter</button>
 <div id="money-options" class="tc-money-options">
 ${calendarField('payments-start', 'Dari', 'data-from')}${calendarField('payments-end', 'Sampai', 'data-to')}
 ${searchSelect({ id: 'payment-sort', label: 'Urutkan', placeholder: 'Terbaru', choiceOnly: true, select: '<select id="payment-sort"><option value="new">Terbaru</option><option value="old">Terlama</option><option value="high">Terbesar</option><option value="low">Terkecil</option></select>' })}
 <button class="tc-button tc-button--ghost" data-clear>Atur ulang</button></div></div>
 <div class="tc-work-queues" role="group" aria-label="Filter transaksi" data-money-kinds></div>
 <output tabindex="-1" aria-live="polite" data-money-count></output>
 <div class="tc-work-list" data-money-list></div>
 ${floatingPagination('Halaman transaksi', { jump: true })}
 <template><div class="tc-payment-row"><a class="tc-work-link"><span><strong></strong><small></small></span><span class="tc-badge"></span><b></b></a><button class="tc-button tc-button--outline" data-receive hidden>Catat penerimaan</button></div></template>
 </section>
 <small>Pratinjau · Catatan penerimaan disimpan di tab ini dan tidak memindahkan dana. Pembayaran tertunda, gagal atau dibatalkan tidak dihitung.</small>
 <dialog class="tc-dialog tc-work-dialog" aria-labelledby="receive-title">
 <div class="tc-dialog-top"><h2 id="receive-title">Catat penerimaan</h2><button class="tc-close" type="button" data-dialog-close aria-label="Tutup">×</button></div>
 <form><div class="tc-work-body"><p data-confirm-income></p>
 ${calendarField('payment-received', 'Tanggal diterima', 'name="received" required')}
 <label>Referensi pembayaran<input name="reference" maxlength="60" required pattern=".*\\S.*" autocomplete="off"></label>
 <small>DOKU (simulasi) · Bank Contoh · DEMO-0000-1234-5678. Setelah menyimpan, unggah bukti penerimaan di riwayat transaksi.</small>
 <output role="status"></output></div>
 <footer><button class="tc-button tc-button--outline" type="button" data-dialog-close>Batal</button><button class="tc-button tc-button--primary"><img class="tc-icon" width="18" height="18" alt="" src="../../../assets/images/icons/payment.svg"><span>Simpan catatan</span></button></footer></form>
 </dialog>
 ${calendarDialog()}
 </section>`;
}
