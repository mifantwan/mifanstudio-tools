import openDialog from '../components/open-dialog.js';

export function bindAdminShortcuts(shell, signal, onSelect) {
  const rail = shell.querySelector('.tc-admin-rail');
  const drawer = shell.querySelector('#admin-shortcuts');
  const toggle = shell.querySelector('.tc-admin-toggle');
  const shortcuts = rail.querySelector('.tc-admin-shortcuts');
  const title = shortcuts.querySelector('#admin-drawer-title');
  const menus = [...shortcuts.querySelectorAll('[data-section]')];
  const triggers = [...shell.querySelectorAll('.tc-admin-item')].filter(item =>
    menus.some(menu => menu.dataset.section === item.dataset.item),
  );
  let mobile;
  let active;

  function syncLayout() {
    const docked = !toggle.getClientRects().length;
    if (mobile === docked) return;
    mobile = docked;
    if (drawer.open) drawer.close();
    const host = mobile ? drawer : rail;
    host.append(shortcuts);
    for (const button of triggers) {
      if (mobile) {
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', drawer.id);
      } else {
        button.removeAttribute('aria-haspopup');
        button.removeAttribute('aria-controls');
      }
    }
  }

  for (const menu of menus) {
    menu.addEventListener(
      'click',
      event => {
        const button = event.target.closest('.tc-admin-subitem');
        if (!button) return;
        for (const option of menu.children)
          option.setAttribute('aria-pressed', String(option === button));
        onSelect(active, button.hasAttribute('data-overview') ? null : button);
        if (drawer.open) drawer.close();
      },
      { signal },
    );
  }
  drawer.addEventListener(
    'click',
    event => {
      if (
        event.target.closest('.tc-close') ||
        (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right)
      )
        drawer.close();
    },
    { signal },
  );
  window.addEventListener('resize', syncLayout, { signal });
  syncLayout();
  signal.addEventListener(
    'abort',
    () => {
      if (drawer.open) drawer.close();
      rail.append(shortcuts);
    },
    { once: true },
  );

  return (item, open) => {
    // The breakpoint can change before the resize event reaches the drawer.
    syncLayout();
    active = item;
    const current = menus.find(menu => menu.dataset.section === item.dataset.item);
    rail.hidden = !current;
    for (const menu of menus) menu.hidden = menu !== current;
    if (!current) return;
    title.textContent = item.getAttribute('aria-label');
    const selected = current.querySelector('[aria-pressed="true"]') || current.firstElementChild;
    for (const button of current.children)
      button.setAttribute('aria-pressed', String(button === selected));
    current.scrollTop = 0;
    if (mobile && open) openDialog(drawer);
  };
}
