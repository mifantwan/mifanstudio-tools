const mounted = new WeakSet();

export default function initAnnouncements(root = document) {
  const cleanups = [];

  for (const track of root.querySelectorAll('.tc-announcement-track')) {
    if (mounted.has(track)) continue;
    const message = track.querySelector('span');
    const bar = track.parentElement;
    if (!message || !bar) continue;
    mounted.add(track);

    const labelPause = bar.dataset.labelPause || 'Jeda';
    const labelPlay = bar.dataset.labelPlay || 'Lanjut';
    const speed = Number(bar.dataset.speed) || 36;

    const runner = document.createElement('div');
    runner.className = 'tc-announcement-runner';
    track.append(runner);
    runner.append(message);

    const copy = document.createElement('span');
    copy.setAttribute('aria-hidden', 'true');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const canHover = matchMedia('(hover: hover)');

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'tc-announcement-toggle';
    toggle.hidden = true;
    toggle.textContent = labelPause;
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', labelPause + ' pengumuman');
    track.after(toggle);

    let paused = false;
    let motion = null;
    let period = 0;

    const onToggle = () => {
      paused = !paused;
      const nextLabel = paused ? labelPlay : labelPause;
      toggle.textContent = nextLabel;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', nextLabel + ' pengumuman');
      if (paused) motion?.pause();
      else motion?.play();
    };

    const measure = () => {
      const width = message.getBoundingClientRect().width;
      const style = getComputedStyle(bar);
      const available =
        bar.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const overflow = width > available + 0.5;
      const shouldHideToggle = !overflow || reducedMotion.matches;
      if (toggle.hidden !== shouldHideToggle) toggle.hidden = shouldHideToggle;

      if (shouldHideToggle) {
        motion?.cancel();
        motion = null;
        period = 0;
        if (copy.parentNode) copy.remove();
        return;
      }

      if (copy.textContent !== message.textContent) copy.textContent = message.textContent;
      if (!copy.parentNode) runner.append(copy);

      const distance = copy.getBoundingClientRect().left - message.getBoundingClientRect().left;
      if (Math.abs(distance - period) < 0.01) return;
      period = distance;
      motion?.cancel();
      motion = runner.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(-${distance}px)` }],
        { duration: (distance / speed) * 1000, iterations: Infinity, easing: 'linear' },
      );
      if (paused || (canHover.matches && track.matches(':hover'))) motion.pause();
    };

    let frame = 0;
    const scheduleMeasure = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    const onEnter = () => {
      if (canHover.matches) motion?.pause();
    };
    const onLeave = () => {
      if (!paused) motion?.play();
    };

    measure();

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(bar);
    resizeObserver.observe(message);

    const mutationObserver = new MutationObserver(scheduleMeasure);
    mutationObserver.observe(message, { childList: true, characterData: true, subtree: true });

    toggle.addEventListener('click', onToggle);
    reducedMotion.addEventListener('change', scheduleMeasure);
    track.addEventListener('mouseenter', onEnter);
    track.addEventListener('mouseleave', onLeave);

    cleanups.push(() => {
      cancelAnimationFrame(frame);
      frame = 0;
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      motion?.cancel();
      reducedMotion.removeEventListener('change', scheduleMeasure);
      track.removeEventListener('mouseenter', onEnter);
      track.removeEventListener('mouseleave', onLeave);
      toggle.remove();
      copy.remove();
      track.append(message);
      runner.remove();
      mounted.delete(track);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
