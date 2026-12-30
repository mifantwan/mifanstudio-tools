import { previewStore } from '../../components/preview-staff.js';
import { allocate, candidates } from '../../../services/dispatch.mjs';
import { jakartaNow } from '../../../administrator/booking.mjs';
import { readOrders } from '../../components/order-store.js';
import { requestFee } from '../../../services/fees.mjs';
import { lineSummary } from '../../components/item-media.js';
import { orderStatus, cancelledTime } from './progress.js';
import { formatRupiah as money } from '../../components/amount.js';
import { DEFAULT_DISCOUNT_AMOUNT, calculateCartTotals } from '../../components/cart-pricing.js';
import { cartStore, directStore, updateCart } from '../../components/cart-state.js';
import { estimate } from '../../components/destination.js';
import { showDetails } from '../../components/details.js';
import { guestContact, guestKey } from '../../components/guest.js';
import { currentRole, lastOrder } from '../../components/account-view.js';
import { saveOrder, findOrder } from '../../components/order-store.js';
import {
  GIFT_CARD_AMOUNT,
  checkoutDraft,
  deliveryLabels,
  resolveFlowRoute,
  shipsPhysical,
} from './state.js';

export function showFlowError(page, message) {
  const el = page.querySelector('[data-error]');
  if (!el) return;
  el.hidden = false;
  el.textContent = message;
}

export function renderFlowTotals(
  page,
  progress,
  { items, shipping, gift, address, fee: confirmedFee, status },
) {
  const key = page.dataset.flow;
  const threshold = Number(progress?.max) || 12000000;
  const reward = Number(progress?.dataset.discount) || DEFAULT_DISCOUNT_AMOUNT;
  const { eligible, total, discount } = calculateCartTotals(items, threshold, reward);
  const pending = shipsPhysical(items) && shipping !== 'pickup' && !address && confirmedFee == null;
  const fee = confirmedFee ?? estimate(address)?.[shipping] ?? 0;
  const dest = page.querySelector('[data-destination]');
  if (dest) {
    dest.hidden = !address || key === 'checkout';
    dest.textContent = address
      ? 'Tujuan · ' +
        [address.street, address.district, address.city, address.province, address.postal].join(
          ', ',
        )
      : '';
  }
  const credit = gift ? Math.min(total + fee, GIFT_CARD_AMOUNT) : 0;
  const due = total + fee - credit;
  const lines = page.querySelector('[data-lines]');
  if (lines && key !== 'cart') {
    lines.replaceChildren(
      ...items.map(item => lineSummary(item, money(item.price * item.quantity))),
    );
    const booking = items.find(item => item.booking);
    if (booking) {
      const review = document.createElement('dl');
      review.className = 'tc-account-summary';
      showDetails(
        review,
        booking.rows.filter(([label]) =>
          [
            'Jadwal',
            'Jenis',
            'Wilayah',
            'Toko Mitra',
            'Lokasi COD',
            'Penjual',
            'Petugas',
            'Panggilan video',
          ].includes(label),
        ),
      );
      lines.append(review);
    }
  }
  const totalsNode = page.querySelector('[data-totals]');
  if (totalsNode) {
    showDetails(totalsNode, [
      ['Subtotal', money(total + discount)],
      ['Diskon produk', discount ? '− ' + money(discount) : ''],
      [
        'Ongkir',
        !shipsPhysical(items) ? '' : pending ? 'Setelah isi alamat' : fee ? money(fee) : 'Gratis',
      ],
      ['Kartu hadiah', credit ? '− ' + money(credit) : ''],
      [
        status === 'cancelled'
          ? 'Total awal'
          : key === 'cart' || pending
            ? 'Estimasi total'
            : 'Total',
        money(due),
      ],
      ['Sisa tagihan', status === 'cancelled' ? money(0) : ''],
    ]);
  }
  const terms = page.querySelector('[data-terms]');
  if (terms) {
    terms.textContent =
      status === 'cancelled'
        ? ''
        : [
            items.some(i => i.recurring) ? 'Langganan dihitung untuk pengiriman pertama.' : '',
            items.some(i => i.service || i.prepaidService)
              ? 'Layanan dimulai setelah pembayaran terverifikasi.'
              : '',
            items.some(i => i.service === 'titip-cari' || i.service === 'inspeksi')
              ? 'Harga perangkat terpisah dari biaya jasa.'
              : '',
          ]
            .filter(Boolean)
            .join(' ');
  }
  return { due, discount, credit, fee, eligible, threshold, reward };
}

export function renderReceiptDetails(page, order) {
  const prompt = page.querySelector('[data-join="orders"]');
  if (prompt) prompt.dataset.orderId = order.id || '';
  showDetails(page.querySelector('[data-receipt]'), [
    ['Nomor pesanan', order.id || 'Menunggu konfirmasi'],
    ['Pembayaran', orderStatus(order).payment],
    ['Dibatalkan pada', cancelledTime(order)],
    ['Sisa tagihan', order.status === 'cancelled' ? money(0) : ''],
    ['Metode', order.method],
    ['Notifikasi', guestContact(guestKey(order))?.channel],
    [order.shipping === 'none' ? 'Layanan' : 'Pengiriman', deliveryLabels[order.shipping]],
    [
      order.status === 'cancelled' ? 'Total awal' : 'Total',
      money(order.due ?? order.items.reduce((sum, line) => sum + line.quantity * line.price, 0)),
    ],
  ]);
}

// Store the payment attempt once so payment, receipt and dashboard all use one ID.
export function placeOrder(page, root, progress, order, status) {
  const key =
    status === 'cancelled'
      ? 'order-cancelled'
      : status === 'paid'
        ? 'thank-you'
        : 'payment-' + status;
  const redirect = id =>
    location.assign(resolveFlowRoute(page, key) + (id ? '?id=' + encodeURIComponent(id) : ''));
  if (order.demo) return;
  if (order.id && findOrder(order.id)?.status !== order.status) {
    location.reload();
    return;
  }
  const inspection = order.items.find(line => line.service === 'inspeksi');
  if (inspection && status !== 'cancelled') {
    const b = inspection.booking;
    const fee = requestFee('inspeksi', new Map(inspection.rows).get('Panggilan video') === 'Ya');
    if (
      !b ||
      !candidates(b).some(person => person.code === b.agentCode) ||
      b.slot <= jakartaNow() ||
      order.items.length !== 1 ||
      inspection.quantity !== 1 ||
      inspection.price !== fee
    )
      return showFlowError(page, 'Periksa kembali jadwal dan biaya melalui formulir inspeksi.');
    const assigned = allocate(
      b,
      readOrders().filter(o => o.status === 'pending' || o.status === 'paid'),
      order.id,
    );
    if (!assigned || (assigned.code !== b.agentCode && !order.id))
      return showFlowError(
        page,
        'Ketersediaan petugas berubah. Buka kembali formulir inspeksi untuk memilih waktu.',
      );
    if (
      order.id &&
      readOrders().some(
        o =>
          o.id !== order.id &&
          ['pending', 'paid'].includes(o.status) &&
          o.items.some(
            item => item.booking?.slot === b.slot && item.booking.agentCode === b.agentCode,
          ),
      )
    )
      return showFlowError(page, 'Jadwal sudah terisi. Pilih waktu lain sebelum membayar.');
  }
  const source = order.direct ? directStore : cartStore;
  const matches = JSON.stringify(order.items) === JSON.stringify(source.read());
  const draft = checkoutDraft.read();
  if (!order.id && (!matches || !draft || draft.reference !== order.reference))
    return showFlowError(page, 'Pilihan berubah. Kembali ke checkout untuk memeriksa pesanan.');
  const { due, discount, credit, fee } = renderFlowTotals(page, progress, order);
  try {
    const member = order.id ? Boolean(order.member) : Boolean(currentRole());
    const id = saveOrder({ ...order, status, member, due, discount, credit, fee });
    if (inspection?.booking?.venue === 'store' && status === 'paid')
      previewStore.write(inspection.booking.agentCode);
    if (member) lastOrder.write(id);
    if (!order.id) checkoutDraft.write(null);
    if (status === 'cancelled') {
      if (!order.id && order.direct) directStore.write([]);
    } else if (status !== 'failed' && matches && (!order.id || order.status === 'failed')) {
      if (order.direct) directStore.write([]);
      else updateCart([], root);
    }
    redirect(id);
  } catch {
    showFlowError(page, 'Pesanan belum tersimpan. Periksa izin penyimpanan sesi.');
  }
}
