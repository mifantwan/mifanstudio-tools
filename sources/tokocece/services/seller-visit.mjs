import { routeFor } from '../js/components/regional-directory.js';
import { sellerNotice } from './seller-notice.mjs';
import { appointmentLabel } from '../administrator/booking.mjs';

import { roster, categories, candidates, findOperator } from './dispatch.mjs';
export const AGEN_ROSTER = roster.filter(person => person.operator === 'agen');
const EXTERNAL_SELLERS = [
  'Hendra Kusuma',
  'Rizal Mahendra',
  'Wahyu Nugroho',
  'Deni Kurnia',
  'Ardiansyah',
  'Yoga Pratama',
  'Lukman Hakim',
  'Bayu Setiawan',
];

export function isExternalSellerRecord(record) {
  if (!record) return false;
  return (
    (record.type === 'inspection' && (record.venue === 'seller' || record.sellerDelivery)) ||
    record.type === 'sourcing'
  );
}

export function externalServiceLines(order) {
  if (!Array.isArray(order?.items)) return [];
  return order.items.filter(item => item?.service === 'inspeksi' || item?.service === 'titip-cari');
}

export function hasExternalSellerService(order) {
  return externalServiceLines(order).length > 0;
}

export function assignAgent({ id = '', address = '', agentCode = '' } = {}) {
  if (agentCode) {
    const chosen = findOperator(agentCode);
    if (chosen) return chosen;
  }
  const area = String(address).toLowerCase();
  if (area.includes('surabaya') || area.includes('sidoarjo')) return AGEN_ROSTER[2];
  if (area.includes('batu')) return AGEN_ROSTER[1];
  if (area.includes('kediri') || area.includes('blitar') || area.includes('pasuruan'))
    return AGEN_ROSTER.find(person => person.code === 'AG-119');
  if (area.includes('malang') || area.includes('lowokwaru')) return AGEN_ROSTER[0];
  const numeric = Number(String(id).replace(/\D+/g, '')) || 0;
  return AGEN_ROSTER[numeric % AGEN_ROSTER.length];
}

export function normalizeWhatsAppPhone(phone = '') {
  const digits = String(phone).replace(/\D+/g, '');
  if (/^08\d{7,13}$/.test(digits)) return '62' + digits.slice(1);
  if (/^628\d{7,13}$/.test(digits)) return digits;
  return '';
}

function rowMap(rows = []) {
  const map = new Map();
  for (const entry of rows) {
    if (Array.isArray(entry) && entry[0] && entry[1]) map.set(entry[0], String(entry[1]));
  }
  return map;
}

export function sessionOrderWorkflowSteps(type, paid, venue) {
  if (type === 'sourcing') {
    return paid
      ? [
          ['Mulai pencarian', 'Dalam pencarian'],
          ['Tandai pilihan terkirim', 'Pilihan terkirim'],
        ]
      : [
          ['Konfirmasi pembayaran', 'Pembayaran diterima'],
          ['Mulai pencarian', 'Dalam pencarian'],
          ['Tandai pilihan terkirim', 'Pilihan terkirim'],
        ];
  }
  if (type === 'inspection')
    return paid
      ? [
          ['Terima tugas', 'Tugas diterima'],
          [
            venue === 'store' ? 'Konfirmasi jadwal toko' : 'Konfirmasi sudah menghubungi penjual',
            'Terjadwal',
          ],
          ['Mulai inspeksi', 'Inspeksi berlangsung'],
          ['Kirim laporan', 'Inspeksi selesai'],
        ]
      : [];
  return paid
    ? [
        ['Siapkan paket', 'Paket disiapkan'],
        ['Tandai dikirim', 'Dalam pengiriman'],
        ['Tandai paket diterima', 'Paket diterima'],
        ['Selesaikan pesanan', 'Selesai'],
      ]
    : [
        ['Konfirmasi pembayaran', 'Pembayaran diterima'],
        ['Siapkan paket', 'Paket disiapkan'],
        ['Tandai dikirim', 'Dalam pengiriman'],
        ['Tandai paket diterima', 'Paket diterima'],
        ['Selesaikan pesanan', 'Selesai'],
      ];
}

export function sessionOrderToAdminRecord(order) {
  if (!order || order.status === 'cancelled' || !Array.isArray(order.items) || !order.items.length)
    return null;
  const serviceLine = externalServiceLines(order)[0];
  const primary = serviceLine || order.items[0];
  const details = rowMap(primary.rows);
  const type =
    primary.service === 'titip-cari'
      ? 'sourcing'
      : primary.service === 'inspeksi'
        ? 'inspection'
        : 'product';
  const booking = primary.booking;
  if (
    type === 'inspection' &&
    (order.status !== 'paid' || !booking || !Object.hasOwn(categories, booking.category))
  )
    return null;
  const assigned = booking && candidates(booking, true).find(p => p.code === booking.agentCode);
  if (type === 'inspection' && !assigned) return null;
  const store = booking?.venue === 'store';
  const paidStamp =
    order.status === 'paid'
      ? order.date ||
        (order.created
          ? new Date(order.created).toLocaleString('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'Asia/Jakarta',
            }) + ' WIB'
          : 'Lunas')
      : null;
  const createdDate =
    order.date ||
    (order.created
      ? new Date(order.created).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Jakarta',
        })
      : 'Baru saja');
  const device = details.get('Laptop') || details.get('Perangkat') || primary.name;
  const specs = details.get('Spesifikasi') || primary.spec || '';
  const sellerLocation =
    details.get('Toko Mitra') ||
    details.get('Lokasi COD') ||
    details.get('Lokasi penjual') ||
    [order.address?.district, order.address?.city].filter(Boolean).join(', ') ||
    'Malang Raya';
  const proposedTiming =
    details.get('Usulan waktu') && details.get('Usulan waktu') !== 'Belum ditentukan'
      ? details.get('Usulan waktu')
      : details.get('Target pencarian') || '';
  const customer =
    details.get('Pembeli') || details.get('Nama') || order.recipient || 'Pelanggan Toko Cece';
  const totalItemsPrice = order.items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );
  const agent = assigned || assignAgent({ id: order.id, address: sellerLocation });
  return {
    regional: routeFor(order)?.cluster,
    regionalArea: routeFor(order)?.area,
    id: order.id,
    date: createdDate,
    name:
      type === 'inspection'
        ? (store ? 'Inspeksi toko · ' : 'COD · ') + device
        : type === 'sourcing'
          ? 'Titip Cari · ' + device
          : primary.name,
    spec:
      type === 'inspection'
        ? [categories[booking.category], specs, details.get('Catatan')].filter(Boolean).join(' · ')
        : type === 'sourcing'
          ? [device, specs, details.get('Anggaran maksimal')].filter(Boolean).join(' · ')
          : specs || 'Pesanan toko',
    method: order.method || 'Pembayaran online',
    price: booking ? primary.price : totalItemsPrice,
    fee: Number(order.fee || 0),
    carrier: type === 'product' ? 'JNE' : null,
    address: sellerLocation,
    number: null,
    delivery:
      type === 'product'
        ? order.shipping === 'pickup'
          ? 'Ambil di Malang'
          : 'Reguler'
        : store
          ? 'Kunjungan toko Mitra'
          : 'Pertemuan di luar platform',
    paid: paidStamp,
    type,
    typeLabel: type === 'inspection' ? 'Inspeksi' : type === 'sourcing' ? 'Titip Cari' : 'Produk',
    assembly: order.items.some(item => item.prepaidService || item.service === 'rakit-pc'),
    file: 'order-baru.html?id=' + encodeURIComponent(order.id),
    reportFile: 'order-baru-report.html?id=' + encodeURIComponent(order.id),
    slot: booking?.slot || '',
    sellerDelivery: store && booking.sellerDelivery === true,
    assignedRole: assigned?.operator,
    buyerContact: order.contact || booking?.buyer,
    area: booking?.area,
    venue: booking?.venue,
    category: booking?.category,
    customer,
    sellerName: details.get('Penjual') || '',
    sellerPhone: booking?.sellerPhone || details.get('Telepon penjual') || '',
    proposedTiming,
    agentCode: agent.code,
    status: booking
      ? 'Menunggu penerimaan tugas'
      : paidStamp
        ? 'Pembayaran diterima'
        : 'Menunggu verifikasi',
    source: paidStamp ? 'Otomatis' : 'Pelanggan',
    sessionOrder: true,
  };
}

export function sellerVisitFromRecord(record, state = {}, { staticIds = null } = {}) {
  const events = Array.isArray(state?.events) ? state.events : [];
  const steps = record.workflowSteps || [];
  const latestStatus = steps[events.length - 1]?.[1] || state?.status || record.status || '';
  const paidIndex = steps.findIndex(([, result]) => result === 'Pembayaran diterima');
  const paid = Boolean(record.paid || (paidIndex >= 0 && events[paidIndex]));
  const location =
    state?.sellerLocation?.trim() || record.address || 'Menunggu konfirmasi titik temu penjual';
  const agent = assignAgent({
    id: record.id,
    address: location,
    agentCode: state?.agentCode || record.agentCode,
  });
  const numeric = Number(String(record.id).replace(/\D+/g, '')) || 0;
  const fallbackSeller = record.sessionOrder
    ? 'Penjual di luar platform'
    : EXTERNAL_SELLERS[numeric % EXTERNAL_SELLERS.length];
  const sellerName = state?.sellerName?.trim() || record.sellerName?.trim() || fallbackSeller;
  const sellerPhone = state?.sellerPhone?.trim() || record.sellerPhone?.trim() || '';
  const slot = state?.slot || record.slot || '';
  const scheduleLabel = appointmentLabel(slot);
  const proposed = record.proposedTiming?.trim() || '';
  const scheduleText =
    scheduleLabel ||
    (proposed ? `${proposed} (menunggu konfirmasi agen)` : 'Menunggu konfirmasi jadwal');

  const isDone =
    Boolean(state?.report) ||
    latestStatus === 'Inspeksi selesai' ||
    latestStatus === 'Pilihan terkirim';
  const inProgress = latestStatus === 'Inspeksi berlangsung' || latestStatus === 'Dalam pencarian';

  let statusLabel = 'Menunggu konfirmasi jadwal';
  let statusTone = 'info';
  if (record.cancelled) {
    statusLabel = 'Pesanan dibatalkan';
    statusTone = 'neutral';
  } else if (!paid) {
    statusLabel = 'Menunggu verifikasi pembayaran jasa';
    statusTone = 'warning';
  } else if (isDone) {
    statusLabel = 'Pemeriksaan selesai';
    statusTone = 'success';
  } else if (latestStatus === 'Inspeksi berlangsung') {
    statusLabel = 'Pemeriksaan berlangsung';
    statusTone = 'info';
  } else if (record.assignedRole && !events.length) {
    statusLabel = 'Menunggu petugas menerima tugas';
  } else if (record.assignedRole && events.length === 1) {
    statusLabel = record.sellerDelivery
      ? sellerNotice(state.sellerReply)
      : record.venue === 'store'
        ? 'Mitra menerima tugas'
        : 'Koordinasi dengan penjual';
  } else if (slot) {
    statusLabel = 'Jadwal terkonfirmasi';
    statusTone = 'success';
  } else if (inProgress) {
    statusLabel = 'Koordinasi jadwal penjual';
    statusTone = 'info';
  }

  const cleanDevice =
    record.type === 'sourcing'
      ? record.spec || record.name
      : [
          String(record.name || '').replace(/^COD · /, ''),
          record.spec && record.spec !== 'COD di lokasi penjual' ? record.spec : '',
        ]
          .filter(Boolean)
          .join(' · ');

  return {
    orderId: record.id,
    serviceKind: record.type === 'sourcing' ? 'titip-cari' : 'inspeksi',
    serviceLabel:
      record.type === 'sourcing'
        ? 'Titip Cari'
        : record.venue === 'store'
          ? 'Inspeksi toko'
          : 'Inspeksi COD',
    inStore: record.venue === 'store',
    sellerDelivery: record.sellerDelivery,
    sellerReply: state.sellerReply,
    device: record.sellerDelivery
      ? record.name.replace(/^Inspeksi toko · /, '')
      : cleanDevice || record.name,
    customer: record.customer,
    sellerName,
    sellerPhone,
    location,
    agent,
    slot,
    scheduled: Boolean(slot),
    proposedTiming: proposed,
    scheduleText,
    paid,
    statusLabel,
    statusTone,
    accepted: record.assignedRole ? events.length >= 1 : Boolean(slot),
    blocked: !!state.ticket?.open || record.cancelled,
    done: isDone,
    report: state.report,
    stage: latestStatus,
    pagePath: 'services/penjual/pesanan.html',
  };
}

export function sellerShareMessage(visit, url) {
  return [
    'Simulasi privat Toko Cece · ' + visit.serviceLabel,
    ...(visit.sellerDelivery
      ? [
          visit.agent.name +
            ' (' +
            visit.agent.code +
            ') mengundang Anda membawa ' +
            visit.device +
            ' ke ' +
            visit.location +
            ' pada ' +
            visit.scheduleText +
            '. Mohon konfirmasi melalui undangan atau balas pesan ini.',
        ]
      : [
          'Saya ' +
            visit.agent.name +
            ' (' +
            visit.agent.code +
            '). Apakah jadwal ' +
            visit.scheduleText +
            ' masih sesuai?',
        ]),
    'Cocokkan kode kunjungan saat bertemu. Jangan berikan OTP, PIN atau uang kepada petugas.',
    'Pratinjau penjual (hanya sesi demo ini) ' + url,
  ].join('\n');
}

export function sellerWhatsAppUrl(visit, url) {
  const phone = normalizeWhatsAppPhone(visit.sellerPhone);
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(sellerShareMessage(visit, url))}`;
}
