import { visibleOrder, canReport } from '../js/components/preview-staff.js';
import { sellerWhatsAppUrl } from './seller-visit.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, candidates, categories } from './dispatch.mjs';
import {
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
  isExternalSellerRecord,
  sellerVisitFromRecord,
} from './seller-visit.mjs';
import { acceptsOrder, workState } from '../administrator/order-work.mjs';
import { inspectionChecks } from '../administrator/inspection-checks.mjs';

const cod = {
  area: 'Kota Malang',
  venue: 'seller',
  category: 'laptop',
  slot: '2027-01-01T10:00',
  agentCode: 'AG-104',
};
const store = { ...cod, venue: 'store', store: 'MT-201', agentCode: 'MT-201' };
const order = (booking, status = 'paid') => ({
  id: 'test',
  status,
  items: [{ service: 'inspeksi', name: 'Test', booking, price: 100000 }],
});

test('Only paid laptop COD visits reach Agen. Mitra receives all supported categories in store.', () => {
  for (const category of Object.keys(categories)) {
    const seller = { ...cod, category };
    const shop = { ...store, category };
    assert.equal(candidates(seller).length, category === 'laptop' ? 2 : 0);
    const visit = sessionOrderToAdminRecord(order(seller));
    if (category === 'laptop') {
      assert(acceptsOrder('agen', visit));
      assert(!acceptsOrder('mitra', visit));
    } else assert.equal(visit, null);
    const job = sessionOrderToAdminRecord(order(shop));
    assert(acceptsOrder('mitra', job));
    assert(!acceptsOrder('agen', job));
    assert.equal(
      inspectionChecks(category).checks.length,
      category === 'laptop' ? 6 : ['aksesori', 'monitor'].includes(category) ? 4 : 5,
    );
    for (const booking of [seller, shop])
      assert.equal(sessionOrderToAdminRecord(order(booking, 'pending')), null);
  }
});
test('Reject invalid areas, stores, categories and assignments', () => {
  for (const b of [
    { ...store, area: 'Kota Batu' },
    { ...cod, category: 'other' },
    { ...store, agentCode: 'AG-104' },
    { ...cod, agentCode: 'AG-112' },
  ])
    assert.equal(sessionOrderToAdminRecord(order(b)), null);
});
test('Balance work by area and respect existing reservations', () => {
  const first = order(cod);
  assert.equal(allocate({ ...cod, slot: '2027-01-01T12:00' }, [first]).code, 'AG-108');
  const second = { ...cod, agentCode: 'AG-108' };
  assert.equal(allocate(cod, [first, order(second, 'pending')]), null);
  assert.equal(allocate(cod, [first, order(second, 'cancelled')]).code, 'AG-108');
  assert.equal(allocate(store, [order(store)]), null);
});

test('Agen account stays fixed when dispatch assigns another agent', () => {
  const mine = sessionOrderToAdminRecord(order(cod));
  const other = sessionOrderToAdminRecord(order({ ...cod, agentCode: 'AG-108' }));
  assert(visibleOrder('agen', mine));
  assert(canReport('agen', mine));
  assert(!visibleOrder('agen', other));
  assert(!canReport('agen', other));
  assert(visibleOrder('administrator', other));
  assert(!visibleOrder('agen', { ...other, sessionOrder: false, assignedRole: undefined }));
});

test('Mitra receives seller replies only for seller drop-off before the schedule is locked', () => {
  assert(!isExternalSellerRecord(sessionOrderToAdminRecord(order(store))));
  const job = sessionOrderToAdminRecord(
    order({ ...store, sellerDelivery: true, sellerPhone: '+6281234567890' }),
  );
  assert(isExternalSellerRecord(job));
  const steps = sessionOrderWorkflowSteps(job.type, true, job.venue);
  const state = { events: ['accepted'], sellerReply: 'invited' };
  assert(!workState(job, state, steps).sellerAlert);
  for (const reply of ['contact', 'confirmed']) {
    state.sellerReply = reply;
    const current = workState(job, state, steps);
    assert(current.sellerAlert);
    assert.equal(current.task, sellerVisitFromRecord(job, state).statusLabel);
    assert(!workState(job, { ...state, ticket: { open: true } }, steps).sellerAlert);
  }
  state.events.push('scheduled');
  assert(!workState(job, state, steps).sellerAlert);
});

test('Accepted Mitra drop-off prepares a seller WhatsApp draft before any delivery is recorded', () => {
  const job = sessionOrderToAdminRecord(
    order({ ...store, sellerDelivery: true, sellerPhone: '+6281234567890' }),
  );
  const visit = sellerVisitFromRecord(job, { events: ['accepted'] });
  assert(visit.accepted && !visit.sellerReply);
  const link = 'https://example.invalid/#demo';
  const draft = new URL(sellerWhatsAppUrl(visit, link));
  assert.equal(draft.pathname, '/6281234567890');
  const message = draft.searchParams.get('text');
  for (const text of [visit.agent.name, visit.location, visit.scheduleText, link])
    assert(message.includes(text));
});
