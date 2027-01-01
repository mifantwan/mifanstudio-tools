// Orders in this HTML preview exist only in the current browser session.
import { routeFor } from './regional-directory.js';
import { pendingSample } from '../../accounts/pending-sample.mjs';
import { workflows } from '../../administrator/order-actions.mjs';
import { createJsonStorage } from './storage.js';
import { currentRole, lastOrder } from './account-view.js';
import { owner } from './role-applications.js';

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

const store = createJsonStorage(
  'tokocece.service-orders.v1',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export function readOrders() {
  return store
    .read()
    .filter(
      order => typeof order?.id === 'string' && Array.isArray(order.items) && order.items.length,
    );
}
// The unpaid example uses the same transitions as a new checkout. Only write it
// to session history when its status changes.
export function findOrder(id, orders = readOrders()) {
  const saved = orders.find(order => order.id === id);
  if (saved || id !== pendingSample.id) return saved;
  const { name, spec, price, method, fee, date } = pendingSample;
  return {
    id,
    method,
    fee,
    member: true,
    status: 'pending',
    shipping: 'none',
    due: price + fee,
    date,
    items: [
      {
        name,
        spec,
        price,
        quantity: 1,
        service: 'titip-cari',
        rows: [['Anggaran maksimal', 'Rp 7.000.000']],
      },
    ],
  };
}
export function ownsOrder(order, email = owner()) {
  return Boolean(order?.member && (order.owner || 'ayu@example.com') === email);
}

export function findBuyerOrder(id) {
  const order = findOrder(id);
  if (!order) return;
  if (order.member ? Boolean(currentRole() && ownsOrder(order)) : lastOrder.read() === id)
    return order;
}

export function canCancel(order) {
  return order?.status === 'pending' || order?.status === 'failed';
}
export function saveOrder(order) {
  const orders = readOrders();
  const previous = order.id ? findOrder(order.id, orders) : null;
  if (order.id && !canCancel(previous)) throw new Error('Order is closed or unavailable');
  const nextNumber =
    orders.reduce((n, o) => Math.max(n, Number(o.id.match(/^TC-(\d+)$/)?.[1]) || 0), 2000) + 1;
  const id = previous?.id || 'TC-' + nextNumber;
  const at = Date.now();
  const history =
    previous?.history || (previous ? [{ status: previous.status, at: previous.created }] : []);
  const next = {
    ...order,
    regionalRoute: routeFor(previous || order),
    id,
    created: previous?.created ?? (previous?.date ? undefined : at),
    history: history.concat({ status: order.status, actor: currentRole() ? owner() : 'Tamu', at }),
  };
  if (order.status === 'cancelled') next.cancelledAt = at;
  const index = orders.findIndex(o => o.id === id);
  if (index < 0) orders.unshift(next);
  else orders[index] = next;
  store.write(orders, { throwOnError: true });
  return id;
}
export function attachOrder(id) {
  if (!currentRole() || lastOrder.read() !== id) return;
  const orders = readOrders();
  const order = orders.find(o => o.id === id);
  if (order && !order.member) {
    order.member = true;
    order.owner = owner();
    store.write(orders);
  }
}
