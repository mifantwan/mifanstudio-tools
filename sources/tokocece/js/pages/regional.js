import { bindOverview } from './admin-overview.js';
import { bindInspectionSwitch } from './inspection-switch.js';
import { activeConnection, connectionLabel } from '../components/regional-connections.js';
import { connectionPanel, deliveryPanel, statementFields } from './regional-connections.js';
import { activeRole, currentRole, workRoles } from '../components/account-view.js';
import {
  rememberWork,
  identity,
  demoLogin,
  permittedRoles,
  owner,
} from '../components/role-applications.js';
import { bindPartnerMenu } from '../sections/partner-menu.js';
import { mountWorkDeletionPanel } from '../components/deletion-widget.js';
import { latestDeletionRequest } from '../components/account-deletion.js';
import { bindWorkSwitcher } from '../sections/work-switcher.js';
import { mountTotpManager } from '../components/totp-widget.js';
import {
  revokeOtherSessions,
  securityLogs,
  securityMeta,
  securityPosture,
  twoStep,
  updateSecurityAlerts,
} from '../components/agent-settings.js';
import { locationText } from '../components/agent-regions.js';
import {
  clusterId,
  assignments,
  regionHistory,
  directPartner,
} from '../components/regional-directory.js';
import { workspace, eligible, updateWorkspace } from '../components/regional-work.js';
import { buildRegionalLedgerCsv } from '../components/regional-operations.js';
import {
  limits,
  tierDetails,
  tiers,
  capacity,
  previewRegistration,
  registration,
  regionalShare,
  channels,
  notices,
} from '../../regional/policy.mjs';
import { escapeHtml as esc } from '../../ssr/format.mjs';
import { formatRupiah } from '../components/amount.js';
import { proofs, proofLabels } from '../components/payment-proof.js';
import { bindVerification, canVerify } from './payment-verification.js';

const button = (label, style = 'outline') =>
  `<button class="tc-button tc-button--${style}">${label}</button>`;
const tile = (title, body, action = '') =>
  `<section class="tc-work-tile"><div class="tc-member-heading"><h2>${title}</h2>${action}</div>${body}</section>`;
const icon = name => `<img class="tc-icon" src="../../../assets/images/icons/${name}.svg" alt="">`;
const link = (href, image, title, note, badge = '') =>
  `<a class="tc-work-link" href="${href}">${icon(image)}<span><strong>${esc(title)}</strong><small>${esc(note)}</small></span>${badge}${icon('right')}</a>`;
const row = (title, note, action = '') =>
  `<div class="tc-regional-row"><div><strong>${esc(title)}</strong><p>${esc(note)}</p></div>${action}</div>`;
const form = (action, body) =>
  `<form data-action="${action}" class="tc-account-form">${body}</form>`;
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
const totals = areas => areas.length + ' dari ' + capacity(areas) + ' wilayah';
const areaList = areas =>
  tile(
    'Wilayah aktif',
    areas.map(area => row(area, tiers[area])).join('') ||
      '<p>Daftarkan wilayah pertama untuk menerima pesanan layanan.</p>',
  );
const queue = () => proofs.read().filter(item => item.status === 'waiting' && canVerify(item));

const statuses = {
  pending: 'Menunggu pembayaran',
  paid: 'Lunas',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
};

function readinessCard(href, label, value, tone, badgeLabel) {
  return `<a class="tc-readiness-item" href="${href}">
    <small>${esc(label)}</small>
    <strong>${esc(value)}</strong>
    <span class="tc-badge tc-badge--${tone}">${esc(badgeLabel)}</span>
  </a>`;
}

function overview(work) {
  const { areas, team, orders, state, stamp, regionQueue } = work;
  const pending = queue().length;
  const active = orders.filter(order => order.status === 'paid' && !order.done);
  const outstanding = orders.filter(order => order.done && !order.settled);
  const stalledOutbox = state.outbox.filter(
    job => !job.closed && job.status === 'temporary',
  ).length;
  const activeWorkers = new Set(team.filter(p => !p.paused).map(p => p.code)).size;
  const stats = [
    [
      'orders.html?view=1',
      'box',
      state.profile.direct ? 'Layanan wilayah aktif' : 'Layanan aktif',
      active.length,
    ],
    ['payments.html?view=1', 'payment', 'Periksa bukti', pending],
    ['regions.html?view=1', 'pin', 'Wilayah aktif', areas.length + ' / ' + capacity(areas)],
    ['team.html?view=1', 'people', 'Anggota aktif', activeWorkers],
  ];

  const paymentConn = activeConnection(state, 'payment');
  const waConn = activeConnection(state, 'WhatsApp');
  const emailConn = activeConnection(state, 'Email');
  const twoFactor = twoStep(owner());
  const securityHref = state.profile.direct
    ? '../administrator/mitra-security.html'
    : 'profile.html?view=3';

  return (
    `<nav class="tc-work-counts" aria-label="Ringkasan wilayah">${stats.map(([href, image, label, count]) => `<a href="${href}"><strong>${count}</strong>${icon(image)}<span>${label}</span></a>`).join('')}</nav>` +
    tile(
      state.profile.direct ? 'Tindakan klaster wilayah' : 'Perlu tindakan',
      `<div class="tc-work-list">${
        pending
          ? link(
              'payments.html?view=1',
              'payment',
              'Verifikasi bukti pembayaran',
              pending + ' bukti pelanggan menunggu keputusan',
              '<span class="tc-badge tc-badge--warning">Prioritas</span>',
            )
          : ''
      }${
        outstanding.length
          ? link(
              'payments.html?view=2',
              'payment',
              'Rekonsiliasi mutasi',
              outstanding.length + ' layanan selesai menunggu pencocokan dana',
              '<span class="tc-badge tc-badge--info">Keuangan</span>',
            )
          : ''
      }${
        regionQueue.length
          ? link(
              'team.html?view=1',
              'pin',
              'Usulan pindah wilayah',
              regionQueue.length + ' pengajuan Agen/Mitra menunggu tinjauan',
              '<span class="tc-badge tc-badge--warning">Tinjau</span>',
            )
          : ''
      }${
        stalledOutbox
          ? link(
              'notifications.html?view=5',
              'bell',
              'Antrean notifikasi tertunda',
              stalledOutbox + ' pengiriman mengalami gangguan sementara',
              '<span class="tc-badge tc-badge--warning">Ulangi</span>',
            )
          : ''
      }${active
        .slice(0, 4)
        .map(o =>
          link(
            'orders.html?view=1',
            'box',
            o.id + ' · ' + o.area,
            o.serviceName + ' · ' + (o.worker ? 'Petugas ' + o.worker : 'Pilih petugas'),
            `<span class="tc-badge tc-badge--${o.worker ? 'info' : 'warning'}">${o.worker ? 'Berjalan' : 'Belum ditugaskan'}</span>`,
          ),
        )
        .join('')}${
        !pending && !active.length && !outstanding.length && !regionQueue.length && !stalledOutbox
          ? '<p>Semua antrean pesanan, bukti pembayaran, dan notifikasi wilayah sudah tertangani.</p>'
          : ''
      }${link('regions.html', 'pin', 'Kelola portofolio wilayah', areas.join(' · ') || 'Daftarkan wilayah pertama')}</div>`,
      '<a href="orders.html">Semua pesanan →</a>',
    ) +
    tile(
      'Kesiapan klaster & tata kelola',
      `<p class="tc-regional-stamp">Klaster <strong>${esc(work.cluster)}</strong> · Basis data <code>${esc(stamp.db)}</code> · Rute v${stamp.version} · Wewenang regional (non-Administrator)</p>` +
        `<div class="tc-readiness-grid" role="group" aria-label="Status kesiapan klaster">` +
        readinessCard(
          'payments.html?view=3',
          'Alamat pembayaran klaster',
          paymentConn ? connectionLabel(paymentConn) : 'Belum ada tujuan aktif',
          paymentConn ? 'success' : 'warning',
          paymentConn ? 'Aktif' : 'Atur',
        ) +
        readinessCard(
          'notifications.html?view=1',
          'Kanal Email & WhatsApp',
          [
            waConn ? 'WA aktif' : 'WA belum aktif',
            emailConn ? 'SMTP aktif' : 'SMTP belum aktif',
          ].join(' · ') +
            ' (' +
            state.alerts.length +
            ' topik)',
          waConn || emailConn ? 'info' : 'warning',
          waConn && emailConn ? 'Lengkap' : 'Periksa',
        ) +
        readinessCard(
          'profile.html?view=1',
          'Mode operasional',
          state.profile.direct
            ? 'Koordinator + Mitra (' + work.storeCode + ')'
            : 'Koordinator wilayah murni',
          'info',
          state.profile.direct ? 'Mode ganda' : 'Terbatas wilayah',
        ) +
        readinessCard(
          securityHref,
          'Keamanan akun klaster',
          twoFactor ? '2FA TOTP aktif' : '2FA TOTP belum aktif',
          twoFactor ? 'success' : 'warning',
          twoFactor ? 'Terlindungi' : 'Tingkatkan',
        ) +
        `</div>`,
      '<a href="profile.html?view=1">Profil klaster →</a>',
    )
  );
}

function placementOptions(areas) {
  const claimed = assignments().map(r => r.area);
  return Object.keys(tiers)
    .filter(area => !claimed.includes(area))
    .map(area => {
      const error = registration(areas, area, claimed);
      return `<option value="${esc(area)}" ${error ? 'disabled' : ''}>${esc(area)} · ${tiers[area]} · ${error || 'batas ' + capacity([...areas, area]) + ' wilayah'}</option>`;
    })
    .join('');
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

function activeRegionsTile(work) {
  const { areas, team, orders, stamp } = work;
  return tile(
    'Wilayah aktif',
    `<p class="tc-regional-stamp">Direktori rute mengarahkan pesanan jasa & verifikasi pembayaran di wilayah berikut langsung ke <code>${esc(stamp.db)}</code> (bukan Administrator pusat).</p>` +
      (areas
        .map(area => {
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
            <p>${esc(info.summary)} · ${memberCount} anggota aktif · ${openOrderCount} pesanan belum tuntas</p>
            <details>
              <summary>Kelola atau ganti ${esc(area)}</summary>
              ${form(
                'replace',
                id +
                  `<label>Ganti dengan kota atau kabupaten lain<select name="area" class="tc-select" data-region-select data-base-areas="${esc(JSON.stringify(otherAreas))}" required><option value="">Pilih wilayah pengganti</option>${placementOptions(otherAreas)}</select></label>` +
                  '<p class="tc-regional-preview" data-region-preview hidden role="status"></p>' +
                  button('Ganti wilayah'),
              )}
              ${form('release', id + button('Lepas wilayah'))}
            </details>
          </article>`;
        })
        .join('') ||
        '<p>Belum ada wilayah aktif. Daftarkan wilayah untuk mulai menerima pesanan.</p>'),
  );
}

function registerRegionTile({ areas }) {
  return tile(
    'Daftarkan wilayah (2–5 wilayah sesuai tingkat)',
    `<p>Kapasitas saat ini: <strong>${totals(areas)}</strong>. Jika portofolio menggabungkan beberapa tingkat, batas terendah berlaku untuk seluruh klaster.</p>` +
      tierLegend() +
      (areas.length < capacity(areas)
        ? form(
            'regions',
            `<label>Pilih kota atau kabupaten (perhatikan awalan Kota vs Kabupaten)<select class="tc-select" required name="area" data-region-select data-base-areas="${esc(JSON.stringify(areas))}"><option value="">Pilih wilayah</option>${placementOptions(areas)}</select></label>` +
              '<p class="tc-regional-preview" data-region-preview hidden role="status"></p>' +
              button('Daftarkan wilayah', 'primary'),
          )
        : `<p class="tc-regional-instructions"><strong>Batas kapasitas ${capacity(areas)} wilayah telah tercapai.</strong><span>Lepas atau ganti salah satu wilayah aktif jika ingin menata ulang cakupan klaster.</span></p>`),
  );
}

function regions(work) {
  if (work.tab === 1) return activeRegionsTile(work);
  if (work.tab === 2) return registerRegionTile(work);
  return activeRegionsTile(work) + registerRegionTile(work);
}

function contactFields(person = {}, includeAddress = false) {
  return (
    `<label>Nama lengkap atau nama cabang<input required name="name" maxlength="80" value="${esc(person.name)}"></label>` +
    `<label>Nomor WhatsApp / telepon<input name="phone" type="tel" pattern="(?:[+]62|62|0)8[0-9]{7,12}" placeholder="081234567890" value="${esc(person.phone)}"></label>` +
    (includeAddress
      ? `<label data-member-address ${person.operator && person.operator !== 'mitra' ? 'hidden' : ''}>Alamat titik layanan toko<input name="address" maxlength="160" placeholder="Jl. Soekarno Hatta No. 18" value="${esc(person.address)}"></label>`
      : '')
  );
}

function memberCard(person) {
  const id = hidden('key', person.key);
  return (
    row(
      person.name,
      [
        person.role,
        person.code,
        person.phone,
        person.address,
        person.activeJobs ? person.activeJobs + ' tugas aktif' : 'Siap ditugaskan',
        person.paused ? 'Dijeda untuk tugas baru' : '',
      ]
        .filter(Boolean)
        .join(' · '),
      form(
        'team',
        id +
          (person.paused ? hidden('paused', '') : '') +
          button(person.paused ? 'Aktifkan' : 'Jeda tugas baru'),
      ),
    ) +
    '<details><summary>Kelola ' +
    esc(person.name) +
    '</summary>' +
    form(
      'edit',
      id + contactFields(person, person.operator === 'mitra') + button('Simpan perubahan'),
    ) +
    form('remove', id + button('Arsipkan anggota')) +
    '</details>'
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
          return `<article class="tc-regional-record">
            <div class="tc-member-heading">
              <strong>${esc(item.email)} · ${esc(itemRole)}</strong>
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

function teamView(work) {
  const { areas, team, removed, regionQueue, tab } = work;
  if (!areas.length) return areaList(areas);
  const add = tile(
    'Daftarkan anggota wilayah',
    '<p>Tambahkan Agen pemeriksa COD laptop atau Mitra toko (8 kategori perangkat & titip beli) di wilayah aktif Anda.</p>' +
      form(
        'create',
        '<div class="tc-regional-fields">' +
          '<label>Wilayah penugasan<select class="tc-select" name="area">' +
          areas.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join('') +
          '</select></label>' +
          '<label>Peran operasional<select name="operator" class="tc-select" data-member-role><option value="agen">Agen pemeriksa (COD laptop)</option><option value="mitra">Mitra toko (8 kategori & titip beli)</option></select></label>' +
          contactFields({ operator: 'agen' }, true) +
          '</div>' +
          button('Daftarkan anggota', 'primary'),
      ),
  );
  const archived = removed.length
    ? tile(
        'Arsip anggota (' + removed.length + ')',
        removed
          .map(p =>
            row(
              p.name,
              p.role + ' · ' + p.code + ' · ' + p.area,
              form('restore', hidden('key', p.key) + button('Pulihkan')),
            ),
          )
          .join(''),
      )
    : '';
  if (tab === 2) return add;
  if (tab === 3) {
    return archived || tile('Arsip anggota', '<p>Belum ada anggota yang diarsipkan.</p>');
  }
  const directoryCards =
    regionTransferTile(regionQueue) +
    areas
      .map(area =>
        tile(
          esc(area) + ' · ' + tiers[area],
          team
            .filter(p => p.area === area)
            .map(memberCard)
            .join('') || '<p>Belum ada anggota aktif di wilayah ini.</p>',
        ),
      )
      .join('');
  return directoryCards + (tab === 1 ? '' : add + archived);
}

function controls(work, order) {
  if (order.held)
    return '<p>Menunggu penyelesaian tiket kendala atau verifikasi bukti pembayaran.</p>';
  if (order.status !== 'paid' || order.done) return '';
  if (order.booking && work.state.profile.direct && order.worker === work.storeCode) {
    return '<a href="../administrator/order.html">Kerjakan inspeksi di ruang kerja toko →</a>';
  }
  if (order.booking) {
    return (
      '<small>Pemeriksaan dan laporan dikerjakan oleh petugas inspeksi terpilih (' +
      esc(order.worker) +
      ').</small>'
    );
  }
  const id = hidden('id', order.id);
  const finish = order.worker
    ? form(
        'finish',
        id +
          '<label>Ringkasan hasil layanan<input name="note" required maxlength="200" placeholder="Contoh: 3 kandidat unit terverifikasi dikirim ke pelanggan"></label>' +
          button('Selesaikan layanan'),
      )
    : '';
  const options = eligible(work, order).map(
    p => `<option value="${esc(p.code)}">${esc(p.name)} · ${esc(p.role)} (${esc(p.code)})</option>`,
  );
  if (work.state.profile.direct && order.worker !== work.cluster) {
    options.push(
      `<option value="${esc(work.cluster)}">Saya sendiri · Mitra (${esc(work.storeCode)})</option>`,
    );
  }
  if (!options.length)
    return finish || '<a href="team.html">Periksa ketersediaan tim wilayah →</a>';
  return (
    finish +
    form(
      'assign',
      id +
        `<label>Pilih petugas wilayah<select class="tc-select" name="worker" required><option value="">Pilih petugas</option>${options.join('')}</select></label>` +
        button(order.worker ? 'Alihkan tugas' : 'Tugaskan sekarang', 'primary'),
    )
  );
}

function ordersView(work, query = '') {
  const filters = [
    () => true,
    o => o.blocked,
    o => [work.cluster, work.storeCode].includes(o.worker),
    o => !o.blocked,
  ];
  const cleanQuery = query.trim().toLowerCase();
  const scoped = (work.orders || []).filter(filters[work.tab] || filters[0]);
  const matching = cleanQuery
    ? scoped.filter(order =>
        [order.id, order.area, order.serviceName, order.worker, order.recipient]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(cleanQuery),
      )
    : scoped;

  const toolbar = tile(
    'Filter pesanan wilayah',
    `<div class="tc-regional-fields">
      <label>Cari nomor pesanan, kota/kabupaten, layanan, atau kode petugas
        <input type="search" data-regional-order-search value="${esc(query)}" placeholder="Contoh: TC-1901, Kota Malang, MT-203">
      </label>
    </div>
    <small role="status">${matching.length} dari ${scoped.length} pesanan ditampilkan · Rute langsung klaster ${esc(work.cluster)}</small>`,
  );

  const cards =
    matching
      .map(order => {
        const split = regionalShare(order.due);
        const badgeTone = order.done
          ? order.settled
            ? 'success'
            : 'info'
          : order.status === 'paid'
            ? 'warning'
            : 'neutral';
        const badgeText = order.done
          ? order.settled
            ? 'Selesai & cocok'
            : 'Selesai · Rekonsiliasi'
          : statuses[order.status] || order.status;
        return `<section class="tc-work-tile" data-regional-order-card="${esc(order.id)}">
          <div class="tc-member-heading">
            <h2>${esc(order.id + ' · ' + order.area)}</h2>
            <span class="tc-badge tc-badge--${badgeTone}">${esc(badgeText)}</span>
          </div>
          ${row(
            order.serviceName,
            [
              order.recipient ? 'Pelanggan ' + order.recipient : '',
              formatRupiah(order.due) +
                ' (Petugas ' +
                formatRupiah(split.operator) +
                ' · Wilayah ' +
                formatRupiah(split.partner) +
                ')',
              order.booking?.slot ? 'Jadwal ' + order.booking.slot.replace('T', ' ') + ' WIB' : '',
              order.worker ? 'Petugas ' + order.worker : 'Belum ada petugas',
              work.state.jobs[order.id]?.note,
            ]
              .filter(Boolean)
              .join(' · '),
          )}
          ${controls(work, order)}
        </section>`;
      })
      .join('') ||
    tile(
      'Pesanan layanan wilayah',
      `<p>${cleanQuery ? 'Tidak ada pesanan yang cocok dengan pencarian Anda.' : 'Belum ada pesanan pada kategori ini.'}</p>`,
    );

  return toolbar + cards;
}

function ledgerTile(work) {
  const { orders, cluster, state, ledger } = work;
  const destination = activeConnection(state, 'payment');
  return tile(
    'Rekonsiliasi & arus kas wilayah',
    `<div class="tc-regional-kpis" role="group" aria-label="Ringkasan arus kas wilayah">
      <div class="tc-regional-kpi"><small>Dana masuk lunas</small><strong>${formatRupiah(ledger.grossPaid)}</strong></div>
      <div class="tc-regional-kpi"><small>Mutasi terekonsiliasi</small><strong>${formatRupiah(ledger.settledNet)}</strong></div>
      <div class="tc-regional-kpi"><small>Bagi hasil wilayah (12%)</small><strong>${formatRupiah(ledger.partnerCommission)}</strong></div>
      <div class="tc-regional-kpi"><small>Alokasi petugas (70%)</small><strong>${formatRupiah(ledger.operatorAllocation)}</strong></div>
    </div>` +
      (orders
        .map(o => {
          const split = regionalShare(o.due);
          return row(
            o.id + ' · ' + o.area + ' · ' + o.serviceName,
            [
              o.method,
              statuses[o.status],
              'Tagihan ' + formatRupiah(o.due),
              'Hak wilayah ' + formatRupiah(split.partner),
              o.settled ? 'Mutasi cocok · ' + o.settled : '',
              state.jobs[o.id]?.destination,
            ]
              .filter(Boolean)
              .join(' · '),
            o.done && !o.settled && !o.held
              ? [cluster, work.storeCode].includes(o.worker) || o.owner === owner()
                ? '<small>Menunggu pemeriksa independen (anti-konflik kepentingan).</small>'
                : !destination
                  ? '<a href="payments.html?view=3">Aktifkan alamat pembayaran klaster dahulu →</a>'
                  : form(
                      'settle',
                      hidden('id', o.id) +
                        hidden('destination', destination.id) +
                        '<strong>Tujuan aktif: ' +
                        esc(connectionLabel(destination)) +
                        '</strong>' +
                        statementFields(state.jobs[o.id]?.statement, o.due) +
                        button('Cocokkan mutasi', 'primary'),
                    )
              : '',
          );
        })
        .join('') || '<p>Belum ada transaksi layanan di klaster ini.</p>'),
    orders.length
      ? '<button type="button" class="tc-button tc-button--outline" data-export-regional-csv>Unduh CSV</button>'
      : '',
  );
}

function payments(work) {
  const verificationHtml =
    '<section class="tc-work-tile" data-verification><header><h2>Verifikasi bukti pembayaran</h2><p></p></header></section>';
  if (work.tab === 1) return verificationHtml;
  if (work.tab === 2) return ledgerTile(work);
  if (work.tab === 3) return connectionPanel(work, 'payment');
  return verificationHtml + ledgerTile(work) + connectionPanel(work, 'payment');
}

function subscriptionsTile(work) {
  const { state } = work;
  const { alerts, profile } = state;
  const waActive = activeConnection(state, 'WhatsApp');
  const emailActive = activeConnection(state, 'Email');

  const channelStatus = `<div class="tc-regional-tiers">
    <div class="tc-regional-tier">
      <div class="tc-account-between"><strong>WhatsApp</strong><span class="tc-badge tc-badge--${waActive && profile.phone ? 'success' : 'warning'}">${waActive ? (profile.phone ? 'Siap kirim' : 'Isi nomor di Profil') : 'Belum terhubung'}</span></div>
      <small>${esc(profile.phone || 'Nomor WhatsApp koordinator belum diisi')} · <a href="notifications.html?view=3">Atur klien WA →</a></small>
    </div>
    <div class="tc-regional-tier">
      <div class="tc-account-between"><strong>Email SMTP</strong><span class="tc-badge tc-badge--${emailActive && profile.email ? 'success' : 'warning'}">${emailActive ? (profile.email ? 'Siap kirim' : 'Isi email di Profil') : 'Belum terhubung'}</span></div>
      <small>${esc(profile.email || 'Email koordinator belum diisi')} · <a href="notifications.html?view=4">Atur server email →</a></small>
    </div>
  </div>`;

  const fields = Object.entries(notices)
    .map(([key, title]) =>
      row(
        title,
        key === 'payments'
          ? 'Pesan eksternal menyembunyikan rincian nominal & bukti demi keamanan.'
          : 'Notifikasi operasional klaster secara waktu nyata (WIB).',
        `<div class="tc-regional-actions">` +
          channels
            .map(channel => {
              const value = key + channel;
              const contactReady =
                activeConnection(state, channel) &&
                (channel === 'Email' ? profile.email : profile.phone);
              return `<label><input type="checkbox" name="alerts" value="${value}" ${alerts.includes(value) ? 'checked' : ''} ${contactReady ? '' : 'disabled'}> ${channel}</label>`;
            })
            .join('') +
          `</div>`,
      ),
    )
    .join('');

  return tile(
    'Langganan notifikasi (Opt-in per kanal)',
    `<p>Sesuai kebijakan WhatsApp Business & privasi email, aktifkan hanya topik yang Anda setujui. Menghapus centang langsung menghentikan pengiriman; mengganti kontak di <a href="profile.html?view=1">Profil kerja</a> mewajibkan konfirmasi ulang.</p>` +
      channelStatus +
      form('notifications', fields + button('Simpan pilihan notifikasi', 'primary')) +
      '<small>Setiap peristiwa disimpan bersama antrean pengiriman (transactional outbox) untuk ketahanan saat koneksi terputus.</small>',
  );
}

function activityTile(work) {
  const { state, orders, cluster } = work;
  const events = [...state.history, ...regionHistory(cluster)];
  for (const order of orders) {
    for (const event of order.history || []) {
      events.push({
        ...event,
        actor: event.actor || 'Sistem',
        message: order.id + ' · ' + order.area + ' · ' + (statuses[event.status] || event.status),
      });
    }
    for (const proof of proofs.read().filter(p => p.key === order.id || p.id === order.id)) {
      for (const event of proof.history) {
        events.push({
          ...event,
          message: order.id + ' · ' + order.area + ' · ' + proofLabels[event.status],
        });
      }
    }
  }
  events.sort((a, b) => (b.at || 0) - (a.at || 0));

  return tile(
    'Riwayat aktivitas klaster (WIB)',
    `<div class="tc-work-list">` +
      queue()
        .map(item =>
          link('payments.html?view=1', 'payment', 'Bukti perlu diperiksa', item.id || item.key),
        )
        .join('') +
      orders
        .filter(o => o.blocked)
        .slice(0, 4)
        .map(o => link('orders.html?view=1', 'box', o.id + ' · ' + o.area, o.serviceName))
        .join('') +
      `</div>` +
      (events
        .slice(0, 20)
        .map(event =>
          row(
            event.message,
            [
              event.actor || 'Sistem',
              event.target,
              new Date(event.at || Date.now()).toLocaleString('id-ID', {
                timeZone: 'Asia/Jakarta',
              }) + ' WIB',
              ...(event.delivery || []),
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        )
        .join('') || '<p>Belum ada aktivitas tercatat.</p>'),
  );
}

function notifications(work) {
  if (work.tab === 1) return subscriptionsTile(work);
  if (work.tab === 2) return activityTile(work);
  if (work.tab === 3) return connectionPanel({ ...work, tab: 3 }, 'WhatsApp');
  if (work.tab === 4) return connectionPanel({ ...work, tab: 4 }, 'Email');
  if (work.tab === 5) return deliveryPanel(work.state);
  return (
    subscriptionsTile(work) +
    activityTile(work) +
    connectionPanel({ ...work, tab: 0 }, 'WhatsApp') +
    connectionPanel({ ...work, tab: 0 }, 'Email') +
    tile(
      'Antrean pengiriman',
      '<a href="notifications.html?view=5">' +
        work.state.outbox.filter(job => !job.closed).length +
        ' pekerjaan antrean aktif →</a>',
    )
  );
}

function partnerSecurityTile(work) {
  const email = owner();
  const posture = securityPosture(email);
  return tile(
    'Keamanan akun & autentikasi 2FA',
    `<div class="tc-account-between">
      <div>
        <strong>Postur keamanan klaster · ${esc(email)}</strong>
        <p>Lindungi verifikasi pembayaran dan pengaturan klaster ${esc(work.cluster)} dengan autentikator TOTP 6 digit.</p>
      </div>
      <span class="tc-badge tc-badge--${posture.tone}" data-partner-posture-badge>${posture.score}/${posture.total} · ${esc(posture.label)}</span>
    </div>
    <div data-partner-totp></div>
    <div class="tc-regional-record" data-partner-sessions>
      <div class="tc-member-heading">
        <strong>Kontrol sesi & peringatan keamanan</strong>
        <span class="tc-badge tc-badge--info" data-partner-session-badge>Aktif</span>
      </div>
      <label><input type="checkbox" data-partner-alert-login> Beri tahu saat ada masuk dari perangkat baru</label>
      <label><input type="checkbox" data-partner-alert-payout> Beri tahu saat tujuan pembayaran berubah</label>
      <div class="tc-regional-actions">
        <button type="button" class="tc-button tc-button--outline" data-partner-revoke>Akhiri sesi perangkat lain</button>
        <button type="button" class="tc-button tc-button--outline" data-partner-export>Unduh ringkasan klaster (.json)</button>
      </div>
      <p class="tc-regional-status" data-partner-security-status role="status"></p>
    </div>
    <details>
      <summary>Log audit keamanan sesi</summary>
      <ul class="tc-regional-audit" data-partner-audit></ul>
    </details>`,
  );
}

function governanceTile(work) {
  const { cluster, stamp, areas, state, storeCode } = work;
  return tile(
    'Batas wewenang & isolasi klaster',
    `<dl class="tc-account-summary">
      <dt>Peran aktif</dt><dd>Partner Wilayah (${esc(cluster)})</dd>
      <dt>Target basis data</dt><dd><code>${esc(stamp.db)}</code> · Rute v${stamp.version}</dd>
      <dt>Cakupan wilayah</dt><dd>${esc(areas.join(', ') || 'Belum ada wilayah aktif')} (${totals(areas)})</dd>
      <dt>Mode operasional</dt><dd>${state.profile.direct ? 'Koordinator wilayah + Mitra tunggal (' + esc(storeCode) + ')' : 'Terbatas pada manajemen operasional wilayah penugasan'}</dd>
      <dt>Batas eskalasi peran</dt><dd>Partner Wilayah tidak dapat ditingkatkan menjadi peran Administrator pusat.</dd>
    </dl>` +
      `<div class="tc-regional-actions">` +
      (!state.profile.direct
        ? '<a class="tc-button tc-button--outline" href="profile.html?view=3">Keamanan & 2FA</a>'
        : '<a class="tc-button tc-button--outline" href="../administrator/mitra-security.html">Keamanan & 2FA</a>') +
      `<a class="tc-button tc-button--outline" href="profile.html?view=2">Penutupan akun</a>` +
      `</div>`,
  );
}

function profileView(work) {
  const { state, tab, areas, store, storeCode } = work;
  if (tab === 2) return tile('Penutupan akun Partner Wilayah', '<div data-close-partner></div>');
  if (tab === 3) return partnerSecurityTile(work);
  const p = state.profile;
  const contactTile = tile(
    'Kontak kerja & mode Mitra tunggal',
    form(
      'profile',
      `<div class="tc-regional-fields">
        <label>Nama koordinator<input required maxlength="80" name="name" value="${esc(p.name)}"></label>
        <label>Email operasional<input type="email" name="email" placeholder="koordinator@contoh.com" value="${esc(p.email)}"></label>
        <label>Nomor WhatsApp kerja<input type="tel" name="phone" pattern="(?:[+]62|62|0)8[0-9]{7,12}" placeholder="081234567890" value="${esc(p.phone)}"></label>
      </div>
      <small>Jika alamat email atau nomor WhatsApp diubah, langganan kanal tersebut dinonaktifkan otomatis hingga dikonfirmasi ulang di menu Notifikasi.</small>
      <label><input type="checkbox" name="direct" aria-describedby="mitra-mode-note" ${p.direct ? 'checked' : ''}> Beroperasi juga sebagai Mitra tunggal (terima inspeksi toko & titip beli sendiri)</label>
      <small id="mitra-mode-note">${
        p.direct
          ? 'Mode Mitra aktif (' +
            esc(storeCode) +
            '). Untuk menonaktifkan, tuntaskan seluruh pesanan kerja toko dan rekonsiliasi terlebih dahulu.'
          : 'Tanpa opsi ini, wewenang Anda dibatasi ketat pada koordinasi tim, pesanan, dan keuangan di wilayah penugasan.'
      }</small>
      <div data-store-fields class="tc-regional-fields" ${p.direct ? '' : 'hidden'}>
        <label>Nama titik toko Mitra<input name="storeName" maxlength="80" placeholder="Mitra Lowokwaru" value="${esc(p.storeName || store?.name || '')}"></label>
        <label>Wilayah toko<select name="storeArea" class="tc-select">${areas.map(area => `<option value="${esc(area)}" ${area === (p.storeArea || store?.area) ? 'selected' : ''}>${esc(area)}</option>`).join('')}</select></label>
        <label>Alamat lengkap toko<textarea name="storeAddress" rows="3" maxlength="160" placeholder="Jalan, nomor, kecamatan, dan patokan lokasi">${esc(p.storeAddress || store?.address || '')}</textarea></label>
        ${!areas.length ? '<a href="regions.html?view=2">Daftarkan wilayah aktif terlebih dahulu →</a>' : ''}
      </div>
      <div class="tc-regional-actions">
        ${button('Simpan profil', 'primary')}
        ${p.direct ? '<a class="tc-button tc-button--outline" href="index.html#layanan-toko">Buka panel toko →</a>' : ''}
      </div>`,
    ),
  );
  return contactTile + governanceTile(work);
}

function bindPartnerSecurity(view, work, signal) {
  const totpHost = view.querySelector('[data-partner-totp]');
  if (!totpHost) return;
  const email = owner();
  const sessionBox = view.querySelector('[data-partner-sessions]');
  const statusEl = view.querySelector('[data-partner-security-status]');
  const auditEl = view.querySelector('[data-partner-audit]');
  const postureBadge = view.querySelector('[data-partner-posture-badge]');
  const sessionBadge = sessionBox?.querySelector('[data-partner-session-badge]');
  const revokeBtn = sessionBox?.querySelector('[data-partner-revoke]');
  const exportBtn = sessionBox?.querySelector('[data-partner-export]');
  const loginCheck = sessionBox?.querySelector('[data-partner-alert-login]');
  const payoutCheck = sessionBox?.querySelector('[data-partner-alert-payout]');

  function syncSecurity() {
    const meta = securityMeta(email);
    const posture = securityPosture(email);
    if (postureBadge) {
      postureBadge.className = `tc-badge tc-badge--${posture.tone}`;
      postureBadge.textContent = `${posture.score}/${posture.total} · ${posture.label}`;
    }
    const revoked = Boolean(meta.otherSessionsRevokedAt);
    if (sessionBadge) {
      sessionBadge.className = 'tc-badge tc-badge--' + (revoked ? 'success' : 'info');
      sessionBadge.textContent = revoked ? '1 sesi aktif (tab ini)' : '2 sesi tercatat';
    }
    if (revokeBtn) revokeBtn.hidden = revoked;
    if (loginCheck) loginCheck.checked = meta.alerts.newLogin;
    if (payoutCheck) payoutCheck.checked = meta.alerts.payoutChange;
    if (auditEl) {
      const logs = securityLogs(email);
      auditEl.innerHTML = logs.length
        ? logs
            .map(
              entry =>
                `<li><strong>${esc(entry.action)}</strong> · <small>${esc(entry.at)}${entry.detail ? ' · ' + esc(entry.detail) : ''}</small></li>`,
            )
            .join('')
        : '<li><small>Belum ada perubahan keamanan sensitif pada sesi ini.</small></li>';
    }
  }

  mountTotpManager(totpHost, { signal, onChange: syncSecurity });
  syncSecurity();

  revokeBtn?.addEventListener(
    'click',
    () => {
      if (revokeOtherSessions(email)) {
        syncSecurity();
        if (statusEl) statusEl.textContent = 'Sesi pada perangkat lain telah diakhiri.';
      }
    },
    { signal },
  );

  for (const [checkbox, alertKey] of [
    [loginCheck, 'newLogin'],
    [payoutCheck, 'payoutChange'],
  ]) {
    checkbox?.addEventListener(
      'change',
      () => {
        if (updateSecurityAlerts({ [alertKey]: checkbox.checked }, email)) {
          syncSecurity();
          if (statusEl) statusEl.textContent = 'Preferensi peringatan keamanan diperbarui.';
        }
      },
      { signal },
    );
  }

  exportBtn?.addEventListener(
    'click',
    () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        role: 'partner',
        nonUpgradeableToAdministrator: true,
        cluster: work.cluster,
        databaseTarget: work.stamp.db,
        routingVersion: work.stamp.version,
        areas: work.areas,
        profile: work.state.profile,
        twoFactorEnabled: twoStep(email),
        ledger: work.ledger,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `klaster-${work.cluster.toLowerCase()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      if (statusEl) statusEl.textContent = 'Ringkasan data klaster (.json) siap diunduh.';
    },
    { signal },
  );
}

function updateRegionConsequence(select) {
  const preview = select.closest('form')?.querySelector('[data-region-preview]');
  if (!preview) return;
  const candidate = select.value;
  if (!candidate) {
    preview.hidden = true;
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
    preview.textContent = res.error;
    return;
  }
  const capChanged =
    res.nextCap < res.currentCap
      ? `Batas maksimum portofolio menyesuaikan dari ${res.currentCap} menjadi ${res.nextCap} wilayah (mengikuti tingkat ${res.tier}).`
      : `Batas maksimum portofolio tetap ${res.nextCap} wilayah.`;
  preview.textContent = `${candidate} (${res.tier}) · ${capChanged} Setelah disimpan: ${res.nextCount}/${res.nextCap} wilayah terpakai (${res.remainingAfter} slot tersisa).`;
}

const views = {
  index: overview,
  regions,
  team: teamView,
  orders: ordersView,
  payments,
  notifications,
  profile: profileView,
};

export default function initRegional(root = document) {
  const page = root.querySelector('[data-regional]');
  if (!page) return;
  const shell = page.closest('.tc-admin');
  const allowed = permittedRoles();
  if (!clusterId() || allowed?.has('partner') === false) {
    location.replace('../accounts/login.html');
    return;
  }
  activeRole.write('partner');
  rememberWork('partner');
  const controller = new AbortController();
  const { signal } = controller;

  const key = page.dataset.regional;
  bindWorkSwitcher(shell, 'partner', signal, next => {
    if (next === 'administrator' && permittedRoles()?.has('partner')) return;
    const target =
      { orders: 'order', payments: 'payments', profile: 'profile', team: 'network' }[key] ||
      'index';
    location.assign('../administrator/' + target + '.html');
  });

  let { tab, label } = bindPartnerMenu(shell, signal, key);
  shell.querySelector('[data-admin-signout]').addEventListener(
    'click',
    () => {
      activeRole.write('');
      identity.write('');
      demoLogin.write('');
    },
    { signal },
  );

  const view = page.querySelector('[data-regional-view]');
  const cluster = clusterId();
  let orderQuery = '';
  let availabilityController = null;

  function syncAvailabilitySwitch() {
    availabilityController?.abort();
    availabilityController = null;
    const toggleBtn = shell.querySelector('[data-inspection-switch]');
    if (!directPartner()) {
      if (toggleBtn) toggleBtn.hidden = true;
      delete shell.dataset.inspectionRole;
      return;
    }
    availabilityController = new AbortController();
    signal.addEventListener('abort', () => availabilityController?.abort(), { once: true });
    shell.dataset.inspectionRole = key === 'index' ? 'mitra' : 'partner';
    bindInspectionSwitch(shell, 'mitra', availabilityController.signal);
  }

  function render() {
    const work = workspace();
    work.tab = tab;

    document.title = label + ' · Partner Wilayah · Toko Cece';
    view.className = 'tc-work-grid';
    view.innerHTML =
      `<header class="tc-image-heading"><span class="tc-work-identity">Partner Wilayah / <strong>${esc(cluster)}</strong></span><h1>${key === 'index' ? (work.state.profile.direct ? 'Ringkasan Partner & Toko' : 'Ringkasan wilayah') : esc(label)}</h1><p>${esc(work.state.profile.name || 'Koordinator Wilayah')} · ${totals(work.areas)} · <code>${esc(work.stamp.db)}</code></p>${key === 'index' ? '<a class="tc-button tc-button--primary" href="orders.html">Pesanan wilayah →</a>' : ''}</header>` +
      views[key](work, orderQuery);

    if (key === 'index' && work.state.profile.direct) {
      const panels = shell.querySelector('[data-partner-panels]');
      if (panels) {
        const content = panels.content.cloneNode(true);
        const summary = content.querySelector('#layanan-toko');
        view.querySelector('.tc-work-counts').after(summary, summary.nextElementSibling);
        view.append(content);
        const destination = activeConnection(work.state, 'payment');
        bindOverview(view, 'mitra', signal, {
          pending: false,
          area: work.state.profile.storeArea || work.store?.area,
          payment: destination && connectionLabel(destination),
        });
        if (location.hash === '#layanan-toko') {
          view.querySelector('#layanan-toko')?.scrollIntoView();
        }
      }
    }

    if (tab && !['team', 'orders'].includes(key)) {
      view.classList.add('tc-regional-detail');
    }
    if (view.querySelector('.tc-setup-fields')) {
      const heading = view.querySelector('.tc-image-heading');
      const tileHeading = view.querySelector('.tc-work-tile h2');
      if (heading && tileHeading) {
        heading.className = 'tc-regional-editor-heading';
        heading.querySelector('p')?.remove();
        heading.querySelector('h1').textContent = tileHeading.textContent;
        view.querySelector('.tc-work-tile .tc-member-heading')?.remove();
      }
    }

    const verification = view.querySelector('[data-verification]');
    if (verification) bindVerification(verification, signal);
    const close = view.querySelector('[data-close-partner]');
    if (close) mountWorkDeletionPanel(close, { role: 'partner', signal });
    bindPartnerSecurity(view, work, signal);
  }

  render();
  syncAvailabilitySwitch();

  view.addEventListener(
    'input',
    event => {
      if (event.target.matches('[data-regional-order-search]')) {
        orderQuery = event.target.value;
        const caret = event.target.selectionStart;
        render();
        const nextInput = view.querySelector('[data-regional-order-search]');
        if (nextInput) {
          nextInput.focus({ preventScroll: true });
          if (caret != null) nextInput.setSelectionRange(caret, caret);
        }
      }
    },
    { signal },
  );

  view.addEventListener(
    'change',
    event => {
      const input = event.target;
      if (input.name === 'direct') {
        const fields = view.querySelector('[data-store-fields]');
        if (fields) fields.hidden = !input.checked;
        return;
      }
      if (input.matches('[data-member-role]')) {
        const addrLabel = input.closest('form')?.querySelector('[data-member-address]');
        if (addrLabel) {
          addrLabel.hidden = input.value !== 'mitra';
          const addrInput = addrLabel.querySelector('input');
          if (addrInput) addrInput.required = input.value === 'mitra';
        }
        return;
      }
      if (input.matches('[data-region-select]')) {
        updateRegionConsequence(input);
      }
    },
    { signal },
  );

  view.addEventListener(
    'click',
    event => {
      if (event.target.closest('[data-export-regional-csv]')) {
        const work = workspace();
        const csv = buildRegionalLedgerCsv(work.orders, work.state.jobs);
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
        const href = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = href;
        a.download = `mutasi-${work.cluster.toLowerCase()}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }
    },
    { signal },
  );

  view.addEventListener(
    'submit',
    event => {
      event.preventDefault();
      const action = event.target.dataset.action;
      const data = new FormData(event.target, event.submitter);
      const status = page.querySelector('.tc-regional-status');
      try {
        if (!action) return;
        if (latestDeletionRequest(owner(), 'partner')?.status === 'pending') {
          throw Error('Penutupan akun sedang ditinjau oleh Administrator.');
        }
        if (currentRole() !== 'partner' || cluster !== clusterId()) {
          throw Error('Sesi peran berubah. Masuk kembali.');
        }
        if (
          ['remove', 'release', 'replace'].includes(action) &&
          !window.confirm(
            'Konfirmasi tindakan pada ' + (data.get('previous') || data.get('key')) + '?',
          )
        ) {
          return;
        }
        if (data.get('operation') === 'archive' && !window.confirm('Arsipkan konfigurasi ini?')) {
          return;
        }
        const wasDirect = workspace().state.profile.direct;
        status.textContent = updateWorkspace(cluster, action, data);
        if (action === 'profile' && wasDirect !== workspace().state.profile.direct) {
          ({ tab, label } = bindPartnerMenu(shell, signal, key));
          syncAvailabilitySwitch();
        }
        if (data.get('operation') === 'save') {
          const nextUrl = new URL(location.href);
          nextUrl.searchParams.delete('edit');
          nextUrl.searchParams.delete('provider');
          history.replaceState(null, '', nextUrl);
        }
        render();
      } catch (error) {
        let alert = event.target.querySelector('[data-action-error]');
        if (!alert) {
          alert = document.createElement('p');
          alert.dataset.actionError = '';
          alert.className = 'tc-field-error';
          alert.setAttribute('role', 'alert');
          alert.tabIndex = -1;
          event.target.append(alert);
        }
        alert.textContent = error.message;
        alert.focus();
        return;
      }
      status.focus();
    },
    { signal },
  );

  window.addEventListener(
    'pageshow',
    event => {
      if (event.persisted) location.reload();
    },
    { signal },
  );

  return () => {
    availabilityController?.abort();
    controller.abort();
  };
}
