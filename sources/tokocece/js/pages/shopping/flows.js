import { mountBuyerReviews } from '../../components/buyer-review.js';
import { addresses, contact as sharedContact } from '../../components/shared-profile.js';
import { bindSearchSelect } from '../../components/search-select.js';
import { mountProof, proofFor } from '../../components/payment-proof.js';
import { bindDokuPreview } from '../../components/doku-preview.js';
import { showDetails } from '../../components/details.js';
import { orderStatus, renderProgress } from './progress.js';
import { currentRole, personalPath } from '../../components/account-view.js';
import { formatRupiah as money } from '../../components/amount.js';
import { cartStore, directStore, updateCart } from '../../components/cart-state.js';
import { bindCartLineActions, renderCartList } from '../../components/cart-view.js';
import { copyText } from '../../components/clipboard.js';
import {
  addressFieldError,
  addressKeys,
  destination,
  estimate,
} from '../../components/destination.js';
import { bindValidation, feedback } from '../../components/feedback.js';
import { contactError, guestContact, guestKey } from '../../components/guest.js';
import { readOrders, findBuyerOrder, canCancel } from '../../components/order-store.js';
import { renderSellerLinkCard, resolveVisitForSessionOrder } from '../../components/seller-link.js';
import {
  GIFT_CARD_CODE,
  externalPurchase,
  giftInUse,
  checkoutDraft,
  demoOrder,
  resolveFlowRoute,
  shipsPhysical,
} from './state.js';
import { placeOrder, renderFlowTotals, renderReceiptDetails, showFlowError } from './summary.js';

export function bindCartFlow({ page, root, doc, progress, on, signal }) {
  const fullList = page.querySelector('[data-full-cart]');
  const hint = page.querySelector('[data-cart-hint]');
  const nextButton = page.querySelector('[data-cart-next]');
  let items = cartStore.read();

  function sync(nextItems = cartStore.read()) {
    items = nextItems;
    const { discount, eligible, threshold, reward } = renderFlowTotals(page, progress, { items });
    if (fullList) renderCartList(fullList, items);
    if (hint) {
      hint.textContent = !eligible
        ? ''
        : discount
          ? 'Diskon produk ' + money(discount) + ' diterapkan'
          : 'Tambah produk senilai ' +
            money(threshold - eligible) +
            ' untuk diskon ' +
            money(reward);
    }
    nextButton.disabled = !items.length;
  }

  if (fullList) {
    bindCartLineActions(
      fullList,
      () => items,
      updated => updateCart(updated, root),
      signal,
    );
  }
  on(doc, 'tc:cart-updated', event => sync(event.detail));
  on(nextButton, 'click', () =>
    location.assign(nextButton.dataset.route || resolveFlowRoute(page, 'checkout')),
  );
  sync(items);
  return () => sync();
}

export function bindCheckoutFlow({ page, root, doc, progress, on, signal }) {
  const form = page.querySelector('#checkout');
  const fields = form.elements;
  const direct = new URLSearchParams(location.search).get('buy') === 'now';
  const source = direct ? directStore : cartStore;
  const saved = checkoutDraft.read();
  if (direct) {
    const back = page.querySelector('.tc-flow-summary .tc-flow-link');
    back.textContent = 'Kembali ke produk';
    const slug = source.read()[0]?.slug;
    back.href = slug ? 'products/' + encodeURIComponent(slug) + '.html' : 'collection/index.html';
  }
  const savedAddresses = currentRole() ? addresses() : [];
  if (currentRole()) {
    const profile = sharedContact();
    const primary = savedAddresses[0];
    fields.recipient.value = primary?.recipient || profile['full-name'];
    fields.contact.value = profile['account-email'];
    if (primary) {
      fields.shippingPhone.value = primary.mobile || '';
      for (const key of addressKeys) fields[key].value = primary[key];
    }
  }
  const inspection = direct && source.read()[0];
  if (inspection?.booking) {
    const back = page.querySelector('.tc-flow-summary .tc-flow-link');
    back.textContent = 'Kembali ke formulir';
    back.href = 'services/inspeksi.html';
    fields.contact.value = inspection.booking.buyer;
    fields.recipient.value = new Map(inspection.rows).get('Pembeli');
  }
  const empty = document.createElement('p');
  empty.textContent = 'Keranjang masih kosong. Tambahkan produk atau layanan terlebih dahulu.';
  const browse = document.createElement('a');
  browse.href = page.dataset.catalogRoute || 'collection/index.html';
  browse.className = 'tc-button tc-button--outline';
  browse.textContent = 'Jelajahi produk';
  form.before(empty, browse);
  signal.addEventListener(
    'abort',
    () => {
      empty.remove();
      browse.remove();
    },
    { once: true },
  );

  if (
    saved &&
    !saved.demo &&
    !!saved.direct === direct &&
    JSON.stringify(saved.items) === JSON.stringify(source.read())
  ) {
    if (['regular', 'express', 'pickup'].includes(saved.shipping)) {
      fields.shipping.value = saved.shipping;
    }
    fields.gift.value = saved.gift ? GIFT_CARD_CODE : '';
    fields.contact.value = guestKey(saved) || '';
    fields.recipient.value = saved.recipient || '';
    if (saved.address) {
      fields.shippingPhone.value = saved.address.mobile || '';
      for (const key of addressKeys) fields[key].value = saved.address[key] || '';
    }
  }

  if (savedAddresses.length) {
    const holder = form.querySelector('[data-address-choice]');
    const select = holder.querySelector('select');
    holder.hidden = false;
    for (const [i, a] of savedAddresses.entries())
      select.add(
        new Option((i ? '' : 'Utama · ') + a.recipient + ' · ' + a.street + ', ' + a.city, a.id),
      );
    select.add(new Option('Alamat lain', 'other'));
    const match = savedAddresses.find(
      a =>
        addressKeys.every(key => fields[key].value === a[key]) &&
        a.recipient === fields.recipient.value,
    );
    select.value = match?.id || 'other';
    bindSearchSelect(select, signal);
    on(select, 'change', () => {
      const a = savedAddresses.find(row => row.id === select.value);
      for (const key of addressKeys) fields[key].value = a?.[key] || '';
      fields.recipient.value = a?.recipient || '';
      fields.shippingPhone.value = a?.mobile || '';
      fields.city.dispatchEvent(new Event('change'));
      render();
    });
    on(form, 'input', e => {
      if (addressKeys.includes(e.target.name) || e.target.name === 'recipient') {
        select.value = 'other';
        select.closest('.tc-search-select').querySelector('input').value = 'Alamat lain';
      }
    });
  }
  const validate = bindValidation(
    form,
    field => {
      if (
        field.name === 'shippingPhone' &&
        field.value.trim() &&
        guestContact(field.value)?.channel !== 'SMS'
      )
        return 'Masukkan nomor ponsel Indonesia yang valid.';
      if (field.name === 'recipient') {
        return /\p{L}/u.test(field.value) && field.value.trim().length >= 2
          ? ''
          : 'Masukkan nama penerima.';
      }
      if (
        field.name === 'contact' &&
        inspection?.booking?.sellerPhone &&
        guestContact(field.value)?.value === inspection.booking.sellerPhone
      )
        return 'Gunakan kontak pembeli yang berbeda dari nomor penjual.';
      if (field.name === 'contact') return contactError(field.value);
      if (addressKeys.includes(field.name)) return addressFieldError(field.name, field.value);
      if (field.name === 'external' && !field.checked) return 'Konfirmasi ketentuan penjual luar.';
      if (field.name === 'gift') {
        const code = field.value.trim().toUpperCase();
        if (code === GIFT_CARD_CODE) {
          if (giftInUse(readOrders())) return 'Kode sudah digunakan pada pesanan lain.';
          if (!source.read().some(line => !line.service && !line.prepaidService && line.price > 0))
            return 'Kartu hadiah hanya berlaku untuk produk.';
        }
        return code && code !== GIFT_CARD_CODE ? 'Periksa kode atau kosongkan kolom ini.' : '';
      }
      return '';
    },
    signal,
    { selector: '[required], [name="gift"], [name="shippingPhone"]' },
  );

  function render(items = source.read()) {
    const physical = shipsPhysical(items);
    const summaryBox = page.querySelector('.tc-flow-summary');
    browse.hidden = empty.hidden = !!items.length;
    form.hidden = !items.length;
    if (summaryBox) summaryBox.hidden = !items.length;
    for (const [selector, hide] of [
      ['[data-delivery]', !physical],
      ['[data-external]', !externalPurchase(items)],
      ['[data-address]', !physical || fields.shipping.value === 'pickup'],
    ]) {
      const group = page.querySelector(selector);
      group.disabled = group.hidden = hide;
      if (hide)
        for (const field of group.querySelectorAll('[aria-invalid="true"]')) feedback(field, '');
    }
    const notify = guestContact(fields.contact.value);
    page.querySelector('[data-notify]').textContent = notify
      ? 'Pembaruan pesanan melalui ' + notify.channel + '.'
      : 'Isi email atau nomor ponsel untuk notifikasi pesanan.';
    const shipping = physical ? fields.shipping.value : 'none';
    const needsAddress = physical && shipping !== 'pickup';
    const address = needsAddress ? destination(fields) : null;
    if (address && fields.shippingPhone.value.trim())
      address.mobile = fields.shippingPhone.value.trim();
    const rates = estimate(address);
    for (const [id, label] of [
      ['regular', 'Reguler'],
      ['express', 'Ekspres'],
    ]) {
      page.querySelector('[value="' + id + '"] + span strong').textContent =
        label + (rates ? ' · ' + money(rates[id]) : '');
    }
    page.querySelector('[data-quote]').textContent = rates
      ? 'Estimasi ongkir ke ' + address.city + ' · ' + money(rates[shipping])
      : 'Lengkapi alamat untuk menghitung ongkir.';
    const code = fields.gift.value.trim().toUpperCase();
    const gift =
      code === GIFT_CARD_CODE &&
      !giftInUse(readOrders()) &&
      items.some(line => !line.service && !line.prepaidService && line.price > 0);
    page.querySelector('[data-gift-note]').textContent = gift
      ? 'Potongan kartu hadiah diterapkan.'
      : '';
    const order = {
      direct,
      items,
      shipping,
      address,
      gift,
      externalConsent: externalPurchase(items) && fields.external.checked,
      recipient: fields.recipient.value.trim(),
      contact: notify?.value,
    };
    const { due } = renderFlowTotals(page, progress, order);
    const proceed = page.querySelector('[data-proceed]');
    proceed.disabled = !items.length;
    proceed.textContent = due ? 'Lanjut ke pembayaran' : 'Konfirmasi pesanan';
    return { order, due };
  }

  on(form, 'input', () => render());
  if (!direct) on(doc, 'tc:cart-updated', e => render(e.detail));
  on(form, 'submit', event => {
    event.preventDefault();
    const { order, due } = render();
    if (!order.items.length || !validate()) return;
    order.reference = Date.now().toString(36);
    if (!checkoutDraft.write(order)) {
      return showFlowError(page, 'Izinkan penyimpanan sesi untuk melanjutkan.');
    }
    if (!due) {
      placeOrder(
        page,
        root,
        progress,
        {
          ...order,
          method: order.gift ? 'Kartu hadiah' : 'Konfirmasi layanan',
        },
        'paid',
      );
    } else {
      location.assign(resolveFlowRoute(page, 'payment'));
    }
  });
  render();
  return () => render();
}

function unavailable(page) {
  const box = page.querySelector('.tc-flow-grid');
  const hint = document.createElement('p');
  hint.textContent = 'Pilih pesanan untuk melihat statusnya.';
  if (page.dataset.flow === 'payment' && !location.search) {
    hint.textContent =
      'Pilih produk atau layanan dan lengkapi checkout untuk melanjutkan pembayaran.';
  }
  const link = document.createElement('a');
  link.href = currentRole() ? personalPath(currentRole()) : 'tracking.html';
  link.textContent = currentRole() ? 'Pesanan dan layanan →' : 'Lacak pesanan →';
  const cart = document.createElement('a');
  cart.href = 'cart.html';
  cart.textContent = 'Buka keranjang →';
  hint.append(document.createElement('br'), link);
  box.replaceChildren(hint, cart);
}

function setCancelLink(page, order) {
  const link = page.querySelector('[data-cancel-order]');
  if (!link) return;
  const draft = !order.id && order.reference;
  link.hidden = !draft && !canCancel(order);
  if (!link.hidden)
    link.href =
      'cancel-order.html?' +
      (draft ? 'draft=' + encodeURIComponent(draft) : 'id=' + encodeURIComponent(order.id));
  else link.removeAttribute('href');
}

function orderRoute(order) {
  const path = {
    paid: 'thank-you',
    cancelled: 'order-cancelled',
    pending: 'payment-pending',
    failed: 'payment-failed',
  }[order.status];
  return path + '.html?id=' + encodeURIComponent(order.id);
}

export function bindCancellationFlow({ page, root, progress, on }) {
  const params = new URLSearchParams(location.search);
  const draft = params.get('draft');
  const id = params.get('id');
  const confirm = page.querySelector('[data-confirm-cancel]');
  const keep = page.querySelector('[data-keep-order]');
  function sync() {
    confirm.disabled = true;
    const order = draft ? checkoutDraft.read() : findBuyerOrder(id);
    if (!order || (draft && draft !== order.reference)) {
      unavailable(page);
      return;
    }
    if (!draft && !canCancel(order)) {
      location.replace(orderRoute(order));
      return;
    }
    const { due } = renderFlowTotals(page, progress, order);
    const first = order.items[0];
    const label =
      first.name + (order.items.length > 1 ? ' + ' + (order.items.length - 1) + ' lainnya' : '');
    showDetails(page.querySelector('[data-receipt]'), [
      ['Nomor pesanan', order.id],
      ['Pesanan', label],
      ['Total', money(due)],
    ]);
    keep.href = draft ? 'payment.html' : orderRoute(order);
    if (order.id)
      page.querySelector('a[href*="support/contact.html"]').href =
        'support/contact.html?order=' + encodeURIComponent(order.id);
    confirm.disabled = false;
    return order;
  }
  on(confirm, 'click', () => {
    const order = sync();
    if (order) placeOrder(page, root, progress, order, 'cancelled');
  });
  sync();
  return sync;
}

export function bindPaymentOutcomeFlow({ page, root, progress, on, signal }) {
  const key = page.dataset.flow;
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const form = page.querySelector('#payment');
  const retry = page.querySelector('a[href$="/payment.html"]');
  const back = page.querySelector('a[href$="/checkout.html"]');
  const order = id
    ? findBuyerOrder(id)
    : key === 'thank-you'
      ? demoOrder
      : key === 'payment'
        ? checkoutDraft.read()
        : null;
  if (!order) {
    unavailable(page);
    return;
  }
  if (form && id && proofFor(id) && order.status === 'pending') {
    location.replace(orderRoute(order));
    return;
  }
  const result = page.querySelector('.tc-result');
  const account = result?.querySelector('[data-account-order]');
  const guest = result?.querySelector('[data-guest-order]');
  const accountLink = tab =>
    personalPath(currentRole(), 'recent', tab) + '?id=' + encodeURIComponent(order.id);
  function sync() {
    if (id) {
      const latest = findBuyerOrder(id);
      if (!latest) return unavailable(page);
      if (key !== 'payment' || !canCancel(latest)) {
        if (!orderRoute(latest).startsWith(key + '.html?')) {
          location.replace(orderRoute(latest));
          return;
        }
      }
      Object.assign(order, latest);
    } else if (!order.demo && checkoutDraft.read()?.reference !== order.reference) {
      return unavailable(page);
    }
    setCancelLink(page, order);
    if (order.id) {
      for (const link of page.querySelectorAll('a[href*="support/contact.html"]')) {
        link.href = 'support/contact.html?order=' + encodeURIComponent(order.id);
      }
    }
    renderFlowTotals(page, progress, order);
    if (!form) {
      renderReceiptDetails(page, order);
      renderSellerLinkCard(
        page.querySelector('[data-seller-handoff]'),
        key === 'order-cancelled' || key === 'payment-failed'
          ? null
          : resolveVisitForSessionOrder(order),
        { pagesPrefix: './', signal },
      );
    }
    if (retry && id) retry.href = 'payment.html?id=' + encodeURIComponent(id);
    if (back && order.direct) back.href = 'checkout.html?buy=now';
    if (back && id && form) {
      back.href = 'payment-' + order.status + '.html?id=' + encodeURIComponent(id);
      back.textContent = 'Kembali ke status pembayaran';
    }
    if (account) {
      const linked = Boolean(currentRole() && order.member);
      account.hidden = !linked;
      if (guest) guest.hidden = linked;
      account
        .querySelectorAll('[data-order-tab]')
        .forEach(a => (a.href = accountLink(a.dataset.orderTab)));
      const state = orderStatus(order);
      const tracking = account.querySelector('[data-order-tab="tracking"]');
      if (state.service && !state.physical) tracking.lastChild.textContent = 'Progres';
      if (linked && key === 'order-cancelled')
        result.querySelector('p').textContent =
          'Pesanan tidak akan diproses. Riwayat pembatalan tersimpan di Pesanan dan layanan.';
      else if (linked)
        result.querySelector('p').textContent =
          key === 'thank-you'
            ? 'Pantau pesanan ini dari akunmu.'
            : key === 'payment-pending'
              ? 'Pesanan diproses setelah pembayaran terverifikasi.'
              : 'Pilih metode pembayaran untuk mencoba lagi.';
    }
    if (guest) guest.href = 'tracking.html?id=' + encodeURIComponent(order.id);
  }
  sync();
  if (form) {
    if (
      order.method &&
      [...form.querySelectorAll('[name="method"]')].some(input => input.value === order.method)
    )
      form.elements.method.value = order.method;
    bindDokuPreview(form, order.method, signal);
    on(form, 'submit', event => {
      event.preventDefault();
      const result = params.get('result');
      const state = result === 'failed' ? 'failed' : 'pending';
      placeOrder(page, root, progress, { ...order, method: form.elements.method.value }, state);
    });
  } else if (key === 'payment-pending') {
    const paidButton = page.querySelector('[data-paid]');
    bindDokuPreview(page, order.method, signal);
    const host = document.createElement('div');
    paidButton.before(host);
    const proof = proofFor(order.id);
    if (proof) {
      result.querySelector('h2').textContent =
        proof.status === 'revise' ? 'Ganti bukti pembayaran' : 'Bukti sedang diperiksa';
      result.querySelector('p').textContent =
        'Jangan bayar ulang. Pantau hasil verifikasi di halaman ini.';
      result.querySelector('[data-doku]').hidden = true;
    }
    mountProof(
      host,
      { key: order.id, type: 'order', amount: money(order.due), method: order.method },
      { block: [paidButton, retry] },
    );
    on(paidButton, 'click', () => placeOrder(page, root, progress, order, 'paid'));
  }
  if (result && order.status === 'paid') mountProof(result, { key: order.id }, { readOnly: true });
  return sync;
}
export function bindTrackingFlow({ page, on, signal }) {
  const form = page.querySelector('#tracking');
  const number = form.elements.number;
  const contactInput = form.elements.contact;
  const params = new URLSearchParams(location.search);
  number.value = params.get('id') || '';
  const validate = bindValidation(
    form,
    field => {
      if (field.name === 'contact') return contactError(field.value);
      return field.value.trim() ? '' : 'Masukkan nomor pesanan.';
    },
    signal,
  );
  on(form, 'input', () => {
    page.querySelector('[data-tracked]').hidden = true;
    page.querySelector('[data-track-hint]').hidden = false;
    page.querySelector('[data-message]').textContent = '';
  });
  function lookup() {
    if (!validate()) return;
    const order = [demoOrder, ...readOrders()].find(
      o =>
        o.id === number.value.trim().toUpperCase() &&
        guestKey(o) &&
        guestKey(o) === guestContact(contactInput.value)?.value,
    );
    page.querySelector('[data-tracked]').hidden = !order;
    page.querySelector('[data-track-hint]').hidden = !!order;
    page.querySelector('[data-message]').textContent = order
      ? ''
      : 'Nomor pesanan atau kontak tidak cocok.';
    if (!order) return;
    renderReceiptDetails(page, order);
    const tracked = page.querySelector('[data-tracked]');
    mountBuyerReviews(tracked, order);
    tracked.querySelector('.tc-proof')?.remove();
    if (order.status !== 'cancelled') mountProof(tracked, { key: order.id }, { readOnly: true });
    renderSellerLinkCard(
      page.querySelector('[data-seller-handoff]'),
      order.status === 'cancelled' ? null : resolveVisitForSessionOrder(order),
      { pagesPrefix: './', signal },
    );
    renderProgress(page.querySelector('[data-guest-progress]'), order);
    const retry = page.querySelector('[data-guest-retry]');
    retry.hidden = !canCancel(order);
    setCancelLink(page, order);
    retry.textContent = order.status === 'failed' ? 'Coba lagi →' : 'Cek pembayaran →';
    retry.href =
      (order.status === 'failed' ? 'payment' : 'payment-pending') +
      '.html?id=' +
      encodeURIComponent(order.id);
  }
  on(form, 'submit', event => {
    event.preventDefault();
    lookup();
  });
  return () => {
    if (!page.querySelector('[data-tracked]').hidden) lookup();
  };
}

export function bindGiftCardFlow({ page, on }) {
  on(page.querySelector('[data-copy]'), 'click', async () => {
    const code = page.querySelector('[data-code]');
    const status = page.querySelector('[role=status]');
    const copied = await copyText(code.value, code);
    status.textContent = '';
    requestAnimationFrame(() => {
      status.textContent = copied ? 'Kode disalin.' : 'Salin kode yang dipilih.';
    });
  });
  return null;
}
