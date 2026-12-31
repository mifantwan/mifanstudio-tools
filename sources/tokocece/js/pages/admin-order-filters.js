// The desktop toolbar and mobile drawer share the same controls and selection state.
export function bindOrderFilters(list, signal) {
  const trigger = list.querySelector('.tc-order-filter-trigger');
  const drawer = list.querySelector('.tc-order-filter-drawer');
  const host = drawer.querySelector('.tc-order-options');
  const fields = [...list.querySelectorAll('.tc-search-select')];
  const counter = trigger.querySelector('span');
  const results = drawer.querySelector('[data-show-results]');
  function restore() {
    if (!drawer.open) trigger.before(...fields);
  }
  trigger.addEventListener('click', () => host.append(...fields), { capture: true, signal });
  drawer.addEventListener('close', restore, { signal });
  const resize = new ResizeObserver(() => {
    if (drawer.open && !trigger.getClientRects().length) drawer.close();
  });
  resize.observe(list);
  resize.observe(trigger);
  signal.addEventListener(
    'abort',
    () => {
      resize.disconnect();
      if (drawer.open) drawer.close();
      restore();
    },
    { once: true },
  );
  return (criteria, count) => {
    const active = [
      criteria.filter,
      criteria.progress,
      list.querySelector('[data-sort]').selectedIndex !== 0,
    ].filter(Boolean).length;
    counter.hidden = !active;
    counter.textContent = String(active);
    trigger.setAttribute(
      'aria-label',
      active ? `Filter dan urutkan, ${active} aktif` : 'Filter dan urutkan',
    );
    results.textContent = `Lihat ${count} pesanan`;
  };
}
