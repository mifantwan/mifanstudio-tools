const mounted = new WeakSet();

export function bindStatusCarousel(track, signal) {
  if (!track || mounted.has(track)) return;
  mounted.add(track);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const frame = document.createElement('div');
  frame.className = 'tc-status-carousel';
  const controls = document.createElement('div');
  controls.className = 'tc-status-controls';
  function button(text, label) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'tc-button tc-button--outline';
    control.textContent = text;
    control.setAttribute('aria-label', label);
    controls.append(control);
    return control;
  }
  const previous = button('‹', 'Status sebelumnya');
  const next = button('›', 'Status berikutnya');
  const pause = button('', '');
  track.before(frame);
  frame.append(track, controls);
  track.classList.add('tc-status-track');

  // Only move the strip, including when restoring a saved filter.
  function revealSelection() {
    const active = track.querySelector('[aria-pressed="true"]');
    if (!active || !track.clientWidth) return;
    const item = active.getBoundingClientRect();
    const bounds = track.getBoundingClientRect();
    if (item.left < bounds.left || item.right > bounds.right) {
      track.scrollBy({
        left: item.left - bounds.left,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    }
  }
  const selection = new MutationObserver(revealSelection);
  selection.observe(track, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });

  let playing = false;
  let timer;
  function move(direction) {
    const items = [...track.children];
    if (!items.length) return;
    const first = items[0].offsetLeft;
    const max = track.scrollWidth - track.clientWidth;
    if (max < 2) return;
    const positions = [...new Set(items.map(item => Math.min(max, item.offsetLeft - first)))];
    const current = track.scrollLeft;
    const position =
      direction > 0
        ? (positions.find(value => value > current + 2) ?? 0)
        : (positions.findLast(value => value < current - 2) ?? max);
    track.scrollTo({ left: position, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
  function sync() {
    clearInterval(timer);
    const overflow = track.scrollWidth - track.clientWidth > 2;
    controls.hidden = !overflow;
    track.tabIndex = overflow ? 0 : -1;
    pause.textContent = playing ? 'Jeda' : 'Putar';
    pause.setAttribute('aria-pressed', String(playing));
    pause.setAttribute(
      'aria-label',
      playing ? 'Jeda perpindahan status' : 'Putar perpindahan status',
    );
    if (overflow && playing && !frame.matches(':hover, :focus-within') && !document.hidden)
      timer = setInterval(() => move(1), 5000);
  }
  function step(direction) {
    playing = false;
    move(direction);
    sync();
  }
  previous.addEventListener('click', () => step(-1), { signal });
  next.addEventListener('click', () => step(1), { signal });
  pause.addEventListener(
    'click',
    () => {
      playing = !playing;
      sync();
    },
    { signal },
  );
  for (const event of ['mouseenter', 'mouseleave', 'focusin', 'focusout']) {
    frame.addEventListener(event, () => queueMicrotask(sync), { signal });
  }
  track.addEventListener(
    'pointerdown',
    () => {
      playing = false;
      sync();
    },
    { signal },
  );
  reducedMotion.addEventListener(
    'change',
    ({ matches }) => {
      if (matches) playing = false;
      sync();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', sync, { signal });
  const observer = new ResizeObserver(() => {
    sync();
    revealSelection();
  });
  observer.observe(track);
  signal?.addEventListener(
    'abort',
    () => {
      clearInterval(timer);
      observer.disconnect();
      selection.disconnect();
      track.classList.remove('tc-status-track');
      if (frame.parentNode) frame.replaceWith(track);
      mounted.delete(track);
    },
    { once: true },
  );
  sync();
}
