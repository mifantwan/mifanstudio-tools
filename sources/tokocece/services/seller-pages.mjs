import { mkdirSync, writeFileSync } from 'node:fs';
import { orderPages } from '../administrator/orders.mjs';
import { applyPageShell, resolveRelativePaths } from '../ssr/format.mjs';
import { isExternalSellerRecord } from './seller-visit.mjs';
function renderVisitMarkup() {
  return `<main id="main-content" class="tc-container tc-services tc-seller-visit" data-seller-visit>
    <div class="tc-seller-visit-missing" data-visit-missing>
      <h1 data-visit-missing-heading>Undangan kunjungan tidak tersedia</h1>
      <p>Gunakan tautan terbaru dari petugas di tab pratinjau yang sama. Jangan berikan PIN, OTP, atau uang.</p>
    </div>
    <div data-pass-content hidden>
    <header class="tc-seller-visit-hero tc-image-heading">
      <div>
        <span class="tc-seller-eyebrow">Pratinjau privat · Verifikasi kunjungan</span>
        <div class="tc-seller-heading-row">
          <h1 data-visit-heading></h1>
          <span class="tc-badge tc-badge--info" data-visit-status></span>
        </div>
        <p data-visit-intro>Cocokkan nama, kode kunjungan, dan jadwal sebelum pemeriksaan. Tidak ada biaya untuk penjual. Jangan berikan PIN, OTP, atau uang.</p>
      </div>
    </header>

    <div class="tc-seller-visit-grid" data-visit-content>
      <section class="tc-seller-card" aria-labelledby="seller-agent-heading">
        <div class="tc-seller-card-head">
          <img class="tc-icon" src="../../assets/images/icons/shield.svg" width="28" height="28" alt="">
          <div>
            <h2 id="seller-agent-heading">Petugas yang ditugaskan</h2>
            <small>Cocokkan identitas petugas saat tiba di lokasi</small>
          </div>
        </div>
        <dl class="tc-seller-facts">
          <div><dt>Petugas atau toko</dt><dd data-visit-agent-name></dd></div>
          <div><dt>Kode &amp; peran</dt><dd data-visit-agent-code></dd></div>
          <div><dt>Wilayah tugas</dt><dd data-visit-agent-area></dd></div>
          <div><dt>Kode pesanan</dt><dd data-visit-order-id></dd></div>
        </dl>
        <p class="tc-seller-note">Minta petugas menunjukkan kode kunjungan. Cocokkan dengan <strong data-visit-code></strong> sebelum pemeriksaan. Jika berbeda, hentikan pertemuan dan hubungi Toko Cece melalui kanal yang sudah kamu kenal. Jangan bagikan PIN atau OTP.</p>
      </section>

      <section class="tc-seller-card" aria-labelledby="seller-schedule-heading">
        <div class="tc-seller-card-head">
          <img class="tc-icon" src="../../assets/images/icons/pin.svg" width="28" height="28" alt="">
          <div>
            <h2 id="seller-schedule-heading">Jadwal &amp; Rincian Pertemuan</h2>
            <small>Waktu dalam Waktu Indonesia Barat (WIB)</small>
          </div>
        </div>
        <dl class="tc-seller-facts">
          <div><dt>Jadwal pertemuan</dt><dd data-visit-schedule></dd></div>
          <div><dt>Lokasi pertemuan</dt><dd data-visit-location></dd></div>
          <div><dt>Perangkat</dt><dd data-visit-device></dd></div>
          <div><dt>Penjual</dt><dd data-visit-seller></dd></div>
          <div><dt>Biaya jasa Toko Cece</dt><dd>Ditanggung pemesan (penjual bebas potongan)</dd></div>
        </dl>
        <div data-seller-response hidden>
          <h3>Konfirmasi kunjungan toko</h3>
          <p data-response-status role="status"></p>
          <div class="tc-seller-actions">
            <button class="tc-button tc-button--primary" type="button" data-reply="confirmed">Saya akan datang</button>
            <button class="tc-button tc-button--outline" type="button" data-reply="contact">Minta dihubungi Mitra</button>
          </div>
          <small>Simulasi privat · Balasan muncul di dasbor Mitra dan pelacakan pembeli.</small>
        </div>
        <div class="tc-seller-actions">
          <button type="button" class="tc-button tc-button--outline" data-copy-visit>Salin info kunjungan</button>
          <a class="tc-button tc-button--outline" data-visit-support href="../pages/support/contact.html">Bantuan Toko Cece →</a>
        </div>
        <output role="status" data-visit-feedback></output>
      </section>
    </div>

    <section class="tc-seller-guide" aria-labelledby="seller-guide-heading">
      <h2 id="seller-guide-heading">Yang perlu diketahui penjual di luar platform</h2>
      <ol class="tc-seller-steps">
        <li>
          <strong>Tanpa akun &amp; tanpa biaya platform</strong>
          <p>Kamu tidak perlu mendaftar akun Toko Cece dan tidak dikenakan biaya atau komisi. Seluruh biaya jasa pemeriksaan/pencarian sudah ditanggung oleh pemesan.</p>
        </li>
        <li>
          <strong>Pemeriksaan fungsi tanpa membongkar perangkat</strong>
          <p>Bawa perangkat dan kelengkapannya. Petugas akan memeriksa fungsi sesuai jenis perangkat tanpa membuka segel atau casing.</p>
        </li>
        <li>
          <strong>Transaksi harga perangkat tetap sesuai kesepakatan</strong>
          <p>Toko Cece menyampaikan laporan hasil pengecekan kepada pemesan. Pembayaran harga unit diselesaikan sesuai kesepakatan transaksi setelah hasil pemeriksaan ditinjau.</p>
        </li>
      </ol>
    </section>
    </div>
  </main>\n`;
}

export function writeSellerPages({ start, pages, guide, read }) {
  const dir = new URL('services/penjual/', pages);
  mkdirSync(dir, { recursive: true });

  const externalOrders = orderPages.filter(({ record }) => isExternalSellerRecord(record));
  const sessionFile = 'services/penjual/pesanan.html';
  const sessionCrumbs = [
    ['Beranda', 'index.html'],
    ['Layanan', 'services/index.html'],
    ['Info Kunjungan & Jadwal Penjual'],
  ];
  const sessionShell = applyPageShell(start, {
    bodyClass: 'tc-page-services tc-page-seller-visit',
    file: sessionFile,
    privatePage: true,
    title: 'Info Kunjungan & Jadwal untuk Penjual · Toko Cece',
    description:
      'Halaman khusus bagi penjual COD dan Titip Cari di luar platform Toko Cece untuk melihat identitas agen pemeriksa dan jadwal pertemuan.',
    robots: 'noindex, nofollow',
    breadcrumbs: sessionCrumbs,
  });
  const sessionHtml = resolveRelativePaths(
    sessionShell
      .replace(
        /(<body[^>]*>)[\s\S]*$/,
        '$1\n  <a class="tc-skip-link" href="#main-content">Lewati ke konten utama</a>\n  <header class="tc-container tc-visit-brand">Toko Cece · Verifikasi kunjungan</header>',
      )
      .replace('</head>', '<meta name="referrer" content="no-referrer"></head>') +
      renderVisitMarkup() +
      '</body></html>',
    sessionFile,
  );
  for (const file of ['pesanan', ...externalOrders.map(({ record }) => record.id.toLowerCase())])
    writeFileSync(new URL(file + '.html', dir), sessionHtml);

  if (guide && read) {
    const doc = read(guide).replace(/\s*<li data-seller-guide>[\s\S]*?<\/li>/g, '');
    const sampleLinks = [['pages/services/penjual/pesanan.html', 'Undangan penjual · tanpa akses']]
      .map(
        ([href, label]) =>
          `          <li data-seller-guide><a href="${href}" target="_blank" rel="noopener">${label} <span>↗</span></a></li>`,
      )
      .join('\n');
    writeFileSync(
      guide,
      doc.replace(
        /(<a href="pages\/services\/rakit-pc\.html"[^>]*>Rakit PC <span>↗<\/span><\/a><\/li>)/,
        `$1\n${sampleLinks}`,
      ),
    );
  }
}
