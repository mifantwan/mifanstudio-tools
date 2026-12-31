// Illustrative shipping zones only. Replace with carrier quotes during CMS integration.
export const addressKeys = ['province', 'city', 'district', 'postal', 'street'];

export function addressFieldError(key, raw = '') {
  const value = raw.trim();
  const valid =
    key === 'postal'
      ? /^[1-9]\d{4}$/.test(value)
      : /\p{L}/u.test(value) && value.length >= (key === 'street' ? 6 : 2);
  if (valid) return '';
  return (
    {
      postal: 'Isi 5 digit kode pos, misalnya 65141.',
      province: 'Isi nama provinsi.',
      city: 'Isi nama kota atau kabupaten.',
      district: 'Isi nama kecamatan.',
      street: 'Isi alamat minimal 6 karakter, termasuk nama jalan.',
    }[key] || 'Lengkapi alamat tujuan.'
  );
}

export function destination(fields) {
  const address = {};
  for (const key of addressKeys) {
    const field = fields[key];
    if (!field || addressFieldError(key, field.value)) return null;
    address[key] = field.value.trim();
  }
  return address;
}

export function estimate(address) {
  if (!address) return null;
  const regular = address.postal.startsWith('65')
    ? 25000
    : address.postal.startsWith('6')
      ? 30000
      : 45000;
  return { regular, express: regular + 25000 };
}
