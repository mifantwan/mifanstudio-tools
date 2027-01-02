import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectFixture } from './client-fixture.mjs';
import { activeRole } from '../js/components/account-view.js';
import { identity, demoLogin } from '../js/components/role-applications.js';
import { saveOrder, findOrder } from '../js/components/order-store.js';
import {
  overviewRows,
  overviewMarkup,
  destinationLabel,
} from '../js/components/activity-overview.js';
import { activityFeed, version, readStore } from '../js/components/activity-feed.js';
import {
  requestOptions,
  recordShipment,
  createRequest,
  respondRequest,
  myRequests,
} from '../js/components/service-requests.js';
import { clearClientSession } from '../js/components/client-session.js';
import { externalPurchase, giftInUse } from '../js/pages/shopping/state.js';
import { regionalStore, routeFor } from '../js/components/regional-directory.js';
import { automaticWorker, eligible } from '../js/components/regional-work.js';
import { orderStatus } from '../js/pages/shopping/progress.js';

test('Read and finished tasks leave notifications while new updates and security alerts remain', () => {
  const task = { id: 'job/1', bucket: 'action', status: 'Assigned' };
  const update = { ...task, status: 'Review' };
  const sent = { id: 'request/2', bucket: 'sent' };
  const done = { id: 'order/3', bucket: 'history' };
  const security = { id: 'log/1', bucket: 'history' };
  const read = row => version(row) === version(task);
  assert.deepEqual(overviewRows([task, done], read), []);
  assert.deepEqual(overviewRows([sent, security, done, task, update], read), [update, sent]);
  assert.deepEqual(overviewRows([task, security], read), [security]);
  const html = overviewMarkup([task, done, update], read, 'https://example.org/');
  assert.match(html, /data-open-row="2"/);
  assert.match(html, /Tindakan <b>1<\/b>/);
  assert.doesNotMatch(html, /Riwayat <b>/);
  assert.equal(destinationLabel({ ...task, actions: ['shipped'] }), 'Catat resi');
});

test('Dashboard links to a specific order and opens decisions for review', () => {
  const rows = [
    {
      id: 'req',
      bucket: 'action',
      title: 'Biaya <kurir>',
      preview: 'Rp 50.000',
      actions: ['approved'],
    },
    {
      id: 'assign/TC-1',
      bucket: 'action',
      title: 'Penugasan',
      href: 'partner/orders.html?view=1&order=TC-1',
    },
  ];
  const html = overviewMarkup(rows, () => false, 'https://example.org/docs/pages/');
  assert.ok(html.includes('data-group="action">Tindakan <b>2</b>'));
  assert.ok(html.includes('Biaya &lt;kurir&gt;'));
  assert.ok(html.includes('Rp 50.000'));
  assert.ok(html.includes('Tinjau'));
  assert.ok(
    html.includes(
      'href="https://example.org/docs/pages/partner/orders.html?view=1&amp;order=TC-1"',
    ),
  );
  assert.ok(html.includes('Tugaskan'));
});

function login(role, email = role + '@contoh.com') {
  identity.write(email);
  activeRole.write(role);
  demoLogin.write('yes');
}
function order(agentCode = 'AG-108', area = 'Kota Malang') {
  return saveOrder({
    member: true,
    owner: 'user@contoh.com',
    status: 'paid',
    due: 100000,
    items: [
      {
        name: 'Inspeksi',
        service: 'inspeksi',
        quantity: 1,
        price: 100000,
        booking: { agentCode, area },
      },
    ],
  });
}
test('Only the buyer decides the assigned agent proposal once. Read state is personal.', () => {
  login('agen');
  const orderId = order();
  const form = { type: 'escort', detail: 'Antar setelah pengemasan', orderId, amount: 1 };
  const item = createRequest(form);
  assert.equal(item.money, 50000);
  assert.throws(() => createRequest(form));
  assert.throws(() => respondRequest(item.id, 'approved'));
  const sent = activityFeed().find(row => row.id === item.id);
  assert.equal(sent.bucket, 'sent');
  readStore('agen', item.actor).write([version(sent)]);
  login('mitra');
  assert.equal(myRequests().length, 0);
  assert.throws(() => createRequest({ ...form, type: 'shipping', packing: 1, shipment: 2 }));
  login('user', 'other@example.com');
  assert.throws(() => respondRequest(item.id, 'approved'));
  login('user');
  assert.equal(activityFeed().find(row => row.id === item.id).bucket, 'action');
  assert.throws(() => respondRequest(item.id, 'rejected', ' '));
  respondRequest(item.id, 'approved');
  assert.throws(() => respondRequest(item.id, 'approved'));
  login('agen');
  assert.throws(() => createRequest(form));
  assert.deepEqual(activityFeed().find(row => row.id === item.id).actions, ['shipped']);
  assert.throws(() => recordShipment(item.id, 'JNE', ''));
  login('user');
  assert.throws(() => recordShipment(item.id, 'JNE', 'TEST-1000'));
  login('agen');
  recordShipment(item.id, 'JNE', 'test-1000');
  assert.throws(() => recordShipment(item.id, 'JNE', 'TEST-1001'));
  assert.throws(() => createRequest(form));
  login('user');
  assert.match(activityFeed().find(row => row.id === item.id).detail, /JNE · Resi TEST-1000/);
  login('agen');
  const history = activityFeed().find(row => row.id === item.id);
  assert.equal(history.bucket, 'history');
  assert.ok(!readStore('agen', item.actor).read().includes(version(history)));
  assert.deepEqual(readStore('mitra', item.actor).read(), []);
  assert.equal(findOrder(orderId).due, 100000);
});
test('Mitra shipping is itemized and cancellation disallows later decisions', () => {
  login('mitra');
  const orderId = order('MT-202');
  const form = { type: 'shipping', detail: 'Kurir', orderId, packing: '7000', shipment: '25000' };
  assert.throws(() => createRequest({ ...form, packing: '-1' }));
  assert.throws(() => createRequest({ ...form, shipment: '' }));
  const item = createRequest(form);
  assert.equal(item.money, 32000);
  respondRequest(item.id, 'withdrawn');
  login('user');
  assert.throws(() => respondRequest(item.id, 'approved'));
});
test('Partner only recommends while connected. No Partner routes to central review.', async () => {
  login('user');
  const complaint = area =>
    createRequest({ type: 'complaint', detail: 'Periksa hasil', orderId: order('AG-108', area) });
  const assigned = complaint('Kota Malang');
  const central = complaint('Kota Kediri');
  assert.equal(central.to, 'Administrator');
  login('partner');
  await connectFixture();
  assert.equal(
    myRequests().some(r => r.id === central.id),
    false,
  );
  assert.throws(() => respondRequest(assigned.id, 'approved'));
  assert.throws(() => respondRequest(assigned.id, 'escalated'));
  clearClientSession();
  assert.throws(() => respondRequest(assigned.id, 'escalated', 'Ditinjau'));
  await connectFixture();
  respondRequest(assigned.id, 'escalated', 'Periksa kelengkapan bukti');
  login('administrator');
  assert.deepEqual(activityFeed(), []);
  assert.deepEqual(requestOptions(), []);
});
test('Workload, rotating ties and device category affect selection', () => {
  const order = {
    id: 'TC-2',
    items: [{ service: 'titip-cari', category: 'laptop' }],
    area: 'Kota Malang',
  };
  const work = {
    cluster: 'other',
    orders: [],
    team: ['agen', 'mitra'].map(operator => ({ code: operator, operator, area: order.area })),
  };
  assert.equal(automaticWorker(work, order), 'mitra');
  work.orders.push({ status: 'paid', worker: 'mitra' });
  assert.equal(automaticWorker(work, order), 'agen');
  order.items[0].category = 'other';
  assert.deepEqual(
    eligible(work, order).map(o => o.code),
    ['mitra'],
  );
});
test('Gift reservation and external seller rules distinguish payment and service types', () => {
  for (const status of ['paid', 'pending', 'cancelled', 'failed']) {
    const orders = [{ id: 'A', gift: true, status }];
    assert.equal(giftInUse(orders, 'B'), ['paid', 'pending'].includes(status));
    assert.equal(giftInUse(orders, 'A'), false);
  }
  assert.equal(externalPurchase([{ service: 'titip-cari' }]), true);
  assert.equal(externalPurchase([{ service: 'inspeksi', booking: { venue: 'seller' } }]), true);
  assert.equal(externalPurchase([{ service: 'inspeksi', booking: { venue: 'store' } }]), false);
});
test('Workshop completion does not confirm physical pickup', () => {
  const order = {
    id: 'TC-9989',
    status: 'paid',
    shipping: 'pickup',
    items: [
      {
        prepaidService: true,
        requiresShipping: true,
        name: 'Jasa rakit',
        quantity: 1,
        price: 50000,
      },
    ],
  };
  assert.equal(routeFor(order).area, 'Kota Malang');
  const store = regionalStore('PW-01');
  const data = store.read();
  data.jobs[order.id] = { done: true, worker: 'MT-202' };
  store.write(data);
  const progress = orderStatus(order);
  assert.equal(progress.completed, false);
  assert.match(progress.label, /Menunggu pengambilan/);
});
