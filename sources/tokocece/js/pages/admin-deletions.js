import {
  activeOrdersForDeletion,
  decideDeletionRequest,
  pendingDeletionRequests,
} from '../components/account-deletion.js';
import { currentRole, workRoles } from '../components/account-view.js';

export function bindDeletionReview(root, track, signal) {
  if ((currentRole() || 'administrator') !== 'administrator') return;
  const normalizedTrack = track ? track.toLowerCase() : '';
  const pending = pendingDeletionRequests(normalizedTrack);
  if (!pending.length) return;

  const queue = document.createElement('section');
  queue.className = 'tc-application-queue';
  queue.dataset.deletionQueue = '';
  const heading = document.createElement('h2');
  const note = document.createElement('small');
  note.textContent =
    'Pastikan tidak ada pesanan kerja atau belanja pribadi yang masih aktif sebelum menyetujui penghapusan akun.';
  queue.append(heading, note);

  let remaining = pending.length;
  const syncHeading = () => {
    heading.textContent = `Permintaan penghapusan akun (${remaining})`;
  };
  syncHeading();

  for (const item of pending) {
    const blocking = activeOrdersForDeletion(item.role, item.email, {
      inAdmin: true,
      includeBuyer: Boolean(item.includeBuyer),
    });
    const row = document.createElement('details');
    row.innerHTML = `<summary></summary>
      <dl class="tc-account-summary"></dl>
      <label>Alasan jika ditolak<input maxlength="200" placeholder="Jelaskan alasan penolakan permintaan"></label>
      <div class="tc-account-actions">
        <button type="button" class="tc-button tc-button--outline" data-reject-deletion>Tolak permintaan</button>
        <button type="button" class="tc-button tc-account-danger" data-approve-deletion>Setujui penghapusan</button>
      </div>
      <p role="status"></p>`;

    const roleLabel = workRoles[item.role] || item.role;
    const scopeLabel = item.includeBuyer
      ? `Hapus ${roleLabel} & akun pembeli`
      : `Hapus peran ${roleLabel} saja`;
    row.querySelector('summary').textContent =
      `${item.email} · ${roleLabel} (${item.operatorCode}) · ${scopeLabel}`;

    const summaryList = row.querySelector('dl');
    const facts = [
      ['Referensi', item.id],
      ['Akun & peran', `${item.email} · ${roleLabel} (${item.operatorCode})`],
      ['Cakupan penghapusan', scopeLabel],
      ['Verifikasi identitas', item.verifiedVia || 'Terverifikasi sebelum pengajuan'],
      ['Diajukan pada', item.createdAt],
      ['Alasan pengajuan', item.reason + (item.details ? ' — ' + item.details : '')],
      [
        'Pemeriksaan pesanan aktif',
        blocking.length
          ? `${blocking.length} pesanan aktif (${blocking.map(o => o.id).join(', ')}) · Tidak memenuhi syarat`
          : '0 pesanan aktif · Memenuhi syarat penghapusan',
      ],
    ];
    for (const [label, value] of facts) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      summaryList.append(dt, dd);
    }

    const reasonInput = row.querySelector('input');
    const rejectBtn = row.querySelector('[data-reject-deletion]');
    const approveBtn = row.querySelector('[data-approve-deletion]');
    const feedback = row.querySelector('p[role="status"]');

    if (blocking.length > 0) {
      approveBtn.disabled = true;
      feedback.textContent =
        'Persetujuan dikunci sementara karena akun masih memiliki pesanan aktif.';
    }

    function decide(status) {
      const result = decideDeletionRequest(
        item.id,
        status,
        status === 'rejected' ? reasonInput.value : '',
      );
      if (result.error) {
        feedback.textContent = result.error;
        if (status === 'rejected') reasonInput.focus();
        return;
      }
      const done = document.createElement('p');
      done.setAttribute('role', 'status');
      done.textContent =
        `${item.email} · ` +
        (status === 'approved' ? 'Penghapusan akun disetujui' : 'Permintaan penghapusan ditolak');
      row.replaceWith(done);
      remaining--;
      syncHeading();
    }

    rejectBtn.addEventListener('click', () => decide('rejected'), { signal });
    approveBtn.addEventListener('click', () => decide('approved'), { signal });
    queue.append(row);
  }

  root.querySelector('header')?.after(queue);
  signal.addEventListener('abort', () => queue.remove(), { once: true });
}
