// History traversal can restore a focused control with the page. Keep the
// caret and tab order intact, and reveal focus again on the first interaction.
export default function initRestoredFocus(root = document) {
  const doc = root.ownerDocument || root;
  const view = doc.defaultView;
  let restored;
  let interacted = false;
  function onInteraction() {
    interacted = true;
    clear();
  }
  function clear() {
    if (!restored) return;
    restored.removeAttribute('data-restored-focus');
    restored.removeEventListener('blur', clear);
    restored = null;
  }
  function onShow(event) {
    clear();
    const type = view.performance.getEntriesByType('navigation')[0]?.type;
    if (!event.persisted && (interacted || !['reload', 'back_forward'].includes(type))) return;
    const field = doc.activeElement;
    if (!field || field === doc.body || field.closest('dialog, [aria-invalid="true"]')) return;
    restored = field;
    restored.setAttribute('data-restored-focus', '');
    restored.addEventListener('blur', clear);
  }
  doc.addEventListener('keydown', onInteraction, true);
  doc.addEventListener('pointerdown', onInteraction, true);
  view.addEventListener('pageshow', onShow);
  return () => {
    doc.removeEventListener('keydown', onInteraction, true);
    doc.removeEventListener('pointerdown', onInteraction, true);
    view.removeEventListener('pageshow', onShow);
    clear();
  };
}
