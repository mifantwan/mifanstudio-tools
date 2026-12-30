import { pageWindow } from './page-window.js';
import { bindPagination } from './pagination.js';

// Build only the current page. Keep back-navigation state on the browser entry.
export function pagedResults(root, list, output, signal, noun) {
  const saved = history.state?.results || {};
  let entries = [],
    current = 1,
    criteria = {};
  const update = bindPagination(
    root.querySelector('.tc-pagination'),
    page => {
      paint(page);
      output.focus({ preventScroll: true });
      output.scrollIntoView({ block: 'center' });
    },
    signal,
  );
  function remember(anchor) {
    history.replaceState({ ...history.state, results: { ...criteria, page: current, anchor } }, '');
  }
  function paint(requested) {
    const slice = pageWindow(entries.length, requested, 20);
    current = slice.page;
    list.replaceChildren(...entries.slice(slice.start, slice.end).map(entry => entry.render()));
    update(slice);
    const prefix = slice.pages > 1 ? slice.start + 1 + '–' + slice.end + ' dari ' : '';
    output.textContent = prefix + entries.length + ' ' + noun;
    remember();
  }
  list.addEventListener(
    'click',
    event => {
      const link = event.target.closest('a');
      if (link) remember(link.href);
    },
    { signal },
  );
  function restore(anchor) {
    if (!anchor) return;
    requestAnimationFrame(() =>
      [...list.querySelectorAll('a')]
        .find(link => link.href === anchor)
        ?.scrollIntoView({ block: 'center' }),
    );
  }
  window.addEventListener(
    'pageshow',
    event => restore(event.persisted ? history.state?.results?.anchor : saved.anchor),
    { signal },
  );
  if (document.readyState === 'complete') restore(saved.anchor);
  return {
    saved,
    show(matches, filters, page = 1) {
      entries = matches;
      criteria = filters;
      paint(page);
    },
  };
}
