import { escapeHtml as esc } from '../../../ssr/format.mjs';
import { availabilityCard } from '../../../ssr/availability-mark.mjs';
import { searchSelect } from '../../../ssr/search-select.mjs';
import { ID_MOBILE_PATTERN } from '../../../regional/policy.mjs';
import { showPopup } from '../../components/dashboard-popup.js';
import { owner } from '../../components/role-applications.js';
import { mountTotpManager } from '../../components/totp-widget.js';
import {
  revokeOtherSessions,
  securityLogs,
  securityMeta,
  securityPosture,
  twoStep,
} from '../../components/agent-settings.js';
import { storeBrand } from '../../components/store-brand.js';
import { button, form, tile, totals } from './dom.js';

function partnerSecurityTile(work) {
  const email = owner();
  const posture = securityPosture(email);
  const postureChecks = posture.checks
    .map(
      ([label, ok]) =>
        `<li data-ok="${ok}"><span>${ok ? '✓' : '•'}</span><strong>${esc(label)}</strong></li>`,
    )
    .join('');
  return tile(
    'Keamanan akun & autentikasi 2FA',
    `<section class="tc-security-card tc-security-posture">
      <div class="tc-account-between">
        <div>
          <h2>Postur keamanan klaster</h2>
          <small>${esc(email)} · Lindungi verifikasi pembayaran dan pengaturan klaster ${esc(work.cluster)} dengan autentikator TOTP 6 digit. Pengaturan keamanan pribadi berlaku seketika tanpa antrean persetujuan.</small>
        </div>
        <span class="tc-badge tc-badge--${posture.tone}" data-partner-posture-badge>${posture.score}/${posture.total} · ${esc(posture.label)}</span>
      </div>
      <ul class="tc-posture-checks" data-partner-posture-list>${postureChecks}</ul>
    </section>
    <div data-partner-totp></div>
    <section class="tc-security-card" data-partner-sessions>
      <div class="tc-account-between">
        <div>
          <h2>Kontrol sesi &amp; peringatan wajib</h2>
          <small>Cabut perangkat tidak dikenal atau unduh ringkasan konfigurasi klaster</small>
        </div>
        <span class="tc-badge tc-badge--info" data-partner-session-badge>Aktif</span>
      </div>
      <ul class="tc-session-list">
        <li><strong>Peramban ini · Klaster ${esc(work.cluster)}</strong><small>Aktif sekarang · Tab pratinjau Partner Wilayah</small></li>
        <li data-partner-other-session><strong>Peramban Seluler · ${esc(work.areas[0] || 'Wilayah klaster')}</strong><small>Simulasi perangkat kedua · Masuk kemarin</small></li>
      </ul>
      <div class="tc-security-alerts">
        <label class="tc-account-check"><input type="checkbox" data-partner-alert-login><span>Beri tahu saat ada masuk dari perangkat baru</span></label>
        <label class="tc-account-check"><input type="checkbox" data-partner-alert-payout><span>Beri tahu saat tujuan pembayaran berubah</span></label>
      </div>
      <div class="tc-regional-actions">
        <button type="button" class="tc-button tc-button--outline" data-partner-revoke>Akhiri sesi perangkat lain</button>
        <button type="button" class="tc-button tc-button--outline" data-partner-export>Unduh ringkasan klaster (.json)</button>
        ${work.state.profile.direct ? '<a class="tc-button tc-button--outline" href="../administrator/mitra-security.html">Keamanan toko &amp; kunci darurat</a>' : ''}
      </div>
      <p class="tc-regional-status" data-partner-security-status role="status" hidden></p>
      <details class="tc-security-audit">
        <summary>Log audit keamanan sesi</summary>
        <ul class="tc-session-list" data-partner-audit></ul>
      </details>
    </section>`,
  );
}

function governanceTile(work) {
  const { cluster, areas, state, storeCode } = work;
  return tile(
    'Batas wewenang & isolasi klaster',
    `<dl class="tc-account-summary">
      <dt>Peran aktif</dt><dd>Partner Wilayah (${esc(cluster)})</dd>
      <dt>Server utama</dt><dd>Administrator menyetujui koneksi server wilayah.</dd>
      <dt>Pengaturan wilayah</dt><dd><a href="payments.html?view=3">Alamat pembayaran</a> · <a href="notifications.html?view=3">Klien WhatsApp</a> · <a href="notifications.html?view=4">Server email</a></dd>
      <dt>Cakupan wilayah</dt><dd>${esc(areas.join(', ') || 'Belum ada wilayah aktif')} (${totals(areas)})</dd>
      <dt>Mode operasional</dt><dd>${state.profile.direct ? 'Koordinator wilayah + Mitra tunggal (' + esc(storeCode) + ')' : 'Terbatas pada manajemen operasional wilayah penugasan'}</dd>
      <dt>Batas eskalasi peran</dt><dd>Partner Wilayah tidak dapat ditingkatkan menjadi peran Administrator pusat.</dd>
    </dl>
    <div class="tc-regional-actions">
      <a class="tc-button tc-button--outline" href="profile.html?view=3">Keamanan &amp; 2FA</a>
      <a class="tc-button tc-button--outline" href="profile.html?view=2">Penutupan akun</a>
    </div>`,
  );
}

export function profileView(work) {
  const { state, tab, areas, store, storeCode } = work;
  if (tab === 2) return tile('Penutupan akun Partner Wilayah', '<div data-close-partner></div>');
  if (tab === 3) return partnerSecurityTile(work);
  const p = state.profile;
  const resolvedStoreName = storeBrand(storeCode).read().name || p.storeName || store?.name || '';
  const contactTile = tile(
    'Kontak kerja',
    form(
      'profile',
      `<div class="tc-regional-fields">
        <label>Nama koordinator<input required maxlength="80" name="name" value="${esc(p.name)}"></label>
        <label>Email operasional<input type="email" name="email" placeholder="koordinator@contoh.com" value="${esc(p.email)}"></label>
        <label>Nomor WhatsApp kerja<input type="tel" name="phone" pattern="${ID_MOBILE_PATTERN}" placeholder="081234567890" value="${esc(p.phone)}"></label>
      </div>
      <small>Jika alamat email atau nomor WhatsApp diubah, langganan kanal tersebut dinonaktifkan otomatis hingga dikonfirmasi ulang di menu Notifikasi.</small>
      ${button('Ajukan perubahan profil', 'primary')}`,
    ),
  );
  const storeTile = tile(
    'Layanan Mitra saya',
    (p.direct
      ? availabilityCard({
          idPrefix: 'partner-availability',
          gradientId: 'tc-case-partner-profile',
        })
      : '') +
      form(
        'own-mitra',
        `<p>Aktifkan langsung tanpa persetujuan Administrator. Anda hanya dapat menerima tugas di satu wilayah aktif yang dipilih. Gunakan ikon ketersediaan untuk menjeda atau menerima tugas baru.</p>
      <label><input type="checkbox" name="direct" aria-describedby="mitra-mode-note" ${p.direct ? 'checked' : ''}> Beroperasi juga sebagai Mitra tunggal (terima inspeksi toko & titip beli sendiri)</label>
      <small id="mitra-mode-note">${
        p.direct
          ? 'Mode Mitra aktif (' +
            esc(storeCode) +
            '). Untuk menonaktifkan, tuntaskan seluruh pesanan kerja toko dan rekonsiliasi terlebih dahulu.'
          : 'Tanpa opsi ini, wewenang Anda dibatasi ketat pada koordinasi tim, pesanan, dan keuangan di wilayah penugasan.'
      }</small>
      <div data-store-fields class="tc-regional-fields" ${p.direct ? '' : 'hidden'}>
        <label>Nama titik toko Mitra<input name="storeName" maxlength="80" placeholder="Mitra Lowokwaru" value="${esc(resolvedStoreName)}"></label>
        ${searchSelect({
          id: 'partner-store-area',
          label: 'Wilayah toko',
          placeholder: areas[0] || 'Pilih wilayah toko',
          choiceOnly: true,
          select: `<select id="partner-store-area" name="storeArea" class="tc-select">${areas.map(area => `<option value="${esc(area)}" ${area === (p.storeArea || store?.area) ? 'selected' : ''}>${esc(area)}</option>`).join('')}</select>`,
        })}
        <label>Alamat lengkap toko<textarea name="storeAddress" rows="3" maxlength="160" placeholder="Jalan, nomor, kecamatan, dan patokan lokasi">${esc(p.storeAddress || store?.address || '')}</textarea></label>
        ${!areas.length ? '<a href="regions.html?view=2">Daftarkan wilayah aktif terlebih dahulu →</a>' : ''}
      </div>
      <div class="tc-regional-actions">
        ${button('Simpan layanan Mitra', 'primary')}
        ${p.direct ? '<a class="tc-button tc-button--outline" href="index.html#layanan-toko">Buka panel toko →</a>' : ''}
      </div>`,
      ),
  );
  return storeTile + contactTile + governanceTile(work);
}

export function bindPartnerSecurity(view, work, signal) {
  const totpHost = view.querySelector('[data-partner-totp]');
  if (!totpHost) return;
  const email = owner();
  const sessionBox = view.querySelector('[data-partner-sessions]');
  const statusEl = view.querySelector('[data-partner-security-status]');
  const auditEl = view.querySelector('[data-partner-audit]');
  const postureBadge = view.querySelector('[data-partner-posture-badge]');
  const postureList = view.querySelector('[data-partner-posture-list]');
  const sessionBadge = sessionBox?.querySelector('[data-partner-session-badge]');
  const otherSession = sessionBox?.querySelector('[data-partner-other-session]');
  const revokeBtn = sessionBox?.querySelector('[data-partner-revoke]');
  const exportBtn = sessionBox?.querySelector('[data-partner-export]');
  const loginCheck = sessionBox?.querySelector('[data-partner-alert-login]');
  const payoutCheck = sessionBox?.querySelector('[data-partner-alert-payout]');

  function syncSecurity() {
    const meta = securityMeta(email);
    const posture = securityPosture(email);
    if (postureBadge) {
      postureBadge.className = `tc-badge tc-badge--${posture.tone}`;
      postureBadge.textContent = `${posture.score}/${posture.total} · ${posture.label}`;
    }
    if (postureList) {
      postureList.innerHTML = posture.checks
        .map(
          ([label, ok]) =>
            `<li data-ok="${ok}"><span>${ok ? '✓' : '•'}</span><strong>${esc(label)}</strong></li>`,
        )
        .join('');
    }
    const revoked = Boolean(meta.otherSessionsRevokedAt);
    if (otherSession) otherSession.hidden = revoked;
    if (sessionBadge) {
      sessionBadge.className = 'tc-badge tc-badge--' + (revoked ? 'success' : 'info');
      sessionBadge.textContent = revoked ? '1 sesi aktif (tab ini)' : '2 sesi tercatat';
    }
    if (revokeBtn) revokeBtn.hidden = revoked;
    for (const check of [loginCheck, payoutCheck])
      if (check) {
        check.checked = true;
        check.disabled = true;
      }
    if (auditEl) {
      const logs = securityLogs(email);
      auditEl.innerHTML = logs.length
        ? logs
            .map(
              entry =>
                `<li><strong>${esc(entry.action)}</strong><small>${esc(entry.at)}${entry.detail ? ' · ' + esc(entry.detail) : ''}</small></li>`,
            )
            .join('')
        : '<li><strong>Sesi aktif</strong><small>Belum ada perubahan keamanan sensitif pada sesi ini</small></li>';
    }
  }

  mountTotpManager(totpHost, { signal, required: true, onChange: syncSecurity });
  syncSecurity();

  revokeBtn?.addEventListener(
    'click',
    () => {
      if (revokeOtherSessions(email)) {
        syncSecurity();
        if (statusEl) {
          statusEl.textContent = 'Sesi pada perangkat lain telah diakhiri.';
          showPopup(statusEl, { signal });
        }
      }
    },
    { signal },
  );

  exportBtn?.addEventListener(
    'click',
    () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        role: 'partner',
        nonUpgradeableToAdministrator: true,
        cluster: work.cluster,
        areas: work.areas,
        profile: work.state.profile,
        twoFactorEnabled: twoStep(email),
        ledger: work.ledger,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `klaster-${work.cluster.toLowerCase()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      if (statusEl) {
        statusEl.textContent = 'Ringkasan data klaster (.json) siap diunduh.';
        showPopup(statusEl, { signal });
      }
    },
    { signal },
  );
}
