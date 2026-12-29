import { copyText } from '../js/components/clipboard.js';
import { bindValidation, feedback } from '../js/components/feedback.js';
import { createJsonStorage } from '../js/components/storage.js';
import initThemeSwitchers from '../js/components/theme.js';
import initPagePosition from '../js/elements/page-position.js';
import { mountLayer } from '../js/runtime.js';

const DRAFT_KEY = 'tokocece.install.draft.v1';
const SUMMARY_KEY = 'tokocece.install.summary.v1';
const mountedWizards = new WeakSet();
const mountedCompletes = new WeakSet();

const draftStore = createJsonStorage(
  DRAFT_KEY,
  () => ({ step: 0, unlocked: 0, values: {} }),
  'sessionStorage',
  data => Boolean(data && typeof data === 'object' && typeof data.values === 'object'),
);

const summaryStore = createJsonStorage(
  SUMMARY_KEY,
  () => null,
  'sessionStorage',
  data => Boolean(data && typeof data === 'object'),
);

function isSensitiveField(field) {
  return (
    field.type === 'password' ||
    field.hasAttribute('data-reveal-active') ||
    field.hasAttribute('data-code')
  );
}

function errorFor(field) {
  const raw = field.value;
  const value = raw.trim();
  const kind = field.dataset.fieldKind || '';

  if (field.hasAttribute('data-code')) {
    if (!value) return 'Masukkan 6 digit kode verifikasi.';
    if (!/^[0-9]{6}$/.test(value)) return 'Masukkan 6 digit angka dari aplikasi autentikator.';
    const expected = field.dataset.sampleCode || '246810';
    return value === expected ? '' : `Gunakan kode contoh ${expected} pada mode pratinjau.`;
  }

  if (kind === 'db-password') {
    if (raw === 'wrong_password') return 'Autentikasi gagal. Periksa kata sandi layanan.';
    return '';
  }

  if (!field.required && !value) return '';

  if (!value) {
    if (kind === 'host') return 'Isi alamat host layanan.';
    if (kind === 'port') return 'Isi nomor port layanan.';
    if (kind === 'db-index') return 'Isi indeks basis data.';
    if (kind === 'database') return 'Isi nama basis data.';
    if (kind === 'db-username') return 'Isi nama pengguna layanan.';
    if (kind === 'admin-name') return 'Isi nama lengkap administrator.';
    if (kind === 'admin-email') return 'Isi alamat email administrator.';
    if (kind === 'admin-password') return 'Isi kata sandi administrator.';
    if (kind === 'admin-password-confirm') return 'Ketik ulang kata sandi administrator.';
    return 'Isi kolom ini.';
  }

  if (kind === 'host') {
    if (!/^[^\s/]+$/.test(value)) return 'Masukkan host tanpa spasi atau garis miring.';
    if (value === 'invalid.host') return 'Server tidak ditemukan. Periksa nama host.';
    if (value === 'timeout.test') return 'Waktu koneksi habis saat menghubungi server.';
    return '';
  }

  if (kind === 'port') {
    if (!/^[0-9]+$/.test(value)) return 'Masukkan nomor port berupa angka.';
    const port = Number(value);
    if (port < 1 || port > 65535) return 'Masukkan nomor port dari 1 hingga 65535.';
    if (port === 9999) return 'Koneksi ditolak pada port 9999.';
    return '';
  }

  if (kind === 'db-index') {
    const min = Number(field.dataset.min ?? 0);
    const max = Number(field.dataset.max ?? 15);
    if (!/^[0-9]+$/.test(value)) return `Masukkan bilangan bulat dari ${min} hingga ${max}.`;
    const idx = Number(value);
    return idx >= min && idx <= max ? '' : `Masukkan indeks basis data dari ${min} hingga ${max}.`;
  }

  if (kind === 'database') {
    if (!/^[^\s/]+$/.test(value)) return 'Masukkan nama basis data tanpa spasi atau garis miring.';
    if (value === 'unknown_db') return 'Basis data tidak ditemukan pada server.';
    return '';
  }

  if (kind === 'db-username') {
    if (value === 'wrong_user') return 'Autentikasi gagal. Nama pengguna tidak dikenali.';
    return '';
  }

  if (kind === 'admin-email') {
    return !field.validity.typeMismatch && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? ''
      : 'Masukkan alamat email yang valid, misalnya admin@contoh.com.';
  }

  if (kind === 'admin-password') {
    const minLen = field.minLength > 0 ? field.minLength : 12;
    return raw.length >= minLen ? '' : `Gunakan minimal ${minLen} karakter.`;
  }

  if (kind === 'admin-password-confirm') {
    const targetId = field.dataset.confirmFor;
    const primary = targetId ? field.form?.querySelector(`#${targetId}`) : null;
    return primary && raw !== primary.value ? 'Kata sandi tidak sama.' : '';
  }

  return field.validity.valid ? '' : 'Periksa kembali nilai kolom ini.';
}

function resetReveals(scope) {
  for (const button of scope.querySelectorAll('[data-reveal]')) {
    const input = button.previousElementSibling;
    if (!input) continue;
    input.type = 'password';
    input.removeAttribute('data-reveal-active');
    button.textContent = 'Lihat';
    button.setAttribute('aria-label', 'Tampilkan kata sandi');
    button.setAttribute('aria-pressed', 'false');
  }
}

function bindReveals(scope, signal) {
  for (const button of scope.querySelectorAll('[data-reveal]')) {
    const input = button.previousElementSibling;
    if (!input) continue;
    button.hidden = false;
    button.addEventListener(
      'click',
      () => {
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        if (reveal) input.setAttribute('data-reveal-active', '');
        else input.removeAttribute('data-reveal-active');
        button.textContent = reveal ? 'Tutup' : 'Lihat';
        button.setAttribute(
          'aria-label',
          reveal ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi',
        );
        button.setAttribute('aria-pressed', String(reveal));
      },
      { signal },
    );
  }
}

function bindCopyButton(button, liveRegion, signal, copiedLabel = '✓ Tersalin') {
  if (!button) return;
  const original = button.textContent;
  let timer;
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  button.addEventListener(
    'click',
    async () => {
      const value = button.dataset.copyText || button.dataset.copyCodes || '';
      const targetId = button.getAttribute('aria-controls');
      const fallbackNode = targetId ? button.ownerDocument.getElementById(targetId) : null;
      const ok = await copyText(value, fallbackNode);
      clearTimeout(timer);
      button.textContent = ok ? copiedLabel : 'Pilih & salin';
      if (liveRegion) {
        liveRegion.textContent = ok
          ? 'Berhasil disalin ke papan klip.'
          : 'Teks dipilih. Tekan Salin untuk menyalin.';
      }
      timer = setTimeout(() => {
        button.textContent = original;
      }, 1800);
    },
    { signal },
  );
}

function bindSubmit(form, validate, liveRegion, signal, advance) {
  const button = form.querySelector('[type="submit"]');
  const back = form.querySelector('[data-back]');
  const inputs = form.querySelectorAll('input');
  const win = form.ownerDocument.defaultView;
  let timer;

  function reset() {
    clearTimeout(timer);
    delete button.dataset.submitState;
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
    for (const input of inputs) input.readOnly = false;
    if (back) back.disabled = false;
  }

  function clearFailure() {
    if (button.dataset.submitState === 'error') reset();
  }

  button.disabled = false;
  form.addEventListener('input', clearFailure, { signal });
  back?.addEventListener('click', clearFailure, { signal });
  win?.addEventListener('pagehide', reset, { signal });
  signal.addEventListener('abort', reset, { once: true });

  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      clearFailure();
      if (button.dataset.submitState) return;
      resetReveals(form);
      button.dataset.submitState = 'pending';
      button.setAttribute('aria-busy', 'true');
      button.setAttribute('aria-disabled', 'true');
      if (liveRegion) liveRegion.textContent = 'Memeriksa pengaturan…';
      if (back) back.disabled = true;
      for (const input of inputs) input.readOnly = true;

      timer = setTimeout(() => {
        for (const input of inputs) input.readOnly = false;
        if (!validate()) {
          reset();
          button.dataset.submitState = 'error';
          if (liveRegion)
            liveRegion.textContent = 'Pemeriksaan gagal. Periksa kolom yang ditandai.';
          return;
        }
        for (const input of inputs) input.readOnly = true;
        button.removeAttribute('aria-busy');
        button.dataset.submitState = 'success';
        if (liveRegion) liveRegion.textContent = 'Pengaturan terverifikasi.';
        timer = setTimeout(() => {
          reset();
          advance();
        }, 420);
      }, 550);
    },
    { signal },
  );
}

function collectSummary(panels) {
  const services = {};
  for (const panel of panels) {
    if (panel.dataset.stepKind !== 'database') continue;
    const id = panel.dataset.step;
    const host = panel.querySelector('[data-field-kind="host"]')?.value.trim() || 'localhost';
    const port = panel.querySelector('[data-field-kind="port"]')?.value.trim() || '';
    const dbIndex = panel.querySelector('[data-field-kind="db-index"]')?.value.trim();
    const dbName = panel.querySelector('[data-field-kind="database"]')?.value.trim();
    const target = dbIndex !== undefined ? `db ${dbIndex}` : dbName || 'tokocece';
    services[id] = `${host}:${port} · ${target}`;
  }
  const adminEmail =
    panels
      .find(panel => panel.dataset.stepKind === 'administrator')
      ?.querySelector('[data-field-kind="admin-email"]')
      ?.value.trim() || 'admin@contoh.com';
  const adminName =
    panels
      .find(panel => panel.dataset.stepKind === 'administrator')
      ?.querySelector('[data-field-kind="admin-name"]')
      ?.value.trim() || '';
  return {
    admin: adminName ? `${adminName} (${adminEmail})` : adminEmail,
    services,
  };
}

export function initInstallWizard(root = document) {
  const main = root.querySelector?.('[data-install-wizard]');
  if (!main || mountedWizards.has(main)) return;
  mountedWizards.add(main);

  const controller = new AbortController();
  const { signal } = controller;
  const win = main.ownerDocument.defaultView;
  const panels = [...main.querySelectorAll('section[data-step]')];
  const stepButtons = [...main.querySelectorAll('[data-step-target]')];
  const countNode = main.querySelector('[data-count]');
  const liveRegion = main.querySelector('[data-wizard-live]');
  const forms = panels.map(panel => panel.querySelector('form'));

  let currentIndex = 0;
  let unlockedIndex = 0;

  function saveDraft() {
    const values = {};
    for (const form of forms) {
      for (const input of form.querySelectorAll('input[name]')) {
        if (isSensitiveField(input)) continue;
        values[input.name] = input.value;
      }
    }
    draftStore.write({ step: currentIndex, unlocked: unlockedIndex, values });
  }

  function syncStepper() {
    const activePanel = panels[currentIndex];
    const stepTitle = activePanel?.dataset.stepTitle || '';
    panels.forEach((panel, i) => {
      panel.hidden = i !== currentIndex;
    });
    stepButtons.forEach((btn, i) => {
      const completed = i < unlockedIndex && i !== currentIndex;
      const numNode = btn.querySelector('.tc-install-step-num');
      btn.classList.toggle('is-complete', i < unlockedIndex);
      btn.disabled = i > unlockedIndex;
      if (numNode) numNode.textContent = completed ? '✓' : String(i + 1);
      if (i === currentIndex) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
    if (countNode) {
      countNode.textContent = `Langkah ${currentIndex + 1} dari ${panels.length} · ${stepTitle}`;
    }
    if (activePanel?.dataset.scene) {
      main.style.setProperty('--tc-scene-position', activePanel.dataset.scene);
    }
  }

  function show(index, { focusHeading = true, announce = true } = {}) {
    const clamped = Math.max(0, Math.min(index, panels.length - 1));
    resetReveals(panels[currentIndex]);
    currentIndex = clamped;
    if (currentIndex > unlockedIndex) unlockedIndex = currentIndex;
    syncStepper();
    saveDraft();
    const activePanel = panels[currentIndex];
    if (announce && liveRegion) {
      const heading = activePanel.querySelector('h2')?.textContent || '';
      liveRegion.textContent = `Langkah ${currentIndex + 1} dari ${panels.length}: ${heading}.`;
    }
    if (focusHeading) {
      activePanel.querySelector('h2')?.focus({ preventScroll: true });
      main.querySelector('.tc-install-panel')?.scrollIntoView({ block: 'nearest' });
    }
  }

  bindReveals(main, signal);
  bindCopyButton(main.querySelector('[data-copy-text]'), liveRegion, signal);

  for (const codeInput of main.querySelectorAll('[data-code]')) {
    codeInput.addEventListener(
      'input',
      () => {
        const cleaned = codeInput.value.replace(/[\s-]/g, '').slice(0, 6);
        if (codeInput.value !== cleaned) codeInput.value = cleaned;
      },
      { signal },
    );
  }

  const primaryPassword = main.querySelector('#admin-password');
  const confirmPassword = main.querySelector('[data-confirm-for="admin-password"]');
  if (primaryPassword && confirmPassword) {
    primaryPassword.addEventListener(
      'input',
      () => {
        if (confirmPassword.hasAttribute('aria-invalid') || confirmPassword.value) {
          feedback(confirmPassword, errorFor(confirmPassword));
        }
      },
      { signal },
    );
  }

  const validators = forms.map((form, i) => {
    const validate = bindValidation(form, errorFor, signal, {
      selector: '[data-validate], [required], [data-error]',
    });
    form.addEventListener('input', saveDraft, { signal });
    bindSubmit(form, validate, liveRegion, signal, () => {
      if (i === forms.length - 1) {
        summaryStore.write(collectSummary(panels));
        draftStore.write({ step: 0, unlocked: 0, values: {} });
        const destination =
          main.dataset.completeRoute || form.getAttribute('action') || './administrator.html';
        win?.location.assign(destination);
        return;
      }
      unlockedIndex = Math.max(unlockedIndex, i + 1);
      show(i + 1);
    });
    form.querySelector('[data-back]')?.addEventListener(
      'click',
      () => {
        if (i === forms.length - 1) {
          const codeField = form.querySelector('[data-code]');
          if (codeField) {
            codeField.value = '';
            feedback(codeField, '');
          }
        }
        show(i - 1);
      },
      { signal },
    );
    return validate;
  });

  stepButtons.forEach((button, targetIndex) => {
    button.addEventListener(
      'click',
      () => {
        if (targetIndex === currentIndex || targetIndex > unlockedIndex) return;
        if (targetIndex > currentIndex && !validators[currentIndex]()) return;
        show(targetIndex);
      },
      { signal },
    );
  });

  const saved = draftStore.read();
  if (saved?.values) {
    for (const form of forms) {
      for (const input of form.querySelectorAll('input[name]')) {
        if (isSensitiveField(input)) continue;
        if (typeof saved.values[input.name] === 'string') {
          input.value = saved.values[input.name];
        }
      }
    }
    unlockedIndex = Math.max(0, Math.min(Number(saved.unlocked) || 0, panels.length - 1));
    const initialStep = Math.max(0, Math.min(Number(saved.step) || 0, unlockedIndex));
    show(initialStep, { focusHeading: false, announce: false });
  } else {
    syncStepper();
  }

  win?.addEventListener('pagehide', () => resetReveals(main), { signal });

  return () => {
    controller.abort();
    mountedWizards.delete(main);
  };
}

export function initInstallComplete(root = document) {
  const main = root.querySelector?.('[data-install-complete]');
  if (!main || mountedCompletes.has(main)) return;
  mountedCompletes.add(main);

  const controller = new AbortController();
  const { signal } = controller;
  const win = main.ownerDocument.defaultView;
  const liveRegion = main.querySelector('[data-complete-live]');

  const summary = summaryStore.read();
  if (summary) {
    const adminNode = main.querySelector('[data-summary-admin]');
    if (adminNode && summary.admin) adminNode.textContent = summary.admin;
    if (summary.services && typeof summary.services === 'object') {
      for (const [id, endpoint] of Object.entries(summary.services)) {
        const node = main.querySelector(`[data-summary-service="${id}"]`);
        if (node && typeof endpoint === 'string') node.textContent = endpoint;
      }
    }
  }

  bindCopyButton(main.querySelector('[data-copy-codes]'), liveRegion, signal, '✓ Kode tersalin');

  main
    .querySelector('[data-print-codes]')
    ?.addEventListener('click', () => win?.print(), { signal });

  main
    .querySelector('[data-restart-install]')
    ?.addEventListener('click', () => draftStore.write({ step: 0, unlocked: 0, values: {} }), {
      signal,
    });

  return () => {
    controller.abort();
    mountedCompletes.delete(main);
  };
}

const restorePosition = initPagePosition(document);
const stopLayer = mountLayer([initThemeSwitchers, initInstallWizard, initInstallComplete]);

export const cleanup = () => {
  stopLayer();
  restorePosition();
};
