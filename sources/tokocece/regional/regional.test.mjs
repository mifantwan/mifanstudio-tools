import { connectFixture } from './client-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SERVICE_SHARES,
  capacity,
  limits,
  previewRegistration,
  regionalShare,
  regionsByProvince,
  registration,
  serviceArea,
  serviceFee,
  tiers,
} from './policy.mjs';
import {
  assignInitialPartnerRegion,
  assignments,
  clusterId,
  clusterStamp,
  directPartner,
  onDuty,
  operatorRole,
  regionalStore,
  routeFor,
} from '../js/components/regional-directory.js';
import { eligible, workspace, updateWorkspace } from '../js/components/regional-work.js';
import { setAgenAvailability } from '../js/components/agent-settings.js';
import {
  decideDeletionRequest,
  submitDeletionRequest,
  deletedAccounts,
  deletionRequests,
} from '../js/components/account-deletion.js';
import { earnings } from '../js/pages/payment-ledger.js';
import { buildRegionalLedgerCsv } from '../js/components/regional-operations.js';
import { activeRole } from '../js/components/account-view.js';
import {
  applications,
  demoLogin,
  identity,
  payRegistration,
  permittedRoles,
} from '../js/components/role-applications.js';
import { proofs } from '../js/components/payment-proof.js';
import { saveOrder, readOrders } from '../js/components/order-store.js';
import { canVerify } from '../js/pages/payment-verification.js';
import { paymentError } from '../js/pages/shopping/validate-payment.js';
import { availableStores } from '../services/dispatch.mjs';
import { sessionOrderToAdminRecord } from '../services/seller-visit.mjs';
import { visibleOrder } from '../js/components/preview-staff.js';

function formData(entries) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (Array.isArray(value)) {
      for (const item of value) fd.append(key, item);
    } else if (value !== undefined && value !== null) {
      fd.set(key, String(value));
    }
  }
  return fd;
}

test('Tier-based portfolio capacity enforces 2 to 5 region limits with strictest tier prevailing', () => {
  assert.deepEqual(limits, { Low: 5, Medium: 4, High: 3, Exclusive: 2 });

  // Pure Low portfolio -> up to 5 regions
  const lowAreas = ['Kota Batu', 'Kota Blitar', 'Kota Kediri', 'Kota Pasuruan'];
  assert.equal(capacity(lowAreas), 5);
  const fifthLow = previewRegistration(lowAreas, 'Kota Madiun', lowAreas);
  assert.equal(fifthLow.ok, true);
  assert.equal(fifthLow.nextCap, 5);
  assert.equal(fifthLow.remainingAfter, 0);

  // Mixed Low + Medium -> cap drops to 4
  assert.equal(capacity(['Kota Batu', 'Kota Malang']), 4);

  // Adding High to [Medium, Low] -> cap drops from 4 to 3, leaving 0 remaining
  const addHigh = previewRegistration(['Kota Malang', 'Kota Batu'], 'Kabupaten Malang', [
    'Kota Malang',
    'Kota Batu',
  ]);
  assert.equal(addHigh.ok, true);
  assert.equal(addHigh.currentCap, 4);
  assert.equal(addHigh.nextCap, 3);
  assert.equal(addHigh.remainingAfter, 0);
  assert.match(
    registration(['Kota Malang', 'Kota Batu', 'Kabupaten Malang'], 'Kota Kediri', [
      'Kota Malang',
      'Kota Batu',
      'Kabupaten Malang',
    ]),
    /Melebihi batas 3 wilayah/,
  );

  // Exclusive region caps portfolio at 2
  const blockedExclusive = previewRegistration(['Kota Malang', 'Kota Batu'], 'Kota Surabaya', [
    'Kota Malang',
    'Kota Batu',
  ]);
  assert.equal(blockedExclusive.ok, false);
  assert.equal(blockedExclusive.nextCap, 2);
  assert.match(blockedExclusive.error, /Melebihi batas 2 wilayah/);

  // All 514 official Indonesian regions from company/regions.json are supported while invalid names fail
  const totalRegions = Object.values(regionsByProvince).flat().length;
  assert.equal(totalRegions, 514);
  assert.equal(Object.keys(tiers).length, 514);
  assert.equal(tiers['Kabupaten Blitar'], 'Low');
  assert.equal(tiers['Kota Denpasar'], 'Exclusive');
  assert.equal(previewRegistration(['Kota Malang'], 'Kota Fiktif', []).ok, false);
});

test('Service orders and financial proofs route to Regional Partner cluster instead of Administrator, and mixed/unassigned baskets quarantine', () => {
  const malangService = {
    items: [
      {
        name: 'Titip Cari ThinkPad',
        service: 'titip-cari',
        area: 'Kota Malang',
        price: 150000,
        quantity: 1,
      },
    ],
  };
  const route = routeFor(malangService);
  assert.equal(route.cluster, 'PW-01');
  assert.equal(route.db, 'pg-regional-pw-01');
  assert.ok(route.version >= 1);

  // Mixed-region service basket fails area resolution and blocks payment without failing over to Administrator
  const mixedBasket = {
    items: [
      {
        name: 'Titip Cari Malang',
        service: 'titip-cari',
        area: 'Kota Malang',
        price: 150000,
        quantity: 1,
      },
      {
        name: 'Titip Cari Surabaya',
        service: 'titip-cari',
        area: 'Kota Surabaya',
        price: 150000,
        quantity: 1,
      },
    ],
  };
  assert.equal(serviceArea(mixedBasket), '');
  assert.equal(routeFor(mixedBasket).cluster, 'unassigned');
  assert.match(paymentError(mixedBasket), /Wilayah layanan belum tersedia/);

  // Physical product-only order stays with Administrator (not regional service)
  const productOnly = {
    id: 'TC-PROD-1',
    status: 'paid',
    items: [{ name: 'MacBook Air M1', price: 9500000, quantity: 1 }],
  };
  assert.equal(routeFor(productOnly), undefined);
  assert.equal(visibleOrder('administrator', sessionOrderToAdminRecord(productOnly)), true);

  // Regional service order & proof route to Partner Wilayah, never Administrator
  const orderId = saveOrder({
    ...malangService,
    owner: 'pembeli-luar@contoh.com',
    recipient: 'Budi Santoso',
    method: 'Transfer bank',
    due: 150000,
    status: 'pending',
  });
  const saved = readOrders().find(o => o.id === orderId);
  const adminRecord = sessionOrderToAdminRecord({ ...saved, status: 'paid' });
  assert.equal(visibleOrder('administrator', adminRecord), false);

  const proofItem = {
    key: orderId,
    type: 'order',
    amount: 'Rp 150.000',
    method: 'Transfer bank',
    status: 'waiting',
    history: [{ status: 'waiting', at: Date.now() }],
  };
  proofs.write([proofItem]);
  try {
    activeRole.write('administrator');
    assert.equal(canVerify(proofItem), false);

    activeRole.write('partner');
    assert.equal(canVerify(proofItem), true);

    // Self-dealing check: Regional Partner cannot verify proof if they are the buyer
    identity.write('pembeli-luar@contoh.com');
    assert.equal(canVerify(proofItem), false);
  } finally {
    identity.write('');
    activeRole.write('');
    proofs.write([]);
  }
});

test('Regional Partner cannot be upgraded to Administrator under any enrollment or permission flow', () => {
  assert.equal(
    payRegistration('administrator', 'Rp 15.000.000', 'QRIS', 'partner@contoh.com'),
    false,
  );

  const prevApps = applications.read();
  try {
    applications.write([
      {
        id: 'TC-PARTNER-99',
        role: 'partner',
        owner: 'koordinator@contoh.com',
        status: 'approved',
        payment: { fee: 'Rp 15.000.000', method: 'Transfer bank' },
        data: [['Nama lengkap', 'Surya Pratama', 'applicant']],
      },
      ...prevApps,
    ]);
    identity.write('koordinator@contoh.com');
    const allowed = permittedRoles();
    assert.ok(allowed.has('partner'));
    assert.ok(allowed.has('user'));
    assert.equal(allowed.has('administrator'), false);
    assert.equal(clusterId('koordinator@contoh.com'), 'TC-PARTNER-99');
    assert.equal(clusterStamp('TC-PARTNER-99').db, 'pg-regional-tc-partner-99');
  } finally {
    applications.write(prevApps);
    identity.write('');
  }
});

test('End-to-end Regional Partner flows: notifications (Email & WhatsApp), outbox, payment settlement, single-partner Mitra mode, team & region drain', async () => {
  const partnerEmail = 'pw-flow@contoh.com';
  const partnerCluster = 'TC-PARTNER-FLOW';
  const prevApps = applications.read();
  try {
    applications.write([
      {
        id: partnerCluster,
        role: 'partner',
        owner: partnerEmail,
        status: 'approved',
        payment: { fee: 'Rp 15.000.000', method: 'QRIS' },
        data: [['Nama lengkap', 'Dewi Lestari', 'applicant']],
      },
      ...prevApps,
    ]);
    identity.write(partnerEmail);
    activeRole.write('partner');

    await connectFixture(partnerCluster);
    // 1. Register two regions (Kota Kediri Low + Kabupaten Sidoarjo Medium -> cap 4)
    updateWorkspace(partnerCluster, 'regions', formData({ area: 'Kota Kediri' }));
    updateWorkspace(partnerCluster, 'regions', formData({ area: 'Kabupaten Sidoarjo' }));
    let work = workspace();
    assert.deepEqual(work.areas, ['Kota Kediri', 'Kabupaten Sidoarjo']);
    assert.equal(capacity(work.areas), 4);
    assert.equal(operatorRole(), 'partner');
    assert.equal(directPartner(), '');

    // 2. Save coordinator profile contacts
    updateWorkspace(
      partnerCluster,
      'profile',
      formData({
        name: 'Dewi Lestari',
        email: 'dewi@regional.contoh',
        phone: '081234567891',
      }),
    );

    // 3. Configure & activate Email SMTP and Meta Cloud API WhatsApp connections
    const emailSave = formData({
      kind: 'Email',
      operation: 'save',
      name: 'SMTP Kediri',
      host: 'smtp.contoh.id',
      port: '587 · STARTTLS',
      sender: 'no-reply@contoh.id',
      username: 'relay',
      credential: 'vault/smtp/kediri',
    });
    updateWorkspace(partnerCluster, 'connection', emailSave);
    const emailId = emailSave.get('connection');
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'Email', operation: 'request', connection: emailId, status: 'draft' }),
    );
    const emailReq = workspace().state.connections.find(c => c.id === emailId).request.id;
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({
        kind: 'Email',
        operation: 'result',
        connection: emailId,
        status: 'pending',
        request: emailReq,
        result: 'success',
        reference: 'SMTP-VERIFY-01',
        detail: 'dewi@regional.contoh',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'Email', operation: 'activate', connection: emailId, status: 'checked' }),
    );

    const waSave = formData({
      kind: 'WhatsApp',
      operation: 'save',
      providerType: 'meta',
      name: 'WA Business Kediri',
      waba: '9988776655',
      phoneId: '1122334455',
      sender: '+628119998887',
      template: 'notifikasi_klaster',
      endpoint: 'https://wa.contoh.id/webhook',
      credential: 'vault/meta/token',
      webhook: 'vault/meta/verify',
      secret: 'vault/meta/secret',
    });
    updateWorkspace(partnerCluster, 'connection', waSave);
    const waId = waSave.get('connection');
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'WhatsApp', operation: 'connect', connection: waId, status: 'setup' }),
    );
    const linkReq = workspace().state.connections.find(c => c.id === waId).linkRequest;
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({
        kind: 'WhatsApp',
        operation: 'linked',
        connection: waId,
        status: 'linking',
        request: linkReq,
        verifiedSender: '1122334455',
        reference: 'WA-LINK-01',
        confirmed: 'on',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'WhatsApp', operation: 'request', connection: waId, status: 'draft' }),
    );
    const waTestReq = workspace().state.connections.find(c => c.id === waId).request.id;
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({
        kind: 'WhatsApp',
        operation: 'result',
        connection: waId,
        status: 'pending',
        request: waTestReq,
        result: 'success',
        reference: 'WA-TEST-01',
        detail: '081234567891',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'WhatsApp', operation: 'activate', connection: waId, status: 'checked' }),
    );

    // 4. Subscribe to Email & WhatsApp alerts
    updateWorkspace(
      partnerCluster,
      'notifications',
      formData({
        alerts: ['ordersEmail', 'ordersWhatsApp', 'paymentsWhatsApp', 'teamEmail'],
      }),
    );
    assert.equal(workspace().state.alerts.length, 4);

    // 5. Register a regional Mitra and protect independent dispatch
    updateWorkspace(
      partnerCluster,
      'create',
      formData({
        area: 'Kota Kediri',
        operator: 'mitra',
        name: 'Mitra Kediri Kota',
        phone: '081277778888',
        address: 'Jl. Dhoho No. 10, Kota Kediri',
      }),
    );
    const addedMember = workspace().team.find(m => m.name === 'Mitra Kediri Kota');
    assert.ok(addedMember);
    assert.equal(onDuty('Kota Kediri', addedMember.code), true);
    for (const action of ['team', 'remove', 'edit', 'restore']) {
      assert.throws(
        () => updateWorkspace(partnerCluster, action, formData({ key: addedMember.key })),
        /pemilik/,
      );
    }
    assert.equal(onDuty('Kota Kediri', addedMember.code), true);

    // 6. Enable Single-Partner (Mitra) mode in Kabupaten Sidoarjo
    updateWorkspace(
      partnerCluster,
      'own-mitra',
      formData({
        direct: 'on',
        storeName: 'Dewi Tech Sidoarjo',
        storeArea: 'Kabupaten Sidoarjo',
        storeAddress: 'Jl. Ahmad Yani No. 25, Kabupaten Sidoarjo',
      }),
    );
    assert.equal(directPartner(), partnerCluster);
    assert.equal(operatorRole(), 'mitra');
    assert.ok(
      availableStores('Kabupaten Sidoarjo', 'other@contoh.com').some(
        s => s.name === 'Dewi Tech Sidoarjo',
      ),
    );

    // 7. Route a paid service order in Kota Kediri, assign to addedMember, finish, and reconcile payment
    const kediriOrderId = saveOrder({
      owner: 'rina.kediri@contoh.com',
      recipient: 'Rina Putri',
      method: 'QRIS',
      due: 150000,
      status: 'paid',
      items: [
        {
          name: 'Titip Cari · Asus Zenbook 14',
          service: 'titip-cari',
          area: 'Kota Kediri',
          price: 150000,
          quantity: 1,
        },
      ],
    });
    updateWorkspace(
      partnerCluster,
      'assign',
      formData({ id: kediriOrderId, worker: addedMember.code }),
    );
    // Outbox queued both Email and WhatsApp for 'orders'
    assert.ok(workspace().state.outbox.some(j => j.channel === 'Email' && j.topic === 'orders'));
    const waJob = workspace().state.outbox.find(
      j => j.channel === 'WhatsApp' && j.topic === 'orders',
    );
    assert.ok(waJob);

    // Simulate transient WhatsApp timeout -> retry -> delivered
    updateWorkspace(
      partnerCluster,
      'delivery',
      formData({
        delivery: waJob.id,
        status: 'queued',
        attempt: '1',
        result: 'timeout',
        reference: 'WA-408',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'delivery',
      formData({
        delivery: waJob.id,
        status: 'temporary',
        attempt: '1',
        result: 'retry',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'delivery',
      formData({
        delivery: waJob.id,
        status: 'queued',
        attempt: '2',
        result: 'delivered',
        reference: 'WA-200-OK',
      }),
    );
    assert.equal(workspace().state.outbox.find(j => j.id === waJob.id).closed, true);

    // A coordinator cannot finish or take over the assigned worker's service.
    assert.throws(() =>
      updateWorkspace(partnerCluster, 'finish', formData({ id: kediriOrderId, note: 'Selesai' })),
    );
    assert.throws(() =>
      updateWorkspace(
        partnerCluster,
        'assign',
        formData({ id: kediriOrderId, worker: partnerCluster }),
      ),
    );
    const completed = regionalStore(partnerCluster).read();
    completed.jobs[kediriOrderId].done = '1 Jan 2027';
    regionalStore(partnerCluster).write(completed);

    // Configure & activate cluster payment destination, then reconcile settlement
    const paySave = formData({
      kind: 'payment',
      operation: 'save',
      name: 'Rekening Klaster Kediri',
      method: 'Rekening bank',
      provider: 'Bank Contoh',
      holder: 'Dewi Lestari',
      number: '009988775678',
      address: 'Jl. Dhoho No. 1, Kota Kediri',
      postal: '64121',
    });
    updateWorkspace(partnerCluster, 'connection', paySave);
    const payId = paySave.get('connection');
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'payment', operation: 'request', connection: payId, status: 'draft' }),
    );
    const payReq = workspace().state.connections.find(c => c.id === payId).request.id;
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({
        kind: 'payment',
        operation: 'result',
        connection: payId,
        status: 'pending',
        request: payReq,
        result: 'success',
        reference: 'BANK-VERIFY-01',
        detail: 'Dewi Lestari',
        digits: '5678',
      }),
    );
    updateWorkspace(
      partnerCluster,
      'connection',
      formData({ kind: 'payment', operation: 'activate', connection: payId, status: 'checked' }),
    );

    const todayWib = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(
      new Date(),
    );
    updateWorkspace(
      partnerCluster,
      'settle',
      formData({
        id: kediriOrderId,
        destination: payId,
        reference: 'MUT-KEDIRI-001',
        date: todayWib,
        amount: '148500',
        fee: '1500',
        digits: '5678',
      }),
    );
    work = workspace();
    assert.equal(work.state.jobs[kediriOrderId].settled, 'MUT-KEDIRI-001');
    assert.deepEqual(regionalShare(150000), {
      gross: 150000,
      operator: 105000,
      partner: 18000,
      platform: 27000,
    });

    // Payment notification in outbox hides raw nominal/proof details
    const payAlert = work.state.outbox.find(j => j.topic === 'payments');
    assert.ok(payAlert);
    assert.doesNotMatch(payAlert.message, /148500|5678/);

    const csv = buildRegionalLedgerCsv(work.orders, work.state.jobs);
    assert.match(csv, /MUT-KEDIRI-001/);
    assert.match(csv, /18000/);

    // 8. Changing WhatsApp phone automatically revokes *WhatsApp subscriptions while keeping *Email
    updateWorkspace(
      partnerCluster,
      'profile',
      formData({
        name: 'Dewi Lestari',
        email: 'dewi@regional.contoh',
        phone: '081200009999',
      }),
    );
    work = workspace();
    assert.equal(work.state.profile.direct, true);
    updateWorkspace(partnerCluster, 'own-mitra', formData({}));
    assert.equal(workspace().state.profile.direct, false);
    assert.ok(work.state.alerts.every(a => !a.endsWith('WhatsApp')));
    assert.ok(work.state.alerts.some(a => a.endsWith('Email')));

    // A coordinator cannot displace workers to free up a region.
    assert.throws(
      () => updateWorkspace(partnerCluster, 'release', formData({ previous: 'Kota Kediri' })),
      /anggota aktif/,
    );
    assert.ok(assignments().some(r => r.cluster === partnerCluster));
  } finally {
    regionalStore(partnerCluster).write({});
    applications.write(prevApps);
    identity.write('');
    activeRole.write('');
  }
});

test('Cross-role conflict guards: mixed PC assembly service-only fee split, Mitra-only Rakit PC eligibility, operator pause sync, and Partner closure cleanup', async () => {
  const prevApps = applications.read();
  const prevDeleted = deletedAccounts.read();
  const prevDelReqs = deletionRequests.read();
  const cluster = 'TC-PARTNER-CONFLICT';
  const partnerEmail = 'conflict-pw@contoh.com';
  try {
    applications.write([
      {
        id: cluster,
        role: 'partner',
        owner: partnerEmail,
        status: 'approved',
        payment: { fee: 'Rp 15.000.000', method: 'QRIS' },
        data: [['Nama lengkap', 'Hendra Wijaya', 'applicant']],
      },
      ...prevApps,
    ]);
    assert.equal(assignInitialPartnerRegion(cluster, 'Kabupaten Blitar', 'Administrator'), '');
    identity.write(partnerEmail);
    activeRole.write('partner');
    await connectFixture(cluster);

    // Register both an Agen (laptop COD only) and a Mitra (workshop) in Kabupaten Blitar
    updateWorkspace(
      cluster,
      'create',
      formData({
        area: 'Kabupaten Blitar',
        operator: 'agen',
        name: 'Agen Blitar',
        phone: '081233334444',
      }),
    );
    updateWorkspace(
      cluster,
      'create',
      formData({
        area: 'Kabupaten Blitar',
        operator: 'mitra',
        name: 'Mitra Blitar Rakitan',
        phone: '081255556666',
        address: 'Jl. Merdeka No. 9, Kabupaten Blitar',
      }),
    );

    // Mixed Rakit PC order: Rp 6.000.000 physical PC hardware + Rp 200.000 Jasa rakit
    const rakitOrderId = saveOrder({
      owner: 'pembeli.blitar@contoh.com',
      recipient: 'Fajar Blitar',
      method: 'Transfer bank',
      due: 6200000,
      status: 'paid',
      address: { city: 'Kabupaten Blitar', province: 'Jawa Timur' },
      items: [
        {
          name: 'AMD Ryzen 5 5600G + Komponen PC',
          price: 6000000,
          quantity: 1,
          requiresShipping: true,
        },
        {
          name: 'Jasa rakit',
          prepaidService: true,
          price: 200000,
          quantity: 1,
          requiresShipping: true,
        },
      ],
    });
    assert.equal(
      serviceFee({
        due: 6200000,
        items: [
          { name: 'Hardware', price: 6000000, quantity: 1 },
          { name: 'Jasa rakit', prepaidService: true, price: 200000, quantity: 1 },
        ],
      }),
      200000,
    );

    let work = workspace();
    const rakitOrder = work.orders.find(o => o.id === rakitOrderId);
    assert.ok(rakitOrder);
    assert.equal(rakitOrder.serviceDue, 200000);
    // Ledger partner commission is 12% of Rp 200.000 (Rp 24.000), never 12% of Rp 6.200.000!
    assert.equal(work.ledger.grossPaid, 6200000);
    assert.equal(work.ledger.partnerCommission, (200000 * SERVICE_SHARES.partner) / 100);
    assert.equal(work.ledger.operatorAllocation, (200000 * SERVICE_SHARES.operator) / 100);

    // Only Mitra workshop is eligible for Rakit PC — laptop-only Agen is excluded
    const candidates = eligible(work, rakitOrder);
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].operator, 'mitra');
    const agenMember = work.team.find(p => p.operator === 'agen');
    assert.throws(() =>
      updateWorkspace(cluster, 'assign', formData({ id: rakitOrderId, worker: agenMember.code })),
    );

    // Operator self-pause sync: when AG-108 pauses availability, PW-01 cannot assign new work to AG-108
    identity.write('partner@contoh.com');
    activeRole.write('partner');
    await connectFixture('PW-01');
    setAgenAvailability('paused', 'agen@contoh.com');
    const pw01Work = workspace();
    const ag108 = pw01Work.team.find(p => p.code === 'AG-108' && p.area === 'Kota Malang');
    assert.equal(ag108.paused, true);
    const tc1901 = pw01Work.orders.find(o => o.id === 'TC-1901');
    assert.equal(
      eligible(pw01Work, tc1901).some(p => p.code === 'AG-108'),
      false,
    );
    setAgenAvailability('available', 'agen@contoh.com');

    // Dual-Mode Partner completing a non-booking service order sees 70% share in Mitra earnings
    updateWorkspace(
      'PW-01',
      'own-mitra',
      formData({
        direct: 'on',
        storeName: 'Mitra Malang Pusat',
        storeArea: 'Kota Malang',
        storeAddress: 'Jl. Ijen No. 1, Kota Malang',
      }),
    );
    updateWorkspace('PW-01', 'assign', formData({ id: 'TC-1901', worker: 'PW-01' }));
    updateWorkspace(
      'PW-01',
      'finish',
      formData({ id: 'TC-1901', note: 'Unit siap diserahterimakan' }),
    );
    const mitraRows = earnings([], 'mitra', {});
    const earnedRow = mitraRows.find(r => r.id === 'TC-1901');
    assert.ok(earnedRow);
    assert.equal(earnedRow.amount, 105000);
    assert.equal(earnedRow.canRecord, true);

    // Closing an empty Partner Wilayah account disables direct Mitra mode and clears clusterId
    const emptyCluster = 'TC-PARTNER-CLOSE';
    const closeEmail = 'close-pw@contoh.com';
    applications.write([
      {
        id: emptyCluster,
        role: 'partner',
        owner: closeEmail,
        status: 'approved',
        payment: { fee: 'Rp 15.000.000', method: 'QRIS' },
        data: [['Nama lengkap', 'Tutup Klaster', 'applicant']],
      },
      ...applications.read(),
    ]);
    const closeStore = regionalStore(emptyCluster);
    closeStore.write({
      ...closeStore.read(),
      profile: {
        ...closeStore.read().profile,
        direct: true,
        operator: closeEmail,
        storeCode: emptyCluster,
      },
    });
    identity.write(closeEmail);
    activeRole.write('partner');
    const delSub = submitDeletionRequest({
      email: closeEmail,
      role: 'partner',
      scope: 'agen_only',
      reason: 'Selesai kontrak wilayah',
    });
    assert.ok(delSub.record);
    identity.write('admin@contoh.com');
    demoLogin.write('yes');
    activeRole.write('administrator');
    const delDec = decideDeletionRequest(delSub.record.id, 'approved');
    assert.equal(delDec.record.status, 'approved');
    assert.equal(clusterId(closeEmail), '');
    assert.equal(regionalStore(emptyCluster).read().profile.direct, false);
  } finally {
    setAgenAvailability('available', 'agen@contoh.com');
    regionalStore(cluster).write({});
    deletedAccounts.write(prevDeleted);
    deletionRequests.write(prevDelReqs);
    applications.write(prevApps);
    demoLogin.write('');
    identity.write('');
    activeRole.write('');
  }
});
