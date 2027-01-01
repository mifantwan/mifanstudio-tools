// Give the dialog's own title initial focus. The browser restores the opener
// on close and decides whether keyboard focus needs a visible indicator.
export default function openDialog(dialog) {
  if (dialog.open) return;
  const label = dialog.getAttribute('aria-labelledby')?.split(/\s+/)[0];
  const title =
    (label && dialog.querySelector('#' + CSS.escape(label))) ||
    dialog.querySelector('h2, [role="heading"], strong');
  if (title && !dialog.querySelector('[autofocus]')) {
    title.tabIndex = -1;
    title.autofocus = true;
  }
  dialog.showModal();
}
