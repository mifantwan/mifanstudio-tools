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
    section.style.setProperty('--tc-brands', String(list.children.length));

    const updateMotion = () => {
      button.hidden = reduced.matches;
      section.classList.toggle('is-looping', !reduced.matches);
      if (reduced.matches) repeat.remove();
      else if (!repeat.parentNode) list.after(repeat);
    };

    const onClick = () => {
      const paused = section.classList.toggle('is-paused');
      button.textContent = paused ? labelPlay : labelPause;
    };

    button.addEventListener('click', onClick);
    reduced.addEventListener('change', updateMotion);
    updateMotion();

    cleanups.push(() => {
      button.removeEventListener('click', onClick);
      reduced.removeEventListener('change', updateMotion);
      repeat.remove();
      section.classList.remove('is-looping', 'is-paused');
      mounted.delete(section);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
