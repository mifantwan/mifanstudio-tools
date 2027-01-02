import { renderQrSvg } from '../../install/qr.mjs';
import { escapeHtml } from '../../ssr/format.mjs';
import { notifyDashboard } from './dashboard-popup.js';
import {
  activateTwoStep,
  disableTwoStep,
  regenerateRecoveryCodes,
  twoStepInfo,
  verifySecondFactor,
} from './agent-settings.js';
import { assetIcon } from './asset-icon.js';
import { copyText } from './clipboard.js';
import { owner } from './role-applications.js';

function recoveryTextFile(email, codes) {
  return [
    'Toko Cece — Kode Pemulihan Darurat (2FA TOTP)',
    'Akun: ' + email,
    'Setiap kode hanya berlaku satu kali. Simpan di tempat aman.',
    '',
    ...codes.map((code, index) => `${index + 1}. ${code}`),
    '',
  ].join('\n');
}

export function mountTotpManager(host, { signal, onChange, required = false } = {}) {
  if (!host) return;
  const email = owner();
  let mode = 'idle';
  let freshCodes = null;
  let alertMsg = '';

  function notify() {
    onChange?.(twoStepInfo(email));
  }

  function render() {
    const info = twoStepInfo(email);
    const badgeClass = info.enabled ? 'tc-badge--success' : 'tc-badge--warning';
    const badgeLabel = info.enabled ? '2FA TOTP aktif' : 'Belum aktif';

    let panelHtml = '';
    if (!info.enabled && mode === 'idle') {
      panelHtml = `<p>Tambahkan langkah kedua menggunakan aplikasi autentikator (Google Authenticator, Authy, 1Password) dan 8 kode pemulihan darurat sekali pakai.</p>
      <div class="tc-account-actions">
        <button type="button" class="tc-button tc-button--primary" data-totp-start>${assetIcon('shield')}<span>Siapkan autentikator (2FA)</span></button>
      </div>`;
    } else if (!info.enabled && mode === 'setup') {
      const qrSvg = renderQrSvg(info.uri, {
        label: `Kode QR autentikator TOTP untuk Toko Cece (${email})`,
      });
      panelHtml = `<div class="tc-totp-wizard" data-totp-wizard>
        <div class="tc-totp-grid">
          <div class="tc-totp-qr">${qrSvg}</div>
          <div class="tc-totp-steps">
            <strong>1. Hubungkan aplikasi autentikator</strong>
            <p>Pindai kode QR di samping menggunakan aplikasi autentikator, atau masukkan kunci pengaturan manual berikut:</p>
            <div class="tc-totp-secret">
              <code id="totp-secret-code">${escapeHtml(info.formattedSecret)}</code>
              <button type="button" class="tc-button tc-button--outline" data-totp-copy-key>Salin kunci</button>
            </div>
            <small>Akun: ${escapeHtml(email)} · Penerbit: Toko Cece · Interval 30 detik</small>
          </div>
        </div>
        <form class="tc-account-form tc-totp-verify" data-totp-activate-form>
          <strong>2. Verifikasi kode 6 digit</strong>
          <div class="tc-totp-preview-note">
            <span class="tc-badge tc-badge--info">Simulasi privat</span>
            <span>Gunakan kode contoh <strong>246810</strong> atau <strong>123456</strong> untuk mengaktifkan 2FA.</span>
          </div>
          <div class="tc-antitheft-banner" role="note">
            <strong>Jangan bagikan kunci atau kode 6 digit ini</strong>
            <span>Staf maupun Admin Toko Cece tidak pernah meminta kode autentikator atau tangkapan layar QR melalui WhatsApp.</span>
          </div>
          <div class="tc-field-stack">
            <label for="totp-setup-code">Kode dari aplikasi autentikator</label>
            <div class="tc-account-input">
              <input id="totp-setup-code" autocomplete="one-time-code" inputmode="numeric" maxlength="8" placeholder="246810" aria-invalid="${Boolean(alertMsg)}"${alertMsg ? ' aria-describedby="totp-setup-error"' : ''} required>
            </div>
          </div>
          <p class="tc-field-error" id="totp-setup-error" role="alert" ${alertMsg ? '' : 'hidden'}>${escapeHtml(alertMsg)}</p>
          <div class="tc-account-actions">
            <button type="button" class="tc-button tc-button--outline" data-totp-cancel>Batal</button>
            <button type="submit" class="tc-button tc-button--primary">${assetIcon('shield')}<span>Verifikasi &amp; aktifkan 2FA</span></button>
          </div>
        </form>
      </div>`;
    } else if (info.enabled) {
      const codesToShow = freshCodes || (mode === 'codes' ? info.recoveryCodes : null);
      const downloadHref = codesToShow
        ? 'data:text/plain;charset=utf-8,' +
          encodeURIComponent(recoveryTextFile(email, codesToShow))
        : '';
      panelHtml = `<dl class="tc-account-summary tc-totp-meta">
        <dt>Metode</dt><dd>Aplikasi autentikator (TOTP 6 digit)</dd>
        <dt>Diaktifkan</dt><dd>${escapeHtml(info.activatedAt || 'Sesi ini')}</dd>
        <dt>Kode pemulihan</dt><dd data-recovery-remaining>${info.availableCodes.length} dari ${info.recoveryCodes.length || 8} kode darurat tersedia</dd>
      </dl>
      ${
        codesToShow
          ? `<section class="tc-totp-recovery" aria-label="Kode pemulihan darurat 2FA">
              <div class="tc-account-between">
                <strong>Kode pemulihan darurat sekali pakai</strong>
                <span class="tc-badge tc-badge--warning">Simpan aman</span>
              </div>
              <p>Gunakan salah satu kode ini saat masuk atau mengatur keamanan jika perangkat autentikator hilang.</p>
              <ul class="tc-totp-codes" data-recovery-list>
                ${codesToShow
                  .map(code => {
                    const used = info.usedCodes.includes(code);
                    return `<li${used ? ' data-code-used' : ''}><code>${escapeHtml(code)}</code>${used ? '<small>Terpakai</small>' : ''}</li>`;
                  })
                  .join('')}
              </ul>
              <div class="tc-account-actions">
                <button type="button" class="tc-button tc-button--outline" data-totp-copy-codes>Salin semua kode</button>
                <a class="tc-button tc-button--outline" download="tokocece-2fa-kode-pemulihan.txt" href="${downloadHref}">Unduh .txt</a>
                <button type="button" class="tc-button tc-button--ghost" data-totp-hide-codes>Selesai menyimpan</button>
              </div>
            </section>`
          : ''
      }
      ${
        mode === 'regenerate' || mode === 'disable'
          ? `<form class="tc-account-form tc-totp-verify" data-totp-stepup-form>
              <strong>${mode === 'disable' ? 'Nonaktifkan verifikasi dua langkah' : 'Buat ulang 8 kode pemulihan baru'}</strong>
              <p>${
                mode === 'disable'
                  ? 'Menonaktifkan 2FA mengurangi perlindungan saat masuk dan saat mengubah rekening pencairan penghasilan.'
                  : 'Kode pemulihan lama tidak akan berlaku lagi setelah 8 kode baru dibuat.'
              }</p>
              <div class="tc-field-stack">
                <label for="totp-stepup-code">Kode autentikator 6 digit atau kode pemulihan</label>
                <div class="tc-account-input">
                  <input id="totp-stepup-code" autocomplete="one-time-code" maxlength="12" placeholder="246810 atau XXXX-XXXX" aria-invalid="${Boolean(alertMsg)}" aria-describedby="totp-stepup-hint${alertMsg ? ' totp-stepup-error' : ''}" required>
                </div>
                <small id="totp-stepup-hint">Simulasi privat · Gunakan 246810, 123456, atau salah satu kode darurat aktif.</small>
              </div>
              <p class="tc-field-error" id="totp-stepup-error" role="alert" ${alertMsg ? '' : 'hidden'}>${escapeHtml(alertMsg)}</p>
              <div class="tc-account-actions">
                <button type="button" class="tc-button tc-button--outline" data-totp-cancel>Batal</button>
                <button type="submit" class="tc-button ${mode === 'disable' ? 'tc-account-danger' : 'tc-button--primary'}">${assetIcon('shield')}<span>${
                  mode === 'disable' ? 'Konfirmasi nonaktifkan 2FA' : 'Buat kode baru'
                }</span></button>
              </div>
            </form>`
          : `<div class="tc-account-actions">
              ${
                codesToShow
                  ? ''
                  : '<button type="button" class="tc-button tc-button--outline" data-totp-view-codes>Lihat kode pemulihan</button>'
              }
              <button type="button" class="tc-button tc-button--outline" data-totp-regen>Buat ulang kode</button>
              ${required ? '<small>2FA wajib untuk akun kerja.</small>' : '<button type="button" class="tc-button tc-button--outline" data-totp-disable>Nonaktifkan 2FA</button>'}
            </div>`
      }`;
    }

    host.innerHTML = `<div class="tc-totp-card">
      <div class="tc-account-between">
        <div>
          <h2>Verifikasi dua langkah (2FA)</h2>
          <small>${escapeHtml(email)} · Berlaku untuk semua peran</small>
        </div>
        <span class="tc-badge ${badgeClass}" data-two-step>${badgeLabel}</span>
      </div>
      <span class="tc-sr-only" data-totp-live role="status"></span>
      ${panelHtml}
    </div>`;

    const on = (sel, event, fn) =>
      host.querySelector(sel)?.addEventListener(event, fn, signal ? { signal } : undefined);

    on('[data-totp-start]', 'click', () => {
      mode = 'setup';
      alertMsg = '';
      render();
      host.querySelector('#totp-setup-code')?.focus();
    });

    on('[data-totp-cancel]', 'click', () => {
      mode = 'idle';
      alertMsg = '';
      render();
      host.querySelector('[data-totp-start], [data-totp-view-codes], [data-totp-regen]')?.focus();
    });

    on('[data-totp-copy-key]', 'click', async e => {
      const btn = e.currentTarget;
      const ok = await copyText(info.secret, host.querySelector('#totp-secret-code'));
      btn.textContent = ok ? '✓ Kunci disalin' : 'Pilih & salin';
      const msg = ok ? 'Kunci autentikator disalin.' : 'Salin kunci secara manual.';
      const live = host.querySelector('[data-totp-live]');
      if (live) live.textContent = msg;
      notifyDashboard(msg, signal);
    });

    on('[data-totp-copy-codes]', 'click', async e => {
      const btn = e.currentTarget;
      const list = freshCodes || info.recoveryCodes;
      const ok = await copyText(list.join('\n'));
      btn.textContent = ok ? '✓ 8 kode disalin' : 'Pilih & salin';
      const msg = ok ? '8 kode pemulihan disalin.' : 'Salin kode secara manual.';
      const live = host.querySelector('[data-totp-live]');
      if (live) live.textContent = msg;
      notifyDashboard(msg, signal);
    });

    on('[data-totp-hide-codes]', 'click', () => {
      freshCodes = null;
      mode = 'idle';
      render();
      host.querySelector('[data-totp-view-codes], [data-totp-regen]')?.focus();
    });

    on('[data-totp-view-codes]', 'click', () => {
      mode = 'codes';
      render();
      host.querySelector('[data-totp-copy-codes]')?.focus();
    });

    on('[data-totp-regen]', 'click', () => {
      mode = 'regenerate';
      alertMsg = '';
      render();
      host.querySelector('#totp-stepup-code')?.focus();
    });

    on('[data-totp-disable]', 'click', () => {
      mode = 'disable';
      alertMsg = '';
      render();
      host.querySelector('#totp-stepup-code')?.focus();
    });

    on('[data-totp-activate-form]', 'submit', event => {
      event.preventDefault();
      const raw = host.querySelector('#totp-setup-code')?.value || '';
      const check = verifySecondFactor(raw, email, { allowRecovery: false });
      if (!check.ok) {
        alertMsg = 'Kode tidak sesuai. Gunakan kode autentikator simulasi 246810 atau 123456.';
        render();
        host.querySelector('#totp-setup-code')?.focus();
        return;
      }
      const activated = activateTwoStep(email);
      if (!activated) {
        alertMsg = 'Pengaturan belum tersimpan. Periksa penyimpanan sesi.';
        render();
        return;
      }
      freshCodes = activated.recoveryCodes;
      mode = 'codes';
      alertMsg = '';
      render();
      host.querySelector('[data-totp-copy-codes]')?.focus();
      notifyDashboard(
        'Verifikasi dua langkah (2FA TOTP) aktif. Simpan 8 kode pemulihan darurat Anda.',
        signal,
      );
      notify();
    });

    on('[data-totp-stepup-form]', 'submit', event => {
      event.preventDefault();
      const raw = host.querySelector('#totp-stepup-code')?.value || '';
      const check = verifySecondFactor(raw, email, {
        allowRecovery: true,
        consumeRecovery: true,
      });
      if (!check.ok) {
        alertMsg =
          'Kode verifikasi tidak valid. Masukkan 246810, 123456, atau kode pemulihan yang belum terpakai.';
        render();
        host.querySelector('#totp-stepup-code')?.focus();
        return;
      }
      if (mode === 'disable') {
        if (!disableTwoStep(email)) {
          alertMsg = 'Gagal menonaktifkan 2FA. Coba lagi.';
          render();
          return;
        }
        freshCodes = null;
        mode = 'idle';
        alertMsg = '';
        render();
        host.querySelector('[data-totp-start]')?.focus();
        notifyDashboard('Verifikasi dua langkah dinonaktifkan untuk sesi ini.', signal);
        notify();
      } else {
        const codes = regenerateRecoveryCodes(email);
        if (!codes) {
          alertMsg = 'Gagal membuat kode baru. Coba lagi.';
          render();
          return;
        }
        freshCodes = codes;
        mode = 'codes';
        alertMsg = '';
        render();
        host.querySelector('[data-totp-copy-codes]')?.focus();
        notifyDashboard(
          '8 kode pemulihan baru telah dibuat. Kode lama tidak berlaku lagi.',
          signal,
        );
        notify();
      }
    });
  }

  render();
}
