import { areaChoice } from '../components/role-applications.js';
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

  const plan = page.querySelector('[data-plan]');
  if (plan) {
    const city = plan.elements.city;
    const radios = [...plan.querySelectorAll('[name=choice]')];
    const links = page.querySelectorAll('[data-join-role]');
    const validate = bindValidation(plan, () => '', signal);
    bindRegions(page, city, signal);
    on(page.querySelector('a[href="#partner-wilayah"]'), 'click', () => {
      page.querySelector('#partner-wilayah').open = true;
    });
    function update() {
      const choice = radios.find(r => r.checked);
      plan.querySelector('[data-fee-label]').textContent = choice.dataset.fee;
      plan.querySelector('[data-choice-guide]').textContent = choice.dataset.guide;
    }
    update();
    on(plan, 'change', update);
    for (const button of page.querySelectorAll('[data-pick]')) {
      on(button, 'click', () => {
        const radio = radios[button.dataset.pick];
        radio.checked = true;
        update();
        plan.scrollIntoView({ block: 'start' });
        radio.focus({ preventScroll: true });
      });
    }
    on(plan, 'submit', event => {
      event.preventDefault();
      if (!validate()) return;
      const link = links[plan.elements.choice.value];
      areaChoice.write({ role: link.dataset.joinRole, city: city.value });
      location.assign(link.href);
    });
  }
  const form = page.querySelector('[data-interest]');
  if (form) {
    const fields = form.elements;
    const output = form.querySelector('[data-review]');
    const guide = form.querySelector('[data-choice-guide]');
    const choices = [...page.querySelectorAll('[data-pick]')];
    function updateChoice() {
      guide.textContent = fields.choice.selectedOptions[0].dataset.guide;
      for (const button of choices) {
        const details = button.closest('details');
        if (details) details.open = Number(button.dataset.pick) === fields.choice.selectedIndex;
      }
      output.hidden = true;
    }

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
        return 'Ceritakan pengalaman kerjamu.';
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
      showDetails(output.querySelector('dl'), [
        ['Nomor referensi (pratinjau)', 'TC-KAR-' + String(Date.now()).slice(-4)],
        ['Posisi', fields.choice.value],
        ['Nama', fields.sender.value.trim()],
        ['Kota atau kabupaten', fields.city.value.trim()],
        ['Kontak', fields.contact.value.trim()],
        ['Pengalaman', fields.message.value.trim()],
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
