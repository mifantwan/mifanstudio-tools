import { clientFields, validateClient, linkClient } from './whatsapp-client.js';
import { ID_MOBILE_REGEX } from '../../regional/policy.mjs';

export const connectionTypes = {
  WhatsApp: {
    title: 'Klien WhatsApp',
    fields: [
      ['endpoint', 'URL gateway HTTPS', 'url', 'https://wa.example.com'],
      ['client', 'ID klien', 'text', 'wa-malang'],
      ['sender', 'Nomor pengirim', 'tel', '+6281234567890'],
      ['credential', 'Referensi kredensial', 'text', 'vault/wa-malang'],
    ],
  },
  Email: {
    title: 'Server email',
    fields: [
      ['host', 'Host SMTP', 'text', 'smtp.example.com'],
      ['port', 'Port dan enkripsi', ['587 · STARTTLS', '465 · TLS']],
      ['sender', 'Email pengirim', 'email', 'layanan@example.com'],
      ['username', 'Pengguna SMTP', 'text', 'layanan'],
      ['credential', 'Referensi kredensial', 'text', 'vault/smtp-malang'],
    ],
  },
  payment: {
    title: 'Alamat pembayaran',
    fields: [
      ['method', 'Jenis tujuan', ['Rekening bank', 'Dompet digital', 'DOKU Wallet']],
      ['provider', 'Bank atau penyedia', 'text', 'Bank Contoh'],
      ['holder', 'Nama pemilik', 'text', 'Mitra Malang'],
      ['number', 'Nomor rekening atau dompet', 'tel', '000012345678'],
      ['address', 'Alamat penagihan', 'text', 'Jl. Contoh 12, Kota Malang'],
      ['postal', 'Kode pos', 'text', '65141'],
    ],
  },
};
export function fieldsFor(kind, provider) {
  return kind === 'WhatsApp' && provider ? clientFields(provider) : connectionTypes[kind].fields;
}
export const activeConnection = (state, kind) =>
  state.connections?.find(item => item.kind === kind && item.status === 'active');
export const connectionLabel = item =>
  item.kind === 'payment'
    ? item.provider + ' · •••• ' + item.lastFour + ' · ' + item.holder
    : item.name + ' · ' + item.sender;
function registration(kind, data, previous) {
  const fields = {};
  for (const [key, label, type] of [
    ['name', 'Nama konfigurasi'],
    ...fieldsFor(kind, data.get('providerType')),
  ]) {
    const value = data.get(key)?.trim();
    if (key === 'number' && !value && previous) continue;
    if (!value || value.length > 120 || (Array.isArray(type) && !type.includes(value)))
      throw Error('Periksa ' + label + '.');
    fields[key] = value;
  }
  if (kind === 'payment') {
    if (!/^\d{5}$/.test(fields.postal)) throw Error('Kode pos harus lima angka.');
    if (fields.number && !/^\d{6,24}$/.test(fields.number))
      throw Error('Gunakan 6–24 angka untuk nomor tujuan.');
    fields.lastFour = fields.number?.slice(-4) || previous.lastFour;
    delete fields.number;
  } else {
    if (!/^vault\/[a-z0-9/_-]+$/i.test(fields.credential))
      throw Error('Gunakan referensi seperti vault/layanan.');
    if (kind === 'WhatsApp') {
      fields.providerType = data.get('providerType');
      validateClient(fields);
      const url = new URL(fields.endpoint);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
        throw Error('Gunakan URL HTTPS tanpa kredensial atau parameter.');
      if (!ID_MOBILE_REGEX.test(fields.sender)) throw Error('Periksa nomor WhatsApp Indonesia.');
    } else if (!/^[\w.-]+\.[a-z]{2,}$/i.test(fields.host) || !/^\S+@\S+\.\S+$/.test(fields.sender))
      throw Error('Periksa host SMTP dan email pengirim.');
  }
  return { ...fields, kind, id: previous?.id || crypto.randomUUID(), status: 'draft' };
}
export function manageConnection({ state, orders }, data) {
  const kind = data.get('kind'),
    operation = data.get('operation'),
    id = data.get('connection');
  if (!Object.hasOwn(connectionTypes, kind)) throw Error('Jenis tidak dikenal.');
  const list = state.connections;
  const item = list.find(entry => entry.id === id && entry.kind === kind);
  const active = activeConnection(state, kind);
  const title = connectionTypes[kind].title;
  if (id && (!item || item.status !== data.get('status')))
    throw Error('Konfigurasi berubah. Muat ulang halaman.');
  if (operation === 'save') {
    if (item?.linked || (item && !['draft', 'failed', 'checked', 'setup'].includes(item.status)))
      throw Error('Nonaktifkan konfigurasi sebelum mengubahnya.');
    const entry = registration(kind, data, item);
    if (kind === 'WhatsApp') {
      entry.status = 'setup';
      if (
        list.some(
          other =>
            other !== item &&
            other.kind === kind &&
            other.status !== 'archived' &&
            ((entry.session && other.session === entry.session) ||
              (entry.phoneId && entry.phoneId === other.phoneId)),
        )
      )
        throw Error('ID nomor atau sesi sudah digunakan.');
    }
    if (
      list.some(
        other =>
          other !== item &&
          other.kind === kind &&
          other.status !== 'archived' &&
          other.name.toLowerCase() === entry.name.toLowerCase(),
      )
    )
      throw Error('Nama sudah digunakan.');
    if (item) list[list.indexOf(item)] = entry;
    else list.push(entry);
    data.set('connection', entry.id);
    return title + ' · ' + entry.name + (item ? ' diperbarui.' : ' terdaftar.');
  }
  if (!item) throw Error('Konfigurasi tidak ditemukan.');
  if (kind === 'WhatsApp' && ['connect', 'linked', 'disconnect'].includes(operation))
    return linkClient(state, item, data);
  if (operation === 'request' && ['draft', 'failed'].includes(item.status)) {
    if (
      kind === 'WhatsApp' &&
      item.providerType &&
      item.sender.replace(/^0/, '62').replace(/^\+/, '') ===
        state.profile.phone.replace(/^0/, '62').replace(/^\+/, '')
    )
      throw Error('Gunakan kontak penerima uji yang berbeda dari pengirim.');
    if (kind === 'WhatsApp' && item.providerType && !item.linked)
      throw Error('Hubungkan klien terlebih dahulu.');
    const recipient =
      kind === 'payment'
        ? item.holder
        : kind === 'Email'
          ? state.profile.email
          : state.profile.phone;
    if (!recipient) throw Error('Lengkapi kontak penerima uji di Profil.');
    item.request = { id: crypto.randomUUID(), at: Date.now(), recipient };
    item.status = 'pending';
    return title + ' · ' + item.name + ' · Permintaan dibuat · ' + item.request.id;
  }
  if (operation === 'result' && item.status === 'pending') {
    const reference = data.get('reference')?.trim();
    const result = data.get('result');
    const detail = data.get('detail')?.trim();
    if (
      !reference ||
      !detail ||
      data.get('request') !== item.request.id ||
      !['success', 'failure'].includes(result)
    )
      throw Error('Periksa bukti dan permintaan.');
    if (state.history.some(event => event.evidence === reference))
      throw Error('Referensi sudah digunakan.');
    const expected = kind === 'payment' ? item.holder : item.request.recipient;
    if (
      kind !== 'payment' &&
      expected !== (kind === 'Email' ? state.profile.email : state.profile.phone)
    )
      throw Error('Kontak berubah. Batalkan permintaan dan ulangi pengujian.');
    const matches =
      detail.toLowerCase() === expected.toLowerCase() &&
      (kind !== 'payment' || data.get('digits') === item.lastFour);
    const passed = result === 'success' && matches;
    item.status = passed ? 'checked' : 'failed';
    item.evidence = {
      reference,
      at: Date.now(),
      reason: passed ? '' : result === 'failure' ? detail : 'Data tidak cocok dengan permintaan.',
    };
    return (
      title +
      ' · ' +
      item.name +
      ' · ' +
      reference +
      ' · ' +
      (passed ? 'Bukti cocok' : item.evidence.reason)
    );
  }
  if (operation === 'archive' && item.linked) throw Error('Putuskan koneksi terlebih dahulu.');
  if (operation === 'activate' && !item.evidence?.reference)
    throw Error('Perbarui dan periksa konfigurasi terlebih dahulu.');
  const transitions = {
    cancel: [['pending'], 'draft', 'Permintaan dibatalkan'],
    activate: [['checked'], 'active', 'Diaktifkan'],
    disable: [['active'], 'checked', 'Dinonaktifkan'],
    archive: [['checked', 'draft', 'failed', 'setup'], 'archived', 'Diarsipkan'],
    restore: [['archived'], 'draft', 'Dipulihkan'],
  };
  const transition = Object.hasOwn(transitions, operation) && transitions[operation];
  if (!transition || !transition[0].includes(item.status))
    throw Error('Periksa status konfigurasi.');
  if (
    kind === 'payment' &&
    active &&
    ['disable', 'activate'].includes(operation) &&
    orders.some(order => order.blocked)
  )
    throw Error('Selesaikan transaksi dan rekonsiliasi sebelum mengganti tujuan aktif.');
  if (
    ['disable', 'activate'].includes(operation) &&
    active &&
    state.outbox.some(job => job.connection === active.id && !job.closed)
  )
    throw Error('Tuntaskan antrean pengiriman sebelum mengganti kanal.');
  if (operation === 'disable' && state.alerts.some(key => key.endsWith(kind)))
    throw Error('Matikan langganan kanal ini atau aktifkan pengganti terlebih dahulu.');
  if (operation === 'activate' && active) active.status = 'checked';
  if (['cancel', 'restore'].includes(operation)) {
    item.request = null;
    item.evidence = null;
  }
  item.status = operation === 'restore' && item.providerType ? 'setup' : transition[1];
  return title + ' · ' + item.name + ' · ' + transition[2] + '.';
}
