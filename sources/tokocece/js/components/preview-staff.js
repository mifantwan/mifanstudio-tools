import { acceptsOrder } from '../../administrator/order-work.mjs';
import { orderStore } from '../pages/admin-order-state.js';
import { createTextStorage } from './storage.js';

// The private demo has one Agen account. Dispatch changes the job, never the account.
export const accountAgentCode = 'AG-104';
export const previewStore = createTextStorage('tc.preview.operator.mitra', '', 'sessionStorage');

export function visibleOrder(role, order) {
  if (!acceptsOrder(role, order)) return false;
  if (role === 'agen') {
    const assigned = order.sessionOrder
      ? order.agentCode
      : orderStore(order).read().agentCode || order.agentCode;
    return assigned === accountAgentCode;
  }
  return !order.assignedRole || role === 'administrator' || previewStore.read() === order.agentCode;
}

export function canReport(role, order) {
  return visibleOrder(role, order) && (!order.assignedRole || role === order.assignedRole);
}
