import { SERVICE_SHARES } from '../../regional/policy.mjs';
import { directPartner } from '../components/regional-directory.js';
import { allDestinations, payoutName } from '../components/agent-settings.js';
import { bindVerification } from './payment-verification.js';
import { jakartaDay as day } from '../../administrator/booking.mjs';
import { paymentResults } from './payment-results.js';
import { bindCalendar } from '../components/calendar.js';
import { formatRupiah as money } from '../components/amount.js';
import openDialog from '../components/open-dialog.js';
import { purchases, earnings, receiptStore } from './payment-ledger.js';

function exportCsv(rows, scope, role) {
  const cell = value => {
    const text = String(value);
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  };
  const csv = [
    ['Tanggal', 'Pesanan', 'Barang atau jasa', 'Jenis', 'Jumlah (IDR)', 'Keterangan'],
    ...rows.map(r => [
      r.date,
      r.id,
      r.name,
      scope === 'personal' ? 'Keluar' : r.received ? 'Masuk' : 'Estimasi',
      r.amount,
      r.note,
    ]),
  ]
    .map(line => line.map(cell).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.download = 'pembayaran-' + role + '-' + scope + '.csv';
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function bindPayments(root, role, scope, signal) {
  if (role === 'administrator' && scope === 'verify') return bindVerification(root, signal);
  const { work, personal } = JSON.parse(root.dataset.ledger);
  const store = receiptStore(role);
  const find = s => root.querySelector(s);
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal });
  const search = find('[type=search]'),
    from = find('[data-from]'),
    to = find('[data-to]');
  const list = find('[data-money-list]'),
    download = find('[data-export]');
  const dialog = find('.tc-work-dialog'),
    form = dialog.querySelector('form');
  const hasPayout = ['agen', 'mitra'].includes(role);
  if (hasPayout && scope === 'work') {
    const destination = document.createElement('a');
    destination.href = './' + role + '-payout.html';
    destination.className = 'tc-payout-link';
    destination.textContent = 'Tujuan pembayaran · ' + payoutName() + ' →';
    root.querySelector('header').after(destination);
    dialog.querySelector('.tc-work-body small:last-of-type').textContent =
      'DOKU (simulasi) · ' + payoutName() + '. Unggah bukti setelah mencatat penerimaan.';
  }
  const syncCalendar = bindCalendar(
    root,
    { range: [from, to], single: form.elements.received, today: () => day(Date.now()) },
    signal,
  );
  let selected;
  const shopping = scope === 'personal';
  find('[data-scope-note]').textContent = shopping
    ? 'Pembayaran produk dan layanan yang sudah lunas.'
    : 'Bagian jasa inspeksi ' +
      (role === 'partner'
        ? `wilayah ${SERVICE_SHARES.partner}%`
        : `petugas ${SERVICE_SHARES.operator}%`) +
      ' dari pembayaran pelanggan.';
  find('[data-income]').hidden = find('[data-estimate]').hidden = shopping;
  find('[data-expense]').hidden = !shopping;
  const results = paymentResults(
    root,
    shopping,
    () => (shopping ? purchases(personal) : earnings(work, role, store.read())),
    signal,
    role + '-' + scope,
  );
  syncCalendar();
  on(find('[data-clear]'), 'click', () => {
    search.value = from.value = to.value = '';
    syncCalendar();
    results.reset();
  });
  on(download, 'click', () => exportCsv(results.rows(), scope, role));
  on(list, 'click', event => {
    const button = event.target.closest('[data-receive]');
    if (!button) return;
    if (directPartner() && !allDestinations().length) {
      location.assign('../partner/payments.html?view=3');
      return;
    }
    selected = results.rows().find(row => row.id === button.dataset.receive && row.canRecord);
    if (!selected) return;
    form.reset();
    form.elements.received.max = form.elements.received.value = day(Date.now());
    syncCalendar();
    find('[data-confirm-income]').textContent =
      selected.id + ' · ' + money(selected.amount) + ' — Catat hanya jika dana sudah diterima.';
    form.querySelector('output').textContent = '';
    openDialog(dialog);
  });
  for (const close of dialog.querySelectorAll('[data-dialog-close]'))
    on(close, 'click', () => dialog.close());
  on(form, 'submit', event => {
    event.preventDefault();
    if (!selected) return;
    const receipts = store.read();
    if (
      !receipts[selected.id] &&
      !store.write({
        ...receipts,
        [selected.id]: {
          date: form.elements.received.value,
          amount: selected.amount,
          reference: form.elements.reference.value.trim(),
          destination: hasPayout ? payoutName() : null,
        },
      })
    ) {
      form.querySelector('output').textContent = 'Gagal menyimpan catatan di browser.';
      return;
    }
    dialog.close();
    const id = selected.id;
    selected = null;
    results.reload();
    const status = find('[data-money-count]');
    status.textContent = id + ' · Penerimaan tercatat. ' + status.textContent;
    status.focus({ preventScroll: true });
  });
}
