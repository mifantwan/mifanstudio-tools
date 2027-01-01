import { proofFor, proofLabels } from '../components/payment-proof.js';
import { workThumbnail } from '../../ssr/order-thumbnail.mjs';
import { visibleOrder } from '../components/preview-staff.js';
import { bindTime } from '../components/time-field.js';
import { bindCalendar } from '../components/calendar.js';
import { jakartaNow, appointmentLabel } from '../../administrator/booking.mjs';
import { orderStore, now, requestUpdate, requestFor } from './admin-order-state.js';
import { formatRupiah } from '../../ssr/format.mjs';
import openDialog from '../components/open-dialog.js';
import { workflows } from '../../administrator/order-actions.mjs';
import { orderBadgeTone, workState } from '../../administrator/order-work.mjs';
import { operatorRole as currentRole } from '../components/regional-directory.js';
import { findOrder } from '../components/order-store.js';
import { renderSellerLinkCard, resolveVisitForAdminRecord } from '../components/seller-link.js';
import {
  assignAgent,
  isExternalSellerRecord,
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';

function statusView(root, order) {
  const badge = root.querySelector('.tc-badge');
  badge.textContent = order.status;
  badge.className = 'tc-badge tc-badge--' + orderBadgeTone(order);
  const sourceEl = root.querySelector('[data-source]');
  if (sourceEl) sourceEl.textContent = order.source;
}

export function orderRow(template, order) {
  const row = template.content.firstElementChild.cloneNode(true);
  const find = s => row.querySelector(s);
  const total = order.price + order.fee;
  Object.assign(row.dataset, {
    record: JSON.stringify(order, (key, value) =>
      ['buyerContact', 'sellerPhone', 'words'].includes(key) ? undefined : value,
    ),
    orderId: order.id,
    type: order.type,
    typeLabel: order.typeLabel,
    total,
    progress: order.status,
    paid: !!order.paid,
  });
  find('a').href = order.file;
  find('[data-order-media]').outerHTML = workThumbnail(order);
  find('[data-pick]').setAttribute('aria-label', 'Pilih ' + order.id);
  find('[data-number]').textContent = order.id;
  find('[data-created]').textContent = order.date;
  find('[data-item-title]').textContent = order.name;
  const subParts = [order.customer, order.address || order.typeLabel];
  if (order.agentSummary) subParts.push(order.agentSummary);
  find('[data-customer]').textContent = subParts.filter(Boolean).join(' · ');
  statusView(row, order);
  const scheduleLabel = appointmentLabel(order.slot);
  if (scheduleLabel || order.unscheduled) {
    const appointment = scheduleLabel || 'Belum terjadwal';
    find('[data-source]').textContent = appointment;
    const slot = document.createElement('small');
    slot.dataset.slotLabel = '';
    slot.textContent = scheduleLabel ? 'Jadwal ' + appointment : appointment;
    find('[data-created]').after(slot);
  }
  find('[data-value]').textContent = formatRupiah(total);
  find('[data-paid-label]').textContent = order.paid ? 'Lunas' : 'Belum lunas';
  find('[data-task]').textContent = order.task;
  row.classList.toggle('needs-review', order.review);
  if (order.late) {
    row.classList.add('is-overdue');
    find('[data-paid-label]').textContent = 'Lewat jadwal';
  }
  return row;
}

function hydrateSessionDetail(detail) {
  if (!detail.hasAttribute('data-session-order')) return null;
  const id = new URLSearchParams(location.search).get('id');
  const sessionOrder = id ? findOrder(id) : null;
  const record = sessionOrder ? sessionOrderToAdminRecord(sessionOrder) : null;
  const role = currentRole() || 'administrator';
  if (!record || !visibleOrder(role, record)) {
    location.replace('./order.html');
    return { redirected: true };
  }
  const steps = sessionOrderWorkflowSteps(record.type, Boolean(record.paid), record.venue);
  detail.dataset.record = JSON.stringify(record);
  detail.dataset.orderDetail = record.id;
  const set = (sel, text) => {
    const el = detail.querySelector(sel);
    if (el) el.textContent = text;
  };
  set('[data-crumb-id]', record.id);
  set('[data-detail-id]', record.id);
  set('[data-check-order]', `${record.id} · ${record.customer}`);
  set(
    '[data-detail-sub]',
    `${record.date} · ${record.name} · ${formatRupiah(record.price + record.fee)}`,
  );
  detail.querySelector('[data-order-media]').outerHTML = workThumbnail(record);
  const carrierEl = detail.querySelector('[data-carrier-name]');
  if (carrierEl) carrierEl.textContent = record.carrier || 'Kurir';
  const reportLink = detail.querySelector('[data-report-link]');
  if (reportLink) {
    if (record.type === 'inspection' || record.type === 'purchase')
      reportLink.href = record.reportFile;
    else reportLink.remove();
  }
  set('[data-customer-fact]', record.customer);
  set('[data-type-fact]', record.typeLabel);
  set('[data-name-fact]', record.name);
  set('[data-spec-fact]', record.spec);
  set('[data-payment]', `${record.method} · ${record.paid || 'Menunggu verifikasi'}`);
  set('[data-location-fact]', record.address);
  set('[data-total-fact]', formatRupiah(record.price + record.fee));
  const external = isExternalSellerRecord(record);
  for (const sel of ['[data-seller-row]', '[data-agent-row]', '[data-seller-fields]']) {
    const el = detail.querySelector(sel);
    if (el) el.hidden = !external;
  }
  if (record.assignedRole && record.venue === 'store') {
    detail.querySelector('[data-agent-row]').hidden = false;
    detail.querySelector('[data-agent-row] dt').textContent = 'Mitra toko';
    detail.querySelector('[data-location-fact]').closest('div').querySelector('dt').textContent =
      'Lokasi toko';
    set('[data-agent-fact]', assignAgent(record).name + ' · ' + record.agentCode);
  }
  const appointmentRow = detail.querySelector('[data-appointment-row]');
  if (appointmentRow)
    appointmentRow.hidden = !(record.type === 'inspection' || record.type === 'sourcing');
  document.title = `${record.id} · Pesanan kerja · Toko Cece`;
  return { record, steps };
}

export function bindOrderActions(detail, signal, openPrint) {
  if (!detail) return;
  const sessionCtx = hydrateSessionDetail(detail);
  if (sessionCtx?.redirected) return;
  const find = s => detail.querySelector(s);
  const record = sessionCtx?.record ?? JSON.parse(detail.dataset.record);
  const steps = sessionCtx?.steps ?? (workflows[record.id] || []);
  const supervisor = record.assignedRole && currentRole() !== record.assignedRole;
  const store = orderStore(record, steps.length);
  const advance = find('[data-advance]');
  const undo = find('[data-undo]');
  const toggle = find('[data-note-toggle]');
  const note = find('#order-note');
  const field = note.querySelector('textarea');
  const feedback = find('.tc-order-actions > output');
  const payment = find('[data-payment]');
  const original = payment.textContent;
  const history = find('ol');
  const entries = [...history.children];
  const shipping = find('[data-tracking-form]');
  const tracking = shipping.querySelector('input');
  const eventPanel = find('[data-event-panel]');
  const trigger = find('[data-trigger]');
  const dialog = find('[data-check]');
  const confirm = find('[data-confirm]');
  const sellerHandoff = find('[data-seller-handoff]');
  let state = store.read();
  let order;
  let commit;
  const on = (el, event, fn) => el?.addEventListener(event, fn, { signal });
  const reportLink = find('[data-report-link]');
  const schedule = find('[data-schedule]');
  const day = find('[data-booking-day]');
  const time = find('[data-booking-time]');
  const syncTime = time ? bindTime(detail, signal) : null;
  const ownAssignment = currentRole() === 'agen' || record.venue === 'store';
  if (ownAssignment) find('[data-booking-agent]')?.closest('.tc-search-select')?.remove();
  const agentField = find('[data-booking-agent]');
  const sellerNameField = find('[data-seller-name]');
  const sellerLocationField = find('[data-seller-location]');
  const today = () => jakartaNow().slice(0, 10);
  const sync = schedule && day ? bindCalendar(detail, { single: day, today }, signal) : null;

  function pickSlot(advanceStep) {
    const slot = day.value && time.value ? day.value + 'T' + time.value : '';
    const nextAgentCode = agentField?.value || order.agentCode || '';
    const nextSellerName = sellerNameField?.value.trim() || order.sellerName || '';
    const nextSellerLocation = sellerLocationField?.value.trim() || order.address || '';
    if (!day.value || !time.value || slot <= jakartaNow()) {
      feedback.textContent = 'Pilih tanggal dan jam setelah waktu saat ini (WIB).';
      (day.value && day.value >= today() ? time : find('#booking-day-trigger')).focus();
      return;
    }
    const unchanged =
      !advanceStep &&
      slot === order.slot &&
      nextAgentCode === order.agentCode &&
      nextSellerName === order.sellerName &&
      nextSellerLocation === order.address;
    if (unchanged) {
      feedback.textContent = 'Jadwal dan rincian pertemuan belum berubah.';
      return;
    }
    const text = appointmentLabel(slot);
    const chosenAgent = assignAgent({
      id: record.id,
      address: nextSellerLocation,
      agentCode: nextAgentCode,
    });
    const external = isExternalSellerRecord(record);
    const summaryImpact = external
      ? `${text} · Agen ${chosenAgent.name} (${chosenAgent.code}). Tautan halaman penjual di luar platform akan diperbarui.`
      : `${text} · Pastikan pelanggan menyetujui waktu ini.`;
    check(advanceStep ? 'Konfirmasi jadwal' : 'Simpan jadwal', summaryImpact, () => {
      if (slot <= jakartaNow()) {
        feedback.textContent = 'Waktu sudah lewat. Pilih waktu baru.';
        return;
      }
      const patch = {
        slot,
        events: advanceStep ? [...state.events, now()] : state.events,
      };
      if (external) {
        if (!ownAssignment) patch.agentCode = chosenAgent.code;
        if (nextSellerName) patch.sellerName = nextSellerName;
        if (nextSellerLocation) patch.sellerLocation = nextSellerLocation;
      }
      const logText = external
        ? `Jadwal pertemuan · ${text} (${chosenAgent.name})`
        : `Jadwal inspeksi · ${text}`;
      save(
        patch,
        external ? 'Jadwal tersimpan. Kirim tautan halaman penjual di bawah.' : 'Jadwal tersimpan.',
        [[logText]],
      );
    });
  }
  if (schedule) on(find('[data-reschedule]'), 'click', () => pickSlot(false));

  function canSchedule(currentOrder) {
    if (record.assignedRole) return false;
    if (currentOrder.held || currentOrder.done) return false;
    if (currentOrder.type === 'inspection') {
      return currentOrder.next === 'Konfirmasi jadwal' || currentOrder.status === 'Terjadwal';
    }
    if (currentOrder.type === 'sourcing') {
      return Boolean(currentOrder.paid);
    }
    return false;
  }

  function render() {
    order = workState(record, state, steps);
    statusView(detail, order);
    const external = isExternalSellerRecord(record);
    if (schedule) {
      const showSchedule = canSchedule(order);
      schedule.hidden = !showSchedule;
      const rescheduleBtn = find('[data-reschedule]');
      if (rescheduleBtn) {
        rescheduleBtn.hidden =
          order.type === 'inspection' ? order.status !== 'Terjadwal' : !showSchedule;
        rescheduleBtn.textContent =
          (order.slot ? 'Ubah jadwal' : 'Simpan jadwal') + (agentField ? ' & agen' : '');
      }
      const appointmentDd = find('[data-appointment]');
      if (appointmentDd)
        appointmentDd.textContent = appointmentLabel(order.slot) || 'Belum ditetapkan';
      const nowWib = jakartaNow();
      const slotOverdue = Boolean(order.slot && order.slot < nowWib);
      const scheduleHint = find('[data-schedule-hint]');
      if (scheduleHint) {
        scheduleHint.textContent = slotOverdue
          ? `Jadwal sebelumnya (${appointmentLabel(order.slot)}) sudah lewat — pilih tanggal baru.`
          : '';
      }
      day.min = today();
      day.value = order.slot && !slotOverdue ? order.slot.slice(0, 10) : '';
      time.value = order.slot ? order.slot.slice(11) : '';
      if (external) {
        const currentAgent = assignAgent({
          id: record.id,
          address: order.address,
          agentCode: order.agentCode,
        });
        if (agentField && agentField.value !== currentAgent.code) {
          agentField.value = currentAgent.code;
          agentField.dispatchEvent(new Event('change'));
        }
        if (sellerNameField && document.activeElement !== sellerNameField)
          sellerNameField.value = order.sellerName || '';
        if (sellerLocationField && document.activeElement !== sellerLocationField)
          sellerLocationField.value = order.address || '';
      }
      sync?.();
      syncTime?.();
    }
    if (external) {
      const currentAgent = assignAgent({
        id: record.id,
        address: order.address,
        agentCode: order.agentCode,
      });
      const agentFact = find('[data-agent-fact]');
      if (agentFact)
        agentFact.textContent = `${currentAgent.name} (${currentAgent.code} · ${currentAgent.area})`;
      const sellerFact = find('[data-seller-fact]');
      if (sellerFact) sellerFact.textContent = order.sellerName || 'Penjual di luar platform';
      const locationFact = find('[data-location-fact]');
      if (locationFact) locationFact.textContent = order.address || 'Belum ditetapkan';
      if (sellerHandoff) {
        const visit = resolveVisitForAdminRecord(record, state, steps);
        renderSellerLinkCard(sellerHandoff, visit, {
          pagesPrefix: '../',
          signal,
          operator: !supervisor,
          invite: () =>
            save({ sellerReply: 'invited' }, 'Undangan simulasi dikirim ke penjual.', [
              ['Undangan toko dikirim (simulasi)', 'Mitra'],
            ]),
        });
      }
    } else if (sellerHandoff) {
      sellerHandoff.hidden = true;
    }

    const needsTracking = order.ship && !order.tracking;
    if (reportLink) {
      reportLink.hidden = order.held || !(order.needsReport || state.report);
      reportLink.textContent = state.report
        ? 'Lihat laporan'
        : order.type === 'purchase'
          ? 'Tulis laporan pembelian'
          : 'Buka formulir inspeksi';
    }
    advance.hidden = order.needsReport || order.done || order.held || needsTracking;
    advance.textContent = order.next || '';
    if (sessionCtx && !order.paid) advance.hidden = true;
    undo.hidden = !!state.report || !state.events.length || order.held;
    toggle.textContent = state.note ? 'Lihat catatan' : 'Catatan internal';
    payment.textContent = order.paid
      ? original.replace('Menunggu verifikasi', order.paid)
      : original;
    if (!order.paid && proofFor(record.id))
      payment.textContent = 'DOKU (simulasi) · ' + proofLabels[proofFor(record.id).status];
    find('[data-reason]').textContent = order.held
      ? 'Proses ditahan otomatis. Tinjau permintaan pelanggan sebelum melanjutkan.'
      : order.done
        ? 'Semua tahap selesai. Dokumen tetap tersedia untuk dicetak.'
        : needsTracking
          ? 'Simpan nomor resi dari ' + record.carrier + ' sebelum menyerahkan paket.'
          : order.ship
            ? 'Pastikan paket sudah diserahkan ke kurir. Mencetak resi tidak mengubah status.'
            : !order.paid
              ? 'Cocokkan pembayaran ' + record.method + ' dengan transaksi masuk.'
              : order.status === 'Dalam pengiriman'
                ? 'Periksa bukti penerimaan dari kurir atau pelanggan.'
                : external
                  ? 'Konfirmasikan jadwal pertemuan, lalu kirim tautan kepada penjual.'
                  : 'Periksa rincian dan riwayat sebelum memperbarui progres.';
    if (order.type === 'purchase' && !order.held && !order.done)
      find('[data-reason]').textContent =
        {
          'Permintaan titip beli':
            'Pastikan pelanggan menyetujui barang dan harga sebelum mencatat persetujuan.',
          'Harga disetujui': 'Cocokkan pembayaran dengan harga yang disetujui.',
          'Pembayaran diterima':
            'Beli sesuai persetujuan pelanggan. Catat hanya setelah barang dibeli.',
        }[order.status] || '';
    if (reportLink && !reportLink.hidden)
      find('[data-reason]').textContent = state.report
        ? 'Pengiriman dicatat. Lihat salinan laporan di bawah.'
        : 'Buka halaman laporan untuk melengkapi dan membagikan hasil kepada pelanggan.';
    if (record.assignedRole) {
      undo.hidden = true;
      if (!order.held && !order.done && !order.needsReport) {
        find('[data-reason]').textContent =
          order.venue === 'store'
            ? [
                'Periksa perangkat dan waktu kedatangan sebelum menerima tugas.',
                'Konfirmasikan waktu kedatangan di toko kepada pembeli.',
                'Cocokkan perangkat dengan pesanan saat pembeli tiba.',
              ][state.events.length]
            : [
                'Periksa perangkat, lokasi, dan waktu. Setelah menerima tugas, hubungi penjual melalui WhatsApp.',
                'Kirim konfirmasi dan tautan penjual. Tandai setelah penjual menyetujui jadwal.',
                'Cocokkan kode kunjungan dengan penjual di lokasi sebelum memulai.',
              ][state.events.length] || '';
      }
    }
    if (record.sellerDelivery && !order.held && state.events.length === 1) {
      advance.hidden = state.sellerReply !== 'confirmed';
      find('[data-reason]').textContent =
        {
          confirmed: 'Penjual menyetujui jadwal. Konfirmasikan kunjungan toko kepada pembeli.',
          contact:
            'Penjual minta dihubungi. Balas lewat WhatsApp dan minta penjual mengonfirmasi melalui undangan setelah sepakat.',
          invited: 'Undangan terkirim dalam simulasi. Buka halaman penjual untuk mencoba membalas.',
        }[state.sellerReply] ||
        'Pilih Siapkan WhatsApp penjual untuk mengirim jadwal dan alamat toko. Tandai setelah pesan dikirim.';
    }
    if (record.sellerDelivery && state.events.length === 2 && !order.held)
      find('[data-reason]').textContent =
        'Cocokkan kode kunjungan dan perangkat saat penjual tiba di toko.';
    if (supervisor) {
      advance.hidden = true;
      if (reportLink) reportLink.hidden = true;
      find('[data-reason]').textContent =
        'Hanya petugas yang ditugaskan dapat memperbarui tahap inspeksi dan mengirim laporan.';
    }
    shipping.hidden = !order.ship;
    if (document.activeElement !== tracking) tracking.value = order.tracking;
    const resi = find('[data-resi]');
    if (resi) {
      resi.hidden = !order.tracking;
      resi.querySelector('dd').textContent = order.tracking;
    }
    find('[data-review]').hidden = !order.held;
    eventPanel.hidden = order.done || order.held;
    trigger.textContent = requestFor(order)[0];
    if (order.held) {
      find('[data-request]').textContent = state.ticket.request;
      find('[data-advice]').textContent = 'Saran AI (contoh) · ' + state.ticket.advice;
    }
    history.replaceChildren(...entries);
    const logs = state.log ?? state.events.map((stamp, i) => [steps[i][1], stamp, 'Operator']);
    for (const [title, stamp, actor] of logs) {
      const item = document.createElement('li');
      const heading = document.createElement('strong');
      const sub = document.createElement('small');
      heading.textContent = title;
      sub.textContent = actor + ' · ' + stamp;
      item.append(heading, sub);
      history.append(item);
    }
  }
  function save(patch, message, actions) {
    const log = state.log ?? state.events.map((stamp, i) => [steps[i][1], stamp, 'Operator']);
    const next = {
      ...state,
      ...patch,
      log: [...log, ...actions.map(([text, actor = 'Operator']) => [text, now(), actor])],
    };
    if (!store.write(next)) {
      feedback.textContent = 'Gagal menyimpan. Periksa izin penyimpanan browser.';
      return;
    }
    state = next;
    render();
    feedback.textContent = message;
  }
  function check(title, impact, action) {
    find('[data-check-text]').textContent =
      record.name + ' · ' + formatRupiah(record.price + record.fee);
    find('[data-check-impact]').textContent = impact;
    confirm.textContent = title;
    commit = action;
    openDialog(dialog);
  }
  for (const button of dialog.querySelectorAll('[data-close]'))
    on(button, 'click', () => dialog.close());
  on(confirm, 'click', () => {
    const action = commit;
    commit = null;
    dialog.close();
    action?.();
  });
  on(advance, 'click', () => {
    if (advance.hidden) return;
    if (order.next === 'Konfirmasi jadwal') return pickSlot(true);
    const next = steps[state.events.length][1];
    const extra = record.assignedRole
      ? ' · ' + order.address + ' · ' + appointmentLabel(order.slot)
      : order.ship
        ? ' · ' + record.carrier + ' ' + order.tracking
        : next === 'Pembayaran diterima'
          ? ' · ' + record.method
          : '';
    check(order.next, order.status + ' → ' + next + extra, () =>
      save({ events: [...state.events, now()] }, 'Status pesanan diperbarui.', [[next]]),
    );
  });
  on(undo, 'click', () => {
    if (undo.hidden) return;
    const previous = steps[state.events.length - 2]?.[1] ?? record.status;
    const patch = { events: state.events.slice(0, -1) };
    if (previous === 'Pembayaran diterima') {
      patch.tracking = '';
      patch.slot = '';
    }
    check(
      'Urungkan tindakan',
      'Kembali ke ' + previous + '. Dokumen yang sudah dicetak tetap ada.',
      () => save(patch, 'Tindakan terakhir diurungkan.', [['Kembali ke ' + previous]]),
    );
  });
  on(trigger, 'click', () => {
    const { ticket, actions } = requestUpdate(order);
    eventPanel.open = false;
    save({ ticket }, 'Permintaan masuk ke antrean tinjauan.', actions);
  });
  on(find('[data-resolve]'), 'click', () =>
    check(
      'Lanjutkan proses',
      'Tandai permintaan telah ditangani tanpa mengubah status pesanan.',
      () => save({ ticket: null }, 'Tinjauan selesai.', [['Tinjauan diselesaikan']]),
    ),
  );
  on(shipping, 'submit', event => {
    event.preventDefault();
    const number = tracking.value.trim().toUpperCase();
    if (order.ship && number !== order.tracking)
      check('Simpan resi', record.carrier + ' · ' + number, () =>
        save({ tracking: number }, 'Resi tersimpan.', [['Resi ' + number + ' disimpan']]),
      );
  });
  on(find('[data-documents]'), 'click', () => openPrint([order]));
  on(toggle, 'click', () => {
    note.hidden = !note.hidden;
    toggle.setAttribute('aria-expanded', String(!note.hidden));
  });
  on(note, 'submit', event => {
    event.preventDefault();
    save({ note: field.value.trim() }, 'Catatan disimpan.', [['Catatan internal diperbarui']]);
  });
  function restore() {
    state = store.read();
    field.value = state.note;
    render();
  }
  on(window, 'pageshow', restore);
  restore();
}
