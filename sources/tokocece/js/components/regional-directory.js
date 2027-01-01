import { serviceReady } from './client-session.js';
import { currentRole } from './account-view.js';
import { createJsonStorage } from './storage.js';
import {
  owner,
  approvedApplication,
  demoLogin,
  identity,
  isAccountClosed,
} from './role-applications.js';
import { registration, serviceArea } from '../../regional/policy.mjs';

const demo = 'PW-01';
const DEMO_SEED_TIME = Date.UTC(2026, 11, 30, 6, 30);

const directory = createJsonStorage('tokocece.regional.directory.v1', () => [
  { area: 'Kota Malang', cluster: demo, version: 1 },
  { area: 'Kota Batu', cluster: demo, version: 1 },
]);

export function clusterId(email = owner()) {
  if (isAccountClosed(email, 'partner')) return '';
  return (
    approvedApplication('partner', email)?.id ||
    ((email === owner() && (demoLogin.read() || !identity.read())) || email === 'partner@contoh.com'
      ? demo
      : '')
  );
}

export function clusterStamp(cluster) {
  const rows = directory.read().filter(row => row.cluster === cluster);
  const version = rows.reduce((max, row) => Math.max(max, Number(row.version) || 1), 1);
  return {
    cluster,
    db: 'pg-regional-' + String(cluster || 'cluster').toLowerCase(),
    version,
  };
}

export const assignments = () => directory.read().filter(row => !row.archived);

export const hasRegionalPartner = area =>
  Boolean(area) && assignments().some(row => row.area === area);

export function assignInitialPartnerRegion(cluster, area, actor = owner()) {
  if (!cluster || !area) return '';
  const current = directory.read();
  const active = current.filter(row => !row.archived);
  if (active.some(row => row.cluster === cluster && row.area === area)) return '';
  const clusterAreas = active.filter(row => row.cluster === cluster).map(row => row.area);
  const error = registration(
    clusterAreas,
    area,
    active.map(row => row.area),
  );
  if (error) return error;
  const nextVersion = clusterStamp(cluster).version + 1;
  current.push({ area, cluster, version: nextVersion, created: { actor, at: Date.now() } });
  return directory.write(current) ? '' : 'Gagal menyimpan penugasan wilayah awal.';
}

export function changeRegion(area, previous = '') {
  const cluster = clusterId();
  const current = directory.read();
  if (
    !cluster ||
    currentRole() !== 'partner' ||
    (previous &&
      !current.some(row => !row.archived && row.cluster === cluster && row.area === previous))
  ) {
    throw Error('Akses ditolak.');
  }
  const rows = assignments().filter(row => row.area !== previous);
  const actor = owner();
  const at = Date.now();
  const nextVersion = clusterStamp(cluster).version + 1;
  if (previous) {
    const existing = current.find(row => row.area === previous && !row.archived);
    if (existing) existing.archived = { actor, at, version: nextVersion };
  }
  if (area) {
    const error = registration(
      rows.filter(r => r.cluster === cluster).map(r => r.area),
      area,
      rows.map(r => r.area),
    );
    if (error) throw Error(error);
    current.push({ area, cluster, version: nextVersion, created: { actor, at } });
  }
  directory.write(current, { throwOnError: true });
}

export function regionHistory(cluster) {
  return directory
    .read()
    .filter(row => row.cluster === cluster)
    .flatMap(row => [
      ...(row.created ? [{ ...row.created, message: row.area + ' terdaftar.' }] : []),
      ...(row.archived ? [{ ...row.archived, message: row.area + ' dilepas.' }] : []),
    ]);
}

export function routeFor(order) {
  if (order?.regionalRoute) return order.regionalRoute;
  if (!order?.items?.some(line => line.service || line.booking || line.prepaidService)) return;
  const area = serviceArea(order);
  const match = assignments().find(row => row.area === area);
  if (!match) return { area, cluster: 'unassigned' };
  const stamp = clusterStamp(match.cluster);
  return {
    area: match.area,
    cluster: match.cluster,
    db: stamp.db,
    version: match.version || stamp.version,
  };
}

function demoClusterOrders() {
  return [
    {
      id: 'TC-1901',
      owner: 'dimas.malang@contoh.com',
      recipient: 'Dimas Saputra',
      method: 'QRIS',
      status: 'paid',
      due: 150000,
      fee: 0,
      created: DEMO_SEED_TIME + 3_600_000,
      regionalRoute: { area: 'Kota Malang', cluster: demo, db: 'pg-regional-pw-01', version: 1 },
      history: [{ status: 'paid', actor: 'DOKU · Simulasi', at: DEMO_SEED_TIME + 3_600_000 }],
      items: [
        {
          name: 'Titip Cari · ThinkPad X1 Carbon Gen 9',
          service: 'titip-cari',
          area: 'Kota Malang',
          price: 150000,
          quantity: 1,
          rows: [
            ['Perangkat', 'ThinkPad X1 Carbon Gen 9'],
            ['Anggaran maksimal', 'Rp 9.500.000'],
          ],
        },
      ],
    },
    {
      id: 'TC-1902',
      owner: 'nadia.batu@contoh.com',
      recipient: 'Nadia Kusuma',
      method: 'Transfer bank',
      status: 'paid',
      due: 150000,
      fee: 0,
      created: DEMO_SEED_TIME,
      regionalRoute: { area: 'Kota Batu', cluster: demo, db: 'pg-regional-pw-01', version: 1 },
      history: [{ status: 'paid', actor: 'DOKU · Simulasi', at: DEMO_SEED_TIME }],
      items: [
        {
          name: 'Inspeksi toko · Mitra Batu',
          service: 'inspeksi',
          price: 150000,
          quantity: 1,
          booking: {
            area: 'Kota Batu',
            venue: 'store',
            store: 'MT-203',
            agentCode: 'MT-203',
            category: 'laptop',
            slot: '2026-12-30T13:00',
          },
        },
      ],
    },
  ];
}

export const regionalStore = cluster =>
  createJsonStorage('tokocece.regional.' + cluster + '.v1', () => ({
    profile: {
      name: cluster === demo ? 'Ayu Pratiwi' : '',
      phone: cluster === demo ? '081200000013' : '',
      email: cluster === demo ? 'partner.malang@contoh.com' : '',
      direct: false,
      storeName: cluster === demo ? 'Mitra Lowokwaru' : '',
      storeArea: cluster === demo ? 'Kota Malang' : '',
      storeAddress: cluster === demo ? 'Jl. Contoh 12, Lowokwaru' : '',
    },
    clusterOrders: cluster === demo ? demoClusterOrders() : [],
    members: [],
    removed: [],
    paused: [],
    overrides: {},
    connections: [],
    outbox: [],
    jobs:
      cluster === demo
        ? {
            'TC-1902': {
              worker: 'MT-203',
              done: '30 Des 2026, 14.15 WIB',
              note: 'Pemeriksaan 6 titik laptop selesai, laporan diserahkan ke pembeli.',
            },
          }
        : {},
    alerts: [],
    history:
      cluster === demo
        ? [
            {
              message: 'Klaster PW-01 aktif untuk Kota Malang & Kota Batu.',
              target: demo,
              actor: 'Sistem',
              action: 'init',
              at: DEMO_SEED_TIME,
              delivery: [],
            },
          ]
        : [],
  }));

export function partnerStoreCode(cluster, email = owner()) {
  return approvedApplication('mitra', email)?.id || (cluster === demo ? 'MT-PW-01' : cluster);
}

export function directPartner() {
  const cluster = clusterId();
  if (currentRole() !== 'partner' || !cluster || !serviceReady(cluster)) return '';
  const p = regionalStore(cluster).read()?.profile;
  return p?.direct &&
    p.operator === owner() &&
    p.storeCode === partnerStoreCode(cluster) &&
    assignments().some(row => row.cluster === cluster && row.area === p.storeArea)
    ? cluster
    : '';
}

export function operatorRole() {
  return directPartner() ? 'mitra' : currentRole();
}

export function onDuty(area, code) {
  const row = assignments().find(r => r.area === area);
  if (!row) return true;
  const state = regionalStore(row.cluster).read();
  const key = area + '/' + code;
  return !state?.paused?.includes(key) && !state?.removed?.includes(key);
}
