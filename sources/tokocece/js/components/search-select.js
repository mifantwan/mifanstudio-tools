// The native select owns the value. The input filters options without submitting free text.
export function bindSearchSelect(select, signal) {
  const root = select.closest('.tc-search-select');
  const control = root.querySelector('.tc-search-select-control');
  const label = root.querySelector('label');
  const input = root.querySelector('input');
  const choiceOnly = root.hasAttribute('data-choice-only');
  const clear = control.querySelector('button');
  const popup = control.querySelector('.tc-search-select-popup');
  const list = popup.querySelector('[role=listbox]');
  const status = popup.querySelector('small');
  const on = (el, type, handler) => el.addEventListener(type, handler, { signal });
  const normalize = value => value.trim().toLocaleLowerCase('id').replace(/\s+/g, ' ');
  const entries = Array.from(select.options)
    .filter(o => o.value || !select.required)
    .map(option => {
      const group = option.closest('optgroup')?.label || '';
      return { option, group, words: normalize(option.text + ' ' + group).split(' ') };
    });
  // Address forms derive their province from the selected region's optgroup.
  const province =
    select.hasAttribute('data-region') && select.form?.elements.namedItem('province');
  if (province) {
    const { required, readOnly, placeholder } = province;
    province.readOnly = true;
    province.required = false;
    province.placeholder = 'Otomatis dari pilihan wilayah';
    signal.addEventListener(
      'abort',
      () => Object.assign(province, { required, readOnly, placeholder }),
      { once: true },
    );
  }
  function syncProvince() {
    if (province) province.value = select.selectedOptions[0]?.closest('optgroup')?.label || '';
  }
  label.htmlFor = input.id;
  select.hidden = true;
  const required = select.required;
  // A readonly combobox uses shared form feedback. Its select owns validity.
  if (choiceOnly && required) input.setAttribute('aria-required', 'true');
  else if (required) {
    input.required = true;
    select.required = false;
    input.dataset.error = select.id + '-error';
  }
  control.hidden = false;
  let matches = [],
    active = -1,
    initial = select.value;
  function sync() {
    syncProvince();
    input.value =
      select.value || (choiceOnly && !required) ? (select.selectedOptions[0]?.text ?? '') : '';
    clear.hidden = choiceOnly || !input.value;
  }
  function close() {
    popup.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }
  function choose(value) {
    select.value = value;
    sync();
    initial = value;
    close();
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (!choiceOnly) input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function highlight(index) {
    list.children[active]?.classList.remove('is-active');
    active = index;
    const row = list.children[index];
    if (!row) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    row.classList.add('is-active');
    input.setAttribute('aria-activedescendant', row.id);
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }
  function position() {
    if (popup.hidden) return;
    const rect = control.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const below = top + (viewport?.height || innerHeight) - rect.bottom;
    const above = rect.top - top - (parseFloat(getComputedStyle(input).scrollMarginTop) || 0);
    const flip = below < rect.height * 4 && above > below;
    popup.classList.toggle('is-above', flip);
    popup.style.setProperty(
      '--tc-list-space',
      Math.max(2, (flip ? above : below) / rect.height - 0.3) + '',
    );
  }
  function render(query = '') {
    const terms = normalize(query).split(' ');
    matches = entries.filter(entry =>
      terms.every(term => entry.words.some(word => word.startsWith(term))),
    );
    const rows = matches.map(({ option, group }) => {
      const item = document.createElement('div');
      item.id = list.id + '-' + option.index;
      item.dataset.value = option.value;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(option.selected));
      item.textContent = option.text;
      if (group) {
        const hint = document.createElement('small');
        hint.textContent = group;
        item.append(hint);
      }
      return item;
    });
    list.replaceChildren(...rows);
    list.scrollTop = 0;
    list.hidden = rows.length === 0;
    status.textContent = rows.length ? '' : 'Wilayah tidak ditemukan. Coba nama lain.';
    popup.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    position();
    highlight(query && rows.length ? 0 : matches.findIndex(entry => entry.option.selected));
  }
  function open() {
    if (!popup.hidden) return;
    initial = select.value;
    render(choiceOnly || select.value ? '' : input.value);
    if (!choiceOnly && select.value) input.select();
  }
  if (!choiceOnly) on(input, 'focus', open);
  else
    on(input.closest('.tc-search-field'), 'click', event => {
      if (event.target === input) return;
      input.focus();
      if (popup.hidden) open();
      else close();
    });
  on(input, 'click', () => (choiceOnly && !popup.hidden ? close() : open()));
  on(input, 'input', () => {
    select.value = '';
    syncProvince();
    clear.hidden = choiceOnly || !input.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    render(input.value);
  });
  on(input, 'keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !popup.hidden) {
      event.preventDefault();
      if (choiceOnly) close();
      else choose(initial);
    } else if (choiceOnly && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (popup.hidden) open();
      else if (matches[active]) choose(matches[active].option.value);
    } else if (choiceOnly && ['Home', 'End'].includes(event.key)) {
      event.preventDefault();
      open();
      highlight(event.key === 'Home' ? 0 : matches.length - 1);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      open();
      if (matches.length)
        highlight(
          event.key === 'ArrowDown'
            ? Math.min(active + 1, matches.length - 1)
            : active < 0
              ? matches.length - 1
              : Math.max(0, active - 1),
        );
    } else if (event.key === 'Enter' && !popup.hidden) {
      event.preventDefault();
      if (matches[active]) choose(matches[active].option.value);
    }
  });
  on(input, 'blur', () => {
    if (popup.hidden) return;
    if (choiceOnly) return close();
    const exact = matches.find(entry => normalize(entry.option.text) === normalize(input.value));
    if (exact && !select.value) choose(exact.option.value);
    else {
      close();
      if (!input.required) sync();
    }
  });
  on(control, 'mousedown', event => {
    if (event.target !== input) event.preventDefault();
  });
  on(clear, 'click', () => {
    choose('');
    input.focus();
    open();
  });
  on(list, 'click', event => {
    const item = event.target.closest('[role=option]');
    if (item) choose(item.dataset.value);
  });
  on(select, 'change', () => {
    if (choiceOnly || input !== document.activeElement) {
      sync();
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  on(window, 'resize', position);
  on(window, 'scroll', position);
  if (window.visualViewport) on(window.visualViewport, 'resize', position);
  on(window, 'pageshow', sync);
  if (select.form)
    on(select.form, 'reset', () =>
      queueMicrotask(() => {
        close();
        sync();
      }),
    );
  signal.addEventListener(
    'abort',
    () => {
      label.htmlFor = select.id;
      control.hidden = true;
      select.hidden = false;
      select.required = required;
      input.removeAttribute('aria-required');
      input.required = false;
      close();
    },
    { once: true },
  );
  sync();
}
