import { activeConnection } from './regional-connections.js';
import {
  MAX_OUTBOX_ATTEMPTS,
  SERVICE_SHARES,
  channels,
  notices,
  regionalShare,
  serviceFee,
} from '../../regional/policy.mjs';

export function queueDelivery(state, topic, message, dedupeKey = '') {
  const delivery = [];
  for (const channel of channels) {
    const connection = activeConnection(state, channel);
    if (!connection || !state.alerts.includes(topic + channel)) continue;
    const recipient = channel === 'Email' ? state.profile.email : state.profile.phone;
    if (!recipient) continue;
    if (
      dedupeKey &&
      state.outbox.some(
        existing =>
          existing.dedupeKey === dedupeKey && existing.channel === channel && !existing.closed,
      )
    ) {
      continue;
    }
    const job = {
      id: crypto.randomUUID(),
      dedupeKey: dedupeKey || '',
      at: Date.now(),
      channel,
      topic,
      recipient,
      connection: connection.id,
      provider: connection.providerType,
      template: connection.template,
      phoneId: connection.phoneId,
      client: connection.client,
      sender: connection.sender,
      subject: notices[topic],
      message:
        topic === 'payments'
          ? 'Ada pembaruan pembayaran di klaster wilayah Anda. Buka dasbor untuk melihat rincian bukti dan mutasi.'
          : message,
      attempt: 1,
      status: 'queued',
    };
    state.outbox.unshift(job);
    delivery.push(channel + ' · ' + connection.name);
  }
  return delivery;
}

export function updateDelivery(state, data) {
  const job = state.outbox.find(entry => entry.id === data.get('delivery'));
  if (
    !job ||
    job.closed ||
    job.status !== data.get('status') ||
    String(job.attempt) !== data.get('attempt')
  ) {
    throw Error('Status pengiriman berubah.');
  }
  const result = data.get('result');
  const reference = data.get('reference')?.trim();
  const channel = activeConnection(state, job.channel);
  const contact = job.channel === 'Email' ? state.profile.email : state.profile.phone;
  const allowed =
    channel?.id === job.connection &&
    state.alerts.includes(job.topic + job.channel) &&
    job.recipient === contact;
  if (result === 'cancel' && reference) {
    job.closed = true;
    job.status = 'cancelled';
  } else if (
    result === 'retry' &&
    job.status === 'temporary' &&
    allowed &&
    job.attempt < MAX_OUTBOX_ATTEMPTS
  ) {
    job.attempt++;
    job.status = 'queued';
    job.reference = '';
  } else if (reference && job.status === 'queued' && allowed) {
    const codes =
      job.channel === 'Email'
        ? { 250: 'accepted', 451: 'temporary', 550: 'failed' }
        : { delivered: 'delivered', timeout: 'temporary', rejected: 'failed' };
    if (!Object.hasOwn(codes, result)) throw Error('Pilih hasil dari log penyedia.');
    job.status = codes[result];
    job.closed = job.status !== 'temporary';
  } else {
    throw Error('Periksa langganan, penerima dan hasil pengiriman.');
  }
  job.reference = reference || '';
  return (
    job.channel +
    ' · ' +
    job.subject +
    ' · ' +
    result +
    ' · ' +
    (reference || 'Percobaan ' + job.attempt)
  );
}

export function matchSettlement(order, data, destination) {
  const paidAt = order.history?.findLast(e => e.status === 'paid')?.at || order.created;
  const date = data.get('date');
  const day = time =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(time));
  if (
    !date ||
    !Number.isFinite(Date.parse(date)) ||
    day(Date.parse(date)) !== date ||
    date > day(Date.now()) ||
    (paidAt && date < day(paidAt))
  ) {
    throw Error('Periksa tanggal mutasi terhadap tanggal pembayaran.');
  }
  const amount = Number(data.get('amount'));
  const fee = Number(data.get('fee'));
  if (
    !data.get('amount') ||
    data.get('fee') === null ||
    data.get('fee') === '' ||
    !Number.isSafeInteger(amount) ||
    !Number.isSafeInteger(fee) ||
    amount <= 0 ||
    fee < 0
  ) {
    throw Error('Periksa nominal mutasi dan biaya.');
  }
  const expectedNet = order.due - fee;
  const difference = expectedNet - amount;
  const reason =
    destination.lastFour !== data.get('digits')
      ? 'Tujuan berbeda (4 angka terakhir tidak cocok)'
      : difference
        ? 'Selisih Rp ' + Math.abs(difference).toLocaleString('id-ID')
        : '';
  return {
    date,
    amount,
    fee,
    expectedNet,
    reference: data.get('reference').trim(),
    matched: !reason,
    reason,
  };
}

export function summarizeRegionalLedger(orders = [], jobs = {}) {
  let grossPaid = 0;
  let settledNet = 0;
  let partnerCommission = 0;
  let operatorAllocation = 0;
  let unsettledCount = 0;

  for (const order of orders) {
    if (order.status !== 'paid') continue;
    grossPaid += order.due;
    const feeBasis = order.serviceDue ?? serviceFee(order);
    const split = regionalShare(feeBasis);
    partnerCommission += split.partner;
    operatorAllocation += split.operator;
    const job = jobs[order.id];
    if (job?.settled) {
      settledNet += job.statement?.amount ?? order.due;
    } else if (order.done) {
      unsettledCount++;
    }
  }

  return {
    grossPaid,
    settledNet,
    partnerCommission,
    operatorAllocation,
    unsettledCount,
  };
}

export function buildRegionalLedgerCsv(orders = [], jobs = {}) {
  const cell = value => {
    const text = String(value ?? '');
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  };
  const header = [
    'Pesanan',
    'Wilayah',
    'Layanan',
    'Metode',
    'Status',
    'Tagihan Kotor (IDR)',
    `Alokasi Petugas ${SERVICE_SHARES.operator}% (IDR)`,
    `Bagi Hasil Wilayah ${SERVICE_SHARES.partner}% (IDR)`,
    `Bagian Platform ${SERVICE_SHARES.platform}% (IDR)`,
    'Biaya Penyedia (IDR)',
    'Mutasi Diterima (IDR)',
    'Referensi Rekonsiliasi',
  ];
  const rows = orders.map(order => {
    const feeBasis = order.status === 'paid' ? (order.serviceDue ?? serviceFee(order)) : 0;
    const split = regionalShare(feeBasis);
    const job = jobs[order.id] || {};
    return [
      order.id,
      order.area || '',
      order.serviceName || '',
      order.method || '',
      order.settled ? 'Terekonsiliasi' : order.done ? 'Menunggu rekonsiliasi' : order.status,
      order.due || 0,
      split.operator,
      split.partner,
      split.platform,
      job.statement?.fee ?? 0,
      job.settled ? (job.statement?.amount ?? order.due) : 0,
      job.settled || job.statement?.reason || '',
    ];
  });
  return [header, ...rows].map(line => line.map(cell).join(',')).join('\r\n');
}
