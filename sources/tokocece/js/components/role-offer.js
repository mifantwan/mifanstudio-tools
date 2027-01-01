import { opportunities } from '../../company/content.mjs';
import { escapeHtml } from '../../ssr/format.mjs';
import { themePicture } from '../../theme-picture.mjs';
import { resolveAssetsPrefix } from './asset-icon.js';
import { proofFor, proofLabels, registrationKey } from './payment-proof.js';
import { application, owner, states } from './role-applications.js';

const [, mitraPlan, partnerPlan] = opportunities.partnership;

const OFFERS = [
  {
    key: 'mitra',
    title: mitraPlan[0],
    fee: mitraPlan[1],
    badge: 'Populer untuk teknisi',
    icon: 'box',
    art: 'pc-workshop.webp',
    pitch:
      'Perluas dari COD laptop ke seluruh 8 kategori komponen PC, monitor, aksesori, dan layanan Titip Beli di lokasi tokomu. Setelah disetujui, Mitra menggantikan peran Agen. Pengaturan akun dan pembelian pribadi tetap tersedia.',
    perks: ['8 kategori inspeksi perangkat', 'Buka layanan Titip Beli', 'Bagi hasil jasa 70%'],
  },
  {
    key: 'partner',
    title: partnerPlan[0],
    fee: partnerPlan[1],
    badge: 'Skala jaringan',
    icon: 'pin',
    art: 'header-titip-cari.webp',
    pitch:
      'Koordinasikan jaringan titik layanan di 2–5 kota/kabupaten sesuai tingkat wilayah sambil mempertahankan akun pembeli. Setelah disetujui, akses kerja beralih ke dasbor Partner Wilayah (dengan opsi mode Mitra tunggal di satu wilayah aktif).',
    perks: ['Portofolio 2–5 wilayah', 'Bagi hasil jaringan 12%', 'Opsi mode Mitra tunggal'],
  },
];

function offerAction(offer, entry, proof) {
  const { key: track, fee } = offer;
  if (entry?.status === 'approved') {
    return {
      href: 'account-roles.html',
      label: 'Peran aktif · Ganti peran',
      statusText: 'Aktif di akunmu',
      tone: 'success',
      primary: false,
    };
  }
  if (entry?.status === 'paid') {
    return {
      href: `account-${track}-apply.html`,
      label: 'Lengkapi formulir',
      statusText: states.paid,
      tone: 'warning',
      primary: true,
    };
  }
  if (entry?.status === 'revise') {
    return {
      href: `account-${track}-apply.html`,
      label: 'Perbaiki pengajuan',
      statusText: states.revise,
      tone: 'warning',
      primary: true,
    };
  }
  if (entry?.status === 'pending') {
    return {
      href: `account-${track}-review.html`,
      label: 'Pantau tinjauan',
      statusText: states.pending,
      tone: 'info',
      primary: false,
    };
  }
  if (proof) {
    return {
      href: `account-${track}-apply.html`,
      label: 'Cek verifikasi bukti',
      statusText: proofLabels[proof.status],
      tone: 'warning',
      primary: false,
    };
  }
  return {
    href: `account-${track}-apply.html`,
    label: track === 'mitra' ? 'Ajukan Mitra Toko' : 'Ajukan Partner Wilayah',
    statusText: `Biaya awal ${fee}`,
    tone: 'info',
    primary: true,
  };
}

export function bindRoleUpgradeOffer(host, { compact = false, assetsPrefix, role = 'agen' } = {}) {
  if (!host) return;
  const prefix = assetsPrefix || resolveAssetsPrefix(host);
  const email = owner();
  const forMitra = role === 'mitra';
  const offers = forMitra ? OFFERS.filter(offer => offer.key === 'partner') : OFFERS;
  const cards = offers
    .map(offer => {
      const entry = application(offer.key);
      const proof = entry ? null : proofFor(registrationKey(email, offer.key));
      const action = offerAction(offer, entry, proof);
      const pitch = forMitra
        ? 'Koordinasikan jaringan titik layanan di 2–5 wilayah sesuai tingkat. Setelah disetujui, akses operasional beralih ke dasbor Partner Wilayah dengan opsi mode Mitra tunggal.'
        : offer.pitch;
      const picture = themePicture(
        `${prefix}images/brand/${offer.art}`,
        'class="tc-offer-art" loading="lazy"',
      );
      return `<article class="tc-role-offer-card" data-offer-role="${offer.key}">
      <div class="tc-role-offer-media">
        ${picture}
        <span class="tc-badge tc-badge--${action.tone}">${escapeHtml(action.statusText)}</span>
      </div>
      <div class="tc-role-offer-body">
        <div class="tc-account-between">
          <strong><img class="tc-icon" width="20" height="20" alt="" src="${prefix}images/icons/${offer.icon}.svg">${escapeHtml(offer.title)}</strong>
          <small>${escapeHtml(offer.badge)}</small>
        </div>
        <p>${escapeHtml(pitch)}</p>
        ${
          compact
            ? ''
            : `<ul class="tc-role-offer-perks">${offer.perks.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
        }
        <a class="tc-button ${action.primary ? 'tc-button--primary' : 'tc-button--outline'}" href="${action.href}">
          <img class="tc-icon" width="18" height="18" alt="" src="${prefix}images/icons/star.svg">
          <span>${escapeHtml(action.label)}</span>
        </a>
      </div>
    </article>`;
    })
    .join('');

  host.hidden = false;
  host.innerHTML = `<div class="tc-member-heading">
      <div>
        <h2>${forMitra ? 'Partner Wilayah' : 'Tingkatkan peran'}</h2>
      </div>
      <a href="account-user-upgrade.html">Bandingkan peran →</a>
    </div>
    <div class="tc-role-offer-grid${compact ? ' is-compact' : ''}">
      ${cards}
    </div>`;
}

export const mountRoleUpgradeOffer = bindRoleUpgradeOffer;
