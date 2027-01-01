import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personalPath, activeRole } from '../js/components/account-view.js';
import { identity, demoLogin } from '../js/components/role-applications.js';
import { installation, services, sampleKeys } from './client.mjs';
import {
  registerPreview,
  previewSync,
  registry,
  decideClient,
  connected,
  syncedAvailability,
  validateSync,
  syncClient,
} from '../js/components/client-session.js';

test('Key pairing requires independent Administrator review, supports pause, and revokes immediately', () => {
  const login = (name, role) => {
    identity.write(name + '@contoh.com');
    demoLogin.write('yes');
    activeRole.write(role);
  };
  login('partner', 'partner');
  const { keyId, pairingKey } = sampleKeys;
  assert.equal(previewSync(), 'connect');
  assert.throws(() => registerPreview(keyId, 'wrong'));
  assert.equal(registerPreview(keyId, pairingKey), 'pending');
  const { id } = registry.read();
  assert.ok(!JSON.stringify(registry.read()).includes(pairingKey));
  assert.throws(() => decideClient(id, 'approved'));
  assert.equal(previewSync(), 'pending');
  login('admin', 'administrator');
  assert.throws(() => decideClient('other', 'approved'));
  decideClient(id, 'denied');
  assert.throws(() => decideClient(id, 'approved'));
  login('partner', 'partner');
  assert.equal(previewSync(), 'denied');
  registerPreview(keyId, pairingKey);
  const next = registry.read().id;
  login('admin', 'administrator');
  assert.throws(() => decideClient(id, 'approved'));
  decideClient(next, 'approved');
  assert.equal(previewSync(), 'denied');
  login('partner', 'partner');
  assert.equal(connected(installation.id, true), false);
  assert.equal(previewSync(), 'connected');
  assert.ok(connected(installation.id, true));
  assert.equal(previewSync('paused'), 'connected');
  assert.equal(syncedAvailability(), 'paused');
  assert.equal(connected('PW-02', true), false);
  login('admin', 'administrator');
  decideClient(next, 'revoked');
  login('partner', 'partner');
  assert.equal(connected(installation.id, true), false);
  assert.equal(previewSync(), 'expired');
});
test('A live response must confirm the exact client, role, region, approval and every service', async () => {
  const { client, id: cluster } = installation;
  const data = {
    authenticated: true,
    role: 'partner',
    client,
    cluster,
    id: 'abc',
    status: 'approved',
    expires: Date.now() + 60000,
    availability: 'available',
    services: Object.fromEntries(Object.keys(services).map(k => [k, true])),
  };
  const check = patch => validateSync({ ...data, ...patch }, client, cluster);
  assert.equal(check({}), 'connected');
  for (const patch of [
    { client: 'other.example' },
    { cluster: 'PW-02' },
    { role: 'administrator' },
    { authenticated: false },
    { status: 'revoked' },
  ])
    assert.equal(check(patch), 'denied');
  assert.equal(check({ status: 'pending' }), 'pending');
  assert.equal(check({ expires: 0 }), 'expired');
  for (const key of Object.keys(services))
    assert.equal(check({ services: { ...data.services, [key]: false } }), 'offline');
  const result = await syncClient(
    false,
    cluster,
    undefined,
    async (path, options) => {
      assert.equal(path, '/auth/main/sync');
      assert.equal(options.redirect, 'error');
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.cache, 'no-store');
      return Response.json(data);
    },
    client,
  );
  assert.equal(result, 'connected');
  assert.equal(
    await syncClient(
      false,
      cluster,
      undefined,
      async () => {
        throw Error();
      },
      client,
    ),
    'offline',
  );
});
test('Checkout returns to the same partner shell for history, receipts and tracking', () => {
  assert.equal(personalPath('partner'), 'partner/buyer.html');
  for (const tab of ['details', 'payment', 'tracking'])
    assert.equal(
      personalPath('partner', 'recent', tab),
      'partner/personal-recent-' + tab + '.html',
    );
});
