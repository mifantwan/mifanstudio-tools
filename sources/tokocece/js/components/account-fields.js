import { bindValidation } from './feedback.js';
import { guestContact } from './guest.js';

function check(field) {
  const value = field.value.trim();
  if (field.type === 'checkbox')
    return field.checked ? '' : 'Centang persetujuan untuk melanjutkan.';
  if (field.hasAttribute('data-code'))
    return /^[0-9]{6}$/.test(value) ? '' : 'Masukkan 6 digit kode dari email.';
  if (field.type === 'email')
    return !field.validity.typeMismatch && guestContact(value)?.channel === 'Email'
      ? ''
      : 'Masukkan alamat email yang valid.';
  if (field.type === 'tel')
    return guestContact(value)?.channel === 'SMS'
      ? ''
      : 'Masukkan nomor ponsel Indonesia yang valid.';
  if (field.id === 'postal') return /^[0-9]{5}$/.test(value) ? '' : 'Masukkan 5 digit kode pos.';
  if (!value) return 'Isi ' + field.labels[0].textContent.toLowerCase() + '.';
  if (field.minLength > 0 && field.value.length < field.minLength)
    return 'Gunakan minimal ' + field.minLength + ' karakter.';
  if (
    field.id === 'new-password' &&
    field.form.querySelector('#current-password')?.value === field.value
  )
    return 'Gunakan kata sandi yang berbeda.';
  return '';
}

export default function initAccountFields(root = document) {
  const controller = new AbortController();
  const { signal } = controller;
  for (const form of root.querySelectorAll('[data-account-form]')) {
    const validate = bindValidation(form, check, signal);
    form.addEventListener(
      'submit',
      event => {
        event.preventDefault();
        if (validate()) location.assign(form.action);
      },
      { signal },
    );
  }
  for (const button of root.querySelectorAll('.tc-account-form [data-reveal]')) {
    const input = button.previousElementSibling;
    button.hidden = false;
    button.addEventListener(
      'click',
      () => {
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        button.textContent = reveal ? 'Tutup' : 'Lihat';
        button.setAttribute('aria-pressed', String(reveal));
      },
      { signal },
    );
  }
  for (const input of root.querySelectorAll('.tc-account-input [data-code]')) {
    input.addEventListener(
      'input',
      () => {
        input.value = input.value.replace(/[\s-]/g, '');
      },
      { signal },
    );
  }
  for (const button of root.querySelectorAll('[data-resend]')) {
    button.hidden = false;
    const label = button.textContent;
    let timer;
    button.addEventListener(
      'click',
      () => {
        let seconds = 30;
        button.disabled = true;
        button.textContent = label + ' (' + seconds + ' dtk)';
        timer = setInterval(() => {
          seconds--;
          button.textContent = seconds ? label + ' (' + seconds + ' dtk)' : label;
          if (!seconds) {
            clearInterval(timer);
            button.disabled = false;
          }
        }, 1000);
      },
      { signal },
    );
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  }
  return () => controller.abort();
}
