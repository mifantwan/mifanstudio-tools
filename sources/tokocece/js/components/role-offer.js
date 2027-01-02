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
    art: 'service-rakit-pc.webp',
    pitch: 'Inspeksi 8 kategori perangkat dan layani Titip Beli.',
  },
  {
    key: 'partner',
    title: partnerPlan[0],
    fee: partnerPlan[1],
    art: 'service-titip-cari.webp',
    pitch: 'Kelola jaringan layanan di 2–5 wilayah.',
  },
];

function offerAction(offer, entry, proof) {
  const { key: track, fee } = offer;
  if (entry?.status === 'approved') {
    return {
      href: 'account-roles.html',
      label: 'Peran aktif · Ganti peran',
      statusText: 'Aktif di akunmu',
      primary: false,
    };
  }
  if (entry?.status === 'paid') {
    return {
      href: `account-${track}-apply.html`,
      label: 'Lengkapi formulir',
      statusText: states.paid,
      primary: true,
    };
  }
  if (entry?.status === 'revise') {
    return {
      href: `account-${track}-apply.html`,
      label: 'Perbaiki pengajuan',
      statusText: states.revise,
      primary: true,
    };
  }
  if (entry?.status === 'pending') {
    return {
      href: `account-${track}-review.html`,
      label: 'Pantau tinjauan',
      statusText: states.pending,
      primary: false,
    };
  }
  if (proof) {
    return {
      href: `account-${track}-apply.html`,
      label: 'Cek verifikasi bukti',
      statusText: proofLabels[proof.status],
      primary: false,
    };
  }
  return {
    href: `account-${track}-apply.html`,
    label: 'Ajukan',
    statusText: fee,
    initial: true,
    primary: true,
  };
}

export function bindRoleUpgradeOffer(host, { assetsPrefix, role = 'agen' } = {}) {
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
      const picture = themePicture(
        `${prefix}images/brand/${offer.art}`,
        'class="tc-offer-art" loading="lazy"',
      );
      return `<article class="tc-role-offer-card" data-offer-role="${offer.key}">
      <div class="tc-offer-scene">
        <div>
          <strong>${escapeHtml(offer.title)}</strong>
          <p>${escapeHtml(offer.pitch)}</p>
          <span>Bagi hasil ${offer.key === 'mitra' ? 'jasa 70%' : 'jaringan 12%'}</span>
        </div>
        ${picture}
      </div>
      <div class="tc-offer-footer">
        <div><small>${action.initial ? 'Biaya awal' : 'Status'}</small>
          <strong>${escapeHtml(action.statusText)}</strong>
        </div>
        <a class="tc-button ${action.primary ? 'tc-button--primary' : 'tc-button--outline'}" href="${action.href}" aria-label="${escapeHtml(action.label + ' · ' + offer.title)}">
          ${escapeHtml(action.label)} <span aria-hidden="true">→</span>
        </a>
      </div>
    </article>`;
    })
    .join('');

  host.hidden = false;
  host.innerHTML = `<div class="tc-member-heading">
      <h2>Tingkatkan peran</h2>
      <a href="account-user-upgrade.html">Bandingkan peran →</a>
    </div>
    <div class="tc-role-offer-grid">
      ${cards}
    </div>`;
}

export const mountRoleUpgradeOffer = bindRoleUpgradeOffer;
