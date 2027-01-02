import { connectFixture } from './client-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeRole } from '../js/components/account-view.js';
import { identity, demoLogin, applications } from '../js/components/role-applications.js';
import { settingsStore, setAgenAvailability } from '../js/components/agent-settings.js';
import { guardChanges, decideReview, reviews } from '../js/components/work-review.js';
import { notificationsView } from '../js/pages/regional/notifications-view.js';
import { paymentsView } from '../js/pages/regional/payments-view.js';
import { activityIcon } from '../js/components/activity-icons.js';
import { modules } from './pages.mjs';
import {
  updateWorkspace,
  workspace,
  assignedServices,
  reportService,
} from '../js/components/regional-work.js';

const values = new Map();
globalThis.sessionStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key),
};
function login(role, email = role + '@contoh.com') {
  identity.write(email);
  demoLogin.write('yes');
  activeRole.write(role);
}
async function propose(role, action) {
  const controller = new AbortController();
  let submitted = false;
  guardChanges(role, controller.signal, error => {
    assert.equal(error, undefined);
    submitted = true;
  });
  action();
  await Promise.resolve();
  controller.abort();
  assert.ok(submitted);
  return reviews(role)[0].id;
}
test('A request is limited to a different reviewer in the assigned cluster and cannot be replayed', async () => {
  login('agen');
  const id = await propose('agen', () => setAgenAvailability('paused'));
  assert.equal(settingsStore().read().availability, undefined);
  assert.throws(() => decideReview(id, true));
  login('administrator');
  assert.throws(() => decideReview(id, true));
  applications.write([
    {
      id: 'PW-02',
      role: 'partner',
      owner: 'other@example.com',
      status: 'approved',
      payment: { fee: 1 },
    },
  ]);
  login('partner', 'other@example.com');
  assert.equal(reviews('partner').length, 0);
  assert.throws(() => decideReview(id, true));
  login('partner');
  assert.throws(() => decideReview(id, false), /alasan/);
  decideReview(id, true);
  assert.throws(() => decideReview(id, true));
  assert.equal(settingsStore('agen@contoh.com').read().availability, 'paused');
});
test('Stale Mitra changes fail closed and rejection leaves existing data intact', async () => {
  login('mitra');
  const id = await propose('mitra', () => setAgenAvailability('paused'));
  settingsStore().write({ availability: 'available' });
  login('partner');
  assert.throws(() => decideReview(id, true), /Data berubah/);
  decideReview(id, false, 'Jadwal berubah');
  login('mitra');
  assert.equal(reviews('mitra')[0].reason, 'Jadwal berubah');
  assert.equal(settingsStore().read().availability, 'available');
});
test('Partner setup links open separate editors and the inbox has its own bell', t => {
  const nav = modules.find(item => item.key === 'notifications');
  assert.equal(nav.icon, 'bell');
  assert.match(activityIcon('bell'), /bell-ring\.svg/);
  const work = { tab: 3, state: { profile: {}, connections: [] } };
  const location = globalThis.location;
  t.after(() => {
    if (location === undefined) delete globalThis.location;
    else globalThis.location = location;
  });
  globalThis.location = { search: '?view=3&edit=new' };
  assert.match(paymentsView(work, ''), /name="number"/);
  const choice = notificationsView(work, '');
  for (const provider of ['rust', 'meta', 'baileys']) {
    assert.ok(choice.includes('notifications.html?view=3&edit=new&provider=' + provider));
    globalThis.location.search = '?view=3&edit=new&provider=' + provider;
    const form = notificationsView(work, '');
    assert.ok(form.includes('name="providerType" value="' + provider + '"'));
    assert.match(form, provider === 'meta' ? /name="waba"/ : /name="pairing"/);
  }
  globalThis.location.search = '?view=4&edit=new';
  assert.match(notificationsView({ ...work, tab: 4 }, ''), /name="host"/);
});

test('Partner can pair and test WhatsApp Rust before Administrator activation', async t => {
  values.clear();
  login('partner');
  await connectFixture();
  const controller = new AbortController();
  t.after(() => controller.abort());
  const callbacks = [];
  guardChanges('partner', controller.signal, error => callbacks.push(error));
  const current = () => workspace().state.connections[0];
  const command = (operation, fields = {}) => {
    const data = new FormData();
    const item = current();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    data.set('kind', 'WhatsApp');
    data.set('operation', operation);
    if (item) {
      data.set('connection', item.id);
      data.set('status', item.status);
    }
    updateWorkspace('PW-01', 'connection', data);
  };
  command('save', {
    name: 'Malang',
    providerType: 'rust',
    sender: '+6281234567891',
    endpoint: 'https://wa.example.com',
    client: 'malang-01',
    pairing: 'QR',
    session: 'vault/wa/session',
    credential: 'vault/wa/gateway',
  });
  command('connect');
  command('linked', {
    request: current().linkRequest,
    verifiedSender: current().sender,
    reference: 'LINK-01',
    confirmed: 'on',
  });
  command('request');
  command('result', {
    request: current().request.id,
    result: 'success',
    reference: 'TEST-01',
    detail: current().request.recipient,
  });
  await Promise.resolve();
  assert.deepEqual(callbacks, []);
  assert.equal(current().status, 'checked');
  command('activate');
  await Promise.resolve();
  assert.deepEqual(callbacks, [undefined]);
  assert.equal(current().status, 'checked');
  assert.throws(() => command('disconnect'), /Tunggu keputusan/);
  const id = reviews('partner')[0].id;
  controller.abort();
  login('administrator');
  decideReview(id, true);
  login('partner');
  assert.equal(current().status, 'active');
});

test('Partner assignments need Administrator approval and workers submit their own report', async () => {
  login('partner');
  await connectFixture();
  const data = new FormData();
  data.set('id', 'TC-1901');
  data.set('worker', 'MT-202');
  const id = await propose('partner', () => updateWorkspace('PW-01', 'assign', data));
  assert.equal(workspace().state.jobs['TC-1901'], undefined);
  assert.throws(() => decideReview(id, true));
  login('administrator');
  decideReview(id, true);
  login('partner');
  assert.throws(() => reportService('TC-1901', 'Dikerjakan'));
  login('mitra');
  assert.equal(assignedServices()[0].id, 'TC-1901');
  const completion = await propose('mitra', () => reportService('TC-1901', 'Dikerjakan'));
  login('partner');
  assert.ok(!workspace().orders.find(o => o.id === 'TC-1901').done);
  decideReview(completion, true);
  assert.ok(workspace().orders.find(o => o.id === 'TC-1901').done);
});

test('Partner owns one active Mitra region and can pause new jobs without review', async () => {
  values.clear();
  login('partner');
  await connectFixture();
  const { availabilityOwner } = await import('../js/components/preview-staff.js');
  const { availableStores } = await import('../services/dispatch.mjs');
  const { directPartner } = await import('../js/components/regional-directory.js');
  const controller = new AbortController();
  const requests = [];
  guardChanges('partner', controller.signal, error => requests.push(error));
  const command = (action, fields) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return updateWorkspace('PW-01', action, data);
  };
  const activate = storeArea =>
    command('own-mitra', { direct: 'on', storeArea, name: 'Invalid', phone: 'Invalid' });
  const assign = () => command('assign', { id: 'TC-1901', worker: 'PW-01' });
  const offered = area => availableStores(area).some(s => s.code === 'MT-PW-01');
  assert.throws(() => activate('Kota Kediri'));
  activate('Kota Batu');
  assert.equal(directPartner(), 'PW-01');
  assert.equal(workspace().state.profile.name, 'Ayu Pratiwi');
  assert.equal(offered('Kota Batu'), true);
  assert.equal(offered('Kota Malang'), false);
  assert.throws(assign);
  activate('Kota Malang');
  const account = availabilityOwner('mitra');
  setAgenAvailability('paused', account);
  assert.equal(offered('Kota Malang'), false);
  assert.throws(assign);
  setAgenAvailability('available', account);
  assert.ok(offered('Kota Malang'));
  assign();
  setAgenAvailability('paused', account);
  assert.throws(() => activate('Kota Batu'));
  assert.throws(() => command('own-mitra', {}));
  command('finish', { id: 'TC-1901', note: 'Selesai' });
  await Promise.resolve();
  assert.ok(workspace().state.jobs['TC-1901'].done);
  assert.deepEqual(requests, []);
  assert.deepEqual(reviews('partner'), []);
  controller.abort();
  await propose('partner', () =>
    command('profile', { name: 'Other', direct: 'on', storeArea: 'Kota Batu' }),
  );
  assert.equal(workspace().state.profile.name, 'Ayu Pratiwi');
  assert.equal(workspace().state.profile.storeArea, 'Kota Malang');
  const { clearClientSession } = await import('../js/components/client-session.js');
  setAgenAvailability('available', account);
  assert.ok(offered('Kota Malang'));
  clearClientSession();
  assert.throws(() => workspace(), /server utama/);
  assert.equal(directPartner(), '');
  assert.equal(offered('Kota Malang'), false);
});

test('Partner store reports apply immediately only to its own paid booking in the chosen region', async () => {
  values.clear();
  login('partner');
  await connectFixture();
  const { orderStore, saveOrder } = await import('../js/components/order-store.js');
  const { visibleOrder } = await import('../js/components/preview-staff.js');
  const area = 'Kota Malang';
  const agentCode = 'MT-PW-01';
  const data = new FormData();
  data.set('direct', 'on');
  data.set('storeArea', area);
  updateWorkspace('PW-01', 'own-mitra', data);
  const booked = {
    owner: 'customer@example.com',
    status: 'paid',
    items: [{ booking: { agentCode, area, venue: 'store' } }],
  };
  const id = saveOrder(booked);
  const store = orderStore({ id });
  const record = {
    id,
    sessionOrder: true,
    paid: true,
    venue: 'store',
    regional: 'PW-01',
    regionalArea: area,
    agentCode,
    assignedRole: 'mitra',
    type: 'inspection',
  };
  assert.equal(visibleOrder('mitra', record), true);
  assert.equal(visibleOrder('mitra', { ...record, regionalArea: 'Kota Batu' }), false);
  const controller = new AbortController();
  const requests = [];
  guardChanges('partner', controller.signal, error => requests.push(error));
  store.write({ ...store.read(), report: { time: 'now', text: 'Selesai' } });
  await Promise.resolve();
  controller.abort();
  assert.deepEqual(requests, []);
  assert.equal(store.read().report.text, 'Selesai');
  await propose('partner', () => store.write({ ...store.read(), agentCode: 'MT-202' }));
  assert.equal(store.read().agentCode, undefined);
});

test('Personal 2FA security and Dual-Mode storeBrand apply immediately without leaking secrets into operational review', async () => {
  values.clear();
  login('partner');
  await connectFixture();
  const { activateTwoStep, revokeOtherSessions, twoStep } =
    await import('../js/components/agent-settings.js');
  const { storeBrand } = await import('../js/components/store-brand.js');
  const data = new FormData();
  data.set('direct', 'on');
  data.set('storeArea', 'Kota Malang');
  updateWorkspace('PW-01', 'own-mitra', data);

  const controller = new AbortController();
  const stagedCallbacks = [];
  guardChanges('partner', controller.signal, err => stagedCallbacks.push(err || 'staged'));

  const activated = activateTwoStep('partner@contoh.com');
  assert.ok(activated?.recoveryCodes?.length === 8);
  assert.equal(twoStep('partner@contoh.com'), true);
  assert.equal(revokeOtherSessions('partner@contoh.com'), true);

  storeBrand('MT-PW-01').write({ name: 'Mitra Malang Baru' });
  await Promise.resolve();
  controller.abort();

  assert.equal(storeBrand('MT-PW-01').read().name, 'Mitra Malang Baru');
  assert.equal(workspace().state.profile.storeName, 'Mitra Malang Baru');
  assert.deepEqual(stagedCallbacks, []);
  assert.deepEqual(reviews('partner'), []);
});
