import { createJsonStorage } from '../../components/storage.js';

function isValidCheckoutDraft(value) {
  return Boolean(value && typeof value === 'object' && Array.isArray(value.items));
}

export const checkoutDraft = createJsonStorage(
  'tokocece.checkout.v1',
  () => null,
  'sessionStorage',
  isValidCheckoutDraft,
);

export const GIFT_CARD_CODE = 'CECE-250';
export const GIFT_CARD_AMOUNT = 250000;

export const externalPurchase = items =>
  items.some(
    line =>
      line.service === 'titip-cari' ||
      (line.service === 'inspeksi' && line.booking?.venue !== 'store'),
  );
export const giftInUse = (orders, id) =>
  orders.some(order => order.gift && order.id !== id && ['paid', 'pending'].includes(order.status));

export const deliveryLabels = {
  regular: 'Reguler',
  express: 'Ekspres',
  pickup: 'Ambil di Malang',
  none: 'Layanan tanpa pengiriman',
};

export const shipsPhysical = items =>
  items.some(line => line.requiresShipping === true || !line.service);

const sampleItems = [
  { name: 'MacBook Air M1', quantity: 1, spec: '8 GB RAM · 256 GB', price: 9500000 },
  { name: 'Logitech M331', quantity: 1, spec: 'Mouse · Nirkabel', price: 185000 },
];

const sampleContact = {
  recipient: 'Dina Putri',
  contact: 'dina@example.com',
  province: 'Jawa Timur',
  city: 'Malang',
  district: 'Lowokwaru',
  postal: '65141',
  street: 'Jl. Melati No. 12',
};

export const demoOrder = {
  items: sampleItems,
  shipping: 'regular',
  contact: sampleContact.contact,
  address: sampleContact,
  method: 'Transfer bank',
  id: 'TC-1024',
  demo: true,
};

export function resolveFlowRoute(page, slug) {
  const explicit =
    page.dataset['route' + slug.replace(/(?:^|-)([a-z])/g, (_, c) => c.toUpperCase())];
  return explicit || slug + '.html';
}
