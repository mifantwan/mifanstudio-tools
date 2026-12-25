// Enhance the static, fully readable headings only at compact widths.
export default function bindMobileDisclosures(container, signal) {
  const media = matchMedia('(max-width: 58.75rem)');
  for (const heading of container.querySelectorAll('h2')) {
    const panel = heading.nextElementSibling;
    const title = heading.textContent;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    panel.id = heading.id + '-panel';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    function sync() {
      if (media.matches) heading.replaceChildren(button);
      else heading.textContent = title;
      panel.hidden = media.matches && button.getAttribute('aria-expanded') === 'false';
    }
    button.addEventListener(
      'click',
      () => {
        button.setAttribute('aria-expanded', String(panel.hidden));
        panel.hidden = !panel.hidden;
      },
      { signal },
    );
    media.addEventListener('change', sync, { signal });
    signal.addEventListener(
      'abort',
      () => {
        heading.textContent = title;
        panel.hidden = false;
      },
      { once: true },
    );
    sync();
  }
}
