import { installation, sampleKeys } from '../../regional/client.mjs';
import { showPopup } from '../components/dashboard-popup.js';
import {
  clearClientSession,
  disconnectPreview,
  mainRequest,
  previewState,
  registerPreview,
  registry,
  serviceReady,
  syncClient,
} from '../components/client-session.js';
import { activeRole } from '../components/account-view.js';
import {
  approvedApplication,
  demoLogin,
  identity,
  isAccountClosed,
  owner,
  rememberWork,
} from '../components/role-applications.js';

const mounted = new WeakSet();
const go = page => location.replace('client-' + page + '.html');

function ensurePreviewPartnerIdentity() {
  const current = identity.read();
  if (current && approvedApplication('partner', current)) return current;
  if (!current) {
    identity.write('partner@contoh.com');
    demoLogin.write('yes');
    return 'partner@contoh.com';
  }
  return current;
}

export default function initClient(root = document) {
  const panel = root.querySelector('[data-client-page]');
  if (!panel || mounted.has(panel)) return () => {};
  mounted.add(panel);

  const preview = panel.dataset.connectionMode === 'preview';
  const page = panel.dataset.clientPage;
  const cluster = panel.dataset.cluster || installation.id;
  const controller = new AbortController();
  const { signal } = controller;
  const status = panel.querySelector('[role=status]');
  const pairForm = panel.querySelector('[data-pair]');

  if (!preview) {
    for (const el of panel.querySelectorAll(
      '[data-preview-help], [data-connect-action="sample"]',
    )) {
      el.hidden = true;
    }
  } else {
    const email = ensurePreviewPartnerIdentity();
    if (isAccountClosed(email, 'partner') && page !== 'denied') {
      clearClientSession();
      go('denied');
      return () => {
        controller.abort();
        mounted.delete(panel);
      };
    }
    const state = previewState();
    if (page === 'connected' && state !== 'connected') go(state);
    if (page === 'pending' && state !== 'pending') go(state);
  }

  function showMessage(text) {
    if (!status) return;
    status.textContent = text;
    showPopup(status, { signal });
  }

  if (preview) {
    window.addEventListener(
      'storage',
      event => {
        if (event.key === registry.key || !event.key) {
          const next = previewState();
          if (next !== page && ['pending', 'connected', 'denied', 'expired'].includes(next)) {
            go(next);
          }
        }
      },
      { signal },
    );
  }

  pairForm?.addEventListener(
    'submit',
    async event => {
      event.preventDefault();
      const keyId = pairForm.querySelector('[data-key-id]')?.value.trim() || '';
      const pairingKey = pairForm.querySelector('[data-pairing-key]')?.value.trim() || '';
      const submitBtn = pairForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        if (preview) {
          const email = ensurePreviewPartnerIdentity();
          if (isAccountClosed(email, 'partner')) return go('denied');
          const next = registerPreview(keyId, pairingKey);
          pairForm.reset();
          return go(next);
        }
        const res = await mainRequest(
          'register',
          { keyId, pairingKey },
          AbortSignal.timeout(10000),
        );
        pairForm.reset();
        if (res.error) return go(res.error);
        return go(res.status === 'approved' ? 'connected' : 'pending');
      } catch (error) {
        showMessage(error.message || 'Koneksi gagal diajukan. Periksa kunci dan coba lagi.');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    },
    { signal },
  );

  panel.addEventListener(
    'click',
    async event => {
      const button = event.target.closest('[data-connect-action]');
      if (!button || button.disabled) return;
      const action = button.dataset.connectAction;
      if (action === 'sample' && preview && pairForm) {
        const keyInput = pairForm.querySelector('[data-key-id]');
        const secretInput = pairForm.querySelector('[data-pairing-key]');
        if (keyInput) keyInput.value = sampleKeys.keyId;
        if (secretInput) secretInput.value = sampleKeys.pairingKey;
        showMessage('Kunci contoh diisi. Pilih Ajukan koneksi untuk mengirim ke Administrator.');
        return;
      }

      button.disabled = true;
      try {
        if (action === 'disconnect') {
          if (preview) disconnectPreview();
          else await mainRequest('disconnect', {}, AbortSignal.timeout(10000));
          clearClientSession();
          activeRole.write('');
          return go('connect');
        }
        if (action === 'check' || action === 'open') {
          if (preview && isAccountClosed(owner(), 'partner')) {
            clearClientSession();
            return go('denied');
          }
          const state = await syncClient(preview, cluster);
          if (state !== 'connected') {
            if (state === page) {
              showMessage(
                state === 'pending'
                  ? 'Masih menunggu persetujuan Administrator di server utama.'
                  : state === 'connect'
                    ? 'Belum ada instalasi terdaftar. Masukkan kunci pemasangan terlebih dahulu.'
                    : 'Sinkronisasi belum siap (' + state + ').',
              );
              return;
            }
            return go(state);
          }
          if (action === 'open') {
            if (!serviceReady(cluster)) return go('offline');
            activeRole.write('partner');
            rememberWork('partner');
            return location.replace('../partner/index.html');
          }
          if (page !== 'connected') return go('connected');
          showMessage('Semua layanan Partner Wilayah telah tersinkron.');
        }
      } catch (error) {
        showMessage(error.message || 'Gagal memeriksa koneksi server utama.');
      } finally {
        button.disabled = false;
      }
    },
    { signal },
  );

  return () => {
    controller.abort();
    mounted.delete(panel);
  };
}
