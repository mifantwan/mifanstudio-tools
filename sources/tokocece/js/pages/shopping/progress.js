import { regionalOrder } from '../../components/regional-work.js';
import { fulfillment } from '../../components/review-targets.js';
import { proofFor, proofLabels } from '../../components/payment-proof.js';
import { sellerNotice } from '../../../services/seller-notice.mjs';
import { readAdminOrderPatch } from '../../components/seller-link.js';
// One set of payment and fulfillment labels for checkout, guest lookup and account views.
export function orderStatus(order) {
  const physical = order.items.some(item => !item.service || item.requiresShipping);
  const assembly = order.items.some(item => item.prepaidService);
  const service = order.items.some(item => item.service) || assembly;
  const pickup = order.shipping === 'pickup';
  const completed = fulfillment(order);
  const pending = !completed && order.status === 'pending';
  const failed = order.status === 'failed';
  const cancelled = order.status === 'cancelled';
  const paid =
    Boolean(completed) || order.status === 'paid' || Boolean(order.demo) || !order.status;
  const waiting = (pending && proofLabels[proofFor(order.id)?.status]) || 'Menunggu verifikasi';
  const payment = cancelled ? 'Dibatalkan' : failed ? 'Gagal' : pending ? waiting : 'Lunas';
  let label = cancelled
    ? 'Dibatalkan'
    : !paid
      ? failed
        ? 'Pembayaran gagal'
        : 'Menunggu verifikasi'
      : order.demo
        ? 'Dalam proses'
        : service && !physical
          ? 'Menunggu tim'
          : 'Menunggu proses';
  const tracks = [];
  const add = (title, steps) => {
    const events = [
      'Pesanan diterima',
      ...(paid ? [] : [label]),
      'Pembayaran terverifikasi',
      ...steps,
    ];
    if (paid && !order.demo) events.splice(2, 0, label);
    tracks.push({ title, events, current: paid ? 2 : 1 });
  };
  if (cancelled) {
    const events = ['Pesanan diterima'];
    for (const event of order.history || []) {
      if (event.status === 'failed') events.push('Pembayaran gagal');
      if (event.status === 'pending') events.push('Menunggu verifikasi');
    }
    events.push('Pesanan dibatalkan');
    tracks.push({ title: 'Riwayat pesanan', events, current: events.length - 1 });
  } else {
    for (const item of order.items) {
      if (item.service === 'titip-cari') add(item.name, ['Pencarian perangkat', 'Tinjau pilihan']);
      if (item.service === 'inspeksi') {
        if (paid && item.booking && order.id) {
          const patch = readAdminOrderPatch(order.id);
          const events = [
            'Permintaan dibuat',
            'Pembayaran terverifikasi',
            'Menunggu petugas menerima tugas',
            item.booking.sellerDelivery && patch.events?.length === 1
              ? sellerNotice(patch.sellerReply)
              : 'Tugas diterima',
            item.booking.venue === 'store' && !item.booking.sellerDelivery
              ? 'Jadwal toko dikonfirmasi'
              : 'Jadwal dikonfirmasi dengan penjual',
            'Inspeksi berlangsung',
            'Laporan tersedia',
          ];
          const current = patch.report ? 6 : 2 + Math.min(3, patch.events?.length || 0);
          label = patch.ticket?.open ? 'Sedang ditinjau' : events[current];
          tracks.push({ title: item.name, events, current });
        } else add(item.name, ['Konfirmasi jadwal', 'Pemeriksaan perangkat', 'Laporan inspeksi']);
      }
    }
    if (physical)
      add(pickup ? 'Pengambilan di toko' : 'Pengiriman', [
        ...(assembly ? ['Perakitan dan pengujian'] : ['Dalam proses']),
        ...(pickup ? ['Siap diambil', 'Sudah diambil'] : ['Dalam pengiriman', 'Paket diterima']),
      ]);
  }
  if (
    !completed &&
    paid &&
    !order.demo &&
    physical &&
    service &&
    order.id &&
    regionalOrder(order).done
  ) {
    label = pickup
      ? 'Layanan selesai · Menunggu pengambilan'
      : 'Layanan selesai · Menunggu pengiriman';
    for (const track of tracks) {
      if (['Pengiriman', 'Pengambilan di toko'].includes(track.title)) continue;
      track.current = track.events.length - 1;
    }
  }
  if (completed) {
    label = completed.label;
    for (const track of tracks) track.current = track.events.length - 1;
  }
  return {
    completed: Boolean(completed),
    cancelled,
    physical,
    service,
    paid,
    payment,
    label,
    tone: completed
      ? 'success'
      : cancelled
        ? 'neutral'
        : failed
          ? 'danger'
          : pending
            ? 'warning'
            : 'info',
    tracks,
    kind: service ? (physical ? 'product service' : 'service') : 'product',
  };
}

export function cancelledTime(order) {
  return order.cancelledAt
    ? new Date(order.cancelledAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
      }) + ' WIB'
    : '';
}
export function renderProgress(host, order) {
  host.replaceChildren();
  const { tracks } = orderStatus(order);
  for (const { title, events, current } of tracks) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    const list = document.createElement('ol');
    list.className = 'tc-order-timeline';
    for (const [i, text] of events.entries()) {
      const item = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = text;
      item.append(label);
      if (i === current) item.setAttribute('aria-current', 'step');
      else if (i < current) item.className = 'tc-order-done';
      list.append(item);
    }
    host.append(heading, list);
  }
}
