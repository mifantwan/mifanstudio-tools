export const requestFees = { 'titip-cari': 100000, inspeksi: 100000 };
export const videoFee = 20000;
export function requestFee(service, video = false) {
  return requestFees[service] + (service === 'inspeksi' && video ? videoFee : 0);
}
