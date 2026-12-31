import { bindStepScroller } from '../components/scroller.js';

const mounted = new WeakSet();

export default function initReviews(root = document) {
  const controller = new AbortController();
  const { signal } = controller;
  const doc = root.ownerDocument || root;
  const navs = [];

  for (const nav of root.querySelectorAll('.tc-review-nav')) {
    if (mounted.has(nav)) continue;
    const [prev, next] = nav.children;
    if (!prev || !next) continue;
    const list = doc.getElementById(prev.getAttribute('aria-controls'));
    if (!list) continue;
    mounted.add(nav);
    navs.push(nav);
    bindStepScroller({ list, prev, next, nav, signal });
  }

  return () => {
    controller.abort();
    for (const nav of navs) mounted.delete(nav);
  };
}
