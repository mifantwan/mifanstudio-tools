// Preserve any existing help text when linking an error message.
export function feedback(field, message) {
  const error = field.form.querySelector('#' + field.getAttribute('data-error'));
  if (error.textContent !== message) error.textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

export function bindValidation(form, check, signal) {
  const fields = [...form.querySelectorAll('[data-error]')];
  const validate = field => {
    const message = check(field);
    feedback(field, message);
    return !message;
  };
  const native = form.noValidate;
  form.noValidate = true;
  signal.addEventListener(
    'abort',
    () => {
      form.noValidate = native;
    },
    { once: true },
  );
  for (const field of fields) {
    field.addEventListener('blur', () => validate(field), { signal });
    field.addEventListener(
      'input',
      () => {
        if (field.hasAttribute('aria-invalid')) validate(field);
      },
      { signal },
    );
  }
  return () => {
    const invalid = fields.filter(field => !validate(field));
    const first = invalid[0];
    if (!first) return form.reportValidity();
    const details = first.closest('details');
    if (details) details.open = true;
    first.focus();
    return false;
  };
}
