import { createJsonStorage } from './storage.js';

// Private, same-tab demo. A live invitation needs a server-side authorization check.
const passes = createJsonStorage('tc.preview.visits', () => [], 'sessionStorage', Array.isArray);
export function issuePass(visit) {
  const now = Date.now();
  const active = passes.read().filter(pass => pass.expires > now);
  const existing = active.find(
    pass =>
      pass.orderId === visit.orderId &&
      pass.slot === visit.slot &&
      pass.agent.code === visit.agent.code &&
      pass.location === visit.location,
  );
  if (existing) return existing;
  const { orderId, slot, location, device, agent, scheduleText, serviceLabel } = visit;
  const expires = Date.parse(slot + ':00+07:00') + 4 * 3600000;
  if (!Number.isFinite(expires) || expires <= now) return null;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), n =>
    n.toString(16).padStart(2, '0'),
  ).join('');
  const pass = {
    token,
    sellerDelivery: Boolean(visit.sellerDelivery),
    expires,
    orderId,
    slot,
    location,
    device,
    agent,
    scheduleText,
    serviceLabel,
    code: crypto.getRandomValues(new Uint32Array(1))[0].toString().slice(-6).padStart(6, '0'),
  };
  return passes.write([...active.filter(item => item.orderId !== orderId), pass]) ? pass : null;
}
export function lookupPass(token) {
  return passes.read().find(pass => pass.token === token && pass.expires > Date.now());
}
export function revokePass(id) {
  return passes.write(passes.read().filter(pass => pass.orderId !== id));
}
