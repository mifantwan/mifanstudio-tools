import { escapeHtml } from './format.mjs';

export function closeButton(label = 'Tutup') {
  return `<button type="button" class="tc-close" data-dialog-close aria-label="${escapeHtml(label)}">×</button>`;
}

export function dialogHeading(id, title, label) {
  return `<div class="tc-dialog-top"><h2 id="${escapeHtml(id)}" tabindex="-1">${escapeHtml(title)}</h2>${closeButton(label)}</div>`;
}
