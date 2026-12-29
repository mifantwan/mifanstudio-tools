import { bindRegions } from './regions.js';
import { showDetails } from '../components/details.js';
import { copyText } from '../components/clipboard.js';
import { bindValidation } from '../components/feedback.js';
import { contactError } from '../components/guest.js';

const mounted = new WeakSet();

export default function initCompany(root = document) {
  const page = root.querySelector('[data-company]');
  if (!page || mounted.has(page)) return () => {};
  mounted.add(page);

  const controller = new AbortController();
  const { signal } = controller;
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal });
  const copy = page.querySelector('[data-copy-address]');
  if (copy) {
    on(copy, 'click', async () => {
      const address = page.querySelector('[data-address-text]');
      const status = page.querySelector('[role=status]');
      const copied = await copyText(address.textContent, address);
      status.textContent = '';
      requestAnimationFrame(() => {
        status.textContent = copied ? 'Alamat disalin.' : 'Salin teks alamat yang dipilih.';
      });
    });
  }

  const form = page.querySelector('[data-interest]');
  if (form) {
    const fields = form.elements;
    const output = form.querySelector('[data-review]');
    const guide = form.querySelector('[data-choice-guide]');
    const choices = [...page.querySelectorAll('[data-pick]')];
    const fee = form.querySelector('[data-fee-label]');
    if (fee) {
      bindRegions(page, fields.city, signal);
      on(page.querySelector('a[href="#partner-wilayah"]'), 'click', () => {
        page.querySelector('#partner-wilayah').open = true;
      });
    }
    function updateChoice() {
      if (fee) fee.textContent = fields.choice.selectedOptions[0].dataset.fee;
      guide.textContent = fields.choice.selectedOptions[0].dataset.guide;
      for (const button of choices) {
        const details = button.closest('details');
        if (details) details.open = Number(button.dataset.pick) === fields.choice.selectedIndex;
      }
      output.hidden = true;
    }
    if (fee) updateChoice();
    on(fields.choice, 'change', updateChoice);
    on(form.querySelector('[data-edit]'), 'click', () => {
      output.hidden = true;
      fields.message.focus();
    });
    const validate = bindValidation(
      form,
      field => {
        if (field.name === 'contact') return contactError(field.value);
        if (field.value.trim()) return '';
        if (field.name === 'sender') return 'Isi nama lengkap.';
        return fee
          ? 'Ceritakan pengalamanmu sebagai calon mitra.'
          : 'Ceritakan pengalaman kerjamu.';
      },
      signal,
    );
    on(form, 'input', () => {
      output.hidden = true;
    });
    on(form, 'submit', event => {
      event.preventDefault();
      if (!validate()) return;
      const scrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth';
      const jobs = page.dataset.company === 'careers';
      const refCode = 'TC-' + (jobs ? 'KAR-' : 'MTR-') + String(Date.now()).slice(-4);
      showDetails(output.querySelector('dl'), [
        ['Nomor referensi (pratinjau)', refCode],
        [jobs ? 'Posisi' : 'Kemitraan', fields.choice.value],
        ['Nama', fields.sender.value.trim()],
        [jobs ? 'Kota atau kabupaten' : 'Wilayah', fields.city.value.trim()],
        ...(fee ? [['Biaya awal dasar', fee.textContent]] : []),
        ['Kontak', fields.contact.value.trim()],
        [jobs ? 'Pengalaman' : 'Rencana', fields.message.value.trim()],
      ]);
      output.hidden = false;
      output.focus({ preventScroll: true });
      output.scrollIntoView({ block: 'nearest', behavior: scrollBehavior });
    });
    for (const button of choices) {
      on(button, 'click', () => {
        const scrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth';
        fields.choice.selectedIndex = Number(button.dataset.pick);
        updateChoice();
        form.scrollIntoView({ block: 'start', behavior: scrollBehavior });
        fields.choice.focus({ preventScroll: true });
      });
    }
  }

  return () => {
    controller.abort();
    mounted.delete(page);
  };
}
