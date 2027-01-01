import { pagedResults } from '../components/paged-results.js';
// Filter the server-rendered examples and any orders added in this session.
export function bindOrderSearch(history, entries) {
  const filters = history.querySelector('[data-order-tools]');
  const search = filters.querySelector('input');
  const buttons = filters.querySelectorAll('[data-order-filter]');
  const empty = history.querySelector('[data-order-empty]');
  const count = filters.querySelector('output');
  const events = new AbortController();
  const pages = pagedResults(
    history,
    history.querySelector('[data-order-rows]'),
    count,
    events.signal,
    'pesanan',
  );
  search.value = pages.saved.query || '';
  filters.querySelector('[data-order-filter="cancelled"]').hidden = !entries.some(entry =>
    entry.kinds.includes('cancelled'),
  );
  filters.hidden = false;
  const initial = pages.saved.selected || new URLSearchParams(location.search).get('filter');
  let selected = [...buttons].some(
    button => !button.hidden && button.dataset.orderFilter === initial,
  )
    ? initial
    : 'all';
  function filter(page = 1) {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const matches = entries.filter(
      ({ kinds, text }) =>
        (selected === 'all' || kinds.includes(selected)) &&
        terms.every(term => text.includes(term)),
    );
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.orderFilter === selected));
    empty.hidden = matches.length > 0;
    pages.show(matches, { selected, query: search.value }, page);
  }
  empty.querySelector('[data-reset-orders]').addEventListener(
    'click',
    () => {
      selected = 'all';
      search.value = '';
      filter();
      search.focus({ preventScroll: true });
    },
    { signal: events.signal },
  );
  search.addEventListener('input', () => filter(), { signal: events.signal });
  for (const button of buttons)
    button.addEventListener(
      'click',
      () => {
        selected = button.dataset.orderFilter;
        filter();
      },
      { signal: events.signal },
    );
  filter(pages.saved.page);
  return () => events.abort();
}
