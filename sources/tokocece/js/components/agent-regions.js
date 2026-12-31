import { createJsonStorage } from './storage.js';

// This preview has one dispatch slot for the account holding AG-104.
export const regionRequests = createJsonStorage(
  'tc.agen.regions',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export function latestRegion(email, approvedOnly = false) {
  return regionRequests
    .read()
    .find(r => r.email === email && (!approvedOnly || r.status === 'approved'));
}
export function approvedCity() {
  return regionRequests.read().find(r => r.status === 'approved')?.proposed.city;
}
export function locationText(a) {
  return [a.street, a.district, a.city, a.province, a.postal].filter(Boolean).join(', ');
}
export function requestRegion(email, before, proposed) {
  const list = regionRequests.read();
  if (list.some(r => r.email === email && r.status === 'pending'))
    return 'Permintaan sebelumnya masih ditinjau.';
  if (locationText(before) === locationText(proposed))
    return 'Ubah alamat wilayah sebelum mengajukan permintaan.';
  const request = {
    id: Date.now() + '-' + list.length,
    email,
    before,
    proposed,
    status: 'pending',
  };
  return regionRequests.write([request, ...list])
    ? ''
    : 'Permintaan belum tersimpan. Periksa penyimpanan sesi.';
}
export function cancelRegionRequest(email) {
  const list = regionRequests.read();
  const next = list.filter(r => !(r.email === email && r.status === 'pending'));
  return next.length !== list.length && regionRequests.write(next);
}
