export async function copyText(value, fallbackNode) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    if (typeof fallbackNode?.select === 'function') {
      fallbackNode.select();
    } else if (fallbackNode) {
      fallbackNode.ownerDocument?.defaultView?.getSelection()?.selectAllChildren(fallbackNode);
    }
    return false;
  }
}
