import { directPartner } from '../components/regional-directory.js';
import { workThumbnail } from '../../ssr/order-thumbnail.mjs';
import { escapeHtml } from '../../ssr/format.mjs';
import { latestDeletionRequest } from '../components/account-deletion.js';
import { latestRegion } from '../components/agent-regions.js';
import { agenAvailability, payoutName, twoStep } from '../components/agent-settings.js';
import { owner } from '../components/role-applications.js';
import { mountRoleUpgradeOffer } from '../components/role-offer.js';
import { region } from '../components/shared-profile.js';
import { bindMonthly } from './admin-monthly.js';
import {
  availabilityOwner,
  storeCode,
  visibleOrder,
  previewStore,
} from '../components/preview-staff.js';
import { bookingState, jakartaNow } from '../../administrator/booking.mjs';
import { workState } from '../../administrator/order-work.mjs';
import { workflows } from '../../administrator/order-actions.mjs';
import { orderStore } from './admin-order-state.js';
import { readOrders } from '../components/order-store.js';
import {
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';

import { operatorCode, operatorLocation, roster } from '../../services/dispatch.mjs';
function priority(order) {
  if (order.sellerAlert) return -2;
  if (order.assigned) return -1;
  if (order.held) return 0;
  if (order.late) return 1;
  if (order.today) return 2;
  if (order.unscheduled) return 3;
  if (order.report) return 4;
  if (order.review) return 5;
  if (order.ship) return 6;
  return 7;
}

export function bindOverview(home, role, signal, regional = null) {
  const find = s => home.querySelector(s);
  const workUrl = file => (regional ? '../administrator/' + file : file);
  function settingUrl(file) {
    if (regional && file === 'mitra-region.html') return 'profile.html?view=1';
    if (regional && file === 'mitra-payout.html') return 'payments.html?view=3';
    return workUrl(file);
  }
  const list = find('[data-priorities]');
  const staticRecords = JSON.parse(list.dataset.records);
  const constrained = ['agen', 'mitra'].includes(role);
  if (constrained) {
    if (role === 'agen') find('[data-preview-staff]').remove();
    if (!directPartner() && role === 'mitra' && !operatorCode('mitra') && previewStore.read()) {
      const select = find('#preview-operator');
      find('[data-preview-staff]').hidden = false;
      for (const person of roster.filter(p => p.operator === role)) {
        select.add(new Option(person.name + ' · ' + person.code, person.code));
      }
      select.value = previewStore.read();
      select.addEventListener(
        'change',
        () => {
          if (select.value && previewStore.write(select.value)) location.reload();
        },
        { signal },
      );
    }

    if (!regional)
      find('h1').textContent = role === 'agen' ? 'Inspeksi COD laptop' : 'Layanan toko';
    find('[data-inspections] small').textContent =
      role === 'agen' ? 'Laptop di lokasi penjual' : 'Laptop, komponen PC dan aksesori';
    find('[data-wide-role]').hidden = true;
  }
  find('[data-purchase-link]').hidden = role === 'agen';
  const overviewCrumb = find('[data-overview-crumb]');
  if (overviewCrumb && constrained)
    overviewCrumb.textContent = 'Ringkasan ' + (role === 'agen' ? 'Agen' : 'Mitra');

  const offerHost = find('[data-role-offer]');
  if (offerHost) {
    if (constrained && !directPartner()) mountRoleUpgradeOffer(offerHost, { role });
    else offerHost.hidden = true;
  }

  const readiness = find('[data-agen-readiness]');
  function renderReadiness() {
    if (!readiness) return;
    if (!constrained) {
      readiness.hidden = true;
      return;
    }
    const email = owner();
    const label = role === 'agen' ? 'Agen' : 'Mitra';
    const deletion = latestDeletionRequest(email, regional ? 'partner' : role);
    const regChange = latestRegion(email, false, role);
    const avail =
      regional?.pending || deletion?.status === 'pending'
        ? 'paused'
        : agenAvailability(availabilityOwner(role));
    const twoFactor = twoStep(email);
    const items = [
      [
        role + '-profile.html',
        'Penerimaan inspeksi · ' + (role === 'agen' ? operatorCode(role) : storeCode()),
        deletion?.status === 'pending'
          ? 'Dijeda · Penutupan ditinjau'
          : avail === 'available'
            ? 'Siap menerima tugas'
            : 'Dijeda sementara',
        avail === 'available' ? 'success' : 'warning',
      ],
      [
        role + '-region.html',
        'Wilayah layanan',
        regional
          ? regional.area
          : (operatorLocation(role, email, role === 'mitra' ? storeCode() : operatorCode(role)) ||
              region().city) + (regChange?.status === 'pending' ? ' · Usulan ditinjau' : ''),
        !regional && regChange?.status === 'pending' ? 'warning' : 'info',
      ],
      [
        role + '-payout.html',
        'Tujuan pencairan',
        regional ? regional.payment || 'Belum aktif' : payoutName(undefined, email),
        regional && !regional.payment ? 'warning' : 'info',
      ],
      [
        role + '-security.html',
        'Keamanan akun',
        deletion?.status === 'pending'
          ? 'Penutupan menunggu admin'
          : twoFactor
            ? '2FA TOTP aktif'
            : '2FA belum aktif',
        deletion?.status === 'pending' ? 'warning' : twoFactor ? 'success' : 'warning',
      ],
    ];
    readiness.hidden = false;
    const cards = items
      .map(
        ([href, label, val, tone]) => `<a class="tc-readiness-item" href="${settingUrl(href)}">
            <small>${escapeHtml(label)}</small>
            <strong>${escapeHtml(val)}</strong>
            <span class="tc-badge tc-badge--${tone}">${tone === 'success' ? 'Aktif' : tone === 'warning' ? 'Periksa' : 'Tersimpan'}</span>
          </a>`,
      )
      .join('');
    const track = readiness.querySelector('.tc-readiness-grid');
    if (track) {
      const updated = document.createElement('template');
      updated.innerHTML = cards;
      for (const [index, link] of [...track.children].entries()) {
        link.replaceChildren(...updated.content.children[index].cloneNode(true).childNodes);
      }
      return;
    }
    readiness.setAttribute('aria-label', 'Kesiapan operasional ' + label);
    readiness.innerHTML = `<div class="tc-member-heading"><h2>Kesiapan operasional ${label}</h2><a href="${workUrl(role + '-profile.html')}">Pengaturan ${label} →</a></div>
      <div class="tc-readiness-grid" role="group" aria-label="Status kesiapan">${cards}</div>`;
  }

  const updateMonth = bindMonthly(find('[data-monthly]'), role, signal);
  function refresh() {
    renderReadiness();
    const staticIds = new Set(staticRecords.map(r => r.id));
    const sessionOrders = readOrders();
    const sessionRecords = sessionOrders
      .filter(o => !staticIds.has(o.id))
      .map(sessionOrderToAdminRecord)
      .filter(Boolean);
    const records = [...sessionRecords, ...staticRecords].filter(order =>
      visibleOrder(role, order),
    );
    const now = jakartaNow();
    const orders = records.map(r => {
      const steps = r.sessionOrder
        ? sessionOrderWorkflowSteps(r.type, Boolean(r.paid), r.venue)
        : workflows[r.id] || [];
      const order = workState(r, orderStore(r).read(), steps);
      return Object.assign(order, bookingState(order, now));
    });
    updateMonth(orders, sessionOrders);
    const count = key => orders.filter(row => row[key]).length;
    find('[data-bookings] small').textContent =
      count('unscheduled') +
      ' perlu jadwal · ' +
      count('today') +
      ' hari ini · ' +
      count('late') +
      ' lewat jadwal';
    const tasks = orders.filter(order => order.active).sort((a, b) => priority(a) - priority(b));
    find('[data-summary]').textContent =
      role === 'agen'
        ? `${tasks.length} tugas COD tersisa di lokasi penjual.`
        : role === 'mitra'
          ? `${tasks.length} pesanan inspeksi di toko dan titip beli perlu tindakan.`
          : `${tasks.length} dari ${orders.length} pesanan kerja masih perlu tindakan.`;
    if (role === 'mitra' && count('sellerAlert')) {
      const link = document.createElement('a');
      link.href = workUrl('order.html?queue=sellerAlert');
      link.textContent = count('sellerAlert') + ' balasan penjual →';
      find('[data-summary]').append(' ', link);
    }
    for (const metric of home.querySelectorAll('[data-count]')) {
      metric.textContent = orders.filter(order => order[metric.dataset.count]).length;
    }
    list.replaceChildren();
    if (!tasks.length) list.textContent = 'Semua pesanan sudah ditangani.';
    for (const order of tasks.slice(0, 5)) {
      const row = find('[data-task-template]').content.firstElementChild.cloneNode(true);
      row.href = workUrl(order.report ? order.reportFile : order.file);
      row.querySelector('[data-order-media]').outerHTML = workThumbnail(order);
      row.querySelector('strong').textContent = order.name;
      row.querySelector('small').textContent = order.id + ' · ' + order.customer;
      const badge = row.querySelector('.tc-badge');
      badge.textContent = order.task;
      badge.classList.add('tc-badge--' + (order.review || order.late ? 'warning' : 'info'));
      list.append(row);
    }
  }
  refresh();
  if (constrained) {
    home
      .closest('.tc-admin')
      .addEventListener('tc-inspection-availability', renderReadiness, { signal });
  }
  window.addEventListener(
    'pageshow',
    event => {
      if (event.persisted) refresh();
    },
    { signal },
  );
}
