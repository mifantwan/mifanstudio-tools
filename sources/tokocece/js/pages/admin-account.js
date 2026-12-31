import { workFile } from '../../accounts/work-path.mjs';
import { activeRole, workRoles } from '../components/account-view.js';
import { securityMeta } from '../components/agent-settings.js';
import { refreshAvatars } from '../components/avatar.js';
import { mountWorkDeletionPanel } from '../components/deletion-widget.js';
import { renderEnrollment } from '../components/enrollment.js';
import { owner, permittedRoles, rememberWork } from '../components/role-applications.js';
import { mountTotpManager } from '../components/totp-widget.js';

export function settingsTab(key, role) {
  if (role === 'agen' && /(upgrade|apply|review|roles|invitation)/.test(key)) return 5;
  if (/security|password|delete|logout/.test(key)) return role === 'agen' ? 4 : 2;
  if (role === 'agen') return /address/.test(key) ? 2 : 0;
  return 1;
}

export function initWorkSettings(shell, role, signal) {
  const page = shell.querySelector('[data-work-settings]');
  if (!page) return;
  const key = page.dataset.workSettings;
  if (/^(mitra|partner)\/profile-address$/.test(key) && !key.startsWith(role + '/')) {
    location.replace('./profile.html');
    return;
  }
  if (key === 'user/confirm-delete') {
    location.replace(
      role === 'agen'
        ? './agen-security.html#penutupan-akun'
        : './account-user-delete-account.html',
    );
    return;
  }
  const email = owner();
  const description = page.querySelector('[data-settings-description]');
  description.textContent = description.textContent.replace('ayu@example.com', email);

  const parentCrumb = page.querySelector('[data-settings-parent-crumb]');
  if (parentCrumb && role === 'agen') {
    if (/security|password|delete|logout/.test(key)) {
      parentCrumb.href = './agen-security.html';
      parentCrumb.textContent = 'Keamanan';
    } else if (/^(mitra|partner|agen)\/(apply|review)|partner\/invitation/.test(key)) {
      parentCrumb.href = './account-user-upgrade.html';
      parentCrumb.textContent = 'Tingkatkan peran';
    } else {
      parentCrumb.href = './agen-profile.html';
      parentCrumb.textContent = 'Profil Agen';
    }
  }

  renderEnrollment(shell);
  refreshAvatars(shell);

  if (key === 'user/upgrade' && role === 'agen') {
    const agenRow = page.querySelector('[data-apply-option="agen"]');
    if (agenRow) {
      agenRow.href = './agen-profile.html';
      const label = agenRow.querySelector('[data-state-label]');
      if (label) label.textContent = 'Peran aktif saat ini · Buka Profil Agen →';
    }
  }

  if (key === 'user/security') {
    const hub = page.querySelector('[data-security-hub]');
    if (new URLSearchParams(location.search).get('password') === '1') {
      const banner = document.createElement('p');
      banner.className = 'tc-saved';
      banner.setAttribute('role', 'status');
      banner.textContent = 'Kata sandi berhasil diperbarui.';
      page.querySelector('.tc-profile-card')?.prepend(banner);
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
      if (role === 'agen') {
        const backAgen = document.createElement('a');
        backAgen.className = 'tc-agent-back';
        backAgen.href = './agen-security.html';
        backAgen.textContent = '← Kembali ke pusat Keamanan Agen';
        page.querySelector('.tc-profile-card')?.append(backAgen);
      }
    }
  }

  if (key === 'user/change-password' && role === 'agen') {
    const form = page.querySelector('[data-account-form]');
    if (form) {
      form.action = new URL('./agen-security.html', location.href).href;
      const cancel = form.querySelector('a.tc-button--outline');
      if (cancel) cancel.href = './agen-security.html';
    }
  }

  if (key === 'user/delete-account') {
    const panel = page.querySelector('.tc-account-panel');
    if (panel) {
      panel.innerHTML = `<div data-work-delete-container></div>
        <a class="tc-button tc-button--outline" href="${role === 'agen' ? './agen-security.html' : './account-user-security.html'}">← Pertahankan akun</a>`;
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
      link.remove();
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
  if (key === 'user/profile-address' && ['mitra', 'partner'].includes(role)) {
    const work = document.createElement('a');
    work.href = workFile(role + '/profile-address');
    work.textContent = 'Profil kerja ' + workRoles[role] + ' →';
    page.querySelector('.tc-profile-card').prepend(work);
  }
}
