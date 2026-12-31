import { payoutProviders } from '../js/components/agent-settings.js';
import { escapeHtml, renderBreadcrumbs, resolveRelativePaths } from '../ssr/format.mjs';
import { availabilityMark } from '../ssr/availability-mark.mjs';
import { regionField } from '../ssr/region-field.mjs';
import { destinations, workProfileFile, workSections } from './agent-sections.mjs';
import { email, field } from './components.mjs';
import { photoEditor, photoField } from './photo.mjs';

const phone = () => field('mobile', 'Nomor ponsel', { type: 'tel', fill: 'tel' });
export const contactFields =
  field('full-name', 'Nama lengkap', { fill: 'name', attrs: 'maxlength="80"' }) + email() + phone();
function locationFields(work) {
  return (
    regionField({ label: work ? 'Wilayah layanan' : 'Kabupaten atau kota' }) +
    field('province', 'Provinsi', { fill: 'address-level1' }) +
    field('district', 'Kecamatan', { fill: 'address-level3' }) +
    field('postal', 'Kode pos', {
      fill: 'postal-code',
      attrs: 'inputmode="numeric" maxlength="5"',
    }) +
    field('street', work ? 'Alamat lengkap basis Agen' : 'Alamat lengkap', {
      fill: 'street-address',
      rows: 3,
      attrs: 'maxlength="180" placeholder="Jalan, nomor rumah, RT/RW, patokan lokasi"',
    })
  );
}
export const deliveryFields =
  field('recipient', 'Nama penerima', { fill: 'name' }) +
  phone() +
  locationFields(false) +
  '<label class="tc-account-check"><input type="checkbox" id="primary">Jadikan alamat utama</label>';
export const addressBook = (
  prefix = '',
) => `<section class="tc-address-book" data-address-book data-prefix="${prefix}">
 <div class="tc-account-between"><h2>${prefix ? 'Alamat tersimpan' : 'Alamat pengiriman'}</h2><a class="tc-button tc-button--outline" href="${prefix}add-address.html">+ Tambah alamat</a></div>
 <p class="tc-account-note">Alamat utama dipilih otomatis saat checkout.</p>
 <label class="tc-book-search" hidden>Cari alamat<input type="search" placeholder="Nama penerima, jalan, atau kota"></label>
 <div data-address-list></div><p role="status"></p></section>`;
const region = locationFields(true);
const icon = name =>
  `<img class="tc-icon" width="18" height="18" alt="" src="../../assets/images/icons/${name}.svg">`;
function edit(key, fields, save, back, submitIcon = 'arrow') {
  return `<form class="tc-account-form" data-account-form data-profile-form="${key}" action="${back}.html">
 ${fields}<p role="alert" hidden></p><div class="tc-account-actions">
 <a class="tc-button tc-button--outline" href="${back}.html">Batal</a>
 <button type="submit" class="tc-button tc-button--primary">${icon(submitIcon)}<span>${save}</span></button></div></form>`;
}
const book = 'agen-addresses';
const availabilityCard = `<section class="tc-agent-availability" aria-labelledby="inspection-availability-heading">
 <div>
  <h2 id="inspection-availability-heading">Penerimaan jasa inspeksi</h2>
  <p id="inspection-availability-note" data-availability-note>Atur penerimaan tugas inspeksi baru.</p>
  <span class="tc-badge" data-availability-badge></span>
 </div>
 <button type="button" class="tc-availability-toggle tc-availability-action" data-toggle-availability data-mode="paused" aria-pressed="false" aria-labelledby="inspection-availability-heading" aria-describedby="inspection-availability-note" hidden>
  ${availabilityMark}
 </button>
</section>`;
const overview = role =>
  `<nav class="tc-profile-links" aria-label="Pengaturan ${role === 'mitra' ? 'Mitra' : 'Agen'}">${workSections(
    role,
  )
    .slice(1)
    .map(([slug, label, art]) => {
      const href = workProfileFile(role, slug);
      return `<a href="${href}">${icon(art)}<span><strong>${label}</strong><small data-summary="${slug}"></small></span></a>`;
    })
    .join('')}</nav>`;
const verifyChannelPicker = `<fieldset class="tc-verify-channels">
 <legend>Kirim tautan verifikasi perubahan melalui</legend>
 <label><input type="radio" name="verify-channel" value="email" checked><span><strong>Email terdaftar</strong><small>Tautan dikirim ke email pemilik akun saat ini untuk mencegah pembajakan</small></span></label>
 <label><input type="radio" name="verify-channel" value="whatsapp"><span><strong>WhatsApp terdaftar</strong><small>Tautan dikirim ke nomor WhatsApp pemilik akun saat ini</small></span></label>
</fieldset>`;
const challenge =
  text => `<form class="tc-account-form tc-agent-confirm" data-confirm-settings hidden>
 <h2>${text}</h2><p data-review-setting></p>
 <div class="tc-antitheft-banner" role="note">
  <strong>Jangan bagikan kode verifikasi ini</strong>
  <span>Admin Toko Cece tidak pernah meminta kode OTP/2FA untuk pencairan dana.</span>
 </div>
 ${field('verification-code', 'Kode verifikasi', { fill: 'one-time-code', attrs: 'inputmode="numeric" maxlength="12"', hint: 'Simulasi privat · Gunakan 123456 (atau 246810 jika 2FA aktif). Jangan masukkan kode asli.' })}
 <p role="alert" hidden></p>
 <div class="tc-account-actions"><button type="button" class="tc-button tc-button--outline" data-back-setting>Kembali</button><button type="submit" class="tc-button tc-button--primary">${icon('shield')}<span>Konfirmasi</span></button></div></form>`;
const payout = `<section class="tc-setting" data-payout>
 <div class="tc-setting-row">${icon('payment')}<div><small data-payout-protection>Tujuan aktif · DOKU simulasi</small><h2 data-active-payout></h2><p data-payee></p></div></div>
 <div class="tc-antitheft-banner" role="note">
  <strong>Perlindungan pencairan penghasilan</strong>
  <span>Gunakan rekening atas nama sendiri dan aktifkan 2FA TOTP agar tujuan pencairan tidak dapat dialihkan pihak lain.</span>
 </div>
 <section class="tc-address-book tc-payout-book">
  <div class="tc-account-between">
   <h2>Daftar tujuan pembayaran</h2>
   <button type="button" class="tc-button tc-button--outline" data-open-add-payout>+ Tambah tujuan</button>
  </div>
  <p class="tc-account-note">Semua rekening dan dompet di bawah bersifat fiktif (simulasi). Anda dapat menambah atau menghapus setiap tujuan kapan saja.</p>
  <div class="tc-payout-choices" data-payout-list>
   ${destinations.map(([bank, id], i) => `<article class="tc-payout-item"><div class="tc-account-between"><strong>${bank}</strong>${i === 0 ? '<small class="tc-badge tc-badge--info">Utama</small>' : ''}</div><span>${id}</span></article>`).join('')}
  </div>
  <p data-payout-status role="status"></p>
 </section>
 <form class="tc-account-form tc-agent-confirm" data-add-payout-form hidden>
  <h2>Tambah rekening atau dompet simulasi</h2>
  <div class="tc-field-stack">
   <label for="payout-provider">Penyedia simulasi</label>
   <select class="tc-select" id="payout-provider">
    ${payoutProviders.map(provider => `<option value="${escapeHtml(provider)}">${escapeHtml(provider)}</option>`).join('')}
   </select>
  </div>
  ${field('payout-holder', 'Nama pemilik rekening / dompet', { fill: 'name', attrs: 'maxlength="80"' })}
  <p class="tc-antitheft-mismatch" data-holder-warning hidden>Perhatian: Nama pemilik berbeda dari nama profil Agen terdaftar. Pastikan bukan rekening pihak ketiga.</p>
  ${field('payout-digits', 'Nomor simulasi (otomatis diawali DEMO-)', { attrs: 'inputmode="numeric" maxlength="16" placeholder="Mis. 88991122"' })}
  <label class="tc-account-check"><input type="checkbox" id="payout-primary" checked><span>Jadikan tujuan pencairan utama</span></label>
  <p class="tc-field-error" data-add-payout-error role="alert" hidden></p>
  <div class="tc-account-actions">
   <button type="button" class="tc-button tc-button--outline" data-cancel-add-payout>Batal</button>
   <button type="submit" class="tc-button tc-button--primary">${icon('payment')}<span>Lanjut verifikasi</span></button>
  </div>
 </form>
 ${challenge('Verifikasi perubahan tujuan pembayaran')}
 <a href="payments.html">Lihat penghasilan saya →</a></section>`;
const security = `<section class="tc-setting" data-security>
 <section class="tc-security-card tc-security-posture" data-security-posture>
  <div class="tc-account-between">
   <div><h2>Postur perlindungan akun</h2><small>Lengkapi lapisan keamanan untuk mencegah pembajakan akun</small></div>
   <span class="tc-badge tc-badge--info" data-posture-badge>Memeriksa</span>
  </div>
  <ul class="tc-posture-checks" data-posture-list></ul>
  <div class="tc-setting-row">${icon('user')}<div><small>Email masuk · Semua peran</small><strong data-signin-email></strong><p data-password-status>Perubahan email kontak tidak mengubah cara masuk.</p></div></div>
 </section>
 <div data-totp-host>
  <div class="tc-setting-row">${icon('shield')}<div><h2>Verifikasi dua langkah (2FA)</h2><span class="tc-badge tc-badge--info" data-two-step>Memuat</span><p>Gunakan aplikasi autentikator TOTP 6 digit dan 8 kode pemulihan darurat.</p><input type="hidden" autocomplete="one-time-code"></div></div>
 </div>
 <section class="tc-security-card" data-session-controls>
  <div class="tc-account-between">
   <div><h2>Sesi perangkat &amp; anti-pembajakan</h2><small>Cabut perangkat tidak dikenal atau kunci akun saat darurat</small></div>
   <span class="tc-badge tc-badge--info" data-session-badge>2 sesi tercatat</span>
  </div>
  <ul class="tc-session-list">
   <li><strong>Peramban ini · Ruang kerja Agen</strong><small>Aktif sekarang · Tab pratinjau saat ini</small></li>
   <li data-other-session><strong>Peramban Seluler · Kota Malang</strong><small>Simulasi perangkat kedua · Masuk kemarin</small></li>
  </ul>
  <div class="tc-account-actions">
   <button type="button" class="tc-button tc-button--outline" data-revoke-sessions>Akhiri sesi perangkat lain</button>
   <button type="button" class="tc-button tc-account-danger" data-emergency-lock>${icon('shield')}<span>Kunci darurat akun</span></button>
   <button type="button" class="tc-button tc-button--outline" data-export-account>Unduh data (.json)</button>
  </div>
  <div class="tc-security-alerts">
   <label class="tc-account-check"><input type="checkbox" data-alert-login checked><span>Notifikasi saat ada masuk dari perangkat baru</span></label>
   <label class="tc-account-check"><input type="checkbox" data-alert-payout checked><span>Notifikasi saat tujuan pencairan penghasilan berubah</span></label>
  </div>
  <details class="tc-security-audit" data-security-audit>
   <summary>Log aktivitas keamanan terbaru</summary>
   <ul class="tc-session-list" data-audit-list></ul>
  </details>
  <p class="tc-saved-banner" data-security-feedback role="status" hidden></p>
  <dialog class="tc-dialog" data-lockdown-dialog aria-labelledby="lockdown-dialog-title">
   <div class="tc-dialog-head">
    <h2 id="lockdown-dialog-title">Aktifkan kunci darurat akun?</h2>
    <button type="button" class="tc-close" data-dialog-close aria-label="Tutup dialog">×</button>
   </div>
   <p>Semua sesi perangkat lain akan dicabut, penerimaan tugas baru dijeda otomatis, dan sesi saat ini akan keluar.</p>
   <div class="tc-account-actions">
    <button type="button" class="tc-button tc-button--outline" data-dialog-close>Batal</button>
    <button type="button" class="tc-button tc-account-danger" data-confirm-lockdown>${icon('shield')}<span>Ya, kunci akun sekarang</span></button>
   </div>
  </dialog>
 </section>
 <div data-work-deletion-host></div>
 <div class="tc-account-actions">
  <a class="tc-button tc-button--outline" href="../accounts/user/change-password.html">${icon('shield')}<span>Ubah kata sandi</span></a>
  <a class="tc-button tc-button--outline" href="../accounts/user/security.html">${icon('user')}<span>Keamanan dan privasi akun</span></a>
 </div></section>`;
const agentPages = [
  [
    'profile',
    'Profil Agen',
    'Inspeksi laptop saat COD.',
    'work',
    photoField
      .replace('Foto profil', '<span data-profile-name>Profil Agen</span>')
      .replace('Untuk semua peran', '<span data-profile-email></span>') +
      '<section class="tc-verify-link-panel" data-profile-verification hidden></section>' +
      availabilityCard +
      '<!-- work sections -->' +
      '<details class="tc-edit-agent"><summary>Ubah profil dan kontak</summary>' +
      edit(
        'profile',
        '<h2>Data pribadi</h2><small>Tautan verifikasi dikirim ke Email atau WhatsApp pemilik akun terdaftar saat ini sebelum perubahan diterapkan.</small>' +
          contactFields +
          '<h2>Kontak kerja</h2>' +
          field('work-phone', 'WhatsApp kerja Agen', {
            type: 'tel',
            hint: 'Khusus koordinasi inspeksi laptop COD.',
          }) +
          verifyChannelPicker,
        'Kirim tautan verifikasi',
        'agen-profile',
        'shield',
      ) +
      '</details>' +
      '<section class="tc-role-offer-section" data-role-offer hidden></section>' +
      photoEditor,
  ],
  [
    'region',
    'Wilayah Agen',
    'Wilayah penugasan inspeksi COD.',
    'work',
    '<section class="tc-area-state" data-area-status></section><details class="tc-edit-agent" data-region-edit><summary>Ajukan perubahan wilayah</summary>' +
      edit(
        'region',
        '<p>Wilayah aktif tetap berlaku sampai administrator menyetujui usulan. Jadwal yang sudah dibuat tetap berlaku.</p>' +
          region,
        'Tinjau perubahan',
        'agen-region',
        'pin',
      ) +
      '</details>',
  ],
  [
    'addresses',
    'Alamat pengiriman',
    'Untuk belanja pribadi di semua peran.',
    'shopping',
    addressBook('agen-'),
  ],
  ['payout', 'Tujuan pembayaran', 'Pencairan penghasilan Agen.', 'work', payout],
  ['security', 'Keamanan', 'Akses, autentikator 2FA, dan perlindungan akun.', 'work', security],
  [
    'add-address',
    'Tambah alamat',
    'Simpan alamat baru untuk pesanan pribadi.',
    'shopping',
    edit('add-address', deliveryFields, 'Simpan alamat', book, 'box'),
  ],
  [
    'edit-address',
    'Ubah alamat',
    'Perubahan berlaku untuk pesanan berikutnya.',
    'shopping',
    edit('edit-address', deliveryFields, 'Simpan perubahan', book, 'box'),
  ],
  [
    'remove-address',
    'Hapus alamat?',
    'Alamat dihapus dari kedua dasbor. Pesanan yang sudah dibuat tetap sama.',
    'shopping',
    edit('remove-address', '<p data-remove-info></p>', 'Hapus alamat', book, 'box'),
  ],
];
const storePage = [
  'store',
  'Profil toko',
  'Atur nama dan gambar merek toko yang tampil pada pilihan lokasi inspeksi.',
  'work',
  `<section class="tc-setting" data-store-profile>
  ${photoField
    .replace('data-avatar', 'data-store-avatar')
    .replace('Foto profil', 'Gambar merek toko')
    .replace('Untuk semua peran', '<span data-store-code></span>')
    .replace('Ganti foto', 'Ganti gambar')}
  <form class="tc-account-form" data-store-form>
    ${field('store-brand-name', 'Nama toko', { attrs: 'maxlength="80"' })}
    <p role="status" data-store-feedback></p>
    <button type="submit" class="tc-button tc-button--primary">Simpan nama toko</button>
  </form>
  <p data-store-location></p>
  <a href="mitra-region.html">Kelola wilayah dan alamat toko →</a>
  ${photoEditor.replace('tc-photo-editor"', 'tc-photo-editor" data-store-photo-editor').replaceAll('foto profil', 'gambar merek toko')}
  </section>`,
];

export const agentProfiles = ['agen', 'mitra'].flatMap(role => {
  const label = role === 'mitra' ? 'Mitra' : 'Agen';
  const sections = workSections(role);
  const home = workProfileFile(role);
  const address = workProfileFile(role, 'addresses');
  const entries = role === 'mitra' ? [...agentPages, storePage] : agentPages;
  return entries.map(([key, baseTitle, baseDescription, scene, baseBody]) => {
    const file = workProfileFile(role, key);
    const title = baseTitle.replaceAll('Agen', label);
    const isAddressEdit = ['add-address', 'edit-address', 'remove-address'].includes(key);
    const tab = sections.findIndex(([slug]) => slug === (isAddressEdit ? 'addresses' : key));
    const crumbs = renderBreadcrumbs([
      ['Ringkasan', 'index.html'],
      ...(key === 'profile' ? [] : [[`Profil ${label}`, home]]),
      ...(isAddressEdit ? [['Alamat pengiriman', address]] : []),
      [title],
    ]);
    const quickTabs = isAddressEdit
      ? ''
      : `<nav class="tc-agen-quicktabs" aria-label="Menu cepat Profil ${label}">${sections
          .map(
            ([slug, name, art]) =>
              `<a href="${workProfileFile(role, slug)}"${slug === key ? ' aria-current="page"' : ''}>${icon(art)}<span>${name}</span></a>`,
          )
          .join('')}</nav>`;
    const links =
      key === 'profile'
        ? '<div class="tc-account-between"><a href="../accounts/user/profile-address.html">Profil pembeli →</a><a href="../accounts/roles.html">Kelola peran →</a></div>'
        : `<a class="tc-agent-back" href="${home}">← Profil ${label}</a>`;
    const description =
      role === 'mitra' && key === 'profile'
        ? 'Inspeksi laptop, komponen PC dan aksesori di toko.'
        : baseDescription
            .replace('inspeksi COD', role === 'mitra' ? 'inspeksi di toko' : 'inspeksi COD')
            .replaceAll('Agen', label);
    const body = baseBody
      .replace('<!-- work sections -->', overview(role))
      .replaceAll(/((?:href|action|data-prefix)=")agen-/g, '$1' + role + '-')
      .replaceAll('Agen', label)
      .replace('Alamat lengkap basis Mitra', 'Alamat lengkap toko')
      .replace(
        'Khusus koordinasi inspeksi laptop COD.',
        role === 'mitra'
          ? 'Untuk koordinasi layanan di toko.'
          : 'Khusus koordinasi inspeksi laptop COD.',
      );
    return {
      file,
      title,
      profile: resolveRelativePaths(
        `<section class="tc-member-overview tc-agent-profile" data-agent-profile="${tab}" data-work-profile-role="${role}" data-work-scene="${scene}">
        ${crumbs}
        <header class="tc-image-heading"><span class="tc-work-identity">Toko Cece / ${label}</span><h1>${title}</h1><p>${description}</p></header>
        ${quickTabs.trim()}
        <div class="tc-profile-card">${body}${links}</div></section>`,
        'administrator/' + file,
      ).replace(/[ \t]+$/gm, ''),
    };
  });
});
