import { counterPanel, quickLinks, readinessCard, shoppingPanel } from '../../../ssr/workspace.mjs';
import { capacity } from '../../../regional/policy.mjs';
import { activeConnection, connectionLabel } from '../../components/regional-connections.js';
import { twoStep } from '../../components/agent-settings.js';
import { owner } from '../../components/role-applications.js';
import { link, serviceImage, tile, waitingProofs } from './dom.js';

export function overviewView(work, assetsPrefix) {
  const { areas, team, orders, state } = work;
  const pending = waitingProofs().length;
  const active = orders.filter(order => order.status === 'paid' && !order.done);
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
      'Pesanan wilayah',
      `<div class="tc-work-list" data-region-priorities>${active
        .slice(0, 4)
        .map(o =>
          link(
            'orders.html?view=1&order=' + encodeURIComponent(o.id),
            serviceImage(o),
            o.id + ' · ' + o.area,
            o.serviceName + ' · ' + (o.worker ? 'Petugas ' + o.worker : 'Pilih petugas'),
            `<span class="tc-badge tc-badge--${o.worker ? 'info' : 'warning'}">${o.worker ? 'Berjalan' : 'Belum ditugaskan'}</span>`,
            assetsPrefix,
          ),
        )
        .join('')}${!active.length ? '<p>Belum ada pesanan aktif.</p>' : ''}${link(
        'regions.html',
        'pin',
        'Kelola wilayah',
        areas.join(' · ') || 'Daftarkan wilayah pertama',
        '',
        assetsPrefix,
      )}</div>`,
      '<a href="orders.html">Semua pesanan →</a>',
      'tc-work-priorities',
    ) +
    quickLinks(
      [
        ['index.html?view=1', 'shield', 'Persetujuan', 'Tinjau usulan tim'],
        ['index.html?view=2', 'sent', 'Pengajuan saya', 'Pantau keputusan'],
        ['payments.html', 'payment', 'Pembayaran', 'Rekonsiliasi wilayah'],
        ['team.html', 'people', 'Tim', 'Agen dan Mitra'],
      ],
      assetsPrefix,
    ) +
    tile(
      'Pengaturan wilayah',
      `<div class="tc-readiness-grid" role="group" aria-label="Status kesiapan klaster">` +
        readinessCard(
          'payments.html?view=3',
          'Alamat pembayaran',
          paymentConn ? connectionLabel(paymentConn) : 'Belum ada tujuan aktif',
          paymentConn ? 'success' : 'warning',
          paymentConn ? 'Aktif' : 'Atur',
        ) +
        readinessCard(
          'notifications.html?view=3',
          'Klien WhatsApp',
          waConn ? connectionLabel(waConn) : 'Meta Cloud API, WhatsApp Rust atau Baileys',
          waConn ? 'success' : 'warning',
          waConn ? 'Aktif' : 'Atur',
        ) +
        readinessCard(
          'notifications.html?view=4',
          'Server email',
          emailConn ? connectionLabel(emailConn) : 'Hubungkan server SMTP',
          emailConn ? 'success' : 'warning',
          emailConn ? 'Aktif' : 'Atur',
        ) +
        readinessCard(
          'notifications.html?view=1',
          'Langganan notifikasi',
          state.alerts.length + ' langganan aktif',
          'info',
          'Kelola',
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
