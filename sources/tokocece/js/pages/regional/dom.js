import { workLink } from '../../../ssr/workspace.mjs';
import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { capacity, tiers } from '../../../regional/policy.mjs';
import { serviceIcon } from '../../components/item-media.js';
import { proofs } from '../../components/payment-proof.js';
import { canVerify } from '../payment-verification.js';

export const ORDER_STATUS_LABELS = Object.freeze({
  pending: 'Menunggu pembayaran',
  paid: 'Lunas',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
});

export const placeholder =
  '<span class="tc-product-placeholder tc-person-slot" aria-hidden="true"></span>';

export const button = (label, style = 'outline', extraAttrs = '') =>
  `<button class="tc-button tc-button--${style}"${extraAttrs ? ' ' + extraAttrs : ''}>${label}</button>`;

export const tile = (title, body, action = '', style = '') =>
  `<section class="tc-work-tile${style ? ' ' + style : ''}"><div class="tc-member-heading"><h2>${title}</h2>${action}</div>${body}</section>`;

export const link = (href, image, title, note, badge = '', assetsPrefix) =>
  workLink(href, image, title, note, '', badge, assetsPrefix);

export const serviceImage = order =>
  serviceIcon(
    order.items.find(line => line.service || line.prepaidService || line.booking) || {},
  ) || 'shield';

export const row = (title, note, action = '', media = '', id = '') =>
  `<div class="tc-regional-row"${id ? ' id="' + esc(id) + '"' : ''}>${media}<div><strong>${esc(title)}</strong><p>${esc(note)}</p></div>${action}</div>`;

export const form = (action, body, extraAttrs = '') =>
  `<form data-action="${action}" class="tc-account-form"${extraAttrs ? ' ' + extraAttrs : ''}>${body}</form>`;

export const hidden = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;

export const totals = areas => areas.length + ' dari ' + capacity(areas) + ' wilayah';

export const areaList = areas =>
  tile(
    'Wilayah aktif',
    areas.map(area => row(area, tiers[area])).join('') ||
      '<p>Daftarkan wilayah pertama untuk menerima pesanan layanan.</p>',
  );

export const waitingProofs = () =>
  proofs.read().filter(item => item.status === 'waiting' && canVerify(item));
