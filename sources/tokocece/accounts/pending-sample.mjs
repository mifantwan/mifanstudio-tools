import { requestFees } from '../services/fees.mjs';
export const pendingSample = {
  id: 'TC-1039',
  name: 'Titip Cari',
  date: '25 Des 2026',
  spec: 'Laptop untuk kuliah · RAM 16 GB',
  icon: 'search',
  service: true,
  sourcing: true,
  price: requestFees['titip-cari'],
  fee: 0,
  method: 'Transfer bank',
  step: 1,
  progress: [
    ['Permintaan diterima', '25 Des · 11.30 WIB'],
    ['Menunggu verifikasi', 'Pencarian belum dimulai. Tim menunggu konfirmasi pembayaran jasa.'],
    ['Pencarian perangkat', 'Tim mencari pilihan sesuai kebutuhan dan anggaranmu.'],
    ['Tinjau pilihan', 'Periksa kondisi dan harga sebelum membeli.'],
  ],
};
