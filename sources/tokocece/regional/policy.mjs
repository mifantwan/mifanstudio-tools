export const limits = { Low: 5, Medium: 4, High: 3, Exclusive: 2 };

export const tierDetails = {
  Low: {
    max: 5,
    tone: 'success',
    summary: 'Trafik berkembang · Ekonomi lokal bertumbuh',
  },
  Medium: {
    max: 4,
    tone: 'info',
    summary: 'Trafik menengah · Pusat pendidikan & perdagangan daerah',
  },
  High: {
    max: 3,
    tone: 'warning',
    summary: 'Trafik padat · Kawasan industri & penyangga utama',
  },
  Exclusive: {
    max: 2,
    tone: 'danger',
    summary: 'Trafik tertinggi · Pusat ekonomi metropolitan',
  },
};

export const tiers = {
  'Kota Malang': 'Medium',
  'Kota Batu': 'Low',
  'Kabupaten Malang': 'High',
  'Kota Surabaya': 'Exclusive',
  'Kabupaten Sidoarjo': 'Medium',
  'Kabupaten Gresik': 'High',
  'Kabupaten Jember': 'Medium',
  'Kota Blitar': 'Low',
  'Kota Kediri': 'Low',
  'Kota Pasuruan': 'Low',
  'Kota Madiun': 'Low',
  'Kota Yogyakarta': 'High',
  'Kota Bandung': 'Exclusive',
};

export const capacity = areas =>
  areas?.length ? Math.min(5, ...areas.map(area => limits[tiers[area]] ?? 2)) : 5;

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

export function serviceArea(order) {
  const lines =
    order?.items?.filter(line => line.booking || line.service || line.prepaidService) || [];
  const areas = new Set(
    lines.map(line => line.booking?.area || line.area || order.address?.city).filter(Boolean),
  );
  return areas.size === 1 ? [...areas][0] || '' : '';
}

export function regionalShare(grossAmount) {
  const gross = Math.max(0, Math.round(Number(grossAmount) || 0));
  const operator = Math.round(gross * 0.7);
  const partner = Math.round(gross * 0.12);
  const platform = Math.max(0, gross - operator - partner);
  return { gross, operator, partner, platform };
}

export const notices = {
  orders: 'Pesanan layanan',
  payments: 'Pembayaran',
  team: 'Wilayah dan tim',
};

export const channels = ['Email', 'WhatsApp'];
