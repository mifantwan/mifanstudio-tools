import { regionField } from '../ssr/region-field.mjs';
import { customerOverview } from './orders.mjs';
import { opportunities } from '../company/content.mjs';
import { account, page, link, form, field, consent, row } from './components.mjs';

const back = link('user/index', 'Kembali ke akun', 'tc-account-center');
const roles = {
  mitra: {
    label: 'Mitra',
    profile: 'Profil mitra',
    title: 'Mitra toko',
    icon: 'shield',
    description: 'Inspeksi di toko dan jasa titip beli',
    area: 'Kota Malang',
    details: 'Perbarui kontak untuk koordinasi inspeksi dan layanan toko.',
    fields: field('work-base', 'Titik layanan', { value: 'Lowokwaru, Kota Malang' }),
    guide: 'company/partnership.html',
  },
  partner: {
    label: 'Partner Wilayah',
    profile: 'Profil partner',
    title: 'Partner Wilayah',
    icon: 'pin',
    description: 'Infrastruktur dan titik layanan',
    area: 'Malang Raya',
    details: 'Wilayah penugasan ditetapkan oleh admin. Hubungi tim untuk perubahan wilayah.',
    fields: field('coordination', 'Lokasi koordinasi', { value: 'Kota Malang' }),
    guide: 'company/partnership.html#partner-wilayah',
  },
};

function workPages(key, role) {
  const home = key + '/index';
  const workDetails = `<dl class="tc-account-summary"><dt>Peran</dt><dd>${role.title}</dd><dt>Wilayah</dt><dd>${role.area}</dd></dl>`;
  return {
    [home]: [
      role.label,
      role.description,
      workDetails +
        `<a class="tc-button tc-button--primary" href="${page('administrator/index.html')}">Dasbor kerja</a>` +
        `<nav class="tc-account-list" aria-label="Pengaturan peran">
      ${row(account(key + '/profile-address'), 'user', role.profile, 'Kontak dan wilayah penugasan')}
      ${row(page(role.guide), 'document', 'Panduan peran', 'Ketentuan dan tanggung jawab')}
      </nav>` +
        customerOverview(),
    ],
    [key + '/profile-address']: [
      role.profile,
      role.details,
      workDetails +
        form(
          home,
          field('work-phone', 'Telepon kerja', {
            type: 'tel',
            fill: 'tel',
            value: '0812 0000 0012',
          }) + role.fields,
          'Simpan perubahan',
          { cancel: home },
        ) +
        link('user/profile-address', 'Kelola profil pribadi', 'tc-account-center'),
    ],
  };
}

export const rolePages = {
  'user/upgrade': [
    'Tingkatkan peran',
    'Tetap gunakan akun yang sama untuk berbelanja dan memesan layanan.',
    `<nav aria-label="Pilihan peran">
    ${row(account('mitra/apply'), 'shield', 'Ajukan peran Mitra', 'Untuk agen pemeriksa dan pemilik toko. Perlu peninjauan admin.')}
    ${row(account('partner/invitation'), 'pin', 'Undangan Partner Wilayah', 'Khusus pemilik undangan dari admin Toko Cece.')}
    </nav>
    <a href="${page('company/partnership.html')}">Bandingkan syarat dan biaya kemitraan →</a>
    ${link('roles', 'Sudah disetujui? Ganti peran', 'tc-button tc-button--outline')}${back}`,
  ],
  'mitra/apply': [
    'Ajukan peran Mitra',
    'Gunakan profil akunmu untuk mengajukan satu jenis kemitraan.',
    form(
      'mitra/review',
      `<fieldset class="tc-account-options"><legend>Jenis kemitraan</legend>
        ${opportunities.partnership.map(([label, fee], i) => `<label class="tc-account-check"><input type="radio" name="jenis" value="${i ? 'toko' : 'agen'}" ${i ? '' : 'checked'}>${label}<small>${fee}</small></label>`).join('')}
      </fieldset>
      <p class="tc-account-note">Biaya awal dasar per peran. <a href="${page('company/partnership.html#pengajuan')}">Cek wilayah dan ketentuan</a>.</p>` +
        regionField({ id: 'work-area', name: 'work-area', placeholder: 'Cari wilayah kerja' }) +
        field('experience', 'Pengalaman yang relevan', {
          placeholder: 'Contoh, teknisi laptop selama 3 tahun',
        }),
      'Ajukan untuk ditinjau',
      { cancel: 'user/upgrade' },
    ),
  ],
  'mitra/review': [
    'Peninjauan peran Mitra',
    'Akses Mitra memerlukan persetujuan admin.',
    `<ol class="tc-account-effects"><li>Tim memeriksa kuota wilayah dan data pengajuan.</li><li>Auditor memeriksa identitas, lokasi, dan kesiapan operasional.</li><li>Setelah disetujui, pilih Mitra di menu Ganti peran.</li></ol>
    <a class="tc-button tc-button--outline" href="${page('support/contact.html')}">Tanyakan status</a>${back}`,
  ],
  'partner/invitation': [
    'Undangan Partner Wilayah',
    'Hanya admin yang dapat menunjuk Partner Wilayah. Periksa rincian penugasan sebelum menerima.',
    `<dl class="tc-account-summary"><dt>Penerima</dt><dd>ayu@example.com</dd><dt>Wilayah</dt><dd>Malang Raya</dd><dt>Tugas</dt><dd>Infrastruktur dan titik layanan</dd></dl>
    <a href="${page('company/partnership.html#partner-wilayah')}">Baca ketentuan penugasan →</a>` +
      form(
        'partner/index',
        consent('accept-role', 'Saya memahami cakupan tugas dan wilayah penugasan.'),
        'Terima undangan',
        { cancel: 'user/upgrade' },
      ),
  ],
  roles: [
    'Ganti peran',
    'Pilih peran yang sudah aktif di akunmu. Kamu tidak perlu masuk lagi.',
    `<nav aria-label="Peran aktif">
    ${row(account('user/index'), 'user', 'Pelanggan', 'Belanja produk dan pesan layanan', { role: 'user', active: true })}
    ${row(page('administrator/index.html'), 'shield', 'Agen', 'Inspeksi COD khusus laptop di lokasi penjual', { role: 'agen' })}
    ${Object.entries(roles)
      .map(([key, role]) =>
        row(page('administrator/index.html'), role.icon, role.label, role.description, {
          role: key,
        }),
      )
      .join('')}
    ${row(page('administrator/index.html'), 'desktop', 'Administrator', 'Kelola pesanan dan pantau laporan inspeksi', { role: 'administrator' })}
    </nav>${back}`,
  ],
  ...workPages('mitra', roles.mitra),
  ...workPages('partner', roles.partner),
};
