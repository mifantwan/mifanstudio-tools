// Layout and disclosure state are independent of the selected dashboard view.
export function bindAdminSidebar(shell, signal) {
  const toggle = shell.querySelector('.tc-admin-toggle');
  if (!toggle) return;
  const items = shell.querySelectorAll('.tc-admin-item');
  const menuId = toggle.getAttribute('aria-controls');
  const menu = (menuId && shell.ownerDocument.getElementById(menuId)) || shell.querySelector('nav');
  if (!menu) return;

  function expand(open) {
    shell.dataset.expanded = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    const label = open ? 'Ciutkan menu' : 'Perluas menu';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    for (const item of items) {
      if (open) item.removeAttribute('title');
      else item.title = item.getAttribute('aria-label');
    }
  }

  // Let the layout decide when the menu scrolls horizontally.
  function reveal(item, animate = false) {
    if (!item || menu.scrollWidth <= menu.clientWidth) return;
    const bounds = menu.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    // Leave visible tabs in place. A clipped tab must align with the dock's center snap point.
    if (target.left >= bounds.left - 1 && target.right <= bounds.right + 1) return;
    const offset = target.left + target.width / 2 - bounds.left - bounds.width / 2;
    const smooth = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    menu.scrollBy({ left: offset, behavior: smooth ? 'smooth' : 'instant' });
  }

  let expanded = false;
  toggle.addEventListener(
    'click',
    () => {
      expanded = !expanded;
      expand(expanded);
    },
    { signal },
  );

  menu.addEventListener('click', event => reveal(event.target.closest('.tc-admin-item'), true), {
    signal,
  });

  function updateEdges() {
    menu.toggleAttribute('data-more-left', menu.scrollLeft > 1);
    menu.toggleAttribute(
      'data-more-right',
      menu.scrollWidth - menu.clientWidth - menu.scrollLeft > 1,
    );
  }

  function syncLayout() {
    const docked = !toggle.getClientRects().length;
    expand(docked || expanded);
    const current = menu.querySelector('[aria-pressed="true"]');
    if (!docked && current && menu.scrollHeight > menu.clientHeight) {
      const distance = current.getBoundingClientRect().top - menu.getBoundingClientRect().top;
      if (distance < 0 || distance + current.offsetHeight > menu.clientHeight)
        menu.scrollTop += distance - (menu.clientHeight - current.offsetHeight) / 2;
    }
    if (docked) {
      reveal(current);
      updateEdges();
    }
  }

  menu.addEventListener('scroll', updateEdges, { passive: true, signal });
  window.addEventListener('resize', syncLayout, { signal });
  syncLayout();
  shell.ownerDocument.fonts.ready.then(() => {
    if (!signal.aborted) syncLayout();
  });
}
