import { bindStepScroller } from './scroller.js';

const mounted = new WeakSet();

export default function initCartRecommendations(root = document) {
  const controller = new AbortController();
  const sections = [];
  for (const section of root.querySelectorAll('.tc-cart-recommendation')) {
    if (mounted.has(section)) continue;
    const list = section.querySelector('.tc-cart-slides');
    const prev = section.querySelector('[data-prev]');
    const next = section.querySelector('[data-next]');
    if (!list || !prev || !next) continue;
    mounted.add(section);
    sections.push(section);
    bindStepScroller({ list, prev, next, signal: controller.signal });
  }
  return () => {
    controller.abort();
    for (const section of sections) mounted.delete(section);
  };
}
