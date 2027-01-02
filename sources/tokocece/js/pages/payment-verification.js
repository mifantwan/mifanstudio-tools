import { itemMedia } from '../components/item-media.js';
import { owner } from '../components/role-applications.js';
import { clusterId, routeFor, regionalStore } from '../components/regional-directory.js';
import { queueDelivery } from '../components/regional-operations.js';
import { currentRole } from '../components/account-view.js';
import {
  proofs,
  proofFor,
  proofFile,
  proofHistory,
  proofLabels,
} from '../components/payment-proof.js';
import { payRegistration } from '../components/role-applications.js';
import { findOrder, saveOrder } from '../components/order-store.js';
import { paymentError } from './shopping/validate-payment.js';
import { formatRupiah } from '../components/amount.js';

function verify(item) {
  if (item.type === 'role') {
    if (!payRegistration(item.role, item.amount, item.method, item.email))
      throw Error('Pendaftaran belum tersimpan.');
  } else if (item.type === 'order') {
    const order = findOrder(item.key);
    if (
      order?.status !== 'pending' ||
      order.method !== item.method ||
      formatRupiah(order.due) !== item.amount
    )
      throw Error('Pesanan berubah. Muat ulang halaman.');
    const error = paymentError(order);
    if (error) throw Error(error);
    saveOrder({ ...order, status: 'paid' });
  }
}

export function canVerify(item) {
  const role = currentRole() || 'administrator';
  const order = findOrder(item.type === 'order' ? item.key : item.id);
  const route = routeFor(order);
  if (
    route &&
    (route.cluster === 'unassigned' ||
      order.status === 'cancelled' ||
      order.owner === owner() ||
      order.items.some(
        line =>
          line.booking?.agentCode &&
          line.booking.agentCode === regionalStore(route.cluster).read().profile.storeCode &&
          regionalStore(route.cluster).read().profile.direct,
      ) ||
      regionalStore(route.cluster).read().jobs[order.id]?.worker === route.cluster)
  ) {
    return false;
  }
  return route ? role === 'partner' && route.cluster === clusterId() : role === 'administrator';
}

function decide(item, status, note) {
  if (
    !canVerify(item) ||
    item.status !== 'waiting' ||
    JSON.stringify(proofFor(item.key)) !== JSON.stringify(item)
  ) {
    throw Error('Muat ulang halaman untuk melihat status terbaru.');
  }
  if (status === 'revise' && !note) throw Error('Isi alasan penggantian bukti.');
  const list = proofs.read();
  const at = Date.now();
  const actor = owner();
  const next = list.map(p =>
    p.key !== item.key ? p : { ...p, status, history: [...p.history, { status, note, actor, at }] },
  );
  proofs.write(next, { throwOnError: true });
  try {
    if (status === 'verified') verify(item);
  } catch (e) {
    proofs.write(list);
    throw e;
  }
  const cluster = currentRole() === 'partner' ? clusterId() : '';
  if (cluster) {
    const state = regionalStore(cluster).read();
    const message =
      (item.id || item.key) +
      ' · ' +
      (status === 'verified' ? 'Bukti pembayaran disetujui.' : 'Diminta bukti pengganti.');
    const delivery = queueDelivery(state, 'payments', message, 'proof:' + item.key + ':' + at);
    state.history ??= [];
    state.history.unshift({
      message,
      target: item.id || item.key,
      actor,
      action: 'proof-' + status,
      at,
      delivery,
    });
    regionalStore(cluster).write(state);
  }
}

export function bindVerification(root, signal) {
  const header = root.querySelector('header');
  root.replaceChildren(header);
  header.querySelector('p').textContent =
    'Periksa nominal, metode dan bukti sebelum menyetujui pembayaran simulasi.';
  const all = proofs
    .read()
    .filter(canVerify)
    .filter(p => p.type !== 'order' || findOrder(p.key)?.status !== 'cancelled');
  const items = all.filter(p => p.status === 'waiting');
  const panel = document.createElement('section');
  panel.className = 'tc-proof';
  panel.innerHTML = '<h2>Perlu diperiksa</h2><small></small>';
  panel.querySelector('small').textContent = items.length
    ? items.length + ' bukti perlu diperiksa · Simulasi DOKU'
    : 'Tidak ada bukti yang menunggu pemeriksaan.';
  root.querySelector('header').after(panel);
  const archived = all.filter(item => item.status !== 'waiting');
  const history = document.createElement('section');
  history.className = 'tc-proof';
  history.innerHTML = '<h2>Riwayat verifikasi</h2>';
  if (archived.length) root.append(history);
  function proofMedia(row, item) {
    if (!root.closest('[data-regional]')) return;
    const order = findOrder(item.type === 'order' ? item.key : item.id);
    const line =
      order?.items.find(line => line.service || line.booking || line.prepaidService) ||
      order?.items[0];
    if (line) row.querySelector('summary').prepend(itemMedia(line));
  }
  for (const item of archived) {
    const row = document.createElement('details');
    row.innerHTML = '<summary></summary>';
    row.querySelector('summary').textContent =
      (item.type === 'role' ? item.role + ' · ' + item.email : item.id || item.key) +
      ' · ' +
      item.amount +
      ' · ' +
      proofLabels[item.status];
    proofMedia(row, item);
    row.append(proofHistory(item), proofFile(item));
    history.append(row);
  }
  for (const item of items) {
    const row = document.createElement('details');
    row.innerHTML = `<summary></summary><div class="tc-proof-body"><strong></strong><label>Alasan jika bukti perlu diganti<input type="text" maxlength="160"></label>
 <button type="button" class="tc-button tc-button--outline">Minta bukti baru</button>
 <button type="button" class="tc-button tc-button--primary">Verifikasi pembayaran</button>
 <small role="alert"></small></div>`;
    if (root.closest('[data-regional]')) row.id = 'proof-' + item.key;
    const identity =
      item.type === 'role'
        ? 'Pendaftaran ' + item.role + ' · ' + item.email
        : item.type === 'income'
          ? 'Penerimaan ' + item.role + ' · ' + item.id
          : item.key;
    row.querySelector('summary').textContent = identity + ' · ' + item.amount;
    proofMedia(row, item);
    const method = row.querySelector('strong');
    method.textContent = 'DOKU (simulasi) · ' + item.method;
    method.after(proofHistory(item), proofFile(item));
    const input = row.querySelector('input');
    const [revise, approve] = row.querySelectorAll('button');
    function commit(status) {
      try {
        decide(item, status, status === 'revise' ? input.value.trim() : '');
        // When signed in as Partner Wilayah, guardChanges flushes on a microtask and
        // navigates to Aktivitas saya; deferring reload prevents aborting that flush.
        if (currentRole() === 'partner') return;
        location.reload();
      } catch (e) {
        row.querySelector('[role=alert]').textContent = e.message;
      }
    }
    revise.addEventListener('click', () => commit('revise'), { signal });
    approve.addEventListener('click', () => commit('verified'), { signal });
    panel.append(row);
  }
}
