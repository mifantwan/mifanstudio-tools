import { renderHeaderBrand } from '../ssr/brand.mjs';
import { escapeHtml } from '../ssr/format.mjs';
import { renderHeadMeta } from '../ssr/metadata.mjs';
import { themeSwitch } from '../ssr/theme.mjs';
import { renderQrSvg } from './qr.mjs';

const CSP_INSTALL =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'self'; base-uri 'none'";

function renderField({
  id,
  name,
  label,
  type = 'text',
  value = '',
  placeholder = '',
  hint = '',
  autocomplete = 'off',
  required = true,
  attrs = '',
}) {
  const secret = type === 'password';
  const hintId = hint ? `${id}-hint` : '';
  const errorId = `${id}-error`;
  const describedBy = hintId ? `${hintId} ${errorId}` : errorId;
  return `<div class="tc-field-stack">
    <label for="${id}">${escapeHtml(label)}${required ? '' : ' <small class="tc-install-optional">Opsional</small>'}</label>
    <div class="tc-account-input">
      <input id="${id}" name="${name}" type="${type}" autocomplete="${autocomplete}"${required ? ' required' : ''} data-validate data-error="${errorId}" aria-describedby="${describedBy}"${value !== '' ? ` value="${escapeHtml(value)}"` : ''}${placeholder ? ` placeholder="${escapeHtml(placeholder)}"` : ''}${attrs ? ' ' + attrs : ''}>
      ${secret ? `<button type="button" data-reveal aria-controls="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false" hidden>Lihat</button>` : ''}
    </div>
    ${hint ? `<small id="${hintId}">${escapeHtml(hint)}</small>` : ''}
    <span class="tc-field-error" id="${errorId}" aria-live="polite"></span>
  </div>`;
}

function renderDatabaseFields(step) {
  const prefix = step.id;
  const target = step.targetField;
  const isIndex = target.mode === 'index';
  return [
    renderField({
      id: `${prefix}-host`,
      name: `${prefix}_host`,
      label: 'Host',
      value: step.defaults.host,
      placeholder: 'localhost',
      attrs: 'pattern="[^\\s\\/]+" autocapitalize="none" spellcheck="false" data-field-kind="host"',
    }),
    renderField({
      id: `${prefix}-port`,
      name: `${prefix}_port`,
      label: 'Port',
      value: step.defaults.port,
      placeholder: step.defaults.port,
      attrs: 'inputmode="numeric" pattern="[0-9]+" maxlength="5" data-field-kind="port"',
    }),
    renderField({
      id: `${prefix}-${target.name.replaceAll('_', '-')}`,
      name: `${prefix}_${target.name}`,
      label: target.label,
      value: step.defaults.target,
      hint: target.hint || '',
      attrs: isIndex
        ? `inputmode="numeric" pattern="[0-9]+" maxlength="2" data-field-kind="db-index" data-min="${target.min}" data-max="${target.max}"`
        : 'pattern="[^\\s\\/]+" autocapitalize="none" spellcheck="false" data-field-kind="database"',
    }),
    renderField({
      id: `${prefix}-username`,
      name: `${prefix}_username`,
      label: 'Nama pengguna',
      value: step.defaults.username,
      required: step.usernameRequired,
      attrs: 'autocapitalize="none" spellcheck="false" data-field-kind="db-username"',
    }),
    renderField({
      id: `${prefix}-password`,
      name: `${prefix}_password`,
      label: 'Kata sandi',
      type: 'password',
      autocomplete: 'new-password',
      required: false,
      placeholder: 'Kosongkan bila tanpa autentikasi',
      hint: 'Kosongkan hanya untuk koneksi lokal atau jaringan internal terisolasi.',
      attrs: 'data-field-kind="db-password"',
    }),
  ].join('\n');
}

function renderAdminFields() {
  return [
    renderField({
      id: 'admin-name',
      name: 'admin_name',
      label: 'Nama lengkap',
      autocomplete: 'name',
      placeholder: 'Mis. Budi Santoso',
      attrs: 'data-field-kind="admin-name"',
    }),
    renderField({
      id: 'admin-email',
      name: 'admin_email',
      label: 'Email administrator',
      type: 'email',
      autocomplete: 'email',
      placeholder: 'admin@contoh.com',
      attrs: 'autocapitalize="none" spellcheck="false" data-field-kind="admin-email"',
    }),
    renderField({
      id: 'admin-password',
      name: 'admin_password',
      label: 'Kata sandi',
      type: 'password',
      autocomplete: 'new-password',
      placeholder: 'Minimal 12 karakter',
      hint: 'Gunakan minimal 12 karakter kombinasi huruf, angka, dan simbol.',
      attrs: 'minlength="12" data-field-kind="admin-password"',
    }),
    renderField({
      id: 'admin-password-confirm',
      name: 'admin_password_confirm',
      label: 'Ulangi kata sandi',
      type: 'password',
      autocomplete: 'new-password',
      placeholder: 'Ketik ulang kata sandi',
      attrs: 'data-field-kind="admin-password-confirm" data-confirm-for="admin-password"',
    }),
  ].join('\n');
}

function renderTotpFields(totpConfig) {
  const qrSvg = renderQrSvg(totpConfig.uri, {
    label: `Kode QR autentikator untuk ${totpConfig.issuer} (${totpConfig.account})`,
  });
  return `<div class="tc-install-note">
    <div class="tc-install-qr-frame">${qrSvg}</div>
    <div class="tc-install-totp-copy">
      <p>Pindai kode QR dengan Google Authenticator, Authy, atau 1Password, atau salin kunci manual berikut:</p>
      <div class="tc-install-secret-row">
        <code class="tc-install-secret" id="totp-manual-key">${escapeHtml(totpConfig.formattedSecret)}</code>
        <button type="button" class="tc-button tc-button--outline tc-install-copy" data-copy-text="${escapeHtml(totpConfig.secret)}" aria-controls="totp-manual-key">Salin kunci</button>
      </div>
      <p class="tc-install-recovery-note">8 kode pemulihan darurat akan dibuat otomatis setelah verifikasi berhasil.</p>
    </div>
  </div>
  <div class="tc-install-hint">
    <span class="tc-badge tc-badge--warning">Mode pratinjau</span>
    <span>Gunakan kode contoh <strong>${escapeHtml(totpConfig.sampleCode)}</strong> untuk menguji alur verifikasi.</span>
  </div>
  ${renderField({
    id: 'totp-code',
    name: 'totp_code',
    label: 'Kode verifikasi 6 digit',
    autocomplete: 'one-time-code',
    placeholder: '000000',
    attrs: `inputmode="numeric" pattern="[0-9]{6}" maxlength="8" data-code data-sample-code="${escapeHtml(totpConfig.sampleCode)}"`,
  })}`;
}

function renderStepPanel(step, index, total, totpConfig, iconAsset) {
  const singleColumn = step.kind === 'totp';
  const fields =
    step.kind === 'database'
      ? renderDatabaseFields(step)
      : step.kind === 'administrator'
        ? renderAdminFields()
        : renderTotpFields(totpConfig);
  const headingId = `install-title-${step.id}`;
  return `<section id="install-step-${step.id}" aria-labelledby="${headingId}" data-step="${step.id}" data-step-kind="${step.kind}" data-step-title="${escapeHtml(step.stepLabel)}" data-scene="${step.scene}"${index ? ' hidden' : ''}>
    <div class="tc-install-heading">
      <img class="tc-icon" data-install-icon="${step.id}" width="32" height="32" alt="" src="${iconAsset(step.icon)}">
      <h2 id="${headingId}" tabindex="-1">${escapeHtml(step.title)}</h2>
    </div>
    <p>${escapeHtml(step.description)}</p>
    <form class="tc-account-form tc-install-form" method="post" action="./administrator.html" autocomplete="off">
      <div class="tc-install-fields${singleColumn ? ' tc-install-fields--single' : ''}">
        ${fields}
      </div>
      <div class="tc-install-actions">
        ${index ? '<button type="button" class="tc-button tc-button--outline" data-back>← Kembali</button>' : ''}
        <button type="submit" class="tc-button tc-button--primary tc-install-submit" disabled>${escapeHtml(step.actionLabel)}</button>
      </div>
    </form>
  </section>`;
}

function renderDocument({
  title,
  description,
  css,
  script,
  logoSrc,
  faviconHref = '',
  faviconDarkHref = '',
  brandHref = '',
  badgeLabel,
  badgeModifier,
  main,
  footerLinks = '',
}) {
  const brand = renderHeaderBrand({ logoSrc, href: brandHref });
  const headMeta = renderHeadMeta({
    title,
    description,
    faviconHref,
    faviconDarkHref,
    csp: CSP_INSTALL,
    privatePage: true,
  });
  return `<!doctype html>
<html lang="id">
<head>
  ${headMeta}
  <style>${css}</style>
</head>
<body class="tc-page-system">
  <a class="tc-skip-link" href="#main-content">Lewati ke konten utama</a>
  ${themeSwitch}
  <header class="tc-system-bar">
    ${brand}
    <span class="tc-badge ${badgeModifier}">${escapeHtml(badgeLabel)}</span>
  </header>
  ${main}
  <footer class="tc-system-bar">
    <span>© 2026 Toko Cece</span>
    ${footerLinks}
  </footer>
  <script>${script}</script>
</body>
</html>`;
}

export function renderInstallPage({
  steps,
  totpConfig,
  css,
  script,
  logoSrc,
  faviconHref,
  faviconDarkHref,
  iconAsset,
}) {
  const firstStep = steps[0];
  const stepperItems = steps
    .map(
      (step, index) => `<li>
        <button type="button" class="tc-install-step" data-step-target="${index}" aria-controls="install-step-${step.id}"${index === 0 ? ' aria-current="step"' : ' disabled'}>
          <span class="tc-install-step-num" aria-hidden="true">${index + 1}</span>
          <span class="tc-install-step-label">${escapeHtml(step.stepLabel)}</span>
        </button>
      </li>`,
    )
    .join('\n');
  const panels = steps
    .map((step, index) => renderStepPanel(step, index, steps.length, totpConfig, iconAsset))
    .join('\n');

  const main = `<main id="main-content" class="tc-install" data-install-wizard data-complete-route="./administrator.html">
    <div class="tc-install-intro">
      <div class="tc-system-art" aria-hidden="true"></div>
      <h1>Instalasi awal platform</h1>
      <p>Siapkan empat koneksi layanan data, lalu amankan akun administrator utama dengan verifikasi dua langkah.</p>
    </div>
    <div class="tc-install-panel">
      <noscript><p class="tc-install-noscript">Aktifkan JavaScript untuk memeriksa koneksi layanan dan menyelesaikan instalasi awal.</p></noscript>
      <div class="tc-install-status">
        <span data-count>Langkah 1 dari ${steps.length} · ${escapeHtml(firstStep.stepLabel)}</span>
        <span class="tc-badge tc-badge--info">6 tahapan</span>
      </div>
      <ol class="tc-install-steps" aria-label="Tahapan instalasi">
        ${stepperItems}
      </ol>
      <p class="tc-sr-only" data-wizard-live role="status" aria-live="polite"></p>
      ${panels}
      <details class="tc-install-help">
        <summary>Bantuan koneksi &amp; uji simulasi galat</summary>
        <div class="tc-install-help-body">
          <p>Nilai awal telah disesuaikan untuk layanan lokal standar. Pada mode pratinjau, gunakan nilai berikut untuk menguji validasi galat:</p>
          <ul>
            <li>Host <code>invalid.host</code> atau <code>timeout.test</code>, serta port <code>9999</code> untuk menguji kegagalan jaringan.</li>
            <li>Basis data <code>unknown_db</code>, nama pengguna <code>wrong_user</code>, atau kata sandi <code>wrong_password</code> untuk galat autentikasi.</li>
          </ul>
        </div>
      </details>
    </div>
  </main>`;

  return renderDocument({
    title: 'Instalasi awal · Toko Cece',
    description: 'Siapkan koneksi basis data dan amankan akun administrator pertama Toko Cece.',
    css,
    script,
    logoSrc,
    faviconHref,
    faviconDarkHref,
    badgeLabel: 'Instalasi awal',
    badgeModifier: 'tc-badge--info',
    main,
  });
}

export function renderCompletePage({
  steps,
  totpConfig,
  css,
  script,
  logoSrc,
  faviconHref,
  faviconDarkHref,
  iconAsset,
}) {
  const dbSteps = steps.filter(step => step.kind === 'database');
  const recoveryText = [
    'Toko Cece — Kode Pemulihan Darurat Administrator (2FA)',
    'Setiap kode hanya dapat digunakan satu kali.',
    '',
    ...totpConfig.recoveryCodes.map((code, i) => `${i + 1}. ${code}`),
    '',
  ].join('\n');
  const downloadHref = 'data:text/plain;charset=utf-8,' + encodeURIComponent(recoveryText);

  const serviceRows = dbSteps
    .map(step => {
      const targetLabel =
        step.targetField.mode === 'index' ? `db ${step.defaults.target}` : step.defaults.target;
      const endpoint = `${step.defaults.host}:${step.defaults.port} · ${targetLabel}`;
      return `<div class="tc-install-service">
        <dt><img class="tc-icon" data-install-icon="${step.id}" width="20" height="20" alt="" src="${iconAsset(step.icon)}"><span>${escapeHtml(step.title)}</span></dt>
        <dd><code data-summary-service="${step.id}">${escapeHtml(endpoint)}</code><span class="tc-badge tc-badge--success">Terhubung</span></dd>
      </div>`;
    })
    .join('\n');

  const codeItems = totpConfig.recoveryCodes
    .map(code => `<li><code>${escapeHtml(code)}</code></li>`)
    .join('');

  const main = `<main id="main-content" class="tc-install tc-install--complete" data-install-complete>
    <div class="tc-install-intro">
      <div class="tc-system-art" aria-hidden="true"></div>
      <h1>Platform siap dikelola</h1>
      <p>Empat layanan data telah terhubung dan akun administrator utama dilindungi verifikasi dua langkah.</p>
    </div>
    <div class="tc-install-panel">
      <div class="tc-install-status">
        <span>Ringkasan konfigurasi</span>
        <span class="tc-badge tc-badge--success">Aktif &amp; terlindungi</span>
      </div>
      <div class="tc-install-heading tc-install-complete-head">
        <img class="tc-icon" width="32" height="32" alt="" src="${iconAsset('icons/shield')}">
        <h2>Instalasi awal selesai</h2>
      </div>
      <p>Simpan kode pemulihan darurat di tempat aman sebelum masuk ke dasbor administrator.</p>

      <dl class="tc-install-summary">
        <div class="tc-install-service">
          <dt><img class="tc-icon" width="20" height="20" alt="" src="${iconAsset('icons/user')}"><span>Administrator</span></dt>
          <dd><code data-summary-admin>${escapeHtml(totpConfig.account)}</code><span class="tc-badge tc-badge--info">2FA aktif</span></dd>
        </div>
        ${serviceRows}
      </dl>

      <section class="tc-install-recovery" aria-labelledby="recovery-heading">
        <div class="tc-install-recovery-head">
          <h3 id="recovery-heading">Kode pemulihan darurat (2FA)</h3>
          <span class="tc-badge tc-badge--warning">Sekali pakai</span>
        </div>
        <p>Gunakan salah satu kode berikut jika perangkat autentikator hilang atau diganti.</p>
        <ul class="tc-install-codes" id="recovery-codes-list" aria-label="Daftar 8 kode pemulihan">
          ${codeItems}
        </ul>
        <div class="tc-install-recovery-actions">
          <button type="button" class="tc-button tc-button--outline" data-copy-codes="${escapeHtml(totpConfig.recoveryCodes.join('\n'))}" aria-controls="recovery-codes-list">Salin semua kode</button>
          <a class="tc-button tc-button--outline" download="tokocece-kode-pemulihan.txt" href="${downloadHref}">Unduh .txt</a>
          <button type="button" class="tc-button tc-button--ghost" data-print-codes>Cetak</button>
        </div>
      </section>

      <details class="tc-install-help">
        <summary>Daftar periksa keamanan pasca-instalasi</summary>
        <div class="tc-install-help-body">
          <ul>
            <li>Simpan salinan kode pemulihan 2FA secara luring di pengelola kata sandi tim inti.</li>
            <li>Batasi port PostgreSQL, MongoDB, KeyDB, dan CouchDB hanya untuk jaringan privat server aplikasi.</li>
            <li>Pastikan sertifikat HTTPS aktif sebelum membuka lalu lintas toko dan dasbor administrator.</li>
          </ul>
        </div>
      </details>

      <p class="tc-sr-only" data-complete-live role="status" aria-live="polite"></p>

      <div class="tc-install-actions tc-install-complete-actions">
        <a class="tc-button tc-button--outline" href="./index.html" data-restart-install>← Ulangi pratinjau</a>
        <a class="tc-button tc-button--primary" href="../docs/pages/administrator/index.html" data-open-admin>Buka dasbor administrator →</a>
      </div>
    </div>
  </main>`;

  const footerLinks = `<nav aria-label="Tautan cepat">
    <a href="../docs/pages/administrator/index.html" data-open-admin>Dasbor administrator</a>
    <a href="../index.html">Beranda toko</a>
    <a href="../docs/index.html">Pustaka desain</a>
  </nav>`;

  return renderDocument({
    title: 'Dasbor administrator siap · Instalasi · Toko Cece',
    description:
      'Ringkasan instalasi awal, kode pemulihan 2FA, dan akses dasbor administrator Toko Cece.',
    css,
    script,
    logoSrc,
    faviconHref,
    faviconDarkHref,
    brandHref: '../index.html',
    badgeLabel: 'Instalasi selesai',
    badgeModifier: 'tc-badge--success',
    main,
    footerLinks,
  });
}
