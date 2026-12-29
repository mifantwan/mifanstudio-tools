import { bindValidation } from '../components/feedback.js';

const mounted = new WeakSet();

// Wireframe only. No requests, persistence or user-provided HTML.
export default function initCommentPreview(root = document) {
  const form = root.querySelector('[data-comment-preview]');
  if (!form || mounted.has(form)) return () => {};
  mounted.add(form);

  const controller = new AbortController();
  const { signal } = controller;
  const output = form.querySelector('output');
  const validate = bindValidation(
    form,
    field => (field.value.trim() ? '' : 'Tulis komentar terlebih dahulu.'),
    signal,
  );

  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      if (!validate()) return;
      output.textContent = form.querySelector('textarea').value.trim();
      output.hidden = false;
    },
    { signal },
  );
  form.addEventListener(
    'input',
    () => {
      output.hidden = true;
      output.textContent = '';
    },
    { signal },
  );

  return () => {
    controller.abort();
    mounted.delete(form);
  };
}
