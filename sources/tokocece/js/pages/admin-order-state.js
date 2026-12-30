import { createJsonStorage } from '../components/storage.js';
import { workflows } from '../../administrator/order-actions.mjs';

export function requestUpdate(order) {
  const [request, advice] = requestFor(order);
  return {
    ticket: { open: true, request, advice },
    actions: [
      [request, 'Pelanggan'],
      ['Pemrosesan ditahan', 'Otomatis'],
      ['Saran tinjauan tersedia', 'AI · contoh'],
    ],
  };
}

export function orderStore(record, maxSteps) {
  const { id } = record;
  const limit = maxSteps ?? workflows[id]?.length ?? 6;
  return createJsonStorage(
    'tokocece.admin.order.' + id + '.v1',
    () => {
      const initial = { events: [], note: '' };
      if (id !== 'TC-1032') return initial;
      const { ticket, actions } = requestUpdate(record);
      return {
        ...initial,
        ticket,
        log: actions.map(([title, actor]) => [title, '17 Des 2026 · 02.20 WIB', actor]),
      };
    },
    'sessionStorage',
    value =>
      Array.isArray(value?.events) &&
      value.events.length <= limit &&
      value.events.every(time => typeof time === 'string') &&
      typeof value.note === 'string',
  );
}
export function now() {
  return (
    new Date().toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    }) + ' WIB'
  );
}
export function requestFor(order) {
  if (!order.paid)
    return [
      'Pelanggan mengirim bukti transfer',
      'Cocokkan nominal dan referensi bank. Bukti unggahan saja belum memastikan dana masuk.',
    ];
  if (order.type === 'inspection')
    return [
      'Pelanggan meminta perubahan jadwal',
      'Bandingkan jadwal teknisi dengan permintaan terbaru. Hubungi pelanggan sebelum melanjutkan.',
    ];
  if (order.type === 'purchase')
    return [
      'Pelanggan meminta perubahan titip beli',
      'Cek status pembelian dan konfirmasi harga serta barang dengan pelanggan.',
    ];
  if (order.type === 'sourcing')
    return [
      'Pelanggan mengubah spesifikasi',
      'Konfirmasi anggaran dan spesifikasi baru sebelum memilih perangkat.',
    ];
  return [
    'Pelanggan meminta perubahan alamat',
    order.tracking
      ? 'Resi sudah tersedia. Tanyakan kepada kurir apakah tujuan masih dapat diubah.'
      : 'Cocokkan tujuan dan biaya kirim sebelum mencetak resi.',
  ];
}
