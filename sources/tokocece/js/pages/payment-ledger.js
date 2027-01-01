import { SERVICE_SHARES } from '../../regional/policy.mjs';
import { assignments, directPartner, partnerStoreCode } from '../components/regional-directory.js';
import { clusterOrdersFor } from '../components/regional-work.js';
import { operatorCode } from '../../services/dispatch.mjs';
import { visibleOrder, storeCode } from '../components/preview-staff.js';
import { sessionOrderToAdminRecord } from '../../services/seller-visit.mjs';
import { jakartaDay as day } from '../../administrator/booking.mjs';
import { orderStatus } from './shopping/progress.js';
import { personalFile } from '../../accounts/order-path.mjs';
import { ownsOrder, readOrders } from '../components/order-store.js';
import { owner } from '../components/role-applications.js';
import { createJsonStorage } from '../components/storage.js';
import { orderStore } from './admin-order-state.js';
import { workflows } from '../../administrator/order-actions.mjs';

export function purchases(samples, orders = readOrders()) {
  const entries = new Map(
    (['ayu@example.com', 'partner@contoh.com'].includes(owner()) ? samples : []).map(o => [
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
      line: o.items[0],
      detail: 'DOKU (simulasi) · ' + o.method,
      url: personalFile('recent', 'payment') + '?id=' + encodeURIComponent(o.id),
    });
  }
  return [...entries.values()];
}

function regionalOperatorEarnings(role, receipts) {
  if (!['agen', 'mitra'].includes(role)) return [];
  const partnerCluster = role === 'mitra' ? directPartner() : '';
  const codes = new Set(
    [
      role === 'mitra' ? storeCode() : operatorCode(role),
      partnerCluster,
      partnerCluster ? partnerStoreCode(partnerCluster) : '',
    ].filter(Boolean),
  );
  if (!codes.size) return [];
  const share = sharePercent(role);
  const clusters = [...new Set(assignments().map(r => r.cluster))];
  return clusters.flatMap(cluster =>
    clusterOrdersFor(cluster)
      .filter(
        order =>
          !order.booking &&
          codes.has(order.worker) &&
          order.status === 'paid' &&
          !order.held &&
          order.owner !== owner(),
      )
      .map(order => {
        const receipt = receipts[order.id];
        const confirmed = Boolean(order.done);
        const basis = order.serviceDue ?? order.due;
        const amount = receipt?.amount ?? Math.round((basis * share) / 100);
        const paidAt = order.history?.findLast(e => e.status === 'paid')?.at ?? order.created;
        return {
          id: order.id,
          name: order.serviceName || order.id,
          amount,
          url: partnerCluster ? '../partner/orders.html?view=2' : 'order.html',
          date: receipt?.date || day(order.report?.time || paidAt || Date.now()),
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
          received: Boolean(receipt),
          role,
          canRecord: confirmed && !receipt,
        };
      }),
  );
}

export function earnings(jobs, role, receipts, orders = readOrders()) {
  const share = sharePercent(role);
  const assigned = orders
    .filter(order => order.items.some(line => line.booking))
    .map(sessionOrderToAdminRecord)
    .filter(job => job?.assignedRole === role && visibleOrder(role, job))
    .map(job => ({ ...job, roles: [role] }));
  const rows = [...jobs, ...assigned]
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
  const seen = new Set(rows.map(row => row.id));
  for (const extra of regionalOperatorEarnings(role, receipts)) {
    if (!seen.has(extra.id)) {
      seen.add(extra.id);
      rows.push(extra);
    }
  }
  return rows;
}

export const sharePercent = role =>
  role === 'partner' ? SERVICE_SHARES.partner : SERVICE_SHARES.operator;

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
