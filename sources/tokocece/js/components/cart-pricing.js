import { formatRupiah } from './amount.js';

export const DEFAULT_DISCOUNT_AMOUNT = 100000;

export function calculateCartTotals(items, threshold, discountAmount = DEFAULT_DISCOUNT_AMOUNT) {
  const sum = items.reduce((total, line) => total + line.price * line.quantity, 0);
  const eligible = items.reduce(
    (total, line) =>
      line.service || line.prepaidService ? total : total + line.price * line.quantity,
    0,
  );
  const discount = threshold > 0 && eligible >= threshold ? discountAmount : 0;
  return { eligible, discount, total: sum - discount };
}

export function buildOrderSnapshot(items, total, discount) {
  const rows = items.flatMap(line => [
    [
      line.name,
      [
        line.spec,
        line.plan,
        line.quantity + ' unit',
        line.service ? line.amount.join(' · ') : formatRupiah(line.price * line.quantity),
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    ...(line.rows || []),
  ]);
  if (discount) rows.push(['Diskon produk', '−' + formatRupiah(discount)]);
  return {
    name: items.length === 1 ? items[0].name : 'Keranjang',
    amount: ['Estimasi total', formatRupiah(total)],
    rows,
    next:
      items
        .map(line => line.next)
        .filter(Boolean)
        .join(' ') || 'Menunggu konfirmasi stok dan ongkir.',
  };
}
