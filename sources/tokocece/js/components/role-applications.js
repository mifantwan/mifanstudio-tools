import { createTextStorage, createJsonStorage } from './storage.js';
export const tracks = ['agen', 'mitra', 'partner'];
export const areaChoice = createJsonStorage('tc.preview.work-area', () => ({}));
export const identity = createTextStorage('tc.preview.identity', '', 'sessionStorage');
export const demoLogin = createTextStorage('tc.preview.demo', '', 'sessionStorage');
export const pendingEmail = createTextStorage('tc.preview.email', '', 'sessionStorage');
export const profiles = createJsonStorage('tc.preview.names', () => ({}));
export const applications = createJsonStorage(
  'tc.preview.paid-applications',
  () => [],
  'sessionStorage',
  Array.isArray,
);
export const owner = () => identity.read() || 'ayu@example.com';
export const states = {
  paid: 'Lunas · Lengkapi formulir',
  pending: 'Sedang ditinjau',
  approved: 'Disetujui',
  revise: 'Perlu perbaikan',
};
export function application(role) {
  return applications.read().find(a => a.owner === owner() && a.role === role);
}
export function permittedRoles() {
  const email = owner();
  const mine = applications.read().filter(a => a.owner === email);
  if (demoLogin.read() || (!identity.read() && !mine.length)) return null;
  const roles = mine.filter(a => a.payment && a.status === 'approved').map(a => a.role);
  return new Set(['user', ...roles]);
}
export function payRegistration(role, fee, method, email = owner()) {
  if (!tracks.includes(role) || !fee || !method) return false;
  const existing = applications.read().find(a => a.owner === email && a.role === role);
  if (existing) return Boolean(existing.payment);
  const list = applications.read();
  const id =
    'TC-' + role.toUpperCase() + '-' + Date.now().toString(36).toUpperCase() + '-' + list.length;
  const payment = { fee, method };
  return applications.write([
    { id, role, owner: email, status: 'paid', payment, data: [] },
    ...list,
  ]);
}
export function receipt(entry) {
  return 'Lunas · DOKU (simulasi) · ' + entry.payment.fee + ' · ' + entry.payment.method;
}
export function submitApplication(panel) {
  const role = panel.dataset.apply;
  const existing = application(role);
  if (!existing?.payment) return false;
  if (!['revise', 'paid'].includes(existing.status)) return true;
  const data = [
    ...panel.querySelectorAll(
      'input[id][required]:not([type=checkbox],[role=combobox]),select[data-region]',
    ),
  ].map(field => [
    field.closest('.tc-search-select')?.querySelector('label').textContent ||
      field.labels[0].textContent,
    field.value.trim(),
    field.id,
  ]);
  const record = { ...existing, status: 'pending', note: '', data };
  const saved = applications.write([
    record,
    ...applications.read().filter(a => a.id !== record.id),
  ]);
  if (!saved)
    panel.querySelector('[data-apply-error]').textContent =
      'Gagal menyimpan. Periksa penyimpanan sesi dan coba lagi.';
  return saved;
}

// A saved preference can only select one of this account's approved roles.
const preference = () => createTextStorage('tc.work-role.' + owner(), '', 'sessionStorage');
export function rememberWork(role) {
  if (tracks.includes(role)) preference().write(role);
}
export function preferredWork() {
  const allowed = permittedRoles();
  if (!allowed) return '';
  return (
    [preference().read(), ...tracks].find(key => tracks.includes(key) && allowed.has(key)) || ''
  );
}
