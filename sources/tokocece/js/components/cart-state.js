import { requestFee, requestFees } from '../../services/fees.mjs';
import { formatRupiah } from './amount.js';
import { createJsonStorage } from './storage.js';

export const directStore = createJsonStorage(
  'tokocece.direct.v1',
  () => [],
  'sessionStorage',
  Array.isArray,
);
const storage = createJsonStorage('tokocece.cart.v1', () => []);

function validLine(line) {
  if (
    typeof line?.name !== 'string' ||
    !Number.isFinite(line.price) ||
    !Number.isSafeInteger(line.quantity) ||
    line.quantity < 1
  )
    return false;
  if (line.service && !Array.isArray(line.amount)) return false;
  return line.rows == null || (Array.isArray(line.rows) && line.rows.every(Array.isArray));
}

// Older previews may have saved incomplete lines. Keep the usable ones on reload.
function refreshLegacyFee(line) {
  if (!line.pricePending || !Object.hasOwn(requestFees, line.service)) return line;
  const { pricePending, payOnSite, next, ...updated } = line;
  const video = line.rows?.some(
    ([name, value]) => name === 'Panggilan video' && String(value).startsWith('Ya'),
  );
  if (line.service === 'titip-cari') updated.rows = [...(line.rows || []), line.amount];
  updated.price = requestFee(line.service, video);
  updated.amount = ['Biaya jasa', formatRupiah(updated.price)];
  return updated;
}
export const cartStore = {
  read() {
    const lines = storage.read();
    return Array.isArray(lines) ? lines.filter(validLine).map(refreshLegacyFee) : [];
  },
  write: storage.write,
};

export function updateCart(items, target = document) {
  const saved = cartStore.write(items);
  const bus = target.ownerDocument || target;
  bus.dispatchEvent(new CustomEvent('tc:cart-updated', { detail: items }));
  return saved;
}
