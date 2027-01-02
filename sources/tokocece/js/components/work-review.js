import { useWriteReview, createJsonStorage } from './storage.js';
import { owner, permittedRoles } from './role-applications.js';
import { currentRole } from './account-view.js';
import {
  assignments,
  clusterId,
  clusterStamp,
  directPartner,
  partnerStoreCode,
  regionalStore,
  routeFor,
} from './regional-directory.js';
import { isConnectionSetup, isOwnService } from './regional-work.js';
import { settingsStore } from './agent-settings.js';
import { availabilityOwner, storeCode } from './preview-staff.js';
import { storeBrand } from './store-brand.js';
import { queueDelivery } from './regional-operations.js';
import { operatorLocation } from '../../services/dispatch.mjs';
import { findOrder } from './order-store.js';

// Session-only simulation. The production service must authorize and commit typed
// commands server-side. Never accept browser storage values as trusted commands.
const inbox = createJsonStorage('tokocece.review.v1', () => [], 'sessionStorage', Array.isArray);
const resources = [
  [/^tc\.agent-settings\./, 'Kesiapan dan pengaturan kerja'],
  [/^tc\.store-brand\.v1\./, 'Profil toko'],
  [/^tc\.profile\.v1\.|^tc-account-photo\.|^tc\.preview\.names$/, 'Profil dan alamat'],
  [/^tokocece\.admin\.order\./, 'Pesanan dan laporan'],
  [/^tokocece\.receipts\.|^tc\.payment-proofs\.v1$/, 'Pembayaran'],
  [/^tokocece\.account\.deletion-requests\.v1$/, 'Penutupan akun'],
  [/^tokocece\.regional\./, 'Operasional wilayah'],
  [/^tokocece\.service-orders\.v1$/, 'Verifikasi pembayaran'],
  [/^tc\.agen\.regions$/, 'Perpindahan wilayah'],
];
const label = key => resources.find(([pattern]) => pattern.test(key))?.[1];
const reviewer = role => (role === 'partner' ? 'administrator' : 'partner');

export function pendingClusterReviews(cluster) {
  if (!cluster) return [];
  return inbox.read().filter(item => item.status === 'pending' && item.cluster === cluster);
}

function context(role, changes) {
  const actor = owner();
  let cluster, area;
  if (role === 'partner') cluster = clusterId();
  else {
    const key = changes.find(c => c.key.startsWith('tokocece.admin.order.'))?.key;
    const order = key && findOrder(key.slice('tokocece.admin.order.'.length, -3));
    const route = order && routeFor(order);
    const completed = changes.find(c => c.key === key);
    const task = completed && JSON.parse(completed.after).regionalCompletion;
    if (task) {
      const current = regionalStore(task.cluster).read().jobs[task.id];
      if (!current || current.worker !== task.worker || current.done)
        throw Error('Penugasan berubah.');
    }
    area =
      route?.area ||
      task?.area ||
      operatorLocation(role, actor, role === 'mitra' ? storeCode() : '') ||
      (['ayu@example.com', 'agen@contoh.com', 'mitra@contoh.com'].includes(actor)
        ? 'Kota Malang'
        : '');
    cluster = assignments().find(row => row.area === area)?.cluster;
    if ((route && route.cluster !== cluster) || (task && task.cluster !== cluster))
      throw Error('Rute pesanan berubah.');
  }
  if (!cluster) throw Error('Belum ada pemeriksa wilayah. Perubahan tidak diterapkan.');
  return { actor, role, area, cluster, version: clusterStamp(cluster).version };
}

function canDecide(item) {
  const role = currentRole();
  return (
    item.status === 'pending' &&
    item.actor !== owner() &&
    role === reviewer(item.role) &&
    permittedRoles()?.has(role) !== false &&
    (role === 'administrator' || item.cluster === clusterId())
  );
}

export function reviews(role) {
  if (role !== currentRole()) return [];
  return inbox
    .read()
    .filter(
      item =>
        (item.actor === owner() && item.role === role) ||
        (role === currentRole() &&
          reviewer(item.role) === role &&
          (role === 'administrator' || item.cluster === clusterId()) &&
          item.actor !== owner()),
    );
}

export function decideReview(id, approve, reason = '') {
  const list = inbox.read();
  const item = list.find(row => row.id === id);
  if (!item || !canDecide(item)) throw Error('Keputusan tidak diizinkan atau sudah diproses.');
  if (!approve && !reason.trim()) throw Error('Jelaskan alasan penolakan.');
  const applied = [];
  try {
    if (approve) {
      if (
        item.version !== clusterStamp(item.cluster).version ||
        (item.area && !assignments().some(r => r.area === item.area && r.cluster === item.cluster))
      )
        throw Error('Cakupan berubah. Tolak dan minta pengajuan baru.');
      for (const c of item.changes) {
        if (c.key.startsWith('tokocece.admin.order.')) {
          const task = JSON.parse(c.after).regionalCompletion;
          if (task) {
            const job = regionalStore(item.cluster).read().jobs[task.id];
            if (!job || job.done || job.worker !== task.worker) throw Error('Penugasan berubah.');
          }
        }
        if (
          !label(c.key) ||
          !['sessionStorage', 'localStorage'].includes(c.area) ||
          globalThis[c.area].getItem(c.key) !== c.before
        )
          throw Error('Data berubah. Tolak dan minta pengajuan baru.');
      }
      for (const c of item.changes) {
        globalThis[c.area].setItem(c.key, c.after);
        applied.push(c);
      }
    }
    Object.assign(item, {
      status: approve ? 'approved' : 'rejected',
      reason: reason.trim(),
      by: owner(),
      at: Date.now(),
    });
    delete item.changes;
    inbox.write(list, { throwOnError: true });
  } catch (error) {
    for (const c of applied.reverse()) {
      const store = globalThis[c.area];
      if (c.before === null) store.removeItem(c.key);
      else store.setItem(c.key, c.before);
    }
    throw error;
  }
}

const PERSONAL_SECURITY_FIELDS = new Set([
  'twoStep',
  'twoStepActivatedAt',
  'recoveryCodes',
  'usedRecoveryCodes',
  'passwordChangedAt',
  'otherSessionsRevokedAt',
  'lockdownAt',
  'alerts',
  'auditLogs',
]);

// Personal account security (2FA TOTP, recovery codes, session revocation, password
// updates, security alerts) and private buyer shipping addresses remain outside
// operational approval and must never leak secrets into review queues.
function personalExemption(key, before, after) {
  const account = owner();
  if (key === settingsStore(account).key) {
    const prev = JSON.parse(before || '{}');
    const next = JSON.parse(after);
    const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
    const changed = [...keys].filter(
      field => JSON.stringify(prev[field]) !== JSON.stringify(next[field]),
    );
    return changed.length > 0 && changed.every(field => PERSONAL_SECURITY_FIELDS.has(field));
  }
  if (key === 'tc.profile.v1.' + account) {
    const prev = JSON.parse(before || '{}');
    const next = JSON.parse(after);
    const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
    const changed = [...keys].filter(
      field => JSON.stringify(prev[field]) !== JSON.stringify(next[field]),
    );
    return changed.length === 1 && changed[0] === 'addresses';
  }
  return false;
}

function ownMitraChange(key, before, after) {
  const cluster = directPartner();
  if (!cluster) return false;
  if (key === storeBrand(partnerStoreCode(cluster)).key) return true;
  const next = JSON.parse(after);
  const prev = JSON.parse(before || '{}');
  if (key === settingsStore(availabilityOwner('mitra')).key) {
    return (
      ['available', 'paused'].includes(next.availability) &&
      JSON.stringify({ ...prev, availability: next.availability }) === after
    );
  }
  if (!key.startsWith('tokocece.admin.order.')) return false;
  const order = findOrder(key.slice('tokocece.admin.order.'.length, -3));
  const route = order && routeFor(order);
  const profile = regionalStore(cluster).read().profile;
  const booking = order?.items.find(line => line.booking)?.booking;
  if (
    !booking ||
    order.owner === owner() ||
    order.status !== 'paid' ||
    route?.cluster !== cluster ||
    route.area !== profile.storeArea ||
    booking.area !== profile.storeArea ||
    booking.agentCode !== profile.storeCode
  )
    return false;
  const allowed = [
    'events',
    'note',
    'log',
    'report',
    'slot',
    'tracking',
    'sellerReply',
    'sellerName',
    'sellerLocation',
  ];
  return [...Object.keys(prev), ...Object.keys(next)].every(
    field => allowed.includes(field) || JSON.stringify(next[field]) === JSON.stringify(prev[field]),
  );
}

export function guardChanges(role, signal, onSubmit) {
  if (!['partner', 'agen', 'mitra'].includes(role)) return;
  const actor = owner();
  const buffer = new Map();
  let scheduled = false;
  let notifying = false;
  function flush() {
    scheduled = false;
    const changes = [...buffer.values()].filter(c => c.before !== c.after);
    buffer.clear();
    if (!changes.length) return;
    try {
      if (owner() !== actor || currentRole() !== role) throw Error('Sesi berubah.');
      const ctx = context(role, changes);
      const list = inbox.read();
      if (
        list.some(
          r =>
            r.actor === actor &&
            r.status === 'pending' &&
            r.changes.some(c => changes.some(change => change.key === c.key)),
        )
      )
        throw Error(
          'Masih ada pengajuan untuk data ini. Tunggu keputusan sebelum mengajukan ulang.',
        );
      const summary = new Set(changes.map(c => label(c.key)));
      for (const c of changes) {
        if (c.key.startsWith('tokocece.regional.') && !c.key.endsWith('.directory.v1')) {
          const snapshot = JSON.parse(c.after);
          const entry = snapshot.history?.[0];
          if (entry?.action === 'profile')
            summary.add(
              snapshot.profile.name +
                ' · ' +
                (snapshot.profile.direct ? 'Mitra tunggal' : 'Koordinasi'),
            );

          if (entry) summary.add(entry.message);
        }
        if (c.key.startsWith('tc.agent-settings.')) {
          const next = JSON.parse(c.after),
            prev = JSON.parse(c.before || '{}');
          if (next.availability !== prev.availability)
            summary.add(next.availability === 'paused' ? 'Jeda tugas baru' : 'Terima tugas baru');
          if (next.auditLogs?.[0]?.action) summary.add(next.auditLogs[0].action);
        }
        if (c.key.startsWith('tokocece.admin.order.')) {
          const next = JSON.parse(c.after);
          summary.add(c.key.split('.')[3]);
          if (next.report) summary.add('Laporan layanan');
          else if (next.log?.length) summary.add(next.log.at(-1)[0].split(' · ')[0].slice(0, 80));
        }
        if (c.key.startsWith('tc.store-brand.')) summary.add(JSON.parse(c.after).name);
      }
      list.unshift({
        ...ctx,
        id: crypto.randomUUID(),
        status: 'pending',
        created: Date.now(),
        summary: [...summary].filter(Boolean).join(' · '),
        changes,
      });
      inbox.write(list, { throwOnError: true });
      // Inbox delivery is mandatory. External delivery follows the cluster's opt-ins.
      if (role !== 'partner') {
        const store = regionalStore(ctx.cluster);
        const state = store.read();
        const channels = queueDelivery(
          state,
          'team',
          'Ada pengajuan baru dari tim. Buka Ringkasan untuk meninjau.',
          list[0].id,
        );
        if (channels.length) {
          notifying = true;
          try {
            store.write(state);
          } finally {
            notifying = false;
          }
        }
      }
      onSubmit();
    } catch (error) {
      onSubmit(error.message);
    }
  }
  useWriteReview(
    {
      peek: (area, key) => buffer.get(area + ':' + key)?.after,
      stage(area, key, after, before, intent) {
        if (notifying || !label(key)) return false;
        // Operator transfer requests already enter a pending queue for the receiving region.
        if (role !== 'partner' && ['tc.agen.regions', 'tokocece.service-orders.v1'].includes(key))
          return false;
        if (role !== 'partner' && key.startsWith('tokocece.regional.'))
          throw Error('Akses ditolak.');
        if (actor !== owner() || role !== currentRole()) throw Error('Sesi berubah.');
        if (area === 'sessionStorage' && personalExemption(key, before, after)) {
          return false;
        }
        if (role === 'partner' && area === 'sessionStorage' && isConnectionSetup(intent)) {
          // A pending review holds a snapshot of this same regional store.
          const pending = pendingClusterReviews(clusterId());
          if (buffer.size || pending.some(item => item.changes.some(change => change.key === key)))
            throw Error('Tunggu keputusan Administrator untuk pengajuan wilayah sebelumnya.');
          return false;
        }
        if (
          role === 'partner' &&
          area === 'sessionStorage' &&
          (isOwnService(intent) || ownMitraChange(key, before, after))
        ) {
          if (buffer.size) throw Error('Selesaikan pengajuan sebelumnya terlebih dahulu.');
          return false;
        }
        buffer.set(area + ':' + key, { key, area, before, after });
        if (!scheduled) {
          scheduled = true;
          queueMicrotask(flush);
        }
        return true;
      },
    },
    signal,
  );
}
