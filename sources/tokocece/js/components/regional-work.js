import { serviceReady } from './client-session.js';
import {
  directPartner,
  changeRegion,
  clusterStamp,
  partnerStoreCode,
  assignments,
  clusterId,
  regionalStore,
  routeFor,
} from './regional-directory.js';
import { currentRole } from './account-view.js';
import { readOrders, now, orderStore } from './order-store.js';
import { approvedOperators, roster, findOperator, operatorCode } from '../../services/dispatch.mjs';
import {
  approvedApplication,
  isAccountClosed,
  owner,
  permittedRoles,
} from './role-applications.js';
import { proofs } from './payment-proof.js';
import { agenAvailability } from './agent-settings.js';
import { availabilityOwner, storeCode } from './preview-staff.js';
import { regionRequests } from './agent-regions.js';
import { storeBrand } from './store-brand.js';
import { manageConnection, activeConnection, connectionLabel } from './regional-connections.js';
import {
  queueDelivery,
  updateDelivery,
  matchSettlement,
  summarizeRegionalLedger,
} from './regional-operations.js';
import { channels, notices, requiresMitraWorkshop, serviceFee } from '../../regional/policy.mjs';
import { deletionRequests } from './account-deletion.js';

const ROSTER_EMAILS = {
  'AG-104': 'ayu@example.com',
  'AG-108': 'agen@contoh.com',
  'MT-202': 'mitra@contoh.com',
};

function resolveOperatorState(person) {
  const email = person.email || ROSTER_EMAILS[person.code] || '';
  const operator = person.operator || (person.code?.startsWith('MT-') ? 'mitra' : 'agen');
  if (email && isAccountClosed(email, operator)) {
    return { closed: true, paused: true, email };
  }
  if (
    email &&
    operator === 'agen' &&
    person.code === 'AG-104' &&
    approvedApplication('mitra', email)
  ) {
    return { closed: true, paused: true, email };
  }
  const pendingDeletion =
    Boolean(email) &&
    deletionRequests
      .read()
      .some(item => item.email === email && item.role === operator && item.status === 'pending');
  const availabilityKey =
    operator === 'mitra'
      ? email && approvedApplication('mitra', email)
        ? email
        : email === 'mitra@contoh.com'
          ? email
          : 'preview-' + person.code
      : email;
  const pausedBySelf = Boolean(availabilityKey) && agenAvailability(availabilityKey) === 'paused';
  return {
    closed: false,
    paused: pendingDeletion || pausedBySelf,
    email,
  };
}

export function regionalOrder(order) {
  const route = routeFor(order);
  const area = route?.area;
  const booking = order.items.find(line => line.booking)?.booking;
  const { ticket, report } = orderStore(order).read();
  const job = (route?.cluster && regionalStore(route.cluster).read()?.jobs?.[order.id]) || {};
  const worker = booking?.agentCode || job.worker;
  const done = job.done || report?.time;
  const completionNote = job.note || report?.note || '';
  const pendingProof = proofs
    .read()
    .some(p => (p.key === order.id || p.id === order.id) && p.status !== 'verified');
  const blocked = Boolean(
    ticket?.open ||
    pendingProof ||
    (order.status !== 'cancelled' && (!done || order.status !== 'paid' || !job.settled)),
  );
  return {
    ...order,
    area,
    booking,
    worker,
    report,
    done,
    completionNote,
    blocked,
    held: Boolean(ticket?.open || pendingProof),
    settled: job.settled,
    serviceDue: serviceFee(order),
    serviceName: order.items
      .filter(line => line.service || line.booking || line.prepaidService)
      .map(line => line.name)
      .join(', '),
  };
}

export function clusterOrdersFor(cluster) {
  const state = regionalStore(cluster).read();
  const seeded = Array.isArray(state.clusterOrders) ? state.clusterOrders : [];
  const live = readOrders().filter(order => routeFor(order)?.cluster === cluster);
  const byId = new Map();
  for (const item of [...live, ...seeded]) {
    if (item?.id && !byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()].map(regionalOrder);
}

// Non-booking jobs belong to the assigned operator. The coordinator can read
// the resulting report after review, but has no completion action on their behalf.
export function assignedServices() {
  const role = currentRole();
  if (!['agen', 'mitra'].includes(role)) return [];
  const code = role === 'mitra' ? storeCode() : operatorCode(role);
  if (!code) return [];
  return [...new Set(assignments().map(r => r.cluster))].flatMap(cluster =>
    clusterOrdersFor(cluster)
      .filter(
        order =>
          !order.booking &&
          order.worker === code &&
          order.owner !== owner() &&
          order.status === 'paid' &&
          !order.done &&
          !order.held &&
          routeFor(order)?.cluster === cluster,
      )
      .map(order => ({ ...order, cluster })),
  );
}

export function reportService(id, note) {
  const task = assignedServices().find(o => o.id === id);
  if (!task || !note.trim()) throw Error('Periksa tugas dan isi hasil layanan.');
  const store = orderStore(task);
  store.write(
    {
      ...store.read(),
      regionalCompletion: { id, cluster: task.cluster, area: task.area, worker: task.worker },
      report: { time: now(), note: note.trim() },
    },
    { throwOnError: true },
  );
}

export function workspace() {
  const cluster = clusterId();
  if (!serviceReady(cluster)) throw Error('Hubungkan dan sinkronkan server utama terlebih dahulu.');
  if (!cluster || currentRole() !== 'partner' || permittedRoles()?.has('partner') === false) {
    throw Error('Masuk sebagai Partner Wilayah.');
  }
  const state = regionalStore(cluster).read();
  const stamp = clusterStamp(cluster);
  const areas = assignments()
    .filter(row => row.cluster === cluster)
    .map(row => row.area);
  state.profile ??= {
    name: '',
    phone: '',
    email: '',
    direct: false,
    storeName: '',
    storeArea: '',
    storeAddress: '',
  };
  state.connections ??= [];
  state.outbox ??= [];
  state.members ??= [];
  state.removed ??= [];
  state.paused ??= [];
  state.overrides ??= {};
  state.jobs ??= {};
  state.alerts ??= [];
  state.history ??= [];

  const storeCode = partnerStoreCode(cluster);
  const store = findOperator(storeCode);
  const syncedBrandName = storeBrand(storeCode).read().name;
  if (state.profile.direct && syncedBrandName && syncedBrandName !== state.profile.storeName) {
    state.profile.storeName = syncedBrandName;
  }

  const people = [
    ...state.members,
    ...roster,
    ...approvedOperators('agen'),
    ...approvedOperators('mitra'),
  ];
  const orders = clusterOrdersFor(cluster);
  const seenKeys = new Set();
  const team = areas.flatMap(area =>
    people
      .filter(
        person =>
          (!state.profile.direct || person.code !== storeCode) &&
          person.area?.split(', ').includes(area),
      )
      .flatMap(person => {
        const key = area + '/' + person.code;
        if (seenKeys.has(key)) return [];
        const opState = resolveOperatorState(person);
        if (opState.closed) return [];
        seenKeys.add(key);
        const activeJobs = orders.filter(
          o => o.area === area && o.worker === person.code && o.status === 'paid' && !o.done,
        ).length;
        return [
          {
            ...person,
            ...(opState.email && !person.email ? { email: opState.email } : {}),
            ...state.overrides[key],
            area,
            key,
            activeJobs,
            paused: state.paused.includes(key) || opState.paused,
            removed: state.removed.includes(key),
          },
        ];
      }),
  );

  const regionQueue = regionRequests
    .read()
    .filter(req => req.status === 'pending' && areas.includes(req.proposed?.city));

  const ledger = summarizeRegionalLedger(orders, state.jobs);

  return {
    cluster,
    stamp,
    state,
    areas,
    storeCode,
    store,
    team: team.filter(p => !p.removed),
    removed: team.filter(p => p.removed),
    regionQueue,
    orders,
    ledger,
  };
}

// Only validated store commands can mark a write as immediate.
const ownService = Symbol('own-mitra');
export const isOwnService = intent => intent === ownService;
// Partners can prepare and test connections locally. Switching active destinations
// still goes through the regional review queue.
const connectionSetup = Symbol('connection-setup');
export const isConnectionSetup = intent => intent === connectionSetup;

export function servesOrder(work, order) {
  return (
    directPartner() === work.cluster &&
    order.area === work.state.profile.storeArea &&
    routeFor(order)?.cluster === work.cluster &&
    order.owner !== owner()
  );
}

export function canTakeOrder(work, order) {
  return servesOrder(work, order) && agenAvailability(availabilityOwner('mitra')) === 'available';
}

function updateProfile({ state }, data) {
  const name = (data.get('name') || '').trim();
  const phone = (data.get('phone') || '').trim();
  const email = (data.get('email') || '').trim();
  if (!name) throw Error('Isi nama koordinator.');
  if (phone !== state.profile.phone)
    state.alerts = state.alerts.filter(key => !key.endsWith('WhatsApp'));
  if (email !== state.profile.email)
    state.alerts = state.alerts.filter(key => !key.endsWith('Email'));
  Object.assign(state.profile, { name, phone, email });
  return 'Profil kerja diperbarui.';
}

function updateStore({ state, areas, store, storeCode, cluster, orders }, data) {
  const wantsDirect = data.has('direct');
  const nextArea = wantsDirect ? data.get('storeArea') : state.profile.storeArea;
  const nextAddress =
    data.get('storeAddress')?.trim() || state.profile.storeAddress || store?.address || '';
  const nextStoreName =
    data.get('storeName')?.trim() ||
    storeBrand(storeCode).read().name ||
    state.profile.storeName ||
    store?.name ||
    '';

  if (
    state.profile.direct &&
    (!wantsDirect ||
      nextArea !== state.profile.storeArea ||
      nextAddress !== state.profile.storeAddress) &&
    orders.some(o => [cluster, storeCode].includes(o.worker) && o.blocked)
  ) {
    throw Error('Tuntaskan tugas pribadi dan rekonsiliasi pembayaran terlebih dahulu.');
  }

  const profile = {
    ...state.profile,
    direct: wantsDirect,
    storeCode,
    storeName: nextStoreName,
    operator: owner(),
    storeArea: nextArea,
    storeAddress: nextAddress,
  };
  if (profile.direct && !profile.storeName) throw Error('Isi nama toko Mitra.');
  if (profile.direct) {
    if (!areas.length || !areas.includes(profile.storeArea)) {
      throw Error('Pilih wilayah aktif untuk lokasi toko Mitra.');
    }
    if (!profile.storeAddress) {
      throw Error('Isi alamat lengkap toko Mitra.');
    }
    if (profile.storeName) {
      const currentBrand = storeBrand(storeCode).read();
      storeBrand(storeCode).write(
        { ...currentBrand, name: profile.storeName },
        { intent: ownService, throwOnError: true },
      );
    }
  }
  const previousDirect = Boolean(state.profile.direct);
  state.profile = profile;
  if (previousDirect !== profile.direct) {
    return profile.direct
      ? 'Mode Mitra tunggal diaktifkan · ' + storeCode + ' (' + profile.storeArea + ').'
      : 'Mode Mitra tunggal dinonaktifkan · Fokus koordinasi wilayah.';
  }
  return 'Pengaturan Mitra disimpan.';
}

export function eligible(work, order) {
  const mitraOnly =
    requiresMitraWorkshop(order) ||
    order.items.some(
      line => line.service === 'titip-cari' && line.category && line.category !== 'laptop',
    );
  return work.team.filter(
    person =>
      person.area === order.area &&
      !person.paused &&
      (!mitraOnly || person.operator === 'mitra') &&
      person.code !== order.worker &&
      (!person.email || person.email !== order.owner),
  );
}

// In dual mode the coordinator cannot pick their own store. Use the available
// local workload and rotate equal candidates by order number.
export function automaticWorker(work, order) {
  const pool = eligible(work, order)
    .map(person => person.code)
    .sort();
  if (canTakeOrder(work, order)) pool.unshift(work.cluster);
  if (!pool.length) return '';
  const candidates = pool.map(code => {
    const assigned = work.orders.filter(
      o =>
        o.status === 'paid' &&
        (o.worker === code || (code === work.cluster && o.worker === work.storeCode)),
    );
    return {
      code,
      busy: assigned.filter(o => !o.done).length,
      total: assigned.length,
      last: Math.max(0, ...assigned.map(o => o.created || 0)),
    };
  });
  candidates.sort((a, b) => a.busy - b.busy || a.total - b.total || a.last - b.last);
  const first = candidates[0];
  const tied = candidates.filter(
    c => c.busy === first.busy && c.total === first.total && c.last === first.last,
  );
  const number = Number(order.id.match(/\d+$/)?.[0]) || 1;
  return tied[(number - 1) % tied.length].code;
}

function manageMember(work, action, data) {
  const { team, removed, state, areas } = work;

  const name = data.get('name')?.trim();
  const phone = data.get('phone')?.trim();
  const address = data.get('address')?.trim();
  if (action === 'create') {
    const area = data.get('area');
    const operator = data.get('operator');
    if (!areas.includes(area) || !['agen', 'mitra'].includes(operator) || !name) {
      throw Error('Periksa wilayah, nama, dan peran anggota.');
    }
    if (operator === 'mitra' && !address) {
      throw Error('Isi alamat toko untuk pendaftaran Mitra toko.');
    }
    if (
      [...team, ...removed].some(
        p => p.area === area && p.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw Error('Nama sudah terdaftar di wilayah ini.');
    }
    state.members.push({
      name,
      area,
      operator,
      phone,
      address: operator === 'mitra' ? address : '',
      code: (operator === 'mitra' ? 'MT-' : 'AG-') + crypto.randomUUID().slice(0, 6).toUpperCase(),
      role: operator === 'agen' ? 'Agen pemeriksa' : 'Mitra toko',
    });
    return name + ' terdaftar di ' + area + '.';
  }
  throw Error('Hanya pemilik yang dapat mengubah data dan kesiapan kerja.');
}

function decideRegionalTransfer(work, data) {
  const reqId = data.get('requestId');
  const decision = data.get('decision');
  const note = (data.get('note') || '').trim();
  if (!['approved', 'rejected'].includes(decision)) {
    throw Error('Pilih keputusan tinjauan wilayah.');
  }
  if (decision === 'rejected' && !note) {
    throw Error('Isi alasan penolakan usulan wilayah.');
  }
  const list = regionRequests.read();
  const record = list.find(
    r => r.id === reqId && r.status === 'pending' && work.areas.includes(r.proposed?.city),
  );
  if (!record || record.email === owner())
    throw Error('Usulan wilayah sudah diproses atau berada di luar wilayah Anda.');
  Object.assign(record, {
    status: decision,
    note: decision === 'rejected' ? note : '',
    reviewedBy: work.cluster,
  });
  if (!regionRequests.write(list)) {
    throw Error('Keputusan belum tersimpan di sesi peramban.');
  }
  return (
    record.email +
    ' · ' +
    record.proposed.city +
    (decision === 'approved' ? ' disetujui.' : ' ditolak.')
  );
}

function handleOrderMutation(work, action, data) {
  const { state, orders, cluster } = work;
  const order = orders.find(item => item.id === data.get('id'));
  if (
    !order ||
    order.status !== 'paid' ||
    order.held ||
    !work.areas.includes(order.area) ||
    Boolean(order.done) !== (action === 'settle')
  ) {
    throw Error('Periksa kembali status pesanan.');
  }
  if (action === 'settle') {
    const reference = (data.get('reference') || '').trim();
    if (
      order.settled ||
      !reference ||
      [cluster, work.storeCode].includes(order.worker) ||
      order.owner === owner() ||
      Object.values(state.jobs).some(j => j.settled === reference)
    ) {
      throw Error('Gunakan referensi unik dan pemeriksa independen (bukan pesanan sendiri).');
    }
    const destination = activeConnection(state, 'payment');
    if (!destination || data.get('destination') !== destination.id) {
      throw Error('Aktifkan dan periksa alamat pembayaran klaster terlebih dahulu.');
    }
    const statement = matchSettlement(order, data, destination);
    state.jobs[order.id] = {
      ...state.jobs[order.id],
      statement,
      settled: statement.matched ? reference : null,
      destination: connectionLabel(destination),
      destinationId: destination.id,
    };
    return {
      topic: 'payments',
      message:
        order.id +
        (statement.matched
          ? ' direkonsiliasi · '
          : ' perlu diperiksa · ' + statement.reason + ' · ') +
        reference,
    };
  }
  if (action === 'assign' && !order.booking && !order.worker) {
    const worker = data.get('worker');
    if (
      work.state.profile.direct &&
      work.state.profile.storeArea === order.area &&
      worker !== automaticWorker(work, order)
    )
      throw Error('Penugasan otomatis berubah. Muat ulang daftar pesanan.');
    if (
      worker === cluster
        ? !canTakeOrder(work, order)
        : !eligible(work, order).some(person => person.code === worker)
    ) {
      throw Error('Pilih petugas aktif di wilayah ' + order.area + '.');
    }
    state.jobs[order.id] = { ...state.jobs[order.id], worker };
    return {
      immediate: worker === cluster,
      topic: 'orders',
      message: order.id + ' ditugaskan ke ' + worker + '.',
    };
  }
  if (
    action === 'finish' &&
    order.worker === cluster &&
    servesOrder(work, order) &&
    !order.booking
  ) {
    const note = (data.get('note') || '').trim();
    if (!note) throw Error('Isi ringkasan hasil layanan.');
    state.jobs[order.id] = {
      ...state.jobs[order.id],
      worker: order.worker,
      done: now(),
      note,
    };
    return {
      immediate: true,
      topic: 'orders',
      message: order.id + ' selesai dikerjakan.',
    };
  }
  throw Error('Penugasan berubah. Muat ulang halaman.');
}

const silentOutboxActions = new Set(['notifications', 'connection', 'delivery', 'profile']);

export function updateWorkspace(cluster, action, data) {
  const work = workspace();
  if (work.cluster !== cluster) throw Error('Akun berubah. Muat ulang halaman.');
  if (['team', 'edit', 'remove', 'restore'].includes(action))
    throw Error('Hanya pemilik yang dapat mengubah data dan kesiapan kerja.');
  const { state, team, orders } = work;

  if (['regions', 'replace', 'release'].includes(action)) {
    const previous = data.get('previous') || '';
    const area = data.get('area') || '';
    if (previous) {
      if (state.profile.direct && state.profile.storeArea === previous) {
        throw Error(
          'Pindahkan atau nonaktifkan toko Mitra pribadi di wilayah ini terlebih dahulu.',
        );
      }
      if (orders.some(o => o.area === previous && o.blocked)) {
        throw Error('Tuntaskan pesanan layanan dan rekonsiliasi pembayaran di ' + previous + '.');
      }
      if (team.some(p => p.area === previous)) {
        throw Error(
          'Masih ada anggota aktif di ' + previous + '. Tunggu permintaan pindah dari anggota.',
        );
      }
      if (
        regionRequests.read().some(r => r.status === 'pending' && r.proposed?.city === previous)
      ) {
        throw Error('Putuskan usulan pindah wilayah ke ' + previous + ' terlebih dahulu.');
      }
    }
    if (!area && action !== 'release') throw Error('Pilih wilayah tujuan.');
    changeRegion(area, previous);
    const regionMsg = previous
      ? previous + ' dilepas.' + (area ? ' ' + area + ' terdaftar.' : '')
      : area + ' terdaftar.';
    const latestState = regionalStore(cluster).read();
    const delivery = queueDelivery(
      latestState,
      'team',
      regionMsg,
      action + ':' + (area || previous),
    );
    latestState.history.unshift({
      message: regionMsg,
      target: area || previous,
      actor: owner(),
      action,
      at: Date.now(),
      delivery,
    });
    regionalStore(cluster).write(latestState, { throwOnError: true });
    return regionMsg;
  }

  let message = '';
  let topic = 'team';
  let immediate = false;
  let setup = false;

  if (action === 'delivery') {
    message = updateDelivery(state, data);
    setup = true;
  } else if (action === 'connection') {
    message = manageConnection(work, data);
    setup = !['activate', 'disable'].includes(data.get('operation'));
    topic = data.get('kind') === 'payment' ? 'payments' : 'team';
  } else if (action === 'create') {
    message = manageMember(work, action, data);
  } else if (action === 'region-transfer') {
    message = decideRegionalTransfer(work, data);
  } else if (action === 'own-mitra') {
    message = updateStore(work, data);
    immediate = true;
  } else if (action === 'profile') {
    message = updateProfile(work, data);
  } else if (action === 'notifications') {
    const allowed = Object.keys(notices).flatMap(t =>
      channels
        .filter(
          c =>
            activeConnection(state, c) &&
            (c === 'Email' ? state.profile.email : state.profile.phone),
        )
        .map(c => t + c),
    );
    state.alerts = allowed.filter(value => data.getAll('alerts').includes(value));
    setup = true;
    message = 'Preferensi notifikasi disimpan.';
  } else {
    const outcome = handleOrderMutation(work, action, data);
    immediate = outcome.immediate;
    message = outcome.message;
    topic = outcome.topic;
  }

  const target =
    data.get('delivery') ||
    data.get('connection') ||
    data.get('requestId') ||
    data.get('key') ||
    data.get('id') ||
    data.get('area') ||
    cluster;

  const delivery = silentOutboxActions.has(action)
    ? []
    : queueDelivery(state, topic, message, action + ':' + target + ':' + message);

  state.history.unshift({
    message,
    target,
    actor: owner(),
    action,
    at: Date.now(),
    delivery,
    evidence: data.get('reference')?.trim(),
    request: data.get('request'),
  });
  regionalStore(cluster).write(state, {
    throwOnError: true,
    intent: setup ? connectionSetup : immediate ? ownService : undefined,
  });
  return message;
}
