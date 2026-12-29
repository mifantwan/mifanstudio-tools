// Orders in this HTML preview exist only in the current browser session.
import { pendingSample } from '../../accounts/pending-sample.mjs';
import { createJsonStorage } from './storage.js';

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
    id,
    created: previous?.created ?? (previous?.date ? undefined : at),
    history: history.concat({ status: order.status, at }),
  };
  if (order.status === 'cancelled') next.cancelledAt = at;
  const index = orders.findIndex(o => o.id === id);
  if (index < 0) orders.unshift(next);
  else orders[index] = next;
  store.write(orders, { throwOnError: true });
  return id;
}
export function attachOrder(id) {
  const orders = readOrders();
  const order = orders.find(o => o.id === id);
  if (order && !order.member) {
    order.member = true;
    store.write(orders);
  }
}
