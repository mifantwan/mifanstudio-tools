import { enrollmentPages } from './enrollment.mjs';
import { customerOverview } from './orders.mjs';
import { account, page, link, form, field, row } from './components.mjs';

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
    description: 'Kelola wilayah (2–5 sesuai tingkat), tim, pesanan dan pembayaran',
    area: 'Malang Raya',
    details:
      'Kelola kontak kerja, foto profil, dan portofolio 2–5 wilayah melalui dasbor Partner Wilayah dengan peninjauan Administrator.',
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
        `<a class="tc-button tc-button--primary" href="${page(key === 'partner' ? 'partner/index.html' : 'administrator/index.html')}">Dasbor kerja</a>` +
        `<nav class="tc-account-list" aria-label="Pengaturan peran">
      ${key === 'mitra' ? row(page('administrator/mitra-profile.html'), 'user', role.profile, 'Kontak, wilayah, pencairan, dan keamanan') : ''}
      ${row(key === 'mitra' ? page('administrator/mitra-store.html') : page('partner/profile.html'), key === 'mitra' ? 'box' : 'user', key === 'mitra' ? 'Profil toko' : role.profile, key === 'mitra' ? 'Nama dan gambar merek toko' : 'Kontak dan wilayah penugasan')}
      ${key === 'partner' ? row(page('partner/regions.html'), 'pin', 'Portofolio wilayah', 'Kelola 2–5 kota atau kabupaten sesuai tingkat') : ''}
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
  ...enrollmentPages,
  'partner/invitation': [
    'Undangan Partner Wilayah',
    'Periksa penugasan sebelum menerima undangan. Belum diundang? Kamu juga bisa mengajukan diri.',
    `<dl class="tc-account-summary"><dt>Wilayah</dt><dd>Malang Raya</dd><dt>Tugas</dt><dd>Infrastruktur dan titik layanan</dd></dl>
    <a href="${page('company/partnership.html#partner-wilayah')}">Baca ketentuan penugasan →</a>
    <p>Biaya pendaftaran juga berlaku untuk undangan. Admin meninjau data setelah pembayaran dan pengajuan.</p>` +
      link('partner/apply', 'Lanjut ke pendaftaran Partner', 'tc-button tc-button--primary') +
      back,
  ],
  roles: [
    'Ganti peran',
    'Pilih peran yang sudah aktif di akunmu. Kamu tidak perlu masuk lagi.',
    `<nav aria-label="Peran aktif">
    ${row(account('user/index'), 'user', 'Pelanggan', 'Belanja produk dan pesan layanan', { role: 'user', active: true })}
    ${row(page('administrator/index.html'), 'shield', 'Agen', 'Inspeksi COD khusus laptop di lokasi penjual', { role: 'agen' })}
    ${Object.entries(roles)
      .map(([key, role]) =>
        row(
          page(key === 'partner' ? 'partner/index.html' : 'administrator/index.html'),
          role.icon,
          role.label,
          role.description,
          {
            role: key,
          },
        ),
      )
      .join('')}
    ${row(page('administrator/index.html'), 'desktop', 'Administrator', 'Kelola pesanan dan pantau laporan inspeksi', { role: 'administrator' })}
    </nav>${link('user/upgrade', 'Ajukan peran kerja', 'tc-button tc-button--outline')}${back}`,
  ],
  ...workPages('mitra', roles.mitra),
  ...workPages('partner', roles.partner),
};
