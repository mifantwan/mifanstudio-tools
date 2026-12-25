export default function initCartRecommendations(root = document) {
  const cleanups = [];
  for (const section of root.querySelectorAll('.tc-cart-recommendation')) {
    const row = section.querySelector('.tc-cart-slides');
    const prev = section.querySelector('[data-prev]');
    const next = section.querySelector('[data-next]');
    if (!row || !prev || !next) continue;

    const update = () => {
      if (!row.clientWidth) return;
      prev.disabled = row.scrollLeft <= 1;
      next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
    };
    const slide = direction => {
      const step = row.children[1]?.offsetLeft - row.children[0]?.offsetLeft;
      if (step) row.scrollBy({ left: direction * step });
    };
    const back = () => slide(-1);
    const forward = () => slide(1);
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener('scroll', update);
    prev.addEventListener('click', back);
    next.addEventListener('click', forward);
    cleanups.push(() => {
      observer.disconnect();
      row.removeEventListener('scroll', update);
      prev.removeEventListener('click', back);
      next.removeEventListener('click', forward);
    });
  }
  return () => cleanups.forEach(cleanup => cleanup());
}
