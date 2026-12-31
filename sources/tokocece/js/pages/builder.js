import { amount, formatRupiah } from '../components/amount.js';
import { feedback } from '../components/feedback.js';
import { createJsonStorage } from '../components/storage.js';

const buildDraftStore = createJsonStorage(
  'tokocece.pcBuilder.v1',
  () => null,
  'sessionStorage',
  v => v === null || (typeof v === 'object' && Array.isArray(v.parts)),
);

export default function bindBuilder(form, signal) {
  const find = selector => form.querySelector(selector);
  const all = selector => [...form.querySelectorAll(selector)];
  const rows = all('[data-row]');
  const presets = all('[data-build]');
  const categories = find('[data-tabs]');
  categories.setAttribute('role', 'group');
  categories.setAttribute('aria-label', 'Kategori komponen');
  const picker = find('[data-picker]');
  const overview = find('[data-overview]');
  const search = find('[type=search]');
  const limit = find('[data-limit]');
  const resetFilter = find('[data-reset-filter]');
  const sort = find('.tc-pc-tools select');
  const next = find('[data-next-part]');
  const list = find('[data-list]');
  categories.replaceChildren(find('[data-categories]').content.cloneNode(true));
  list.replaceChildren(find('[data-options]').content.cloneNode(true));
  const parts = rows.map((row, i) => ({
    row,
    id: row.dataset.row,
    section: list.children[i],
    options: [...list.children[i].querySelectorAll('button')].map(button => ({
      button,
      name: button.dataset.model,
      cost: Number(button.dataset.cost),
      watts: Number(button.dataset.watts),
    })),
  }));
  const assemblyFee = Number(form.dataset.assemblyFee);
  const selected = new Map();
  let active;
  let previous;
  let offset;
  let undoSnapshot = null;

  const undoBanner = document.createElement('p');
  undoBanner.className = 'tc-saved-banner';
  undoBanner.setAttribute('role', 'status');
  undoBanner.hidden = true;
  overview.prepend(undoBanner);
  signal?.addEventListener('abort', () => undoBanner.remove(), { once: true });

  function serializeState() {
    return {
      parts: parts.map(p => (selected.has(p) ? p.options.indexOf(selected.get(p)) : -1)),
      extras: all('.tc-pc-extra input').map(el => el.checked),
    };
  }

  function applySnapshot(snap) {
    if (!snap) return;
    selected.clear();
    snap.parts.forEach((idx, i) => {
      if (idx >= 0 && parts[i]?.options[idx]) selected.set(parts[i], parts[i].options[idx]);
    });
    const extraInputs = all('.tc-pc-extra input');
    if (Array.isArray(snap.extras) && snap.extras.length === extraInputs.length) {
      extraInputs.forEach((el, i) => {
        el.checked = Boolean(snap.extras[i]);
      });
    }
  }

  function showUndo(message) {
    undoBanner.replaceChildren();
    const text = document.createElement('span');
    text.textContent = message + ' ';
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'tc-button tc-button--outline';
    undoBtn.textContent = 'Urungkan';
    undoBtn.addEventListener(
      'click',
      () => {
        applySnapshot(undoSnapshot);
        undoSnapshot = null;
        undoBanner.hidden = true;
        update();
      },
      signal ? { signal } : undefined,
    );
    undoBanner.append(text, undoBtn);
    undoBanner.hidden = false;
  }

  applySnapshot(buildDraftStore.read());

  function estimate() {
    const missing = parts.filter(p => p.row.hasAttribute('data-core') && !selected.has(p));
    const components = parts
      .filter(part => selected.has(part))
      .map(part => {
        const option = selected.get(part);
        return { name: option.name, spec: part.row.dataset.name, price: option.cost, quantity: 1 };
      });
    const extras = all('.tc-pc-extra input:checked:not([data-none])').map(el => {
      const model = el.labels[0].querySelector('strong')?.textContent;
      return {
        name: model || el.name,
        spec: model ? el.name : 'Aksesori',
        price: Number(el.value),
        quantity: 1,
      };
    });
    const sum = lines => lines.reduce((n, line) => n + line.price, 0);
    const subtotal = sum(components);
    const extra = sum(extras);
    const watts = [...selected.values()].reduce((n, o) => n + o.watts, 0);
    const psuPart = parts.find(part => part.id === 'psu');
    const psuOption = psuPart ? selected.get(psuPart) : null;
    const psuCapacity = Number(psuOption?.name.match(/(\d+)\s*W/i)?.[1] || 0);
    const products = [...components, ...extras];
    const total = products.length ? subtotal + extra + assemblyFee : 0;
    return { missing, subtotal, extra, watts, psuCapacity, products, total };
  }

  function update() {
    const { missing, subtotal, extra, watts, psuCapacity, products, total } = estimate();
    const indices = parts
      .map(p => (selected.has(p) ? p.options.indexOf(selected.get(p)) : null))
      .join(',');
    for (const button of presets) {
      button.setAttribute('aria-pressed', button.dataset.build === indices);
    }
    for (const p of parts) {
      const option = selected.get(p);
      p.row.querySelector('.tc-pc-thumbnail img').hidden = !!option;
      const hint = p.row.querySelector('small');
      hint.textContent = option?.name || hint.dataset.hint;
      p.row.querySelector('b').textContent = option ? formatRupiah(option.cost) : '';
      p.row.querySelector('.tc-pc-pick').textContent = option ? 'Ubah' : 'Pilih';
      p.row.querySelector('[data-remove]').hidden = !option;
    }
    find('[data-clear]').disabled = !products.length;
    find('[data-count]').textContent = selected.size + ' / ' + parts.length + ' dipilih';
    find('[data-total]').value = formatRupiah(total);
    find('[data-subtotal]').textContent = formatRupiah(subtotal);
    find('[data-extras]').textContent = formatRupiah(extra);
    find('[data-power]').textContent = watts + ' W';
    find('[data-mobile-power]').textContent = ' · ' + watts + ' W';
    const powerWarning = find('[data-power-warning]');
    if (powerWarning) {
      const tight = psuCapacity > 0 && watts > psuCapacity * 0.8;
      powerWarning.hidden = !tight;
      powerWarning.textContent = tight
        ? `Estimasi daya ${watts} W mendekati batas PSU ${psuCapacity} W. Pilih PSU berdaya lebih besar agar sistem stabil.`
        : '';
    }
    const progress = find('progress');
    progress.max = parts.filter(p => p.row.hasAttribute('data-core')).length;
    progress.value = progress.max - missing.length;
    find('[data-status]').textContent = missing.length
      ? missing.length + ' komponen utama belum dipilih'
      : 'Komponen utama lengkap';
    find('[data-missing]').textContent = missing.map(p => p.row.dataset.name).join(', ');
    next.hidden = !missing.length;
    next.textContent = 'Pilih ' + (missing[0]?.row.dataset.name || '');
    find('[type=submit]').hidden = !!missing.length;
    find('[type=submit]').disabled = !!missing.length || !!active;
    buildDraftStore.write(products.length ? serializeState() : null);
  }

  function filter() {
    let count = 0;
    const normalize = value => value.toLowerCase().replace(/\s/g, '');
    const query = normalize(search.value);
    const maximum = amount(limit.value) ?? Infinity;
    resetFilter.hidden = !query && !limit.value && sort.value === '1';
    const invalid = Number.isNaN(maximum);
    if (!invalid) feedback(limit, '');
    const current = selected.get(active);
    for (const option of [...active.options].sort(
      (a, b) => (a.cost - b.cost) * Number(sort.value),
    )) {
      const button = option.button;
      active.section.append(button);
      button.hidden = !normalize(option.name).includes(query) || option.cost > maximum;
      if (!button.hidden) count++;
      const delta = option.cost - (current?.cost || 0);
      button.querySelector('b').textContent =
        current && delta ? (delta > 0 ? '+' : '−') + formatRupiah(Math.abs(delta)) : '';
      button.querySelector('.tc-pc-pick').textContent = option === current ? 'Dipilih' : 'Pilih';
      button.setAttribute('aria-pressed', option === current);
    }
    find('[data-results]').textContent =
      count +
      ' dari ' +
      active.options.length +
      ' pilihan' +
      (invalid ? ' · Batas harga belum diterapkan' : '');
    find('[data-empty]').hidden = !!count;
  }

  function clearFilters() {
    search.value = '';
    limit.value = '';
    sort.value = '1';
    filter();
  }

  function display(part) {
    active = part;
    overview.hidden = !!part;
    picker.hidden = !part;
    find('.tc-pc-banner').hidden = !!part;
    form.classList.toggle('is-picking', !!part);
    update();
    if (!part) {
      (previous || overview.querySelector('button'))?.focus({ preventScroll: true });
      if (offset != null) window.scrollTo({ top: offset, behavior: 'instant' });
      return;
    }
    for (const p of parts) p.section.hidden = p !== part;
    for (const tab of categories.children) {
      tab.setAttribute('aria-pressed', tab.dataset.open === part.id);
      if (tab.dataset.open === part.id) categories.scrollLeft = tab.offsetLeft;
    }
    const name = part.row.dataset.name;
    const heading = find('[data-heading]');
    heading.textContent = 'Pilih ' + name.toLowerCase();
    find('[data-guidance]').textContent = part.section.dataset.guide;
    find('[data-label]').textContent = 'Cari ' + name.toLowerCase();
    search.placeholder = 'Contoh: ' + part.options[0].name;
    clearFilters();
    heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const byId = id => parts.find(p => p.id === id);
  const fromUrl = () => byId(new URL(location.href).searchParams.get('part'));
  function open(part, trigger) {
    const url = new URL(location.href);
    url.searchParams.set('part', part.id);
    if (!active) {
      offset = window.scrollY;
      previous = trigger;
      history.pushState({ ...history.state, pcPicker: true }, '', url);
    } else {
      history.replaceState(history.state, '', url);
    }
    display(part);
  }
  function back() {
    if (history.state?.pcPicker) return history.back();
    const url = new URL(location.href);
    url.searchParams.delete('part');
    history.replaceState(history.state, '', url);
    display(null);
  }

  form.addEventListener(
    'click',
    event => {
      const button = event.target.closest('button');
      if (!button) return;
      const data = button.dataset;
      if (data.open) return open(byId(data.open), button);
      if (button === next) return open(estimate().missing[0], button);
      if ('back' in data) return back();
      if (data.model) {
        selected.set(
          active,
          active.options.find(o => o.button === button),
        );
        return back();
      }
      if (data.build) {
        if (selected.size > 0) {
          undoSnapshot = serializeState();
          showUndo('Contoh rakitan dimuat.');
        }
        selected.clear();
        data.build.split(',').forEach((value, i) => {
          if (value) selected.set(parts[i], parts[i].options[Number(value)]);
        });
      } else if ('remove' in data) {
        const p = byId(button.closest('[data-row]').dataset.row);
        selected.delete(p);
        p.row.querySelector('button').focus();
      } else if ('clear' in data) {
        undoSnapshot = serializeState();
        selected.clear();
        form.reset();
        for (const track of all('.tc-pc-option-track')) track.scrollLeft = 0;
        showUndo('Pilihan rakitan dikosongkan.');
        presets[0].focus({ preventScroll: true });
      } else {
        return;
      }
      update();
    },
    { signal },
  );
  resetFilter.addEventListener(
    'click',
    () => {
      clearFilters();
      search.focus();
    },
    { signal },
  );
  limit.addEventListener('input', filter, { signal });
  limit.addEventListener(
    'blur',
    () => {
      if (Number.isNaN(amount(limit.value))) {
        feedback(limit, 'Gunakan angka, misalnya 1.500.000.');
      }
    },
    { signal },
  );
  search.addEventListener('input', filter, { signal });
  sort.addEventListener('change', filter, { signal });
  find('.tc-pc-extra').addEventListener(
    'change',
    event => {
      if (event.target.type !== 'radio') return;
      event.target.closest('label').scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    },
    { signal },
  );
  find('.tc-pc-extra').addEventListener('change', update, { signal });
  window.addEventListener('popstate', () => display(fromUrl()), { signal });
  window.addEventListener('pageshow', update, { signal });
  display(fromUrl());
  return () => {
    const { missing, products } = estimate();
    if (active || missing.length) return null;
    return [
      ...products.map(line => ({ ...line, requiresShipping: true })),
      {
        name: 'Jasa rakit',
        prepaidService: true,
        spec: 'Perakitan dan pengujian PC',
        price: assemblyFee,
        quantity: 1,
        requiresShipping: true,
      },
    ];
  };
}
