import { samples as existing } from '../accounts/order-samples.mjs';
import { catalogRecords } from '../ssr/catalog-data.mjs';
import { requestFees } from '../services/fees.mjs';
import { extraOrders } from './order-actions.mjs';

const areas = ['Kota Malang', 'Kota Batu', 'Surabaya', 'Sidoarjo', 'Blitar', 'Kediri', 'Pasuruan'];
const methods = ['QRIS', 'Transfer bank', 'Virtual account'];
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
function makeOrder({ id, type, sequence, step, stages }, index) {
  const product = type === 'product';
  const sourcing = type === 'sourcing';
  const purchase = type === 'purchase';
  const item =
    type === 'inspection' && sequence === 6
      ? catalogRecords[10]
      : type === 'inspection' && sequence === 11
        ? catalogRecords[14]
        : purchase
          ? catalogRecords[[14, 10, 2][index - 46]]
          : catalogRecords[
              product ? sequence : (sequence * 5 + (sourcing ? 3 : 1)) % catalogRecords.length
            ];
  const venue =
    type === 'inspection'
      ? item.category === 'laptop' && sequence !== 5
        ? 'seller'
        : 'store'
      : undefined;
  const start = Date.UTC(2026, 11, 17, 18) - index * 8 * 3600000;
  function stamp(stage) {
    const time = new Date(start + [0, 0.25, 1, 3, 27, 31][stage] * 3600000);
    return (
      dateFormat.format(time) + ' · ' + time.toISOString().slice(11, 16).replace(':', '.') + ' WIB'
    );
  }
  const payment = stages.indexOf('Pembayaran diterima');
  return {
    id,
    step,
    date: dateFormat.format(start),
    venue,
    category: item.category,
    purchase,
    name: product
      ? item.title
      : purchase
        ? 'Titip Beli · ' + item.title
        : sourcing
          ? 'Titip Cari'
          : (venue === 'seller' ? 'COD · ' : 'Inspeksi toko · ') + item.title,
    spec:
      product || purchase
        ? item.spec
        : sourcing
          ? item.title + ' · ' + item.spec
          : venue === 'seller'
            ? 'COD di lokasi penjual'
            : 'Pemeriksaan di toko mitra',
    service: !product,
    sourcing,
    icon: sourcing ? 'search' : 'shield',
    price: product || purchase ? item.price : requestFees[sourcing ? 'titip-cari' : 'inspeksi'],
    fee: product ? [15000, 20000, 25000][sequence % 3] : 0,
    method: methods[index % methods.length],
    paid: step >= payment ? stamp(payment) : null,
    address: areas[index % areas.length],
    carrier: product ? ['JNE', 'J&T', 'SiCepat'][sequence % 3] : null,
    delivery: 'Reguler',
    number: product && step >= 3 ? 'MLG' + id.slice(3) + '1226' : null,
    eta: type === 'inspection' && step >= 2 ? stamp(3) : null,
    progress: stages.map((stage, i) => [stage, stamp(i)]),
  };
}
export const samples = [...existing, ...extraOrders.map(makeOrder)];
