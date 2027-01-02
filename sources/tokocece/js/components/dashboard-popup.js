// The dashboard bundles share one visible notification per document.
const activePopup = Symbol.for('tokocece.dashboardPopup');

export function showPopup(node, { signal, trigger, onDismiss } = {}) {
  if (signal?.aborted) return;
  const doc = node.ownerDocument;
  doc[activePopup]?.();
  const opener = trigger || doc.activeElement;
  const timer = setTimeout(dismiss, 3000);
  const close = node.querySelector('[data-inspection-dismiss]');
  doc[activePopup] = dismiss;
  node.classList.add('tc-dashboard-popup');
  node.hidden = false;
  close?.addEventListener('click', dismiss);
  signal?.addEventListener('abort', dismiss, { once: true });
  doc.defaultView.addEventListener('pagehide', dismiss, { once: true });

  function dismiss() {
    if (doc[activePopup] !== dismiss) return;
    delete doc[activePopup];
    clearTimeout(timer);
    signal?.removeEventListener('abort', dismiss);
    close?.removeEventListener('click', dismiss);
    doc.defaultView.removeEventListener('pagehide', dismiss);
    if (node.contains(doc.activeElement)) opener?.focus({ preventScroll: true });
    node.hidden = true;
    onDismiss?.();
  }
  return dismiss;
}

export function notifyDashboard(text, signal) {
  if (!text || signal?.aborted) return;
  const host = document.querySelector('dialog[open]') || document.body;
  const node = document.createElement('div');
  node.setAttribute('role', 'status');
  node.setAttribute('aria-atomic', 'true');
  host.append(node);
  showPopup(node, { signal, onDismiss: () => node.remove() });
  node.textContent = text;
}
