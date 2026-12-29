import { formatRupiah } from '../components/amount.js';
import {
  addressFieldError,
  addressKeys,
  destination,
  estimate,
} from '../components/destination.js';
import { bindValidation } from '../components/feedback.js';
import { contactError } from '../components/guest.js';

const mounted = new WeakSet();

const formHandlers = {
  estimate: {
    check: field =>
      addressKeys.includes(field.name) ? addressFieldError(field.name, field.value) : '',
    format: fields => {
      const rates = estimate(destination(fields));
      return (
        'Estimasi ke ' +
        fields.city.value.trim() +
        '\nReguler · ' +
        formatRupiah(rates.regular) +
        '\nEkspres · ' +
        formatRupiah(rates.express)
      );
    },
  },
  city: {
    check: field => (/\p{L}{2}/u.test(field.value) ? '' : 'Isi nama kota atau kabupaten.'),
    format: fields => {
      const city = fields.city.value.trim();
      return /^(kota )?malang$/i.test(city)
        ? 'Malang · Pilih jadwal untuk meminta konfirmasi teknisi.'
        : city + ' · Hubungi tim untuk memeriksa ketersediaan teknisi sebelum membuat janji.';
    },
  },
  request: {
    check: field => {
      if (field.name === 'contact') return contactError(field.value);
      if (field.name === 'message') {
        return field.value.trim() ? '' : 'Tulis pesan terlebih dahulu.';
      }
      if (field.required && !field.value.trim())
        return field.name === 'order' ? 'Isi nomor pesanan.' : 'Isi nama lengkap.';
      return '';
    },
    format: fields => {
      const ref = 'TC-HLP-' + String(Date.now()).slice(-4);
      return [
        'Pengajuan tercatat (pratinjau lokal · Ref: ' + ref + ')',
        'Topik: ' + fields.topic.value,
        fields.order.value.trim() ? 'Pesanan: ' + fields.order.value.trim() : '',
        'Pengirim: ' + fields.customer.value.trim() + ' · ' + fields.contact.value.trim(),
        'Pesan: ' + fields.message.value.trim(),
      ]
        .filter(Boolean)
        .join('\n');
    },
  },
};

function resolveFormKind(form) {
  if ('estimate' in form.dataset) return 'estimate';
  if ('city' in form.dataset) return 'city';
  return 'request';
}

export default function initHelp(root = document) {
  const page = root.querySelector('[data-help]');
  if (!page || mounted.has(page)) return () => {};
  mounted.add(page);

  const controller = new AbortController();
  const { signal } = controller;
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal });
  const topics = page.querySelector('.tc-help-links');
  const current = topics?.querySelector('[aria-current="page"]');
  if (current) {
    // Scroll only the topic list, preserving the document's initial position.
    const revealTopic = () => {
      const box = topics.getBoundingClientRect();
      const item = current.getBoundingClientRect();
      if (item.left < box.left || item.right > box.right) {
        topics.scrollLeft += item.left - box.left;
      }
      if (item.top < box.top || item.bottom > box.bottom) {
        topics.scrollTop += item.top - box.top;
      }
    };
    const observer = new ResizeObserver(revealTopic);
    observer.observe(topics);
    observer.observe(current);
    on(window, 'pageshow', revealTopic);
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
  const search = page.querySelector('input[type=search]');
  if (search) {
    const questions = [...page.querySelectorAll('details')];
    on(search, 'input', () => {
      const terms = search.value.toLowerCase().trim().split(/\s+/);
      let count = 0;
      for (const item of questions) {
        const text = (item.dataset.topic + ' ' + item.textContent).toLowerCase();
        item.hidden = !terms.every(term => text.includes(term));
        if (!item.hidden) count++;
      }
      page.querySelector('output').textContent = count + ' pertanyaan';
      page.querySelector('[data-empty]').hidden = count > 0;
    });
  }

  const form = page.querySelector('form');
  if (form) {
    const reference = new URLSearchParams(location.search).get('order');
    if (form.elements.order && /^TC-[0-9]+$/.test(reference)) form.elements.order.value = reference;
    const handler = formHandlers[resolveFormKind(form)];
    const output = form.querySelector('output');
    const validate = bindValidation(form, handler.check, signal);
    on(form, 'input', () => {
      output.hidden = true;
    });
    on(form, 'submit', event => {
      event.preventDefault();
      if (!validate()) return;
      output.textContent = handler.format(form.elements);
      output.hidden = false;
    });
  }

  return () => {
    controller.abort();
    mounted.delete(page);
  };
}
