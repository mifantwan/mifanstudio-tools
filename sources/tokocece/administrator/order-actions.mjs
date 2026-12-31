// Each step pairs an administrator action with the resulting order status.
export const workflows = {
  'TC-1042': [
    ['Tandai paket diterima', 'Paket diterima'],
    ['Selesaikan pesanan', 'Selesai'],
  ],
  'TC-1041': [
    ['Mulai inspeksi', 'Inspeksi berlangsung'],
    ['Selesaikan inspeksi', 'Inspeksi selesai'],
  ],
  'TC-1039': [
    ['Konfirmasi pembayaran', 'Pembayaran diterima'],
    ['Mulai pencarian', 'Dalam pencarian'],
    ['Tandai pilihan terkirim', 'Pilihan terkirim'],
  ],
  'TC-1035': [['Selesaikan pesanan', 'Selesai']],
};

// Keep the extra administrator fixtures independent of the customer order history.
const paths = {
  product: [
    [null, 'Pesanan diterima'],
    ['Konfirmasi pembayaran', 'Pembayaran diterima'],
    ['Siapkan paket', 'Paket disiapkan'],
    ['Tandai dikirim', 'Dalam pengiriman'],
    ['Tandai paket diterima', 'Paket diterima'],
    ['Selesaikan pesanan', 'Selesai'],
  ],
  inspection: [
    [null, 'Permintaan diterima'],
    ['Konfirmasi pembayaran', 'Pembayaran diterima'],
    ['Konfirmasi jadwal', 'Terjadwal'],
    ['Mulai inspeksi', 'Inspeksi berlangsung'],
    ['Selesaikan inspeksi', 'Inspeksi selesai'],
  ],
  purchase: [
    [null, 'Permintaan titip beli'],
    ['Catat persetujuan harga pelanggan', 'Harga disetujui'],
    ['Konfirmasi pembayaran', 'Pembayaran diterima'],
    ['Catat pembelian', 'Barang dibeli'],
    ['Bagikan laporan pembelian', 'Laporan pembelian selesai'],
  ],
  sourcing: [
    [null, 'Permintaan diterima'],
    ['Periksa pembayaran', 'Menunggu verifikasi'],
    ['Konfirmasi pembayaran', 'Pembayaran diterima'],
    ['Mulai pencarian', 'Dalam pencarian'],
    ['Tandai pilihan terkirim', 'Pilihan terkirim'],
  ],
};

const rotation = ['product', 'inspection', 'product', 'sourcing'];
export const extraOrders = Array.from({ length: 49 }, (_, index) => {
  const id = 'TC-' + (1034 - index);
  const type = index >= 46 ? 'purchase' : rotation[index % rotation.length];
  const sequence = type === 'product' ? Math.floor(index / 2) : Math.floor(index / 4);
  const path = paths[type];
  const step = type === 'purchase' ? [0, 2, 3][index - 46] : sequence % path.length;
  workflows[id] = path.slice(step + 1);
  return { id, type, sequence, step, stages: path.map(([, stage]) => stage) };
});
