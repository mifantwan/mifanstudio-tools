export function bindStepScroller({ list, prev, next, nav, signal }) {
  function update() {
    if (!list.clientWidth && !nav) return;
    const end = list.scrollWidth - list.clientWidth;
    if (nav) {
      nav.hidden = end <= 1;
      list.tabIndex = nav.hidden ? -1 : 0;
    }
    const doc = list.ownerDocument;
    const prevDisabled = list.scrollLeft <= 1;
    const nextDisabled = list.scrollLeft >= end - 1;
    if (prevDisabled && doc.activeElement === prev) {
      (nextDisabled ? list : next).focus({ preventScroll: true });
    } else if (nextDisabled && doc.activeElement === next) {
      (prevDisabled ? list : prev).focus({ preventScroll: true });
    }
    prev.disabled = prevDisabled;
    next.disabled = nextDisabled;
  }

  function move(direction) {
    const [first, second] = list.children;
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (!step) return;
    list.scrollBy({
      left: direction * step,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  prev.addEventListener('click', () => move(-1), { signal });
  next.addEventListener('click', () => move(1), { signal });
  list.addEventListener('scroll', update, { signal, passive: true });
  const observer = new ResizeObserver(update);
  observer.observe(list);
  if (list.firstElementChild) observer.observe(list.firstElementChild);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  update();
}
