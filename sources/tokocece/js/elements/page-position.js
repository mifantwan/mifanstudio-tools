// Document navigation only. Components own their internal scroll and popstate.
export default function initPagePosition(root = document) {
  const view = 'history' in root ? root : root.defaultView || window;
  const { history, location } = view;
  const original = history.scrollRestoration;
  const navigation = view.performance?.getEntriesByType?.('navigation')[0];
  const directAnchor = location.hash && navigation?.type === 'navigate';
  history.scrollRestoration = 'manual';

  // A reload should not replay an old fragment jump. Preserve route parameters.
  if (location.hash && navigation?.type === 'reload') {
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
  }

  function onShow(event) {
    if (directAnchor && !event.persisted) return;
    view.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  view.addEventListener('pageshow', onShow);
  return () => {
    view.removeEventListener('pageshow', onShow);
    history.scrollRestoration = original;
  };
}
