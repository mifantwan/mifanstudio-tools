import { createJsonStorage } from './storage.js';

// This preview has one dispatch slot for the account holding AG-104.
export const regionRequests = createJsonStorage(
  'tc.agen.regions',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export function latestRegion(email, approvedOnly = false, role = 'agen') {
  return regionRequests
    .read()
    .find(
      r =>
        r.email === email &&
        (r.role || 'agen') === role &&
        (!approvedOnly || r.status === 'approved'),
    );
}
export function approvedCity(email = 'ayu@example.com', role = 'agen') {
  return latestRegion(email, true, role)?.proposed.city;
}
export function locationText(a) {
  return [a.street, a.district, a.city, a.province, a.postal].filter(Boolean).join(', ');
}
export function requestRegion(email, before, proposed, role = 'agen') {
  const list = regionRequests.read();
  if (latestRegion(email, false, role)?.status === 'pending')
    return 'Permintaan sebelumnya masih ditinjau.';
  if (locationText(before) === locationText(proposed))
    return 'Ubah alamat wilayah sebelum mengajukan permintaan.';
  const request = {
    id: Date.now() + '-' + list.length,
    email,
    role,
    before,
    proposed,
    status: 'pending',
  };
  return regionRequests.write([request, ...list])
    ? ''
    : 'Permintaan belum tersimpan. Periksa penyimpanan sesi.';
}
export function cancelRegionRequest(email, role = 'agen') {
  const list = regionRequests.read();
  const next = list.filter(
    r => !(r.email === email && (r.role || 'agen') === role && r.status === 'pending'),
  );
  return next.length !== list.length && regionRequests.write(next);
}
