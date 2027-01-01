import { visibleOrder } from '../components/preview-staff.js';
import { bookingState, appointmentLabel, jakartaNow } from '../../administrator/booking.mjs';
import { workflows } from '../../administrator/order-actions.mjs';
import { orderStore } from './admin-order-state.js';
import { workState } from '../../administrator/order-work.mjs';
import { operatorRole as currentRole } from '../components/regional-directory.js';
import { bindReportPage } from './report-page.js';
import { bindPrint, bindBatch } from './admin-order-print.js';
import { bindOrderFilters } from './admin-order-filters.js';
import { bindStatusCarousel } from './status-carousel.js';
import { bindPagination } from '../components/pagination.js';
import { bindOrderActions, orderRow } from './admin-order-actions.js';
import { createJsonStorage } from '../components/storage.js';
import { pageWindow } from '../components/page-window.js';
import { readOrders } from '../components/order-store.js';
import {
  assignAgent,
  isExternalSellerRecord,
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';

const pageSize = 20;
function matchingRows(rows, { query, filter, progress, sort }) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = rows.filter(
    order =>
      (!filter ||
        (filter === 'service'
          ? order.type !== 'product'
          : [order.type, String(!!order.paid), order.source, order.venue].includes(filter))) &&
      (!progress || order.status === progress) &&
      terms.every(term => order.words.includes(term)),
  );
  if (sort === 'old') matches.reverse();
  if (sort === 'high' || sort === 'low')
    matches.sort((a, b) => (a.price + a.fee - b.price - b.fee) * (sort === 'high' ? -1 : 1));
  if (sort === 'schedule')
    matches.sort((a, b) => a.priority - b.priority || (a.slot || 'z').localeCompare(b.slot || 'z'));
  return matches;
}

export function bindOrders(root, signal) {
  const params = new URLSearchParams(location.search);
  const report = root.querySelector('[data-report-page]');
  if (report) return bindReportPage(report, signal);
  const openPrint = bindPrint(root, signal);
  const list = root.querySelector('[data-order-list]');
  if (!list) return bindOrderActions(root.querySelector('[data-order-detail]'), signal, openPrint);
  const find = s => list.querySelector(s);
  const items = find('ul');
  const role = currentRole() || 'administrator';

  const template = find('[data-order-template]');
  const records = new Map();
  let rows = [];
  let indexed = [];
  function loadRows() {
    const staticRows = JSON.parse(items.dataset.orderRecords);
    const staticIds = new Set(staticRows.map(r => r.id));
    const sessionRows = readOrders()
      .filter(o => !staticIds.has(o.id))
      .map(sessionOrderToAdminRecord)
      .filter(Boolean);
    rows = [...sessionRows, ...staticRows].filter(order => visibleOrder(role, order));
  }
  function refresh() {
    loadRows();
    const now = jakartaNow();
    indexed = rows.map(record => {
      const steps = record.sessionOrder
        ? sessionOrderWorkflowSteps(record.type, Boolean(record.paid), record.venue)
        : workflows[record.id] || [];
      const order = workState(record, orderStore(record, steps.length).read(), steps);
      Object.assign(order, bookingState(order, now));
      order.priority = order.sellerAlert
        ? -2
        : order.assigned
          ? -1
          : order.today
            ? 0
            : order.late
              ? 1
              : order.upcoming
                ? 2
                : order.unscheduled
                  ? 3
                  : order.report
                    ? 4
                    : order.active
                      ? 5
                      : 6;
      const agent = isExternalSellerRecord(order)
        ? assignAgent({ id: order.id, address: order.address, agentCode: order.agentCode })
        : null;
      order.agentSummary = agent ? `${agent.name} (${agent.code})` : '';
      records.set(order.id, order);
      order.words = [
        order.id,
        order.date,
        order.name,
        order.typeLabel,
        order.status,
        order.customer,
        order.sellerName,
        order.agentSummary,
        order.address,
        order.spec,
        order.tracking,
        order.carrier,
        order.task,
        order.source,
        order.slot,
        appointmentLabel(order.slot),
        order.paid ? 'Lunas' : 'Belum lunas',
      ]
        .join(' ')
        .toLowerCase();
      return order;
    });
  }
  loadRows();
  const search = find('input[type=search]');
  const filter = find('[data-filter]');
  const progress = find('[data-progress]');
  const sort = find('[data-sort]');
  const limited = role === 'agen' || role === 'mitra';
  if (limited) {
    find('h1').textContent =
      role === 'agen' ? 'Pesanan kerja · COD laptop' : 'Pesanan kerja · Layanan toko';
    find('[data-queue=ship]')?.remove();
    filter.querySelector('option[value="seller"]')?.parentElement?.remove();
    filter.querySelector('option[value="service"]')?.remove();
    const types = new Set(rows.map(row => row.type));
    const labels = new Set(rows.map(row => row.typeLabel));
    for (const option of [...filter.querySelectorAll('optgroup:first-of-type option')])
      if (!types.has(option.value)) option.remove();
    for (const option of progress.querySelectorAll('[data-types]'))
      if (!option.dataset.types.split('|').some(t => labels.has(t))) option.remove();
    for (const group of progress.querySelectorAll('optgroup'))
      if (!group.children.length) group.remove();
  }
  const selects = [filter, progress, sort];
  const reset = find('[data-reset]');
  const updateFilters = bindOrderFilters(list, signal);
  const updatePagination = bindPagination(find('.tc-pagination'), change, signal);
  const batch = bindBatch(list, openPrint, row => records.get(row.dataset.orderId), signal);
  if (role !== 'mitra' && role !== 'administrator') find('[data-queue=sellerAlert]')?.remove();
  const strip = find('.tc-work-queues');
  const queues = [...strip.querySelectorAll('[data-queue]')];
  bindStatusCarousel(strip, signal);
  const preferences = createJsonStorage(
    'tokocece.admin.orderList.v1.' + role,
    () => ({}),
    'sessionStorage',
    value => !!value && typeof value === 'object',
  );

  const requestedType = params.get('type');
  const venue = params.get('venue');
  const requestedQueue = params.get('queue');
  const saved = queues.some(button => button.dataset.queue === requestedQueue)
    ? { queue: requestedQueue }
    : requestedType === 'service' && [...filter.options].some(o => o.value === 'service')
      ? { filter: 'service' }
      : ['inspection', 'purchase', 'sourcing'].includes(requestedType) &&
          rows.some(row => row.type === requestedType)
        ? {
            filter:
              requestedType === 'inspection' &&
              rows.some(row => row.venue === venue) &&
              [...filter.options].some(option => option.value === venue)
                ? venue
                : requestedType,
          }
        : preferences.read();
  if (params.has('queue') || params.has('type') || params.has('view'))
    history.replaceState(history.state, '', location.pathname);
  let current = saved.page;
  let queue = queues.some(button => button.dataset.queue === saved.queue)
    ? saved.queue
    : queues[0].dataset.queue;
  for (const button of queues)
    button.addEventListener(
      'click',
      () => {
        queue = button.dataset.queue;
        change();
        button.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'instant' });
      },
      { signal },
    );
  search.value = saved.query ?? '';
  filter.value = saved.filter ?? '';
  progress.value = saved.progress ?? '';
  sort.value = saved.sort ?? sort.options[0].value;
  for (const field of selects) {
    if (field.selectedIndex < 0) field.selectedIndex = 0;
  }

  function render(requested) {
    const criteria = {
      query: search.value,
      filter: filter.value,
      progress: progress.value,
      sort: sort.value,
    };
    const filtered = matchingRows(indexed, criteria);
    for (const button of queues) {
      const key = button.dataset.queue;
      button.setAttribute('aria-pressed', String(key === queue));
      button.querySelector('span').textContent = filtered.filter(row => row[key]).length;
    }
    const matches = filtered.filter(row => row[queue]);
    const { start, end, page, pages } = pageWindow(matches.length, requested, pageSize);
    current = page;
    preferences.write({ ...criteria, queue, page });
    items.replaceChildren(...matches.slice(start, end).map(order => orderRow(template, order)));
    batch();
    find('output').textContent =
      pages > 1
        ? `${start + 1}–${end} dari ${matches.length} pesanan`
        : `${matches.length} pesanan`;
    find('[data-empty]').hidden = matches.length > 0;
    reset.hidden =
      queue === queues[0].dataset.queue &&
      !search.value &&
      !filter.value &&
      !progress.value &&
      sort.selectedIndex === 0;
    updatePagination({ page, pages });
    updateFilters(criteria, matches.length);
  }

  function change(page = 1) {
    render(page);
    const top = list.getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top, behavior: 'instant' });
  }
  function restore() {
    refresh();
    render(current);
    const anchor = history.state?.orderAnchor;
    if (anchor)
      requestAnimationFrame(() =>
        [...items.children]
          .find(row => row.dataset.orderId === anchor)
          ?.scrollIntoView({ block: 'center' }),
      );
    const selected = strip.querySelector('[aria-pressed=true]');
    strip.scrollLeft = Math.max(
      0,
      selected.offsetLeft - queues[0].offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2,
    );
  }
  items.addEventListener(
    'click',
    event => {
      const row = event.target.closest('a')?.closest('li');
      if (row) history.replaceState({ ...history.state, orderAnchor: row.dataset.orderId }, '');
    },
    { signal },
  );
  search.addEventListener('input', () => change(), { signal });
  for (const field of selects) field.addEventListener('change', () => change(), { signal });
  function clearOptions() {
    for (const field of selects) {
      field.selectedIndex = 0;
      field.dispatchEvent(new Event('change'));
    }
  }
  find('[data-clear-options]').addEventListener('click', clearOptions, { signal });
  find('[data-empty] button').addEventListener('click', () => reset.click(), { signal });
  reset.addEventListener(
    'click',
    () => {
      queue = queues[0].dataset.queue;
      search.value = '';
      clearOptions();
      search.focus({ preventScroll: true });
    },
    { signal },
  );
  window.addEventListener(
    'pageshow',
    event => {
      if (event.persisted) restore();
    },
    { signal },
  );
  restore();
}
