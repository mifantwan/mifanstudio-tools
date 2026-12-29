// Indonesian mobile numbers and email share a single guest lookup field.
export function guestContact(raw = '') {
  const value = raw.trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { channel: 'Email', value };
  const digits = value.replace(/[\s()-]/g, '');
  if (/^(?:0|\+?62)8\d{8,11}$/.test(digits))
    return { channel: 'SMS', value: digits.replace(/^(?:0|\+?62)/, '+62') };
  return null;
}

export function contactError(raw = '') {
  return guestContact(raw) ? '' : 'Isi email atau nomor ponsel yang valid.';
}

export function guestKey(order) {
  return guestContact(order.contact || order.email)?.value;
}
