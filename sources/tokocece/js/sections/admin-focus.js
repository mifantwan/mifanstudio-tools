// Keep focused controls clear of the dashboard toolbar and dock.
export function bindDashboardFocus(shell, signal) {
  const listen = { capture: true, signal };
  shell.addEventListener(
    'focusin',
    event => {
      const field = event.target;
      if (!field.closest('.tc-admin-main') || field.closest('dialog')) return;
      requestAnimationFrame(() => {
        if (signal.aborted || field !== document.activeElement) return;
        const rect = field.getBoundingClientRect();
        const dock = shell.querySelector('.tc-admin-sidebar').getBoundingClientRect();
        const bar = shell.querySelector('.tc-work-toolbar');
        const crumbs = shell.querySelector('.tc-crumbs')?.getBoundingClientRect();
        const top = Math.max(
          crumbs?.bottom || 0,
          bar && !bar.contains(field) ? bar.getBoundingClientRect().bottom : 0,
        );
        const floating = [
          ...shell.querySelectorAll(
            '.tc-floating-action:not([hidden]),.tc-theme-switch:not([hidden])',
          ),
        ]
          .map(el => el.getBoundingClientRect())
          .filter(
            box =>
              box.width &&
              rect.right > box.left &&
              rect.left < box.right &&
              rect.bottom > box.top &&
              rect.top < box.bottom,
          );
        const bottom = Math.min(
          dock.top > 0 ? dock.top : innerHeight,
          ...floating.map(box => box.top),
        );
        if (rect.bottom > bottom || rect.top < top)
          field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      });
    },
    listen,
  );
}
