const mounted = new WeakSet();

export default function initBrands(root = document) {
  const cleanups = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  for (const section of root.querySelectorAll('.tc-brands')) {
    if (mounted.has(section)) continue;
    const list = section.querySelector('ul');
    const button = section.querySelector('button');
    if (!list || !button) continue;
    mounted.add(section);

    const labelPause = section.dataset.labelPause || 'Jeda';
    const labelPlay = section.dataset.labelPlay || 'Lanjut';

    const repeat = list.cloneNode(true);
    repeat.setAttribute('aria-hidden', 'true');
    repeat.inert = true;
    section.style.setProperty('--tc-brands', String(list.children.length));
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', labelPause + ' daftar merek');

    const updateMotion = () => {
      button.hidden = reduced.matches;
      section.classList.toggle('is-looping', !reduced.matches);
      if (reduced.matches) repeat.remove();
      else if (!repeat.parentNode) list.after(repeat);
    };

    const onClick = () => {
      const paused = section.classList.toggle('is-paused');
      const nextLabel = paused ? labelPlay : labelPause;
      button.textContent = nextLabel;
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute('aria-label', nextLabel + ' daftar merek');
    };

    button.addEventListener('click', onClick);
    reduced.addEventListener('change', updateMotion);
    updateMotion();

    cleanups.push(() => {
      button.removeEventListener('click', onClick);
      reduced.removeEventListener('change', updateMotion);
      repeat.remove();
      section.style.removeProperty('--tc-brands');
      button.hidden = false;
      button.textContent = labelPause;
      button.removeAttribute('aria-pressed');
      section.classList.remove('is-looping', 'is-paused');
      mounted.delete(section);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
