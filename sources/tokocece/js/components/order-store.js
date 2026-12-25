// Preview only. Replace this tab-scoped store with the CMS order repository.
import { createJsonStorage } from './storage.js';

const store = createJsonStorage('tokocece.service-orders.v1', () => [], 'sessionStorage');

export function readOrders() {
  return store.read();
}

export function saveOrder(order) {
  const orders = readOrders();
  const id = 'TC-' + String(orders.length + 1).padStart(4, '0');
  orders.unshift({ ...order, id, created: Date.now() });
  store.write(orders, { throwOnError: true });
  return id;
}
