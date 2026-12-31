import { normalizeWhatsAppPhone } from '../../services/seller-visit.mjs';
import { formatRupiah } from '../../ssr/format.mjs';
import { bindValidation, feedback } from '../components/feedback.js';
import { createJsonStorage } from '../components/storage.js';

export function bindReport(panel, record, signal, confirmSent) {
  const on = (el, type, handler) => el.addEventListener(type, handler, { signal });
  const find = selector => panel.querySelector(selector);
  const form = find('form');
  const preview = find('[data-preview]');
  const message = find('[data-message]');
  const share = find('[data-share]');
  const output = find('output');
  const sent = find('[data-sent]');
  const edit = find('[data-edit]');
  const draft = createJsonStorage(
    'tokocece.report.' + record.type + '.' + record.category + '.' + record.id,
    () => ({}),
    'sessionStorage',
    v => v && typeof v === 'object',
  );
  const checks = [...form.querySelectorAll('fieldset')];
  const fields = [...form.querySelectorAll('input[name],textarea[name],select[name]')];
  const saved = draft.read();
  for (const field of fields) field.value = saved[field.name] || '';
  const purchase = record.type === 'purchase';
  const heading = (purchase ? 'Laporan titip beli ' : 'Laporan inspeksi ') + record.id;
  const recipient = record.customer + ' · ' + record.id;
  function updateRequirements() {
    for (const group of checks) {
      const input = group.querySelector('input[name]');
      input.required = group.querySelector('select').selectedIndex > 1;
      if (!input.required) feedback(input, '');
      input.placeholder = input.required ? 'Wajib diisi' : 'Opsional jika normal';
    }
  }
  updateRequirements();
  const validate = bindValidation(
    form,
    field => {
      if (field.matches('[role=combobox]')) return field.value ? '' : 'Pilih hasil pemeriksaan.';
      return field.required && !field.value.trim() ? 'Lengkapi bagian ini.' : '';
    },
    signal,
    { selector: '[role=combobox],input[name],textarea[name]' },
  );
  const parts = [...form.querySelectorAll('[data-part]')];
  const links = [...form.querySelectorAll('.tc-inspection-parts a')];
  const previous = find('[data-previous]');
  const submit = find('[type=submit]');
  let current = 0;
  function complete(part) {
    return [...part.querySelectorAll('[name]')].every(
      field => !field.required || field.value.trim(),
    );
  }
  function progress() {
    if (!parts.length) return;
    parts.forEach((part, i) => links[i].toggleAttribute('data-complete', complete(part)));
    find('[data-progress]').textContent =
      parts.filter(complete).length + ' dari ' + parts.length + ' bagian terisi';
  }
  function navigate(index, focus = true) {
    current = index;
    parts.forEach((part, i) => {
      part.hidden = index !== i;
      if (i === index) links[i].setAttribute('aria-current', 'step');
      else links[i].removeAttribute('aria-current');
    });
    previous.hidden = index === 0;
    submit.textContent = index === parts.length - 1 ? 'Pratinjau laporan' : 'Berikutnya';
    if (focus) {
      history.replaceState(history.state, '', links[index].search);
      parts[index].focus();
    }
  }
  if (parts.length) {
    links.forEach((link, i) =>
      on(link, 'click', event => {
        event.preventDefault();
        navigate(i);
      }),
    );
    on(previous, 'click', () => navigate(current - 1));
    const target = links.findIndex(
      link =>
        new URL(link.href).searchParams.get('part') ===
        new URLSearchParams(location.search).get('part'),
    );
    const missing = parts.findIndex(part => !complete(part));
    navigate(target >= 0 ? target : missing >= 0 ? missing : parts.length - 1, false);
    progress();
  }
  on(form, 'input', () => {
    updateRequirements();
    progress();
    find('[data-draft]').textContent = draft.write(Object.fromEntries(new FormData(form)))
      ? 'Draf tersimpan di tab ini.'
      : 'Draf gagal disimpan. Jangan tutup halaman.';
  });
  function show(text) {
    preview.hidden = !text;
    form.hidden = !!text;
    message.textContent = text;
    output.textContent = '';
    share.hidden = !navigator.share;
    const email = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(record.buyerContact || '')
      ? record.buyerContact
      : '';
    const whatsapp = find('[data-whatsapp]');
    const phone = normalizeWhatsAppPhone(record.buyerContact);
    whatsapp.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
    whatsapp.textContent = phone ? 'WhatsApp pembeli' : 'Pilih kontak WhatsApp';
    find('[data-email]').href =
      'mailto:' +
      encodeURIComponent(email) +
      '?subject=' +
      encodeURIComponent(heading) +
      '&body=' +
      encodeURIComponent(text);
  }
  on(form, 'submit', event => {
    event.preventDefault();
    updateRequirements();
    if (!validate()) return;
    if (parts.length) {
      if (current < parts.length - 1) return navigate(current + 1);
      const missing = parts.findIndex(part => !complete(part));
      if (missing >= 0) {
        navigate(missing);
        validate();
        return;
      }
    }
    const value = name => form.elements.namedItem(name).value.trim();
    const results = checks.map((group, i) => {
      const note = value('note' + i);
      return (
        group.querySelector('legend').textContent +
        ' — ' +
        value('status' + i) +
        (note ? ' · ' + note : '')
      );
    });
    show(
      (purchase
        ? [
            'Toko Cece · ' + heading,
            value('device'),
            'Harga barang: ' + formatRupiah(record.price),
            'Bukti pembelian: ' + value('receipt'),
            '',
            value('summary'),
            '',
            'Serah terima',
            value('advice'),
          ]
        : [
            'Toko Cece · ' + heading,
            record.venue === 'seller' ? 'COD di lokasi penjual' : 'Pemeriksaan di toko mitra',
            value('device'),
            '',
            'Ringkasan',
            value('summary'),
            '',
            'Saran',
            value('advice'),
            '',
            'Hasil pemeriksaan',
            ...results,
            '',
            'Hasil ini berlaku saat pemeriksaan dan terbatas pada bagian yang diuji.',
          ]
      ).join('\n'),
    );
    message.focus();
  });
  on(edit, 'click', () => {
    show('');
    if (parts.length) navigate(0);
    fields[0].focus();
  });
  on(share, 'click', async () => {
    try {
      await navigator.share({ text: message.textContent });
      output.textContent = 'Periksa pengiriman di aplikasi pesan.';
    } catch (error) {
      output.textContent =
        error.name === 'AbortError'
          ? 'Berbagi dibatalkan.'
          : 'Tidak bisa berbagi. Salin laporan ke aplikasi pesan.';
    }
  });
  on(find('[data-copy]'), 'click', async () => {
    try {
      await navigator.clipboard.writeText(message.textContent);
      output.textContent = 'Laporan disalin. Tempel dan kirim di percakapan pelanggan.';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(message);
      output.textContent = 'Salin teks yang dipilih secara manual.';
    }
  });
  on(sent, 'click', () => confirmSent(message.textContent));
  return (order, report) => {
    panel.hidden = order.held || !(order.needsReport || report);
    find('[data-recipient]').textContent =
      'Untuk ' +
      recipient +
      (report ? ' · Pengiriman dicatat ' + report.actor + ' · ' + report.time : '');
    edit.hidden = sent.hidden = !!report;
    if (report) show(report.text);
  };
}
