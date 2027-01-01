import { escapeHtml as esc } from '../../../ssr/format.mjs';
import {
  capacity,
  previewRegistration,
  regionsByProvince,
  registration,
  tierDetails,
  tiers,
} from '../../../regional/policy.mjs';
import { assignments } from '../../components/regional-directory.js';
import { button, form, hidden, tile, totals } from './dom.js';

function placementOptions(areas) {
  const claimed = assignments().map(r => r.area);
  return Object.entries(regionsByProvince)
    .map(([province, cities]) => {
      const options = cities
        .filter(area => !claimed.includes(area))
        .map(area => {
          const error = registration(areas, area, claimed);
          const tier = tiers[area] || 'Low';
          return `<option value="${esc(area)}" ${error ? 'disabled' : ''}>${esc(area)} · ${tier} · ${error || 'batas ' + capacity([...areas, area]) + ' wilayah'}</option>`;
        })
        .join('');
      return options ? `<optgroup label="${esc(province)}">${options}</optgroup>` : '';
    })
    .join('');
}

function searchableRegionSelect({ id, label, placeholder, baseAreas }, assetsPrefix) {
  return `<div class="tc-search-select">
    <label id="${id}-label" for="${id}">${esc(label)}</label>
    <select id="${id}" name="area" class="tc-select" data-region-select data-base-areas="${esc(JSON.stringify(baseAreas))}" required>
      <option value="">${esc(placeholder)}</option>
      ${placementOptions(baseAreas)}
    </select>
    <div class="tc-search-select-control" hidden>
      <div class="tc-search-field">
        <img class="tc-icon" src="${assetsPrefix}images/icons/search.svg" alt="">
        <input id="${id}-query" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-options" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="${esc(placeholder)}">
        <button type="button" aria-label="Hapus pilihan wilayah" hidden>×</button>
      </div>
      <div class="tc-search-select-popup" hidden>
        <div id="${id}-options" role="listbox" aria-labelledby="${id}-label"></div>
        <small role="status"></small>
      </div>
    </div>
    <span id="${id}-error" class="tc-field-error" aria-live="polite"></span>
  </div>`;
}

function tierLegend() {
  return `<div class="tc-regional-tiers" role="list" aria-label="Batas tingkat wilayah">${Object.entries(
    tierDetails,
  )
    .map(
      ([tier, info]) =>
        `<div class="tc-regional-tier" role="listitem"><div class="tc-account-between"><strong>${tier}</strong><span class="tc-badge tc-badge--${info.tone}">Maks. ${info.max} wilayah</span></div><small>${esc(info.summary)}</small></div>`,
    )
    .join('')}</div>`;
}

function activeRegionsTile(work, assetsPrefix) {
  const { areas, team, orders } = work;
  return tile(
    'Wilayah aktif',
    '<p>Pesanan layanan dan pembayaran dari wilayah ini masuk ke antrean Anda.</p>' +
      (areas
        .map((area, index) => {
          const tier = tiers[area] || 'Low';
          const info = tierDetails[tier] || tierDetails.Low;
          const memberCount = team.filter(p => p.area === area).length;
          const openOrderCount = orders.filter(o => o.area === area && o.blocked).length;
          const id = hidden('previous', area);
          const otherAreas = areas.filter(a => a !== area);
          return `<article class="tc-regional-record">
            <div class="tc-member-heading">
              <strong>${esc(area)}</strong>
              <span class="tc-badge tc-badge--${info.tone}">${tier} · Maks. ${info.max}</span>
            </div>
            <p>${esc(info.summary)} · ${memberCount} anggota terdaftar · ${openOrderCount} pesanan belum tuntas</p>
            <details>
              <summary>Kelola atau ganti ${esc(area)}</summary>
              ${form(
                'replace',
                id +
                  searchableRegionSelect(
                    {
                      id: `replace-region-${index}`,
                      label: 'Ganti dengan kota atau kabupaten lain',
                      placeholder: 'Cari wilayah pengganti (perhatikan Kota vs Kabupaten)',
                      baseAreas: otherAreas,
                    },
                    assetsPrefix,
                  ) +
                  '<p class="tc-regional-preview" data-region-preview hidden role="status"></p>' +
                  button(
                    'Ganti wilayah',
                    'outline',
                    `data-confirm-prompt="${esc('Ganti wilayah aktif ' + area + ' dengan wilayah baru?')}"`,
                  ),
              )}
              ${form(
                'release',
                id +
                  button(
                    'Lepas wilayah',
                    'outline',
                    `data-confirm-prompt="${esc('Lepas wilayah ' + area + ' dari portofolio klaster?')}"`,
                  ),
              )}
            </details>
          </article>`;
        })
        .join('') ||
        '<p>Belum ada wilayah aktif. Daftarkan wilayah untuk mulai menerima pesanan.</p>'),
  );
}

function registerRegionTile({ areas }, assetsPrefix) {
  return tile(
    'Daftarkan wilayah (2–5 wilayah sesuai tingkat)',
    `<p>Kapasitas saat ini: <strong>${totals(areas)}</strong>. Jika portofolio menggabungkan beberapa tingkat, batas terendah berlaku untuk seluruh klaster.</p>` +
      tierLegend() +
      (areas.length < capacity(areas)
        ? form(
            'regions',
            searchableRegionSelect(
              {
                id: 'register-region-select',
                label: 'Pilih kota atau kabupaten (perhatikan awalan Kota vs Kabupaten)',
                placeholder: 'Cari dari 514 kota atau kabupaten Indonesia',
                baseAreas: areas,
              },
              assetsPrefix,
            ) +
              '<p class="tc-regional-preview" data-region-preview hidden role="status"></p>' +
              button('Daftarkan wilayah', 'primary'),
          )
        : `<p class="tc-regional-instructions"><strong>Batas kapasitas ${capacity(areas)} wilayah telah tercapai.</strong><span>Lepas atau ganti salah satu wilayah aktif jika ingin menata ulang cakupan klaster.</span></p>`),
  );
}

export function regionsView(work, assetsPrefix) {
  if (work.tab === 1) return activeRegionsTile(work, assetsPrefix);
  if (work.tab === 2) return registerRegionTile(work, assetsPrefix);
  return activeRegionsTile(work, assetsPrefix) + registerRegionTile(work, assetsPrefix);
}

export function updateRegionConsequence(select) {
  const preview = select.closest('form')?.querySelector('[data-region-preview]');
  if (!preview) return;
  const candidate = select.value;
  if (!candidate) {
    preview.hidden = true;
    delete preview.dataset.tone;
    preview.textContent = '';
    return;
  }
  let baseAreas = [];
  try {
    baseAreas = JSON.parse(select.dataset.baseAreas || '[]');
  } catch {
    baseAreas = [];
  }
  const claimed = assignments()
    .map(r => r.area)
    .filter(a => !baseAreas.includes(a) && a !== select.closest('form')?.elements.previous?.value);
  const res = previewRegistration(baseAreas, candidate, claimed);
  preview.hidden = false;
  if (!res.ok) {
    preview.dataset.tone = 'danger';
    preview.textContent = res.error;
    return;
  }
  const shrinks = res.nextCap < res.currentCap;
  if (shrinks) preview.dataset.tone = 'warning';
  else delete preview.dataset.tone;
  const capChanged = shrinks
    ? `Batas maksimum portofolio menyesuaikan dari ${res.currentCap} menjadi ${res.nextCap} wilayah (mengikuti tingkat ${res.tier}).`
    : `Batas maksimum portofolio tetap ${res.nextCap} wilayah.`;
  preview.textContent = `${candidate} (${res.tier}) · ${capChanged} Setelah disimpan: ${res.nextCount}/${res.nextCap} wilayah terpakai (${res.remainingAfter} slot tersisa).`;
}
