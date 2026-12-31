import { bindRegionReview } from './admin-regions.js';
import { bindApplicationReview } from './admin-applications.js';
import { bindDeletionReview } from './admin-deletions.js';
import { pagedResults } from '../components/paged-results.js';

export function bindDirectory(root, button, signal) {
  const config = JSON.parse(root.dataset.directoryConfig || '{}');
  const group = button.hasAttribute('data-overview') ? '' : button.getAttribute('aria-label');
  const input = root.querySelector('input[type=search]');
  const rows = [...root.querySelectorAll('.tc-work-link')];
  const empty = root.querySelector('[data-empty]');
  const title = root.querySelector('h1');
  const emptyMessage = (group && config.emptyGroups?.[group]) || '';

  root.querySelector('[data-directory-title]').textContent =
    (group && config.groupTitles?.[group]) || config.listTitle || '';
  if (group) title.textContent = button.dataset.heading;
  if (config.note) root.querySelector('[data-directory-note]').textContent = config.note;

  const pages = pagedResults(
    root,
    root.querySelector('.tc-work-list'),
    root.querySelector('output'),
    signal,
    'hasil',
  );
  if (input) input.value = pages.saved.query || '';

  const detailAttr = group ? 'detail' + group : '';
  const entries = emptyMessage
    ? []
    : rows
        .filter(row => !group || !row.dataset.group || row.dataset.group === group)
        .map(row => {
          const detailText =
            (detailAttr && row.dataset[detailAttr]) || row.dataset.detailDefault || '';
          if (detailText) row.querySelector('small').textContent = detailText;
          return { text: row.textContent.toLowerCase(), render: () => row };
        });

  function render(page = 1) {
    const query = input?.value.trim().toLowerCase() || '';
    const matches = entries.filter(entry => entry.text.includes(query));
    pages.show(matches, { query }, page);
    empty.hidden = matches.length > 0;
    empty.textContent = emptyMessage || 'Tidak ada hasil. Coba kata kunci lain.';
  }

  if (input) {
    input.closest('label').hidden = Boolean(emptyMessage);
    input.addEventListener('input', () => render(), { signal });
  }
  render(pages.saved.page);
  if (root.dataset.directoryAdmin === 'network') {
    if (!group || ['Agen', 'Mitra'].includes(group))
      bindRegionReview(root, group.toLowerCase(), signal);
    bindDeletionReview(root, group.toLowerCase(), signal);
    bindApplicationReview(root, group.toLowerCase(), signal);
  }
}
