import regionsByProvince from '../company/regions.json' with { type: 'json' };

export { regionsByProvince };

export const limits = Object.freeze({ Low: 5, Medium: 4, High: 3, Exclusive: 2 });

export const SERVICE_SHARES = Object.freeze({
  operator: 70,
  partner: 12,
  platform: 18,
});

export const CONSIGNMENT_SHARES = Object.freeze({
  operator: 70,
  partner: 10,
  platform: 20,
});

export const MAX_OUTBOX_ATTEMPTS = 4;
export const ID_MOBILE_PATTERN = '(?:[+]62|62|0)8[0-9]{7,12}';
export const ID_MOBILE_REGEX = /^(?:\+62|62|0)8\d{7,12}$/;
export const CLIENT_FLOW_TTL_MS = 300_000;
export const CLIENT_SESSION_TTL_MS = 1_800_000;

export const tierDetails = {
  Low: {
    max: limits.Low,
    tone: 'success',
    summary: 'Trafik berkembang · Ekonomi lokal bertumbuh',
  },
  Medium: {
    max: limits.Medium,
    tone: 'info',
    summary: 'Trafik menengah · Pusat pendidikan & perdagangan daerah',
  },
  High: {
    max: limits.High,
    tone: 'warning',
    summary: 'Trafik padat · Kawasan industri & penyangga utama',
  },
  Exclusive: {
    max: limits.Exclusive,
    tone: 'danger',
    summary: 'Trafik tertinggi · Pusat ekonomi metropolitan',
  },
};

const tierOverrides = {
  // Exclusive metropolitan hubs (max 2)
  'Kota Administrasi Jakarta Barat': 'Exclusive',
  'Kota Administrasi Jakarta Pusat': 'Exclusive',
  'Kota Administrasi Jakarta Selatan': 'Exclusive',
  'Kota Administrasi Jakarta Timur': 'Exclusive',
  'Kota Administrasi Jakarta Utara': 'Exclusive',
  'Kota Surabaya': 'Exclusive',
  'Kota Bandung': 'Exclusive',
  'Kota Medan': 'Exclusive',
  'Kota Semarang': 'Exclusive',
  'Kota Makassar': 'Exclusive',
  'Kota Denpasar': 'Exclusive',
  'Kota Bekasi': 'Exclusive',
  'Kota Depok': 'Exclusive',
  'Kota Tangerang': 'Exclusive',
  'Kota Tangerang Selatan': 'Exclusive',
  'Kota Batam': 'Exclusive',
  // High traffic industrial & university hubs (max 3)
  'Kabupaten Malang': 'High',
  'Kabupaten Gresik': 'High',
  'Kota Yogyakarta': 'High',
  'Kabupaten Sleman': 'High',
  'Kabupaten Badung': 'High',
  'Kabupaten Bekasi': 'High',
  'Kabupaten Bogor': 'High',
  'Kabupaten Tangerang': 'High',
  'Kota Palembang': 'High',
  'Kota Pekanbaru': 'High',
  'Kota Bandar Lampung': 'High',
  'Kota Balikpapan': 'High',
  'Kota Samarinda': 'High',
  // Medium regional trade & education centers (max 4)
  'Kota Malang': 'Medium',
  'Kabupaten Sidoarjo': 'Medium',
  'Kabupaten Jember': 'Medium',
  'Kota Bogor': 'Medium',
  'Kota Cirebon': 'Medium',
  'Kota Surakarta': 'Medium',
  'Kota Pontianak': 'Medium',
  'Kota Banjarmasin': 'Medium',
  'Kota Manado': 'Medium',
  'Kota Mataram': 'Medium',
  'Kota Padang': 'Medium',
  'Kota Jambi': 'Medium',
  'Kota Kupang': 'Medium',
  'Kota Jayapura': 'Medium',
  'Kota Ambon': 'Medium',
};

export const tiers = Object.freeze(
  Object.fromEntries(
    Object.values(regionsByProvince)
      .flat()
      .map(area => [area, tierOverrides[area] || 'Low']),
  ),
);

export const capacity = areas =>
  areas?.length
    ? Math.min(limits.Low, ...areas.map(area => limits[tiers[area]] ?? limits.Exclusive))
    : limits.Low;

export function previewRegistration(areas, area, claimed = []) {
  const currentCap = capacity(areas);
  if (!area) {
    return {
      ok: false,
      error: '',
      tier: '',
      currentCap,
      nextCap: currentCap,
      nextCount: areas.length,
      remainingAfter: Math.max(0, currentCap - areas.length),
    };
  }
  const tier = tiers[area] || '';
  const nextAreas = [...areas, area];
  const nextCap = capacity(nextAreas);
  if (!Object.hasOwn(tiers, area) || claimed.includes(area)) {
    return {
      ok: false,
      error: 'Wilayah tidak tersedia.',
      tier,
      currentCap,
      nextCap,
      nextCount: nextAreas.length,
      remainingAfter: 0,
    };
  }
  if (areas.length >= nextCap) {
    return {
      ok: false,
      error: 'Melebihi batas ' + nextCap + ' wilayah.',
      tier,
      currentCap,
      nextCap,
      nextCount: nextAreas.length,
      remainingAfter: 0,
    };
  }
  return {
    ok: true,
    error: '',
    tier,
    currentCap,
    nextCap,
    nextCount: nextAreas.length,
    remainingAfter: Math.max(0, nextCap - nextAreas.length),
  };
}

export function registration(areas, area, claimed = []) {
  return previewRegistration(areas, area, claimed).error;
}

export const isServiceLine = line =>
  Boolean(line?.booking || line?.service || line?.prepaidService);

export function requiresMitraWorkshop(order) {
  return Boolean(order?.items?.some(line => line?.prepaidService || line?.service === 'rakit-pc'));
}

export function serviceArea(order) {
  const lines = order?.items?.filter(isServiceLine) || [];
  const areas = new Set(
    lines
      .map(
        line =>
          line.booking?.area ||
          line.area ||
          (line.prepaidService && order.shipping === 'pickup'
            ? 'Kota Malang'
            : order.address?.city),
      )
      .filter(Boolean),
  );
  return areas.size === 1 ? [...areas][0] || '' : '';
}

export function serviceFee(order) {
  const lines = order?.items?.filter(isServiceLine) || [];
  if (!lines.length) return 0;
  const serviceTotal = lines.reduce(
    (sum, line) =>
      sum + Math.max(0, Number(line.price) || 0) * Math.max(1, Number(line.quantity) || 1),
    0,
  );
  if (!serviceTotal) return Math.max(0, Math.round(Number(order?.due) || 0));
  const due = Number(order?.due);
  return Number.isFinite(due) && due >= 0 ? Math.min(serviceTotal, Math.round(due)) : serviceTotal;
}

export function regionalShare(grossAmount) {
  const gross = Math.max(0, Math.round(Number(grossAmount) || 0));
  const operator = Math.round((gross * SERVICE_SHARES.operator) / 100);
  const partner = Math.round((gross * SERVICE_SHARES.partner) / 100);
  const platform = Math.max(0, gross - operator - partner);
  return { gross, operator, partner, platform };
}

export function formatWib(
  value = Date.now(),
  options = { dateStyle: 'medium', timeStyle: 'short' },
) {
  return (
    new Date(value).toLocaleString('id-ID', {
      ...options,
      timeZone: 'Asia/Jakarta',
    }) + ' WIB'
  );
}

export const notices = {
  orders: 'Pesanan layanan',
  payments: 'Pembayaran',
  team: 'Wilayah dan tim',
};

export const channels = ['Email', 'WhatsApp'];
