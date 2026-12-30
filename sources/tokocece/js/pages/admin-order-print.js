import openDialog from '../components/open-dialog.js';
import { escapeHtml as esc, formatRupiah as money } from '../../ssr/format.mjs';

const titles = { invoice: 'Faktur', tracking: 'Resi pengiriman', pack: 'Slip kemas' };
function exclusion(order, kind) {
  if (kind === 'invoice') return '';
  if (order.type !== 'product') return 'pesanan layanan';
  if (order.held) return 'menunggu tinjauan';
  if (!order.paid) return 'belum lunas';
  if (kind === 'tracking' && !order.tracking) return 'belum ada nomor resi';
  return '';
}
function paper(order, kind) {
  const { id, customer, name, spec, price, fee, date, address, carrier, tracking, paid, method } =
    order;
  const line = (key, value) => `<div><span>${key}</span><strong>${esc(value)}</strong></div>`;
  return `<section class="tc-work-paper"><header><strong>Toko Cece</strong><span>${titles[kind]}</span></header>
 <h2>${esc(id)}</h2><p>${esc(date)} · ${esc(customer)}</p>
 ${kind === 'tracking' ? `<h3>${esc(tracking)}</h3>${line('Kurir', carrier)}${line('Tujuan', address)}` : ''}
 ${kind === 'pack' ? line('Tujuan', address) + line('Kurir', carrier) : ''}
 ${kind !== 'tracking' ? `<p><strong>1 × ${esc(name)}</strong><br>${esc(spec)}</p>` : ''}
 ${kind === 'invoice' ? line('Subtotal', money(price)) + (fee ? line('Ongkir', money(fee)) : '') + line('Total', money(price + fee)) + line(method, paid ? 'Lunas' : 'Belum lunas') : ''}
 ${kind === 'pack' ? '<p>□ Barang sesuai &nbsp; □ Kondisi diperiksa &nbsp; □ Dikemas</p>' : ''}
 <small>Contoh · ${kind === 'tracking' ? 'Bukti nomor resi internal, bukan label resmi kurir.' : 'Dokumen pratinjau Toko Cece.'}</small></section>`;
}
export function bindPrint(root, signal) {
  const dialog = root.querySelector('[data-print-dialog]');
  const preview = dialog.querySelector('[data-doc-preview]');
  const summary = dialog.querySelector('[data-print-summary]');
  const print = dialog.querySelector('[data-print-now]');
  let orders = [];
  function render() {
    const kind = dialog.querySelector(':checked').value;
    const skipped = [];
    const ready = orders.filter(order => {
      const reason = exclusion(order, kind);
      if (reason) skipped.push(order.id + ' (' + reason + ')');
      return !reason;
    });
    summary.textContent =
      `${ready.length} dari ${orders.length} pesanan siap dicetak.` +
      (skipped.length ? ' Dilewati: ' + skipped.join(', ') + '.' : '');
    preview.innerHTML = ready.map(order => paper(order, kind)).join('');
    print.disabled = !ready.length;
    print.textContent = `Cetak ${ready.length} dokumen`;
  }
  dialog.addEventListener('change', render, { signal });
  for (const button of dialog.querySelectorAll('[data-close]'))
    button.addEventListener('click', () => dialog.close(), { signal });
  print.addEventListener(
    'click',
    () => {
      // Print only eligible documents, without modal chrome or internal notes.
      document.querySelector('.tc-print-sheets')?.remove();
      const sheets = preview.cloneNode(true);
      sheets.removeAttribute('data-doc-preview');
      sheets.className = 'tc-print-sheets';
      document.body.append(sheets);
      const cleanup = () => {
        sheets.remove();
        window.removeEventListener('afterprint', cleanup);
        dialog.removeEventListener('close', cleanup);
      };
      window.addEventListener('afterprint', cleanup, { once: true });
      dialog.addEventListener('close', cleanup, { once: true });
      window.print();
    },
    { signal },
  );
  return selection => {
    if (!selection.length) return;
    orders = selection;
    dialog.querySelector('[value="invoice"]').checked = true;
    render();
    openDialog(dialog);
    dialog.querySelector('.tc-work-body').scrollTop = 0;
  };
}
export function bindBatch(list, openPrint, getOrder, signal) {
  const bar = list.querySelector('.tc-work-batch');
  const all = bar.querySelector('[data-select-page]');
  const clear = bar.querySelector('[data-clear-batch]');
  const button = bar.querySelector('[data-documents]');
  const items = list.querySelector('ul');
  const checks = () => [...items.querySelectorAll('[data-pick]')];
  const selected = () => checks().filter(input => input.checked);
  function sync() {
    const count = selected().length;
    all.checked = count > 0 && count === items.children.length;
    all.indeterminate = count > 0 && !all.checked;
    all.disabled = !items.children.length;
    all.nextElementSibling.textContent = count ? `${count} dipilih` : 'Pilih halaman ini';
    clear.hidden = !count;
    button.disabled = !count;
    bar.classList.toggle('has-selection', !!count);
  }
  function setPage(value) {
    for (const input of checks()) input.checked = value;
    sync();
  }
  items.addEventListener('change', sync, { signal });
  all.addEventListener('change', () => setPage(all.checked), { signal });
  clear.addEventListener('click', () => setPage(false), { signal });
  button.addEventListener(
    'click',
    () => openPrint(selected().map(input => getOrder(input.closest('li')))),
    { signal },
  );
  return () => setPage(false);
}
