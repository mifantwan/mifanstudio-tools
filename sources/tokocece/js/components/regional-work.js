import {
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
import { approvedOperators, roster, findOperator } from '../../services/dispatch.mjs';
import { owner, permittedRoles } from './role-applications.js';
import { proofs } from './payment-proof.js';
import { regionRequests } from './agent-regions.js';
import { storeBrand } from './store-brand.js';
import { manageConnection, activeConnection, connectionLabel } from './regional-connections.js';
import {
  queueDelivery,
  updateDelivery,
  matchSettlement,
  summarizeRegionalLedger,
} from './regional-operations.js';
import { channels, notices } from '../../regional/policy.mjs';

export function regionalOrder(order) {
  const route = routeFor(order);
  const area = route?.area;
  const booking = order.items.find(line => line.booking)?.booking;
  const { ticket, report } = orderStore(order).read();
  const job = (route?.cluster && regionalStore(route.cluster).read().jobs[order.id]) || {};
  const worker = booking?.agentCode || job.worker;
  const done = job.done || report?.time;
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
    blocked,
    held: Boolean(ticket?.open || pendingProof),
    settled: job.settled,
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

export function workspace() {
  const cluster = clusterId();
  if (!cluster || currentRole() !== 'partner' || permittedRoles()?.has('partner') === false) {
    throw Error('Masuk sebagai Partner Wilayah.');
  }
  const state = regionalStore(cluster).read();
  const stamp = clusterStamp(cluster);
  const areas = assignments()
    .filter(row => row.cluster === cluster)
    .map(row => row.area);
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
        seenKeys.add(key);
        const activeJobs = orders.filter(
          o => o.area === area && o.worker === person.code && o.status === 'paid' && !o.done,
        ).length;
        return [
          {
            ...person,
            ...state.overrides[key],
            area,
            key,
            activeJobs,
            paused: state.paused.includes(key),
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

function updateProfile({ state, areas, store, storeCode, cluster, orders }, data) {
  const wantsDirect = data.has('direct');
  const nextArea =
    data.get('storeArea') || state.profile.storeArea || store?.area || areas[0] || '';
  const nextAddress =
    data.get('storeAddress')?.trim() || state.profile.storeAddress || store?.address || '';
  const nextStoreName =
    data.get('storeName')?.trim() ||
    state.profile.storeName ||
    storeBrand(storeCode).read().name ||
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
    name: (data.get('name') || '').trim(),
    phone: (data.get('phone') || '').trim(),
    email: (data.get('email') || '').trim(),
    direct: wantsDirect,
    storeCode,
    storeName: nextStoreName,
    operator: owner(),
    storeArea: nextArea,
    storeAddress: nextAddress,
  };
  if (!profile.name) throw Error('Isi nama koordinator.');
  if (profile.direct) {
    if (!areas.length || !areas.includes(profile.storeArea)) {
      throw Error('Pilih wilayah aktif untuk lokasi toko Mitra.');
    }
    if (!profile.storeAddress) {
      throw Error('Isi alamat lengkap toko Mitra.');
    }
    if (profile.storeName) {
      const currentBrand = storeBrand(storeCode).read();
      storeBrand(storeCode).write({ ...currentBrand, name: profile.storeName });
    }
  }
  if (profile.phone !== state.profile.phone) {
    state.alerts = state.alerts.filter(key => !key.endsWith('WhatsApp'));
  }
  if (profile.email !== state.profile.email) {
    state.alerts = state.alerts.filter(key => !key.endsWith('Email'));
  }
  const previousDirect = Boolean(state.profile.direct);
  state.profile = profile;
  if (previousDirect !== profile.direct) {
    return profile.direct
      ? 'Mode Mitra tunggal diaktifkan · ' + storeCode + ' (' + profile.storeArea + ').'
      : 'Mode Mitra tunggal dinonaktifkan · Fokus koordinasi wilayah.';
  }
  return 'Profil kerja diperbarui.';
}

export function eligible(work, order) {
  return work.team.filter(
    person =>
      person.area === order.area &&
      !person.paused &&
      person.code !== order.worker &&
      (!person.email || person.email !== order.owner),
  );
}

function manageMember(work, action, data) {
  const { team, removed, state, areas, orders } = work;
  const person = [...team, ...removed].find(p => p.key === data.get('key'));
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
  if (!person || person.removed !== (action === 'restore')) {
    throw Error('Periksa kembali status anggota.');
  }
  if (action === 'edit') {
    if (
      [...team, ...removed].some(
        p =>
          p.area === person.area &&
          p.key !== person.key &&
          p.name.toLowerCase() === name?.toLowerCase(),
      )
    ) {
      throw Error('Nama sudah terdaftar di wilayah ini.');
    }
    if (!name) throw Error('Isi nama anggota.');
    state.overrides[person.key] = {
      name,
      phone,
      ...(address ? { address } : {}),
    };
    return 'Kontak ' + name + ' diperbarui.';
  }
  if (action === 'restore') {
    state.removed = state.removed.filter(key => key !== person.key);
    return person.name + ' dipulihkan ke direktori ' + person.area + '.';
  }
  const blocker = orders.find(o => o.area === person.area && o.worker === person.code && o.blocked);
  if (blocker) {
    throw Error(blocker.id + ' belum tuntas. Selesaikan tugas, laporan, dan rekonsiliasi dahulu.');
  }
  if (
    person.email &&
    regionRequests.read().some(r => r.email === person.email && r.status === 'pending')
  ) {
    throw Error('Perubahan wilayah anggota ini masih menunggu keputusan.');
  }
  state.removed.push(person.key);
  return person.name + ' diarsipkan dari tim ' + person.area + '.';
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
  if (!record) throw Error('Usulan wilayah sudah diproses atau berada di luar wilayah Anda.');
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
  if (action === 'assign' && !order.booking) {
    const worker = data.get('worker');
    if (
      !(worker === cluster && state.profile.direct) &&
      !eligible(work, order).some(person => person.code === worker)
    ) {
      throw Error('Pilih petugas aktif di wilayah ' + order.area + '.');
    }
    state.jobs[order.id] = { ...state.jobs[order.id], worker };
    return {
      topic: 'orders',
      message: order.id + ' ditugaskan ke ' + worker + '.',
    };
  }
  if (action === 'finish' && order.worker && !order.booking) {
    const note = (data.get('note') || '').trim();
    if (!note) throw Error('Isi ringkasan hasil layanan.');
    state.jobs[order.id] = {
      ...state.jobs[order.id],
      worker: order.worker,
      done: now(),
      note,
    };
    return {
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
        throw Error('Arsipkan seluruh anggota tim di ' + previous + ' sebelum melepas wilayah.');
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

  if (action === 'delivery') {
    message = updateDelivery(state, data);
  } else if (action === 'connection') {
    message = manageConnection(work, data);
    topic = data.get('kind') === 'payment' ? 'payments' : 'team';
  } else if (['create', 'edit', 'remove', 'restore'].includes(action)) {
    message = manageMember(work, action, data);
  } else if (action === 'region-transfer') {
    message = decideRegionalTransfer(work, data);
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
    message = 'Preferensi notifikasi disimpan.';
  } else if (action === 'team') {
    const person = team.find(member => member.key === data.get('key'));
    if (!person || person.paused !== data.has('paused')) {
      throw Error('Status anggota berubah. Muat ulang halaman.');
    }
    state.paused = person.paused
      ? state.paused.filter(key => key !== person.key)
      : [...state.paused, person.key];
    message = person.name + ' · ' + person.area + (person.paused ? ' aktif kembali.' : ' dijeda.');
  } else {
    const outcome = handleOrderMutation(work, action, data);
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
  regionalStore(cluster).write(state, { throwOnError: true });
  return message;
}
