import { escapeHtml } from './format.mjs';

// The owning page supplies its filters, result updates and navigation.
export function searchField(label, placeholder = label + '…') {
  return `<label class="tc-search-field"><img class="tc-icon" src="../../assets/images/icons/search.svg" alt=""><input type="search" enterkeyhint="search" aria-label="${escapeHtml(label)}" placeholder="${escapeHtml(placeholder)}"></label>`;
}
