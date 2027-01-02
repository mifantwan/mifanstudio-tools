import { searchSelect } from '../ssr/search-select.mjs';
import { dokuPreview } from '../ssr/doku-preview.mjs';
import { invitation } from '../accounts/invitation.mjs';
import { writeFileSync } from 'node:fs';
import { renderGiftBrand } from '../ssr/brand.mjs';
import { applyPageShell, renderBreadcrumbs } from '../ssr/format.mjs';
import { addressFields, contactField } from './guest.mjs';

const pagesList = {
  cart: [
    'Keranjang belanja',
    'Periksa produk dan layanan di keranjang belanjamu sebelum melanjutkan ke checkout.',
  ],
  checkout: [
    'Checkout',
    'Lengkapi kontak penerima, pilihan pengiriman, dan kode kartu hadiah tanpa membuat akun.',
  ],
  payment: ['Pembayaran', 'Pilih metode pembayaran dan tinjau total pesananmu di Toko Cece.'],
  'payment-pending': [
    'Menunggu pembayaran',
    'Periksa status konfirmasi pembayaran pesananmu di Toko Cece.',
  ],
  'payment-failed': [
    'Pembayaran gagal',
    'Coba lagi dengan metode yang sama atau pilih metode lain.',
  ],
  'cancel-order': [
    'Batalkan pesanan',
    'Periksa pesanan sebelum membatalkan seluruh produk dan layanan.',
  ],
  'order-cancelled': ['Pesanan dibatalkan', 'Lihat riwayat pembatalan pesanan.'],
  'thank-you': [
    'Terima kasih',
    'Pesananmu telah diterima. Simpan nomor pesanan untuk melacak perkembangannya.',
  ],
  tracking: [
    'Lacak pesanan',
    'Lacak perkembangan pesanan Toko Cece menggunakan nomor pesanan dan kontak checkout.',
  ],
  'gift-card': [
    'Kartu hadiah',
    'Lihat saldo dan cara menggunakan kode kartu hadiah Toko Cece saat checkout.',
  ],
};

const link = (slug, label, primary = false) =>
  `<a class="${primary ? 'tc-button tc-button--primary' : 'tc-flow-link'}" href="../pages/${slug}.html">${label}</a>`;
const action = (label, form) =>
  `<button class="tc-button tc-button--primary" data-proceed type="submit" form="${form}">${label}</button>`;
const box = (title, body) => `<section class="tc-flow-box"><h2>${title}</h2>${body}</section>`;
const options = (name, list) =>
  list
    .map(
      ([value, label, detail], i) =>
        `<label class="tc-flow-option"><input type="radio" name="${name}" value="${value}" ${i ? '' : 'checked'}><span><strong>${label}</strong><small>${detail}</small></span></label>`,
    )
    .join('');
const summary = (
  button = '',
  back = '',
) => `<aside class="tc-flow-summary tc-flow-box"><h2>Ringkasan pesanan</h2>
<div data-lines></div><p data-destination hidden></p><dl data-totals></dl><small data-terms></small><p role="alert" data-error hidden></p>
${button}${back}</aside>`;
const split = (left, right) =>
  `<div class="tc-flow-grid"><div class="tc-flow-content">${left}</div>${right}</div>`;
const field = (name, label, placeholder, type = 'text') =>
  `<label>${label}<input name="${name}" type="${type}" required placeholder="${placeholder}" maxlength="120"></label>`;
const giftCode = 'CECE-250';

function cart() {
  return split(
    box(
      'Produk dan layanan',
      `<div class="tc-cart-items" data-full-cart tabindex="-1"></div>
 <p data-cart-hint role="status"></p>
 <div>${link('collection/index', '← Lanjut belanja')}</div>`,
    ) +
      box(
        'Punya kartu hadiah?',
        `<p>Masukkan kode saat checkout untuk melihat potongan saldo.</p>${link('gift-card', 'Buka kartu hadiah →')}`,
      ),
    summary(
      '<button type="button" class="tc-button tc-button--primary" data-cart-next data-route="../pages/checkout.html" disabled>Checkout</button>',
    ),
  );
}

function checkout() {
  return split(
    `<form id="checkout">
 ${box(
   'Kontak penerima',
   ` <div class="tc-flow-fields">${field('recipient', 'Nama lengkap', 'Nama penerima')}${contactField}</div>
 ${link('policies/privacy', 'Cara kami menggunakan data')}
 <small data-guest-hint>Checkout tanpa akun. Kamu bisa mendaftar setelah pesanan diterima.</small>
 <small role="status" data-notify>Pembaruan pesanan melalui email atau SMS sesuai kontak yang kamu isi.</small>`,
 )}
 <fieldset data-delivery><legend>Pengiriman</legend>
 ${options('shipping', [
   ['regular', 'Reguler', 'Estimasi 3–5 hari kerja'],
   ['express', 'Ekspres', 'Estimasi 1–2 hari kerja'],
   [
     'pickup',
     'Ambil di Malang · Gratis',
     'Ambil dalam 72 jam setelah siap. Tunjukkan OTP atau kode QR saat serah terima.',
   ],
 ])}
 ${link('support/pickup', 'Cara mengambil pesanan →')}
 <fieldset data-address><legend>Alamat penerima</legend>
 <div class="tc-flow-fields" data-address-choice hidden>${searchSelect({ id: 'saved-address', label: 'Alamat tersimpan', placeholder: 'Pilih alamat', choiceOnly: true, select: '<select id="saved-address" class="tc-select"></select>' })}
 <label data-shipping-phone>Nomor penerima<input type="tel" name="shippingPhone" autocomplete="shipping tel" maxlength="24" placeholder="08…"></label></div>
 ${addressFields}<small role="status" data-quote>Lengkapi alamat untuk menghitung ongkir.</small>
 </fieldset></fieldset>
 <fieldset data-external hidden disabled><legend>Pembelian dari penjual luar</legend>
 <label class="tc-account-check"><input type="checkbox" name="external" required><span>Saya memahami bahwa pembayaran barang COD atau Titip Cari ke penjual luar tidak dilindungi Toko Cece. Saya hanya akan membayar barang setelah menyetujuinya. Semua biaya jasa dibayar melalui platform.</span></label></fieldset>
 ${box('Kartu hadiah', `<label>Kode voucher <small>Opsional</small><input name="gift" placeholder="Contoh: ${giftCode}" maxlength="32"></label><small>Sekali pakai untuk produk. Sisa saldo hangus. Jasa dan ongkir dibayar terpisah.</small><small data-gift-note role="status"></small>`)}
 </form>`,
    summary(action('Lanjut ke pembayaran', 'checkout'), link('cart', 'Ubah keranjang')),
  );
}

const cancelLink =
  '<a class="tc-flow-link tc-cancel-link" data-cancel-order hidden>Batalkan pesanan</a>';
function cancelOrder() {
  return split(
    box(
      'Batalkan seluruh pesanan?',
      `
 <dl data-receipt></dl>
 <p>Pembatalan berlaku untuk semua item dan tidak bisa diurungkan. Pesanan tetap ada di riwayat.</p>
 <p>Jika saldo sudah terpotong, jangan batalkan pesanan. ${link('support/contact', 'Hubungi tim pembayaran →')}</p>
 <a class="tc-button tc-button--primary" data-keep-order>Kembali ke pembayaran</a>
 <button type="button" class="tc-button tc-cancel-confirm" data-confirm-cancel disabled>Ya, batalkan pesanan</button>`,
    ),
    summary(),
  );
}
function payment() {
  return split(
    `<form id="payment"><fieldset><legend>Metode pembayaran</legend>
 ${options('method', [
   ['Transfer bank', 'Transfer bank (Virtual Account)', 'Nomor rekening contoh.'],
   ['QRIS', 'QRIS', 'Lihat ilustrasi kode QR.'],
   ['Dompet digital', 'Dompet digital', 'Simulasi DOKU Wallet.'],
 ])}
 </fieldset>
 ${dokuPreview()}
 </form>`,
    summary(
      action('Lanjutkan simulasi DOKU', 'payment'),
      link('checkout', 'Ubah checkout') + cancelLink,
    ),
  );
}

function outcome(key) {
  const [art, title, copy, actions] = {
    'payment-pending': [
      'document',
      'Pembayaran belum masuk',
      'Periksa metode dan total, lalu simulasikan pembayaran.',
      `${dokuPreview()}<button type="button" class="tc-button tc-button--primary" data-paid>Simulasikan pembayaran diterima</button>${link('payment', 'Ganti metode pembayaran')}${link('support/contact', 'Saldo terpotong? Hubungi kami →')}`,
    ],
    'payment-failed': [
      'shield',
      'Pembayaran belum berhasil',
      'Coba lagi dengan metode yang sama atau pilih metode lain.',
      link('payment', 'Coba lagi', true) + link('support/contact', 'Butuh bantuan pembayaran? →'),
    ],
    'order-cancelled': [
      'document',
      'Tidak ada tagihan tersisa',
      'Pesanan ini tidak akan diproses. Simpan nomornya untuk melihat riwayat pembatalan.',
      '<a data-guest-order class="tc-button tc-button--outline" href="../pages/tracking.html">Riwayat pesanan</a>' +
        link('collection/index', 'Lanjut belanja'),
    ],
    'thank-you': [
      'box',
      'Pesanan diterima',
      'Simpan nomor ini untuk melacak perkembangan pesananmu.',
      '<a data-guest-order class="tc-button tc-button--primary" href="../pages/tracking.html">Lacak pesanan</a>' +
        link('collection/index', 'Lanjut belanja'),
    ],
  }[key];
  return split(
    `<section class="tc-flow-box tc-result"><img src="../../assets/images/icons/${art}.svg" alt=""><h2>${title}</h2><p>${copy}</p><dl data-receipt></dl><div data-seller-handoff hidden></div>${actions}${key.startsWith('payment-') ? cancelLink : ''}<nav class="tc-order-tabs" aria-label="Informasi pesanan" data-account-order hidden>${['details', 'payment', 'tracking'].map((tab, i) => `<a data-order-tab="${tab}" href="../pages/accounts/user/orders/recent/${tab}.html"><img class="tc-icon" alt="" src="../../assets/images/icons/${['document', 'payment', 'pin'][i]}.svg">${['Detail', 'Pembayaran', 'Lacak'][i]}</a>`).join('')}</nav></section>${key === 'thank-you' ? invitation('orders') : ''}`,
    summary(),
  );
}

function tracking() {
  return split(
    `<form id="tracking" class="tc-flow-box"><h2>Lacak tanpa akun</h2><p>Gunakan nomor pesanan dan kontak yang kamu isi saat checkout.</p>
 <label>Nomor pesanan<input name="number" required placeholder="TC-1024"></label>
 ${contactField}
  <button type="submit" class="tc-button tc-button--primary">Lacak pesanan</button><p role="status" data-message></p>${link('support/orders', 'Ubah atau batalkan pesanan →')}${link('support/delivery', 'Kendala pengiriman →')}${link('support/returns', 'Retur atau tukar barang →')}${link('support/contact', 'Lupa nomor pesanan? Hubungi kami →')}</form>`,
    `<section class="tc-flow-box" aria-live="polite"><h2>Status pesanan</h2><p data-track-hint>Perkembangan pesanan akan muncul di sini.</p><div data-tracked hidden><dl data-receipt></dl><div data-seller-handoff hidden></div><div data-guest-progress></div><a class="tc-flow-link" data-guest-retry hidden>Cek pembayaran →</a>${cancelLink}${invitation('orders')}</div></section>`,
  );
}

function gift() {
  return split(
    `<section class="tc-gift">${renderGiftBrand('../../assets/')}<small>Saldo kartu hadiah</small><strong>Rp 250.000</strong><code>${giftCode}</code></section>`,
    box(
      'Cara menggunakan',
      `<p>Masukkan kode di bagian Kartu hadiah saat checkout. Kode berlaku sekali untuk produk setelah diskon. Sisa saldo hangus. Pembatalan pesanan mengaktifkan kembali kode.</p>
 <label>Kode kartu<input readonly value="${giftCode}" data-code></label><button type="button" class="tc-button" data-copy>Salin kode</button><small role="status"></small>${link('cart', 'Buka keranjang →')}`,
    ),
  );
}

const templates = {
  'cancel-order': cancelOrder,
  cart,
  checkout,
  payment,
  tracking,
  'gift-card': gift,
};

export function shoppingLinks(html, prefix) {
  return html
    .replace(
      /<li>(?:Cek laporan|<a href="[^"]*tracking\.html">Lacak pesanan<\/a>)<\/li>/,
      `<li><a href="${prefix}tracking.html">Lacak pesanan</a></li>`,
    )
    .replace(
      /<li>(?:Pengiriman|<a href="[^"]*gift-card\.html">Kartu hadiah<\/a>)<\/li>/,
      `<li><a href="${prefix}gift-card.html">Kartu hadiah</a></li>`,
    )
    .replace(
      /(?:<button type="button" data-dialog-close>Lanjut belanja<\/button>|<a class="tc-button tc-button--outline" href="[^"]*cart\.html">Buka keranjang<\/a>)/,
      `<a class="tc-button tc-button--outline" href="${prefix}cart.html">Buka keranjang</a>`,
    )
    .replace(
      /<button type="button" class="tc-purchase"(?: data-route="[^"]*")? disabled>Checkout<\/button>/,
      `<button type="button" class="tc-purchase" data-route="${prefix}checkout.html" disabled>Checkout</button>`,
    );
}

export function writeShopping({ start, end, pages, guide, read }) {
  const focusedFlows = new Set([
    'checkout',
    'payment',
    'payment-pending',
    'payment-failed',
    'cancel-order',
    'order-cancelled',
    'thank-you',
  ]);
  const focusedEnd = end.replace(/<section class="tc-brands[\s\S]*?<\/section>\s*/, '');
  const entries = Object.entries(pagesList);
  for (const [key, [title, description]] of entries) {
    const step = key === 'cart' ? 0 : key === 'checkout' ? 1 : 2;
    const stepRoutes = ['cart.html', 'checkout.html', 'payment.html'];
    const steps =
      step === 2 && key !== 'payment'
        ? ''
        : `<nav aria-label="Tahap pembelian"><ol class="tc-flow-steps">${[
            'Keranjang',
            'Checkout',
            'Pembayaran',
          ]
            .map((label, i) => {
              const done = i < step;
              const text = `${done ? '✓ ' : i + 1 + ' · '}${label}`;
              return `<li${i === step ? ' aria-current="step"' : done ? ' data-complete' : ''}>${done ? `<a href="../pages/${stepRoutes[i]}">${text}</a>` : text}</li>`;
            })
            .join('')}</ol></nav>`;
    const crumbs =
      key === 'checkout' || key === 'payment' || key.startsWith('payment-')
        ? renderBreadcrumbs([
            ['Beranda', '../pages/index.html'],
            ['Keranjang belanja', '../pages/cart.html'],
            [title],
          ])
        : renderBreadcrumbs([['Beranda', '../pages/index.html'], [title]]);
    const main = `<main id="main-content" class="tc-flow tc-container" data-flow="${key}" data-catalog-route="../pages/collection/index.html">
  ${crumbs}
  ${steps}<div class="tc-flow-title"><h1>${title}</h1></div>
  ${templates[key] ? templates[key]() : outcome(key)}
  </main>`;
    const publicFlow = key === 'tracking' || key === 'gift-card';
    const crumbItems =
      key === 'checkout' || key === 'payment' || key.startsWith('payment-')
        ? [['Beranda', 'index.html'], ['Keranjang belanja', 'cart.html'], [title]]
        : [['Beranda', 'index.html'], [title]];
    const shell = applyPageShell(start, {
      bodyClass: 'tc-page-shopping',
      file: key + '.html',
      title: title + ' · Toko Cece',
      description,
      robots: publicFlow ? '' : 'noindex, nofollow',
      breadcrumbs: crumbItems,
    });
    const tail = focusedFlows.has(key) ? focusedEnd : end;
    const html = (shell + main + tail).replaceAll('../pages/', './');
    writeFileSync(new URL(key + '.html', pages), html);
  }
  const links = entries
    .map(
      ([key, [title]]) =>
        `<li><a href="pages/${key}.html" target="_blank" rel="noopener">${title} <span>↗</span></a></li>`,
    )
    .join('\n');
  const block = `<article data-shopping><h3>Shopping &amp; Checkout</h3><ul>${links}</ul></article>`;
  const doc = shoppingLinks(read(guide), 'pages/')
    .replace(
      '&lt;button type=&quot;button&quot; data-dialog-close&gt;Lanjut belanja&lt;/button&gt;',
      '&lt;a class=&quot;tc-button tc-button--outline&quot; href=&quot;pages/cart.html&quot;&gt;Buka keranjang&lt;/a&gt;',
    )
    .replace(
      'class=&quot;tc-purchase&quot; disabled&gt;Checkout',
      'class=&quot;tc-purchase&quot; data-route=&quot;pages/checkout.html&quot; disabled&gt;Checkout',
    )
    .replace(/<article data-shopping>[\s\S]*?<\/article>\s*/, '');
  writeFileSync(guide, doc.replace(/<article>\s*<h3>Services<\/h3>/, block + '\n      $&'));
}
