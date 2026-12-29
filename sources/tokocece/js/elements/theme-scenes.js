const mounted = new WeakSet();

// Native picture selection follows the OS. Respect the same overrides as color tokens.
export default function initThemeScenes(root = document) {
  const scope = root.documentElement || root;
  const docRoot = (root.ownerDocument || root).documentElement;
  if (mounted.has(scope)) return () => {};
  mounted.add(scope);

  function sync() {
    for (const source of scope.querySelectorAll('picture.tc-scene source')) {
      const theme = source.closest('[data-theme]')?.dataset.theme;
      const query =
        theme === 'dark' ? 'all' : theme === 'light' ? 'not all' : '(prefers-color-scheme: dark)';
      if (source.media !== query) source.media = query;
    }
  }

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(scope, {
    attributes: true,
    attributeFilter: ['data-theme'],
    childList: true,
    subtree: true,
  });
  if (docRoot && docRoot !== scope) {
    observer.observe(docRoot, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
  return () => {
    observer.disconnect();
    mounted.delete(scope);
  };
}
