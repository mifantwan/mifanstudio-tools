import { currentRole, workRoles } from '../components/account-view.js';
import { regionRequests, locationText } from '../components/agent-regions.js';
import { hasRegionalPartner } from '../components/regional-directory.js';

export function bindRegionReview(root, role, signal) {
  if ((currentRole() || 'administrator') !== 'administrator') return;
  const normalizedRole = role ? role.toLowerCase() : '';
  const pending = regionRequests
    .read()
    .filter(
      r =>
        (!normalizedRole || (r.role || 'agen') === normalizedRole) &&
        r.status === 'pending' &&
        !hasRegionalPartner(r.proposed?.city),
    );
  if (!pending.length) return;
  const queue = document.createElement('section');
  queue.className = 'tc-application-queue';
  queue.innerHTML =
    '<h2>Perubahan wilayah ' +
    (normalizedRole ? workRoles[normalizedRole] || normalizedRole : 'Agen & Mitra') +
    '</h2><small>Wilayah baru berlaku untuk penugasan berikutnya. Jadwal yang sudah dibuat tetap berlaku.</small>';
  for (const item of pending) {
    const itemRole = workRoles[item.role || 'agen'] || 'Agen';
    const row = document.createElement('details');
    row.innerHTML = `<summary></summary><dl class="tc-account-summary"><dt>Wilayah aktif</dt><dd></dd><dt>Wilayah usulan</dt><dd></dd></dl>
 <label>Alasan jika ditolak<input maxlength="180" placeholder="Jelaskan alasan penolakan"></label>
 <button type="button" class="tc-button tc-button--outline">Tolak permintaan</button>
 <button type="button" class="tc-button tc-button--primary">Setujui wilayah</button><p role="status"></p>`;
    row.querySelector('summary').textContent =
      item.email +
      (!normalizedRole ? ' (' + itemRole + ')' : '') +
      ' · ' +
      item.before.city +
      ' → ' +
      item.proposed.city;
    const [old, next] = row.querySelectorAll('dd');
    old.textContent = locationText(item.before);
    next.textContent = locationText(item.proposed);
    const [reject, approve] = row.querySelectorAll('button');
    function decide(status) {
      const list = regionRequests.read();
      const record = list.find(r => r.id === item.id && r.status === 'pending');
      if (!record || (currentRole() || 'administrator') !== 'administrator') return;
      const note = status === 'rejected' ? row.querySelector('input').value.trim() : '';
      const feedback = row.querySelector('p');
      if (status === 'rejected' && !note) {
        feedback.textContent = 'Isi alasan penolakan.';
        row.querySelector('input').focus();
        return;
      }
      Object.assign(record, { status, note });
      if (!regionRequests.write(list)) {
        feedback.textContent = 'Perubahan belum tersimpan.';
        return;
      }
      const done = document.createElement('p');
      done.setAttribute('role', 'status');
      done.textContent =
        item.email + ' · ' + (status === 'approved' ? 'Wilayah disetujui' : 'Permintaan ditolak');
      row.replaceWith(done);
    }
    reject.addEventListener('click', () => decide('rejected'), { signal });
    approve.addEventListener('click', () => decide('approved'), { signal });
    queue.append(row);
  }
  root.querySelector('header')?.after(queue);
  signal?.addEventListener('abort', () => queue.remove(), { once: true });
}
