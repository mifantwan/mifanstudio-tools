import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { icon } from '../../../ssr/workspace.mjs';
import { SERVICE_SHARES, regionalShare } from '../../../regional/policy.mjs';
import { formatRupiah } from '../../components/amount.js';
import { owner } from '../../components/role-applications.js';
import { activeConnection, connectionLabel } from '../../components/regional-connections.js';
import { connectionPanel, statementFields } from '../regional-connections.js';
import { ORDER_STATUS_LABELS, button, form, hidden, row, serviceImage, tile } from './dom.js';

function ledgerTile(work, assetsPrefix) {
  const { orders, cluster, state, ledger } = work;
  const destination = activeConnection(state, 'payment');
  return tile(
    'Rekonsiliasi & arus kas wilayah',
    `<div class="tc-regional-kpis" role="group" aria-label="Ringkasan arus kas wilayah">
      <div class="tc-regional-kpi"><small>Dana masuk lunas</small><strong>${formatRupiah(ledger.grossPaid)}</strong></div>
      <div class="tc-regional-kpi"><small>Mutasi terekonsiliasi</small><strong>${formatRupiah(ledger.settledNet)}</strong></div>
      <div class="tc-regional-kpi"><small>Bagi hasil wilayah (${SERVICE_SHARES.partner}%)</small><strong>${formatRupiah(ledger.partnerCommission)}</strong></div>
      <div class="tc-regional-kpi"><small>Alokasi petugas (${SERVICE_SHARES.operator}%)</small><strong>${formatRupiah(ledger.operatorAllocation)}</strong></div>
    </div>` +
      (orders
        .map(o => {
          const split = regionalShare(o.serviceDue);
          return row(
            o.id + ' · ' + o.area + ' · ' + o.serviceName,
            [
              o.method,
              ORDER_STATUS_LABELS[o.status] || o.status,
              'Tagihan ' + formatRupiah(o.due),
              (o.settled ? 'Hak wilayah ' : 'Estimasi wilayah ') + formatRupiah(split.partner),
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
            icon(serviceImage(o), assetsPrefix),
            'ledger-' + o.id,
          );
        })
        .join('') || '<p>Belum ada transaksi layanan di klaster ini.</p>'),
    orders.length
      ? '<button type="button" class="tc-button tc-button--outline" data-export-regional-csv>Unduh CSV</button>'
      : '',
  );
}

export function paymentsView(work, assetsPrefix) {
  const verificationHtml =
    '<section class="tc-work-tile" data-verification><header><h2>Verifikasi bukti pembayaran</h2><p></p></header></section>';
  if (work.tab === 1) return verificationHtml;
  if (work.tab === 2) return ledgerTile(work, assetsPrefix);
  if (work.tab === 3) return connectionPanel(work, 'payment', assetsPrefix);
  return (
    verificationHtml +
    ledgerTile(work, assetsPrefix) +
    connectionPanel(work, 'payment', assetsPrefix)
  );
}
