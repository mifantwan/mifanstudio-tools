for (const track of document.querySelectorAll('.tc-announcement-track')) {
  const message = track.querySelector('span');
  const runner = document.createElement('div');
  runner.className = 'tc-announcement-runner';
  track.append(runner);
  runner.append(message);

  const copy = document.createElement('span');
  copy.setAttribute('aria-hidden', 'true');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'tc-announcement-toggle';
  toggle.hidden = true;
  toggle.textContent = 'Jeda';
  track.after(toggle);
  let paused = false;
  let motion;
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Lanjut' : 'Jeda';
    if (paused) motion?.pause();
    else motion?.play();
  });
  let period = 0;

  function measure() {
    const width = message.getBoundingClientRect().width;
    // Measure against the full space even when the toggle is visible.
    const bar = track.parentElement;
    const style = getComputedStyle(bar);
    const available = bar.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const overflow = width > available + 0.5;
    toggle.hidden = !overflow || reducedMotion.matches;
    if (!overflow || reducedMotion.matches) {
      motion?.cancel();
      motion = null;
      period = 0;
      copy.remove();
      return;
    }

    if (copy.textContent !== message.textContent) copy.textContent = message.textContent;
    if (!copy.parentNode) runner.append(copy);
    // One repetition ends exactly where the next copy begins, including the gap.
    const distance = copy.getBoundingClientRect().left - message.getBoundingClientRect().left;
    if (Math.abs(distance - period) < 0.01) return;
    period = distance;
    motion?.cancel();
    motion = runner.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-' + distance + 'px)' }
    ], { duration: distance / 36 * 1000, iterations: Infinity, easing: 'linear' });
    if (paused || (matchMedia('(hover: hover)').matches && track.matches(':hover'))) motion.pause();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(track);
  observer.observe(message);
  new MutationObserver(measure).observe(message, { childList: true, characterData: true, subtree: true });
  reducedMotion.addEventListener('change', measure);
  track.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) motion?.pause(); });
  track.addEventListener('mouseleave', () => { if (!paused) motion?.play(); });
}
