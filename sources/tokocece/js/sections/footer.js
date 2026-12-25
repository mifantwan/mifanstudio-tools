const mounted = new WeakSet();

export default function initFooters(root = document) {
  const cleanups = [];

  for (const footer of root.querySelectorAll('.tc-footer')) {
    if (mounted.has(footer)) continue;
    mounted.add(footer);

    const groups = footer.querySelectorAll('h2 button');
    footer.classList.add('tc-footer-ready');
    const frame = requestAnimationFrame(() => {
      footer.classList.add('tc-footer-animated');
    });
    const handlers = [];

    for (const button of groups) {
      const onClick = () => {
        const expand = button.getAttribute('aria-expanded') !== 'true';
        for (const group of groups) {
          group.setAttribute('aria-expanded', String(group === button && expand));
        }
      };
      button.addEventListener('click', onClick);
      handlers.push([button, onClick]);
    }

    cleanups.push(() => {
      cancelAnimationFrame(frame);
      for (const [button, onClick] of handlers) {
        button.removeEventListener('click', onClick);
      }
      footer.classList.remove('tc-footer-ready', 'tc-footer-animated');
      mounted.delete(footer);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
