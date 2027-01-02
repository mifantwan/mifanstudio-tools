// One native modal lifecycle for static and dynamically mounted panels.
const sessions = new WeakMap();

function dismiss(event) {
  const dialog = event.currentTarget;
  if (event.target.closest('dialog') !== dialog) return;
  if (event.target.closest('[data-dialog-close], [data-cart-close]')) {
    dialog.close();
    return;
  }
  if (event.target !== dialog || !event.detail) return;
  const box = dialog.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    dialog.close();
}

export default function openDialog(dialog, opener = dialog.ownerDocument.activeElement) {
  if (dialog.open) return;
  const doc = dialog.ownerDocument;
  const id = dialog.getAttribute('aria-labelledby')?.split(/\s+/)[0];
  const title =
    (id && dialog.querySelector('#' + CSS.escape(id))) ||
    dialog.querySelector('h2, [role="heading"], .tc-dialog-top strong, .tc-mobile-top strong');
  const target = dialog.querySelector('[autofocus]') || title;
  if (target === title && title) {
    title.tabIndex = -1;
    title.autofocus = true;
  }
  // Close events are queued. Retire an earlier session before a rapid reopen.
  sessions.get(dialog)?.abort();
  const session = new AbortController();
  sessions.set(dialog, session);
  const { signal } = session;
  const controls = opener?.getAttribute('aria-controls') === dialog.id;
  dialog.addEventListener('click', dismiss, { signal });
  dialog.addEventListener(
    'close',
    () => {
      if (dialog.open) return;
      session.abort();
      sessions.delete(dialog);
      if (controls) opener.setAttribute('aria-expanded', 'false');
      // A successful action may have deliberately moved focus to a result.
      if (
        opener?.isConnected &&
        opener !== doc.body &&
        (doc.activeElement === doc.body || dialog.contains(doc.activeElement))
      ) {
        opener.focus({ preventScroll: true });
      }
    },
    { signal },
  );
  if (controls) opener.setAttribute('aria-expanded', 'true');
  dialog.showModal();
  dialog.scrollTop = 0;
  if (target && doc.activeElement !== target) target.focus({ preventScroll: true });
}
