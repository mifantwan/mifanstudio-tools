import { amount, bindAmounts } from '../components/amount.js';
import { feedback, focusInvalid } from '../components/feedback.js';

const mounted = new WeakSet();

export default function initCatalog(root = document) {
  const catalog = root.querySelector('.tc-catalog');
  if (!catalog || mounted.has(catalog)) return () => {};
  mounted.add(catalog);
  const doc = root.ownerDocument || root;
  const find = selector => catalog.querySelector(selector);
  const grid = find('.tc-product-grid');
  const menu = [...catalog.querySelectorAll('[data-category]')];
  const categories = new Map(menu.map(link => [link.dataset.category, link]));
  const requested = new URLSearchParams(location.search).get('kategori');
  const current =
    catalog.dataset.default === 'all' && categories.has(requested)
      ? requested
      : catalog.dataset.default;
  const active = categories.get(current);
  active.setAttribute('aria-current', 'page');
  const crumb = find('[data-current-category]');
  if (crumb && current !== 'all') crumb.textContent = active.textContent.trim();
  const nav = find('.tc-category-list');
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  const { view } = catalog.dataset;
  const heading = find('h1');
  const baseTitle =
    view === 'promo'
      ? 'Promo pilihan'
      : view === 'search'
        ? 'Hasil pencarian'
        : active.textContent.trim();
  const scoped = view === 'promo' || view === 'search';

  const search = find('.tc-catalog-search');
  search.elements.q.value = new URLSearchParams(location.search).get('q') || '';
  const filters = find('.tc-filters');
  const sort = find('select');
  const rail = find('.tc-filter-rail');
  const drawer = find('#catalog-filters');
  const mobile = matchMedia('(max-width: 46.25rem)');
  const events = new AbortController();
  const on = (el, type, handler) => el.addEventListener(type, handler, { signal: events.signal });
  const normalize = value => value.toLowerCase().replace(/\s+/g, '');
  const original = [...grid.children];
  const products = original
    .map(el => {
      const { kind, brand, price, part } = el.dataset;
      const name = el.querySelector('h3').textContent;
      const spec = el.querySelector('small').textContent;
      const category = categories.get(kind).textContent;
      const status = el.querySelector('.status')?.textContent;
      return {
        el,
        name,
        brand,
        kind,
        category,
        status,
        part,
        price: Number(price),
        ram: spec.match(/^\d+ GB/)?.[0],
        socket: spec.split(' · ')[0],
        keywords: normalize([name, spec, category, brand].join(' ')),
      };
    })
    .filter(p => current === 'all' || (current === 'komponen-pc' ? p.part : p.kind === current));

  function facet(key, title) {
    const values = [...new Set(products.map(p => p[key]).filter(Boolean))];
    if (values.length < 2) return;
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    summary.append(title, document.createElement('span'));
    group.append(summary);
    for (const value of values.sort((a, b) => a.localeCompare(b, 'id', { numeric: true }))) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = key;
      input.value = value;
      label.append(input, value);
      group.append(label);
    }
    find('[data-facets]').append(group);
  }
  if (current === 'komponen-pc') facet('category', 'Jenis komponen');
  if (['laptop', 'komputer', 'ram', 'kartu-grafis'].includes(current))
    facet('ram', current === 'kartu-grafis' ? 'Memori grafis' : 'Kapasitas RAM');
  if (current === 'prosesor') facet('socket', 'Soket');
  if (current === 'ssd-hdd') facet('socket', 'Kapasitas');
  facet('brand', 'Merek');
  facet('status', 'Label produk');

  const batchSize = 20;
  const more = find('.tc-load-more');
  const status = find('[role="status"]');
  let results = [];

  function appendBatch(focusFirst = false) {
    const start = grid.childElementCount;
    const batch = results.slice(start, start + batchSize);
    grid.append(...batch.map(product => product.el));
    const shown = grid.childElementCount;
    more.hidden = shown >= results.length;
    status.textContent =
      (shown < results.length ? shown + ' dari ' : '') + results.length + ' produk';
    if (focusFirst && batch.length) {
      batch[0].el.querySelector('.tc-product-link, a, button')?.focus({ preventScroll: true });
    }
  }
  on(more, 'click', () => appendBatch(true));

  bindAmounts(filters, events.signal);
  const minimum = filters.elements.min;
  const maximum = filters.elements.max;
  function range(showErrors = false) {
    const low = amount(minimum.value);
    const high = amount(maximum.value);
    const errors = [
      [minimum, Number.isNaN(low) ? 'Masukkan harga dalam angka.' : ''],
      [
        maximum,
        Number.isNaN(high)
          ? 'Masukkan harga dalam angka.'
          : high !== null && low > high
            ? 'Harga maksimum tidak boleh di bawah minimum.'
            : '',
      ],
    ];
    for (const [field, error] of errors) {
      if (showErrors || !error) feedback(field, error);
    }
    return {
      low: low ?? 0,
      high: high ?? Infinity,
      invalid: errors.find(([, message]) => message)?.[0],
    };
  }
  for (const input of [minimum, maximum]) on(input, 'blur', () => range(true));

  function render() {
    const query = search.elements.q.value.trim();
    heading.textContent =
      baseTitle +
      (scoped && current !== 'all' ? ' · ' + active.textContent.trim() : '') +
      (view === 'search' && query ? ' “' + query + '”' : '');
    doc.title = heading.textContent + ' · Toko Cece';
    const basePath = location.pathname.split('/').pop() || './';
    if (scoped)
      for (const link of menu) {
        const params = new URLSearchParams();
        if (link.dataset.category !== 'all') params.set('kategori', link.dataset.category);
        if (query) params.set('q', query);
        link.href = basePath + (params.size ? '?' + params : '');
      }
    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (url.search !== location.search) history.replaceState(history.state, '', url);
    const { low, high, invalid } = range();
    // Keep search and other filters responsive while a price is being corrected.
    const data = new FormData(filters);
    for (const group of filters.querySelectorAll('details')) {
      const selected = group.querySelectorAll(
        'input:checked, input[data-amount]:not(:placeholder-shown)',
      ).length;
      group.querySelector('summary span').textContent = selected ? '(' + selected + ')' : '';
    }
    const terms = search.elements.q.value.toLowerCase().trim().split(/\s+/);
    const keys = [...new Set([...data.keys()].filter(key => !['min', 'max'].includes(key)))];
    results = products.filter(
      p =>
        (invalid || (p.price >= low && p.price <= high)) &&
        terms.every(term => p.keywords.includes(term)) &&
        keys.every(key => data.getAll(key).includes(p[key])),
    );
    if (sort.value === 'name') results.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    if (sort.value === 'low') results.sort((a, b) => a.price - b.price);
    if (sort.value === 'high') results.sort((a, b) => b.price - a.price);
    grid.replaceChildren();
    appendBatch();
    if (invalid) status.textContent += ' · Rentang harga belum diterapkan';
    find('.tc-filter-apply').textContent = invalid
      ? 'Periksa harga'
      : 'Lihat ' + results.length + ' produk';
    const count = [...data.values()].filter(Boolean).length;
    find('.tc-open-filters').textContent = count ? 'Filter (' + count + ')' : 'Filter';
    find('.tc-no-results').hidden = results.length > 0;
  }

  function placeFilters() {
    if (!mobile.matches) drawer.close();
    (mobile.matches ? find('.tc-filter-drawer .tc-mobile-body') : rail).append(filters);
  }
  function showResults() {
    if (drawer.open) drawer.close();
    if (
      find('.tc-results').getBoundingClientRect().top <
      find('.tc-catalog-tools').getBoundingClientRect().bottom
    )
      find('.tc-results').scrollIntoView({ behavior: 'instant' });
  }
  on(mobile, 'change', placeFilters);
  on(search, 'submit', event => {
    event.preventDefault();
    render();
    showResults();
  });
  on(search, 'input', () => {
    render();
    showResults();
  });
  on(filters, 'input', () => {
    render();
  });
  on(filters, 'reset', () =>
    requestAnimationFrame(() => {
      if (!events.signal.aborted) render();
    }),
  );
  on(filters, 'submit', event => {
    event.preventDefault();
    const { invalid } = range(true);
    if (invalid) {
      focusInvalid(invalid);
      return;
    }
    render();
    showResults();
  });
  on(sort, 'change', render);
  on(find('.tc-no-results button'), 'click', () => {
    search.reset();
    filters.reset();
  });
  placeFilters();
  render();
  return () => {
    events.abort();
    drawer.close();
    rail.append(filters);
    find('[data-facets]').replaceChildren();
    more.hidden = true;
    status.textContent = original.length + ' produk';
    grid.replaceChildren(...original);
    mounted.delete(catalog);
  };
}
