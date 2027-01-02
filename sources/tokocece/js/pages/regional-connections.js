import { escapeHtml as esc } from '../../ssr/format.mjs';
import { searchSelect } from '../../ssr/search-select.mjs';
import { workLink } from '../../ssr/workspace.mjs';
import { MAX_OUTBOX_ATTEMPTS } from '../../regional/policy.mjs';
import { resolveAssetsPrefix } from '../components/asset-icon.js';
import { formatRupiah } from '../components/amount.js';
import { providers } from '../components/whatsapp-client.js';
import { fieldsFor, connectionTypes, connectionLabel } from '../components/regional-connections.js';

const labels = {
  setup: 'Belum terhubung',
  linking: 'Menunggu koneksi',
  draft: 'Perlu diperiksa',
  checked: 'Bukti cocok',
  pending: 'Menunggu hasil',
  failed: 'Perlu perbaikan',
  active: 'Aktif',
  archived: 'Arsip',
};

const statusTones = {
  setup: 'neutral',
  linking: 'warning',
  draft: 'info',
  checked: 'success',
  pending: 'warning',
  failed: 'danger',
  active: 'success',
  archived: 'neutral',
};

const button = (action, label, extraAttrs = '') =>
  `<button class="tc-button tc-button--${['save', 'activate', 'request', 'result', 'linked'].includes(action) ? 'primary' : 'outline'}" name="operation" value="${action}"${extraAttrs ? ' ' + extraAttrs : ''}>${label}</button>`;

function form(kind, item, body) {
  return `<form class="tc-account-form tc-connection-form" data-action="connection" autocomplete="off"><input type="hidden" name="kind" value="${kind}"><input type="hidden" name="connection" value="${esc(item?.id)}"><input type="hidden" name="status" value="${esc(item?.status)}">${body}</form>`;
}

function editor(kind, item, provider) {
  const fields = [
    [
      'name',
      'Nama konfigurasi',
      'text',
      (providers[provider] || connectionTypes[kind].title) + ' Malang',
    ],
    ...fieldsFor(kind, provider),
  ];
  return form(
    kind,
    item,
    (provider
      ? '<input type="hidden" name="providerType" value="' +
        provider +
        '"><div class="tc-member-heading"><strong>' +
        providers[provider] +
        '</strong><a href="' +
        url(kind) +
        '&edit=' +
        encodeURIComponent(item?.id || 'new') +
        '&provider=choose">Ganti jenis</a></div>'
      : '') +
      (item
        ? ''
        : '<button type="button" class="tc-button tc-button--outline" data-connection-sample>Isi data contoh</button>') +
      '<div class="tc-regional-fields tc-setup-fields">' +
      fields
        .map(([key, label, type, hint]) => {
          const value =
            provider && item?.providerType !== provider && !['name', 'sender'].includes(key)
              ? ''
              : item?.[key] || '';
          if (Array.isArray(type)) {
            const fieldId = 'connection-field-' + key;
            return searchSelect({
              id: fieldId,
              label,
              placeholder: value || type[0],
              choiceOnly: true,
              select: `<select class="tc-select" id="${fieldId}" name="${key}">${type.map(option => `<option ${value === option ? 'selected' : ''}>${option}</option>`).join('')}</select>`,
            });
          }
          const keepNumber = key === 'number' && item;
          return `<label>${label}<input type="${type}" name="${key}" ${keepNumber ? '' : 'required'} maxlength="120" value="${esc(value)}" placeholder="${keepNumber ? 'Pertahankan •••• ' + esc(item.lastFour) : hint}"></label>`;
        })
        .join('') +
      '</div><div class="tc-regional-actions">' +
      button('save', item ? 'Simpan perubahan' : 'Simpan draf') +
      '<a href="' +
      url(kind) +
      '">Batal</a></div>',
  );
}

const url = kind =>
  kind === 'payment'
    ? 'payments.html?view=3'
    : 'notifications.html?view=' + (kind === 'WhatsApp' ? 3 : 4);

const digits =
  '<label>Empat angka terakhir tujuan<input name="digits" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="1234" required></label>';

function evidence(item, cluster) {
  const payment = item.kind === 'payment';
  const request = {
    cluster,
    request: item.request.id,
    kind: item.kind,
    provider: item.providerType,
    recipient: item.request.recipient,
  };
  for (const [key] of fieldsFor(item.kind, item.providerType)) {
    if (key !== 'number') request[key] = item[key];
  }
  if (payment) request.lastFour = item.lastFour;
  const file =
    'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(request, null, 2));
  return (
    `<div class="tc-regional-instructions"><strong>${payment ? 'Pemeriksaan rekening / dompet tujuan' : 'Uji pengiriman pesan'} · ${esc(item.request.recipient)}</strong>
 <p>${payment ? 'Cocokkan nama pemilik dan empat angka terakhir dengan laporan contoh.' : 'Pilih hasil simulasi dan masukkan kontak penerima uji di atas.'} Gunakan referensi unik, misalnya UJI-001.</p>
 <a download="request-${esc(item.request.id)}.json" href="${file}">Unduh permintaan JSON ↓</a></div>` +
    form(
      item.kind,
      item,
      `
 <input name="request" type="hidden" value="${esc(item.request.id)}">
 <div class="tc-regional-fields">
 ${searchSelect({
   id:
     'verify-result-' +
     String(item.id)
       .toLowerCase()
       .replace(/[^a-z0-9-]/g, '-'),
   label: 'Hasil pemeriksaan',
   placeholder: 'Pilih hasil',
   choiceOnly: true,
   select: `<select class="tc-select" id="verify-result-${String(item.id)
     .toLowerCase()
     .replace(
       /[^a-z0-9-]/g,
       '-',
     )}" name="result" required><option value="">Pilih hasil</option><option value="success">${payment ? 'Disetujui penyedia' : 'Diterima penerima'}</option><option value="failure">Gagal atau ditolak</option></select>`,
 })}
 <label>${payment ? 'Referensi verifikasi' : 'ID pesan atau log'}<input name="reference" maxlength="90" required></label>
 <label>${payment ? 'Nama pemilik di laporan' : 'Kontak penerima'} atau alasan gagal<input name="detail" maxlength="120" required></label>${payment ? digits : ''}
 </div><div class="tc-regional-actions">${button('result', 'Cocokkan hasil')}<button class="tc-button tc-button--outline" name="operation" value="cancel" formnovalidate>Batalkan permintaan</button></div>`,
    )
  );
}

function providerChoice(edit, assetsPrefix) {
  return (
    '<div class="tc-work-list">' +
    Object.entries(providers)
      .map(([id, name]) =>
        workLink(
          `${url('WhatsApp')}&edit=${encodeURIComponent(edit)}&provider=${id}`,
          id === 'meta' ? 'shield' : 'desktop',
          name,
          id === 'meta'
            ? 'Resmi · Akun WhatsApp Business, webhook & templat Bahasa Indonesia'
            : 'Tidak resmi · Tautkan perangkat dengan QR atau kode perangkat',
          '',
          '',
          assetsPrefix,
        ),
      )
      .join('') +
    '</div>'
  );
}

function pairing(item, cluster) {
  const cloud = item.providerType === 'meta';
  const request = {
    cluster,
    request: item.linkRequest,
    provider: item.providerType,
    sender: item.sender,
  };
  for (const [key] of fieldsFor(item.kind, item.providerType)) request[key] = item[key];
  const file = encodeURIComponent(JSON.stringify(request, null, 2));
  return (
    `<div class="tc-regional-instructions"><strong>${cloud ? 'Hubungkan Meta Cloud API' : 'Tautkan perangkat WhatsApp'}</strong>
 <p>${cloud ? 'Simulasikan verifikasi webhook dan templat dengan memasukkan Phone number ID dari detail konfigurasi.' : 'Simulasikan penautan lewat ' + esc(item.pairing) + ' dengan memasukkan nomor pengirim di atas.'} Gunakan ID log contoh yang unik, misalnya WA-001.</p>
 <a href="data:application/json,${file}" download="wa-${esc(item.linkRequest)}.json">Unduh konfigurasi pusat data ↓</a></div>` +
    form(
      item.kind,
      item,
      `<input type="hidden" name="request" value="${esc(item.linkRequest)}"><div class="tc-regional-fields">
 <label>${cloud ? 'Phone number ID dari Meta' : 'Nomor perangkat tertaut'}<input name="verifiedSender" maxlength="30" required></label>
 <label>ID log koneksi<input name="reference" maxlength="90" required></label></div>
 <label><input type="checkbox" name="confirmed" required>${cloud ? 'Webhook terverifikasi dan templat Bahasa Indonesia aktif' : 'Sesi tersimpan dan terhubung kembali'}</label>
 <div class="tc-regional-actions">${button('linked', 'Konfirmasi koneksi')}<button class="tc-button tc-button--outline" name="operation" value="disconnect" formnovalidate>Batalkan</button></div>`,
    )
  );
}

function record(item, cluster) {
  const { kind, status } = item;
  const editable = !item.linked && ['draft', 'failed', 'checked', 'setup'].includes(status);
  const actions = {
    setup: button('connect', item.providerType === 'meta' ? 'Hubungkan Meta' : 'Mulai penautan'),
    draft: button('request', kind === 'payment' ? 'Ajukan verifikasi' : 'Buat permintaan uji'),
    failed: button('request', 'Ulangi pemeriksaan'),
    checked: button('activate', 'Ajukan aktivasi'),
    active: button('disable', 'Ajukan penonaktifan'),
    archived: button('restore', 'Pulihkan'),
  };
  const details = fieldsFor(kind, item.providerType)
    .filter(([key]) => key !== 'number')
    .map(([key, label]) => `<dt>${label}</dt><dd>${esc(item[key])}</dd>`)
    .join('');
  return `<article class="tc-regional-record"><div class="tc-member-heading"><strong>${esc(item.name)}${item.providerType ? ' · ' + providers[item.providerType] : ''}</strong><span class="tc-badge tc-badge--${statusTones[status] || 'info'}">${labels[status]}</span></div>
 <p>${esc(kind === 'payment' ? connectionLabel(item) : item.sender)}</p>
 ${status === 'checked' || status === 'active' ? '<small>Aktivasi dan penonaktifan memerlukan persetujuan Administrator. <a href="index.html?view=2">Lihat pengajuan</a></small>' : ''}
 ${item.evidence ? `<p>${esc(item.evidence.reference)} · ${esc(item.evidence.reason || 'Bukti cocok')}</p>` : ''}
 <details><summary>Detail konfigurasi</summary><dl class="tc-account-summary">${details}</dl></details>
 ${
   status === 'linking'
     ? pairing(item, cluster)
     : status === 'pending'
       ? evidence(item, cluster)
       : form(
           kind,
           item,
           '<div class="tc-regional-actions">' +
             (actions[status] || '') +
             (item.linked && status !== 'active' ? button('disconnect', 'Putuskan koneksi') : '') +
             (editable
               ? '<a href="' +
                 url(kind) +
                 '&edit=' +
                 encodeURIComponent(item.id) +
                 '">Ubah</a>' +
                 button(
                   'archive',
                   'Arsipkan',
                   `data-confirm-prompt="${esc('Arsipkan konfigurasi ' + item.name + '?')}"`,
                 )
               : '') +
             '</div>',
         )
 }</article>`;
}

export function connectionPanel(
  { state, cluster, tab },
  kind,
  assetsPrefix = resolveAssetsPrefix(),
) {
  const entries = state.connections.filter(entry => entry.kind === kind);
  const title = connectionTypes[kind].title;
  const edit = new URLSearchParams(location.search).get('edit');
  const selected = entries.find(
    entry =>
      !entry.linked &&
      entry.id === edit &&
      ['draft', 'checked', 'failed', 'setup'].includes(entry.status),
  );
  const editing = tab && (edit === 'new' || selected);
  if (!tab) {
    const live = entries.find(entry => entry.status === 'active');
    const pending = entries.filter(entry => entry.status === 'pending').length;
    return `<section class="tc-work-tile"><div class="tc-member-heading"><h2>${title}</h2><a href="${url(kind)}">Kelola →</a></div><p>${live ? esc(connectionLabel(live)) : 'Belum ada konfigurasi aktif.'}</p>${pending ? '<strong>' + pending + ' menunggu hasil pemeriksaan</strong>' : ''}</section>`;
  }
  const provider =
    kind === 'WhatsApp'
      ? new URLSearchParams(location.search).get('provider') || selected?.providerType
      : null;
  if (kind === 'WhatsApp' && editing && !Object.hasOwn(providers, provider)) {
    return (
      '<section class="tc-work-tile"><div class="tc-member-heading"><h2>Pilih jenis klien WhatsApp</h2></div>' +
      providerChoice(edit, assetsPrefix) +
      '</section>'
    );
  }
  const contact = kind === 'Email' ? state.profile.email : state.profile.phone;
  const notice =
    kind === 'payment'
      ? 'Simulasi · Gunakan data contoh. Tidak ada transaksi nyata.'
      : 'Simulasi · Gunakan data contoh. Tidak ada koneksi atau pengiriman pesan nyata. ' +
        (contact
          ? 'Penerima uji di <a href="profile.html?view=1">Profil</a> · ' + esc(contact)
          : '<a href="profile.html?view=1">Isi ' +
            (kind === 'Email' ? 'email' : 'nomor WhatsApp') +
            ' koordinator di Profil</a> sebelum uji pengiriman.');
  const help =
    kind === 'payment'
      ? 'Nama pemilik harus sesuai dengan laporan bank/dompet penyedia. Hanya empat angka terakhir nomor tujuan yang disimpan di peramban.'
      : 'Gunakan referensi brankas pusat data seperti vault/layanan. Jangan pernah menyimpan kata sandi atau token mentah di peramban.';
  const heading = selected
    ? 'Ubah konfigurasi'
    : 'Daftarkan ' + title[0].toLowerCase() + title.slice(1);
  return `<section class="tc-work-tile"><div class="tc-member-heading"><h2>${editing ? heading : title}</h2>${editing ? '' : '<a class="tc-button tc-button--outline" href="' + url(kind) + '&edit=new">Tambah</a>'}</div>
 <div class="tc-regional-instructions"><p>${notice}</p></div>
 ${editing ? '<p>' + help + '</p>' + editor(kind, selected, provider) : entries.map(item => record(item, cluster)).join('') || '<p>Belum ada konfigurasi untuk klaster ' + esc(cluster) + '.</p>'}</section>`;
}

export function deliveryPanel(state) {
  const names = {
    queued: 'Menunggu hasil',
    temporary: 'Gangguan sementara',
    failed: 'Ditolak penyedia',
    accepted: 'Diterima server',
    delivered: 'Terkirim ke tujuan',
    cancelled: 'Dibatalkan',
  };
  const tones = {
    queued: 'info',
    temporary: 'warning',
    failed: 'danger',
    accepted: 'success',
    delivered: 'success',
    cancelled: 'neutral',
  };
  const rows = state.outbox.map(job => {
    const options =
      job.channel === 'Email'
        ? [
            ['250', '250 · Server SMTP menerima'],
            ['451', '451 · Gangguan sementara (coba lagi)'],
            ['550', '550 · Alamat ditolak permanen'],
          ]
        : [
            ['delivered', 'Terkirim ke nomor penerima'],
            ['timeout', 'Gangguan sementara (coba lagi)'],
            ['rejected', 'Ditolak templat / nomor tidak terdaftar'],
          ];
    const retry = job.status === 'temporary' && job.attempt < MAX_OUTBOX_ATTEMPTS;
    const resultId =
      'outbox-result-' +
      String(job.id)
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-');
    const input =
      job.status === 'queued'
        ? searchSelect({
            id: resultId,
            label: 'Hasil dari penyedia',
            placeholder: 'Pilih hasil',
            choiceOnly: true,
            select:
              `<select id="${resultId}" name="result" class="tc-select" required><option value="">Pilih hasil</option>` +
              options
                .map(([key, title]) => '<option value="' + key + '">' + title + '</option>')
                .join('') +
              '</select>',
          })
        : '';
    const id = `<input type="hidden" name="delivery" value="${esc(job.id)}"><input type="hidden" name="status" value="${job.status}"><input type="hidden" name="attempt" value="${job.attempt}">`;
    const allowed =
      state.alerts.includes(job.topic + job.channel) &&
      job.recipient === (job.channel === 'Email' ? state.profile.email : state.profile.phone);
    const request = encodeURIComponent(
      JSON.stringify(
        {
          id: job.id,
          connection: job.connection,
          provider: job.provider,
          template: job.template,
          phoneId: job.phoneId,
          client: job.client,
          recipient: job.recipient,
          sender: job.sender,
          subject: job.subject,
          message: job.message,
          attempt: job.attempt,
        },
        null,
        2,
      ),
    );
    return `<article class="tc-regional-record"><div class="tc-member-heading"><strong>${job.channel} · ${esc(job.subject)}</strong><span class="tc-badge tc-badge--${tones[job.status] || 'info'}">${names[job.status]}</span></div><p>${esc(job.recipient)} · Percobaan ${job.attempt} dari ${MAX_OUTBOX_ATTEMPTS}${job.reference ? ' · ' + esc(job.reference) : ''}</p>
 ${
   job.closed
     ? ''
     : `<p>${esc(job.message)}</p>${!allowed ? '<small class="tc-field-error">Langganan atau kontak penerima telah berubah — pengiriman ditahan sampai izin diperbarui.</small>' : ''}${allowed && input ? `<a href="data:application/json,${request}" download="delivery-${esc(job.id)}.json">Unduh permintaan JSON ↓</a><form class="tc-account-form" data-action="delivery">${id}<div class="tc-regional-fields">${input}<label>ID log pengiriman<input required name="reference" maxlength="90" placeholder="msg-001"></label></div><button class="tc-button tc-button--primary">Catat hasil</button></form>` : ''}
 ${allowed && retry ? `<form data-action="delivery">${id}<button class="tc-button tc-button--outline" name="result" value="retry">Antrekan ulang (percobaan ${job.attempt + 1})</button></form>` : ''}
 <details><summary>Batalkan pengiriman</summary><form class="tc-account-form" data-action="delivery">${id}<label>Alasan pembatalan<input required name="reference" maxlength="120"></label><button class="tc-button tc-button--outline" name="result" value="cancel">Konfirmasi pembatalan</button></form></details>`
 }</article>`;
  });
  return (
    '<section class="tc-work-tile"><div class="tc-member-heading"><h2>Antrean pengiriman (Transactional Outbox)</h2></div>' +
    '<p>Simulasikan hasil pengiriman WhatsApp atau email untuk setiap pesan dalam antrean wilayah. Tidak ada pesan yang dikirim.</p>' +
    (rows.join('') || '<p>Belum ada pesan dalam antrean pengiriman.</p>') +
    '</section>'
  );
}

export function statementFields(statement, expectedDue = 0) {
  return `<div class="tc-regional-fields">
 <label>Referensi mutasi unik<input name="reference" required maxlength="60" placeholder="MUT-BCA-20261230-01"></label>
 <label>Tanggal dana masuk (WIB)<input name="date" type="date" required></label>
 <label>Dana bersih diterima (Rp)<input name="amount" inputmode="numeric" pattern="[0-9]+" required value="${expectedDue > 0 ? expectedDue : ''}"></label>
 <label>Potongan MDR / biaya penyedia (Rp)<input name="fee" inputmode="numeric" pattern="[0-9]+" required value="0"></label>${digits}</div>
 ${expectedDue > 0 ? `<small>Tagihan pelanggan ${formatRupiah(expectedDue)}: pastikan Dana bersih + Biaya penyedia = ${formatRupiah(expectedDue)}.</small>` : ''}
 ${statement && !statement.matched ? '<p class="tc-field-error" role="alert">' + esc(statement.reference + ' · ' + statement.reason) + '</p>' : ''}`;
}
