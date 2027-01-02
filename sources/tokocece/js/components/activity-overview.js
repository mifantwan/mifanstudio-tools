import { escapeHtml as esc } from '../../ssr/format.mjs';
import { focusActivityDestination } from './activity-destination.js';
import { activityIcon, activityKind } from './activity-icons.js';

const previewLimit = 2;
const buckets = { action: 'Tindakan', sent: 'Pengajuan', history: 'Riwayat' };

// History retains completed work. Security alerts still need acknowledgement.
export function isNotification(row, isRead) {
  return (row.bucket !== 'history' || row.id.startsWith('log/')) && !isRead(row);
}

export function overviewRows(rows, isRead) {
  const fresh = rows.filter(row => isNotification(row, isRead));
  return [
    ...fresh.filter(row => row.bucket === 'action'),
    ...fresh.filter(row => row.bucket !== 'action'),
  ].slice(0, previewLimit);
}
const actions = {
  '2fa': 'Aktifkan',
  job: 'Buka tugas',
  proof: 'Periksa',
  assign: 'Tugaskan',
  ledger: 'Cocokkan',
  transfer: 'Tinjau',
  join: 'Lengkapi',
  delivery: 'Periksa',
};
export function destinationLabel(row) {
  if (row.cta) return row.cta;
  if (row.actions?.includes('shipped')) return 'Catat resi';
  if (row.bucket === 'action') return actions[row.id.split('/')[0]] || 'Tinjau';
  return row.bucket === 'sent' ? 'Cek status' : 'Rincian';
}
export function overviewMarkup(rows, isRead, base) {
  const links = Object.entries(buckets)
    .map(([key, label]) => {
      const total = rows.filter(r => r.bucket === key && isNotification(r, isRead)).length;
      return `<button type="button" aria-haspopup="dialog" data-group="${key}">${label}${total ? ` <b>${total}</b>` : ''}</button>`;
    })
    .join('');
  const preview = overviewRows(rows, isRead)
    .map(row => {
      const kind = activityKind(row);
      const open = row.href ? 'a' : 'button';
      const target = row.href
        ? `href="${esc(new URL(row.href, base).href)}"`
        : 'type="button" aria-haspopup="dialog"';
      const note = destinationLabel(row);
      return `<${open} ${target} class="tc-activity-item" data-open-row="${rows.indexOf(row)}" data-bucket="${row.bucket}" data-unread="${!isRead(row)}">
 <span class="tc-activity-stamp">${activityIcon(kind)}</span>
 <span class="tc-activity-copy"><strong>${esc(row.title)}</strong><small>${esc([row.bucket !== 'action' && row.status, row.preview || row.meta].filter(Boolean).join(' · '))}</small></span>
 <span class="tc-activity-go">${esc(note)}${activityIcon('next')}</span></${open}>`;
    })
    .join('');
  return `<nav aria-label="Kategori aktivitas">${links}</nav><div class="tc-activity-preview">${preview || `<p>${activityIcon('done')}Belum ada aktivitas baru.</p>`}</div>`;
}

const metrics = { review: 'inspect', report: 'report', service: 'service', done: 'done' };
const routes = {
  'orders.html?view=1': 'service',
  'payments.html?view=1': 'payment',
  'regions.html?view=1': 'region',
  'team.html?view=1': 'team',
  'index.html?view=1': 'review',
  'index.html?view=2': 'sent',
  'payments.html': 'ledger',
  'team.html': 'team',
};

function decorateLinks(grid) {
  for (const link of grid.querySelectorAll('.tc-work-counts a,.tc-work-shortcuts a')) {
    const key = link.querySelector('[data-count]')?.dataset.count;
    const kind =
      metrics[key] ||
      (link.hasAttribute('data-bookings')
        ? 'schedule'
        : link.hasAttribute('data-inspections')
          ? 'inspect'
          : routes[link.getAttribute('href')]);
    const image = link.querySelector('img.tc-icon');
    if (kind && image) image.outerHTML = activityIcon(kind);
  }
}

// Keep DOM order, tab order and the visual order aligned. Preserve the original
// heading and its destinations, including links updated by the work controller.
export function mountOverview(shell, bar, role, signal) {
  const buyer = role === 'user';
  const grid = shell.querySelector(
    buyer
      ? '.tc-member-layout > .tc-member-overview:has(> .tc-image-heading)'
      : '[data-inspection-home] > .tc-work-grid,[data-regional="index"] > [data-regional-view]',
  );
  if (!grid) return false;
  function arrange() {
    const hero = grid.querySelector(':scope > .tc-image-heading');
    if (!hero) return;
    grid.classList.add('tc-dashboard');
    const lead = document.createElement('div');
    lead.className = 'tc-dashboard-lead';
    hero.before(lead);
    lead.append(bar, hero);
    if (buyer) return;
    decorateLinks(grid);
    const counts = grid.querySelector('.tc-work-counts');
    const tasks = grid.querySelector('.tc-work-priorities');
    const shortcuts = grid.querySelector('.tc-work-shortcuts');
    if (counts && tasks && shortcuts) counts.after(tasks, shortcuts);
  }
  arrange();
  if (grid.contains(bar))
    requestAnimationFrame(() => {
      if (signal.aborted) return;
      focusActivityDestination(grid, 'form[id^="laporan-"]');
    });
  grid.addEventListener('tc-overview-render', arrange, { signal });
  signal.addEventListener(
    'abort',
    () => {
      grid.classList.remove('tc-dashboard');
      const lead = grid.querySelector('.tc-dashboard-lead');
      if (lead) lead.replaceWith(lead.querySelector('.tc-image-heading'));
    },
    { once: true },
  );
  return grid.contains(bar);
}
