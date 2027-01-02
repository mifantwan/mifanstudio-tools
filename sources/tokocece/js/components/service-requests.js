// Local preview. Resolve identities and assignments again at every transition.
import { currentRole } from './account-view.js';
import { owner } from './role-applications.js';
import { createJsonStorage } from './storage.js';
import { readOrders, ownsOrder } from './order-store.js';
import { regionalOrder } from './regional-work.js';
import { clusterId, directPartner, partnerStoreCode, routeFor } from './regional-directory.js';
import { serviceReady } from './client-session.js';
import { operatorCode } from '../../services/dispatch.mjs';
import { storeCode } from './preview-staff.js';

const requests = createJsonStorage(
  'tc.service.requests.v1',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export const subjects = {
  complaint: 'Komplain pesanan',
  reschedule: 'Usulan perubahan jadwal',
  escort: 'Pendampingan ke kurir',
  shipping: 'Pengemasan dan pengiriman',
  parts: 'Penggantian komponen',
  extension: 'Perpanjangan Titip Cari',
  safety: 'Laporkan aktivitas mencurigakan',
  support: 'Bantuan akun',
  coverage: 'Layanan wilayah tanpa Partner',
  capacity: 'Tinjauan kuota wilayah',
  handoff: 'Permintaan pengalihan tugas',
};
const extras = ['escort', 'shipping', 'parts', 'extension'];
export const requestStates = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  shipped: 'Resi tercatat',
  rejected: 'Ditolak',
  withdrawn: 'Ditarik',
  escalated: 'Diteruskan ke Administrator',
};

export function activityRole() {
  const role = currentRole();
  if (role === 'partner') return clusterId() && serviceReady(clusterId()) ? role : '';
  return ['user', 'agen', 'mitra'].includes(role) ? role : '';
}

export function staffAssignment(order, role = currentRole(), includeReported = false) {
  if (
    !['agen', 'mitra', 'partner'].includes(role) ||
    order.status !== 'paid' ||
    ownsOrder(order) ||
    order.owner === owner()
  )
    return false;
  const task = regionalOrder(order);
  if (!task.worker || (task.done && !includeReported) || task.held) return false;
  if (role === 'partner') {
    const id = directPartner();
    return (
      !!id && routeFor(order)?.cluster === id && [id, partnerStoreCode(id)].includes(task.worker)
    );
  }
  return task.worker === (role === 'mitra' ? storeCode() : operatorCode('agen'));
}

function optionsForOrder(order, role) {
  if (ownsOrder(order))
    return order.status === 'paid'
      ? [
          'complaint',
          ...(order.items.some(i => i.booking) &&
          !regionalOrder(order).done &&
          !regionalOrder(order).held
            ? ['reschedule']
            : []),
        ]
      : [];
  if (!order.member || !order.owner || !staffAssignment(order, role, true)) return [];
  if (regionalOrder(order).done) return [role === 'agen' ? 'escort' : 'shipping'];
  const types = ['handoff'];
  if (order.items.some(i => i.booking)) types.push('reschedule');
  if (order.items.some(i => i.service === 'titip-cari')) types.push('extension');
  if (role === 'agen') types.push('escort');
  else {
    types.push('shipping');
    if (order.items.some(i => i.prepaidService)) types.push('parts');
  }
  return types;
}

export function requestOptions() {
  const role = activityRole();
  if (!role) return [];
  const choices = readOrders().flatMap(order =>
    optionsForOrder(order, role).map(type => ({ type, orderId: order.id })),
  );
  if (role === 'partner') choices.push({ type: 'capacity' });
  return [...choices, { type: 'support' }, { type: 'safety' }, { type: 'coverage' }];
}

function destination(order, type) {
  if (!order) return 'Administrator';
  if (extras.includes(type) || (type === 'reschedule' && !ownsOrder(order))) return 'Pembeli';
  const job = regionalOrder(order);
  if (type === 'reschedule') return job.worker ? 'Petugas' : 'Administrator';
  const cluster = routeFor(order)?.cluster;
  if (ownsOrder(order) && currentRole() === 'partner') return 'Administrator';
  if (
    !cluster ||
    cluster === 'unassigned' ||
    [cluster, partnerStoreCode(cluster)].includes(job.worker) ||
    (currentRole() === 'partner' && clusterId() === cluster)
  )
    return 'Administrator';
  return 'Partner Wilayah';
}
function responsible(item) {
  if (item.actor === owner() || !item.orderId) return false;
  const order = readOrders().find(o => o.id === item.orderId);
  if (!order || (order.owner === owner() && item.to !== 'Pembeli') || order.status !== 'paid')
    return false;
  const role = currentRole();
  if (item.to === 'Pembeli') {
    const job = regionalOrder(order);
    return (
      ownsOrder(order) &&
      order.owner === item.recipient &&
      job.worker === item.worker &&
      (item.status !== 'pending' ||
        ((!job.done || ['shipping', 'escort'].includes(item.type)) && !job.held))
    );
  }
  if (item.to === 'Petugas')
    return (
      staffAssignment(order, role, item.status !== 'pending') &&
      regionalOrder(order).worker === item.recipient
    );
  if (ownsOrder(order) || item.to !== 'Partner Wilayah' || role !== 'partner') return false;
  const id = clusterId();
  return (
    !!id &&
    id === item.recipient &&
    serviceReady(id) &&
    routeFor(order)?.cluster === id &&
    ![id, partnerStoreCode(id)].includes(regionalOrder(order).worker)
  );
}

export function myRequests() {
  if (!activityRole()) return [];
  return requests
    .read()
    .filter(item => (item.actor === owner() && item.role === currentRole()) || responsible(item));
}

export function createRequest({ type, orderId, detail, amount, packing, shipment, schedule }) {
  if (!requestOptions().some(o => o.type === type && o.orderId === orderId))
    throw Error('Pesanan atau peran telah berubah.');
  const order = orderId && readOrders().find(o => o.id === orderId);
  const to = destination(order, type);
  const list = requests.read();
  if (!detail?.trim() || detail.trim().length > 500)
    throw Error('Isi rincian permintaan hingga 500 karakter.');
  if (
    list.some(
      i =>
        i.type === type &&
        i.orderId === orderId &&
        ((i.actor === owner() && i.role === currentRole()) ||
          ['reschedule', 'shipping', 'escort'].includes(type)) &&
        (i.status === 'pending' ||
          (['approved', 'shipped'].includes(i.status) && ['escort', 'shipping'].includes(type))),
    )
  )
    throw Error('Permintaan ini sudah tercatat.');
  if (type === 'reschedule') {
    const time = Date.parse(schedule + '+07:00');
    if (!Number.isFinite(time) || time <= Date.now())
      throw Error('Pilih waktu mendatang dalam WIB.');
    detail = schedule.replace('T', ' ') + ' WIB · ' + detail;
  }
  const money =
    type === 'escort'
      ? 50000
      : type === 'shipping'
        ? Number(packing) + Number(shipment)
        : type === 'parts'
          ? Number(amount)
          : 0;
  if (
    ![money, ...(type === 'shipping' ? [Number(packing), Number(shipment)] : [])].every(
      n => Number.isSafeInteger(n) && n >= 0,
    ) ||
    (type === 'shipping' &&
      (!money || !String(packing ?? '').trim() || !String(shipment ?? '').trim())) ||
    (type === 'parts' && !String(amount ?? '').trim())
  )
    throw Error('Periksa nominal biaya.');
  const item = {
    id: 'REQ-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
    type,
    orderId,
    worker: order && regionalOrder(order).worker,
    detail: detail.trim(),
    money,
    to,
    actor: owner(),
    role: currentRole(),
    status: 'pending',
    created: Date.now(),
    ...(type === 'shipping' ? { packing: Number(packing), shipment: Number(shipment) } : {}),
    recipient:
      to === 'Petugas'
        ? regionalOrder(order).worker
        : to === 'Pembeli'
          ? order.owner
          : to === 'Partner Wilayah'
            ? routeFor(order).cluster
            : null,
  };
  requests.write([item, ...list], { throwOnError: true });
  return item;
}

function canRecordShipment(item) {
  if (
    !item ||
    item.status !== 'approved' ||
    !['shipping', 'escort'].includes(item.type) ||
    item.actor !== owner() ||
    item.role !== activityRole()
  )
    return false;
  const order = readOrders().find(o => o.id === item.orderId);
  return (
    order &&
    order.owner === item.recipient &&
    staffAssignment(order, item.role, true) &&
    regionalOrder(order).worker === item.worker
  );
}

export function recordShipment(id, carrier, tracking) {
  const list = requests.read();
  const item = list.find(i => i.id === id);
  if (!canRecordShipment(item)) throw Error('Periksa persetujuan dan penugasan pengiriman.');
  carrier = carrier?.trim();
  tracking = tracking?.trim().toUpperCase();
  if (!carrier || carrier.length > 60 || !tracking || !/^[A-Z0-9][A-Z0-9-]{3,39}$/.test(tracking))
    throw Error('Isi kurir dan nomor resi 4–40 karakter berupa huruf, angka atau tanda hubung.');
  if (list.some(i => i.tracking === tracking && i.carrier.toLowerCase() === carrier.toLowerCase()))
    throw Error('Resi sudah tercatat.');
  Object.assign(item, {
    status: 'shipped',
    carrier,
    tracking,
    approvedAt: item.at,
    at: Date.now(),
  });
  requests.write(list, { throwOnError: true });
  return item;
}

export function requestActions(item) {
  if (canRecordShipment(item)) return ['shipped'];
  if (item.status !== 'pending') return [];
  if (item.actor === owner())
    return item.role === currentRole() && item.type !== 'safety' ? ['withdrawn'] : [];
  if (!responsible(item)) return [];
  return item.to === 'Partner Wilayah' ? ['escalated'] : ['approved', 'rejected'];
}

export function respondRequest(id, status, note = '') {
  const list = requests.read();
  const item = list.find(i => i.id === id);
  if (!item || item.status !== 'pending') throw Error('Permintaan sudah diproses.');
  if (!activityRole() || !requestActions(item).includes(status))
    throw Error('Anda tidak berwenang atas permintaan ini.');
  if (['escalated', 'rejected'].includes(status) && !note.trim())
    throw Error('Tuliskan alasan atau rekomendasi terlebih dahulu.');
  Object.assign(item, { status, note: note.trim().slice(0, 300), at: Date.now(), by: owner() });
  requests.write(list, { throwOnError: true });
  return item;
}
