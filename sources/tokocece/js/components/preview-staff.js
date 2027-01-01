import {
  regionalStore,
  assignments,
  directPartner,
  partnerStoreCode,
} from './regional-directory.js';
import { acceptsOrder } from '../../administrator/order-work.mjs';
import { operatorCode } from '../../services/dispatch.mjs';
import { orderStore } from './order-store.js';
import { approvedApplication, owner } from './role-applications.js';
import { createTextStorage } from './storage.js';

// Dispatch changes the job, never the account.
export const accountAgentCode = 'AG-104';
export const previewStore = createTextStorage('tc.preview.operator.mitra', '', 'sessionStorage');

export const storeCode = (email = owner()) =>
  operatorCode('mitra', email) ||
  (email === owner() && directPartner()
    ? partnerStoreCode(directPartner(), email)
    : email === 'ayu@example.com'
      ? previewStore.read() || 'MT-201'
      : '');
export const availabilityOwner = (role, email = owner()) =>
  role === 'mitra' && !approvedApplication('mitra', email)
    ? 'preview-' + (storeCode(email) || 'MT-201')
    : email;

export function visibleOrder(role, order, email = owner(), assignment = null) {
  if ((role === 'administrator' && order.regional) || role === 'partner') return false;
  if (!acceptsOrder(role, order)) return false;
  if (role === 'agen') {
    const assigned = order.sessionOrder
      ? order.agentCode
      : orderStore(order).read().agentCode || order.agentCode;
    return Boolean(assigned) && assigned === operatorCode('agen', email);
  }
  if (role !== 'mitra') return !order.assignedRole || role === 'administrator';
  const cluster = assignment?.cluster || directPartner();
  if (
    cluster &&
    !assignment &&
    (order.sessionOrder ? order.regionalArea : 'Kota Malang') !==
      regionalStore(cluster).read().profile.storeArea
  )
    return false;
  if (
    cluster &&
    (order.sessionOrder
      ? order.regional !== cluster
      : !assignments().some(r => r.cluster === cluster && r.area === 'Kota Malang'))
  ) {
    return false;
  }
  const code = assignment?.code || storeCode(email);
  return Boolean(code) && (order.agentCode || 'MT-201') === code;
}

export function canReport(role, order) {
  return visibleOrder(role, order) && (!order.assignedRole || role === order.assignedRole);
}
