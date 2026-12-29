const mounted = new WeakSet();

export default function initMegaMenus(root = document) {
  const cleanups = [];
  const doc = root.ownerDocument || root;
  const desktopWidth = matchMedia('(min-width: 58.8125rem)');

  for (const menu of root.querySelectorAll('.tc-mega')) {
    if (mounted.has(menu)) continue;
    mounted.add(menu);

    let activeTrigger = null;

    const closeMenu = (restoreFocus = false) => {
      if (!activeTrigger) return;
      const trigger = activeTrigger;
      activeTrigger = null;
      trigger.setAttribute('aria-expanded', 'false');
      const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
      if (panel) panel.hidden = true;
      if (restoreFocus) trigger.focus({ preventScroll: true });
    };

    const onMenuClick = event => {
      const trigger = event.target.closest('.tc-mega-trigger');
      if (trigger && desktopWidth.matches) {
        const wasOpen = trigger === activeTrigger;
        closeMenu();
        if (wasOpen) return;
        const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
        if (!panel) return;
        activeTrigger = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        panel.scrollTop = 0;
      } else if (
        event.target.closest('.tc-mega-close, [data-mega-close], .tc-mega-panel .tc-close')
      ) {
        closeMenu(true);
      } else if (!event.target.closest('.tc-mega-panel') || event.target.closest('a')) {
        closeMenu();
      }
    };

    const onKeydown = event => {
      if (event.defaultPrevented || doc.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') {
        closeMenu(true);
        return;
      }
      if (
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        event.target?.classList?.contains('tc-mega-trigger')
      ) {
        const triggers = [...menu.querySelectorAll('.tc-mega-trigger')];
        const index = triggers.indexOf(event.target);
        if (index < 0) return;
        event.preventDefault();
        const next =
          triggers[
            (index + (event.key === 'ArrowRight' ? 1 : -1) + triggers.length) % triggers.length
          ];
        next.focus();
      }
    };

    const onOutside = event => {
      if (!menu.contains(event.target)) closeMenu();
    };

    const onMediaChange = () => closeMenu();

    menu.addEventListener('click', onMenuClick);
    doc.addEventListener('keydown', onKeydown);
    doc.addEventListener('pointerdown', onOutside);
    doc.addEventListener('focusin', onOutside);
    desktopWidth.addEventListener('change', onMediaChange);

    cleanups.push(() => {
      closeMenu();
      menu.removeEventListener('click', onMenuClick);
      doc.removeEventListener('keydown', onKeydown);
      doc.removeEventListener('pointerdown', onOutside);
      doc.removeEventListener('focusin', onOutside);
      desktopWidth.removeEventListener('change', onMediaChange);
      mounted.delete(menu);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
