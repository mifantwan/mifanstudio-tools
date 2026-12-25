import { amount, bindAmounts, formatAmount, formatRupiah } from '../components/amount.js';
import { bindValidation } from '../components/feedback.js';
import mountBuilder from './builder.js';

function inspection(form, signal) {
  const video = form.elements.video;
  const fee = form.querySelector('output');
  function update() {
    fee.value = formatRupiah(100000 + (video.checked ? 20000 : 0));
  }
  video.addEventListener('change', update, { signal });
  window.addEventListener('pageshow', update, { signal });
  update();
  return data => ({
    rows: [
      ['Laptop', data.product],
      ['Lokasi COD', data.address],
      ['Usulan waktu', data.timing || 'Belum ditentukan'],
      ['Spesifikasi', data.specs],
      ['Harga laptop', data.budget && 'Rp ' + data.budget],
      ['Catatan', data.notes],
      ['Pembeli', data.customer],
      ['Telepon pembeli', data.phone],
      ['Penjual', data.seller],
      ['Telepon penjual', data.sellerPhone],
      ['Panggilan video', video.checked ? 'Ya (+Rp 20.000)' : 'Tidak'],
    ],
    price: 100000 + (video.checked ? 20000 : 0),
    amount: ['Estimasi jasa di Malang Kota', fee.value],
    next: 'Tim akan mengonfirmasi lokasi, jadwal, dan biaya inspeksi. Harga laptop dibayar terpisah kepada penjual.',
  });
}

function sourcing(form, signal) {
  const product = form.elements.product;
  for (const button of form.querySelectorAll('.tc-suggestions button')) {
    button.addEventListener(
      'click',
      () => {
        product.value = button.textContent;
        product.dispatchEvent(new Event('input', { bubbles: true }));
        product.focus();
      },
      { signal },
    );
  }
  return data => ({
    rows: [
      ['Perangkat', data.product],
      ['Nama', data.customer],
      ['Target pencarian', data.timing],
      ['Spesifikasi', data.specs],
      ['Catatan', data.notes],
    ],
    price: 0,
    amount: ['Anggaran maksimal', 'Rp ' + data.budget],
    next: 'Tim akan mencarikan pilihan sesuai anggaranmu. Kamu bisa meninjau perangkat dan harga sebelum membeli.',
  });
}

export default function initRequest(root = document) {
  const form = root.querySelector('form[data-service]');
  if (!form) return;
  const events = new AbortController();
  const { signal } = events;
  const handlers = { inspeksi: inspection, 'titip-cari': sourcing, 'rakit-pc': mountBuilder };
  const summarize = handlers[form.dataset.service](form, signal);
  const budget = form.elements.budget;
  bindAmounts(form, signal);
  const required = {
    product:
      form.dataset.service === 'inspeksi'
        ? 'Masukkan merek atau model laptop.'
        : 'Sebutkan perangkat yang kamu cari.',
    customer: 'Masukkan nama panggilanmu.',
    address: 'Masukkan alamat dan kota tempat COD.',
    budget: 'Masukkan anggaran maksimal.',
  };
  const validate = bindValidation(
    form,
    field => {
      if (field.required && !field.value.trim()) return required[field.name];
      if (field === budget && field.value.trim()) {
        const value = amount(field.value);
        if (!Number.isFinite(value)) return 'Gunakan angka rupiah, misalnya 8.500.000.';
        if (field.required && !value) return 'Masukkan anggaran lebih dari Rp 0.';
      }
      return '';
    },
    signal,
  );
  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      if (budget) formatAmount(budget);
      if (!validate()) return;
      const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      const summary = summarize(values);
      if (!summary) return;
      const button = event.submitter || form.querySelector('button[type="submit"]');
      button.dispatchEvent(
        new CustomEvent('tc:add-to-cart', {
          bubbles: true,
          detail: {
            name: root.querySelector('#request-heading').textContent,
            service: form.dataset.service,
            quantity: 1,
            ...summary,
          },
        }),
      );
    },
    { signal },
  );
  return () => events.abort();
}
