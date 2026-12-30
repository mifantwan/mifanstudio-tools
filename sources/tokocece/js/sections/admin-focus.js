// Keep activation separate from keyboard navigation and validation feedback.
export function bindDashboardFocus(shell, signal) {
  const listen = { capture: true, signal };
  shell.addEventListener('pointerdown', () => (shell.dataset.pointer = ''), listen);
  shell.addEventListener(
    'keydown',
    event => {
      if (
        event.key === 'Tab' ||
        event.key.startsWith('Arrow') ||
        ['Home', 'End'].includes(event.key)
      )
        delete shell.dataset.pointer;
    },
    listen,
  );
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
        const top =
          bar && !bar.contains(field) ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
        const right = shell.querySelector('.tc-role-switch').getBoundingClientRect();
        const bottom = Math.min(
          dock.top > 0 ? dock.top : innerHeight,
          rect.right > right.left ? right.top : innerHeight,
        );
        if (rect.bottom > bottom || rect.top < top)
          field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      });
    },
    listen,
  );
}
