const mounted = new WeakSet();

export default function initFooters(root = document) {
  const cleanups = [];

  for (const footer of root.querySelectorAll('.tc-footer')) {
    if (mounted.has(footer)) continue;
    mounted.add(footer);

    const brand = footer.querySelector('.tc-footer-brand');
    const copy = brand?.querySelector('.tc-brand-copy');
    if (copy) {
      let frameId;
      const syncHeight = () => {
        const height = copy.getBoundingClientRect().height;
        if (height) brand.style.setProperty('--tc-footer-copy-height', height + 'px');
      };
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(syncHeight);
      });
      syncHeight();
      observer.observe(copy);
      cleanups.push(() => {
        observer.disconnect();
        cancelAnimationFrame(frameId);
        brand.style.removeProperty('--tc-footer-copy-height');
      });
    }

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
