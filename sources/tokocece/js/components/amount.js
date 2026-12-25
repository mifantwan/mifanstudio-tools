// Indonesian rupiah inputs accept whole amounts, including pasted grouped values.
const formatter = new Intl.NumberFormat('id-ID');

export function formatRupiah(value) {
  return 'Rp ' + formatter.format(value);
}

export function amount(raw) {
  const value = raw.trim().replace(/^Rp\s*/i, '');
  if (!raw.trim()) return null;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(value)) return NaN;
  const number = Number(value.replaceAll('.', ''));
  return Number.isSafeInteger(number) ? number : NaN;
}

export function formatAmount(field) {
  const value = amount(field.value);
  if (Number.isFinite(value)) field.value = formatter.format(value);
}

export function bindAmounts(root, signal) {
  for (const field of root.querySelectorAll('[data-amount]')) {
    field.addEventListener(
      'focus',
      () => {
        const value = amount(field.value);
        if (Number.isFinite(value)) {
          field.value = String(value);
          field.select();
        }
      },
      { signal },
    );
    field.addEventListener('blur', () => formatAmount(field), { signal });
  }
}
