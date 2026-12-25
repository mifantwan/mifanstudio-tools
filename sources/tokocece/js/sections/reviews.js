export default function initReviews(root = document) {
  const controller = new AbortController();
  const { signal } = controller;
  const doc = root.ownerDocument || root;
  for (const nav of root.querySelectorAll('.tc-review-nav')) {
    const [prev, next] = nav.children;
    const list = doc.getElementById(prev.getAttribute('aria-controls'));
    if (!list) continue;

    function update() {
      const end = list.scrollWidth - list.clientWidth;
      nav.hidden = end <= 1;
      list.tabIndex = nav.hidden ? -1 : 0;
      prev.disabled = list.scrollLeft <= 1;
      next.disabled = list.scrollLeft >= end - 1;
    }

    function move(direction) {
      const [first, second] = list.children;
      if (!second) return;
      const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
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
  return () => controller.abort();
}
