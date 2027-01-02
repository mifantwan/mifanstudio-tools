import { showPopup } from './dashboard-popup.js';
import {
  recordPasswordChange,
  securityMeta,
  twoStep,
  verifySecondFactor,
} from './agent-settings.js';
import { addressFieldError } from './destination.js';
import { destination, prepareAccess } from './enrollment.js';
import { bindValidation, feedback } from './feedback.js';
import { guestContact } from './guest.js';
import { bindPasswordReveals } from './password-reveal.js';
import { owner } from './role-applications.js';
import { profilePage, saveProfile } from './shared-profile.js';

function check(field) {
  const value = field.value.trim();
  if (field.type === 'checkbox')
    return field.checked ? '' : 'Centang persetujuan untuk melanjutkan.';
  if (field.hasAttribute('data-code'))
    return /^[0-9]{6}$/.test(value) ? '' : 'Masukkan 6 digit kode dari email.';
  if (field.type === 'email')
    return !field.validity.typeMismatch && guestContact(value)?.channel === 'Email'
      ? ''
      : 'Masukkan alamat email yang valid.';
  if (field.type === 'tel')
    return guestContact(value)?.channel === 'SMS'
      ? ''
      : 'Masukkan nomor ponsel Indonesia yang valid.';
  if (field.form.dataset.profileForm && ['district', 'street', 'postal'].includes(field.id))
    return addressFieldError(field.id, value);
  if (field.id === 'postal') return /^[0-9]{5}$/.test(value) ? '' : 'Masukkan 5 digit kode pos.';
  if (!value) return 'Isi ' + field.labels[0].textContent.toLowerCase() + '.';
  if (field.minLength > 0 && field.value.length < field.minLength)
    return 'Gunakan minimal ' + field.minLength + ' karakter.';
  if (
    field.id === 'new-password' &&
    field.form.querySelector('#current-password')?.value === field.value
  )
    return 'Gunakan kata sandi yang berbeda.';
  if (
    field.id === 'confirm-password' &&
    field.form.querySelector('#new-password')?.value !== field.value
  )
    return 'Konfirmasi kata sandi belum sama.';
  return '';
}

function bindPasswordMeter(form, newPwd, confirmPwd, signal) {
  const meter = form.querySelector('[data-password-meter]');
  if (!meter || !newPwd || !confirmPwd) return;
  if (meter.id) {
    const prev = newPwd.getAttribute('aria-describedby') || '';
    if (!prev.split(/\s+/).includes(meter.id)) {
      newPwd.setAttribute('aria-describedby', (prev + ' ' + meter.id).trim());
    }
  }
  const statusEl = meter.querySelector('[data-password-status]');
  function sync() {
    const val = newPwd.value;
    const rules = {
      len: val.length >= 8,
      mix: /[A-Za-z]/.test(val) && /[0-9\W_]/.test(val),
      match: Boolean(val) && val === confirmPwd.value,
    };
    let met = 0;
    for (const [key, ok] of Object.entries(rules)) {
      meter.querySelector(`[data-rule="${key}"]`)?.toggleAttribute('data-ok', ok);
      if (ok) met++;
    }
    if (statusEl) {
      statusEl.textContent = val ? `${met} dari 3 syarat kata sandi terpenuhi.` : '';
    }
  }
  newPwd.addEventListener('input', sync, { signal });
  confirmPwd.addEventListener('input', sync, { signal });
  sync();
}

function initBuyerSecurityHub(root, signal) {
  if (root.querySelector('.tc-admin')) return;
  const hub = root.querySelector('[data-security-hub]');
  if (!hub) return;
  const email = owner();
  if (
    new URLSearchParams(location.search).get('password') === '1' &&
    !root.querySelector('[data-pwd-saved]')
  ) {
    const saved = document.createElement('p');
    saved.className = 'tc-saved-banner';
    saved.dataset.pwdSaved = '';
    saved.setAttribute('role', 'status');
    saved.textContent = 'Kata sandi berhasil diperbarui.';
    hub.before(saved);
    showPopup(saved, { signal });
  }
  const meta = securityMeta(email);
  if (meta.passwordChangedAt) {
    const pwdRow = root.querySelector('a[href$="change-password.html"] small');
    if (pwdRow) pwdRow.textContent = `Diperbarui ${meta.passwordChangedAt}`;
  }
  // Interface Segregation: only load TOTP QR encoder on pages with [data-security-hub].
  import('./totp-widget.js').then(({ mountTotpManager }) => {
    if (!signal.aborted) mountTotpManager(hub, { signal });
  });
}

function initLazyBuyerDeletion(root, signal) {
  if (root.querySelector('.tc-admin')) return;
  const needsDeletion =
    root.querySelector('[data-delete-guard], [data-request-review]') ||
    location.pathname.endsWith('/user/confirm-delete.html');
  if (!needsDeletion) return;
  import('./deletion-widget.js').then(({ mountBuyerDeletionGuard }) => {
    if (!signal.aborted) mountBuyerDeletionGuard(root, { signal });
  });
}

const mounted = new WeakSet();

export default function initAccountFields(root = document) {
  if (mounted.has(root)) return () => {};
  mounted.add(root);
  const controller = new AbortController();
  const { signal } = controller;
  if (
    root.querySelector(
      '[data-buyer-view], [data-member], [data-agent-profile], [data-work-settings]',
    )
  )
    profilePage(root, signal);
  if (root.querySelector('.tc-page-account')) prepareAccess(root, signal);
  if (!root.querySelector('.tc-admin')) {
    initLazyBuyerDeletion(root, signal);
    initBuyerSecurityHub(root, signal);
  }
  for (const form of root.querySelectorAll('[data-account-form]')) {
    const newPwd = form.querySelector('#new-password');
    const confirmPwd = form.querySelector('#confirm-password');
    const revokeCheck = form.querySelector('#revoke-on-password');
    if (revokeCheck) revokeCheck.removeAttribute('required');
    const validate = bindValidation(form, check, signal);
    if (newPwd && confirmPwd) {
      bindPasswordMeter(form, newPwd, confirmPwd, signal);
      newPwd.addEventListener(
        'input',
        () => {
          if (confirmPwd.value || confirmPwd.hasAttribute('aria-invalid')) {
            feedback(confirmPwd, check(confirmPwd));
          }
        },
        { signal },
      );
    }
    form.addEventListener(
      'submit',
      event => {
        if (form.dataset.buyerDeleteConfirm === '1') return;
        event.preventDefault();
        if (!validate()) return;
        if (newPwd && form.querySelector('#current-password')) {
          const email = owner();
          if (twoStep(email)) {
            let stepUp = form.querySelector('[data-password-2fa]');
            if (!stepUp) {
              stepUp = document.createElement('div');
              stepUp.className = 'tc-field-stack';
              stepUp.dataset.password2fa = '';
              stepUp.innerHTML =
                '<label for="pwd-totp-code">Verifikasi 2FA sebelum ganti kata sandi</label><div class="tc-account-input"><input id="pwd-totp-code" autocomplete="one-time-code" maxlength="12" placeholder="246810 atau XXXX-XXXX" aria-describedby="pwd-totp-hint pwd-totp-error"></div><small id="pwd-totp-hint">Mencegah pengambilalihan akun pada perangkat yang ditinggal terbuka. Gunakan 246810 / 123456.</small><span class="tc-field-error" id="pwd-totp-error" role="alert"></span>';
              form.querySelector('.tc-account-actions')?.before(stepUp);
              stepUp.querySelector('input')?.focus();
              return;
            }
            const stepInput = stepUp.querySelector('input');
            const raw = stepInput?.value || '';
            const ok = verifySecondFactor(raw, email, {
              allowRecovery: true,
              consumeRecovery: true,
            }).ok;
            if (!ok) {
              stepUp.querySelector('[role="alert"]').textContent =
                'Kode 2FA tidak sesuai. Gunakan 246810, 123456, atau kode pemulihan darurat.';
              stepInput?.setAttribute('aria-invalid', 'true');
              stepInput?.focus();
              return;
            }
            stepInput?.removeAttribute('aria-invalid');
          }
          recordPasswordChange(email, {
            revokeSessions: revokeCheck ? revokeCheck.checked : true,
          });
          const url = new URL(form.action);
          url.searchParams.set('password', '1');
          location.assign(url.href);
          return;
        }
        const next = form.dataset.profileForm ? saveProfile(form) : destination(form);
        if (next) location.assign(next);
      },
      { signal },
    );
  }
  bindPasswordReveals(root, signal);
  for (const input of root.querySelectorAll('.tc-account-input [data-code]')) {
    input.addEventListener(
      'input',
      () => {
        input.value = input.value.replace(/[\s-]/g, '');
      },
      { signal },
    );
  }
  for (const button of root.querySelectorAll('[data-resend]')) {
    button.hidden = false;
    const label = button.textContent;
    let timer;
    button.addEventListener(
      'click',
      () => {
        let seconds = 30;
        button.disabled = true;
        button.textContent = label + ' (' + seconds + ' dtk)';
        timer = setInterval(() => {
          seconds--;
          button.textContent = seconds ? label + ' (' + seconds + ' dtk)' : label;
          if (!seconds) {
            clearInterval(timer);
            button.disabled = false;
          }
        }, 1000);
      },
      { signal },
    );
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  }
  return () => {
    controller.abort();
    mounted.delete(root);
  };
}
