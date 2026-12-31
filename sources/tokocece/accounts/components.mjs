import { escapeHtml } from '../ssr/format.mjs';

export const page = path => '../pages/' + path;
export const account = path => page('accounts/' + path + '.html');
export const link = (path, label, style = '') =>
  `<a href="${account(path)}"${style ? ` class="${style}"` : ''}>${label}</a>`;

export function field(
  id,
  label,
  {
    type = 'text',
    fill = 'off',
    hint = '',
    placeholder = '',
    value = '',
    attrs = '',
    rows = 0,
  } = {},
) {
  const secret = type === 'password';
  const help = hint ? `<small id="${id}-hint">${hint}</small>` : '';
  const described = (hint ? id + '-hint ' : '') + id + '-error';
  const control = rows
    ? `<textarea id="${id}" rows="${rows}" autocomplete="${fill}" required data-error="${id}-error" aria-describedby="${described}"${placeholder ? ` placeholder="${escapeHtml(placeholder)}"` : ''}${attrs ? ' ' + attrs : ''}>${escapeHtml(value)}</textarea>`
    : `<input id="${id}" type="${type}" autocomplete="${fill}" required data-error="${id}-error" aria-describedby="${described}"${value ? ` value="${escapeHtml(value)}"` : ''}${placeholder ? ` placeholder="${escapeHtml(placeholder)}"` : ''} ${attrs}>`;
  return `<div class="tc-field-stack">
    <label for="${id}">${label}</label>
    <div class="tc-account-input">
      ${control}
      ${secret ? `<button type="button" data-reveal aria-controls="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false" hidden>Lihat</button>` : ''}
    </div>
    ${help}<span class="tc-field-error" id="${id}-error" aria-live="polite"></span>
  </div>`;
}
export const email = (value = '') =>
  field('account-email', 'Email', {
    type: 'email',
    fill: 'email',
    placeholder: 'nama@contoh.com',
    value,
    attrs: 'autocapitalize="none" spellcheck="false"',
  });
export const password = (fresh = false) =>
  field(fresh ? 'new-password' : 'current-password', fresh ? 'Kata sandi baru' : 'Kata sandi', {
    type: 'password',
    fill: fresh ? 'new-password' : 'current-password',
    hint: fresh ? 'Gunakan minimal 8 karakter.' : '',
    attrs: fresh ? 'minlength="8"' : '',
  });
export const confirmPassword = () =>
  field('confirm-password', 'Konfirmasi kata sandi baru', {
    type: 'password',
    fill: 'new-password',
    attrs: 'minlength="8"',
  });
export const code = () =>
  field('account-code', 'Kode verifikasi', {
    fill: 'one-time-code',
    placeholder: '000000',
    attrs: 'inputmode="numeric" pattern="[0-9]{6}" data-code',
  });
export function consent(id, text) {
  return `<div class="tc-field-stack"><label class="tc-account-check"><input type="checkbox" id="${id}" required data-error="${id}-error" aria-describedby="${id}-error"><span>${text}</span></label>
  <span class="tc-field-error" id="${id}-error" aria-live="polite"></span></div>`;
}

export const submitIconImg = (iconName, prefix = '../../assets/') =>
  `<img class="tc-icon" width="18" height="18" alt="" src="${prefix}images/icons/${iconName}.svg">`;

// Navigation only. Unnamed controls keep form values out of the destination URL.
export function form(
  target,
  content,
  label,
  { cancel, danger = false, icon = danger ? 'shield' : 'arrow' } = {},
) {
  return `<form class="tc-account-form" data-account-form action="${account(target)}">
    ${content}
    <div class="tc-account-actions">
      ${cancel ? link(cancel, 'Batal', 'tc-button tc-button--outline') : ''}
      <button type="submit" class="tc-button ${danger ? 'tc-account-danger' : 'tc-button--primary'}">${submitIconImg(icon)}<span>${label}</span></button>
    </div>
  </form>`;
}
export function row(href, icon, title, description, { role = '', active = false } = {}) {
  return `<a class="tc-account-row" href="${href}"${role ? ` data-role-option="${role}"` : ''}${active ? ' aria-current="true"' : ''}>
    <img class="tc-icon" src="../../assets/images/icons/${icon}.svg" alt="">
    <span><strong>${title}</strong><small>${description}</small></span>
    ${role ? `<span class="tc-badge tc-badge--info" data-role-active${active ? '' : ' hidden'}>Aktif</span>` : ''}
    <span aria-hidden="true">›</span>
  </a>`;
}
