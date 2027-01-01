import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  capacity,
  limits,
  previewRegistration,
  regionalShare,
  registration,
  serviceArea,
} from './policy.mjs';
import {
  assignments,
  clusterId,
  clusterStamp,
  directPartner,
  onDuty,
  operatorRole,
  regionalStore,
  routeFor,
} from '../js/components/regional-directory.js';
import { workspace, updateWorkspace } from '../js/components/regional-work.js';
import { buildRegionalLedgerCsv } from '../js/components/regional-operations.js';
import { activeRole } from '../js/components/account-view.js';
import {
  applications,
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

test('End-to-end Regional Partner flows: notifications (Email & WhatsApp), outbox, payment settlement, single-partner Mitra mode, team & region drain', () => {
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

    // 5. Register a regional Mitra, pause & unpause dispatch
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
    updateWorkspace(partnerCluster, 'team', formData({ key: addedMember.key }));
    assert.equal(onDuty('Kota Kediri', addedMember.code), false);
    updateWorkspace(partnerCluster, 'team', formData({ key: addedMember.key, paused: '' }));
    assert.equal(onDuty('Kota Kediri', addedMember.code), true);

    // 6. Enable Single-Partner (Mitra) mode in Kabupaten Sidoarjo
    updateWorkspace(
      partnerCluster,
      'profile',
      formData({
        name: 'Dewi Lestari',
        email: 'dewi@regional.contoh',
        phone: '081234567891',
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

    // Finish service order
    updateWorkspace(
      partnerCluster,
      'finish',
      formData({ id: kediriOrderId, note: 'Unit ditemukan dan disetujui pembeli.' }),
    );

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
    assert.equal(work.state.profile.direct, false);
    assert.ok(work.state.alerts.every(a => !a.endsWith('WhatsApp')));
    assert.ok(work.state.alerts.some(a => a.endsWith('Email')));

    // 9. Drain Kota Kediri team & release regions cleanly
    for (const member of workspace().team.filter(m => m.area === 'Kota Kediri')) {
      updateWorkspace(partnerCluster, 'remove', formData({ key: member.key }));
    }
    updateWorkspace(partnerCluster, 'release', formData({ previous: 'Kota Kediri' }));
    for (const member of workspace().team.filter(m => m.area === 'Kabupaten Sidoarjo')) {
      updateWorkspace(partnerCluster, 'remove', formData({ key: member.key }));
    }
    updateWorkspace(partnerCluster, 'release', formData({ previous: 'Kabupaten Sidoarjo' }));
    assert.equal(
      assignments().some(r => r.cluster === partnerCluster),
      false,
    );
  } finally {
    regionalStore(partnerCluster).write({});
    applications.write(prevApps);
    identity.write('');
    activeRole.write('');
  }
});
