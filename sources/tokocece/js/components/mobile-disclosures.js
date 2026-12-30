// Enhance the static, fully readable headings only at compact widths.
export default function bindMobileDisclosures(container, signal) {
  if (!container) return;
  const media = matchMedia('(max-width: 58.75rem)');
  const frame = requestAnimationFrame(() => {
    container.classList.add('tc-disclosures-animated');
  });
  for (const heading of container.querySelectorAll('h2')) {
    const panel = heading.nextElementSibling;
    if (!panel) continue;
    const title = heading.textContent;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.disclosure = '';
    button.textContent = title;
    panel.id = heading.id + '-panel';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    function sync() {
      if (media.matches) heading.replaceChildren(button);
      else heading.textContent = title;
      const collapsed = media.matches && button.getAttribute('aria-expanded') === 'false';
      panel.inert = collapsed;
      panel.toggleAttribute('data-collapsed', collapsed);
    }
    button.addEventListener(
      'click',
      () => {
        const nextExpanded = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(nextExpanded));
        sync();
      },
      { signal },
    );
    media.addEventListener('change', sync, { signal });
    signal.addEventListener(
      'abort',
      () => {
        cancelAnimationFrame(frame);
        container.classList.remove('tc-disclosures-animated');
        heading.textContent = title;
        panel.inert = false;
        panel.removeAttribute('data-collapsed');
      },
      { once: true },
    );
    sync();
  }
}
