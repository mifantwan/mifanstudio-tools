export function timeField() {
  return `<div class="tc-date-field"><label for="booking-time">Jam (WIB)</label>
 <input id="booking-time" type="time" data-booking-time name="timing">
 <button id="booking-time-trigger" data-time-trigger type="button" hidden aria-haspopup="dialog" aria-expanded="false"><span>Pilih jam</span>
 <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" fill-opacity=".12"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M12 6v6l4 2.5"/><circle cx="12" cy="12" r="2" fill="var(--tc-theme-sun-core)" stroke="none"/></svg></button></div>`;
}
export function timeDialog() {
  return `<dialog class="tc-dialog tc-time" id="meeting-time" aria-labelledby="time-title">
 <div class="tc-dialog-top"><h2 id="time-title">Jam pertemuan</h2><button type="button" class="tc-close" data-time-close aria-label="Tutup">×</button></div>
 <div class="tc-clock-body"><strong aria-live="polite" data-clock></strong>
 <div class="tc-clock-columns">${['Jam', 'Menit'].map(label => `<div><b>${label}</b><div role="listbox" tabindex="0" aria-label="${label}"></div></div>`).join('')}</div>
 <small>Format 24 jam · Waktu Indonesia Barat</small></div>
 <footer><button type="button" class="tc-button tc-button--ghost" data-time-close>Batal</button><button type="button" class="tc-button tc-button--primary" data-time-apply>Terapkan</button></footer></dialog>`;
}
