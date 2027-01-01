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
  assert(!visibleOrder('administrator', other));
  assert(visibleOrder('administrator', { ...other, regional: undefined }));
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

test('Regional changes affect new COD jobs only after approval and preserve existing visits', async () => {
  const { regionRequests } = await import('../js/components/agent-regions.js');
  const old = regionRequests.read;
  const change = {
    email: 'ayu@example.com',
    status: 'pending',
    proposed: { city: 'Kota Bandung' },
  };
  regionRequests.read = () => [change];
  try {
    const eligible = (area, assigned = false) =>
      candidates({ ...cod, area }, assigned).some(p => p.code === cod.agentCode);
    for (const status of ['pending', 'rejected']) {
      change.status = status;
      assert.ok(eligible(cod.area));
      assert.ok(!eligible(change.proposed.city));
    }
    change.status = 'approved';
    assert.ok(!eligible(cod.area));
    assert.ok(eligible(change.proposed.city));
    assert.ok(eligible(cod.area, true));
  } finally {
    regionRequests.read = old;
  }
});

test('Pausing Agen availability excludes AG-104 from new COD dispatches while keeping assigned jobs', async () => {
  const { setAgenAvailability } = await import('../js/components/agent-settings.js');
  try {
    setAgenAvailability('paused', 'ayu@example.com');
    const pool = candidates(cod, false);
    assert.ok(!pool.some(p => p.code === 'AG-104'));
    assert.ok(pool.some(p => p.code === 'AG-108'));
    assert.ok(candidates(cod, true).some(p => p.code === 'AG-104'));
  } finally {
    setAgenAvailability('available', 'ayu@example.com');
  }
});

test('2FA TOTP activates with recovery codes, consumes single-use recovery code, and disables cleanly', async () => {
  const { activateTwoStep, twoStepInfo, verifySecondFactor, disableTwoStep } =
    await import('../js/components/agent-settings.js');
  const email = 'totp-unit@contoh.com';
  try {
    assert.equal(twoStepInfo(email).enabled, false);
    const result = activateTwoStep(email);
    assert.ok(result);
    assert.equal(result.recoveryCodes.length, 8);
    assert.equal(twoStepInfo(email).enabled, true);
    assert.ok(verifySecondFactor('246810', email).ok);
    assert.ok(!verifySecondFactor('000000', email).ok);
    const firstRecovery = result.recoveryCodes[0];
    assert.ok(verifySecondFactor(firstRecovery, email, { consumeRecovery: true }).ok);
    assert.equal(twoStepInfo(email).availableCodes.length, 7);
    assert.ok(!verifySecondFactor(firstRecovery, email, { consumeRecovery: true }).ok);
  } finally {
    disableTwoStep(email);
  }
});

test('Buyer deletion blocks active orders, and Agen deletion blocks active orders and requires admin decision', async () => {
  const {
    activeOrdersForDeletion,
    completeBuyerDeletion,
    submitDeletionRequest,
    decideDeletionRequest,
  } = await import('../js/components/account-deletion.js');
  const { currentRole, activeRole } = await import('../js/components/account-view.js');
  const { orderStore } = await import('../js/pages/admin-order-state.js');

  // Default buyer fixture ayu@example.com has active sample orders -> blocked
  assert.ok(activeOrdersForDeletion('user', 'ayu@example.com').length > 0);
  assert.ok(completeBuyerDeletion('ayu@example.com').error);

  // Fresh buyer with zero active orders -> allowed
  const doneBuyer = completeBuyerDeletion('fresh-buyer@contoh.com');
  assert.ok(doneBuyer.receipt);

  // The sample job belongs to AG-104, not to every account with the Agen role.
  assert.equal(activeOrdersForDeletion('agen', 'agen@contoh.com').length, 0);
  assert.equal(
    activeOrdersForDeletion('agen', 'ayu@example.com', { includeBuyer: false }).length,
    1,
  );
  assert.ok(
    submitDeletionRequest({
      email: 'ayu@example.com',
      role: 'agen',
      reason: 'Cuti',
      includeBuyer: false,
    }).error,
  );

  // Complete TC-1041 (2 workflow steps + report) -> Agen can request admin approval, not self-delete
  const tc1041 = orderStore({ id: 'TC-1041' }, 2);
  tc1041.write({ events: ['t1', 't2'], note: '', report: { time: '2026-12-31' } });
  try {
    assert.equal(
      activeOrdersForDeletion('agen', 'ayu@example.com', { includeBuyer: false }).length,
      0,
    );
    const req = submitDeletionRequest({
      email: 'ayu@example.com',
      role: 'agen',
      includeBuyer: false,
      reason: 'Berhenti beroperasi',
    });
    assert.ok(req.record);
    assert.equal(req.record.status, 'pending');

    // Non-admin cannot decide
    activeRole.write('agen');
    assert.equal(currentRole(), 'agen');
    assert.ok(decideDeletionRequest(req.record.id, 'approved').error);

    // Administrator can reject (requiring reason) and approve
    activeRole.write('administrator');
    assert.ok(decideDeletionRequest(req.record.id, 'rejected', '').error);
    const approved = decideDeletionRequest(req.record.id, 'approved');
    assert.equal(approved.record.status, 'approved');
  } finally {
    tc1041.write({ events: [], note: '' });
    activeRole.write('');
  }
});

test('Payout destinations allow adding and removing every item, and profile updates require Email or WhatsApp link verification', async () => {
  const { allDestinations, addDestination, removeDestination, payoutName } =
    await import('../js/components/agent-settings.js');
  const { stageProfileUpdate, pendingProfileUpdate, confirmProfileUpdateToken, contact } =
    await import('../js/components/shared-profile.js');
  const { identity } = await import('../js/components/role-applications.js');

  const email = 'agen-verify@contoh.com';
  identity.write(email);
  try {
    // Payout add & remove every item (including preset items)
    assert.equal(allDestinations(email).length, 3);
    const added = addDestination(
      { bank: 'Bank Jatim Simulasi', number: '77889900', holder: 'Raka', makePrimary: true },
      email,
    );
    assert.ok(added.item);
    assert.equal(allDestinations(email).length, 4);
    while (allDestinations(email).length) {
      assert.ok(removeDestination(0, email));
    }
    assert.equal(allDestinations(email).length, 0);
    assert.equal(payoutName(undefined, email), 'Belum ada tujuan aktif');

    // Profile update requires verification link (Email or WhatsApp) before applying
    const staged = stageProfileUpdate(
      {
        contact: {
          'full-name': 'Raka Terverifikasi',
          'account-email': email,
          mobile: '081234567890',
        },
        workPhone: '081299990000',
      },
      'whatsapp',
      email,
    );
    assert.ok(staged.record);
    assert.equal(staged.record.channel, 'whatsapp');
    // Active profile has NOT changed before opening verification link
    assert.notEqual(contact()['full-name'], 'Raka Terverifikasi');
    assert.ok(!confirmProfileUpdateToken('wrong-token', 'whatsapp', email).ok);
    const confirmed = confirmProfileUpdateToken(staged.record.token, 'whatsapp', email);
    assert.ok(confirmed.ok);
    assert.equal(contact()['full-name'], 'Raka Terverifikasi');
    assert.equal(pendingProfileUpdate(email), null);
    // Single-use token cannot be reused
    assert.ok(!confirmProfileUpdateToken(staged.record.token, 'whatsapp', email).ok);
  } finally {
    identity.write('');
  }
});

test('Agen deletion supports buyer-account deletion option upon administrator approval', async () => {
  const { submitDeletionRequest, decideDeletionRequest, isAccountClosed } =
    await import('../js/components/account-deletion.js');
  const { activeRole } = await import('../js/components/account-view.js');
  const { orderStore } = await import('../js/pages/admin-order-state.js');

  const tc1041 = orderStore({ id: 'TC-1041' }, 2);
  tc1041.write({ events: ['t1', 't2'], note: '', report: { time: '2026-12-31' } });
  const email = 'agen-buyer-del@contoh.com';
  try {
    const req = submitDeletionRequest({
      email,
      role: 'agen',
      scope: 'with_buyer',
      verifiedVia: 'Tautan / kode WhatsApp',
      reason: 'Hapus seluruh akun',
    });
    assert.ok(req.record);
    assert.equal(req.record.includeBuyer, true);
    activeRole.write('administrator');
    const approved = decideDeletionRequest(req.record.id, 'approved');
    assert.equal(approved.record.status, 'approved');
    assert.ok(isAccountClosed(email, 'agen'));
    assert.ok(isAccountClosed(email, 'user'));
  } finally {
    tc1041.write({ events: [], note: '' });
    activeRole.write('');
  }
});

test('Anti-theft security sends profile verification to current owner contact and supports emergency lockdown', async () => {
  const { stageProfileUpdate, cancelProfileUpdate } =
    await import('../js/components/shared-profile.js');
  const {
    emergencyLockdown,
    agenAvailability,
    securityPosture,
    securityLogs,
    setAgenAvailability,
  } = await import('../js/components/agent-settings.js');
  const { identity } = await import('../js/components/role-applications.js');

  const victim = 'agen-victim@contoh.com';
  identity.write(victim);
  try {
    const attempt = stageProfileUpdate(
      {
        contact: {
          'full-name': 'Agen Korban',
          'account-email': 'pencuri@attacker.invalid',
          mobile: '089999999999',
        },
        workPhone: '089988887777',
      },
      'email',
      victim,
    );
    assert.ok(attempt.record);
    // Must send verification link to the REGISTERED victim email, never to attacker.invalid
    assert.equal(attempt.record.emailTarget, victim);
    assert.equal(attempt.record.sensitiveChanged, true);

    assert.ok(emergencyLockdown(victim));
    assert.equal(agenAvailability(victim), 'paused');
    assert.ok(securityLogs(victim).some(entry => entry.action.includes('Kunci darurat')));
    assert.ok(securityPosture(victim).score >= 2);
  } finally {
    cancelProfileUpdate(victim);
    setAgenAvailability('available', victim);
    identity.write('');
  }
});

test('Approved Mitra operator and custom storeBrand resolve accurately in seller handoff, and Buyer self-deletion cannot bypass active work roles', async () => {
  const { applications, deletedAccounts, identity } =
    await import('../js/components/role-applications.js');
  const { storeBrand } = await import('../js/components/store-brand.js');
  const { completeBuyerDeletion, submitDeletionRequest, decideDeletionRequest } =
    await import('../js/components/account-deletion.js');
  const { activeRole } = await import('../js/components/account-view.js');

  const mitraEmail = 'mitra-cabang@contoh.com';
  const mitraId = 'TC-MITRA-TEST1';
  const prevApps = applications.read();
  const prevDeleted = deletedAccounts.read();
  try {
    applications.write([
      {
        id: mitraId,
        role: 'mitra',
        owner: mitraEmail,
        status: 'approved',
        payment: { fee: 'Rp 500.000', method: 'QRIS' },
        data: [
          ['Nama lengkap', 'Sari Wijaya', 'applicant'],
          ['WhatsApp kerja', '081233334444', 'work-phone'],
          ['Wilayah kerja', 'Kota Malang', 'work-area'],
          ['Nama toko', 'Toko Sari Komputer', 'store-name'],
          ['Alamat toko', 'Jl. Veteran 22, Kota Malang', 'store-location'],
        ],
      },
      ...prevApps,
    ]);
    storeBrand(mitraId).write({ name: 'Sari Tech Hub' });

    const job = sessionOrderToAdminRecord(
      order({
        area: 'Kota Malang',
        venue: 'store',
        store: mitraId,
        agentCode: mitraId,
        category: 'kartu-grafis',
        slot: '2027-01-02T14:00',
        sellerDelivery: true,
        sellerPhone: '+6281234567890',
      }),
    );
    assert.ok(job);
    const visit = sellerVisitFromRecord(job, { events: ['accepted'] });
    assert.equal(visit.agent.code, mitraId);
    assert.equal(visit.agent.name, 'Sari Tech Hub');
    assert.equal(visit.agent.role, 'Mitra toko');

    // Buyer self-deletion is blocked while holding an active Mitra work role
    identity.write(mitraEmail);
    assert.ok(completeBuyerDeletion(mitraEmail).error);

    // Closing Mitra role via admin approval excludes it from future store bookings
    const delReq = submitDeletionRequest({
      email: mitraEmail,
      role: 'mitra',
      includeBuyer: false,
      reason: 'Menutup toko cabang',
    });
    assert.ok(delReq.record);
    assert.equal(delReq.record.operatorCode, mitraId);
    // Mitra user cannot self-approve administrator decision
    activeRole.write('administrator');
    assert.ok(decideDeletionRequest(delReq.record.id, 'approved').error);
    // Administrator session approves
    identity.write('');
    activeRole.write('administrator');
    const decided = decideDeletionRequest(delReq.record.id, 'approved');
    assert.equal(decided.record.status, 'approved');
    assert.ok(
      !candidates(
        { area: 'Kota Malang', venue: 'store', store: mitraId, category: 'laptop' },
        false,
      ).some(s => s.code === mitraId),
    );
  } finally {
    storeBrand(mitraId).write({});
    applications.write(prevApps);
    deletedAccounts.write(prevDeleted);
    identity.write('');
    activeRole.write('');
  }
});
