import { approvedCity, regionRequests } from '../js/components/agent-regions.js';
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
export function candidates({ area, venue, category, store, agentCode }, assigned = false) {
  if (!Object.hasOwn(categories, category)) return [];
  if (venue === 'store') return stores.filter(p => p.area === area && p.code === store);
  if (venue !== 'seller' || category !== 'laptop') return [];
  const override = approvedCity();
  return roster.filter(p => {
    if (p.operator !== 'agen') return false;
    if (p.code !== 'AG-104' || !override) {
      if (!assigned && p.code === 'AG-104' && agenAvailability() === 'paused') return false;
      return p.area.split(', ').includes(area);
    }
    if (assigned && agentCode === p.code)
      return (
        p.area.split(', ').includes(area) ||
        regionRequests.read().some(r => r.status === 'approved' && r.proposed.city === area)
      );
    if (p.code === 'AG-104' && agenAvailability() === 'paused') return false;
    return area === override;
  });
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
  'Bantuan pengiriman bersifat opsional. Pendampingan atau antar paket dan biayanya disepakati langsung dengan petugas. Toko Cece tidak menanggung layanan ini dan tidak mengambil bagian dari biayanya.';
