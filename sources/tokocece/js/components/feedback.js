import { bindSearchSelect } from './search-select.js';

let errorSeq = 0;

// A field and its message occupy one grid cell. Keep the message outside the
// label so it describes the control without changing its accessible name.
function ensureErrorNode(field) {
  const doc = field.ownerDocument;
  const id = field.dataset.error || field.dataset.autoErrorId;
  let node = id && doc.getElementById(id);
  if (!node) {
    node = doc.createElement('span');
    node.className = 'tc-field-error';
    node.setAttribute('aria-live', 'polite');
    do {
      node.id = 'tc-field-error-' + ++errorSeq;
    } while (doc.getElementById(node.id));
    field.dataset.autoErrorId = node.id;
    const anchor = field.closest('label') || field;
    const group = doc.createElement('div');
    group.className = 'tc-field-stack';
    anchor.before(group);
    group.append(anchor, node);
  }
  const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  if (!ids.has(node.id)) {
    ids.add(node.id);
    field.setAttribute('aria-describedby', [...ids].join(' '));
  }
  return node;
}

export function feedback(field, message) {
  if (!message && !field.hasAttribute('aria-invalid')) return;
  const node = ensureErrorNode(field);
  if (node.textContent !== message) node.textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

export function focusInvalid(field) {
  for (
    let parent = field.closest('details');
    parent;
    parent = parent.parentElement?.closest('details')
  )
    parent.open = true;
  field.focus({ preventScroll: true });
  const rect = field.getBoundingClientRect();
  const view = field.ownerDocument.defaultView;
  const margin = parseFloat(view.getComputedStyle(field).scrollMarginTop) || 0;
  const bottom =
    field.ownerDocument
      .getElementById(field.dataset.error || field.dataset.autoErrorId)
      ?.getBoundingClientRect().bottom || rect.bottom;
  const viewport = view.visualViewport;
  const top = viewport?.offsetTop || 0;
  if (
    field.closest('dialog') ||
    rect.top < top + margin ||
    bottom > top + (viewport?.height || view.innerHeight)
  ) {
    field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  }
}

export function bindValidation(
  form,
  checkField,
  signal,
  { selector = '[data-error], [required], [data-validate]' } = {},
) {
  for (const select of form.querySelectorAll('select[data-region]'))
    bindSearchSelect(select, signal);
  const check = field => {
    const region = field.closest('.tc-search-select')?.querySelector('select[data-region]');
    if (region) return region.value ? '' : 'Pilih kota atau kabupaten dari daftar.';
    return checkField(field);
  };
  const fields = () =>
    [...form.querySelectorAll(selector)].filter(el => el.matches('input, select, textarea'));
  const available = field => !field.matches(':disabled') && !field.closest('[hidden]');
  const native = form.noValidate;
  form.noValidate = true;
  // Prepare groups before interaction so typing and correction never move a focused input.
  for (const field of fields()) ensureErrorNode(field);
  const clear = () => {
    for (const field of fields()) feedback(field, '');
  };
  signal.addEventListener(
    'abort',
    () => {
      clear();
      form.noValidate = native;
    },
    { once: true },
  );
  form.addEventListener('reset', clear, { signal });
  const correct = event => {
    const field = event.target;
    if (event.isComposing || !field.matches(selector) || !field.hasAttribute('aria-invalid'))
      return;
    if (!available(field) || !check(field)) feedback(field, '');
  };
  form.addEventListener('input', correct, { signal });
  form.addEventListener('change', correct, { signal });
  return () => {
    let first;
    for (const field of fields()) {
      const message = available(field) ? check(field) || '' : '';
      feedback(field, message);
      if (message) first ??= field;
    }
    if (first) focusInvalid(first);
    return !first;
  };
}

export function initRequiredSearch(root = document) {
  const controller = new AbortController();
  const { signal } = controller;
  for (const form of root.querySelectorAll('form[data-required-search]')) {
    const validate = bindValidation(
      form,
      field => (field.value.trim() ? '' : 'Masukkan nama produk.'),
      signal,
    );
    form.addEventListener(
      'submit',
      event => {
        if (!validate()) event.preventDefault();
      },
      { signal },
    );
  }
  return () => controller.abort();
}
