import { activityIcon, activityKind } from '../components/activity-icons.js';
import {
  mountOverview,
  overviewMarkup,
  destinationLabel,
} from '../components/activity-overview.js';
import { activityFeed, labels, readStore, version } from '../components/activity-feed.js';
import {
  activityRole,
  createRequest,
  requestOptions,
  requestStates,
  recordShipment,
  respondRequest,
  subjects,
} from '../components/service-requests.js';
import { decideReview } from '../components/work-review.js';
import { owner } from '../components/role-applications.js';
import { escapeHtml as esc } from '../../ssr/format.mjs';
import { formatWib, tiers } from '../../regional/policy.mjs';
import openDialog from '../components/open-dialog.js';

const tabs = { all: 'Semua', action: 'Tindakan', sent: 'Pengajuan', history: 'Riwayat' };
const verbs = {
  approved: 'Setujui',
  shipped: 'Catat resi',
  rejected: 'Tolak',
  escalated: 'Teruskan rekomendasi',
  withdrawn: 'Tarik pengajuan',
};
const help = {
  user: 'Bayar melalui platform. Simpan video pembukaan paket untuk klaim garansi dalam 7 hari sejak diterima.',
  agen: 'Pendampingan Rp50.000 mencakup pemantauan pengemasan, pengantaran ke kurir dan pencatatan resi. Tunggu persetujuan pembeli.',
  mitra:
    'Ajukan biaya kemasan dan ongkir secara terpisah. Tunggu persetujuan sebelum mengirim atau mengganti komponen.',
  partner:
    'Tinjau pengajuan tim wilayah. Teruskan rekomendasi komplain ke Administrator untuk keputusan akhir. Administrator menangani wilayah tanpa Partner.',
};
const hint = {
  coverage:
    'Sebutkan kota atau kabupaten dan layanan yang dibutuhkan. Administrator server utama menangani wilayah tanpa Partner.',
  escort: help.agen,
  shipping: 'Sebutkan kurir dan layanan pengiriman. Catat nomor resi setelah paket diserahkan.',
  parts:
    'Sebutkan komponen asal, pengganti, kondisi dan selisih harga. Spesifikasi terkunci sampai pembeli setuju.',
  extension: 'Cantumkan batas waktu baru dan minimal satu kandidat barang yang sudah diverifikasi.',
  complaint:
    'Sertakan kronologi dan referensi bukti. Untuk garansi, siapkan video pembukaan paket dan ajukan dalam 7 hari.',
  handoff: 'Jelaskan kendala penugasan. Koordinator akan meninjau permintaan ini.',
  safety: 'Jangan menuliskan PIN, kode OTP, kata sandi, atau nomor rekening lengkap.',
  capacity: 'Jelaskan luas wilayah, jangkauan layanan dan kebutuhan tambahan Mitra.',
  reschedule: 'Jadwal lama tetap berlaku sampai waktu pengganti disepakati dan slot tersedia.',
};

function requestFields(type) {
  const amount = (name, label) =>
    `<label>${label} (Rp)<input required name="${name}" type="number" inputmode="numeric" min="0" step="1"></label>`;
  return `<p>${hint[type] || hint.safety}</p>
 ${type === 'shipping' ? amount('packing', 'Pengemasan') + amount('shipment', 'Ongkir') : type === 'parts' ? amount('amount', 'Biaya tambahan') : type === 'reschedule' ? '<label>Usulan waktu (WIB)<input name="schedule" type="datetime-local" required></label>' : ''}
 <label>Rincian permintaan<textarea name="detail" rows="4" maxlength="500" required></textarea></label>`;
}

function card(row, i, read, base) {
  const { title, status, meta, bucket, detail, href, at, actions = [] } = row;
  return `<details class="tc-activity-card" data-index="${i}" data-bucket="${bucket}" data-unread="${!read}">
 <summary><span class="tc-activity-stamp">${activityIcon(activityKind(row))}</span><span class="tc-activity-copy"><small>${read ? '' : '<b aria-label="Belum dibaca">●</b> '}${esc(status)}${at ? ' · ' + esc(formatWib(at)) : ''}</small>
 <strong>${esc(title)}</strong><span>${esc(meta)}</span></span></summary>
 ${detail ? `<p>${esc(detail)}</p>` : ''}
 ${href ? `<a class="tc-button tc-button--outline" href="${esc(new URL(href, base).href)}">${destinationLabel(row)} →</a>` : ''}
 ${row.proposal ? '<p>Simulasi sesi ini. Persetujuan hanya mencatat kesepakatan. Pembayaran, jadwal, stok dan pengiriman tetap dikelola terpisah.</p>' : ''}
 ${
   actions.length
     ? `<form>
 ${actions.includes('shipped') ? '<label>Nama kurir<input name="carrier" required maxlength="60"></label><label>Nomor resi<input name="tracking" required minlength="4" maxlength="40" autocapitalize="characters"></label>' : actions.includes('withdrawn') ? '' : `<label>${actions.includes('escalated') ? 'Rekomendasi untuk Administrator' : 'Catatan keputusan (wajib untuk penolakan)'}<textarea name="note" maxlength="${row.review ? 180 : 300}" rows="2"></textarea></label>`}
 <div class="tc-activity-tools">${actions.map(a => `<button class="tc-button tc-button--${['approved', 'escalated', 'shipped'].includes(a) ? 'primary' : 'outline'}" type="button" data-decision="${a}">${verbs[a]}</button>`).join('')}</div>
 <div data-confirm hidden></div></form>`
     : ''
 }</details>`;
}

export function bindActivity(shell, role, signal, initial = 0) {
  if (signal.aborted || !role || activityRole() !== role || shell.querySelector('.tc-activity-bar'))
    return;
  const email = owner();
  const seen = readStore(role, email);
  const base = new URL(location.pathname.split('/docs/pages/')[0] + '/docs/pages/', location.href);
  const anchor = shell.querySelector('.tc-crumbs');
  const bar = document.createElement('div');
  bar.className = 'tc-activity-bar';
  const add = `<button type="button" class="tc-button tc-button--outline" data-new>${activityIcon('add')}Permintaan</button>`;
  bar.innerHTML = `<div class="tc-activity-top"><button type="button" aria-haspopup="dialog" data-inbox><span class="tc-activity-alert">${activityIcon('bell')}<b hidden></b></span><span><strong>Aktivitas</strong><small></small></span></button>${add}</div>`;
  const home = mountOverview(shell, bar, role, signal);
  if (home) bar.insertAdjacentHTML('beforeend', '<div data-overview-items></div>');
  else if (anchor) anchor.after(bar);
  else (shell.querySelector('.tc-admin-main') || shell).prepend(bar);
  const panel = document.createElement('dialog');
  panel.className = 'tc-activity-panel';
  panel.setAttribute('aria-labelledby', 'tc-activity-title');
  panel.innerHTML = `<header><div><small>${labels[role]}</small><h2 id="tc-activity-title">Pusat aktivitas</h2></div>${add}<button type="button" aria-label="Tutup" data-close>${activityIcon('close')}</button></header>
 <div class="tc-activity-body">
 <p data-message role="status" tabindex="-1"></p>
 <section data-compose hidden><h3>Permintaan baru</h3>
 <form><label>Jenis permintaan<select name="choice"></select></label><div data-inputs></div>
 <small>Simulasi di sesi ini. Permintaan untuk Administrator hanya dicatat di perangkat ini.</small>
 <div class="tc-activity-tools"><button class="tc-button tc-button--primary">Kirim permintaan</button><button type="button" data-cancel>Batal</button></div></form></section>
 <div data-browser><div class="tc-activity-tabs" role="group" aria-label="Filter aktivitas"></div>
 <input type="search" placeholder="Cari aktivitas atau nomor pesanan" aria-label="Cari aktivitas">
 <div class="tc-activity-tools"><label class="tc-activity-unread"><input type="checkbox" data-unread-only>Belum dibaca</label><button type="button" data-read>Tandai semua dibaca</button></div><div data-cards></div></div>
 <details class="tc-activity-help"><summary>Notifikasi dan ketentuan</summary><p>${help[role]}</p><p>Peringatan keamanan selalu aktif. Menandai dibaca tidak mengubah status pengajuan.</p>
 ${role === 'partner' ? `<a href="${new URL('partner/notifications.html', base).href}">Kelola kanal wilayah →</a>` : ''}</details></div>`;
  shell.append(panel);
  const get = s => panel.querySelector(s);
  const search = get('input[type=search]');
  const compose = get('[data-compose]');
  const choice = compose.querySelector('select');
  const cards = get('[data-cards]');
  const message = get('[data-message]');
  const inbox = bar.querySelector('[data-inbox]');
  const bell = document.createElement('button');
  bell.type = 'button';
  bell.className = 'tc-floating-action tc-notification-switch';
  bell.setAttribute('aria-haspopup', 'dialog');
  bell.setAttribute('aria-controls', 'tc-notifications');
  panel.id = 'tc-notifications';
  bell.innerHTML = activityIcon('bell') + '<b hidden aria-hidden="true"></b>';
  const theme = shell.ownerDocument.querySelector('.tc-theme-switch');
  if (theme) theme.before(bell);
  else shell.append(bell);
  const badges = [inbox.querySelector('b'), bell.querySelector('b')];
  bell.addEventListener(
    'click',
    () => {
      filter = 'all';
      show();
    },
    { signal },
  );
  let previewContent;
  let rows = [],
    options = [],
    filter = initial === 1 ? 'action' : initial === 2 ? 'sent' : 'all';
  function valid() {
    if (owner() === email && activityRole() === role) return true;
    panel.close();
    bar.hidden = true;
    bell.hidden = true;
    return false;
  }
  function refreshCount() {
    const read = new Set(seen.read());
    const unread = rows.filter(r => !read.has(version(r))).length;
    for (const badge of badges) {
      badge.hidden = !unread;
      badge.textContent = unread;
    }
    const label = unread ? 'Notifikasi, ' + unread + ' belum dibaca' : 'Notifikasi';
    bell.title = label;
    bell.setAttribute('aria-label', label);
    inbox.setAttribute('aria-label', 'Aktivitas, ' + label);
    const actions = rows.filter(r => r.bucket === 'action').length;
    inbox.querySelector('small').textContent = home
      ? 'Notifikasi →'
      : actions
        ? actions + ' perlu tindakan'
        : 'Lihat semua';
    get('[data-read]').disabled = !unread;
    if (home && !panel.open) {
      const preview = bar.querySelector('[data-overview-items]');
      const markup = overviewMarkup(rows, r => read.has(version(r)), base);
      if (markup !== previewContent) {
        const focused = preview.contains(document.activeElement);
        preview.innerHTML = markup;
        previewContent = markup;
        if (focused) inbox.focus({ preventScroll: true });
      }
    }
  }
  function refresh() {
    if (!valid()) return;
    rows = activityFeed();
    refreshCount();
  }
  function render() {
    const read = new Set(seen.read());
    const q = search.value.trim().toLowerCase();
    const matches = rows
      .filter(r => !get('[data-unread-only]').checked || !read.has(version(r)))
      .filter(r => [r.title, r.meta, r.status, r.detail].join(' ').toLowerCase().includes(q));
    const subset = k => matches.filter(r => k === 'all' || r.bucket === k);
    get('.tc-activity-tabs').innerHTML = Object.entries(tabs)
      .map(
        ([key, title]) =>
          `<button type="button" data-filter="${key}" aria-pressed="${filter === key}">${title} <b>${subset(key).length}</b></button>`,
      )
      .join('');
    cards.innerHTML =
      subset(filter)
        .map(r => card(r, rows.indexOf(r), read.has(version(r)), base))
        .join('') ||
      `<p class="tc-activity-empty">${activityIcon('done')}${q || get('[data-unread-only]').checked ? 'Tidak ditemukan aktivitas yang cocok.' : filter === 'action' ? 'Semua tindakan sudah ditangani.' : 'Belum ada aktivitas di sini.'}</p>`;
  }
  function fields() {
    get('[data-inputs]').innerHTML = requestFields(options[choice.value].type);
  }
  function show(create = false, notice = '', ownId) {
    if (!valid()) return;
    refresh();
    if (ownId) {
      get('[data-unread-only]').checked = false;
      cards.replaceChildren();
      mark(rows.filter(row => row.id === ownId));
    }
    compose.hidden = !create;
    get('[data-browser]').hidden = create;
    get('header [data-new]').hidden = create;
    message.textContent = notice;
    if (create) {
      options = requestOptions();
      choice.innerHTML = options
        .map(
          ({ type, orderId }, i) =>
            `<option value="${i}">${esc([orderId, subjects[type]].filter(Boolean).join(' · '))}</option>`,
        )
        .join('');
      fields();
    } else render();
    openDialog(panel);
    panel.scrollTop = 0;
    if (create) choice.focus();
    else if (notice) message.focus();
    else get('h2').focus();
  }
  function mark(items) {
    if (!valid()) return;
    const read = new Set([...seen.read(), ...items.map(version)]);
    if (!seen.write([...read].slice(-1000))) {
      message.textContent = 'Status baca gagal disimpan.';
      return;
    }
    refreshCount();
    for (const el of cards.children)
      if (el.dataset.index && read.has(version(rows[el.dataset.index]))) {
        el.dataset.unread = 'false';
        el.querySelector('small b')?.remove();
      }
  }
  function feedback(error) {
    message.textContent = error.message;
    message.focus();
  }
  search.addEventListener('input', render);
  get('[data-unread-only]').addEventListener('change', render);
  choice.addEventListener('change', fields);
  bar.addEventListener('click', e => {
    if (!valid()) {
      e.preventDefault();
      return;
    }
    const control = e.target.closest('button,a');
    if (!control) return;
    const target = rows[control.dataset.openRow];
    if (target?.href) {
      mark([target]);
      return;
    }
    filter = control.dataset.group || target?.bucket || 'all';
    show(control.hasAttribute('data-new'));
    if (target) {
      const index = rows.findIndex(row => row.id === target.id);
      const entry = cards.querySelector('[data-index="' + index + '"]');
      if (entry) {
        entry.open = true;
        entry.querySelector('summary').focus();
      }
    }
  });
  cards.addEventListener(
    'toggle',
    e => {
      if (e.target.isConnected && e.target.dataset.index) {
        if (e.target.open) mark([rows[e.target.dataset.index]]);
        else if (get('[data-unread-only]').checked) render();
      }
    },
    true,
  );
  panel.addEventListener('click', e => {
    if (e.target.closest('a')) {
      if (!valid()) e.preventDefault();
      else panel.close();
      return;
    }
    const btn = e.target.closest('button');
    if (!btn || !valid()) return;
    if (btn.hasAttribute('data-close')) panel.close();
    if (btn.hasAttribute('data-new')) show(true);
    if (btn.hasAttribute('data-cancel')) show();
    if (btn.hasAttribute('data-read')) {
      mark(rows);
      render();
    }
    if (btn.dataset.filter) {
      filter = btn.dataset.filter;
      render();
      get('[aria-pressed=true]').focus();
    }
    if (btn.dataset.decision) {
      const action = btn.dataset.decision;
      const confirm = btn.form.querySelector('[data-confirm]');
      confirm.hidden = false;
      confirm.innerHTML = `<strong>${action === 'shipped' ? 'Kirim resi ini kepada pembeli?' : verbs[action] + ' pengajuan ini?'}</strong><div class="tc-activity-tools"><button type="submit" name="decision" value="${action}" class="tc-button tc-button--primary">Ya, konfirmasi</button><button type="button" data-back>Batal</button></div>`;
      confirm.querySelector('button').focus();
    }
    if (btn.hasAttribute('data-back')) {
      const confirm = btn.closest('[data-confirm]');
      confirm.hidden = true;
      confirm.replaceChildren();
    }
  });
  panel.addEventListener('submit', e => {
    e.preventDefault();
    if (!valid()) return;
    const data = Object.fromEntries(new FormData(e.target));
    try {
      if (compose.contains(e.target)) {
        const item = createRequest({ ...options[data.choice], ...data });
        filter = 'sent';
        search.value = '';
        show(false, item.id + ' tercatat untuk ' + item.to + '.', item.id);
      } else {
        const row = rows[e.target.closest('details').dataset.index];
        const action = e.submitter?.value;
        if (!row.actions.includes(action)) return;
        if (row.review) {
          decideReview(row.id, action === 'approved', data.note);
          location.reload();
          return;
        }
        const item =
          action === 'shipped'
            ? recordShipment(row.id, data.carrier, data.tracking)
            : respondRequest(row.id, action, data.note);
        filter = 'history';
        search.value = '';
        show(false, item.id + ' · ' + requestStates[item.status], item.id);
      }
    } catch (error) {
      feedback(error);
    }
  });
  window.addEventListener(
    'pageshow',
    () => {
      if (!panel.open) refresh();
    },
    { signal },
  );
  panel.addEventListener('close', () => {
    if (!signal.aborted && valid()) refreshCount();
    search.value = '';
    get('[data-unread-only]').checked = false;
    filter = 'all';
  });
  window.addEventListener('pagehide', () => panel.close(), { signal });
  signal.addEventListener(
    'abort',
    () => {
      panel.close();
      bell.remove();
      bar.remove();
      panel.remove();
    },
    { once: true },
  );
  refresh();
  const params = new URLSearchParams(location.search);
  const area = params.get('coverage');
  if (area && Object.hasOwn(tiers, area)) {
    show(true);
    choice.value = String(options.findIndex(o => o.type === 'coverage'));
    fields();
    const service = params.get('service') === 'inspeksi' ? 'Inspeksi' : 'Titip Cari';
    get('[name=detail]').value = service + ' · ' + area + '\n';
    get('[name=detail]').focus();
  } else if (initial) show();
}
