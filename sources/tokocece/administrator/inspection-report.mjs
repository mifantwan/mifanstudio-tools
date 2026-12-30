import { inspectionChecks } from './inspection-checks.mjs';
import { escapeHtml as esc, formatRupiah } from '../ssr/format.mjs';
import { searchSelect } from '../ssr/search-select.mjs';

function resultSelect(label, index) {
  const id = 'inspection-status-' + index;
  return searchSelect({
    id,
    label: 'Hasil ' + label,
    placeholder: 'Pilih hasil',
    choiceOnly: true,
    select: `<select class="tc-select" id="${id}" required name="status${index}">
    <option value="">Pilih hasil</option><option>Tidak ditemukan masalah</option><option>Perlu perhatian</option><option>Belum diuji</option>
   </select>`,
  });
}

export function inspectionReport(record) {
  const purchase = record.type === 'purchase';
  const { title, checks } = purchase
    ? { title: 'Titip beli', checks: [] }
    : inspectionChecks(record.category);
  const steps = ['Perangkat', ...checks.map(([part]) => part), 'Ringkasan'];
  const heading = purchase ? 'Laporan titip beli' : 'Inspeksi · ' + title;
  return `<section class="tc-report" data-report hidden>
 <h1>${heading}</h1>
 <p data-recipient></p>
 <p>${esc(record.name)} · ${purchase ? formatRupiah(record.price) : record.venue === 'seller' ? 'COD di lokasi penjual' : 'Di toko mitra'}</p>
 <form autocomplete="off">
 ${
   purchase
     ? `<p>Cocokkan barang dan harga dengan persetujuan pelanggan sebelum mengirim laporan.</p>
 <label>Barang yang dibeli<input required name="device" maxlength="90" placeholder="Merek dan model barang"></label>
 <label>Referensi pembelian<input required name="receipt" maxlength="90" placeholder="Nomor bukti pembelian"></label>
 <label>Rincian pembelian<textarea required name="summary" maxlength="300" rows="2" placeholder="Kondisi, kelengkapan dan garansi"></textarea></label>
 <label>Serah terima<textarea required name="advice" maxlength="240" rows="2" placeholder="Waktu dan cara serah terima"></textarea></label>`
     : `
 <nav class="tc-inspection-parts" aria-label="Bagian inspeksi">${steps.map((part, i) => `<a href="?part=${i + 1}">${i + 1}. ${part}</a>`).join('')}</nav>
 <small data-progress></small>
 <div data-part tabindex="-1">
 <p>Semua hasil akan dibaca pelanggan. Catat yang kamu lihat dan jelaskan dampak setiap masalah.</p>
 <label>Perangkat yang diperiksa<input required maxlength="90" name="device" placeholder="Merek dan model perangkat"></label>
 </div>
 ${checks
   .map(
     ([label, hint], i) => `
 <fieldset data-part tabindex="-1"><legend>${label}</legend>
 <small>${hint}</small>
 ${resultSelect(label, i)}
 <label>Temuan atau alasan<input maxlength="180" name="note${i}" placeholder="Opsional jika normal"></label>
 </fieldset>`,
   )
   .join('')}
 <div data-part tabindex="-1">
 <label>Ringkasan untuk pelanggan<textarea required name="summary" maxlength="300" rows="2" placeholder="Temuan penting dan dampaknya bagi pelanggan"></textarea></label>
 <label>Langkah berikutnya<textarea required name="advice" maxlength="240" rows="2" placeholder="Apa yang sebaiknya dilakukan pelanggan?"></textarea></label>
 </div>
 <button type="button" class="tc-button tc-button--outline" data-previous>Sebelumnya</button>`
 }
 <small data-draft></small>
 <button class="tc-button tc-button--primary" type="submit">Pratinjau laporan</button>
 </form>
 <div data-preview hidden>
 <div tabindex="-1" data-message></div>
 <p>Periksa nama dan nomor pesanan. Pilih kontak pelanggan yang sesuai di aplikasi pesan, lalu tekan Kirim di sana.</p>
 <div class="tc-report-buttons">
 <button class="tc-button tc-button--outline" data-edit>Ubah laporan</button>
 <button class="tc-button tc-button--primary" data-share>Bagikan laporan</button>
 <a class="tc-button tc-button--outline" data-whatsapp target="_blank" rel="noopener noreferrer">WhatsApp</a>
 <a class="tc-button tc-button--outline" data-email>Buka email</a>
 <button class="tc-button tc-button--outline" data-copy>Salin laporan</button>
 </div>
 <button class="tc-button tc-button--outline" data-sent>Saya sudah mengirim laporan</button>
 </div>
 <output aria-live="polite"></output>
 </section>`;
}
