import { canReport } from '../components/preview-staff.js';
import { notifyDashboard } from '../components/dashboard-popup.js';
import { inspectionReport } from '../../administrator/inspection-report.mjs';
import { orderStore, now } from './admin-order-state.js';
import { bindReport } from './inspection-report.js';
import { operatorRole as currentRole } from '../components/regional-directory.js';
import { workRoles } from '../components/account-view.js';
import { workflows } from '../../administrator/order-actions.mjs';
import { workState } from '../../administrator/order-work.mjs';
import openDialog from '../components/open-dialog.js';
import { findOrder } from '../components/order-store.js';
import {
  sessionOrderToAdminRecord,
  sessionOrderWorkflowSteps,
} from '../../services/seller-visit.mjs';

export function bindReportPage(page, signal) {
  const find = s => page.querySelector(s);
  let record = JSON.parse(page.dataset.record);
  let steps = workflows[record.id];
  if (page.hasAttribute('data-session-order')) {
    const id = new URLSearchParams(location.search).get('id');
    const sessionOrder = id ? findOrder(id) : null;
    const resolved = sessionOrder ? sessionOrderToAdminRecord(sessionOrder) : null;
    const role = currentRole() || 'administrator';
    if (!resolved || !canReport(role, resolved)) {
      location.replace('./order.html');
      return;
    }
    if (resolved.type !== 'inspection' || !resolved.paid) {
      location.replace('./order.html');
      return;
    }
    record = resolved;
    find('[data-report]').outerHTML = inspectionReport(record);
    for (const link of page.querySelectorAll('.tc-inspection-parts a')) {
      const url = new URL(link.href);
      url.searchParams.set('id', record.id);
      link.href = url.href;
    }
    steps = sessionOrderWorkflowSteps(record.type, Boolean(record.paid), record.venue);
    page.dataset.record = JSON.stringify(record);
    page.dataset.orderDetail = record.id;
    const backCrumb = find('[data-back-crumb]');
    if (backCrumb) {
      backCrumb.textContent = record.id;
      backCrumb.href = record.file;
    }
    const backLink = find('[data-back-order]');
    if (backLink) {
      backLink.textContent = '← Kembali ke ' + record.id;
      backLink.href = record.file;
    }
    const checkOrder = find('[data-check-order]');
    if (checkOrder) checkOrder.textContent = `${record.id} · ${record.customer}`;
    document.title = `Laporan · ${record.id} · Toko Cece`;
  }
  const store = orderStore(record, steps.length);
  const status = find('[data-report-status]');
  const dialog = find('[data-check]');
  const panel = find('[data-report]');
  let pending;
  const render = bindReport(panel, record, signal, text => {
    pending = text;
    find('[data-check-text]').textContent =
      'Sudah mengirim laporan ini kepada ' + record.customer + '?';
    find('[data-check-impact]').textContent =
      'Tindakan ini hanya mencatat pengiriman dan mengunci laporan.';
    find('[data-confirm]').textContent = 'Catat pengiriman';
    openDialog(dialog);
  });
  function refresh() {
    const state = store.read();
    const order = workState(record, state, steps);
    render(order, state.report);
    status.textContent = panel.hidden
      ? 'Laporan belum tersedia. Periksa status pesanan terlebih dahulu.'
      : '';
  }
  find('[data-confirm]').addEventListener(
    'click',
    () => {
      dialog.close();
      const role = currentRole() || 'administrator';
      const state = store.read();
      const order = workState(record, state, steps);
      if (!canReport(role, record) || order.held || !order.needsReport || !pending)
        return refresh();
      const actor = workRoles[role];
      const time = now();
      const log = state.log ?? state.events.map((stamp, i) => [steps[i][1], stamp, 'Operator']);
      if (state.events.length < steps.length) {
        log.push([steps[state.events.length][1], time, actor]);
        state.events.push(time);
      }
      log.push(['Pengiriman laporan dikonfirmasi', time, actor]);
      const next = { ...state, log, report: { text: pending, time, actor } };
      if (!store.write(next)) {
        status.textContent = 'Gagal menyimpan. Periksa izin penyimpanan browser.';
        status.scrollIntoView();
        return;
      }
      pending = null;
      refresh();
      notifyDashboard(record.id + ' · Pengiriman laporan tercatat.', signal);
      find('[data-recipient]').scrollIntoView({ block: 'center' });
    },
    { signal },
  );
  window.addEventListener('pageshow', refresh, { signal });
  refresh();
}
