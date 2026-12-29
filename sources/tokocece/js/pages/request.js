import { requestFee, videoFee } from '../../services/fees.mjs';
import { amount, bindAmounts, formatAmount, formatRupiah } from '../components/amount.js';
import { bindValidation } from '../components/feedback.js';
import bindBuilder from './builder.js';

const mounted = new WeakSet();

function bindInspection(form, signal) {
  const video = form.elements.video;
  const fee = form.querySelector('output');
  function update() {
    fee.value = formatRupiah(requestFee('inspeksi', video.checked));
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
      ['Panggilan video', video.checked ? `Ya (+${formatRupiah(videoFee)})` : 'Tidak'],
    ],
    price: requestFee('inspeksi', video.checked),
    amount: ['Biaya inspeksi', fee.value],
    next: 'Teknisi berangkat setelah pembayaran jasa dan jadwal dikonfirmasi. Harga laptop dibayar terpisah kepada penjual.',
  });
}

function bindSourcing(form, signal) {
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
      ['Anggaran maksimal', 'Rp ' + data.budget],
      ['Spesifikasi', data.specs],
      ['Catatan', data.notes],
    ],
    price: requestFee('titip-cari'),
    amount: ['Biaya Titip Cari', formatRupiah(requestFee('titip-cari'))],
    next: 'Pencarian dimulai setelah pembayaran jasa terverifikasi. Kamu bisa meninjau perangkat dan harga sebelum membeli.',
  });
}

// Each request handler returns all cart lines for a single submission.
function serviceLine(bind) {
  return (form, signal) => {
    const summarize = bind(form, signal);
    const name =
      form.ownerDocument.querySelector('#request-heading')?.textContent || form.dataset.service;
    return values => [{ name, service: form.dataset.service, quantity: 1, ...summarize(values) }];
  };
}

const handlers = {
  inspeksi: serviceLine(bindInspection),
  'titip-cari': serviceLine(bindSourcing),
  'rakit-pc': bindBuilder,
};

const requiredMessages = {
  inspeksi: {
    product: 'Masukkan merek atau model laptop.',
    customer: 'Isi nama panggilan.',
    address: 'Masukkan alamat dan kota tempat COD.',
  },
  'titip-cari': {
    product: 'Sebutkan perangkat yang kamu cari.',
    customer: 'Isi nama panggilan.',
    budget: 'Masukkan anggaran maksimal.',
  },
};

export default function initRequest(root = document) {
  const form = root.querySelector('form[data-service]');
  if (!form || mounted.has(form)) return () => {};
  const serviceKey = form.dataset.service;
  const bindService = handlers[serviceKey];
  if (!bindService) return () => {};
  mounted.add(form);

  const events = new AbortController();
  const { signal } = events;
  const summarize = bindService(form, signal);
  const budget = form.elements.budget;
  bindAmounts(form, signal);
  const required = requiredMessages[serviceKey] || {};
  const validate = bindValidation(
    form,
    field => {
      if (field.required && !field.value.trim()) return required[field.name];
      if (field === budget && field.value.trim()) {
        const value = amount(field.value);
        if (!Number.isFinite(value)) return 'Gunakan angka, misalnya 8.500.000.';
        if (field.required && !value) return 'Isi nominal di atas Rp 0.';
      }
      return '';
    },
    signal,
    { selector: '[data-error]' },
  );
  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      if (budget) formatAmount(budget);
      if (!validate()) return;
      const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      const lines = summarize(values);
      if (!lines?.length) return;
      const button = event.submitter || form.querySelector('button[type="submit"]');
      button.dispatchEvent(new CustomEvent('tc:add-to-cart', { bubbles: true, detail: lines }));
    },
    { signal },
  );
  return () => {
    events.abort();
    mounted.delete(form);
  };
}
