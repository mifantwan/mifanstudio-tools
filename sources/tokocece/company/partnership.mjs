import { searchSelect } from '../ssr/search-select.mjs';
import { provinces } from '../ssr/region-field.mjs';
import { escapeHtml } from '../ssr/format.mjs';
import { opportunities } from './content.mjs';

const [agent, shop, partner] = opportunities.partnership;

function directory() {
  return `<section class="tc-company-panel tc-regions" aria-labelledby="wilayah">
  <h2 id="wilayah">Cari wilayah kerja</h2>
  <p>Kuota dasar per kabupaten atau kota adalah 5 agen dan 1 mitra toko. Admin memeriksa ketersediaan saat meninjau pengajuan.</p>
  <div class="tc-company-pair">
  ${searchSelect({ id: 'work-province', label: 'Provinsi', placeholder: 'Semua provinsi', select: `<select id="work-province" class="tc-select" data-province><option value="">Semua provinsi</option>${provinces.map(name => `<option>${escapeHtml(name)}</option>`).join('')}</select>` })}
  <label>Kabupaten atau kota<input type="search" data-region-search placeholder="Cari nama wilayah"></label></div>
  <div class="tc-region-count"><output aria-live="polite" data-region-count></output><button type="button" class="tc-company-pick" data-reset-regions hidden>Atur ulang</button></div>
  <div data-regions></div>
  <button type="button" class="tc-company-pick" data-more-regions hidden></button>
  </section>`;
}

export function partnership(form, icon) {
  const roles = [
    [
      'shield',
      agent[0],
      'Periksa khusus laptop saat COD di lokasi penjual, dokumentasikan kondisi unit, dan jelaskan hasilnya kepada pembeli.',
      '70% dari jasa inspeksi',
      agent[1] + ' biaya awal',
      '5 agen',
    ],
    [
      'box',
      shop[0],
      'Periksa laptop, komponen PC dan aksesori di toko. Layani titip beli sesuai persetujuan pelanggan.',
      '70% dari jasa inspeksi dan 50% margin kotor konsinyasi',
      shop[1] + ' biaya awal',
      '1 mitra toko',
    ],
    [
      'pin',
      'Partner Wilayah',
      'Kelola infrastruktur dan titik layanan di beberapa kabupaten atau kota atas penugasan admin.',
      '12% dari jasa inspeksi dan 15% dari margin kotor konsinyasi',
      partner[1] + ' registrasi dasar',
      'Tanpa kuota per kota',
    ],
  ];
  return `<div class="tc-company-services tc-partner-roles" aria-label="Peran kemitraan" role="region" tabindex="0">
  ${roles
    .map(
      ([art, title, text, share, cost, quota], i) => `<section>${icon(art)}<h2>${title}</h2>
  <p>${text}</p><strong>${share}</strong><span>${cost}</span><small>${quota}${i < 2 ? ' per kabupaten atau kota' : ''}</small>
  <a class="tc-button tc-button--primary" data-join-role="${['agen', 'mitra', 'partner'][i]}" href="../pages/accounts/signup.html?role=${['agen', 'mitra', 'partner'][i]}">Daftar sebagai ${title}</a>
  ${i < 2 ? `<button class="tc-company-pick" data-pick="${i}" type="button">Cek wilayah →</button>` : '<a href="#partner-wilayah">Pelajari penugasan →</a>'}</section>`,
    )
    .join('')}</div>
  <div class="tc-company-split tc-partner-guide">
  <section class="tc-company-panel"><h2>Tahapan pengajuan</h2>
  <ol><li>Pilih peran dan wilayah. Masuk dengan akun pembeli atau daftar dengan email.</li>
  <li>Bayar biaya pendaftaran untuk membuka formulir. Dana dititipkan di rekening penampungan selama peninjauan.</li>
  <li>Lengkapi dan kirim formulir. Admin memeriksa dan mencadangkan kuota wilayah.</li>
  <li>Auditor independen memeriksa identitas, lokasi, dan kemampuan operasional.</li>
  <li>Jika disetujui, akses kemitraan diaktifkan. Jika ditolak, biaya awal dikembalikan penuh.</li></ol></section>
  <section class="tc-company-panel" id="ketentuan-peran"><h2>Ketentuan kemitraan</h2>
  <details><summary>Pembagian hasil inspeksi</summary><p>Agen atau mitra toko yang bertugas menerima 70% dari biaya inspeksi. Jika ada partner wilayah, partner menerima 12% dan platform 18%. Tanpa partner, platform menerima 30%.</p></details>
  <details><summary>Margin konsinyasi dan biaya awal</summary><p>Dengan partner wilayah, margin kotor dibagi antara mitra toko (50%), partner (15%), dan platform (35%). Dasar perhitungan adalah margin setelah biaya barang, bukan omzet. Pembagian tanpa partner belum ditetapkan.</p><p>Biaya awal mitra toko tidak mencakup modal stok. Biaya dan kuota dasar dapat disesuaikan admin.</p></details>
  <details id="partner-wilayah"><summary>Penugasan Partner Wilayah</summary><p>Pendaftaran Partner terbuka tanpa undangan. Admin meninjau pengajuan dan menetapkan wilayah kerja. Prioritas diberikan pada wilayah tanpa partner yang masih memiliki kuota agen. Wewenang partner terbatas pada infrastruktur layanan dan tidak mencakup seluruh stok atau transaksi toko.</p><p>Biaya wilayah dan belanja perangkat keras (CapEx) dihitung terpisah dari registrasi. Ketersediaan perangkat dan titik layanan perlu dikonfirmasi.</p></details>
  <small>Jumlah penugasan, penjualan, pendapatan, dan waktu balik modal tidak dijamin.</small>
  <a href="../pages/support/contact.html">Tanyakan ketentuan kemitraan →</a></section></div>
  <div class="tc-company-split tc-partner-application" id="pengajuan">${directory()}${form}</div>`;
}
