/**
 * Render key-value specification pairs into a <dl> container using safe DOM nodes.
 * Accepts either an iterable of [label, value] pairs or a plain record object.
 */
export function showDetails(container, rows) {
  container.replaceChildren();
  const entries = Array.isArray(rows) ? rows : Object.entries(rows || {});
  for (const [label, value] of entries) {
    if (!value) continue;
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    container.append(term, description);
  }
}
