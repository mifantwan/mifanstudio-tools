import { dokuPreview } from '../ssr/doku-preview.mjs';
import { opportunities } from '../company/content.mjs';
import { regionField } from '../ssr/region-field.mjs';
import { account, page, link, form, field, consent } from './components.mjs';

const [agent, shop, partner] = opportunities.partnership;
const tracks = {
  agen: {
    title: 'Agen',
    icon: 'shield',
    summary: 'Inspeksi laptop saat COD di lokasi penjual.',
    fee: agent[1],
    fields: [],
  },
  mitra: {
    title: 'Mitra Toko',
    icon: 'box',
    summary:
      'Inspeksi laptop, komponen PC dan aksesori di toko serta titip beli. Setelah disetujui, Mitra menggantikan peran Agen. Pengaturan akun ikut terbawa.',
    fee: shop[1],
    fields: [
      ['store-name', 'Nama toko'],
      ['store-location', 'Alamat toko'],
    ],
  },
  partner: {
    title: 'Partner Wilayah',
    icon: 'pin',
    summary: 'Koordinasi jaringan dan titik layanan di wilayah penugasan.',
    fee: partner[1],
    fields: [['network-plan', 'Rencana pengembangan titik layanan']],
  },
};
const art = key => `<img class="tc-icon" src="../../assets/images/icons/${key}.svg" alt="">`;
export function signupRoles() {
  const choices = {
    user: { title: 'Pelanggan', icon: 'cart', summary: 'Belanja dan pesan layanan.' },
    ...tracks,
  };
  return `<fieldset class="tc-role-choices"><legend>Daftar sebagai</legend>${Object.entries(choices)
    .map(
      ([key, r]) =>
        `<label><input type="radio" name="role" value="${key}" ${key === 'user' ? 'checked' : ''}>${art(r.icon)}<strong>${r.title}</strong><small>${r.summary}</small><b>${r.fee || 'Gratis'}</b></label>`,
    )
    .join('')}</fieldset>
  <p class="tc-account-note" data-signup-info>Semua peran bisa berbelanja dan memesan layanan.</p>`;
}
const back = link('user/index', 'Kembali ke akun', 'tc-account-center');
function application(key, r) {
  const apply = key + '/apply',
    review = key + '/review';
  const summary = `<div class="tc-apply-summary">${art(r.icon)}<div><strong>${r.title}</strong><p>${r.summary}</p></div></div>`;
  const inputs =
    field('applicant', 'Nama lengkap', { fill: 'name', attrs: 'maxlength="80"' }) +
    field('work-phone', 'WhatsApp kerja', {
      type: 'tel',
      fill: 'tel',
      placeholder: '08…',
      attrs: 'maxlength="24"',
    }) +
    regionField({
      id: 'work-area',
      name: 'work-area',
      label: key === 'partner' ? 'Usulan wilayah' : 'Wilayah kerja',
      placeholder: 'Cari kota atau kabupaten',
    }) +
    r.fields
      .map(([id, label]) =>
        field(id, label, { rows: id === 'store-location' ? 3 : 0, attrs: 'maxlength="180"' }),
      )
      .join('') +
    field('experience', 'Pengalaman yang relevan', {
      placeholder:
        key === 'agen' ? 'Contoh, teknisi laptop selama 3 tahun' : 'Ceritakan pengalamanmu',
      attrs: 'maxlength="240"',
    }) +
    consent(
      'confirm-application',
      'Data sudah sesuai. Saya memahami persyaratan dan biaya awal peran ini.',
    ) +
    '<p role="alert" class="tc-field-error" data-apply-error></p>';
  return {
    [apply]: [
      'Pengajuan ' + r.title,
      'Gunakan akun yang sama untuk berbelanja dan bekerja.',
      `<div class="tc-application" data-apply="${key}">${summary}
 <section class="tc-role-payment" data-role-payment data-fee="${r.fee}">
 <h2>Bayar biaya pendaftaran</h2>
 <p>Bayar sekali untuk membuka formulir ${r.title}. Dana ditahan selama peninjauan dan dikembalikan penuh jika pengajuan ditolak.</p>
 <a href="${page('company/partnership.html#ketentuan-peran')}" target="_blank" rel="noopener">Baca ketentuan kemitraan ↗</a>
 <fieldset><legend>Metode pembayaran</legend>
 ${['Transfer bank', 'QRIS', 'Dompet digital'].map((method, i) => `<label><input type="radio" name="payment-method" value="${method}" ${i === 0 ? 'checked' : ''}>${method}</label>`).join('')}
 </fieldset>
 <div class="tc-payment-total"><span>Total pembayaran</span><strong>${r.fee}</strong></div>
 ${dokuPreview()}
 <button type="button" data-pay-role class="tc-button tc-button--primary">${art('payment')}<span>Simulasikan pembayaran ${r.fee}</span></button>
 <p role="alert" data-payment-error hidden></p>
 ${link('user/upgrade', 'Kembali ke pilihan peran', 'tc-account-center')}
 </section>
 <div class="tc-role-paid" hidden data-paid-form><p class="tc-account-note" role="status" data-paid-note></p>
 ${form(review, inputs, 'Kirim pengajuan', { cancel: 'user/upgrade', icon: 'star' })}</div></div>`,
    ],
    [review]: [
      'Status pengajuan ' + r.title,
      'Pesanan dan layanan pribadimu tetap tersedia.',
      `<section class="tc-application" data-review-role="${key}">${summary}
 <strong data-state-label role="status">Belum diajukan</strong>
 <p data-review-copy>Lengkapi data untuk memulai pengajuan.</p><dl class="tc-account-summary" data-review-facts hidden></dl>
 <a data-continue class="tc-button tc-button--primary" href="${account(apply)}">Mulai pengajuan</a>
 ${link('user/upgrade', 'Semua peran', 'tc-button tc-button--outline')}${back}</section>`,
    ],
  };
}
export const enrollmentPages = {
  'user/upgrade': [
    'Tingkatkan peran',
    'Pilih peran kerja tanpa membuat akun baru. Kamu tetap bisa berbelanja dan memesan layanan.',
    `<nav class="tc-apply-options" aria-label="Pilihan peran">
      <a class="tc-account-row" data-apply-option="user" href="${account('user/index')}">${art('user')}<span><strong>Pembeli</strong><small>Belanja produk dan pesan layanan.</small><small data-state-label>Belanja pribadi</small></span><span aria-hidden="true">›</span></a>
      ${Object.entries(tracks)
        .map(
          ([key, r]) =>
            `<a class="tc-account-row" data-apply-option="${key}" href="${account(key + '/apply')}">${art(r.icon)}<span><strong>${r.title}</strong><small>${r.summary}</small><small data-state-label>Biaya awal ${r.fee}</small></span><span aria-hidden="true">›</span></a>`,
        )
        .join('')}</nav>
 <p class="tc-account-note">Bayar biaya pendaftaran untuk membuka formulir. Akses kerja aktif setelah persetujuan admin. Partner Wilayah mengelola 2–5 wilayah sesuai batas tingkat dengan peninjauan admin.</p>
 <a href="${page('company/partnership.html')}">Bandingkan ketentuan kemitraan →</a>
 ${link('roles', 'Ganti peran aktif', 'tc-button tc-button--outline')}${back}`,
  ],
  ...Object.fromEntries(
    Object.entries(tracks).flatMap(([key, r]) => Object.entries(application(key, r))),
  ),
};
