import { serviceReady } from '../js/components/client-session.js';
import { assignments, regionalStore, onDuty } from '../js/components/regional-directory.js';
import { storeBrand } from '../js/components/store-brand.js';
import {
  approvedCity,
  latestRegion,
  locationText,
  regionRequests,
} from '../js/components/agent-regions.js';
import {
  applications,
  approvedApplication,
  isAccountClosed,
  owner,
} from '../js/components/role-applications.js';
import { agenAvailability } from '../js/components/agent-settings.js';
// The area and staff list are fictional wireframe data. Never send a request to an unrelated area.
export const stores = [
  {
    code: 'MT-201',
    name: 'Mitra Lowokwaru',
    area: 'Kota Malang',
    address: 'Jl. Contoh 12, Lowokwaru',
  },
  { code: 'MT-202', name: 'Mitra Klojen', area: 'Kota Malang', address: 'Jl. Contoh 8, Klojen' },
  { code: 'MT-203', name: 'Mitra Batu', area: 'Kota Batu', address: 'Jl. Contoh 5, Batu' },
  {
    code: 'MT-204',
    name: 'Mitra Surabaya',
    area: 'Kota Surabaya',
    address: 'Jl. Contoh 10, Gubeng',
  },
].map(store => ({ ...store, operator: 'mitra', role: 'Mitra toko' }));
export const categories = {
  laptop: 'Laptop',
  ram: 'RAM',
  'ssd-hdd': 'SSD / HDD',
  'kartu-grafis': 'Kartu grafis',
  prosesor: 'Prosesor',
  motherboard: 'Motherboard',
  aksesori: 'Aksesori',
  monitor: 'Monitor',
};
const teams = [
  ['Kota Malang, Kabupaten Malang, Kota Batu', 'AG-104', 'Raka Pratama', 'AG-108', 'Damar Saputra'],
  ['Kota Surabaya, Kabupaten Sidoarjo', 'AG-112', 'Bagas Kurniawan', 'AG-113', 'Fajar Utama'],
  [
    'Kota Kediri, Kota Blitar, Kota Pasuruan',
    'AG-119',
    'Ilham Firmansyah',
    'AG-120',
    'Dedi Prasetyo',
  ],
];
export const roster = [
  ...stores,
  ...teams.flatMap(([area, code, name, alternate, second]) =>
    [
      { code, name },
      { code: alternate, name: second },
    ].map(person => ({ ...person, area, operator: 'agen', role: 'Agen pemeriksa' })),
  ),
];
export function operatorCode(role, email = owner()) {
  if (isAccountClosed(email, role)) return '';
  return (
    approvedApplication(role, email)?.id ||
    (role === 'agen'
      ? { 'ayu@example.com': 'AG-104', 'agen@contoh.com': email === owner() ? 'AG-108' : '' }[
          email
        ] || ''
      : role === 'mitra' && email === 'mitra@contoh.com'
        ? 'MT-202'
        : '')
  );
}

export function approvedOperators(role, assigned = false) {
  const entries = applications.read();
  const mitraOwners = new Set(
    entries
      .filter(
        a =>
          a.role === 'mitra' &&
          a.payment &&
          a.status === 'approved' &&
          !isAccountClosed(a.owner, 'mitra'),
      )
      .map(a => a.owner),
  );
  return entries
    .filter(
      a =>
        a.role === role &&
        a.payment &&
        (assigned ? ['approved', 'superseded'].includes(a.status) : a.status === 'approved') &&
        (assigned || !isAccountClosed(a.owner, role)) &&
        (assigned || role !== 'agen' || !mitraOwners.has(a.owner)),
    )
    .map(a => {
      const data = Object.fromEntries(a.data.map(([, value, id]) => [id, value]));
      const region = latestRegion(a.owner, true, role)?.proposed;
      const base = {
        code: a.id,
        email: a.owner,
        operator: role,
        role: role === 'mitra' ? 'Mitra toko' : 'Agen pemeriksa',
        initialArea: data['work-area'],
        area: region?.city || data['work-area'],
        name: role === 'mitra' ? data['store-name'] : data.applicant,
        address: region ? locationText(region) : data['store-location'],
      };
      return role === 'mitra' ? { ...base, ...storeBrand(a.id).read() } : base;
    });
}

function managedStores() {
  return assignments().flatMap(({ cluster, area }) => {
    const p = regionalStore(cluster).read()?.profile;
    if (!p?.direct || p.storeArea !== area || !p.storeCode) return [];
    const fixture = stores.find(store => store.code === p.storeCode);
    return [
      {
        area,
        cluster,
        code: p.storeCode,
        operator: 'mitra',
        role: 'Mitra toko',
        name: p.storeName || fixture?.name || p.name,
        address: p.storeAddress,
        email: fixture ? undefined : p.operator,
        availability: approvedApplication('mitra', p.operator)
          ? p.operator
          : 'preview-' + p.storeCode,
        ...storeBrand(p.storeCode).read(),
      },
    ];
  });
}
function storeDirectory(assigned = false) {
  const managed = managedStores();
  return [
    ...managed,
    ...[...stores, ...approvedOperators('mitra', assigned)].filter(
      store => !managed.some(p => p.code === store.code),
    ),
  ];
}
export function findOperator(code) {
  const managed = managedStores().find(p => p.code === code);
  if (managed) return managed;
  if (!code) return null;
  const fromRoster = roster.find(item => item.code === code);
  if (fromRoster) {
    return fromRoster.operator === 'mitra'
      ? { ...fromRoster, ...storeBrand(code).read() }
      : fromRoster;
  }
  return (
    approvedOperators('mitra', true).find(item => item.code === code) ||
    approvedOperators('agen', true).find(item => item.code === code) ||
    null
  );
}

export function availableStores(area, requester = '') {
  return storeDirectory()
    .filter(
      p =>
        p.area === area &&
        (!p.cluster || serviceReady(p.cluster, p.email)) &&
        onDuty(area, p.code) &&
        (!p.email || (!isAccountClosed(p.email, 'mitra') && p.email !== requester)) &&
        agenAvailability(p.availability || p.email || 'preview-' + p.code) === 'available',
    )
    .map(p => ({ ...p, ...storeBrand(p.code).read() }));
}

export function operatorLocation(role, email, code) {
  return (
    (role === 'mitra' && managedStores().find(p => p.code === code)?.area) ||
    approvedOperators(role).find(person => person.code === code)?.area ||
    approvedCity(email, role) ||
    (role === 'mitra' ? stores.find(store => store.code === code)?.area : '')
  );
}

function covers(person, area, role, assigned) {
  if (!assigned) return person.area?.split(', ').includes(area);
  return (
    person.area?.split(', ').includes(area) ||
    person.initialArea?.split(', ').includes(area) ||
    regionRequests
      .read()
      .some(
        r =>
          r.email === person.email &&
          (r.role || 'agen') === role &&
          r.status === 'approved' &&
          r.proposed.city === area,
      )
  );
}

export function candidates(
  { area, venue, category, store, agentCode, buyer, requester },
  assigned = false,
) {
  if (!Object.hasOwn(categories, category)) return [];
  if (venue === 'store') {
    if (!assigned)
      return availableStores(area, requester).filter(
        p => p.code === store && (!p.email || !buyer || p.email !== buyer.toLowerCase()),
      );
    return storeDirectory(true)
      .filter(
        p =>
          p.code === store &&
          (!agentCode || agentCode === p.code) &&
          covers(p, area, 'mitra', true),
      )
      .map(p => ({ ...p, ...storeBrand(p.code).read() }));
  }
  if (venue !== 'seller' || category !== 'laptop') return [];
  const agents = roster
    .filter(p => p.operator === 'agen')
    .map(p => {
      const email = { 'AG-104': 'ayu@example.com', 'AG-108': 'agen@contoh.com' }[p.code];
      return email ? { ...p, initialArea: p.area, area: approvedCity(email) || p.area, email } : p;
    });
  return [...agents, ...approvedOperators('agen', assigned)].filter(
    p =>
      (assigned || onDuty(area, p.code)) &&
      (!assigned || !agentCode || p.code === agentCode) &&
      (assigned ||
        !p.email ||
        (!isAccountClosed(p.email, 'agen') &&
          p.email !== requester &&
          (!buyer || p.email !== buyer.toLowerCase()) &&
          agenAvailability(p.email) === 'available' &&
          (p.code !== 'AG-104' || !approvedApplication('mitra', p.email)))) &&
      covers(p, area, 'agen', assigned),
  );
}
export function allocate(booking, orders, except) {
  const pool = candidates(booking, Boolean(except));
  const loads = new Map(
    pool.map(person => [person.code, { person, fees: 0, count: 0, last: 0, busy: false }]),
  );
  for (const order of orders) {
    if (order.id === except || !['pending', 'paid'].includes(order.status)) continue;
    const line = order.items.find(item => item.booking);
    const entry = loads.get(line?.booking.agentCode);
    if (!entry) continue;
    entry.count++;
    entry.fees += line.price;
    entry.last = Math.max(entry.last, order.created || 0);
    entry.busy ||= line.booking.slot === booking.slot;
  }
  return (
    [...loads.values()]
      .filter(entry => !entry.busy)
      .sort((a, b) => a.count - b.count || a.fees - b.fees || a.last - b.last)[0]?.person || null
  );
}
export const shippingNote =
  'Mitra dapat mengirim lewat kurir dengan rincian biaya kemasan dan ongkir. Pendampingan Agen Rp50.000 mencakup pemantauan pengemasan oleh pembeli, pengantaran ke kurir dan pencatatan resi. Setujui dan bayar biaya tambahan hanya melalui Toko Cece.';
