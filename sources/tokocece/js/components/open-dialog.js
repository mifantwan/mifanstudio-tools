// Use a non-interactive title so native focus never lands on Close during opening.
export default function openDialog(dialog) {
  const target = dialog.querySelector(
    '[autofocus]:not([data-dialog-close], [data-cart-close], .tc-close)',
  );
  if (!target) {
    const title = dialog.querySelector('h2, strong, [role="heading"]');
    if (title) {
      title.tabIndex = -1;
      title.autofocus = true;
    }
  }
  const doc = dialog.ownerDocument;
  const opener = doc.activeElement;
  dialog.showModal();
  if (!opener || opener === doc.body || dialog.contains(opener)) return;

  // Native close restores focus before the close event, including on Escape.
  const clear = () => opener.removeAttribute('data-dialog-return');
  const restored = () => {
    opener.setAttribute('data-dialog-return', '');
    opener.addEventListener('blur', clear, { once: true });
  };
  opener.addEventListener('focus', restored, { once: true });
  dialog.addEventListener(
    'close',
    () => {
      opener.removeEventListener('focus', restored);
    },
    { once: true },
  );
}
