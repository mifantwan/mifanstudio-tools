import { timeField, timeDialog } from '../ssr/time-field.mjs';
import { escapeHtml as esc } from '../ssr/format.mjs';
import { fromAppointment } from './booking.mjs';
import { calendarField, calendarDialog } from '../ssr/calendar.mjs';
import { searchSelect } from '../ssr/search-select.mjs';
import { queues } from './order-work.mjs';
import {
  AGEN_ROSTER,
  assignAgent,
  isExternalSellerRecord,
  sellerVisitFromRecord,
} from '../services/seller-visit.mjs';

const names = [
  'Rani Putri',
  'Bima Yusuf',
  'Ayu Lestari',
  'Arif Wijaya',
  'Sinta Utami',
  'Adit Nugraha',
  'Citra Dewi',
  'Fajar Saputra',
  'Tari Pratiwi',
  'Nadia Anwar',
  'Dimas Hadi',
  'Farah Sari',
  'Eka Setiawan',
];
export function orderRecord(order, type) {
  const { id, date, name, spec, method, price, fee, carrier, address, number, delivery, paid } =
    order;
  const customer = names[Number(id.slice(3)) % names.length];
  const status = order.progress[order.step][0];
  const source = !order.step
    ? 'Pelanggan'
    : ['Pembayaran diterima', 'Dalam pengiriman', 'Paket diterima', 'Menunggu verifikasi'].includes(
          status,
        )
      ? 'Otomatis'
      : 'Operator';
  const externalSeller = isExternalSellerRecord({ type, venue: order.venue });
  const base = {
    id,
    date,
    name,
    spec,
    method,
    price,
    fee,
    carrier,
    address,
    number,
    delivery,
    paid,
    type,
    slot: type === 'inspection' ? fromAppointment(order.eta) : '',
    venue: order.venue,
    category: order.category,
    customer,
    status,
    source,
  };
  if (externalSeller) {
    const visit = sellerVisitFromRecord(base);
    base.agentCode = order.agentCode || assignAgent({ id, address }).code;
    base.sellerName = visit.sellerName;
  }
  return base;
}

const queueNav = items =>
  `<nav class="tc-work-queues" aria-label="Antrean pesanan kerja">${items.map(([key, label]) => `<button type="button" data-queue="${key}" aria-pressed="${key === 'all'}">${label} <span></span></button>`).join('')}</nav>`;

export const workQueues = queueNav(queues);

export const printButton = `<button class="tc-button tc-button--outline" data-documents type="button"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="3" fill="currentColor" fill-opacity=".15"/><path d="M6 7V2h12v5M6 14h12v8H6z" fill="var(--tc-surface)"/><circle cx="17.5" cy="10.5" r="1.4" fill="var(--tc-theme-sun-core)" stroke="none"/></svg>Cetak</button>`;

export const batchBar = `<div class="tc-work-batch">
<label><input type="checkbox" data-select-page><span>Pilih halaman ini</span></label>
<button type="button" class="tc-button tc-button--ghost" data-clear-batch hidden>Batal</button>
${printButton}</div>`;

export const printDialog = `<dialog class="tc-dialog tc-work-dialog" aria-labelledby="print-heading" data-print-dialog>
<div class="tc-dialog-top"><h2 id="print-heading">Cetak dokumen</h2><button type="button" class="tc-close" aria-label="Tutup" data-close>×</button></div>
<div class="tc-work-body"><fieldset><legend>Pilih dokumen</legend>
<label><input type="radio" name="doc" value="invoice" checked>Faktur</label>
<label><input type="radio" name="doc" value="tracking">Resi</label>
<label><input type="radio" name="doc" value="pack">Slip kemas</label></fieldset>
<p role="status" data-print-summary></p><div data-doc-preview></div></div>
<footer><button type="button" class="tc-button tc-button--ghost" data-close>Batal</button><button type="button" class="tc-button tc-button--primary" data-print-now>Cetak</button></footer></dialog>`;

function agentSelect(selectedCode = '') {
  const options = AGEN_ROSTER.map(
    agent =>
      `<option value="${esc(agent.code)}"${agent.code === selectedCode ? ' selected' : ''}>${esc(agent.name)} (${esc(agent.code)} · ${esc(agent.area)})</option>`,
  ).join('');
  return searchSelect({
    id: 'booking-agent',
    label: 'Agen pemeriksa',
    placeholder: 'Pilih agen pemeriksa',
    choiceOnly: true,
    select: `<select class="tc-select" id="booking-agent" data-booking-agent>${options}</select>`,
  });
}

export function operatorPanel(record) {
  const schedulable =
    record.sessionTemplate || record.type === 'inspection' || record.type === 'sourcing';
  const externalSeller = record.sessionTemplate || isExternalSellerRecord(record);
  return `<section class="tc-order-actions">
 <div class="tc-work-title"><h2>Tindakan berikutnya</h2><span data-source></span></div>
 <p data-reason></p>
 <div data-review hidden><strong data-request></strong><p data-advice></p>
 <button class="tc-button tc-button--outline" data-resolve type="button">Selesai ditinjau</button></div>
 <form data-tracking-form hidden><label>Nomor resi <span data-carrier-name>${esc(record.carrier || 'Kurir')}</span><input required maxlength="40" pattern="[A-Za-z0-9\\-]{6,40}" title="Gunakan 6–40 huruf, angka, atau tanda hubung" placeholder="Masukkan nomor dari kurir" autocomplete="off"></label><button class="tc-button tc-button--outline" type="submit"><img class="tc-icon" width="18" height="18" alt="" src="../../../assets/images/icons/box.svg"><span>Simpan resi</span></button></form>
 ${
   schedulable
     ? `<div hidden data-schedule>
 ${
   externalSeller
     ? `<div class="tc-schedule-seller" data-seller-fields>
 ${agentSelect(record.agentCode)}
 <label>Penjual (luar platform)<input type="text" data-seller-name maxlength="80" value="${esc(record.sellerName || '')}" placeholder="Nama penjual atau pemilik unit"></label>
 <label>Lokasi pertemuan<input type="text" data-seller-location maxlength="160" value="${esc(record.address || '')}" placeholder="Alamat atau titik temu dengan penjual"></label>
 </div>`
     : ''
 }
 <div class="tc-schedule-slot">
 ${calendarField('booking-day', 'Tanggal pertemuan', 'data-booking-day')}
 ${timeField()}
 <button type="button" class="tc-button tc-button--outline" data-reschedule>Simpan jadwal</button>
 </div>
 <p data-schedule-hint></p>
 </div>${calendarDialog()}${timeDialog()}`
     : ''
 }
 <div class="tc-work-buttons"><button type="button" class="tc-button tc-button--primary" data-advance hidden></button>
 <button type="button" class="tc-button tc-button--outline" data-undo hidden>Urungkan tindakan</button>
 <button type="button" class="tc-button tc-button--outline" data-note-toggle aria-expanded="false" aria-controls="order-note">Catatan internal</button></div>
 <form hidden id="order-note"><label>Catatan internal<textarea rows="3" maxlength="500" placeholder="Tambahkan catatan untuk tim"></textarea></label>
 <button class="tc-button"><img class="tc-icon" width="18" height="18" alt="" src="../../../assets/images/icons/document.svg"><span>Simpan catatan</span></button></form>
 <output role="status"></output>
 <details data-event-panel><summary>Uji pemicu pelanggan</summary><p>Contoh untuk pratinjau lokal. Permintaan baru akan menahan pemrosesan sampai ditinjau operator.</p>
 <button type="button" class="tc-button tc-button--outline" data-trigger></button></details>
 </section>
 ${externalSeller ? '<section data-seller-handoff hidden></section>' : ''}
 ${confirmationDialog(record)}`;
}

export function confirmationDialog(record) {
  return `<dialog class="tc-dialog tc-work-dialog" data-check aria-labelledby="check-title">
 <div class="tc-dialog-top"><h2 id="check-title">Periksa tindakan</h2><button class="tc-close" type="button" data-close aria-label="Tutup">×</button></div>
 <div class="tc-work-body"><strong data-check-order>${esc(record.id)} · ${esc(record.customer)}</strong><p data-check-text></p><p data-check-impact></p></div>
 <footer><button type="button" data-close class="tc-button tc-button--ghost">Batal</button><button class="tc-button tc-button--primary" type="button" data-confirm></button></footer></dialog>`;
}
