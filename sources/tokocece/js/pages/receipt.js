import { mountBuyerReviews } from '../components/buyer-review.js';
import { fulfillment, sampleOrder } from '../components/review-targets.js';
import { mountProof } from '../components/payment-proof.js';
import { bindOrderSearch } from './order-search.js';
import { showDetails } from '../components/details.js';
import {
  readOrders,
  attachOrder,
  findBuyerOrder,
  ownsOrder,
  canCancel,
} from '../components/order-store.js';
import { lastOrder, personalPath, currentRole } from '../components/account-view.js';
import { demoOrder, deliveryLabels } from './shopping/state.js';
import { formatRupiah as money } from '../components/amount.js';
import { orderStatus, renderProgress, cancelledTime } from './shopping/progress.js';
import { itemMedia, lineSummary } from '../components/item-media.js';
import {
  readAdminOrderPatch,
  renderSellerLinkCard,
  resolveVisitForSessionOrder,
} from '../components/seller-link.js';
import { sellerVisitFromRecord } from '../../services/seller-visit.mjs';

function total(order) {
  return order.due ?? order.items.reduce((sum, line) => sum + line.price * line.quantity, 0);
}
function heading(host, order) {
  const { label, tone, service, physical } = orderStatus(order);
  const first = order.items[0];
  const title =
    first.name + (order.items.length > 1 ? ' + ' + (order.items.length - 1) + ' lainnya' : '');
  host.querySelector('[data-order-name]').textContent = title;
  host.querySelector('[data-order-name]').title = order.items.map(item => item.name).join(', ');
  host.querySelector('[data-order-id]').textContent = order.id;
  const badge = host.querySelector('.tc-badge');
  badge.className = 'tc-badge tc-badge--' + tone;
  badge.textContent = label;
  host.querySelector('.tc-product-placeholder')?.replaceWith(itemMedia(first));
  for (const a of host.querySelectorAll(
    'a[href*="/orders/recent/"], a[href^="personal-recent-"]',
  )) {
    const url = new URL(a.href);
    url.searchParams.set('id', order.id);
    a.href = url.href;
    if (a.dataset.orderTab === 'tracking' && service && !physical) {
      a.querySelector('span').textContent = 'Progres';
      a.setAttribute('aria-label', 'Progres layanan');
    }
  }
}

function orderRow(template, order) {
  const row = template.cloneNode(true);
  const state = orderStatus(order);
  row.dataset.kind = state.kind + (state.cancelled ? ' cancelled' : state.paid ? '' : ' payment');
  row.dataset.query = order.items.map(item => item.name).join(' ');
  heading(row, order);

  row.querySelector('[data-order-amount]').textContent = money(total(order));
  row.querySelector('[data-order-payment]').textContent = state.cancelled
    ? 'Tanpa tagihan'
    : state.paid
      ? 'Lunas'
      : 'Belum lunas';
  if (order.date) row.querySelector('[data-order-date]').textContent = ' · ' + order.date;
  if (order.created)
    row.querySelector('[data-order-date]').textContent =
      ' · ' +
      new Date(order.created).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
  row.hidden = false;
  return row;
}
function reviewRow(row, order) {
  const completed = fulfillment(order);
  if (!completed) return;
  mountBuyerReviews(row, order);
  if (order.items) return;
  const badge = row.querySelector('.tc-badge');
  if (badge) {
    badge.textContent = completed.label;
    badge.className = 'tc-badge tc-badge--success';
  }
  const current = row.querySelector('.tc-order-timeline [aria-current]');
  const end = row.querySelector('.tc-order-timeline li:last-child');
  if (current && end && current !== end) {
    current.removeAttribute('aria-current');
    for (const item of end.parentElement.children) {
      if (item === end) break;
      if (!item.classList.contains('tc-order-done')) item.querySelector('small').textContent = '';
      item.classList.add('tc-order-done');
    }
    end.setAttribute('aria-current', 'step');
    end.querySelector('small').textContent = 'Selesai';
  }
}

function renderList(root, orders) {
  const template = root.querySelector('[data-recent-order]');
  const history = root.querySelector('[data-order-history]');
  const list = template.parentElement;
  const samples = new Map(
    [...list.children]
      .filter(row => row !== template)
      .map(row => [row.querySelector('[data-order-id]').textContent, row]),
  );
  const entries = [];
  for (const order of orders) {
    const sample = samples.get(order.id);
    samples.delete(order.id);
    const state = orderStatus(order);
    entries.push({
      kinds: [
        ...state.kind.split(' '),
        ...(state.completed ? ['review'] : []),
        state.cancelled ? 'cancelled' : state.paid ? 'paid' : 'payment',
      ],
      text: [order.id, order.date, state.label, ...order.items.map(item => item.name)]
        .join(' ')
        .toLowerCase(),
      render() {
        const row = orderRow(template, order);
        if (sample) row.querySelector('a').href = sample.querySelector('a').href;
        reviewRow(row, order);
        return row;
      },
    });
    if (!history && entries.length === 3) break;
  }
  for (const [id, row] of samples) {
    const order = sampleOrder(id);
    reviewRow(row, order);
    entries.push({
      kinds: [
        ...row.dataset.kind.split(' '),
        ...(row.querySelector('.tc-buyer-reviews') ? ['review'] : []),
      ],
      text: row.textContent.toLowerCase(),
      render: () => row,
    });
  }
  if (!history) {
    list.replaceChildren(...entries.slice(0, 3).map(entry => entry.render()));
    const all = list.parentElement.querySelector('.tc-member-heading a');
    if (all && !list.querySelector('.tc-buyer-reviews')) {
      const link = all.cloneNode(false);
      link.href += '?filter=review';
      link.textContent = 'Ulas pesanan';
      all.before(link);
    }
    return;
  }
  if (entries.some(entry => entry.kinds.includes('review'))) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.orderFilter = 'review';
    button.textContent = 'Ulasan';
    history.querySelector('[data-order-filter="all"]').after(button);
  }
  return bindOrderSearch(history, entries);
}
function renderReceipt(view, order) {
  const title = view.querySelector('[data-recent-heading]');
  const info = view.querySelector('[data-recent-info]');
  if (!order) {
    title.textContent = 'Pesanan tidak tersedia di sesi ini.';
    info.hidden = true;
    view.querySelector('.tc-order-heading').hidden = true;
    view.querySelector('.tc-order-tabs').hidden = true;
    return;
  }
  heading(view, order);
  const state = orderStatus(order);
  for (const link of view.querySelectorAll('a[href*="/support/"]')) {
    const url = new URL(link.href);
    url.searchParams.set('order', order.id);
    link.href = url.href;
  }
  const due = total(order);
  const summary = [state.cancelled ? 'Total awal' : 'Total', money(due)];
  const cancelled = ['Dibatalkan pada', cancelledTime(order)];
  const balance = ['Sisa tagihan', money(canCancel(order) ? due : 0)];
  const destination = [order.address?.district, order.address?.city].filter(Boolean).join(', ');
  if (view.dataset.recentView === 'details') {
    const lines = document.createElement('div');
    for (const line of order.items) {
      lines.append(lineSummary(line, money(line.quantity * line.price)));
      if (line.service) {
        const facts = document.createElement('dl');
        facts.className = 'tc-account-summary';
        showDetails(
          facts,
          (line.rows || []).filter(([key]) =>
            [
              'Anggaran maksimal',
              'Target pencarian',
              'Jenis',
              'Wilayah',
              'Jadwal',
              'Toko Mitra',
              'Lokasi COD',
              'Lokasi penjual',
              'Penjual',
              'Usulan waktu',
              'Panggilan video',
              'Spesifikasi',
            ].includes(key),
          ),
        );
        lines.append(facts);
      }
    }
    info.before(lines);
    showDetails(info, [
      ['Pembayaran', state.payment],
      cancelled,
      ['Metode', deliveryLabels[order.shipping]],
      ['Tujuan', destination],
      ['Nomor penerima', order.address?.mobile],
      ['Subtotal', money(order.items.reduce((sum, line) => sum + line.quantity * line.price, 0))],
      ['Ongkir', state.physical ? money(order.fee || 0) : ''],
      ['Diskon', order.discount ? '− ' + money(order.discount) : ''],
      ['Kartu hadiah', order.credit ? '− ' + money(order.credit) : ''],
      summary,
      ...(state.cancelled ? [balance] : []),
    ]);
  } else if (view.dataset.recentView === 'payment') {
    title.textContent = state.payment;
    showDetails(info, [
      ['Metode', total(order) ? 'DOKU (simulasi) · ' + order.method : order.method],
      summary,
      balance,
      cancelled,
    ]);
    if (!state.cancelled) mountProof(view, { key: order.id }, { readOnly: true });
  } else {
    title.textContent = state.service && !state.physical ? 'Progres layanan' : 'Status pesanan';
    if (!state.physical) view.closest('main').querySelector('h1').textContent = 'Progres layanan';
    showDetails(info, [
      ['Metode', deliveryLabels[order.shipping]],
      ['Tujuan', destination],
      ['Status', state.label],
      cancelled,
    ]);
    renderProgress(view.querySelector('[data-recent-progress]'), order);
  }
  const handoff = view.querySelector('[data-seller-handoff]');
  if (handoff) {
    renderSellerLinkCard(handoff, state.cancelled ? null : resolveVisitForSessionOrder(order), {
      pagesPrefix: view.dataset.store || './',
    });
  }
  if (canCancel(order)) {
    const action = document.createElement('a');
    action.href =
      view.dataset.store +
      (order.status === 'failed' ? 'payment' : 'payment-pending') +
      '.html?id=' +
      encodeURIComponent(order.id);
    action.className = 'tc-button tc-button--primary';
    action.textContent = order.status === 'failed' ? 'Coba lagi' : 'Cek pembayaran';
    const cancel = document.createElement('a');
    cancel.href = view.dataset.store + 'cancel-order.html?id=' + encodeURIComponent(order.id);
    cancel.className = 'tc-flow-link tc-cancel-link';
    cancel.textContent = 'Batalkan pesanan';
    cancel.dataset.cancelOrder = '';
    info.after(action, cancel);
  } else if (state.paid && view.dataset.recentView === 'details') {
    const support = document.createElement('a');
    support.className = 'tc-order-help';
    support.href = view.dataset.store + 'support/orders.html?order=' + encodeURIComponent(order.id);
    support.textContent = 'Ajukan perubahan pesanan →';
    info.after(support);
    if (order.items.some(line => line.recurring)) {
      const subscription = document.createElement('a');
      subscription.className = 'tc-order-help';
      subscription.href =
        view.dataset.store + 'support/subscriptions.html?order=' + encodeURIComponent(order.id);
      subscription.textContent = 'Kelola langganan →';
      support.after(subscription);
    }
  }
}
export default function initReceipt(root = document) {
  const index = root.querySelector('.tc-review-index');
  if (index) {
    const links = document.createElement('div');
    links.className = 'tc-buyer-reviews';
    links.innerHTML =
      '<strong>Tulis ulasan dari pesananmu</strong><a class="tc-button tc-button--outline">Pilih pesanan</a><a href="../tracking.html">Lacak pesanan tamu</a>';
    links.querySelector('a').href = '../' + personalPath(currentRole()) + '?filter=review';
    index.querySelector('.tc-reviews-head').after(links);
    return () => links.remove();
  }
  const id = lastOrder.read();
  if (id) attachOrder(id);
  const orders = readOrders().filter(order => ownsOrder(order));
  const snapshot = JSON.stringify(orders);
  const reviewState = () =>
    [...root.querySelectorAll('[data-order-id]')].map(el => readAdminOrderPatch(el.textContent));
  let savedState;
  window.addEventListener('pagehide', remember);
  function remember() {
    savedState = JSON.stringify(reviewState());
  }
  if (id === demoOrder.id) orders.unshift(demoOrder);
  const view = root.querySelector('[data-recent-view]');
  const restore = e => {
    if (
      e.persisted &&
      (savedState !== JSON.stringify(reviewState()) ||
        root.querySelector('.tc-buyer-reviews') ||
        orders.some(order => order.items.some(line => line.booking)) ||
        JSON.stringify(readOrders().filter(order => ownsOrder(order))) !== snapshot)
    )
      location.reload();
  };
  window.addEventListener('pageshow', restore);
  const cleanup = () => {
    window.removeEventListener('pageshow', restore);
    window.removeEventListener('pagehide', remember);
  };
  if (!view) {
    const sampleHandoffs = [...root.querySelectorAll('[data-sample-visit]')];
    for (const host of sampleHandoffs) {
      const record = JSON.parse(host.dataset.sampleVisit);
      const visit = sellerVisitFromRecord(record, readAdminOrderPatch(record.id));
      renderSellerLinkCard(host, visit, { pagesPrefix: host.dataset.store || './' });
    }
    const detail = root.querySelector('.tc-order-view');
    if (detail) reviewRow(detail, sampleOrder(detail.querySelector('[data-order-id]').textContent));
    if (!root.querySelector('[data-recent-order]')) return cleanup;
    const dispose = renderList(root, orders);
    return () => {
      dispose?.();
      cleanup();
    };
  }
  const key = new URLSearchParams(location.search).get('id');
  const selected = view.dataset.sampleId
    ? findBuyerOrder(view.dataset.sampleId)
    : key === demoOrder.id
      ? demoOrder
      : key
        ? orders.find(order => order.id === key)
        : orders[0] || demoOrder;
  renderReceipt(view, selected);
  reviewRow(view, selected);
  return cleanup;
}
