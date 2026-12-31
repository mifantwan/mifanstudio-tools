// Decorative modules only. No QR encoder, payment payload or external image request.
function demoQr() {
  let path = '';
  for (let y = 0; y < 29; y++)
    for (let x = 0; x < 29; x++) {
      if ((x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20)) continue;
      if ((x * 17 + y * 19 + x * y * 7 + x * x * 3 + y * y) % 23 < 11)
        path += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
  return `<svg class="tc-demo-qr" viewBox="-3 -3 35 35" role="img" aria-label="Ilustrasi QRIS tanpa data pembayaran">
 <rect x="-3" y="-3" width="35" height="35" fill="white"/>
 <g fill="black" shape-rendering="crispEdges"><path d="${path}"/>
 ${[
   [0, 0],
   [22, 0],
   [0, 22],
 ]
   .map(
     ([x, y]) =>
       `<path transform="translate(${x} ${y})" fill-rule="evenodd" d="M0 0h7v7H0zM1 1h5v5H1zM2 2h3v3H2z"/>`,
   )
   .join('')}</g>
 <rect x="5" y="11" width="19" height="7" rx="1" fill="white"/>
 <text x="14.5" y="16" text-anchor="middle" fill="black" font-size="4.2" font-weight="bold">DEMO</text></svg>`;
}
export function dokuPreview() {
  return `<section class="tc-doku" data-doku aria-label="Simulasi pembayaran DOKU">
 <div class="tc-doku-brand"><strong>DOKU</strong><span>Simulasi</span></div>
 <div aria-live="polite">
 <div data-channel="Transfer bank">
 <small>Virtual Account · Bank Contoh</small>
 <div class="tc-doku-number"><strong data-va>DEMO-0000-1234-5678</strong><button type="button" data-copy-va>Salin</button></div>
 <span>Atas nama Toko Cece Demo</span>
 </div>
 <div data-channel="QRIS" hidden><strong>QRIS · Toko Cece Demo</strong>${demoQr()}<small>Kode contoh ini tidak dapat dipindai.</small></div>
 <div data-channel="Dompet digital" hidden><small>Dompet digital · Toko Cece Demo</small><strong>DOKU Wallet · DEMO-0000</strong><span>Konfirmasi di halaman ini tanpa membuka aplikasi.</span></div>
 </div>
 <small>Pratinjau privat. Jangan transfer uang. Tidak ada koneksi ke DOKU.</small>
 </section>`;
}
