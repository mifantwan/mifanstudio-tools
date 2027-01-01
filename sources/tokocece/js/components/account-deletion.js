import { regionalOrder, clusterOrdersFor } from './regional-work.js';
import { assignments, clusterId, routeFor, regionalStore } from './regional-directory.js';
import { pendingClusterReviews } from './work-review.js';
import { regionRequests } from './agent-regions.js';
import { samples as buyerSamples } from '../../accounts/order-samples.mjs';
import { personalFile } from '../../accounts/order-path.mjs';
import { samples as adminSamples } from '../../administrator/order-samples.mjs';
import { workflows } from '../../administrator/order-actions.mjs';
import { orderRecord } from '../../administrator/order-tools.mjs';
import { workState } from '../../administrator/order-work.mjs';
import { operatorCode } from '../../services/dispatch.mjs';
import {
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';
import { activeRole, currentRole, pendingRole } from './account-view.js';
import { setAgenAvailability, stampWib } from './agent-settings.js';
import { findOrder, orderStore, ownsOrder, readOrders } from './order-store.js';
import { accountAgentCode, availabilityOwner, storeCode, visibleOrder } from './preview-staff.js';
import {
  applications,
  approvedApplication,
  deletedAccounts,
  demoLogin,
  identity,
  isAccountClosed,
  owner,
  tracks,
} from './role-applications.js';
import { createJsonStorage } from './storage.js';

export { deletedAccounts, isAccountClosed };

export const deletionRequests = createJsonStorage(
  'tokocece.account.deletion-requests.v1',
  () => [],
  'sessionStorage',
  Array.isArray,
);

function orderType(order) {
  if (order.purchase) return 'purchase';
  return order.sourcing ? 'sourcing' : order.service ? 'inspection' : 'product';
}

function staticAdminRecords() {
  return adminSamples.map(order => {
    const type = orderType(order);
    const file = 'order-' + order.id.toLowerCase() + '.html';
    return {
      ...orderRecord(order, type),
      file,
      reportFile: file.replace('.html', '-report.html'),
    };
  });
}

function isSessionOrderActive(order) {
  if (!order || order.status === 'cancelled') return false;
  if (order.status === 'pending' || order.status === 'failed') return true;
  const adminRecord = sessionOrderToAdminRecord(order);
  if (!adminRecord) {
    return true;
  }
  const steps = sessionOrderWorkflowSteps(
    adminRecord.type,
    Boolean(adminRecord.paid),
    adminRecord.venue,
  );
  const computed = workState(adminRecord, orderStore(adminRecord, steps.length).read(), steps);
  return Boolean(computed.active);
}

function sessionOrderLabel(order) {
  const first = order.items?.[0]?.name || 'Pesanan';
  const extra = (order.items?.length || 0) > 1 ? ` + ${order.items.length - 1} lainnya` : '';
  return first + extra;
}

function sessionOrderStatusText(order) {
  if (order.status === 'pending') return 'Menunggu pembayaran / verifikasi';
  if (order.status === 'failed') return 'Pembayaran tertunda';
  const adminRecord = sessionOrderToAdminRecord(order);
  if (adminRecord) {
    const steps = sessionOrderWorkflowSteps(
      adminRecord.type,
      Boolean(adminRecord.paid),
      adminRecord.venue,
    );
    return workState(adminRecord, orderStore(adminRecord, steps.length).read(), steps).status;
  }
  return 'Sedang diproses';
}

function ownsBuyerSamples(email, role) {
  if (email !== 'ayu@example.com') return false;
  if (identity.read() === 'ayu@example.com') return true;
  return !identity.read() && !demoLogin.read() && (role === 'user' || !role);
}

export function activePersonalOrders(
  email = owner(),
  { inAdmin = false, role = currentRole() } = {},
) {
  const active = new Map();
  const staticIds = new Set(buyerSamples.map(item => item.id));

  for (const order of readOrders()) {
    if (!ownsOrder(order, email)) continue;
    if (staticIds.has(order.id)) continue;
    if (!isSessionOrderActive(order)) continue;
    const href = inAdmin
      ? personalFile('recent', 'details') + '?id=' + encodeURIComponent(order.id)
      : 'orders/recent/details.html?id=' + encodeURIComponent(order.id);
    active.set(order.id, {
      id: order.id,
      name: sessionOrderLabel(order),
      status: sessionOrderStatusText(order),
      scope: 'personal',
      scopeLabel: 'Belanja pribadi',
      href,
    });
  }

  if (ownsBuyerSamples(email, role)) {
    for (const sample of buyerSamples) {
      const savedSession = findOrder(sample.id);
      if (savedSession?.status === 'cancelled') continue;
      const steps = workflows[sample.id] || [];
      if (!steps.length && sample.step >= sample.progress.length - 1) continue;
      const record = orderRecord(sample, orderType(sample));
      const computed = workState(record, orderStore(record, steps.length).read(), steps);
      if (!computed.active) continue;
      const slug = sample.id.toLowerCase();
      const href = inAdmin ? personalFile(slug, 'details') : `orders/${slug}/details.html`;
      active.set(sample.id, {
        id: sample.id,
        name: sample.name,
        status: computed.status,
        scope: 'personal',
        scopeLabel: 'Pesanan & layanan',
        href,
      });
    }
  }

  return [...active.values()];
}

export function activeWorkOrders(role = 'agen', email = owner(), assignment = null) {
  if (role === 'partner') {
    const cluster = clusterId(email);
    if (!cluster) return [];
    const state = regionalStore(cluster).read();
    const activeAreas = assignments()
      .filter(row => row.cluster === cluster)
      .map(row => row.area);
    return [
      ...(state.connections || [])
        .filter(c => c.linked || ['active', 'pending', 'linking'].includes(c.status))
        .map(c => ({
          id: c.id,
          name: c.name,
          scopeLabel: 'Konfigurasi klaster',
          status: 'Konfigurasi aktif atau menunggu hasil',
          href:
            c.kind === 'payment'
              ? '../partner/payments.html?view=3'
              : '../partner/notifications.html',
        })),
      ...(state.outbox || [])
        .filter(job => !job.closed)
        .map(job => ({
          id: job.id,
          name: job.subject,
          scopeLabel: 'Antrean pengiriman',
          status: 'Pengiriman belum selesai',
          href: '../partner/notifications.html?view=5',
        })),
      ...pendingClusterReviews(cluster).map(item => ({
        id: item.id,
        name: item.summary || 'Usulan klaster',
        scopeLabel: 'Persetujuan klaster',
        status: 'Masih ada pengajuan menunggu keputusan',
        href:
          item.actor === email ? '../partner/index.html?view=2' : '../partner/index.html?view=1',
      })),
      ...regionRequests
        .read()
        .filter(req => req.status === 'pending' && activeAreas.includes(req.proposed?.city))
        .map(req => ({
          id: req.id,
          name: req.email + ' → ' + req.proposed.city,
          scopeLabel: 'Usulan pindah wilayah',
          status: 'Putuskan usulan anggota terlebih dahulu',
          href: '../partner/team.html?view=1',
        })),
      ...activeAreas.map(area => ({
        id: area,
        name: area,
        scopeLabel: 'Wilayah aktif',
        status: 'Lepas wilayah sebelum menutup akun',
        href: '../partner/regions.html',
      })),
      ...clusterOrdersFor(cluster)
        .filter(o => o.blocked)
        .map(o => ({
          id: o.id,
          name: o.serviceName || o.id,
          scopeLabel: 'Pesanan klaster ' + cluster,
          status: 'Belum tuntas / belum terekonsiliasi',
          href: '../partner/orders.html',
        })),
    ];
  }
  const staticRows = staticAdminRecords();
  const staticIds = new Set(staticRows.map(r => r.id));
  const sessionRows = readOrders()
    .filter(o => !staticIds.has(o.id))
    .map(sessionOrderToAdminRecord)
    .filter(Boolean);
  const records = [...sessionRows, ...staticRows].filter(record =>
    visibleOrder(role, record, email, assignment),
  );
  const code =
    assignment?.code || (role === 'mitra' ? storeCode(email) : operatorCode(role, email));
  const active = code
    ? readOrders()
        .filter(o => (assignment ? routeFor(o)?.cluster === assignment.cluster : routeFor(o)))
        .map(regionalOrder)
        .filter(
          o => (o.worker === code || (assignment && o.worker === assignment.cluster)) && o.blocked,
        )
        .map(o => ({
          id: o.id,
          name: o.serviceName,
          status: 'Tugas atau pembayaran belum selesai',
          scope: 'work',
          href: 'order.html',
        }))
    : [];

  for (const record of records) {
    const steps = record.sessionOrder
      ? sessionOrderWorkflowSteps(record.type, Boolean(record.paid), record.venue)
      : workflows[record.id] || [];
    const computed = workState(record, orderStore(record, steps.length).read(), steps);
    if ((!computed.active && !computed.held) || active.some(o => o.id === record.id)) continue;
    active.push({
      id: record.id,
      name: record.name,
      status: computed.status,
      task: computed.task,
      scope: 'work',
      scopeLabel: role === 'agen' ? 'Tugas COD Agen' : 'Pesanan kerja',
      href: computed.report ? record.reportFile : record.file,
    });
  }
  return active;
}

export function activeOrdersForDeletion(
  role = currentRole() || 'user',
  email = owner(),
  { inAdmin = role !== 'user', includeBuyer = true } = {},
) {
  if (role === 'user' || !role) {
    return activePersonalOrders(email, { inAdmin, role: 'user' });
  }
  const byId = new Map();
  for (const work of activeWorkOrders(role, email)) byId.set(work.id, work);
  if (includeBuyer) {
    for (const personal of activePersonalOrders(email, { inAdmin: true, role })) {
      if (!byId.has(personal.id)) byId.set(personal.id, personal);
    }
  }
  return [...byId.values()];
}

export function latestDeletionRequest(email = owner(), role = 'agen') {
  return deletionRequests.read().find(item => item.email === email && item.role === role) || null;
}

export function pendingDeletionRequests(role = '') {
  return deletionRequests
    .read()
    .filter(item => item.status === 'pending' && (!role || item.role === role));
}

export function activeWorkRolesForAccount(email = owner()) {
  const roles = new Set(tracks.filter(r => Boolean(approvedApplication(r, email))));
  if (email === owner()) {
    const active = currentRole();
    if (tracks.includes(active) && !isAccountClosed(email, active)) roles.add(active);
  }
  if (email === 'ayu@example.com' && !isAccountClosed(email, 'agen') && !roles.has('mitra')) {
    if (identity.read() === 'ayu@example.com' || demoLogin.read()) {
      roles.add('agen');
    }
  }
  return [...roles];
}

export function submitDeletionRequest({
  email = owner(),
  role = 'agen',
  scope = 'agen_only',
  includeBuyer,
  verifiedVia = 'code',
  reason = '',
  details = '',
} = {}) {
  const cleanReason = String(reason || '').trim();
  if (!cleanReason) return { error: 'Pilih atau tulis alasan penghapusan akun.' };
  const resolvedIncludeBuyer =
    typeof includeBuyer === 'boolean' ? includeBuyer : scope === 'with_buyer';
  const blocking = activeOrdersForDeletion(role, email, {
    inAdmin: true,
    includeBuyer: resolvedIncludeBuyer,
  });
  if (blocking.length) {
    return {
      error: `Tidak dapat mengajukan penghapusan akun selama masih ada ${blocking.length} pesanan aktif.`,
    };
  }
  const list = deletionRequests.read();
  if (list.some(item => item.email === email && item.role === role && item.status === 'pending')) {
    return {
      error: 'Permintaan penghapusan akun sebelumnya masih menunggu tinjauan administrator.',
    };
  }
  const code =
    role === 'mitra'
      ? storeCode(email)
      : role === 'agen'
        ? operatorCode('agen', email) || accountAgentCode
        : operatorCode(role, email) || role.toUpperCase();
  const record = {
    id: 'DEL-' + role.toUpperCase().slice(0, 2) + '-' + Date.now().toString(36).toUpperCase(),
    email,
    role,
    scope: resolvedIncludeBuyer ? 'with_buyer' : 'agen_only',
    includeBuyer: resolvedIncludeBuyer,
    verifiedVia,
    operatorCode: code,
    reason: cleanReason,
    details: String(details || '').trim(),
    createdAt: stampWib(),
    status: 'pending',
    note: '',
    decidedAt: '',
  };
  const saved = deletionRequests.write([
    record,
    ...list.filter(
      item => !(item.email === email && item.role === role && item.status !== 'pending'),
    ),
  ]);
  if (!saved) return { error: 'Gagal menyimpan permintaan di sesi peramban.' };
  if (['agen', 'mitra'].includes(role))
    setAgenAvailability('paused', availabilityOwner(role, email));
  return { record };
}

export function cancelDeletionRequest(email = owner(), role = 'agen') {
  const list = deletionRequests.read();
  const next = list.filter(
    item => !(item.email === email && item.role === role && item.status === 'pending'),
  );
  if (next.length === list.length) return false;
  const saved = deletionRequests.write(next);
  if (saved && ['agen', 'mitra'].includes(role))
    setAgenAvailability('available', availabilityOwner(role, email));
  return saved;
}

export function decideDeletionRequest(id, status, note = '') {
  if ((currentRole() || 'administrator') !== 'administrator') {
    return { error: 'Hanya administrator yang dapat memutuskan permintaan ini.' };
  }
  const list = deletionRequests.read();
  const record = list.find(item => item.id === id && item.status === 'pending');
  if (!record) return { error: 'Permintaan sudah diproses atau tidak ditemukan.' };
  const cleanNote = String(note || '').trim();
  if (status === 'rejected' && !cleanNote) {
    return { error: 'Tulis alasan penolakan untuk diketahui pemilik akun.' };
  }
  if (status === 'approved') {
    const blocking = activeOrdersForDeletion(record.role, record.email, {
      inAdmin: true,
      includeBuyer: Boolean(record.includeBuyer),
    });
    if (blocking.length) {
      return {
        error: `Penghapusan ditahan karena akun masih memiliki ${blocking.length} pesanan aktif.`,
      };
    }
  }
  Object.assign(record, {
    status,
    note: cleanNote,
    decidedAt: stampWib(),
  });
  if (!deletionRequests.write(list)) {
    return { error: 'Keputusan belum tersimpan di sesi peramban.' };
  }
  if (status === 'approved') {
    if (record.role === 'partner') {
      const targetCluster =
        approvedApplication('partner', record.email)?.id ||
        (record.email === 'partner@contoh.com' ? 'PW-01' : '');
      if (targetCluster) {
        const store = regionalStore(targetCluster);
        const state = store.read();
        if (state.profile?.direct) {
          state.profile.direct = false;
          store.write(state);
        }
      }
    }
    const apps = applications.read();
    const updatedApps = apps.filter(
      app => !(app.owner === record.email && app.role === record.role),
    );
    if (updatedApps.length !== apps.length) applications.write(updatedApps);
    const entries = [
      {
        id: record.id,
        email: record.email,
        role: record.role,
        includeBuyer: Boolean(record.includeBuyer),
        deletedAt: record.decidedAt,
        reason: record.reason,
        approvedBy: 'Administrator',
      },
    ];
    if (record.includeBuyer) {
      entries.push({
        id: record.id + '-BUYER',
        email: record.email,
        role: 'user',
        deletedAt: record.decidedAt,
        reason: record.reason + ' (beserta akun pembeli)',
        approvedBy: 'Administrator',
      });
    }
    deletedAccounts.write([...entries, ...deletedAccounts.read()]);
  }
  return { record };
}

export function completeBuyerDeletion(email = owner(), reason = 'Permintaan pemilik akun') {
  const workRolesActive = activeWorkRolesForAccount(email);
  if (workRolesActive.length) {
    return {
      error:
        'Akun memiliki peran kerja aktif (' +
        workRolesActive.join(', ') +
        '). Ajukan penutupan peran kerja melalui persetujuan Administrator terlebih dahulu.',
    };
  }
  const workJobs = [...activeWorkOrders('agen', email), ...activeWorkOrders('mitra', email)];
  if (workJobs.length) {
    return {
      error: `Akun masih memiliki ${workJobs.length} pesanan kerja aktif yang harus diselesaikan terlebih dahulu.`,
    };
  }
  const blocking = activePersonalOrders(email, { inAdmin: false, role: 'user' });
  if (blocking.length) {
    return {
      error: `Akun tidak dapat dihapus karena masih ada ${blocking.length} pesanan atau layanan aktif.`,
    };
  }
  const receipt = {
    id: 'DEL-USR-' + Date.now().toString(36).toUpperCase(),
    email,
    role: 'user',
    deletedAt: stampWib(),
    reason,
  };
  deletedAccounts.write([receipt, ...deletedAccounts.read()]);
  identity.write('');
  demoLogin.write('');
  activeRole.write('');
  pendingRole.write('');
  return { receipt };
}
