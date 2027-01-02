import { notifyDashboard } from '../components/dashboard-popup.js';
import { createTextStorage } from '../components/storage.js';
import { guardChanges, decideReview, reviews } from '../components/work-review.js';
import { assignedServices, reportService } from '../components/regional-work.js';
import { owner } from '../components/role-applications.js';
import { escapeHtml as esc } from '../../ssr/format.mjs';
import { formatWib } from '../../regional/policy.mjs';
import { workRoles } from '../components/account-view.js';

const states = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' };

function showReviewError(main, message) {
  let banner = main.querySelector('[data-review-stage-error]');
  if (!banner) {
    banner = document.createElement('p');
    banner.dataset.reviewStageError = '';
    banner.className = 'tc-regional-error-banner tc-regional-guide';
    banner.setAttribute('role', 'alert');
    banner.tabIndex = -1;
    main.prepend(banner);
  }
  banner.textContent = message;
  banner.focus();
}

export function renderReviewsSection(shell, role, signal, tab = 0) {
  const main = shell.querySelector('.tc-admin-main');
  const regional = main.querySelector('[data-regional]');
  const home = regional
    ? regional.dataset.regional === 'index'
    : Boolean(main.querySelector('[data-inspection-home]'));

  main.querySelector('[data-review-banner]')?.remove();
  main.querySelector('#persetujuan')?.remove();

  const records = role === 'administrator' ? reviews(role) : [];
  if (role !== 'administrator' && (role === 'partner' || !home)) return;
  const incoming = records.filter(r => r.actor !== owner() && r.status === 'pending');
  if (!home) {
    if (incoming.length) {
      const link = document.createElement('a');
      link.className = 'tc-regional-guide';
      link.dataset.reviewBanner = '';
      link.href = role === 'partner' ? '../partner/index.html?view=1' : './index.html#persetujuan';
      link.textContent = incoming.length + ' pengajuan menunggu persetujuan →';
      main.prepend(link);
    }
    return;
  }

  const visible = records.filter(r =>
    tab === 1
      ? r.actor !== owner()
      : tab === 2
        ? r.actor === owner()
        : r.status === 'pending' || r.actor === owner(),
  );
  const pending = role === 'administrator' ? [] : reviews(role).filter(r => r.status === 'pending');
  const tasks = assignedServices().filter(
    task =>
      !pending.some(item =>
        item.changes?.some(c => c.key === 'tokocece.admin.order.' + task.id + '.v1'),
      ),
  );
  if (!visible.length && !tab && !tasks.length) return;

  const panel = document.createElement('section');
  panel.className = 'tc-work-tile tc-work-reviews';
  panel.id = 'persetujuan';
  const ownView = tab === 2 || ['agen', 'mitra'].includes(role);
  const heading = ownView ? 'Laporan tugas' : 'Persetujuan';
  panel.innerHTML = `<details ${incoming.length || tab || visible.length ? 'open' : ''}><summary>${heading} · ${ownView ? tasks.length : incoming.length + ' perlu ditinjau'}</summary>
 <p role="status">${
   role === 'administrator'
     ? 'Tinjau pengajuan Partner Wilayah.'
     : role === 'partner'
       ? 'Layanan Mitra sendiri, ketersediaan toko, dan keamanan akun berlaku langsung. Perubahan operasional wilayah memerlukan persetujuan Administrator.'
       : 'Perubahan berlaku setelah persetujuan Partner Wilayah.'
 }</p>${
   !visible.length
     ? `<p>${ownView ? 'Lihat status laporan di Pusat aktivitas.' : 'Belum ada pengajuan anggota tim yang menunggu keputusan.'}</p>`
     : ''
 }${
   regional && tab ? '<p><a href="index.html">← Kembali ke ringkasan wilayah</a></p>' : ''
 }</details>`;
  const host = panel.querySelector('details');

  for (const item of visible) {
    const own = item.actor === owner();
    const row = document.createElement('details');
    const target = item.role === 'partner' ? 'Administrator' : 'Partner Wilayah';
    row.innerHTML = `<summary>${regional ? '<span class="tc-product-placeholder tc-person-slot" aria-hidden="true"></span>' : ''}${esc(item.summary)} · ${states[item.status]}${item.status === 'pending' ? ' ' + target : ''}</summary>
   <p>${esc(workRoles[item.role])} · ${esc(item.actor)} · ${esc(item.area || item.cluster)} · ${formatWib(item.created)}</p>
   ${item.by ? '<p>' + esc(item.by) + ' · ' + formatWib(item.at) + ' ' + esc(item.reason) + '</p>' : ''}`;
    if (!own && item.status === 'pending') {
      row.insertAdjacentHTML(
        'beforeend',
        '<label>Alasan jika ditolak<input maxlength="180" placeholder="Wajib diisi bila menolak pengajuan"></label><div class="tc-regional-actions"><button type="button" class="tc-button tc-button--outline">Tolak</button><button type="button" class="tc-button tc-button--primary">Setujui</button></div><p class="tc-field-error" role="alert"></p>',
      );
      row.querySelectorAll('button').forEach((button, i) =>
        button.addEventListener(
          'click',
          () => {
            try {
              decideReview(item.id, i === 1, row.querySelector('input').value);
              location.reload();
            } catch (e) {
              row.querySelector('[role=alert]').textContent = e.message;
            }
          },
          { signal },
        ),
      );
    }
    host.append(row);
  }

  for (const task of tasks) {
    const form = document.createElement('form');
    form.className = 'tc-account-form';
    form.id = 'laporan-' + task.id;
    form.innerHTML =
      '<label>' +
      esc(task.id + ' · ' + task.serviceName + ' · ' + task.area) +
      '<input required maxlength="200" placeholder="Ringkasan hasil layanan"></label><button class="tc-button tc-button--outline">Ajukan laporan layanan</button><p class="tc-field-error" role="alert"></p>';
    form.addEventListener(
      'submit',
      event => {
        event.preventDefault();
        try {
          reportService(task.id, form.querySelector('input').value);
        } catch (e) {
          form.querySelector('[role=alert]').textContent = e.message;
        }
      },
      { signal },
    );
    panel.append(form);
  }

  const counts = main.querySelector('.tc-work-counts');
  if (counts) counts.after(panel);
  else main.querySelector('header')?.after(panel);
}

export function bindReviews(shell, role, signal, tab = 0) {
  const main = shell.querySelector('.tc-admin-main');
  // A submitted review redirects before the current view can show its result.
  const submitted = createTextStorage('tc.review.confirmation', '', 'sessionStorage');
  const destination = new URL(
    role === 'partner' ? '../partner/index.html?view=2' : './index.html',
    location.href,
  );
  if (submitted.read() === role && location.pathname === destination.pathname) {
    submitted.write('');
    notifyDashboard('Pengajuan terkirim. Menunggu persetujuan.', signal);
  }
  guardChanges(role, signal, error => {
    if (error) {
      showReviewError(main, error);
      notifyDashboard(error, signal);
      return;
    }
    submitted.write(role);
    location.replace(destination.href);
  });
  renderReviewsSection(shell, role, signal, tab);
  if (['agen', 'mitra', 'partner'].includes(role)) {
    const initial = shell.querySelector('[data-regional="index"]') ? tab : 0;
    import(/* webpackChunkName: "tc-activity" */ './activity.js').then(({ bindActivity }) =>
      bindActivity(shell, role, signal, initial),
    );
  }
}
