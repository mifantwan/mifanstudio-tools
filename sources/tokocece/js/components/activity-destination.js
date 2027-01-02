// Activity links may point into content rendered after initial fragment navigation.
export function focusActivityDestination(root, selector) {
  const fragment = location.hash.slice(1);
  if (!fragment) return;
  const target = Array.from(root.querySelectorAll(selector)).find(
    el => encodeURIComponent(el.id) === fragment,
  );
  if (!target) return;
  if (target.matches('details')) target.open = true;
  target.tabIndex = -1;
  target.dataset.activityDestination = '';
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}
