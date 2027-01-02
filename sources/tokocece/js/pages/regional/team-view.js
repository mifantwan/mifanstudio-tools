import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { searchSelect } from '../../../ssr/search-select.mjs';
import { ID_MOBILE_PATTERN, tiers } from '../../../regional/policy.mjs';
import { workRoles } from '../../components/account-view.js';
import { locationText } from '../../components/agent-regions.js';
import { areaList, button, form, hidden, placeholder, row, tile } from './dom.js';

function contactFields(person = {}, includeAddress = false) {
  return (
    `<label>Nama lengkap atau nama cabang<input required name="name" maxlength="80" value="${esc(person.name)}"></label>` +
    `<label>Nomor WhatsApp / telepon<input name="phone" type="tel" pattern="${ID_MOBILE_PATTERN}" placeholder="081234567890" value="${esc(person.phone)}"></label>` +
    (includeAddress
      ? `<label data-member-address ${person.operator && person.operator !== 'mitra' ? 'hidden' : ''}>Alamat titik layanan toko<input name="address" maxlength="160" placeholder="Jl. Soekarno Hatta No. 18" value="${esc(person.address)}"></label>`
      : '')
  );
}

function memberCard(person) {
  const availabilityBadge = `<span class="tc-badge tc-badge--${person.paused ? 'warning' : 'success'}">${person.paused ? 'Dijeda' : 'Aktif'}</span>`;
  return row(
    person.name,
    [person.role, person.code, person.activeJobs + ' tugas aktif'].join(' · '),
    availabilityBadge,
    placeholder,
  );
}

function regionTransferTile(regionQueue) {
  if (!regionQueue.length) return '';
  return tile(
    'Usulan pindah wilayah (' + regionQueue.length + ')',
    '<p>Tinjau permintaan perpindahan wilayah kerja Agen atau Mitra yang masuk ke cakupan Anda. Jadwal lama yang sudah dipesan tetap berjalan.</p>' +
      regionQueue
        .map(item => {
          const itemRole = workRoles[item.role || 'agen'] || 'Agen';
          return `<article class="tc-regional-record" id="transfer-${esc(item.id)}">
            <div class="tc-member-heading">
              ${placeholder}<strong>${esc(item.email)} · ${esc(itemRole)}</strong>
              <span class="tc-badge tc-badge--warning">${esc(item.before?.city || '–')} → ${esc(item.proposed?.city || '–')}</span>
            </div>
            <dl class="tc-account-summary">
              <dt>Wilayah sebelumnya</dt><dd>${esc(locationText(item.before || {}))}</dd>
              <dt>Wilayah usulan</dt><dd>${esc(locationText(item.proposed || {}))}</dd>
            </dl>
            ${form(
              'region-transfer',
              hidden('requestId', item.id) +
                '<label>Alasan jika ditolak<input name="note" maxlength="180" placeholder="Wajib diisi bila menolak usulan"></label>' +
                '<div class="tc-regional-actions">' +
                '<button class="tc-button tc-button--outline" name="decision" value="rejected">Tolak usulan</button>' +
                '<button class="tc-button tc-button--primary" name="decision" value="approved">Setujui wilayah</button>' +
                '</div>',
            )}
          </article>`;
        })
        .join(''),
  );
}

function addMemberTile(areas) {
  return tile(
    'Daftarkan anggota wilayah',
    '<p>Tambahkan Agen pemeriksa COD laptop atau Mitra toko (8 kategori perangkat & titip beli) di wilayah aktif Anda.</p>' +
      form(
        'create',
        '<div class="tc-regional-fields">' +
          searchSelect({
            id: 'team-member-area',
            label: 'Wilayah penugasan',
            placeholder: areas[0] || 'Pilih wilayah',
            choiceOnly: true,
            select:
              '<select class="tc-select" id="team-member-area" name="area">' +
              areas.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('') +
              '</select>',
          }) +
          searchSelect({
            id: 'team-member-role',
            label: 'Peran operasional',
            placeholder: 'Agen pemeriksa (COD laptop)',
            choiceOnly: true,
            select:
              '<select id="team-member-role" name="operator" class="tc-select" data-member-role><option value="agen">Agen pemeriksa (COD laptop)</option><option value="mitra">Mitra toko (8 kategori & titip beli)</option></select>',
          }) +
          contactFields({ operator: 'agen' }, true) +
          '</div>' +
          button('Daftarkan anggota', 'primary'),
      ),
  );
}

export function teamView(work) {
  const { areas, team, regionQueue, tab } = work;
  if (!areas.length) return areaList(areas);
  const add = addMemberTile(areas);
  if (tab === 2) return add;

  const directoryCards =
    regionTransferTile(regionQueue) +
    areas
      .map(area =>
        tile(
          esc(area) + ' · ' + (tiers[area] || 'Low'),
          team
            .filter(p => p.area === area)
            .map(memberCard)
            .join('') || '<p>Belum ada anggota aktif di wilayah ini.</p>',
          tab === 1 ? '<a href="team.html?view=2">Daftarkan anggota →</a>' : '',
        ),
      )
      .join('');

  const guide =
    '<p class="tc-regional-guide">Hanya anggota yang dapat mengubah profil, ketersediaan dan tugas mereka. Tinjau usulan di Ringkasan.</p>';

  if (tab === 1) return guide + directoryCards;
  return guide + directoryCards + add;
}
