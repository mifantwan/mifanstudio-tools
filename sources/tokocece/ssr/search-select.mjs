import { escapeHtml } from './format.mjs';

// Keep a usable native select and a single source of submitted values.
export function searchSelect({
  id,
  label,
  placeholder,
  select,
  choiceOnly = false,
  assetsPrefix = '../../assets/',
}) {
  return `<div class="tc-search-select"${choiceOnly ? ' data-choice-only' : ''}>
    <label id="${id}-label" for="${id}">${escapeHtml(label)}</label>
    ${select}
    <div class="tc-search-select-control" hidden>
      <div class="tc-search-field">
        ${choiceOnly ? '' : `<img class="tc-icon" src="${assetsPrefix}images/icons/search.svg" alt="">`}
        <input id="${id}-query" type="text" role="combobox" aria-autocomplete="${choiceOnly ? 'none' : 'list'}"${choiceOnly ? ` readonly data-error="${id}-error"` : ''} aria-expanded="false" aria-controls="${id}-options" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="${escapeHtml(placeholder)}">
        <button type="button" aria-label="Hapus pilihan ${escapeHtml(label.toLowerCase())}" hidden>×</button>
      </div>
      <div class="tc-search-select-popup" hidden>
        <div id="${id}-options" role="listbox" aria-labelledby="${id}-label"></div>
        <small role="status"></small>
      </div>
    </div>
    <span id="${id}-error" class="tc-field-error" aria-live="polite"></span>
  </div>`;
}
