import { applications, states, receipt } from '../components/role-applications.js';
import { currentRole } from '../components/account-view.js';

export function bindApplicationReview(root, track, signal) {
  if (currentRole() !== 'administrator') return;
  const pending = applications
    .read()
    .filter(a => a.role === track && a.payment && a.status === 'pending');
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
    const row = document.createElement('details');
    row.innerHTML = `<summary></summary><dl class="tc-account-summary"></dl>
 <label>Catatan perbaikan<input class="tc-control" maxlength="240" placeholder="Bagian yang perlu diperbaiki"></label>
 <button type="button" class="tc-button tc-button--outline">Minta perbaikan</button>
 <button type="button" class="tc-button tc-button--primary">Setujui pengajuan</button>
 <p role="status"></p>`;
    row.querySelector('summary').textContent = entry.data[0][1] + ' · ' + entry.owner;
    for (const [label, value] of [
      ['Referensi', entry.id],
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
      if (!record || currentRole() !== 'administrator') return;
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
