// Filter the server-rendered examples and any orders added in this session.
export function bindOrderSearch(history, rows) {
  const filters = history.querySelector('[data-order-tools]');
  const search = filters.querySelector('input');
  const buttons = filters.querySelectorAll('[data-order-filter]');
  const empty = history.querySelector('[data-order-empty]');
  const count = filters.querySelector('output');
  const entries = rows.map(row => ({
    row,
    kinds: row.dataset.kind.split(' '),
    text: [
      row.dataset.query,
      row.querySelector('[data-order-name]').textContent,
      row.querySelector('[data-order-id]').textContent,
    ]
      .join(' ')
      .toLowerCase(),
  }));
  filters.querySelector('[data-order-filter="cancelled"]').hidden = !entries.some(entry =>
    entry.kinds.includes('cancelled'),
  );
  filters.hidden = false;
  let selected = 'all';
  function filter() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let matches = 0;
    for (const { row, kinds, text } of entries) {
      row.hidden =
        (selected !== 'all' && !kinds.includes(selected)) ||
        !terms.every(term => text.includes(term));
      if (!row.hidden) matches++;
    }
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.orderFilter === selected));
    empty.hidden = matches > 0;
    count.textContent = matches ? matches + ' pesanan' : 'Tidak ada pesanan yang cocok.';
  }
  const events = new AbortController();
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
  search.addEventListener('input', filter, { signal: events.signal });
  for (const button of buttons)
    button.addEventListener(
      'click',
      () => {
        selected = button.dataset.orderFilter;
        filter();
      },
      { signal: events.signal },
    );
  filter();
  return () => events.abort();
}
