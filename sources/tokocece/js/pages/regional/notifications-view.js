import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { channels, formatWib, notices } from '../../../regional/policy.mjs';
import { activeConnection } from '../../components/regional-connections.js';
import { regionHistory } from '../../components/regional-directory.js';
import { proofLabels, proofs } from '../../components/payment-proof.js';
import { connectionPanel, deliveryPanel } from '../regional-connections.js';
import {
  ORDER_STATUS_LABELS,
  button,
  form,
  link,
  row,
  serviceImage,
  tile,
  waitingProofs,
} from './dom.js';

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
      form('notifications', fields + button('Ajukan pilihan notifikasi', 'primary')) +
      '<small>Setiap peristiwa disimpan bersama antrean pengiriman (transactional outbox) untuk ketahanan saat koneksi terputus.</small>',
  );
}

function activityTile(work, assetsPrefix) {
  const { state, orders, cluster } = work;
  const events = [...state.history, ...regionHistory(cluster)];
  for (const order of orders) {
    for (const event of order.history || []) {
      events.push({
        ...event,
        actor: event.actor || 'Sistem',
        message:
          order.id +
          ' · ' +
          order.area +
          ' · ' +
          (ORDER_STATUS_LABELS[event.status] || event.status),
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
      waitingProofs()
        .map(item =>
          link(
            'payments.html?view=1',
            'payment',
            'Bukti perlu diperiksa',
            item.id || item.key,
            '',
            assetsPrefix,
          ),
        )
        .join('') +
      orders
        .filter(o => o.blocked)
        .slice(0, 4)
        .map(o =>
          link(
            'orders.html?view=1',
            serviceImage(o),
            o.id + ' · ' + o.area,
            o.serviceName,
            '',
            assetsPrefix,
          ),
        )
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
              formatWib(event.at || Date.now()),
              ...(event.delivery || []),
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        )
        .join('') || '<p>Belum ada aktivitas tercatat.</p>'),
  );
}

export function notificationsView(work, assetsPrefix) {
  if (work.tab === 1) return subscriptionsTile(work);
  if (work.tab === 2) return activityTile(work, assetsPrefix);
  if (work.tab === 3) return connectionPanel({ ...work, tab: 3 }, 'WhatsApp', assetsPrefix);
  if (work.tab === 4) return connectionPanel({ ...work, tab: 4 }, 'Email', assetsPrefix);
  if (work.tab === 5) return deliveryPanel(work.state);
  return (
    subscriptionsTile(work) +
    activityTile(work, assetsPrefix) +
    connectionPanel({ ...work, tab: 0 }, 'WhatsApp', assetsPrefix) +
    connectionPanel({ ...work, tab: 0 }, 'Email', assetsPrefix) +
    tile(
      'Antrean pengiriman',
      '<a href="notifications.html?view=5">' +
        work.state.outbox.filter(job => !job.closed).length +
        ' pekerjaan antrean aktif →</a>',
    )
  );
}
