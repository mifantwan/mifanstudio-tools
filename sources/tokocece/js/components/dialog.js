import openDialog from './open-dialog.js';

const mountedTriggers = new WeakSet();

export default function initDialogs(root = document) {
  const doc = root.ownerDocument || root;
  const mounted = [];
  const controller = new AbortController();
  for (const trigger of root.querySelectorAll('[aria-haspopup="dialog"][aria-controls]')) {
    if (mountedTriggers.has(trigger)) continue;
    const dialog = doc.getElementById(trigger.getAttribute('aria-controls'));
    if (!dialog?.showModal) continue;
    mountedTriggers.add(trigger);
    mounted.push(trigger);
    trigger.addEventListener('click', () => openDialog(dialog, trigger), {
      signal: controller.signal,
    });
  }
  return () => {
    controller.abort();
    for (const trigger of mounted) mountedTriggers.delete(trigger);
  };
}
