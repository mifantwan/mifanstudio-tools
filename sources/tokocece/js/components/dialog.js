import openDialog from './open-dialog.js';

const dialogBindings = new WeakMap();
const mountedTriggers = new WeakSet();

export default function initDialogs(root = document) {
  const cleanups = [];
  const doc = root.ownerDocument || root;

  for (const trigger of root.querySelectorAll('[aria-haspopup="dialog"][aria-controls]')) {
    if (mountedTriggers.has(trigger)) continue;
    const dialogId = trigger.getAttribute('aria-controls');
    const dialog = doc.getElementById(dialogId);
    if (!dialog || typeof dialog.showModal !== 'function') continue;

    mountedTriggers.add(trigger);

    const onTriggerClick = () => {
      openDialog(dialog);
      for (const btn of doc.querySelectorAll(
        `[aria-haspopup="dialog"][aria-controls="${dialogId}"]`,
      )) {
        btn.setAttribute('aria-expanded', 'true');
      }
    };
    trigger.addEventListener('click', onTriggerClick);
    cleanups.push(() => {
      trigger.removeEventListener('click', onTriggerClick);
      mountedTriggers.delete(trigger);
    });

    let binding = dialogBindings.get(dialog);
    if (!binding) {
      const onDialogClick = event => {
        const rect = dialog.getBoundingClientRect();
        // Non-pointer/keyboard activations report detail === 0 at (0, 0); do not treat as backdrop click.
        const outside =
          event.target === dialog &&
          event.detail !== 0 &&
          (event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom);
        if (outside || event.target.closest('[data-dialog-close], [data-cart-close], .tc-close')) {
          dialog.close();
        }
      };

      const onDialogClose = () => {
        for (const btn of doc.querySelectorAll(
          `[aria-haspopup="dialog"][aria-controls="${dialogId}"]`,
        )) {
          btn.setAttribute('aria-expanded', 'false');
        }
      };

      dialog.addEventListener('click', onDialogClick);
      dialog.addEventListener('close', onDialogClose);
      binding = {
        count: 0,
        teardown() {
          dialog.removeEventListener('click', onDialogClick);
          dialog.removeEventListener('close', onDialogClose);
          dialogBindings.delete(dialog);
        },
      };
      dialogBindings.set(dialog, binding);
    }

    binding.count += 1;
    cleanups.push(() => {
      binding.count -= 1;
      if (binding.count <= 0) binding.teardown();
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
