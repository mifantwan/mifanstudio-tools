export const agentSections = [
  ['profile', 'Profil Agen', 'user'],
  ['region', 'Wilayah Agen', 'pin'],
  ['addresses', 'Alamat pengiriman', 'box'],
  ['payout', 'Tujuan pembayaran', 'payment'],
  ['security', 'Keamanan', 'shield'],
  ['upgrade', 'Tingkatkan peran', 'star'],
];
export const destinations = [
  ['Bank Contoh', 'DEMO-0000-1234-5678'],
  ['Bank Nusantara Demo', 'DEMO-0000-7865-3201'],
  ['DOKU Wallet', 'DEMO-0812-0000-4102'],
];

export function workSections(role) {
  if (role === 'agen') return agentSections;
  return [
    ...agentSections.map(([slug, label, art]) => [slug, label.replace('Agen', 'Mitra'), art]),
    ['store', 'Profil toko', 'box'],
  ];
}
export const workProfileFile = (role, slug = 'profile') =>
  slug === 'upgrade' ? 'account-user-upgrade.html' : role + '-' + slug + '.html';
