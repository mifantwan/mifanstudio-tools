import { bindStatusCarousel } from './status-carousel.js';
import { itemMedia } from '../components/item-media.js';
import { mountProof, payoutKey } from '../components/payment-proof.js';
import { pageWindow } from '../components/page-window.js';
import { bindPagination } from '../components/pagination.js';
import { formatRupiah as money } from '../components/amount.js';

const labels = {
  all: 'Semua',
  waiting: 'Menunggu cair',
  draft: 'Belum dilaporkan',
  received: 'Diterima',
  product: 'Produk',
  service: 'Layanan',
  'product service': 'Produk & layanan',
};
const compare = {
  new: (a, b) => b.date.localeCompare(a.date),
  old: (a, b) => a.date.localeCompare(b.date),
  high: (a, b) => b.amount - a.amount,
  low: (a, b) => a.amount - b.amount,
};
const number = new Intl.NumberFormat('id-ID');
const date = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function paymentResults(root, shopping, load, signal, key) {
  const find = selector => root.querySelector(selector);
  const on = (el, type, handler) => el.addEventListener(type, handler, { signal });
  const search = find('[type=search]'),
    from = find('[data-from]'),
    to = find('[data-to]');
  const sort = find('#payment-sort'),
    kinds = find('[data-money-kinds]');
  const list = find('[data-money-list]'),
    output = find('[data-money-count]');
  const template = find('template').content.firstElementChild;
  const keys = shopping ? ['all', 'product', 'service'] : ['all', 'waiting', 'draft', 'received'];

  kinds.replaceChildren();
  const expand = find('[data-money-expand]');
  on(expand, 'click', () =>
    expand.setAttribute('aria-expanded', String(expand.getAttribute('aria-expanded') !== 'true')),
  );
  const saved = history.state?.ledger;
  const state = saved?.key === key ? saved : {};
  let kind = keys.includes(state.kind) ? state.kind : 'all';
  let source = [],
    rows = [],
    page = state.page || 1;
  search.value = state.query || '';
  from.value = state.from || '';
  to.value = state.to || '';
  sort.value = state.sort || 'new';
  if (from.value || to.value || sort.value !== 'new') expand.setAttribute('aria-expanded', 'true');
  const controls = keys.map(value => {
    const button = document.createElement('button');
    button.type = 'button';
    const count = document.createElement('span');
    button.append(labels[value], count);
    kinds.append(button);
    on(button, 'click', () => {
      kind = value;
      filter();
    });
    return { value, button, count };
  });
  const pagination = bindPagination(
    find('.tc-pagination'),
    next => {
      page = next;
      paint();
      output.focus({ preventScroll: true });
      output.scrollIntoView({ block: 'start' });
    },
    signal,
  );
  // Keep private search terms out of URLs and restore only this role and report.
  function remember(anchor) {
    history.replaceState(
      {
        ...history.state,
        ledger: {
          key,
          kind,
          page,
          query: search.value,
          from: from.value,
          to: to.value,
          sort: sort.value,
          anchor,
        },
      },
      '',
    );
  }
  function paint() {
    const slice = pageWindow(rows.length, page, 20);
    page = slice.page;
    pagination(slice);
    remember();
    const total = number.format(rows.length);
    output.textContent = rows.length
      ? (slice.pages > 1
          ? number.format(slice.start + 1) + '–' + number.format(slice.end) + ' dari '
          : '') +
        total +
        ' transaksi · Total dan CSV sesuai filter'
      : 'Tidak ada transaksi yang cocok. Coba ubah filter.';
    const fragment = document.createDocumentFragment();
    for (const row of rows.slice(slice.start, slice.end)) {
      const item = template.cloneNode(true);
      item.dataset.transaction = row.id;
      const link = item.querySelector('a');
      link.href = row.url;
      item.querySelector('strong').textContent = row.name;
      item.querySelector('small').textContent = [
        row.id,
        date.format(new Date(row.date)),
        row.detail,
      ]
        .filter(Boolean)
        .join(' · ');
      if (root.closest('[data-regional], .tc-admin:has([data-with-mitra])')) {
        const info = link.firstElementChild;
        const description = document.createElement('span');
        description.append(...info.childNodes);
        info.classList.add('tc-payment-item');
        const service =
          row.kind === 'product' ? null : row.icon === 'search' ? 'titip-cari' : 'inspeksi';
        info.append(itemMedia(row.line || { service }), description);
      }
      const badge = item.querySelector('.tc-badge');
      badge.textContent = labels[row.kind];
      badge.classList.add(
        'tc-badge--' + (row.received ? 'success' : row.canRecord ? 'warning' : 'info'),
      );
      item.querySelector('b').textContent =
        (shopping ? '− ' : row.received ? '+ ' : 'Est. ') + money(row.amount);
      const receive = item.querySelector('[data-receive]');
      receive.hidden = !row.canRecord;
      receive.dataset.receive = row.id;
      receive.setAttribute('aria-label', 'Catat penerimaan ' + row.id);
      fragment.append(item);
      if (!shopping && row.received) {
        const details = document.createElement('details');
        details.innerHTML = '<summary>Bukti penerimaan · DOKU (simulasi)</summary>';
        mountProof(details, {
          key: payoutKey(row.role, row.id),
          type: 'income',
          role: row.role,
          id: row.id,
          amount: money(row.amount),
          method: row.destination || 'Transfer bank · Bank Contoh · ' + row.detail,
        });
        fragment.append(details);
      }
    }
    list.replaceChildren(fragment);
  }
  function filter(requested = 1) {
    page = requested;
    const active = Number(!!(from.value || to.value)) + Number(sort.value !== 'new');
    expand.textContent = active ? 'Filter (' + active + ')' : 'Filter';
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    const counts = { all: 0, waiting: 0, draft: 0, received: 0, product: 0, service: 0 };
    let received = 0,
      outstanding = 0;
    rows = source.filter(row => {
      if (
        (from.value && row.date < from.value) ||
        (to.value && row.date > to.value) ||
        !terms.every(term => row.query.includes(term))
      )
        return false;
      counts.all++;
      for (const value of row.categories) counts[value]++;
      if (kind !== 'all' && !row.categories.includes(kind)) return false;
      if (row.received) received += row.amount;
      else outstanding += row.amount;
      return true;
    });
    for (const { value, button, count } of controls) {
      button.setAttribute('aria-pressed', String(kind === value));
      count.textContent = number.format(counts[value]);
    }
    find('[data-income] strong').textContent = money(received);
    find('[data-estimate] strong').textContent = money(outstanding);
    find('[data-expense] strong').textContent = money(received + outstanding);
    find('[data-export]').disabled = !rows.length;
    paint();
  }
  function reload() {
    source = load()
      .map(row => ({
        ...row,
        categories: row.kind.split(' '),
        query: [row.id, row.name, row.note, row.amount, money(row.amount), labels[row.kind]]
          .join(' ')
          .toLowerCase(),
      }))
      .sort(compare[sort.value]);
    filter(page);
  }
  on(search, 'input', () => filter());
  let range = from.value + '|' + to.value;
  function changeRange() {
    const next = from.value + '|' + to.value;
    if (range === next) return;
    range = next;
    filter();
  }
  for (const field of [from, to]) on(field, 'change', changeRange);
  on(sort, 'change', () => {
    source.sort(compare[sort.value]);
    filter();
  });
  on(list, 'click', event => {
    const link = event.target.closest('a');
    if (link) remember(link.closest('[data-transaction]').dataset.transaction);
  });
  function restore(id) {
    if (!id) return;
    const row = [...list.children].find(el => el.dataset.transaction === id);
    (row || output).scrollIntoView({ block: 'center' });
  }
  on(window, 'pageshow', event => {
    const anchor = event.persisted ? history.state?.ledger?.anchor : state.anchor;
    if (event.persisted) reload();
    requestAnimationFrame(() => restore(anchor));
  });
  reload();
  bindStatusCarousel(kinds, signal);
  if (document.readyState === 'complete') requestAnimationFrame(() => restore(state.anchor));
  return {
    reload,
    rows: () => rows,
    reset() {
      range = '|';
      kind = 'all';
      sort.value = 'new';
      sort.dispatchEvent(new Event('change'));
    },
  };
}
