export function sellerNotice(reply) {
  if (reply === 'confirmed') return 'Penjual menyetujui jadwal';
  if (reply === 'contact') return 'Penjual minta dihubungi';
  if (reply === 'invited') return 'Menunggu balasan penjual';
  return 'Mitra menerima tugas · Undangan belum dikirim';
}
