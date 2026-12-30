// The list owns its data, page size, scroll position and persistence.
export function bindPagination(nav, onChange, signal) {
  const previous = nav.querySelector('[data-prev]');
  const next = nav.querySelector('[data-next]');
  const count = nav.querySelector('[data-page-count]');
  const jump = nav.querySelector('[data-page-jump]');
  let current = 1;
  if (jump) {
    jump.addEventListener('focus', () => jump.select(), { signal });
    jump.addEventListener(
      'change',
      () => {
        const value = jump.valueAsNumber;
        if (Number.isInteger(value) && jump.validity.valid && value !== current) onChange(value);
        else jump.value = String(current);
      },
      { signal },
    );
    jump.addEventListener(
      'keydown',
      event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          jump.value = String(current);
          jump.blur();
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          jump.blur();
        }
      },
      { signal },
    );
  }
  previous.addEventListener('click', () => onChange(current - 1), { signal });
  next.addEventListener('click', () => onChange(current + 1), { signal });

  return ({ page, pages }) => {
    current = page;
    nav.hidden = pages <= 1;
    previous.disabled = page === 1;
    next.disabled = page === pages;

    if (jump) {
      jump.max = String(pages);
      jump.value = String(current);
      jump.style.setProperty('--tc-page-number-width', jump.value.length + 0.2 + 'ch');
      jump.style.setProperty('--tc-page-width', jump.max.length + 0.2 + 'ch');
      jump.setAttribute('aria-label', 'Ke halaman, total ' + pages);
    }
    count.textContent = jump ? 'dari ' + pages : page + ' dari ' + pages;
  };
}
