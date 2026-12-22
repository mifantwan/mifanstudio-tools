for (const section of document.querySelectorAll('.tc-brands')) {
  const list = section.querySelector('ul');
  const button = section.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const repeat = list.cloneNode(true);
  repeat.setAttribute('aria-hidden', 'true');
  section.style.setProperty('--brands', list.children.length);

  function updateMotion() {
    button.hidden = reduced.matches;
    section.classList.toggle('is-looping', !reduced.matches);
    if (reduced.matches) repeat.remove();
    else list.after(repeat);
  }

  button.addEventListener('click', () => {
    const paused = section.classList.toggle('is-paused');
    button.textContent = paused ? 'Lanjut' : 'Jeda';
  });
  reduced.addEventListener('change', updateMotion);
  updateMotion();
}
