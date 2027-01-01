import { workProfileFile, workSections } from '../../accounts/agent-sections.mjs';
import { escapeHtml } from '../../ssr/format.mjs';
import { latestDeletionRequest } from '../components/account-deletion.js';
import { activeRole, pendingRole, workRoles } from '../components/account-view.js';
import { latestRegion } from '../components/agent-regions.js';
import {
  addDestination,
  agenAvailability,
  allDestinations,
  emergencyLockdown,
  formatDemoAccountNumber,
  payoutIndex,
  payoutName,
  removeDestination,
  revokeOtherSessions,
  securityLogs,
  securityMeta,
  securityPosture,
  setPrimaryDestination,
  twoStep,
  twoStepInfo,
  updateSecurityAlerts,
  verifySecondFactor,
} from '../components/agent-settings.js';
import { assetIcon, resolveAssetsPrefix } from '../components/asset-icon.js';
import openDialog from '../components/open-dialog.js';
import { clearClientSession } from '../components/client-session.js';
import { storeBrand } from '../components/store-brand.js';
import { directPartner } from '../components/regional-directory.js';
import { storeCode, availabilityOwner } from '../components/preview-staff.js';
import { operatorCode, findOperator } from '../../services/dispatch.mjs';
import { refreshAvatars, showAvatar } from '../components/avatar.js';
import { copyText } from '../components/clipboard.js';
import { mountWorkDeletionPanel } from '../components/deletion-widget.js';
import { application, demoLogin, identity, owner } from '../components/role-applications.js';
import { mountRoleUpgradeOffer } from '../components/role-offer.js';
import {
  addresses,
  cancelProfileUpdate,
  confirmProfileUpdateToken,
  contact,
  pendingProfileUpdate,
  profilePage,
  region,
  resendProfileVerification,
} from '../components/shared-profile.js';
import { mountTotpManager } from '../components/totp-widget.js';

export function agentRoute(index, role) {
  const links = workSections(role);
  return './' + workProfileFile(role, (links[index] || links[0])[0]);
}

function waDraftUrl(phoneRaw, message) {
  const digits = String(phoneRaw || '').replace(/[^0-9]/g, '');
  const normalized = digits.startsWith('0') ? '62' + digits.slice(1) : digits || '6281200000013';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function bindProfileVerification(page, signal) {
  const host = page.querySelector('[data-profile-verification]');
  if (!host) return;
  const email = owner();
  const params = new URLSearchParams(location.search);
  const verifyToken = params.get('verify-profile');
  const viaChannel = params.get('via') || 'email';

  if (verifyToken) {
    const result = confirmProfileUpdateToken(verifyToken, viaChannel, email);
    history.replaceState(history.state, '', location.pathname);
    const banner = document.createElement('p');
    banner.className = result.ok ? 'tc-saved-banner' : 'tc-delete-rejected';
    banner.setAttribute('role', 'status');
    banner.dataset.profileVerifiedBanner = '';
    banner.textContent = result.ok
      ? `Perubahan profil berhasil diverifikasi melalui tautan ${result.channelLabel} dan telah disimpan.`
      : result.error;
    page.querySelector('.tc-profile-card')?.prepend(banner);
  }

  function render() {
    const pending = pendingProfileUpdate(email);
    if (!pending) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    const channel = pending.channel === 'whatsapp' ? 'whatsapp' : 'email';
    const baseUrl = new URL(location.pathname, location.href);
    const emailLink = `${baseUrl.href}?verify-profile=${encodeURIComponent(pending.token)}&via=email`;
    const waLink = `${baseUrl.href}?verify-profile=${encodeURIComponent(pending.token)}&via=whatsapp`;
    const activeLink = channel === 'whatsapp' ? waLink : emailLink;
    const channelLabel = channel === 'whatsapp' ? 'WhatsApp' : 'Email';
    const targetText = channel === 'whatsapp' ? pending.waTarget : pending.emailTarget;
    const waPreview = waDraftUrl(
      pending.waTarget,
      `Toko Cece (Simulasi): Konfirmasi perubahan profil kerja melalui tautan berikut: ${waLink}`,
    );

    host.hidden = false;
    host.innerHTML = `<div class="tc-totp-card">
      <div class="tc-account-between">
        <div>
          <h2>Verifikasi perubahan profil</h2>
          <small>Profil aktif belum berubah sampai tautan verifikasi dibuka</small>
        </div>
        <span class="tc-badge tc-badge--warning" data-profile-verify-badge>Menunggu tautan ${channelLabel}</span>
      </div>
      <div class="tc-antitheft-banner" role="note">
        <strong>Perlindungan anti-pembajakan kontak</strong>
        <span>Tautan persetujuan hanya dikirim ke kontak pemilik terdaftar saat ini (${escapeHtml(targetText)}), bukan ke alamat baru. Jangan klik jika Anda tidak meminta perubahan ini.</span>
      </div>
      <dl class="tc-account-summary">
        ${pending.changes
          .map(
            ([label, before, after]) =>
              `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(before)} → <strong>${escapeHtml(after)}</strong></dd>`,
          )
          .join('')}
        <dt>Dikirim ke</dt><dd data-verify-destination>${escapeHtml(channelLabel)} · ${escapeHtml(targetText)}</dd>
      </dl>
      <div class="tc-verify-preview" data-verify-preview>
        <strong>Simulasi pesan ${escapeHtml(channelLabel)} terkirim</strong>
        <p>Buka tautan verifikasi sekali pakai di bawah untuk menerapkan pembaruan ke profil kerja dan akun pembeli:</p>
        <div class="tc-totp-secret">
          <code id="profile-verify-url">${escapeHtml(activeLink)}</code>
          <button type="button" class="tc-button tc-button--outline" data-copy-verify-link>Salin tautan</button>
        </div>
        <div class="tc-account-actions">
          <a class="tc-button tc-button--primary" data-open-verify-link href="${escapeHtml(activeLink)}">${assetIcon('shield', host)}<span>Buka tautan verifikasi ${escapeHtml(channelLabel)}</span></a>
          ${
            channel === 'whatsapp'
              ? `<a class="tc-button tc-button--outline" href="${escapeHtml(waPreview)}" target="_blank" rel="noopener" data-wa-verify-draft>Pratinjau pesan WhatsApp ↗</a>`
              : ''
          }
        </div>
      </div>
      <div class="tc-account-actions">
        <button type="button" class="tc-button tc-button--outline" data-resend-channel="email">Kirim tautan ke Email</button>
        <button type="button" class="tc-button tc-button--outline" data-resend-channel="whatsapp">Kirim tautan ke WhatsApp</button>
        <button type="button" class="tc-button tc-button--ghost" data-cancel-profile-verify>Batalkan perubahan</button>
      </div>
      <p class="tc-saved-banner" data-verify-feedback role="status" hidden></p>
    </div>`;

    const feedback = host.querySelector('[data-verify-feedback]');
    host.querySelector('[data-copy-verify-link]')?.addEventListener(
      'click',
      async e => {
        const btn = e.currentTarget;
        const ok = await copyText(activeLink, host.querySelector('#profile-verify-url'));
        btn.textContent = ok ? '✓ Tautan disalin' : 'Pilih & salin';
        if (feedback) {
          feedback.hidden = false;
          feedback.textContent = ok
            ? 'Tautan verifikasi disalin ke papan klip.'
            : 'Salin tautan yang dipilih secara manual.';
        }
      },
      { signal },
    );

    for (const btn of host.querySelectorAll('[data-resend-channel]')) {
      btn.addEventListener(
        'click',
        () => {
          const nextChan = btn.dataset.resendChannel;
          if (resendProfileVerification(nextChan, email)) {
            render();
            const msg = host.querySelector('[data-verify-feedback]');
            if (msg) {
              msg.hidden = false;
              msg.textContent =
                'Tautan verifikasi dikirim melalui ' +
                (nextChan === 'whatsapp' ? 'WhatsApp.' : 'Email.');
            }
          }
        },
        { signal },
      );
    }

    host.querySelector('[data-cancel-profile-verify]')?.addEventListener(
      'click',
      () => {
        cancelProfileUpdate(email);
        location.replace(location.pathname);
      },
      { signal },
    );

    if (params.get('verify-sent') && feedback) {
      history.replaceState(history.state, '', location.pathname);
      feedback.hidden = false;
      feedback.textContent = `Tautan verifikasi perubahan profil telah dikirim ke ${channelLabel} terdaftar (${targetText}).`;
    }
  }

  render();
}

function summary(page, role) {
  const email = owner();
  const name = contact()['full-name'] || email.split('@')[0];
  const find = selector => page.querySelector(selector);
  find('[data-profile-name]').textContent = name;
  find('[data-profile-email]').textContent = contact()['account-email'];
  const change = latestRegion(email, false, role);
  const rows = addresses();
  const totp = twoStepInfo(email);
  const deletion = latestDeletionRequest(email, role);
  const mitraApp = application('mitra');
  const partnerApp = application('partner');
  const upgradeSummary =
    mitraApp?.status === 'approved' && partnerApp?.status === 'approved'
      ? 'Mitra & Partner aktif'
      : mitraApp || partnerApp
        ? 'Pengajuan peran sedang berjalan'
        : 'Penawaran Mitra Toko & Partner';
  const securitySummary =
    deletion?.status === 'pending'
      ? 'Penutupan menunggu persetujuan admin'
      : totp.enabled
        ? `2FA TOTP aktif · ${totp.availableCodes.length} kode darurat`
        : '2FA belum aktif · Aktifkan autentikator';
  const status = {
    region:
      region().city +
      (change?.status === 'pending'
        ? ' · Menunggu persetujuan'
        : change?.status === 'rejected'
          ? ' · Ditolak'
          : ' · Aktif'),
    payout: payoutName(undefined, email),
    addresses: rows.length ? rows.length + ' alamat · ' + rows[0].city : 'Tambah alamat pertama',
    security: securitySummary,
    upgrade: role === 'mitra' ? 'Lihat peluang Partner Wilayah' : upgradeSummary,
    store: 'Nama dan gambar merek toko',
  };
  for (const el of page.querySelectorAll('[data-summary]'))
    el.textContent = status[el.dataset.summary] || '';
  if (!directPartner())
    mountRoleUpgradeOffer(page.querySelector('[data-role-offer]'), { compact: true, role });
}

function bindPayoutPage(page, role, signal) {
  const root = page.querySelector('[data-payout]');
  if (!root) return;
  const email = owner();
  const roleLabel = workRoles[role] || 'Agen';
  const find = selector => root.querySelector(selector);
  const addOpenBtn = find('[data-open-add-payout]');
  const listHost = find('[data-payout-list]');
  const statusNode = find('[data-payout-status]');
  const addForm = find('[data-add-payout-form]');
  const addError = find('[data-add-payout-error]');
  const holderWarn = find('[data-holder-warning]');
  const confirmForm = find('[data-confirm-settings]');
  const codeInput = find('#verification-code');
  const alertNode = confirmForm.querySelector('[role=alert]');
  const reviewNode = find('[data-review-setting]');
  const on = (el, event, fn) => el?.addEventListener(event, fn, { signal });

  let pendingAction = null;
  let pendingMessage = '';
  let returnMode = 'idle';

  function checkHolderMatch() {
    if (!holderWarn) return;
    const holderVal = addForm.querySelector('#payout-holder')?.value.trim().toLowerCase() || '';
    const profileName = (contact()['full-name'] || '').trim().toLowerCase();
    holderWarn.hidden = !holderVal || !profileName || holderVal === profileName;
  }

  function syncHeader() {
    const items = allDestinations(email);
    const activeIdx = payoutIndex(email);
    const current = activeIdx >= 0 ? items[activeIdx] : null;
    find('[data-active-payout]').textContent = payoutName(undefined, email);
    find('[data-payee]').textContent = current
      ? (current.holder || contact()['full-name'] || email) + ' · ' + current.number
      : 'Tambahkan tujuan pembayaran untuk menerima pencairan penghasilan.';
    const prot = find('[data-payout-protection]');
    if (prot) {
      prot.textContent = twoStep(email)
        ? 'Tujuan aktif · Dilindungi 2FA TOTP'
        : 'Tujuan aktif · DOKU simulasi (aktifkan 2FA untuk perlindungan ekstra)';
    }
  }

  function renderList() {
    const items = allDestinations(email);
    const activeIdx = payoutIndex(email);
    listHost.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.textContent =
        'Belum ada tujuan pembayaran tersimpan. Tambahkan rekening atau dompet simulasi di atas.';
      listHost.append(empty);
      return;
    }
    items.forEach((item, index) => {
      const isPrimary = index === activeIdx;
      const holderName = item.holder || contact()['full-name'] || email;
      const card = document.createElement('article');
      card.className = 'tc-payout-item' + (isPrimary ? ' is-primary' : '');
      card.dataset.payoutRow = String(index);
      card.innerHTML = `<div class="tc-account-between">
          <strong>${escapeHtml(item.bank)}</strong>
          ${isPrimary ? '<small class="tc-badge tc-badge--info">Utama</small>' : ''}
        </div>
        <span>${escapeHtml(item.number)}</span>
        <small>${escapeHtml(holderName)}</small>
        <div class="tc-address-actions">
          ${!isPrimary ? `<button type="button" data-primary-payout="${index}">Jadikan utama</button>` : ''}
          <button type="button" data-remove-payout="${index}" aria-label="Hapus ${escapeHtml(item.bank)} ${escapeHtml(item.number)}">Hapus</button>
        </div>`;

      card.querySelector('[data-primary-payout]')?.addEventListener(
        'click',
        () => {
          openVerification(
            () =>
              setPrimaryDestination(index, email, requestPayout)
                ? {}
                : { error: 'Gagal memperbarui tujuan.' },
            `Jadikan ${item.bank} · ${item.number} (${holderName}) sebagai tujuan pencairan utama.`,
            'Tujuan pencairan utama diperbarui.',
            'idle',
          );
        },
        { signal },
      );

      card.querySelector('[data-remove-payout]')?.addEventListener(
        'click',
        () => {
          openVerification(
            () =>
              removeDestination(index, email, requestPayout)
                ? {}
                : { error: 'Gagal menghapus tujuan.' },
            `Hapus ${item.bank} · ${item.number} dari daftar tujuan pembayaran ${roleLabel}.`,
            `${item.bank} dihapus dari daftar tujuan pembayaran.`,
            'idle',
          );
        },
        { signal },
      );

      listHost.append(card);
    });
  }

  let payoutStatus = '';
  function requestPayout(store, next) {
    if (!store.write(next)) return false;
    payoutStatus =
      next.auditLogs?.[0]?.action +
      ' · ' +
      (next.auditLogs?.[0]?.detail || '').replace(/\d(?=\d{4})/g, '•');
    return true;
  }
  function showIdle() {
    addForm.hidden = true;
    confirmForm.hidden = true;
    addOpenBtn.hidden = false;
    pendingAction = null;
    pendingMessage = '';
  }

  function openVerification(action, description, doneText, fromMode) {
    pendingAction = action;
    pendingMessage = doneText;
    returnMode = fromMode;
    addOpenBtn.hidden = true;
    addForm.hidden = true;
    confirmForm.hidden = false;
    alertNode.hidden = true;
    reviewNode.textContent = description;
    const hint = confirmForm.querySelector('#verification-code-hint');
    if (hint) {
      hint.textContent = twoStep(email)
        ? 'Dilindungi 2FA TOTP · Gunakan kode autentikator 246810, 123456, atau kode pemulihan.'
        : 'Simulasi privat · Gunakan kode contoh 123456. Jangan masukkan kode asli.';
    }
    codeInput.value = '';
    codeInput.focus();
  }

  syncHeader();
  renderList();

  on(addForm.querySelector('#payout-holder'), 'input', checkHolderMatch);

  on(addOpenBtn, 'click', () => {
    addOpenBtn.hidden = true;
    confirmForm.hidden = true;
    addError.hidden = true;
    addForm.hidden = false;
    const holderInput = addForm.querySelector('#payout-holder');
    if (holderInput && !holderInput.value) {
      holderInput.value = contact()['full-name'] || email.split('@')[0];
    }
    checkHolderMatch();
    addForm.querySelector('#payout-digits').value = '';
    addForm.querySelector('#payout-provider')?.focus();
  });

  on(find('[data-cancel-add-payout]'), 'click', () => {
    showIdle();
    addOpenBtn.focus();
  });

  on(addForm, 'submit', event => {
    event.preventDefault();
    const bank = addForm.querySelector('#payout-provider')?.value || '';
    const holder = addForm.querySelector('#payout-holder')?.value.trim() || '';
    const digits = addForm.querySelector('#payout-digits')?.value || '';
    const makePrimary = Boolean(addForm.querySelector('#payout-primary')?.checked);
    const formatted = formatDemoAccountNumber(digits);
    if (!formatted) {
      addError.hidden = false;
      addError.textContent = 'Masukkan minimal 4 angka untuk nomor rekening atau dompet simulasi.';
      addForm.querySelector('#payout-digits')?.focus();
      return;
    }
    if (holder.length < 2) {
      addError.hidden = false;
      addError.textContent = 'Masukkan nama pemilik rekening atau dompet.';
      addForm.querySelector('#payout-holder')?.focus();
      return;
    }
    addError.hidden = true;
    const profileName = (contact()['full-name'] || '').trim();
    const mismatchNote =
      profileName && profileName.toLowerCase() !== holder.toLowerCase()
        ? ` (Perhatian: nama pemilik berbeda dari nama profil ${roleLabel})`
        : '';
    openVerification(
      () => addDestination({ bank, number: digits, holder, makePrimary }, email, requestPayout),
      `Tambahkan ${bank} · ${formatted} atas nama ${holder}${mismatchNote}${makePrimary ? ' sebagai tujuan utama' : ''}.`,
      `${bank} · ${formatted} ditambahkan ke daftar tujuan pembayaran.`,
      'add',
    );
  });

  on(find('[data-back-setting]'), 'click', () => {
    confirmForm.hidden = true;
    codeInput.value = '';
    if (returnMode === 'add') {
      addForm.hidden = false;
      addForm.querySelector('#payout-digits')?.focus();
    } else {
      showIdle();
      addOpenBtn?.focus();
    }
  });

  on(confirmForm, 'submit', event => {
    event.preventDefault();
    if (!pendingAction) return;
    const raw = codeInput.value.trim();
    const verified = twoStep(email)
      ? verifySecondFactor(raw, email, { allowRecovery: true, consumeRecovery: true }).ok
      : raw.replace(/[\s-]/g, '') === '123456';
    if (!verified) {
      alertNode.hidden = false;
      alertNode.textContent = twoStep(email)
        ? 'Kode 2FA tidak sesuai. Gunakan 246810, 123456, atau kode pemulihan yang aktif.'
        : 'Kode tidak sesuai. Gunakan kode simulasi 123456.';
      codeInput.setAttribute('aria-invalid', 'true');
      codeInput.select();
      return;
    }
    codeInput.removeAttribute('aria-invalid');
    const result = pendingAction();
    if (result?.error) {
      alertNode.hidden = false;
      alertNode.textContent = result.error;
      return;
    }
    const msg = payoutStatus || pendingMessage || 'Tujuan pembayaran diperbarui.';
    showIdle();
    syncHeader();
    renderList();
    if (statusNode) statusNode.textContent = msg;
    addOpenBtn?.focus();
  });
}

function bindSecurityPage(page, role, signal) {
  const root = page.querySelector('[data-security]');
  if (!root) return;
  const email = owner();
  if (
    new URLSearchParams(location.search).get('password') === '1' &&
    !page.querySelector('[data-pwd-banner]')
  ) {
    const pwdBanner = document.createElement('p');
    pwdBanner.className = 'tc-saved-banner';
    pwdBanner.dataset.pwdBanner = '';
    pwdBanner.setAttribute('role', 'status');
    pwdBanner.textContent = 'Kata sandi berhasil diperbarui dan sesi perangkat lain diakhiri.';
    page.querySelector('.tc-profile-card')?.prepend(pwdBanner);
  }
  const signinEl = root.querySelector('[data-signin-email]');
  if (signinEl) signinEl.textContent = email;

  function renderPostureAndAudit() {
    const meta = securityMeta(email);
    const pwdStatus = root.querySelector('[data-password-status]');
    if (pwdStatus) {
      pwdStatus.textContent = meta.passwordChangedAt
        ? `Kata sandi diperbarui ${meta.passwordChangedAt}.`
        : 'Perubahan email kontak tidak mengubah cara masuk.';
    }
    const posture = securityPosture(email);
    const postureBadge = root.querySelector('[data-posture-badge]');
    const postureList = root.querySelector('[data-posture-list]');
    if (postureBadge) {
      postureBadge.className = `tc-badge tc-badge--${posture.tone}`;
      postureBadge.textContent = `${posture.score}/${posture.total} · ${posture.label}`;
    }
    if (postureList) {
      postureList.innerHTML = posture.checks
        .map(
          ([label, ok]) =>
            `<li data-ok="${ok}"><span>${ok ? '✓' : '•'}</span><strong>${escapeHtml(label)}</strong></li>`,
        )
        .join('');
    }
    const auditList = root.querySelector('[data-audit-list]');
    if (auditList) {
      const logs = securityLogs(email);
      auditList.innerHTML = logs.length
        ? logs
            .map(
              entry =>
                `<li><strong>${escapeHtml(entry.action)}</strong><small>${escapeHtml(entry.at)}${entry.detail ? ' · ' + escapeHtml(entry.detail) : ''}</small></li>`,
            )
            .join('')
        : '<li><strong>Sesi aktif</strong><small>Belum ada perubahan sensitif pada sesi ini</small></li>';
    }
  }

  renderPostureAndAudit();

  mountTotpManager(root.querySelector('[data-totp-host]'), {
    signal,
    onChange: renderPostureAndAudit,
  });
  if (directPartner()) {
    const host = root.querySelector('[data-work-deletion-host]');
    if (host)
      host.innerHTML =
        '<div class="tc-regional-actions"><a href="../partner/profile.html?view=3">Keamanan &amp; ringkasan klaster Partner Wilayah →</a><a href="../partner/profile.html?view=2">Penutupan akun Partner Wilayah →</a></div>';
  } else
    mountWorkDeletionPanel(root.querySelector('[data-work-deletion-host]'), {
      role,
      signal,
      onChange() {
        renderPostureAndAudit();
        root.closest('.tc-admin')?.dispatchEvent(new Event('tc-inspection-availability'));
      },
    });

  const sessionCard = root.querySelector('[data-session-controls]');
  if (!sessionCard) return;
  const otherSession = sessionCard.querySelector('[data-other-session]');
  const revokeBtn = sessionCard.querySelector('[data-revoke-sessions]');
  const lockBtn = sessionCard.querySelector('[data-emergency-lock]');
  const sessionBadge = sessionCard.querySelector('[data-session-badge]');
  const feedback = sessionCard.querySelector('[data-security-feedback]');
  const loginCheck = sessionCard.querySelector('[data-alert-login]');
  const payoutCheck = sessionCard.querySelector('[data-alert-payout]');
  const exportBtn = sessionCard.querySelector('[data-export-account]');

  function showFeedback(text) {
    if (!feedback) return;
    feedback.hidden = false;
    feedback.textContent = text;
  }

  function syncSessions() {
    const current = securityMeta(email);
    const revoked = Boolean(current.otherSessionsRevokedAt);
    if (otherSession) otherSession.hidden = revoked;
    if (revokeBtn) revokeBtn.hidden = revoked;
    if (sessionBadge) {
      sessionBadge.className = 'tc-badge ' + (revoked ? 'tc-badge--success' : 'tc-badge--info');
      sessionBadge.textContent = revoked ? '1 sesi aktif' : '2 sesi tercatat';
    }
    if (loginCheck) loginCheck.checked = current.alerts.newLogin;
    if (payoutCheck) payoutCheck.checked = current.alerts.payoutChange;
    renderPostureAndAudit();
  }

  syncSessions();

  revokeBtn?.addEventListener(
    'click',
    () => {
      if (revokeOtherSessions(email)) {
        syncSessions();
        showFeedback('Sesi pada perangkat lain berhasil diakhiri.');
        (lockBtn || exportBtn)?.focus();
      }
    },
    { signal },
  );

  const lockDialog = root.querySelector('[data-lockdown-dialog]');
  function executeLockdown() {
    const wasPartner = Boolean(directPartner());
    emergencyLockdown(email);
    if (role === 'mitra' && availabilityOwner(role, email) !== email)
      emergencyLockdown(availabilityOwner(role, email));
    cancelProfileUpdate(email);
    clearClientSession();
    identity.write('');
    demoLogin.write('');
    activeRole.write('');
    pendingRole.write('');
    location.assign(
      wasPartner ? '../accounts/client-connect.html' : '../accounts/login.html?locked=1',
    );
  }
  if (lockDialog) {
    for (const closeBtn of lockDialog.querySelectorAll('[data-dialog-close]')) {
      closeBtn.addEventListener('click', () => lockDialog.close(), { signal });
    }
    lockDialog.addEventListener(
      'click',
      e => {
        if (e.target !== lockDialog || e.detail === 0) return;
        const r = lockDialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          lockDialog.close();
      },
      { signal },
    );
    lockDialog
      .querySelector('[data-confirm-lockdown]')
      ?.addEventListener('click', executeLockdown, { signal });
  }

  lockBtn?.addEventListener(
    'click',
    () => {
      if (lockDialog?.showModal) openDialog(lockDialog);
      else executeLockdown();
    },
    { signal },
  );

  for (const [checkbox, key] of [
    [loginCheck, 'newLogin'],
    [payoutCheck, 'payoutChange'],
  ]) {
    checkbox?.addEventListener(
      'change',
      () => {
        if (updateSecurityAlerts({ [key]: checkbox.checked }, email)) {
          renderPostureAndAudit();
          showFeedback('Preferensi notifikasi keamanan diperbarui.');
        }
      },
      { signal },
    );
  }

  exportBtn?.addEventListener(
    'click',
    () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        account: email,
        role,
        operatorCode: role === 'mitra' ? storeCode(email) : operatorCode(role, email),
        contact: contact(),
        activeRegion: region(),
        addresses: addresses(),
        payoutDestinations: allDestinations(email),
        activePayout: payoutName(undefined, email),
        twoFactorEnabled: twoStep(email),
        availability: agenAvailability(availabilityOwner(role, email)),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tokocece-${role}-${email.split('@')[0]}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showFeedback('Ringkasan data akun (.json) siap diunduh.');
    },
    { signal },
  );
}

export function agentMenu(shell, role, signal) {
  const menu = shell.querySelector('[data-section=profile]');
  const template = menu.firstElementChild;
  const assetsPrefix = resolveAssetsPrefix(shell);
  menu.replaceChildren(
    ...workSections(role).map(([, label, icon], i) => {
      const item = template.cloneNode(true);
      item.toggleAttribute('data-overview', i === 0);
      item.setAttribute('aria-pressed', String(i === 0));
      item.dataset.view = i;
      item.dataset.heading = label;
      item.title = label;
      item.setAttribute('aria-label', label);
      item.querySelector('span').textContent = label;
      item.querySelector('img').src = assetsPrefix + 'images/icons/' + icon + '.svg';
      return item;
    }),
  );
  const page = shell.querySelector('[data-agent-profile]');
  if (!page) return;
  if (directPartner()) {
    const workField = page.querySelector('#work-phone')?.closest('.tc-field-stack');
    if (workField)
      workField.outerHTML =
        '<a href="../partner/profile.html?view=1">Kelola kontak kerja Partner Wilayah →</a>';
  }
  bindProfileVerification(page, signal);
  if (!page.querySelector('[data-profile-form]')) profilePage(shell, signal);
  if (page.querySelector('[data-profile-name]')) summary(page, role);
  bindPayoutPage(page, role, signal);
  bindSecurityPage(page, role, signal);
  bindStoreProfile(page, signal);
  refreshAvatars(shell);
}

function bindStoreProfile(page, signal) {
  const root = page.querySelector('[data-store-profile]');
  if (!root) return;
  const code = storeCode();
  const store = storeBrand(code);
  const entry = application('mitra');
  const details = Object.fromEntries((entry?.data || []).map(([, value, key]) => [key, value]));
  const fixture = findOperator(code);
  const form = root.querySelector('[data-store-form]');
  const field = form.querySelector('input');
  const notice = form.querySelector('[data-store-feedback]');
  field.value = store.read().name || details['store-name'] || fixture?.name || '';
  root.querySelector('[data-store-code]').textContent = code;
  root.querySelector('[data-store-location]').textContent = [
    (directPartner() && fixture?.address) ||
      latestRegion(owner(), true, 'mitra')?.proposed.street ||
      details['store-location'] ||
      fixture?.address,
    (directPartner() && fixture?.area) ||
      latestRegion(owner(), true, 'mitra')?.proposed.city ||
      details['work-area'] ||
      fixture?.area,
  ]
    .filter(Boolean)
    .join(' · ');
  const avatar = root.querySelector('[data-store-avatar]');
  const renderPhoto = () =>
    showAvatar(avatar, store.read().photo, store.read().name || field.value);
  renderPhoto();
  root.addEventListener('tc-store-photo', renderPhoto, { signal });
  form.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      const name = field.value.trim();
      if (!name) {
        notice.textContent = 'Masukkan nama toko.';
        field.focus();
        return;
      }
      notice.textContent = store.write({ ...store.read(), name })
        ? 'Nama toko disimpan.'
        : 'Nama toko belum tersimpan. Coba lagi.';
      renderPhoto();
    },
    { signal },
  );
}
