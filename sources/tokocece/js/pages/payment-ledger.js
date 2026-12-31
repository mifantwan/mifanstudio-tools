import { visibleOrder } from '../components/preview-staff.js';
import { sessionOrderToAdminRecord } from '../../services/seller-visit.mjs';
import { jakartaDay as day } from '../../administrator/booking.mjs';
import { orderStatus } from './shopping/progress.js';
import { personalFile } from '../../accounts/order-path.mjs';
import { ownsOrder, readOrders } from '../components/order-store.js';
import { owner } from '../components/role-applications.js';
import { storeCode } from '../components/preview-staff.js';
import { createJsonStorage } from '../components/storage.js';
import { orderStore } from './admin-order-state.js';
import { workflows } from '../../administrator/order-actions.mjs';
export function purchases(samples, orders = readOrders()) {
  const entries = new Map(
    (owner() === 'ayu@example.com' ? samples : []).map(o => [
      o.id,
      {
        ...o,
        date: day(o.time),
        note: o.method,
        detail: 'DOKU (simulasi) · ' + o.method,
        url: personalFile(o.id.toLowerCase(), 'payment'),
      },
    ]),
  );
  for (const o of orders) {
    if (!ownsOrder(o) || o.status !== 'paid' || !Number.isSafeInteger(o.due) || o.due <= 0)
      continue;
    const at = o.history?.findLast(e => e.status === 'paid')?.at ?? o.created;
    if (!at) continue;
    entries.set(o.id, {
      id: o.id,
      date: day(at),
      name: o.items.map(item => item.name).join(', '),
      amount: o.due,
      note: 'Lunas',
      kind: orderStatus(o).kind,
      detail: 'DOKU (simulasi) · ' + o.method,
      url: personalFile('recent', 'payment') + '?id=' + encodeURIComponent(o.id),
    });
  }
  return [...entries.values()];
}

export function earnings(jobs, role, receipts, orders = readOrders()) {
  const share = sharePercent(role);
  const assigned = orders
    .filter(order => order.items.some(line => line.booking))
    .map(sessionOrderToAdminRecord)
    .filter(job => job?.assignedRole === role && visibleOrder(role, job))
    .map(job => ({ ...job, roles: [role] }));
  return [...jobs, ...assigned]
    .filter(
      job =>
        job.roles.includes(role) && (!['agen', 'mitra'].includes(role) || visibleOrder(role, job)),
    )
    .flatMap(job => {
      const state = orderStore(job).read();
      const steps = workflows[job.id] ?? [];
      const paid =
        job.paid || state.events[steps.findIndex(([, result]) => result === 'Pembayaran diterima')];
      if (!paid || state.ticket?.open) return [];
      const receipt = receipts[job.id];
      const confirmed = !!state.report;
      const amount = receipt?.amount ?? Math.round((job.price * share) / 100);
      return [
        {
          id: job.id,
          name: job.name,
          amount,
          url: job.file,
          date: receipt?.date || day(state.report?.time || paid),
          note:
            share +
            '% · ' +
            (receipt
              ? 'Diterima · ' + receipt.reference
              : confirmed
                ? 'Menunggu pencairan'
                : 'Estimasi · laporan belum selesai'),
          kind: receipt ? 'received' : confirmed ? 'waiting' : 'draft',
          detail: [receipt?.reference, receipt?.destination].filter(Boolean).join(' · '),
          destination: receipt?.destination,
          received: !!receipt,
          role,
          canRecord: confirmed && !receipt,
        },
      ];
    });
}
export const sharePercent = role => (role === 'partner' ? 12 : 70);
export function receiptStore(role) {
  return createJsonStorage(
    'tokocece.receipts.' + role + '.' + owner() + (role === 'mitra' ? '.' + storeCode() : ''),
    () =>
      owner() === 'ayu@example.com' && (role !== 'mitra' || storeCode() === 'MT-201')
        ? createJsonStorage('tokocece.receipts.' + role, () => ({}), 'sessionStorage').read()
        : {},
    'sessionStorage',
    v => !!v && typeof v === 'object',
  );
}
