import { showPopup } from './dashboard-popup.js';
import { twoStep, verifySecondFactor } from './agent-settings.js';
import { isAccountClosed } from './account-deletion.js';
import { contact } from './shared-profile.js';
import { proofFor, mountProof, proofLabels, registrationKey } from './payment-proof.js';
import { bindDokuPreview } from './doku-preview.js';
import { activeRole, currentRole, workRoles, dashboardPath, personalPath } from './account-view.js';
import {
  preferredWork,
  areaChoice,
  demoLogin,
  payRegistration,
  receipt,
  tracks,
  application,
  approvedApplication,
  identity,
  owner,
  pendingEmail,
  profiles,
  states,
  submitApplication,
} from './role-applications.js';
import { loginDestination } from './login-destination.js';

function roleChoice() {
  const role = new URLSearchParams(location.search).get('role');
  return tracks.includes(role) ? role : '';
}
function withRole(href, role) {
  const url = new URL(href);
  if (role) {
    url.searchParams.delete('next');
    url.searchParams.set('role', role);
  } else url.searchParams.delete('role');
  return url.href;
}
function nextRole(role) {
  const status = application(role)?.status;
  return new URL(
    role + '/' + (status && !['revise', 'paid'].includes(status) ? 'review' : 'apply') + '.html',
    location.href,
  ).href;
}
export function prepareAccess(root, signal) {
  const page = location.pathname.split('/').pop();
  if (page === 'login.html' && new URLSearchParams(location.search).get('locked') === '1') {
    const lockNote = document.createElement('p');
    lockNote.className = 'tc-saved-banner';
    lockNote.setAttribute('role', 'status');
    lockNote.dataset.lockdownNotice = '';
    lockNote.textContent =
      'Kunci darurat aktif · Semua sesi perangkat lain telah diakhiri dan penugasan baru dijeda.';
    root.querySelector('.tc-account-panel')?.prepend(lockNote);
    if (lockNote.isConnected) showPopup(lockNote, { signal });
  }
  const role = roleChoice();
  const group = root.querySelector('.tc-role-choices');
  if (group) {
    const input = group.querySelector('input[value="' + (role || 'user') + '"]');
    input.checked = true;
    const link = root.querySelector('a[href*="accounts/login.html"]');
    const original = link.href;
    function update() {
      const choice = group.querySelector(':checked').value;
      link.href = withRole(original, choice === 'user' ? '' : choice);
      root.querySelector('[data-signup-info]').textContent =
        choice === 'user'
          ? 'Semua peran bisa berbelanja dan memesan layanan.'
          : 'Setelah verifikasi, bayar biaya pendaftaran lalu lengkapi pengajuan ' +
            workRoles[choice] +
            '. Akses kerja aktif setelah persetujuan admin.';
    }
    group.addEventListener('change', update, { signal });
    window.addEventListener('pageshow', update, { signal });
    update();
  } else if (role) {
    for (const link of root.querySelectorAll('main a[href]')) {
      if (/\/(signup|login|password)\.html$/.test(new URL(link.href).pathname))
        link.href = withRole(link.href, role);
    }
    const note = document.createElement('p');
    note.className = 'tc-account-note';
    note.textContent = 'Lanjut ke pengajuan ' + workRoles[role] + '.';
    root.querySelector('.tc-account-intro')?.append(note);
    if (page === 'complete-profile.html') {
      const skip = root.querySelector('a[href$="user/index.html"]');
      if (skip) skip.hidden = true;
    }
  }
}
export function destination(form) {
  const panel = form.closest('[data-apply]');
  if (panel) return submitApplication(panel) ? form.action : null;
  const page = location.pathname.split('/').pop();
  const selected = form.querySelector('.tc-role-choices :checked')?.value;
  const role = selected ? (tracks.includes(selected) ? selected : '') : roleChoice();
  if (['login.html', 'password.html', 'signup.html'].includes(page))
    pendingEmail.write(form.querySelector('#account-email').value.trim().toLowerCase());
  if (['verify.html', 'password.html'].includes(page) && twoStep(pendingEmail.read())) {
    let verification = form.querySelector('[data-second-step]');
    if (!verification) {
      verification = document.createElement('div');
      verification.className = 'tc-field-stack';
      verification.dataset.secondStep = '';
      verification.innerHTML =
        '<div class="tc-antitheft-banner" role="note"><strong>Jangan bagikan kode 2FA</strong><span>Tim Toko Cece tidak pernah meminta kode autentikator atau kode darurat Anda.</span></div><label for="auth-code">Kode autentikator 2FA atau kode pemulihan</label><div class="tc-account-input"><input id="auth-code" autocomplete="one-time-code" maxlength="12" aria-describedby="auth-hint auth-error"></div><small id="auth-hint">Langkah kedua · Simulasi privat. Gunakan 246810, 123456, atau kode darurat XXXX-XXXX.</small><span class="tc-field-error" id="auth-error" role="alert"></span>';
      form.querySelector('.tc-account-actions').before(verification);
      const submitBtn = form.querySelector('button[type=submit]');
      const span = submitBtn.querySelector('span');
      if (span) span.textContent = 'Verifikasi dan masuk';
      else submitBtn.textContent = 'Verifikasi dan masuk';
      verification.querySelector('input').focus();
      return null;
    }
    const input = verification.querySelector('input');
    const verified = verifySecondFactor(input.value, pendingEmail.read(), {
      allowRecovery: true,
      consumeRecovery: true,
    });
    if (!verified.ok) {
      verification.querySelector('[role=alert]').textContent =
        'Kode tidak sesuai. Gunakan kode autentikator 246810, 123456, atau kode pemulihan yang belum terpakai.';
      input.setAttribute('aria-invalid', 'true');
      input.select();
      return null;
    }
    input.removeAttribute('aria-invalid');
  }
  const target = loginDestination(form);
  if (page === 'signup.html' || page === 'login.html') return withRole(target, role);
  if (['verify-signup.html', 'verify.html', 'password.html'].includes(page)) {
    const email = pendingEmail.read();
    pendingEmail.write('');
    const demo =
      page !== 'verify-signup.html' &&
      /\/(administrator|partner)\/index\.html$/.test(new URL(target).pathname);
    identity.write(email);
    demoLogin.write(demo ? 'yes' : '');
    const rawWork = demo ? activeRole.read() : preferredWork();
    const work = rawWork && isAccountClosed(email, rawWork) ? '' : rawWork;
    if (demo && rawWork && !work) demoLogin.write('');
    activeRole.write(work || 'user');
    if (work && new URLSearchParams(location.search).get('next') === 'orders')
      return new URL('../' + personalPath(work), location.href).href;
    if (demo) return target;
    if (page === 'verify-signup.html') return withRole(target, role);
    if (role && application(role)?.status !== 'approved') return nextRole(role);
    return work && new URL(target).pathname.endsWith('/user/index.html')
      ? new URL(dashboardPath(work), location.href).href
      : target;
  }
  if (page === 'complete-profile.html') {
    profiles.write({
      ...profiles.read(),
      [owner()]: form.querySelector('#display-name').value.trim(),
    });
    if (role) return nextRole(role);
  }
  return target;
}
export function renderEnrollment(root, role = currentRole() || 'user', signal) {
  const admin = root.querySelector('[data-work-settings]');
  const applicationFile = (track, step) =>
    admin ? 'account-' + track + '-' + step + '.html' : step + '.html';
  const name = contact()['full-name'];
  if (
    location.pathname.endsWith('/user/index.html') &&
    location.search === '?saved=1' &&
    !root.querySelector('[data-enroll-saved]')
  ) {
    const message = document.createElement('p');
    message.className = 'tc-saved-banner';
    message.dataset.enrollSaved = '';
    message.setAttribute('role', 'status');
    message.textContent = 'Profil tersimpan.';
    root.querySelector('.tc-member-overview')?.prepend(message);
    if (message.isConnected) showPopup(message, { signal });
  }
  if (
    /\/(agen|mitra)-security\.html$/.test(location.pathname) &&
    location.search === '?password=1' &&
    !root.querySelector('[data-pwd-banner]')
  ) {
    const message = document.createElement('p');
    message.className = 'tc-saved-banner';
    message.dataset.pwdBanner = '';
    message.setAttribute('role', 'status');
    message.textContent = 'Kata sandi berhasil diperbarui dan sesi perangkat lain diakhiri.';
    root.querySelector('.tc-profile-card')?.prepend(message);
    if (message.isConnected) showPopup(message, { signal });
  }
  if (identity.read() && location.pathname.endsWith('/user/security.html')) {
    root.querySelector('.tc-account-intro p').textContent =
      owner() + ' · Berlaku untuk semua peran.';
  }
  if (name || identity.read()) {
    const display = name || owner().split('@')[0];
    for (const el of root.querySelectorAll('.tc-member-identity strong')) el.textContent = display;
    const title = root.querySelector('[data-member="user"] .tc-member-overview h1');
    if (title) title.textContent = 'Halo, ' + display.split(' ')[0] + '!';
  }
  for (const link of root.querySelectorAll('[data-join-role]')) {
    if (activeRole.read())
      link.href = new URL(
        activeRole.read() === 'user'
          ? link.dataset.joinRole + '/apply.html'
          : '../administrator/account-' + link.dataset.joinRole + '-apply.html',
        link.href,
      ).href;
  }
  const hasMitra = role === 'mitra' || Boolean(approvedApplication('mitra'));
  const isPartner = role === 'partner' || Boolean(approvedApplication('partner'));
  for (const link of root.querySelectorAll('[data-apply-option]')) {
    const target = link.dataset.applyOption;
    const state = link.querySelector('[data-state-label]');
    const current = target === role || (isPartner && target === 'partner');
    const downgrade =
      (hasMitra && target === 'agen') ||
      (isPartner && (target === 'agen' || target === 'mitra')) ||
      (target === 'user' && (role === 'agen' || hasMitra || isPartner));
    const base = (link.dataset.applyHref ||= link.href);
    if (current || downgrade) {
      link.removeAttribute('href');
      link.setAttribute('role', 'link');
      link.setAttribute('aria-disabled', 'true');
      if (current) link.setAttribute('aria-current', 'true');
      state.textContent = current
        ? 'Peran aktif saat ini'
        : isPartner && (target === 'agen' || target === 'mitra')
          ? 'Kelola mode Mitra langsung di Profil Partner Wilayah'
          : target === 'agen'
            ? 'Tidak dapat kembali ke Agen'
            : 'Belanja pribadi tetap tersedia';
      continue;
    }
    link.href = base;
    link.removeAttribute('role');
    link.removeAttribute('aria-current');
    link.removeAttribute('aria-disabled');
    const entry = application(target);
    if (entry?.status === 'approved') {
      link.href = new URL(admin ? 'account-roles.html' : '../roles.html', base).href;
      state.textContent = 'Sudah aktif · Ganti peran';
    } else if (entry) {
      if (entry.status !== 'paid')
        link.href = new URL(applicationFile(target, 'review'), base).href;
      state.textContent = states[entry.status];
    } else if (target !== 'user') {
      const proof = proofFor(registrationKey(owner(), target));
      if (proof) state.textContent = proofLabels[proof.status];
    }
  }
  const panel = root.querySelector('[data-apply]');
  if (panel) {
    if (
      (hasMitra && panel.dataset.apply === 'agen') ||
      (isPartner && ['agen', 'mitra', 'partner'].includes(panel.dataset.apply)) ||
      panel.dataset.apply === role
    ) {
      location.replace(admin ? 'account-user-upgrade.html' : '../user/upgrade.html');
      return;
    }
    const entry = application(panel.dataset.apply);
    const payment = panel.querySelector('[data-role-payment]');
    if (!entry) {
      bindDokuPreview(payment, undefined, signal);
      const button = payment.querySelector('[data-pay-role]');
      const role = panel.dataset.apply;
      const key = registrationKey(owner(), role);
      const prior = proofFor(key);
      if (prior) {
        payment.querySelector('h2').textContent = proofLabels[prior.status];
        payment.querySelector('p').textContent =
          'Jangan bayar ulang. Periksa riwayat verifikasi di bawah.';
        payment.querySelector('[data-doku]').hidden = true;
        for (const radio of payment.querySelectorAll('input[type=radio]')) {
          radio.checked = radio.value === prior.method;
          radio.disabled = true;
        }
        payment.dispatchEvent(new Event('change'));
      }
      const host = document.createElement('div');
      button.before(host);
      mountProof(
        host,
        {
          key,
          current: () => ({
            key,
            type: 'role',
            role,
            email: owner(),
            amount: payment.dataset.fee,
            method: payment.querySelector('input:checked').value,
          }),
        },
        { block: [button] },
      );
      button.addEventListener('click', () => {
        if (proofFor(key)) return;
        const method = payment.querySelector('input:checked').value;
        button.disabled = true;
        if (payRegistration(panel.dataset.apply, payment.dataset.fee, method)) {
          location.reload();
          return;
        }
        button.disabled = false;
        const error = payment.querySelector('[data-payment-error]');
        error.hidden = false;
        error.textContent = 'Pembayaran belum tersimpan. Periksa penyimpanan sesi dan coba lagi.';
      });
      return;
    }
    if (!['paid', 'revise'].includes(entry.status)) {
      location.replace(applicationFile(panel.dataset.apply, 'review'));
      return;
    }
    payment.hidden = true;
    mountProof(panel, { key: registrationKey(owner(), panel.dataset.apply) }, { readOnly: true });
    panel.querySelector('[data-paid-form]').hidden = false;
    panel.querySelector('[data-paid-note]').textContent =
      receipt(entry) +
      ' · ' +
      entry.id +
      '. ' +
      (entry.note || 'Lengkapi data contoh untuk ditinjau admin.');
    panel.querySelector('#applicant').value = name;
    const area = areaChoice.read();
    if (area.role === entry.role && entry.status === 'paid') {
      const field = panel.querySelector('#work-area');
      field.value = area.city;
      field.dispatchEvent(new Event('change'));
    }
    for (const [, value, id] of entry.data) {
      const field = panel.querySelector('#' + id);
      if (field) {
        field.value = value;
        field.dispatchEvent(new Event('change'));
      }
    }
  }
  const review = root.querySelector('[data-review-role]');
  if (!review) return;
  const entry = application(review.dataset.reviewRole);
  if (!entry) return;
  mountProof(review, { key: registrationKey(owner(), entry.role) }, { readOnly: true });
  review.querySelector('[data-state-label]').textContent = states[entry.status];
  const facts = review.querySelector('dl');
  facts.hidden = false;
  for (const [label, value] of [
    ['Referensi', entry.id],
    ['Email', entry.owner],
    ['Pembayaran', receipt(entry)],
    ...entry.data,
  ]) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    facts.append(dt, dd);
  }
  const action = review.querySelector('[data-continue]');
  const text = review.querySelector('[data-review-copy]');
  if (entry.status === 'paid') {
    text.textContent = 'Pembayaran diterima. Lengkapi data untuk ditinjau admin.';
    action.textContent = 'Lengkapi formulir';
  } else if (entry.status === 'approved') {
    text.textContent = 'Peran sudah aktif. Pilih peran kerja di menu Ganti peran.';
    action.href = admin ? 'account-roles.html' : '../roles.html';
    action.textContent = 'Ganti peran';
  } else if (entry.status === 'superseded') {
    const replacedByPartner = Boolean(approvedApplication('partner'));
    text.textContent = replacedByPartner
      ? `Peran ${workRoles[entry.role] || entry.role} telah digantikan oleh Partner Wilayah. Belanja pribadi tetap tersedia dan mode Mitra tunggal dapat diatur di Profil Partner.`
      : 'Peran Agen telah digantikan oleh Mitra Toko. Pengaturan akun dan belanja pribadi ikut terbawa.';
    action.href = replacedByPartner
      ? admin
        ? '../partner/index.html'
        : '../../partner/index.html'
      : admin
        ? 'mitra-profile.html'
        : '../mitra/index.html';
    action.textContent = replacedByPartner ? 'Buka dasbor Partner Wilayah' : 'Buka profil Mitra';
  } else if (entry.status === 'revise') {
    text.textContent = entry.note;
    action.textContent = 'Perbaiki pengajuan';
  } else {
    text.textContent =
      'Admin memeriksa data dan cakupan wilayah. Pantau status di Tingkatkan peran.';
    action.hidden = true;
  }
}
