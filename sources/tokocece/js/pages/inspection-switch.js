import {
  syncClient,
  clearClientSession,
  syncedAvailability,
} from '../components/client-session.js';
import { directPartner, regionalStore } from '../components/regional-directory.js';
import { latestDeletionRequest } from '../components/account-deletion.js';
import { agenAvailability, setAgenAvailability } from '../components/agent-settings.js';
import { availabilityOwner } from '../components/preview-staff.js';

const lockedMessage = 'Penerimaan dijeda selama penutupan akun ditinjau.';
const status = {
  available: 'Menerima tugas baru',
  paused: 'Tugas baru dijeda',
};
const message = {
  available: {
    title: 'Inspeksi aktif',
    body: 'Tugas baru bisa masuk kembali.',
    tone: 'success',
    icon: '✓',
  },
  paused: {
    title: 'Inspeksi dijeda',
    body: 'Jadwal yang sudah dipesan tetap berjalan.',
    tone: 'warning',
    icon: 'Ⅱ',
  },
  locked: { title: 'Penerimaan dikunci', body: lockedMessage, tone: 'warning', icon: '!' },
};
const saveError = body => ({ title: 'Status belum tersimpan', body, tone: 'error', icon: '!' });

export function bindInspectionSwitch(shell, role, signal) {
  const controls = shell.querySelectorAll('[data-inspection-switch], [data-toggle-availability]');
  const feedback = shell.querySelector('[data-inspection-feedback]');
  const notice = shell.querySelector('[data-inspection-notice]');
  const noticeTitle = notice?.querySelector('[data-inspection-title]');
  const noticeIcon = notice?.querySelector('[data-inspection-mark]');
  const noticeMessage = notice?.querySelector('[data-inspection-message]');
  const undo = notice?.querySelector('[data-inspection-undo]');
  const dismiss = notice?.querySelector('[data-inspection-dismiss]');
  const badge = shell.querySelector('[data-availability-badge]');
  const note = shell.querySelector('[data-availability-note]');
  const options = signal ? { signal } : undefined;
  const activeNote =
    role === 'agen'
      ? 'Menerima inspeksi COD laptop baru di wilayah aktif.'
      : 'Menerima inspeksi perangkat baru di tokomu.';

  let change;
  let trigger;
  let hideTimer;
  let hovered = false;

  function readState() {
    const account = availabilityOwner(role);
    const cluster = directPartner();
    return {
      account,
      mode: agenAvailability(account),
      locked: latestDeletionRequest(undefined, cluster ? 'partner' : role)?.status === 'pending',
      explanation: lockedMessage,
    };
  }

  let syncing = false;
  async function saveMode(mode, account) {
    const cluster = directPartner();
    if (!cluster) return setAgenAvailability(mode, account);
    if (syncing) return false;
    syncing = true;
    const state = await syncClient(shell.dataset.connectionMode === 'preview', cluster, mode);
    syncing = false;
    if (signal?.aborted) return false;
    if (
      state !== 'connected' ||
      syncedAvailability() !== mode ||
      directPartner() !== cluster ||
      !setAgenAvailability(mode, account)
    ) {
      clearClientSession();
      shell.inert = true;
      location.replace('../accounts/client-offline.html');
      return false;
    }
    return true;
  }

  function canUndo({ account, mode, locked }) {
    return !locked && change?.account === account && change?.next === mode;
  }

  function closeFeedback() {
    clearTimeout(hideTimer);
    hovered = false;
    if (notice?.contains(shell.ownerDocument.activeElement))
      trigger?.focus({ preventScroll: true });
    if (notice) notice.hidden = true;
    change = undefined;
  }

  function scheduleDismissal() {
    clearTimeout(hideTimer);
    if (!notice || notice.hidden || hovered || notice.matches(':focus-within')) return;
    hideTimer = setTimeout(closeFeedback, 2000);
  }

  function announce({ title, body, tone, icon }, previousChange) {
    change = previousChange;
    if (undo) undo.hidden = !change;
    if (noticeTitle) noticeTitle.textContent = title;
    if (noticeIcon) noticeIcon.textContent = icon;
    if (noticeMessage) noticeMessage.textContent = body;
    if (notice) {
      notice.dataset.tone = tone;
      notice.hidden = false;
    }
    if (feedback) feedback.textContent = title + '. ' + body;
    scheduleDismissal();
  }

  function render() {
    const state = readState();
    const cluster = directPartner();
    const area = cluster && regionalStore(cluster).read().profile.storeArea;
    const available = !state.locked && state.mode === 'available';
    const visualMode = state.locked ? 'locked' : available ? 'available' : 'paused';
    const hint = state.locked
      ? state.explanation
      : available
        ? 'Inspeksi aktif · Klik untuk menjeda tugas baru'
        : 'Inspeksi dijeda · Klik untuk menerima tugas baru';
    for (const control of controls) {
      control.hidden = false;
      control.dataset.mode = visualMode;
      control.setAttribute('aria-pressed', String(available));
      control.setAttribute('aria-disabled', String(state.locked));
      if (control.hasAttribute('data-inspection-switch')) {
        if (area) control.setAttribute('aria-label', 'Penerimaan tugas Mitra · ' + area);
        control.title = area ? area + ' · ' + hint : hint;
        control.setAttribute('aria-description', hint);
      } else {
        control.title = hint;
      }
    }
    if (badge) {
      badge.textContent = state.locked ? 'Sedang ditinjau' : status[state.mode];
      badge.className = 'tc-badge tc-badge--' + (available ? 'success' : 'neutral');
    }
    if (note)
      note.textContent = state.locked
        ? state.explanation
        : available
          ? activeNote
          : 'Jadwal yang sudah dipesan tetap berjalan.';
    if (change && !canUndo(state)) closeFeedback();
  }

  for (const control of controls) {
    control.addEventListener(
      'click',
      async () => {
        if (syncing) return;
        trigger = control;
        if (notice) {
          const card = control.closest('.tc-agent-availability');
          if (card) card.append(notice);
          else feedback?.after(notice);
        }
        const { account, mode, locked, explanation } = readState();
        if (locked) return announce({ ...message.locked, body: explanation });
        const next = mode === 'available' ? 'paused' : 'available';
        if (!(await saveMode(next, account))) {
          return announce(saveError('Coba lagi.'), change);
        }
        announce(message[next], { account, mode, next });
        shell.dispatchEvent(new Event('tc-inspection-availability'));
      },
      options,
    );
  }

  undo?.addEventListener(
    'click',
    async () => {
      if (syncing) return;
      const state = readState();
      if (!canUndo(state)) {
        trigger?.focus({ preventScroll: true });
        return announce(
          state.locked
            ? message.locked
            : {
                title: 'Status sudah berubah',
                body: 'Periksa status penerimaan inspeksi.',
                tone: 'warning',
                icon: '!',
              },
        );
      }
      const { account, mode } = change;
      if (!(await saveMode(mode, account))) {
        return announce(saveError('Gagal mengurungkan perubahan. Coba lagi.'), change);
      }
      trigger?.focus({ preventScroll: true });
      announce({ ...message[mode], title: 'Perubahan diurungkan' });
      shell.dispatchEvent(new Event('tc-inspection-availability'));
    },
    options,
  );
  dismiss?.addEventListener('click', closeFeedback, options);
  notice?.addEventListener(
    'pointerenter',
    event => {
      if (event.pointerType === 'touch') return;
      hovered = true;
      clearTimeout(hideTimer);
    },
    options,
  );
  notice?.addEventListener(
    'pointerleave',
    () => {
      hovered = false;
      scheduleDismissal();
    },
    options,
  );
  notice?.addEventListener('focusin', () => clearTimeout(hideTimer), options);
  notice?.addEventListener('focusout', () => queueMicrotask(scheduleDismissal), options);
  signal?.addEventListener('abort', closeFeedback, { once: true });
  shell.addEventListener('tc-inspection-availability', render, options);
  shell.ownerDocument.defaultView.addEventListener('pageshow', render, options);
  render();
}
