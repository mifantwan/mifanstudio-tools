import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { searchSelect } from '../../../ssr/search-select.mjs';
import { icon } from '../../../ssr/workspace.mjs';
import { regionalShare, requiresMitraWorkshop } from '../../../regional/policy.mjs';
import { formatRupiah } from '../../components/amount.js';
import { automaticWorker, eligible, servesOrder } from '../../components/regional-work.js';
import { ORDER_STATUS_LABELS, button, form, hidden, row, serviceImage, tile } from './dom.js';

function controls(work, order) {
  if (order.held)
    return '<p>Menunggu penyelesaian tiket kendala atau verifikasi bukti pembayaran.</p>';
  if (order.status !== 'paid' || order.done) return '';
  if (order.booking && servesOrder(work, order) && order.worker === work.storeCode) {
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
  if (order.worker && (order.worker !== work.cluster || !servesOrder(work, order)))
    return '<p>Petugas mengelola tugas ini di dasbornya sendiri.</p>';
  const finish = order.worker
    ? form(
        'finish',
        id +
          '<label>Ringkasan hasil layanan<input name="note" required maxlength="200" placeholder="Contoh: 1 unit terverifikasi beserta harga dan kondisi"></label>' +
          button('Selesaikan layanan'),
      )
    : '';
  if (finish) return finish;
  if (work.state.profile.direct && work.state.profile.storeArea === order.area) {
    const worker = automaticWorker(work, order);
    if (!worker) return '<a href="team.html">Periksa ketersediaan tim wilayah →</a>';
    return form(
      'assign',
      id +
        hidden('worker', worker) +
        '<strong>Penugasan otomatis · ' +
        esc(worker === work.cluster ? work.storeCode : worker) +
        '</strong><small>Sistem memeriksa wilayah, jenis layanan dan beban kerja, lalu menggilir petugas dengan beban setara.</small>' +
        button('Konfirmasi penugasan', 'primary'),
    );
  }
  const options = eligible(work, order).map(
    p => `<option value="${esc(p.code)}">${esc(p.name)} · ${esc(p.role)} (${esc(p.code)})</option>`,
  );
  if (!options.length) {
    const workshopHint = requiresMitraWorkshop(order)
      ? '<small>Layanan perakitan PC memerlukan Mitra toko aktif di wilayah ini (Agen hanya melayani COD laptop).</small>'
      : '';
    return workshopHint + '<a href="team.html">Periksa ketersediaan tim wilayah →</a>';
  }
  const selectId =
    'assign-worker-' +
    String(order.id)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-');
  return form(
    'assign',
    id +
      searchSelect({
        id: selectId,
        label: 'Pilih petugas wilayah',
        placeholder: 'Pilih petugas',
        choiceOnly: true,
        select: `<select class="tc-select" id="${selectId}" name="worker" required><option value="">Pilih petugas</option>${options.join('')}</select>`,
      }) +
      button('Konfirmasi penugasan', 'primary'),
  );
}

const TAB_FILTERS = [
  () => true,
  o => o.blocked,
  (o, work) => servesOrder(work, o) && [work.cluster, work.storeCode].includes(o.worker),
  o => !o.blocked,
];

export function filterRegionalOrders(work, query = '') {
  const filterFn = TAB_FILTERS[work.tab] || TAB_FILTERS[0];
  const scoped = (work.orders || []).filter(order => filterFn(order, work));
  const cleanQuery = query.trim().toLowerCase();
  const matching = cleanQuery
    ? scoped.filter(order =>
        [order.id, order.area, order.serviceName, order.worker, order.recipient]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(cleanQuery),
      )
    : scoped;
  return { scoped, matching, cleanQuery };
}

export function renderOrderCards(work, matching, cleanQuery, assetsPrefix) {
  if (!matching.length) {
    return tile(
      'Pesanan layanan wilayah',
      `<p>${cleanQuery ? 'Tidak ada pesanan yang cocok dengan pencarian Anda.' : 'Belum ada pesanan pada kategori ini.'}</p>`,
    );
  }
  return matching
    .map(order => {
      const split = regionalShare(order.serviceDue);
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
        : ORDER_STATUS_LABELS[order.status] || order.status;
      const feeSummary =
        order.serviceDue < order.due
          ? `Tagihan ${formatRupiah(order.due)} · Jasa ${formatRupiah(order.serviceDue)} (Petugas ${formatRupiah(split.operator)} · Wilayah ${formatRupiah(split.partner)})`
          : `${formatRupiah(order.due)} (Petugas ${formatRupiah(split.operator)} · Wilayah ${formatRupiah(split.partner)})`;
      return `<section class="tc-work-tile" data-regional-order-card="${esc(order.id)}">
        <div class="tc-member-heading">
          <h2>${esc(order.id + ' · ' + order.area)}</h2>
          <span class="tc-badge tc-badge--${badgeTone}">${esc(badgeText)}</span>
        </div>
        ${row(
          order.serviceName,
          [
            order.recipient ? 'Pelanggan ' + order.recipient : '',
            (order.settled ? '' : 'Estimasi · ') + feeSummary,
            order.booking?.slot ? 'Jadwal ' + order.booking.slot.replace('T', ' ') + ' WIB' : '',
            order.worker ? 'Petugas ' + order.worker : 'Belum ada petugas',
            order.completionNote,
          ]
            .filter(Boolean)
            .join(' · '),
          '',
          icon(serviceImage(order), assetsPrefix),
        )}
        ${controls(work, order)}
      </section>`;
    })
    .join('');
}

export function formatOrderCountStatus(matchingCount, scopedCount, cluster) {
  return `${matchingCount} dari ${scopedCount} pesanan ditampilkan · Rute langsung klaster ${cluster}`;
}

export function ordersView(work, query = '', assetsPrefix) {
  const { scoped, matching, cleanQuery } = filterRegionalOrders(work, query);
  const toolbar = tile(
    'Filter pesanan wilayah',
    `<div class="tc-regional-search-bar">
      <label class="tc-search-field">
        ${icon('search', assetsPrefix)}
        <input type="search" enterkeyhint="search" data-regional-order-search aria-label="Cari pesanan wilayah" value="${esc(query)}" placeholder="Cari nomor pesanan, kota, layanan, pelanggan, atau petugas">
      </label>
      <button type="button" class="tc-button tc-button--ghost" data-regional-order-reset ${cleanQuery ? '' : 'hidden'}>Atur ulang</button>
    </div>
    <small role="status" data-regional-orders-count>${esc(formatOrderCountStatus(matching.length, scoped.length, work.cluster))}</small>`,
  );

  return (
    toolbar +
    `<div class="tc-regional-orders-stack" data-regional-orders-results>${renderOrderCards(work, matching, cleanQuery, assetsPrefix)}</div>`
  );
}
