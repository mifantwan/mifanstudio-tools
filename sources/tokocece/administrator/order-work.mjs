import { sellerNotice } from '../services/seller-notice.mjs';
// Shared work rules for the unified Pesanan kerja queue, order detail, and print eligibility.
export const queues = [
  ['all', 'Semua'],
  ['active', 'Perlu tindakan'],
  ['assigned', 'Tugas baru'],
  ['sellerAlert', 'Balasan penjual'],
  ['unscheduled', 'Atur jadwal'],
  ['today', 'Hari ini'],
  ['upcoming', 'Mendatang'],
  ['late', 'Lewat jadwal'],
  ['report', 'Menunggu laporan'],
  ['ship', 'Siap kirim'],
  ['review', 'Perlu ditinjau'],
  ['done', 'Selesai'],
];

export function orderBadgeTone({ review, done, status }) {
  if (review) return 'warning';
  if (done || status === 'Paket diterima') return 'success';
  return 'info';
}

export function acceptsOrder(role, order) {
  if (order.sessionOrder && order.type === 'inspection')
    return (
      !!order.paid &&
      (role === 'administrator' ||
        (role === order.assignedRole &&
          (role === 'agen'
            ? order.venue === 'seller' && order.category === 'laptop'
            : role === 'mitra' && order.venue === 'store')))
    );
  if (role === 'agen')
    return order.type === 'inspection' && order.venue === 'seller' && order.category === 'laptop';
  if (role === 'mitra')
    return order.type === 'purchase' || (order.type === 'inspection' && order.venue === 'store');
  return role === 'administrator' || role === 'partner';
}

export function workState(record, state, steps) {
  const count = state.events.length;
  const status = steps[count - 1]?.[1] ?? record.status;
  const paymentAt = state.events[steps.findIndex(([, result]) => result === 'Pembayaran diterima')];
  const paid = record.paid || paymentAt;
  const done = count === steps.length;
  const next = steps[count]?.[0];
  const ticket = state.ticket;
  const held = !!ticket?.open;
  const review = held || (!paid && !done);
  const ship = !held && status === 'Paket disiapkan';
  const service = record.type !== 'product' && !done;
  const tracking = state.tracking || record.number || '';
  const source = held ? 'Otomatis' : count || state.log?.length ? 'Operator' : record.source;
  const needsReport =
    !state.report &&
    ((record.type === 'inspection' && (done || status === 'Inspeksi berlangsung')) ||
      (record.type === 'purchase' && status === 'Barang dibeli'));
  const coordinating = record.sellerDelivery && !held && count === 1;
  const task = coordinating
    ? sellerNotice(state.sellerReply)
    : !held && needsReport
      ? 'Tulis laporan'
      : held
        ? 'Tinjau permintaan'
        : ship && !tracking
          ? 'Masukkan resi'
          : next || 'Selesai';
  return {
    ...record,
    slot: state.slot ?? record.slot ?? '',
    agentCode: state.agentCode || record.agentCode || '',
    sellerName: state.sellerName || record.sellerName || '',
    sellerPhone: state.sellerPhone || record.sellerPhone || '',
    address: state.sellerLocation || record.address || '',
    sellerAlert: coordinating && ['confirmed', 'contact'].includes(state.sellerReply),
    needsReport,
    status,
    paid,
    done: done && !needsReport,
    report: needsReport && !held,
    assigned: Boolean(record.assignedRole && !held && !count),
    active: !done || needsReport,
    review,
    ship,
    service: service || needsReport,
    tracking,
    source,
    task,
    held,
    next,
    all: true,
  };
}
