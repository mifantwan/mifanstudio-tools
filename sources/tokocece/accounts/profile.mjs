import { payoutProviders } from '../js/components/agent-settings.js';
import { escapeHtml, renderBreadcrumbs, resolveRelativePaths } from '../ssr/format.mjs';
import { regionField } from '../ssr/region-field.mjs';
import { agentSections, destinations } from './agent-sections.mjs';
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
const availabilityCard = `<section class="tc-setting-row tc-agent-availability" data-agen-availability>
 ${icon('shield')}
 <div>
  <div class="tc-account-between"><strong>Ketersediaan inspeksi COD · AG-104</strong><span class="tc-badge tc-badge--success" data-availability-badge>Siap menerima tugas</span></div>
  <p data-availability-note>Penugasan otomatis wilayah aktif akan menyertakan akun ini untuk jadwal COD laptop baru.</p>
  <div class="tc-account-actions"><button type="button" class="tc-button tc-button--outline" data-toggle-availability>Jeda tugas baru</button></div>
 </div>
</section>`;
const overview = `<nav class="tc-profile-links" aria-label="Pengaturan Agen">${agentSections
  .slice(1)
  .map(([slug, label, art]) => {
    const href = slug === 'upgrade' ? 'account-user-upgrade.html' : `agen-${slug}.html`;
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
  <p class="tc-saved" data-security-feedback role="status" hidden></p>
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
    'inspeksi',
    photoField
      .replace('Foto profil', '<span data-profile-name>Profil Agen</span>')
      .replace('Untuk semua peran', '<span data-profile-email></span>') +
      '<section class="tc-verify-link-panel" data-profile-verification hidden></section>' +
      availabilityCard +
      overview +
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
    'inspeksi',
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
    'store',
    addressBook('agen-'),
  ],
  ['payout', 'Tujuan pembayaran', 'Pencairan penghasilan Agen.', 'store', payout],
  ['security', 'Keamanan', 'Akses, autentikator 2FA, dan perlindungan akun.', 'system', security],
  [
    'add-address',
    'Tambah alamat',
    'Simpan alamat baru untuk pesanan pribadi.',
    'store',
    edit('add-address', deliveryFields, 'Simpan alamat', book, 'box'),
  ],
  [
    'edit-address',
    'Ubah alamat',
    'Perubahan berlaku untuk pesanan berikutnya.',
    'store',
    edit('edit-address', deliveryFields, 'Simpan perubahan', book, 'box'),
  ],
  [
    'remove-address',
    'Hapus alamat?',
    'Alamat dihapus dari kedua dasbor. Pesanan yang sudah dibuat tetap sama.',
    'store',
    edit('remove-address', '<p data-remove-info></p>', 'Hapus alamat', book, 'box'),
  ],
];
export const agentProfiles = agentPages.map(([key, title, description, scene, body], i) => {
  const file = 'agen-' + key + '.html';
  const crumbs =
    i === 0
      ? renderBreadcrumbs([['Ringkasan', 'index.html'], [title]])
      : i < 5
        ? renderBreadcrumbs([
            ['Ringkasan', 'index.html'],
            ['Profil Agen', 'agen-profile.html'],
            [title],
          ])
        : renderBreadcrumbs([
            ['Ringkasan', 'index.html'],
            ['Profil Agen', 'agen-profile.html'],
            ['Alamat pengiriman', 'agen-addresses.html'],
            [title],
          ]);
  const quickTabs =
    i < 5
      ? `<nav class="tc-agen-quicktabs" aria-label="Menu cepat Profil Agen">${agentSections
          .map(([slug, label, art], idx) => {
            const href = slug === 'upgrade' ? 'account-user-upgrade.html' : `agen-${slug}.html`;
            return `<a href="${href}"${idx === i ? ' aria-current="page"' : ''}>${icon(art)}<span>${label}</span></a>`;
          })
          .join('')}</nav>`
      : '';
  const links =
    i === 0
      ? '<div class="tc-account-between"><a href="../accounts/user/profile-address.html">Profil pembeli →</a><a href="../accounts/roles.html">Kelola peran →</a></div>'
      : '<a class="tc-agent-back" href="agen-profile.html">← Profil Agen</a>';
  return {
    file,
    title,
    profile: resolveRelativePaths(
      `<section class="tc-member-overview tc-agent-profile" data-agent-profile="${i < 5 ? i : 2}" data-agen-scene="${scene}">
 ${crumbs}
 ${quickTabs}
 <header class="tc-image-heading"><span class="tc-work-identity">Toko Cece / Agen</span><h1>${title}</h1><p>${description}</p></header>
 <div class="tc-profile-card">${body}${links}</div></section>`,
      'administrator/' + file,
    ),
  };
});
