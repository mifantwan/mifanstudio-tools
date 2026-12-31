import { createJsonStorage } from '../components/storage.js';

const storage = createJsonStorage('tokocece.preferences.v1', () => ({}), 'localStorage');
const mounted = new WeakSet();
export default function initPolicies(root = document) {
  const form = root.querySelector('[data-preferences]');
  if (!form || mounted.has(form)) return () => {};
  mounted.add(form);
  const controller = new AbortController();
  const { signal } = controller;
  const choices = [...form.querySelectorAll('input[type=checkbox]')];
  const status = form.querySelector('output');
  const saved = storage.read();
  for (const field of choices) field.checked = saved?.[field.name] === true;
  function save() {
    const values = Object.fromEntries(choices.map(field => [field.name, field.checked]));
    status.textContent = storage.write(values)
      ? 'Pilihan tersimpan di browser ini.'
      : 'Periksa izin penyimpanan browser.';
  }
  form.addEventListener(
    'input',
    () => {
      status.textContent = '';
    },
    { signal },
  );
  form.addEventListener(
    'submit',
    e => {
      e.preventDefault();
      save();
    },
    { signal },
  );
  form.querySelector('[data-essential]').addEventListener(
    'click',
    () => {
      for (const field of choices) field.checked = false;
      save();
    },
    { signal },
  );
  return () => {
    controller.abort();
    mounted.delete(form);
  };
}
