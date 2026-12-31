import { escapeHtml } from './format.mjs';

export function floatingPagination(label, { jump = false } = {}) {
  return `<nav hidden class="tc-pagination tc-pagination--floating" aria-label="${escapeHtml(label)}">
    <button class="tc-button tc-button--outline" type="button" data-prev aria-label="Halaman sebelumnya">‹</button>
    <label class="tc-page-position">${jump ? '<input type="number" inputmode="numeric" enterkeyhint="go" min="1" aria-current="page" aria-label="Ke halaman" title="Ketik nomor halaman" data-page-jump>' : ''}<span data-page-count></span></label>
    <button class="tc-button tc-button--outline" type="button" data-next aria-label="Halaman berikutnya">›</button>
  </nav>`;
}
