import { selection, setSelection, limit } from '../components/product-lists.js';
import { formatRupiah } from '../components/amount.js';

const mounted = new WeakSet();

function bindCompare(page, items, on, root, doc) {
  const kind = page.querySelector('[data-kind-select]');
  const differences = page.querySelector('[data-differences]');
  const head = page.querySelector('thead');
  const body = page.querySelector('tbody');
  const add = page.querySelector('[data-add-product]');
  const productRoute = page.dataset.productRoute || 'products/';
  let selected;

  function rows() {
    const keys = new Set(selected.flatMap(p => Object.keys(p.specs)));
    keys.delete('Model');
    const fields = [
      ['Harga', p => formatRupiah(p.price)],
      ...Array.from(keys, k => [k, p => p.specs[k] || '—']),
    ];
    body.replaceChildren();
    for (const [label, value] of fields) {
      const values = selected.map(value);
      if (differences.checked && new Set(values).size === 1) continue;
      const row = body.insertRow();
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = label;
      row.append(th);
      for (const text of values) row.insertCell().textContent = text;
    }
    const actions = body.insertRow();
    const actionHead = document.createElement('th');
    actionHead.scope = 'row';
    const actionSr = document.createElement('span');
    actionSr.className = 'tc-sr-only';
    actionSr.textContent = 'Tindakan';
    actionHead.append(actionSr);
    actions.append(actionHead);
    for (const product of selected) {
      const a = document.createElement('a');
      a.href = productRoute + product.slug + '.html';
      a.textContent = 'Lihat produk →';
      a.setAttribute('aria-label', 'Lihat ' + product.title);
      actions.insertCell().append(a);
    }
    page.querySelector('[role=status]').textContent = !selected.length
      ? 'Pilih dua produk untuk mulai membandingkan.'
      : selected.length === 1
        ? 'Tambahkan satu produk lagi untuk membandingkan.'
        : body.rows.length === 1
          ? 'Spesifikasi yang tersedia sama.'
          : '';
  }

  function selectors() {
    head.replaceChildren();
    const row = head.insertRow();
    const corner = document.createElement('th');
    corner.scope = 'col';
    corner.textContent = 'Spesifikasi';
    row.append(corner);
    for (const [i, item] of selected.entries()) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      const select = document.createElement('select');
      select.className = 'tc-select';
      select.setAttribute('aria-label', 'Produk ' + (i + 1));
      for (const p of items) select.add(new Option(p.title, p.slug, false, p === item));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.remove = item.slug;
      remove.textContent = 'Hapus';
      remove.setAttribute('aria-label', 'Hapus ' + item.title + ' dari perbandingan');
      if (page.closest('[data-buyer-view]')) {
        const slot = document.createElement('span');
        slot.className = 'tc-product-placeholder tc-compare-slot';
        slot.setAttribute('aria-hidden', 'true');
        cell.append(slot);
      }
      cell.append(select, remove);
      row.append(cell);
    }
    rows();
  }

  function options() {
    const group = items.filter(
      p => (!kind.value || p.category === kind.value) && !selected.includes(p),
    );
    const full = selected.length >= limit;
    add.replaceChildren(
      new Option(
        full ? 'Maksimal 3 produk' : group.length ? 'Pilih produk' : 'Tidak ada pilihan',
        '',
      ),
    );
    for (const p of group) add.add(new Option(p.title, p.slug));
    add.disabled = full || !group.length;
  }

  function render() {
    selected = selection('compare')
      .map(id => items.find(p => p.slug === id))
      .filter(Boolean);
    page.querySelector('.tc-comparison').hidden = !selected.length;
    differences.disabled = selected.length < 2;
    if (differences.disabled) differences.checked = false;
    options();
    selectors();
  }

  on(head, 'change', e => {
    const i = e.target.parentElement.cellIndex - 1;
    const next = items.find(p => p.slug === e.target.value);
    const other = selected.indexOf(next);
    if (other >= 0) selected[other] = selected[i];
    selected[i] = next;
    setSelection(
      'compare',
      selected.map(p => p.slug),
      root,
    );
    head.querySelectorAll('select')[i].focus({ preventScroll: true });
  });
  on(head, 'click', e => {
    const id = e.target.dataset.remove;
    if (id) {
      const index = selected.findIndex(p => p.slug === id);
      setSelection(
        'compare',
        selection('compare').filter(value => value !== id),
        root,
      );
      const nextSelects = head.querySelectorAll('select');
      const focusTarget = nextSelects[Math.min(index, nextSelects.length - 1)] || add;
      focusTarget?.focus({ preventScroll: true });
    }
  });
  on(kind, 'change', options);
  on(add, 'change', () => {
    if (add.value) setSelection('compare', [...selection('compare'), add.value], root);
  });
  on(differences, 'change', rows);
  on(doc, 'tc:lists', render);
  render();
}

function bindFavorites(page, on, root, doc) {
  const grid = page.querySelector('[data-favorites]');
  const cards = new Map([...grid.children].map(el => [el.dataset.slug, el]));
  function render() {
    const activeEl = doc.activeElement;
    const focusedCard = activeEl?.closest?.('.tc-saved');
    const focusedSlug = focusedCard?.dataset?.slug;
    for (const [id, card] of cards) card.hidden = !selection('favorite').includes(id);
    for (const id of selection('favorite')) if (cards.has(id)) grid.append(cards.get(id));
    const visibleCards = [...grid.querySelectorAll('.tc-saved:not([hidden])')];
    const count = visibleCards.length;
    page.querySelector('[role=status]').textContent = count + ' produk tersimpan';
    page.querySelector('[data-empty]').hidden = count > 0;
    if (focusedSlug && !selection('favorite').includes(focusedSlug)) {
      const nextTarget =
        visibleCards[0]?.querySelector('a, button') ||
        page.querySelector('[data-empty] a, .tc-favorite-tools a');
      nextTarget?.focus({ preventScroll: true });
    }
  }
  on(doc, 'tc:lists', render);
  render();
}

export default function initStorefront(root = document) {
  const page = root.querySelector('.tc-store');
  if (!page || mounted.has(page)) return () => {};
  mounted.add(page);

  const doc = root.ownerDocument || root;
  const controller = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal });
  const dir = page.querySelector('[data-directory]');
  if (dir) {
    const input = page.querySelector('input[type=search]');
    on(input, 'input', () => {
      const term = input.value.trim().toLowerCase();
      let count = 0;
      for (const a of dir.children) {
        a.hidden = !a.querySelector('strong').textContent.toLowerCase().includes(term);
        if (!a.hidden) count++;
      }
      page.querySelector('output').textContent = count + ' ' + dir.dataset.directory;
      page.querySelector('[data-empty]').hidden = count > 0;
    });
  }
  const data = page.querySelector('[data-store-products]');
  if (data) {
    const items = JSON.parse(data.textContent);
    const favorite = page.querySelector('[data-favorites]');
    const key = favorite ? 'favorite' : 'compare';
    const id = new URLSearchParams(location.search).get(favorite ? 'simpan' : 'produk');
    if (items.some(item => item.slug === id)) {
      const added = setSelection(key, [id, ...selection(key).filter(value => value !== id)], root);
      history.replaceState(history.state, '', location.pathname);
      if (!added && key === 'compare') {
        const statusEl = page.querySelector('[role=status]');
        if (statusEl) {
          queueMicrotask(() => {
            statusEl.textContent =
              'Daftar perbandingan sudah penuh (maksimal 3 produk). Hapus satu produk untuk menambahkan yang baru.';
          });
        }
      }
    }
    if (favorite) bindFavorites(page, on, root, doc);
    else bindCompare(page, items, on, root, doc);
  }
  return () => {
    controller.abort();
    mounted.delete(page);
  };
}
