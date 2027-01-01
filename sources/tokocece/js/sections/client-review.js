import {
  registry,
  reviewer,
  previewState,
  decideClient,
  mainRequest,
} from '../components/client-session.js';

export function bindClientReview(shell, signal) {
  const home = shell.querySelector('[data-inspection-home]');
  if (!home || !reviewer()) return;
  const preview = shell.dataset.connectionMode === 'preview';
  const panel = document.createElement('section');
  panel.className = 'tc-work-tile tc-work-reviews';
  home.prepend(panel);
  async function render() {
    panel.hidden = true;
    try {
      const item = preview ? registry.read() : await mainRequest('review', {}, signal);
      const state = preview ? previewState(item) : item.status;
      const active = state === 'connected' || state === 'approved';
      if (!active && state !== 'pending') return;
      panel.innerHTML =
        '<h2>Koneksi Partner Wilayah</h2><p></p><div class="tc-regional-actions"></div><small role="status"></small>';
      panel.querySelector('p').textContent = [
        item.cluster,
        item.client,
        item.actor,
        active ? 'Disetujui' : 'Menunggu persetujuan',
      ].join(' · ');
      const choices = active
        ? [['revoked', 'Cabut koneksi']]
        : [
            ['approved', 'Setujui koneksi'],
            ['denied', 'Tolak'],
          ];
      for (const [decision, label] of choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className =
          'tc-button tc-button--' + (decision === 'approved' ? 'primary' : 'outline');
        button.textContent = label;
        button.dataset.clientDecision = decision;
        button.onclick = async () => {
          if (!reviewer() || !confirm(label + ' untuk ' + item.client + ' (' + item.cluster + ')?'))
            return;
          panel.inert = true;
          try {
            if (preview) decideClient(item.id, decision);
            else if (
              (await mainRequest('decision', { id: item.id, decision }, signal)).status !== decision
            )
              throw Error();
            await render();
            if (panel.hidden) {
              panel.hidden = false;
              panel.textContent = decision === 'denied' ? 'Koneksi ditolak.' : 'Koneksi dicabut.';
            }
          } catch {
            panel.querySelector('[role=status]').textContent =
              'Keputusan gagal. Muat ulang untuk memeriksa permintaan.';
          } finally {
            panel.inert = false;
          }
        };
        panel.querySelector('div').append(button);
      }
      panel.hidden = false;
    } catch {
      panel.hidden = false;
      panel.textContent = 'Permintaan koneksi tidak tersedia.';
    }
  }
  render();
  if (preview)
    window.addEventListener(
      'storage',
      e => {
        if (e.key === registry.key) render();
      },
      { signal },
    );
}
