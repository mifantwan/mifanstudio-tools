import { routeFor } from '../../components/regional-directory.js';
import { allocate, candidates } from '../../../services/dispatch.mjs';
import { jakartaNow } from '../../../administrator/booking.mjs';
import { readOrders } from '../../components/order-store.js';
import { requestFee } from '../../../services/fees.mjs';
export function paymentError(order) {
  if (!order.id && routeFor(order)?.cluster === 'unassigned')
    return 'Wilayah layanan belum tersedia. Pilih satu wilayah aktif untuk setiap pesanan.';
  const inspection = order.items.find(line => line.service === 'inspeksi');
  if (inspection) {
    const b = inspection.booking;
    const fee = requestFee('inspeksi', new Map(inspection.rows).get('Panggilan video') === 'Ya');
    if (
      !b ||
      !candidates(b, Boolean(order.id)).some(person => person.code === b.agentCode) ||
      b.slot <= jakartaNow() ||
      order.items.length !== 1 ||
      inspection.quantity !== 1 ||
      inspection.price !== fee
    )
      return 'Periksa kembali jadwal dan biaya melalui formulir inspeksi.';
    const assigned = allocate(
      b,
      readOrders().filter(o => o.status === 'pending' || o.status === 'paid'),
      order.id,
    );
    if (!assigned || (assigned.code !== b.agentCode && !order.id))
      return 'Ketersediaan petugas berubah. Buka kembali formulir inspeksi untuk memilih waktu.';
    if (
      order.id &&
      readOrders().some(
        o =>
          o.id !== order.id &&
          ['pending', 'paid'].includes(o.status) &&
          o.items.some(
            item => item.booking?.slot === b.slot && item.booking.agentCode === b.agentCode,
          ),
      )
    )
      return 'Jadwal sudah terisi. Pilih waktu lain sebelum membayar.';
  }
  return '';
}
