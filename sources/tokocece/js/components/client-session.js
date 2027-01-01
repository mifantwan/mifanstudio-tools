import { createJsonStorage } from './storage.js';
import { currentRole } from './account-view.js';
import { identity, permittedRoles, owner } from './role-applications.js';
import { installation, services, sampleKeys } from '../../regional/client.mjs';

// Only the sample main-server record crosses tabs. No key material is persisted.
export const registry = createJsonStorage(
  'tokocece.client.registry.v2',
  () => null,
  'localStorage',
);
const session = createJsonStorage('tokocece.client.lease.v2', () => null);
const save = value => registry.write(value, { throwOnError: true });
export function clearClientSession() {
  session.write(null);
}
export const reviewer = () =>
  Boolean(
    identity.read() && currentRole() === 'administrator' && permittedRoles()?.has('administrator'),
  );
const matches = item => item?.client === installation.client && item.cluster === installation.id;
export function previewState(item = registry.read()) {
  if (!matches(item)) return 'connect';
  if (
    !item.id ||
    !item.actor ||
    !Number.isFinite(item.expires) ||
    item.expires <= Date.now() ||
    item.status === 'revoked'
  )
    return 'expired';
  if (item.status === 'denied') return 'denied';
  if (item.status === 'pending') return 'pending';
  return item.status === 'approved' && item.reviewer && item.reviewer !== item.actor
    ? 'connected'
    : 'denied';
}
export function registerPreview(keyId, pairingKey) {
  if (
    keyId !== sampleKeys.keyId ||
    pairingKey !== sampleKeys.pairingKey ||
    reviewer() ||
    permittedRoles()?.has('partner') === false
  )
    throw Error('Periksa kunci pemasangan dan ID kunci.');
  const state = previewState();
  if (['pending', 'connected'].includes(state)) return state;
  clearClientSession();
  save({
    id: crypto.randomUUID(),
    cluster: installation.id,
    client: installation.client,
    actor: owner(),
    status: 'pending',
    expires: Date.now() + 86400000,
  });
  return 'pending';
}
export function decideClient(id, status) {
  const item = registry.read();
  const from = previewState(item);
  if (
    !reviewer() ||
    !id ||
    item?.id !== id ||
    item.actor === owner() ||
    !(
      (from === 'pending' && ['approved', 'denied'].includes(status)) ||
      (from === 'connected' && status === 'revoked')
    )
  )
    throw Error('Permintaan berubah atau akses ditolak.');
  save({ ...item, status, reviewer: owner(), decided: Date.now(), expires: Date.now() + 86400000 });
}
export function disconnectPreview() {
  const item = registry.read();
  if (previewState(item) !== 'connected' || item.actor !== owner()) throw Error('Akses ditolak.');
  save({ ...item, status: 'revoked' });
  clearClientSession();
}
export function validateSync(data, host, cluster) {
  if (
    !host ||
    !cluster ||
    data?.client !== host ||
    data.cluster !== cluster ||
    data.authenticated !== true ||
    data.role !== 'partner'
  )
    return 'denied';
  if (data.status === 'pending') return 'pending';
  if (data.status !== 'approved') return 'denied';
  if (!Number.isFinite(data.expires) || data.expires <= Date.now()) return 'expired';
  if (
    !data.id ||
    !Object.keys(services).every(key => data.services?.[key] === true) ||
    !['paused', 'available'].includes(data.availability)
  )
    return 'offline';
  return 'connected';
}
export function previewSync(availability) {
  if (globalThis.navigator?.onLine === false) return 'offline';
  const item = registry.read();
  const state = previewState(item);
  if (state !== 'connected') return state;
  if (item.actor !== owner()) return 'denied';
  const snapshot = {
    ...item,
    authenticated: true,
    role: 'partner',
    availability: availability ?? item.availability ?? 'available',
    services: Object.fromEntries(Object.keys(services).map(key => [key, true])),
  };
  if (availability && !['available', 'paused'].includes(availability)) return 'denied';
  if (availability && item.availability !== availability) save({ ...item, availability });
  return acceptSync(snapshot, installation.client, installation.id, true);
}
function acceptSync(data, host, cluster, preview = false) {
  const state = validateSync(data, host, cluster);
  if (state === 'connected')
    session.write(
      {
        id: data.id,
        preview,
        client: host,
        cluster,
        owner: owner(),
        availability: data.availability,
        expires: Math.min(data.expires, Date.now() + 60000),
      },
      { throwOnError: true },
    );
  else clearClientSession();
  return state;
}
export function serviceReady(cluster, operator = owner()) {
  const lease = session.read();
  return Boolean(
    lease &&
    connected(cluster, lease.preview, globalThis.location?.hostname ?? lease.client, operator),
  );
}
export function connected(cluster, preview, host, operator = owner()) {
  const lease = session.read();
  if (
    !lease ||
    !lease.id ||
    typeof preview !== 'boolean' ||
    !Number.isFinite(lease.expires) ||
    lease.preview !== preview ||
    lease.cluster !== cluster ||
    lease.owner !== operator ||
    lease.expires <= Date.now() ||
    globalThis.navigator?.onLine === false
  )
    return false;
  if (!preview) return lease.client === host;
  const item = registry.read();
  return (
    previewState(item) === 'connected' &&
    lease.client === item.client &&
    lease.id === item.id &&
    item.actor === operator
  );
}
export const remainingLease = () => Math.max(0, (session.read()?.expires ?? 0) - Date.now());
export const syncedAvailability = () => session.read()?.availability;
export async function mainRequest(action, body, signal, request = fetch) {
  const response = await request('/auth/main/' + action, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    signal,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-CSRF-Token': globalThis.document?.querySelector('meta[name=csrf-token]')?.content || '',
    },
    body: JSON.stringify(body),
  });
  if (response.status === 401) return { error: 'expired' };
  if (response.status === 403) return { error: 'denied' };
  if (!response.ok) return { error: 'offline' };
  return response.json();
}
export async function syncClient(
  preview,
  cluster,
  availability,
  request = fetch,
  host = location.hostname,
) {
  let state;
  try {
    if (preview) state = cluster === installation.id ? previewSync(availability) : 'denied';
    else {
      const data = await mainRequest('sync', { availability }, AbortSignal.timeout(10000), request);
      state = data.error
        ? ['denied', 'expired'].includes(data.error)
          ? data.error
          : 'offline'
        : acceptSync(data, host, cluster);
    }
  } catch {
    state = 'offline';
  }
  if (state !== 'connected') clearClientSession();
  return state;
}
