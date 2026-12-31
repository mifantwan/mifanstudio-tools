import { bindSearchSelect } from '../components/search-select.js';

export function bindRegions(page, city, signal) {
  const province = page.querySelector('[data-province]');
  const search = page.querySelector('[data-region-search]');
  const count = page.querySelector('[data-region-count]');
  const list = page.querySelector('[data-regions]');
  const more = page.querySelector('[data-more-regions]');
  const reset = page.querySelector('[data-reset-regions]');
  const choices = Array.from(city.options).slice(1);
  bindSearchSelect(province, signal);
  const size = 12;
  let results;
  function append() {
    const offset = list.childElementCount;
    for (const option of results.slice(offset, offset + size)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = option.value;
      button.textContent = option.text;
      const label = document.createElement('small');
      label.textContent = option.parentElement.label;
      button.append(label);
      button.setAttribute('aria-pressed', String(option.selected));
      list.append(button);
    }
    const remaining = results.length - list.childElementCount;
    more.hidden = !remaining;
    more.textContent = 'Tampilkan ' + Math.min(size, remaining) + ' wilayah berikutnya';
    count.textContent = results.length
      ? list.childElementCount + ' dari ' + results.length + ' wilayah'
      : 'Wilayah tidak ditemukan. Coba nama lain.';
  }
  function filter() {
    const q = search.value.trim().toLowerCase();
    results = choices.filter(
      option =>
        (!province.value || option.parentElement.label === province.value) &&
        q.split(/\s+/).every(term =>
          option.text
            .toLowerCase()
            .split(/\s+/)
            .some(word => word.startsWith(term)),
        ),
    );
    reset.hidden = !province.value && !q;
    list.replaceChildren();
    append();
  }
  province.addEventListener('change', filter, { signal });
  search.addEventListener('input', filter, { signal });
  reset.addEventListener(
    'click',
    () => {
      province.value = search.value = '';
      province.dispatchEvent(new Event('change', { bubbles: true }));
      search.focus();
    },
    { signal },
  );
  more.addEventListener(
    'click',
    () => {
      const start = list.childElementCount;
      append();
      list.children[start]?.focus();
    },
    { signal },
  );
  city.addEventListener(
    'change',
    () => {
      for (const button of list.children)
        button.setAttribute('aria-pressed', String(button.value === city.value));
    },
    { signal },
  );
  list.addEventListener(
    'click',
    event => {
      const button = event.target.closest('button');
      if (!button) return;
      city.value = button.value;
      city.dispatchEvent(new Event('input', { bubbles: true }));
      city.dispatchEvent(new Event('change', { bubbles: true }));
      city.form.scrollIntoView({
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      city.form.querySelector('[name=choice]:checked').focus({ preventScroll: true });
    },
    { signal },
  );
  filter();
}
