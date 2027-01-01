import { counterPanel, readinessCard, shoppingPanel } from '../../../ssr/workspace.mjs';
import { capacity } from '../../../regional/policy.mjs';
import { activeConnection, connectionLabel } from '../../components/regional-connections.js';
import { twoStep } from '../../components/agent-settings.js';
import { owner } from '../../components/role-applications.js';
import { link, serviceImage, tile, waitingProofs } from './dom.js';

export function overviewView(work, assetsPrefix) {
  const { areas, team, orders, state, regionQueue } = work;
  const pending = waitingProofs().length;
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

  return (
    counterPanel('Ringkasan wilayah', stats, assetsPrefix) +
    tile(
      state.profile.direct ? 'Tindakan klaster wilayah' : 'Perlu tindakan',
      `<div class="tc-work-list" data-region-priorities>${
        pending
          ? link(
              'payments.html?view=1',
              'payment',
              'Verifikasi bukti pembayaran',
              pending + ' bukti pelanggan menunggu keputusan',
              '<span class="tc-badge tc-badge--warning">Prioritas</span>',
              assetsPrefix,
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
              assetsPrefix,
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
              assetsPrefix,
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
              assetsPrefix,
            )
          : ''
      }${active
        .slice(0, 4)
        .map(o =>
          link(
            'orders.html?view=1',
            serviceImage(o),
            o.id + ' · ' + o.area,
            o.serviceName + ' · ' + (o.worker ? 'Petugas ' + o.worker : 'Pilih petugas'),
            `<span class="tc-badge tc-badge--${o.worker ? 'info' : 'warning'}">${o.worker ? 'Berjalan' : 'Belum ditugaskan'}</span>`,
            assetsPrefix,
          ),
        )
        .join('')}${
        !pending && !active.length && !outstanding.length && !regionQueue.length && !stalledOutbox
          ? '<p>Semua antrean pesanan, bukti pembayaran, dan notifikasi wilayah sudah tertangani.</p>'
          : ''
      }${link(
        'regions.html',
        'pin',
        'Kelola portofolio wilayah',
        areas.join(' · ') || 'Daftarkan wilayah pertama',
        '',
        assetsPrefix,
      )}</div>`,
      '<a href="orders.html">Semua pesanan →</a>',
      'tc-work-priorities',
    ) +
    tile(
      'Akses cepat',
      `<nav class="tc-work-list" aria-label="Akses cepat">${link('index.html?view=1', 'shield', 'Persetujuan', 'Tinjau usulan tim', '', assetsPrefix)}${link('index.html?view=2', 'bell', 'Aktivitas saya', 'Pantau keputusan', '', assetsPrefix)}${link('payments.html', 'payment', 'Pembayaran', 'Rekonsiliasi wilayah', '', assetsPrefix)}${link('team.html', 'people', 'Tim', 'Agen dan Mitra', '', assetsPrefix)}</nav>`,
      '',
      'tc-work-shortcuts',
    ) +
    tile(
      'Pengaturan wilayah',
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
          'profile.html?view=3',
          'Keamanan akun klaster',
          twoFactor ? '2FA TOTP aktif' : '2FA TOTP belum aktif',
          twoFactor ? 'success' : 'warning',
          twoFactor ? 'Terlindungi' : 'Tingkatkan',
        ) +
        `</div>`,
      '<a href="profile.html?view=1">Profil kerja →</a>',
      'tc-agen-readiness',
    ) +
    shoppingPanel('buyer.html', assetsPrefix)
  );
}
