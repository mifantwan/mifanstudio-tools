import { showPopup } from '../components/dashboard-popup.js';
import { workFile } from '../../accounts/work-path.mjs';
import { activeRole, workRoles } from '../components/account-view.js';
import { securityMeta } from '../components/agent-settings.js';
import { refreshAvatars } from '../components/avatar.js';
import { mountWorkDeletionPanel } from '../components/deletion-widget.js';
import { renderEnrollment } from '../components/enrollment.js';
import { owner, permittedRoles, rememberWork } from '../components/role-applications.js';
import { mountTotpManager } from '../components/totp-widget.js';

export function settingsTab(key, role) {
  const isOperator = role === 'agen' || role === 'mitra';
  if (isOperator && /(upgrade|apply|review|roles|invitation)/.test(key)) return 5;
  if (/security|password|delete|logout/.test(key)) return isOperator ? 4 : 2;
  if (isOperator) return /address/.test(key) ? 2 : 0;
  return 1;
}

export function initWorkSettings(shell, role, signal) {
  const page = shell.querySelector('[data-work-settings]');
  if (!page) return;
  const key = page.dataset.workSettings;
  const isOperator = role === 'agen' || role === 'mitra';
  if (/^(mitra|partner)\/profile-address$/.test(key) && !key.startsWith(role + '/')) {
    location.replace('./profile.html');
    return;
  }
  if (key === 'user/confirm-delete') {
    location.replace(
      isOperator ? `./${role}-security.html#penutupan-akun` : './account-user-delete-account.html',
    );
    return;
  }
  const email = owner();
  const description = page.querySelector('[data-settings-description]');
  description.textContent = description.textContent.replace('ayu@example.com', email);

  const parentCrumb = page.querySelector('[data-settings-parent-crumb]');
  if (parentCrumb && isOperator) {
    if (/security|password|delete|logout/.test(key)) {
      parentCrumb.href = `./${role}-security.html`;
      parentCrumb.textContent = 'Keamanan';
    } else if (/^(mitra|partner|agen)\/(apply|review)|partner\/invitation/.test(key)) {
      parentCrumb.href = './account-user-upgrade.html';
      parentCrumb.textContent = 'Tingkatkan peran';
    } else {
      parentCrumb.href = `./${role}-profile.html`;
      parentCrumb.textContent = 'Profil ' + (workRoles[role] || role);
    }
  }

  renderEnrollment(shell, role);
  refreshAvatars(shell);

  if (key === 'user/security') {
    const hub = page.querySelector('[data-security-hub]');
    if (new URLSearchParams(location.search).get('password') === '1') {
      const banner = document.createElement('p');
      banner.className = 'tc-saved-banner';
      banner.setAttribute('role', 'status');
      banner.textContent = 'Kata sandi berhasil diperbarui.';
      page.querySelector('.tc-profile-card')?.prepend(banner);
      if (banner.isConnected) showPopup(banner, { signal });
    }
    const meta = securityMeta(email);
    if (meta.passwordChangedAt) {
      const pwdSub = page.querySelector('a[href$="change-password.html"] small');
      if (pwdSub) pwdSub.textContent = `Diperbarui ${meta.passwordChangedAt}`;
    }
    const delSub = page.querySelector('a[href$="delete-account.html"] small');
    if (delSub) {
      delSub.textContent = 'Wajib tanpa pesanan aktif dan melalui persetujuan administrator';
    }
    if (hub) {
      mountTotpManager(hub, { signal });
      if (isOperator) {
        const backOp = document.createElement('a');
        backOp.className = 'tc-agent-back';
        backOp.href = `./${role}-security.html`;
        backOp.textContent = `← Kembali ke pusat Keamanan ${workRoles[role]}`;
        page.querySelector('.tc-profile-card')?.append(backOp);
      }
    }
  }

  if (key === 'user/change-password' && isOperator) {
    const form = page.querySelector('[data-account-form]');
    if (form) {
      form.action = new URL(`./${role}-security.html`, location.href).href;
      const cancel = form.querySelector('a.tc-button--outline');
      if (cancel) cancel.href = `./${role}-security.html`;
    }
  }

  if (key === 'user/delete-account') {
    const panel = page.querySelector('.tc-account-panel');
    if (panel) {
      panel.innerHTML = `<div data-work-delete-container></div>
        <a class="tc-button tc-button--outline" href="${isOperator ? `./${role}-security.html` : './account-user-security.html'}">← Pertahankan akun</a>`;
      mountWorkDeletionPanel(panel.querySelector('[data-work-delete-container]'), {
        role,
        signal,
      });
    }
  }

  const allowed = permittedRoles();
  for (const link of page.querySelectorAll('[data-role-option]')) {
    const next = link.dataset.roleOption;
    if (next === 'user') {
      link.href = workFile('user/orders');
      link.querySelector('strong').textContent = 'Belanja pribadi';
    } else if (!Object.hasOwn(workRoles, next) || (allowed && !allowed.has(next))) {
      link.hidden = true;
      continue;
    } else
      link.addEventListener(
        'click',
        () => {
          rememberWork(next);
          activeRole.write(next);
        },
        { signal },
      );
    if (next === role) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    link.querySelector('[data-role-active]').hidden = next !== role;
  }
  if (key === 'user/profile-address' && ['agen', 'mitra', 'partner'].includes(role)) {
    const work = document.createElement('a');
    work.dataset.workProfileLink = '';
    work.href = isOperator ? `./${role}-profile.html` : workFile(role + '/profile-address');
    work.textContent = 'Profil kerja ' + workRoles[role] + ' →';
    page.querySelector('.tc-profile-card').prepend(work);
  }
}
