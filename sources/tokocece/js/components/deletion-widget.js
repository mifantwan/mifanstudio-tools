import { escapeHtml } from '../../ssr/format.mjs';
import { searchSelect } from '../../ssr/search-select.mjs';
import { notifyDashboard } from './dashboard-popup.js';
import { bindSearchSelect } from './search-select.js';
import {
  activeOrdersForDeletion,
  activePersonalOrders,
  activeWorkRolesForAccount,
  cancelDeletionRequest,
  completeBuyerDeletion,
  deletedAccounts,
  latestDeletionRequest,
  submitDeletionRequest,
} from './account-deletion.js';
import { activeRole, workRoles } from './account-view.js';
import { twoStep, verifySecondFactor } from './agent-settings.js';
import { assetIcon } from './asset-icon.js';
import { owner } from './role-applications.js';
import { contact, workPhone } from './shared-profile.js';

const REASONS = [
  'Berhenti beroperasi sebagai petugas pemeriksa',
  'Pindah ke luar wilayah layanan Toko Cece',
  'Ingin menutup peran kerja dan beralih akun',
  'Alasan operasional atau pribadi lainnya',
];

function renderOrderList(orders) {
  return `<ul class="tc-delete-orders" data-active-orders-list>
    ${orders
      .map(
        item => `<li>
        <a href="${escapeHtml(item.href)}">
          <span>
            <strong>${escapeHtml(item.id)} · ${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(item.scopeLabel)} · ${escapeHtml(item.status)}</small>
          </span>
          <span class="tc-badge tc-badge--warning">Aktif</span>
        </a>
      </li>`,
      )
      .join('')}
  </ul>`;
}

export function mountWorkDeletionPanel(host, { role = 'agen', signal, onChange } = {}) {
  if (!host) return;
  const email = owner();
  const roleLabel = workRoles[role] || 'Agen';
  const workTaskLabel =
    role === 'partner'
      ? 'wilayah atau transaksi aktif'
      : role === 'mitra'
        ? 'pesanan layanan toko'
        : 'tugas COD';
  let step = 'idle'; // 'idle' | 'choose' | 'verify'
  let chosenScope = 'agen_only'; // 'agen_only' | 'with_buyer'
  let chosenReason = REASONS[0];
  let chosenDetails = '';
  let verifyChannel = 'email'; // 'email' | 'whatsapp' | 'totp'
  let linkSent = false;
  let errorMsg = '';
  let reasonSelectController = null;
  signal?.addEventListener('abort', () => reasonSelectController?.abort(), { once: true });

  function scopeText(scope) {
    return scope === 'with_buyer'
      ? `Hapus akun ${roleLabel} beserta akun pembeli`
      : `Hapus akun ${roleLabel} saja (pertahankan akun pembeli)`;
  }

  function render() {
    reasonSelectController?.abort();
    reasonSelectController = null;
    const workBlocking = activeOrdersForDeletion(role, email, {
      inAdmin: true,
      includeBuyer: false,
    });
    const personalBlocking = activePersonalOrders(email, { inAdmin: true, role });
    if (personalBlocking.length > 0 && chosenScope === 'with_buyer') {
      chosenScope = 'agen_only';
    }
    const latest = latestDeletionRequest(email, role);
    const has2fa = twoStep(email);
    const phoneTarget = workPhone() || contact().mobile || '0812 0000 0013';

    let content = '';
    let badgeClass = 'tc-badge--info';
    let badgeText = 'Perlu verifikasi & persetujuan admin';

    if (latest?.status === 'pending') {
      badgeClass = 'tc-badge--warning';
      badgeText = 'Menunggu persetujuan admin';
      content = `<p>Permintaan penghapusan sedang ditinjau oleh Administrator. Penugasan baru dijeda otomatis selama proses peninjauan.</p>
      <dl class="tc-account-summary">
        <dt>Referensi</dt><dd>${escapeHtml(latest.id)}</dd>
        <dt>Cakupan</dt><dd data-pending-scope>${escapeHtml(scopeText(latest.scope))}</dd>
        <dt>Akun</dt><dd>${escapeHtml(latest.email)} (${escapeHtml(latest.operatorCode)})</dd>
        <dt>Verifikasi</dt><dd>Terverifikasi (${escapeHtml(latest.verifiedVia || 'kode keamanan')})</dd>
        <dt>Waktu pengajuan</dt><dd>${escapeHtml(latest.createdAt)}</dd>
        <dt>Alasan</dt><dd>${escapeHtml(latest.reason)}${latest.details ? ' · ' + escapeHtml(latest.details) : ''}</dd>
      </dl>
      <div class="tc-account-actions">
        <button type="button" class="tc-button tc-button--outline" data-cancel-delete-request>Batalkan permintaan</button>
      </div>`;
    } else if (latest?.status === 'approved') {
      badgeClass = 'tc-badge--danger';
      badgeText = 'Disetujui administrator';
      const deletedBoth = Boolean(latest.includeBuyer || latest.scope === 'with_buyer');
      content = `<p role="status" tabindex="-1">${
        deletedBoth
          ? `Administrator telah menyetujui penghapusan akun ${escapeHtml(roleLabel)} beserta akun pembeli pada ${escapeHtml(latest.decidedAt || 'sesi ini')}.`
          : `Administrator telah menyetujui penutupan peran ${escapeHtml(roleLabel)} pada ${escapeHtml(latest.decidedAt || 'sesi ini')}. Akun pembeli Anda tetap tersimpan.`
      }</p>
      <div class="tc-account-actions">
        ${
          deletedBoth
            ? '<a class="tc-button tc-button--outline" href="../accounts/login.html" data-admin-signout>Keluar dari sesi</a>'
            : '<a class="tc-button tc-button--primary" href="../accounts/user/index.html" data-switch-buyer>Buka akun pembeli →</a>'
        }
      </div>`;
    } else if (workBlocking.length > 0) {
      badgeClass = 'tc-badge--warning';
      badgeText = `${workBlocking.length} pesanan kerja aktif`;
      content = `<p data-delete-blocked>Penghapusan peran ${escapeHtml(roleLabel)} belum dapat diajukan selama masih ada ${workTaskLabel} yang aktif. Selesaikan pesanan kerja berikut terlebih dahulu:</p>
      ${renderOrderList(workBlocking)}
      <small>Setelah seluruh pesanan kerja selesai, pilihan hapus peran ${escapeHtml(roleLabel)} akan terbuka.</small>`;
    } else if (step === 'idle') {
      badgeClass = 'tc-badge--info';
      badgeText = personalBlocking.length
        ? `Peran ${roleLabel} siap ditutup`
        : '0 pesanan aktif · Siap diajukan';
      const rejectedBanner =
        latest?.status === 'rejected'
          ? `<p class="tc-delete-rejected" role="status">Permintaan sebelumnya ditolak administrator · ${escapeHtml(latest.note)}</p>`
          : '';
      const personalNote = personalBlocking.length
        ? `<p>Tidak ada ${workTaskLabel} yang aktif. Anda dapat menutup peran ${escapeHtml(roleLabel)} saja sekarang; penghapusan beserta akun pembeli baru tersedia setelah ${personalBlocking.length} pesanan belanja pribadi selesai.</p>`
        : `<p>Tidak ada ${workTaskLabel} maupun pesanan belanja pribadi yang aktif. Anda dapat memilih menutup peran ${escapeHtml(roleLabel)} saja atau menghapus seluruh akun termasuk akun pembeli setelah verifikasi identitas dan persetujuan Administrator.</p>`;
      content = `${rejectedBanner}
      ${personalNote}
      <div class="tc-account-actions">
        <button type="button" class="tc-button tc-button--outline" data-open-delete-form>Hapus akun</button>
      </div>`;
    } else if (step === 'choose') {
      badgeClass = 'tc-badge--info';
      badgeText = 'Langkah 1 dari 2 · Pilih cakupan';
      const buyerBlocked = personalBlocking.length > 0;
      content = `<form class="tc-account-form tc-delete-request-form" data-delete-step1-form>
        <fieldset class="tc-delete-scopes">
          <legend>Pilih opsi penghapusan akun</legend>
          <label>
            <input type="radio" name="delete-scope" value="agen_only"${chosenScope === 'agen_only' ? ' checked' : ''}>
            <span>
              <strong>Hapus akun ${escapeHtml(roleLabel)} saja</strong>
              <small>Tutup akses kerja ${escapeHtml(roleLabel)}, tetapi tetap pertahankan akun pembeli, buku alamat pengiriman, dan riwayat belanja pribadi.</small>
            </span>
          </label>
          <label>
            <input type="radio" name="delete-scope" value="with_buyer"${chosenScope === 'with_buyer' ? ' checked' : ''}${buyerBlocked ? ' disabled' : ''}>
            <span>
              <strong>Hapus akun ${escapeHtml(roleLabel)} &amp; akun pembeli</strong>
              <small>${
                buyerBlocked
                  ? `Tidak tersedia sementara karena masih ada ${personalBlocking.length} pesanan belanja pribadi aktif.`
                  : `Tutup peran ${escapeHtml(roleLabel)} sekaligus hapus seluruh akun pembeli, profil pribadi, dan alamat tersimpan.`
              }</small>
            </span>
          </label>
        </fieldset>
        ${buyerBlocked ? renderOrderList(personalBlocking) : ''}
        ${searchSelect({
          id: 'delete-reason',
          label: 'Alasan penghapusan',
          placeholder: REASONS[0],
          choiceOnly: true,
          select: `<select class="tc-select" id="delete-reason" required>
            ${REASONS.map(reason => `<option value="${escapeHtml(reason)}"${reason === chosenReason ? ' selected' : ''}>${escapeHtml(reason)}</option>`).join('')}
          </select>`,
        })}
        <div class="tc-field-stack">
          <label for="delete-details">Catatan tambahan untuk administrator</label>
          <div class="tc-account-input">
            <input id="delete-details" maxlength="180" value="${escapeHtml(chosenDetails)}" placeholder="Opsional · Mis. pencairan terakhir sudah diterima">
          </div>
        </div>
        <label class="tc-account-check">
          <input type="checkbox" id="delete-acknowledge" required>
          <span>Saya memahami dampak opsi penghapusan di atas dan siap melakukan verifikasi identitas sebelum mengirim permintaan ke Administrator.</span>
        </label>
        <p class="tc-field-error" id="delete-step1-error" role="alert" ${errorMsg ? '' : 'hidden'}>${escapeHtml(errorMsg)}</p>
        <div class="tc-account-actions">
          <button type="button" class="tc-button tc-button--outline" data-close-delete-form>Batal</button>
          <button type="submit" class="tc-button tc-button--primary">${assetIcon('shield')}<span>Lanjut ke verifikasi</span></button>
        </div>
      </form>`;
    } else if (step === 'verify') {
      badgeClass = 'tc-badge--warning';
      badgeText = 'Langkah 2 dari 2 · Verifikasi sebelum hapus';
      const activeChannel = has2fa
        ? verifyChannel
        : verifyChannel === 'totp'
          ? 'email'
          : verifyChannel;
      content = `<form class="tc-account-form tc-delete-request-form" data-work-delete-form>
        <div class="tc-totp-preview-note">
          <span class="tc-badge tc-badge--warning">Konfirmasi akhir</span>
          <span><strong>${escapeHtml(scopeText(chosenScope))}</strong> · Wajib verifikasi sebelum diajukan ke Administrator.</span>
        </div>
        <fieldset class="tc-verify-channels">
          <legend>Metode verifikasi sebelum hapus akun</legend>
          <label>
            <input type="radio" name="delete-verify-method" value="email"${activeChannel === 'email' ? ' checked' : ''}>
            <span><strong>Email</strong><small>Kirim kode &amp; tautan verifikasi ke ${escapeHtml(email)}</small></span>
          </label>
          <label>
            <input type="radio" name="delete-verify-method" value="whatsapp"${activeChannel === 'whatsapp' ? ' checked' : ''}>
            <span><strong>WhatsApp</strong><small>Kirim kode &amp; tautan verifikasi ke ${escapeHtml(phoneTarget)}</small></span>
          </label>
          ${
            has2fa
              ? `<label>
                  <input type="radio" name="delete-verify-method" value="totp"${activeChannel === 'totp' ? ' checked' : ''}>
                  <span><strong>Autentikator 2FA</strong><small>Gunakan kode TOTP 6 digit atau kode pemulihan darurat</small></span>
                </label>`
              : ''
          }
        </fieldset>
        ${
          activeChannel !== 'totp'
            ? `<div class="tc-verify-preview">
                <div class="tc-account-between">
                  <strong>Verifikasi ${activeChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}</strong>
                  <button type="button" class="tc-button tc-button--outline" data-send-delete-verify>${
                    linkSent ? 'Kirim ulang kode / tautan' : 'Kirim kode / tautan verifikasi'
                  }</button>
                </div>
                ${
                  linkSent
                    ? `<p role="status">Simulasi terkirim ke <strong>${escapeHtml(activeChannel === 'whatsapp' ? phoneTarget : email)}</strong>. Masukkan kode <strong>123456</strong> di bawah atau gunakan tombol tautan cepat:</p>
                       <button type="button" class="tc-button tc-button--outline" data-click-delete-link>Gunakan tautan verifikasi ${activeChannel === 'whatsapp' ? 'WhatsApp' : 'Email'} (simulasi) ✓</button>`
                    : '<small>Tekan tombol kirim di atas atau masukkan kode verifikasi simulasi 123456.</small>'
                }
              </div>`
            : ''
        }
        <div class="tc-field-stack">
          <label for="delete-verify-code">${
            activeChannel === 'totp'
              ? 'Kode autentikator 2FA / kode pemulihan'
              : `Kode verifikasi ${activeChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}`
          }</label>
          <div class="tc-account-input">
            <input id="delete-verify-code" autocomplete="one-time-code" maxlength="12" placeholder="${activeChannel === 'totp' ? '246810 atau XXXX-XXXX' : '123456'}" aria-invalid="${Boolean(errorMsg)}" aria-describedby="delete-verify-hint${errorMsg ? ' delete-verify-error' : ''}" required>
          </div>
          <small id="delete-verify-hint">Simulasi privat · Gunakan ${activeChannel === 'totp' ? '246810, 123456, atau kode darurat' : 'kode contoh 123456'}.</small>
        </div>
        <p class="tc-field-error" id="delete-verify-error" role="alert" ${errorMsg ? '' : 'hidden'}>${escapeHtml(errorMsg)}</p>
        <div class="tc-antitheft-banner" role="note">
          <strong>Peringatan anti-penipuan</strong>
          <span>Jangan lanjutkan jika seseorang meminta Anda menutup akun atau memberikan kode verifikasi ini.</span>
        </div>
        <div class="tc-account-actions">
          <button type="button" class="tc-button tc-button--outline" data-back-delete-step1>← Ubah opsi</button>
          <button type="submit" class="tc-button tc-account-danger">${assetIcon('shield')}<span>Verifikasi &amp; kirim ke admin</span></button>
        </div>
      </form>`;
    }

    host.innerHTML = `<div class="tc-delete-panel" id="penutupan-akun">
      <div class="tc-account-between">
        <div>
          <h2>Hapus akun</h2>
          <small>Pilih peran ${escapeHtml(roleLabel)} saja atau beserta akun pembeli · Wajib tanpa pesanan aktif &amp; persetujuan Admin</small>
        </div>
        <span class="tc-badge ${badgeClass}" data-delete-badge>${escapeHtml(badgeText)}</span>
      </div>
      ${content}
    </div>`;

    const reasonSelect = host.querySelector('#delete-reason');
    if (reasonSelect) {
      reasonSelectController = new AbortController();
      bindSearchSelect(reasonSelect, reasonSelectController.signal);
    }

    const on = (sel, event, fn) =>
      host.querySelector(sel)?.addEventListener(event, fn, signal ? { signal } : undefined);

    on('[data-open-delete-form]', 'click', () => {
      step = 'choose';
      errorMsg = '';
      render();
      host.querySelector('input[name="delete-scope"]:checked')?.focus();
    });

    on('[data-close-delete-form]', 'click', () => {
      step = 'idle';
      errorMsg = '';
      render();
      host.querySelector('[data-open-delete-form]')?.focus();
    });

    on('[data-delete-step1-form]', 'submit', event => {
      event.preventDefault();
      const ack = host.querySelector('#delete-acknowledge')?.checked;
      if (!ack) {
        errorMsg = 'Centang pernyataan persetujuan sebelum lanjut ke verifikasi.';
        render();
        host.querySelector('#delete-acknowledge')?.focus();
        return;
      }
      chosenScope =
        host.querySelector('input[name="delete-scope"]:checked')?.value === 'with_buyer'
          ? 'with_buyer'
          : 'agen_only';
      chosenReason = host.querySelector('#delete-reason')?.value || REASONS[0];
      chosenDetails = host.querySelector('#delete-details')?.value.trim() || '';
      verifyChannel = has2fa ? 'totp' : 'email';
      linkSent = false;
      errorMsg = '';
      step = 'verify';
      render();
      host.querySelector('#delete-verify-code')?.focus();
    });

    on('[data-back-delete-step1]', 'click', () => {
      step = 'choose';
      errorMsg = '';
      render();
      host.querySelector('input[name="delete-scope"]:checked')?.focus();
    });

    for (const radio of host.querySelectorAll('input[name="delete-verify-method"]')) {
      radio.addEventListener(
        'change',
        () => {
          verifyChannel = radio.value;
          linkSent = false;
          errorMsg = '';
          render();
          host
            .querySelector(
              `input[name="delete-verify-method"][value="${CSS.escape(verifyChannel)}"]`,
            )
            ?.focus();
        },
        signal ? { signal } : undefined,
      );
    }

    on('[data-send-delete-verify]', 'click', () => {
      linkSent = true;
      errorMsg = '';
      render();
      (
        host.querySelector('[data-click-delete-link]') || host.querySelector('#delete-verify-code')
      )?.focus();
    });

    on('[data-click-delete-link]', 'click', () => {
      const input = host.querySelector('#delete-verify-code');
      if (input) input.value = '123456';
      host.querySelector('[data-work-delete-form]')?.requestSubmit();
    });

    on('[data-switch-buyer]', 'click', () => {
      activeRole.write('user');
    });

    on('[data-cancel-delete-request]', 'click', () => {
      if (cancelDeletionRequest(email, role)) {
        step = 'idle';
        render();
        host.querySelector('[data-open-delete-form]')?.focus();
        notifyDashboard('Permintaan penghapusan akun dibatalkan.', signal);
        onChange?.();
      }
    });

    on('[data-work-delete-form]', 'submit', event => {
      event.preventDefault();
      const codeRaw = host.querySelector('#delete-verify-code')?.value || '';
      const activeChannel =
        has2fa && verifyChannel === 'totp'
          ? 'totp'
          : verifyChannel === 'whatsapp'
            ? 'whatsapp'
            : 'email';
      const validCode =
        activeChannel === 'totp'
          ? verifySecondFactor(codeRaw, email, { allowRecovery: true, consumeRecovery: true }).ok
          : codeRaw.trim().replace(/[\s-]/g, '') === '123456' ||
            (has2fa &&
              verifySecondFactor(codeRaw, email, { allowRecovery: true, consumeRecovery: true })
                .ok);
      if (!validCode) {
        errorMsg =
          activeChannel === 'totp'
            ? 'Kode 2FA tidak sesuai. Gunakan 246810, 123456, atau kode pemulihan yang aktif.'
            : 'Kode verifikasi tidak sesuai. Gunakan kode simulasi 123456 atau klik tautan verifikasi.';
        render();
        host.querySelector('#delete-verify-code')?.focus();
        return;
      }
      const viaLabel =
        activeChannel === 'totp'
          ? '2FA TOTP'
          : activeChannel === 'whatsapp'
            ? 'Tautan / kode WhatsApp'
            : 'Tautan / kode Email';
      const result = submitDeletionRequest({
        email,
        role,
        scope: chosenScope,
        verifiedVia: viaLabel,
        reason: chosenReason,
        details: chosenDetails,
      });
      if (result.error) {
        errorMsg = result.error;
        render();
        host.querySelector('#delete-verify-code')?.focus();
        return;
      }
      step = 'idle';
      errorMsg = '';
      render();
      host.querySelector('[data-cancel-delete-request]')?.focus();
      notifyDashboard(
        'Identitas terverifikasi. Permintaan penghapusan akun terkirim ke Administrator.',
        signal,
      );
      onChange?.();
    });
  }

  render();
  return render;
}

export function mountBuyerDeletionGuard(root, { signal } = {}) {
  const path = location.pathname;
  const isDeleteOverview =
    path.endsWith('/user/delete-account.html') ||
    path.endsWith('/account-user-delete-account.html');
  const isConfirmDelete =
    path.endsWith('/user/confirm-delete.html') ||
    path.endsWith('/account-user-confirm-delete.html');
  const isReviewPage =
    path.endsWith('/accounts/request-review.html') || path.endsWith('/account-request-review.html');

  if (isReviewPage) {
    const params = new URLSearchParams(location.search);
    if (params.get('deleted') === '1') {
      const latest = deletedAccounts.read().find(item => item.role === 'user');
      const heading = root.querySelector('h1');
      const intro = root.querySelector('.tc-account-intro p');
      if (heading) heading.textContent = 'Akun pembeli dihapus';
      if (intro)
        intro.textContent = latest
          ? `Penghapusan akun ${latest.email} selesai dicatat (${latest.id} · ${latest.deletedAt}).`
          : 'Penghapusan akun pembeli telah diproses untuk sesi ini.';
    }
    return;
  }

  if (!isDeleteOverview && !isConfirmDelete) return;
  const email = owner();
  const inAdmin = path.includes('/administrator/');
  const activeWorkRoles = activeWorkRolesForAccount(email);
  const blocking = activePersonalOrders(email, { inAdmin, role: 'user' });

  if (isDeleteOverview) {
    if (root.querySelector('[data-buyer-delete-check]')) return;
    const intro = root.querySelector('.tc-account-intro p');
    if (intro) intro.textContent = `Tinjau syarat dan dampak penghapusan untuk ${email}.`;
    const effects = root.querySelector('.tc-account-effects');
    const proceedLink = root.querySelector('a[href$="confirm-delete.html"]');
    const box = document.createElement('section');
    box.className = 'tc-delete-panel';
    box.dataset.buyerDeleteCheck = '';
    if (activeWorkRoles.length > 0) {
      const primaryRole = activeWorkRoles.includes('mitra') ? 'mitra' : activeWorkRoles[0];
      const workHref = inAdmin
        ? ['agen', 'mitra'].includes(primaryRole)
          ? `./${primaryRole}-security.html#penutupan-akun`
          : primaryRole === 'partner'
            ? '../partner/profile.html?view=2#penutupan-akun'
            : './account-user-security.html'
        : ['agen', 'mitra'].includes(primaryRole)
          ? `../../administrator/${primaryRole}-security.html#penutupan-akun`
          : primaryRole === 'partner'
            ? '../../partner/profile.html?view=2#penutupan-akun'
            : '../roles.html';
      const labels = activeWorkRoles.map(r => workRoles[r] || r).join(', ');
      box.innerHTML = `<div class="tc-account-between">
          <strong>Akun memiliki peran kerja aktif (${escapeHtml(labels)})</strong>
          <span class="tc-badge tc-badge--warning" data-delete-badge>Perlu persetujuan Admin</span>
        </div>
        <p data-delete-blocked>Penghapusan akun yang memegang peran ${escapeHtml(labels)} tidak dapat dilakukan secara mandiri. Ajukan penutupan peran kerja (atau penghapusan beserta akun pembeli) melalui halaman Keamanan peran:</p>
        <div class="tc-account-actions">
          <a class="tc-button tc-button--primary" href="${workHref}">Buka penutupan peran ${escapeHtml(workRoles[primaryRole] || primaryRole)} →</a>
        </div>`;
      if (proceedLink) {
        proceedLink.hidden = true;
        proceedLink.setAttribute('aria-disabled', 'true');
      }
    } else if (blocking.length > 0) {
      box.innerHTML = `<div class="tc-account-between">
          <strong>Penghapusan akun belum dapat dilakukan</strong>
          <span class="tc-badge tc-badge--warning" data-delete-badge>${blocking.length} pesanan aktif</span>
        </div>
        <p data-delete-blocked>Akun pembeli tidak boleh memiliki pesanan atau layanan yang masih aktif. Selesaikan atau batalkan pesanan berikut terlebih dahulu:</p>
        ${renderOrderList(blocking)}`;
      if (proceedLink) {
        proceedLink.hidden = true;
        proceedLink.setAttribute('aria-disabled', 'true');
      }
    } else {
      box.innerHTML = `<div class="tc-account-between">
          <strong>Syarat penghapusan terpenuhi</strong>
          <span class="tc-badge tc-badge--success" data-delete-badge>0 pesanan aktif</span>
        </div>
        <p>Tidak ada pesanan produk atau layanan yang sedang berlangsung pada akun ${escapeHtml(email)}.</p>`;
      if (proceedLink) {
        proceedLink.hidden = false;
        proceedLink.removeAttribute('aria-disabled');
      }
    }
    effects?.before(box);
    return;
  }

  if (isConfirmDelete) {
    if (activeWorkRoles.length > 0 || blocking.length > 0) {
      location.replace(inAdmin ? 'account-user-delete-account.html' : 'delete-account.html');
      return;
    }
    const intro = root.querySelector('.tc-account-intro p');
    const has2fa = twoStep(email);
    if (intro) {
      intro.textContent = has2fa
        ? `Masukkan kode autentikator 2FA (246810 / 123456) untuk menghapus akun ${email}.`
        : `Masukkan kode 6 digit dari email ${email} (simulasi: 123456) untuk menghapus akun.`;
    }
    const form = root.querySelector('[data-account-form]');
    if (!form) return;
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = `${assetIcon('shield')}<span>Hapus akun pembeli</span>`;
    form.dataset.buyerDeleteConfirm = '1';
    let alertNode = form.querySelector('[data-delete-error]');
    if (!alertNode) {
      alertNode = document.createElement('p');
      alertNode.className = 'tc-field-error';
      alertNode.id = 'buyer-delete-error';
      alertNode.dataset.deleteError = '';
      alertNode.setAttribute('role', 'alert');
      alertNode.hidden = true;
      form.querySelector('.tc-account-actions')?.before(alertNode);
    }
    form.addEventListener(
      'submit',
      event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const codeField = form.querySelector('#account-code');
        const ackField = form.querySelector('#acknowledge');
        const rawCode = codeField?.value.trim() || '';
        const codeOk = has2fa
          ? verifySecondFactor(rawCode, email, { allowRecovery: true, consumeRecovery: true }).ok
          : rawCode.replace(/[\s-]/g, '') === '123456';
        if (!codeOk) {
          alertNode.hidden = false;
          alertNode.textContent = has2fa
            ? 'Kode 2FA tidak sesuai. Gunakan 246810 atau 123456.'
            : 'Kode verifikasi tidak sesuai. Gunakan kode simulasi 123456.';
          codeField?.setAttribute('aria-invalid', 'true');
          codeField?.setAttribute('aria-describedby', 'buyer-delete-error');
          codeField?.focus();
          return;
        }
        codeField?.removeAttribute('aria-invalid');
        if (!ackField?.checked) {
          alertNode.hidden = false;
          alertNode.textContent = 'Centang persetujuan untuk melanjutkan penghapusan akun.';
          ackField?.setAttribute('aria-invalid', 'true');
          ackField?.setAttribute('aria-describedby', 'buyer-delete-error');
          ackField?.focus();
          return;
        }
        ackField?.removeAttribute('aria-invalid');
        const outcome = completeBuyerDeletion(email);
        if (outcome.error) {
          alertNode.hidden = false;
          alertNode.textContent = outcome.error;
          return;
        }
        location.assign(
          inAdmin
            ? '../accounts/request-review.html?deleted=1'
            : '../request-review.html?deleted=1',
        );
      },
      { capture: true, signal },
    );
  }
}
