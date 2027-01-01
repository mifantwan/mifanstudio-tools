import { escapeHtml } from './format.mjs';

const symbol = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="2" y="5" width="20" height="17" rx="4" fill="currentColor" fill-opacity=".12"/><path d="M7 2v5m10-5v5M3 10h18M7 15h2m-2 3h2"/><path stroke="var(--tc-theme-sun-core)" stroke-width="2.5" stroke-linejoin="round" d="m13 16 2 2 4-5"/></svg>`;

export function calendarField(id, label, attrs) {
  return `<div class="tc-date-field"><label for="${id}">${escapeHtml(label)}</label>
 <input id="${id}" type="date" ${attrs}>
 <button type="button" hidden id="${id}-trigger" aria-haspopup="dialog" aria-expanded="false"><span></span>${symbol}</button></div>`;
}
export function calendarDialog() {
  return `<dialog class="tc-dialog tc-calendar" id="payment-calendar" aria-labelledby="calendar-heading">
 <header class="tc-dialog-top"><h2 id="calendar-heading">Pilih tanggal</h2><button class="tc-close" type="button" aria-label="Tutup kalender" data-dismiss>×</button></header>
 <div class="tc-calendar-content">
 <div class="tc-date-range" data-range><button type="button" data-bound="0">Dari<strong></strong></button><button type="button" data-bound="1">Sampai<strong></strong></button></div>
 <div class="tc-calendar-month">
 <button type="button" data-move="-1" aria-label="Bulan sebelumnya">‹</button>
 <button type="button" data-period aria-live="polite"></button>
 <button type="button" data-move="1" aria-label="Bulan berikutnya">›</button>
 </div>
 <div class="tc-weekdays" aria-hidden="true">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<span>${d}</span>`).join('')}</div>
 <div class="tc-calendar-grid" role="group" aria-label="Pilih hari"></div>
 <div class="tc-calendar-shortcuts">
 <button type="button" data-preset="today">Hari ini</button>
 <button type="button" data-preset="week">7 hari terakhir</button>
 <button type="button" data-preset="month">Bulan ini</button></div>
 </div>
 <footer><button type="button" class="tc-button tc-button--ghost" data-reset-date>Kosongkan</button><button type="button" class="tc-button tc-button--primary" data-apply-date>Terapkan</button></footer>
 </dialog>`;
}
