import { sessionOrderToAdminRecord } from '../../services/seller-visit.mjs';
import { workRoles, personalPath } from './account-view.js';
import { applications, owner, states } from './role-applications.js';
import { regionRequests } from './agent-regions.js';
import { twoStep, securityLogs } from './agent-settings.js';
import { readOrders, ownsOrder, findOrder } from './order-store.js';
import { proofFor, proofLabels } from './payment-proof.js';
import { assignedServices, workspace } from './regional-work.js';
import { reviews } from './work-review.js';
import { latestDeletionRequest } from './account-deletion.js';
import {
  activityRole,
  requestActions,
  myRequests,
  requestStates,
  subjects,
  staffAssignment,
} from './service-requests.js';
import { activeConnection } from './regional-connections.js';
import { waitingProofs } from '../pages/regional/dom.js';
import { formatRupiah as price } from '../../ssr/format.mjs';
import { createJsonStorage } from './storage.js';

export const labels = { user: 'Pembeli', ...workRoles };
export const readStore = (role, email) =>
  createJsonStorage(
    'tc.activity.read.' + role + '.' + email,
    () => [],
    'sessionStorage',
    Array.isArray,
  );
export const version = row => JSON.stringify([row.id, row.status, row.at]);

function proposals(role) {
  const records = myRequests().map(item => {
    const sent = item.actor === owner();
    const actions = requestActions(item);
    const target = sent
      ? 'Untuk ' + item.to
      : 'Dari ' +
        (item.to === 'Petugas' || item.type === 'complaint' ? 'Pembeli' : labels[item.role]);
    const detail = [
      item.detail,
      item.type === 'shipping' &&
        'Kemasan ' + price(item.packing) + ' · Ongkir ' + price(item.shipment),
      item.money && 'Total tambahan ' + price(item.money),
      item.note && 'Tanggapan · ' + item.note,
      item.tracking && item.carrier + ' · Resi ' + item.tracking,
    ]
      .filter(Boolean)
      .join('\n');
    return {
      id: item.id,
      type: item.type,
      title: subjects[item.type],
      detail,
      preview: [item.orderId, item.money && price(item.money), target].filter(Boolean).join(' · '),
      meta: [item.id, item.orderId, target].filter(Boolean).join(' · '),
      status: actions.includes('shipped') ? 'Disetujui · Catat resi' : requestStates[item.status],
      bucket: actions.includes('shipped')
        ? 'action'
        : item.status === 'pending'
          ? sent
            ? 'sent'
            : 'action'
          : 'history',
      at: item.at || item.created,
      actions,
      proposal: true,
    };
  });
  if (role === 'user') return records;
  for (const item of reviews(role)) {
    const sent = item.actor === owner();
    // Do not display raw review snapshots. They can contain secrets and unrelated accounts.
    const notes = [];
    for (const change of item.changes || []) {
      if (change.key.startsWith('tokocece.receipts.')) {
        const before = JSON.parse(change.before || '{}');
        for (const [id, receipt] of Object.entries(JSON.parse(change.after || '{}'))) {
          if (receipt && JSON.stringify(before[id]) !== JSON.stringify(receipt))
            notes.push(
              id +
                ' · ' +
                price(receipt.amount) +
                ' · Ref. akhir ' +
                String(receipt.reference || '').slice(-4),
            );
        }
      }
      if (!change.key.startsWith('tokocece.admin.order.')) continue;
      const report = JSON.parse(change.after)?.report;
      if (report?.note) notes.push(report.note);
    }
    records.push({
      id: item.id,
      review: true,
      title: item.summary,
      meta: [
        sent
          ? 'Untuk ' + (role === 'partner' ? 'Administrator' : 'Partner Wilayah')
          : labels[item.role] + ' · ' + item.actor,
        item.area || item.cluster,
      ].join(' · '),
      detail: [...notes, item.reason].filter(Boolean).join('\n'),
      status: requestStates[item.status],
      bucket: item.status === 'pending' ? (sent ? 'sent' : 'action') : 'history',
      at: item.at || item.created,
      actions: !sent && item.status === 'pending' ? ['rejected', 'approved'] : [],
    });
  }
  return records;
}

function jobPath(job) {
  if (job.items.some(i => i.booking)) {
    const record = sessionOrderToAdminRecord(job);
    if (record) return 'administrator/' + record.file;
    return 'administrator/order.html';
  }
  if (activityRole() === 'partner')
    return 'partner/orders.html?view=2&order=' + encodeURIComponent(job.id);
  return 'administrator/index.html#laporan-' + encodeURIComponent(job.id);
}

function regionalQueue() {
  const { orders, regionQueue, cluster, storeCode, state } = workspace();
  const destination = activeConnection(state, 'payment');
  const unsettled = orders.filter(
    o =>
      o.status === 'paid' &&
      o.owner !== owner() &&
      o.done &&
      !o.held &&
      !o.settled &&
      ![cluster, storeCode].includes(o.worker),
  );
  const delayed = state.outbox.filter(j => !j.closed && j.status === 'temporary').length;
  return [
    ...(delayed
      ? [
          {
            id: 'delivery',
            title: 'Notifikasi tertunda',
            meta: delayed + ' pengiriman perlu diperiksa',
            status: 'Periksa kanal',
            href: 'partner/notifications.html?view=5',
          },
        ]
      : []),
    ...orders
      .filter(o => staffAssignment(o))
      .map(o => ({
        id: 'job/' + o.id,
        title: o.serviceName,
        meta: o.id + ' · ' + o.area,
        status: 'Tugas toko',
        href: jobPath(o),
      })),
    ...waitingProofs().map(p => ({
      id: 'proof/' + p.key,
      title: 'Periksa bukti pembayaran',
      meta: p.id || p.key,
      status: 'Verifikasi',
      href: 'partner/payments.html?view=1#proof-' + encodeURIComponent(p.key),
    })),
    ...regionQueue
      .filter(r => r.email !== owner())
      .map(r => ({
        id: 'transfer/' + r.id,
        title: 'Usulan pindah wilayah',
        meta: r.proposed.city,
        status: 'Tinjau',
        href: 'partner/team.html?view=1#transfer-' + encodeURIComponent(r.id),
      })),
    ...orders
      .filter(
        o =>
          o.owner !== owner() &&
          !ownsOrder(o) &&
          o.status === 'paid' &&
          !o.done &&
          !o.held &&
          !o.worker,
      )
      .map(o => ({
        id: 'assign/' + o.id,
        title: 'Penugasan layanan',
        meta: o.id + ' · ' + o.area,
        status: 'Belum ditugaskan',
        href: 'partner/orders.html?view=1&order=' + encodeURIComponent(o.id),
      })),
    ...(unsettled.length && !destination
      ? [
          {
            id: 'payment/setup',
            title: 'Atur tujuan pembayaran',
            meta: unsettled.length + ' mutasi menunggu pencocokan',
            type: 'payment',
            status: 'Belum aktif',
            cta: 'Atur',
            href: 'partner/payments.html?view=3',
          },
        ]
      : unsettled.map(o => ({
          id: 'ledger/' + o.id,
          title: 'Cocokkan mutasi',
          meta: o.id + ' · ' + o.area,
          status: 'Rekonsiliasi',
          href: 'partner/payments.html?view=2#ledger-' + encodeURIComponent(o.id),
        }))),
  ].map(row => ({ ...row, bucket: 'action' }));
}

export function activityFeed() {
  const role = activityRole();
  if (!role) return [];
  const rows = proposals(role);
  const security =
    role === 'partner'
      ? 'partner/profile.html?view=3'
      : role === 'user'
        ? 'accounts/user/security.html'
        : 'administrator/' + role + '-security.html';
  if (!twoStep() && role !== 'user')
    rows.push({
      id: '2fa',
      bucket: 'action',
      title: 'Aktifkan verifikasi dua langkah',
      meta: 'Wajib untuk akun kerja',
      status: 'Keamanan',
      href: security,
    });
  for (const log of securityLogs())
    rows.push({
      id: 'log/' + log.at + '/' + log.action,
      title: log.action,
      meta: log.at,
      bucket: 'history',
      status: 'Keamanan',
      href: security,
    });
  const orders = readOrders();
  if (!orders.some(o => o.id === 'TC-1039')) orders.push(findOrder('TC-1039', orders));
  for (const order of orders.filter(o => ownsOrder(o))) {
    const proof = proofFor(order.id);
    const due = ['pending', 'failed'].includes(order.status);
    const pending = due && proof?.status === 'waiting';
    const tab = due ? 'payment' : 'details';
    const href =
      personalPath(role, order.id === 'TC-1039' ? 'tc-1039' : 'recent', tab) +
      '?id=' +
      encodeURIComponent(order.id);
    rows.push({
      id: 'order/' + order.id,
      title: order.id + ' · ' + order.items[0].name,
      meta: 'Belanja pribadi · ' + price(order.due),
      bucket: pending ? 'sent' : due ? 'action' : 'history',
      cta: pending
        ? 'Cek bukti'
        : due
          ? proof?.status === 'revise'
            ? 'Ganti bukti'
            : 'Bayar'
          : 'Rincian',
      at: proof?.history?.at(-1)?.at || order.history?.at(-1)?.at || order.created,
      status:
        (due && proofLabels[proof?.status]) ||
        {
          paid: 'Lunas',
          pending: 'Bayar pesanan',
          cancelled: 'Dibatalkan',
          failed: 'Pembayaran gagal',
        }[order.status],
      href,
    });
  }
  if (role === 'user') {
    for (const item of applications.read().filter(a => a.owner === owner())) {
      const edit = ['paid', 'revise'].includes(item.status);
      rows.push({
        id: 'join/' + item.id,
        title: 'Pendaftaran ' + labels[item.role],
        meta: item.note || item.id,
        status: states[item.status],
        bucket: edit ? 'action' : item.status === 'pending' ? 'sent' : 'history',
        href: ['agen', 'mitra', 'partner'].includes(item.role)
          ? 'accounts/' + item.role + (edit ? '/apply.html' : '/review.html')
          : 'accounts/user/upgrade.html',
      });
    }
  } else if (role === 'partner') {
    const pending = rows.filter(r => r.review && r.bucket === 'sent');
    rows.push(
      ...regionalQueue().filter(r => !pending.some(p => p.title.includes(r.meta.split(' · ')[0]))),
    );
  } else {
    for (const item of regionRequests
      .read()
      .filter(r => r.email === owner() && (r.role || 'agen') === role)) {
      rows.push({
        id: 'move/' + item.id,
        title: 'Pindah wilayah',
        meta: item.proposed.city,
        status: requestStates[item.status],
        bucket: item.status === 'pending' ? 'sent' : 'history',
        href: 'administrator/' + role + '-region.html',
      });
    }
    const jobs = [
      ...assignedServices(),
      ...orders.filter(o => o.items.some(i => i.booking) && staffAssignment(o)),
    ];
    for (const job of jobs) {
      if (rows.some(r => r.review && r.bucket === 'sent' && r.title.includes(job.id))) continue;
      rows.push({
        id: 'job/' + job.id,
        title: job.serviceName || job.items[0].name,
        meta: job.id,
        status: 'Tugas aktif',
        bucket: 'action',
        href: jobPath(job),
      });
    }
  }
  const close = latestDeletionRequest(owner(), role);
  if (close)
    rows.push({
      id: 'close/' + close.id,
      title: 'Penutupan akun',
      meta: labels[role],
      status: requestStates[close.status] || close.status,
      bucket: close.status === 'pending' ? 'sent' : 'history',
    });
  const priority = { action: 0, sent: 1, history: 2 };
  // Put decisions awaiting a person ahead of routine reminders.
  const rank = row =>
    row.bucket !== 'action' ? 0 : row.actions?.length ? 0 : row.id === '2fa' ? 2 : 1;
  return rows.sort(
    (a, b) =>
      priority[a.bucket] - priority[b.bucket] || rank(a) - rank(b) || (b.at || 0) - (a.at || 0),
  );
}
