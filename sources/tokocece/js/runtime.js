/**
 * Uniform lifecycle runner for layered vanilla JS modules.
 * Every initializer follows the contract: (root = document) => cleanupFn.
 */
export function mountLayer(initializers, root = document) {
  let cleanups = [];
  const doc = root.ownerDocument || root;

  const start = () => {
    cleanups = initializers.map(init => init(root)).filter(fn => typeof fn === 'function');
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }

  return () => {
    doc.removeEventListener('DOMContentLoaded', start);
    for (const cleanup of cleanups.splice(0)) cleanup();
  };
}
