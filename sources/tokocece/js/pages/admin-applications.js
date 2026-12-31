import { applications, states, receipt } from '../components/role-applications.js';
import { activeWorkOrders, latestDeletionRequest } from '../components/account-deletion.js';
import { readOrders } from '../components/order-store.js';
import { operatorCode } from '../../services/dispatch.mjs';
import { currentRole, workRoles } from '../components/account-view.js';

export function bindApplicationReview(root, track, signal) {
  if ((currentRole() || 'administrator') !== 'administrator') return;
  const normalizedTrack = track ? track.toLowerCase() : '';
  const pending = applications
    .read()
    .filter(
      a => (!normalizedTrack || a.role === normalizedTrack) && a.payment && a.status === 'pending',
    );
  if (!pending.length) return;
  const queue = document.createElement('section');
  queue.className = 'tc-application-queue';
  const heading = document.createElement('h2');
  queue.append(heading);
  let count = pending.length;
  const refresh = () => {
    heading.textContent = 'Pengajuan baru (' + count + ')';
  };
  refresh();
  for (const entry of pending) {
    const entryTrack = entry.role;
    const roleLabel = workRoles[entryTrack] || entryTrack;
    const row = document.createElement('details');
    row.innerHTML = `<summary></summary><dl class="tc-account-summary"></dl>
 <label>Catatan perbaikan<input maxlength="240" placeholder="Bagian yang perlu diperbaiki"></label>
 <button type="button" class="tc-button tc-button--outline">Minta perbaikan</button>
 <button type="button" class="tc-button tc-button--primary">Setujui pengajuan</button>
 <p role="status"></p>`;
    row.querySelector('summary').textContent =
      entry.data[0][1] + ' · ' + entry.owner + (!normalizedTrack ? ' · ' + roleLabel : '');
    for (const [label, value] of [
      ['Referensi', entry.id],
      ['Peran', roleLabel],
      ['Pembayaran', receipt(entry)],
      ...entry.data,
    ]) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      row.querySelector('dl').append(dt, dd);
    }
    const input = row.querySelector('input');
    const [revise, approve] = row.querySelectorAll('button');
    function decide(status) {
      const note = status === 'revise' ? input.value.trim() : '';
      const feedback = row.querySelector('p');
      if (status === 'revise' && !note) {
        feedback.textContent = 'Tulis bagian yang perlu diperbaiki.';
        input.focus();
        return;
      }
      const list = applications.read();
      const record = list.find(a => a.id === entry.id && a.payment && a.status === 'pending');
      if (!record || (currentRole() || 'administrator') !== 'administrator') return;
      if (status === 'approved' && entryTrack === 'mitra') {
        const previous = list.find(
          a => a.owner === entry.owner && a.role === 'agen' && a.status === 'approved',
        );
        if (previous || entry.owner === 'ayu@example.com') {
          const code = operatorCode('agen', entry.owner);
          const reserved = readOrders().some(
            order =>
              order.status === 'pending' &&
              order.items.some(item => item.booking?.agentCode === code),
          );
          if (
            reserved ||
            activeWorkOrders('agen', entry.owner).length ||
            latestDeletionRequest(entry.owner, 'agen')?.status === 'pending'
          ) {
            feedback.textContent =
              'Selesaikan tugas COD, reservasi, dan peninjauan penutupan Agen sebelum mengaktifkan Mitra.';
            return;
          }
          if (previous) previous.status = 'superseded';
        }
      }
      if (
        status === 'approved' &&
        entryTrack === 'agen' &&
        list.some(
          a =>
            a.owner === entry.owner && a.role === 'mitra' && a.payment && a.status === 'approved',
        )
      ) {
        feedback.textContent = 'Akun sudah memiliki peran Mitra Toko.';
        return;
      }
      Object.assign(record, { status, note });
      if (!applications.write(list)) {
        feedback.textContent = 'Gagal menyimpan. Coba lagi.';
        return;
      }
      const done = document.createElement('p');
      done.setAttribute('role', 'status');
      done.textContent = entry.owner + ' · ' + states[status];
      row.replaceWith(done);
      count--;
      refresh();
    }
    revise.addEventListener('click', () => decide('revise'), { signal });
    approve.addEventListener('click', () => decide('approved'), { signal });
    queue.append(row);
  }
  root.querySelector('header').after(queue);
  signal.addEventListener('abort', () => queue.remove(), { once: true });
}
