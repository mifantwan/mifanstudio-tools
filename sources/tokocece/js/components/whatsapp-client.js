export const providers = {
  meta: 'Meta Cloud API',
  baileys: 'Baileys · Node.js',
  rust: 'WhatsApp Rust',
};
const phone = ['sender', 'Nomor WhatsApp', 'tel', '+6281234567891'];
const meta = [
  ['waba', 'WhatsApp Business Account ID', 'text', '123456789012345'],
  ['phoneId', 'Phone number ID', 'text', '109876543210987'],
  phone,
  ['template', 'Templat aktif (Bahasa Indonesia)', 'text', 'status_layanan'],
  ['endpoint', 'URL callback HTTPS', 'url', 'https://wa.example.com/webhook'],
  ['credential', 'Referensi token akses', 'text', 'vault/meta/access'],
  ['webhook', 'Referensi token verifikasi', 'text', 'vault/meta/verify'],
  ['secret', 'Referensi rahasia aplikasi', 'text', 'vault/meta/app-secret'],
];
const device = provider => [
  ['client', 'ID instans', 'text', provider + '-malang-01'],
  phone,
  ['endpoint', 'URL layanan HTTPS', 'url', 'https://wa.example.com'],
  ['pairing', 'Metode penautan', ['QR', 'Kode perangkat']],
  ['session', 'Referensi penyimpanan sesi', 'text', 'vault/malang/' + provider + '/session'],
  ['credential', 'Referensi akses layanan', 'text', 'vault/malang/' + provider + '/gateway'],
];
export function clientFields(provider) {
  if (!Object.hasOwn(providers, provider)) throw Error('Pilih jenis klien WhatsApp.');
  return provider === 'meta' ? meta : device(provider);
}
export function validateClient(fields) {
  const cloud = fields.providerType === 'meta';
  if (
    cloud &&
    (!/^\d+$/.test(fields.waba) ||
      !/^\d+$/.test(fields.phoneId) ||
      !/^[a-z0-9_]+$/.test(fields.template))
  )
    throw Error('Gunakan ID numerik dan nama templat dari Meta.');
  if (!cloud && !/^[a-zA-Z0-9_-]+$/.test(fields.client)) throw Error('Periksa ID instans.');
  for (const ref of cloud ? [fields.webhook, fields.secret] : [fields.session]) {
    if (!/^vault\/[a-z0-9/_-]+$/i.test(ref)) throw Error('Gunakan referensi vault pusat data.');
  }
}
const normalized = value => value.replace(/^\+/, '').replace(/^0/, '62');
export function linkClient(state, item, data) {
  const action = data.get('operation');
  if (action === 'connect' && item.status === 'setup') {
    item.status = 'linking';
    item.linkRequest = crypto.randomUUID();
    return item.name + ' · Menunggu koneksi pusat data.';
  }
  if (action === 'disconnect' && ['draft', 'failed', 'checked', 'linking'].includes(item.status)) {
    item.status = 'setup';
    item.linked = null;
    item.evidence = null;
    item.linkRequest = null;
    return item.name + ' · Konfigurasi dilepas. Cabut akses di penyedia.';
  }
  if (
    action === 'linked' &&
    item.status === 'linking' &&
    item.linkRequest === data.get('request')
  ) {
    const value = data.get('verifiedSender')?.trim() || '';
    const reference = data.get('reference')?.trim();
    const matches =
      item.providerType === 'meta'
        ? item.phoneId === value
        : normalized(value) === normalized(item.sender);
    if (
      !matches ||
      !reference ||
      !data.has('confirmed') ||
      state.history.some(event => event.evidence === reference)
    )
      throw Error('Cocokkan identitas dan gunakan referensi log baru.');
    item.linked = { reference, at: Date.now() };
    item.status = 'draft';
    return item.name + ' · Koneksi dicatat. Uji pengiriman sebelum aktivasi.';
  }
  throw Error('Periksa status koneksi.');
}
