import { amount, formatRupiah } from './amount.js';
import bindCartFeedback from './cart-feedback.js';
import { DEFAULT_DISCOUNT_AMOUNT, calculateCartTotals } from './cart-pricing.js';
import { bindCartLineActions, renderCartList } from './cart-view.js';
import openDialog from './open-dialog.js';
import { cartStore, directStore, updateCart } from './cart-state.js';

const mounted = new WeakSet();

function cardLine(card) {
  const titleNode = card.querySelector('[data-card-title], h3, h4');
  const specNode = card.querySelector('[data-card-spec], small');
  const priceNode = card.querySelector('[data-card-price], .tc-price, strong');
  return {
    name: (card.dataset.cardTitle || titleNode?.textContent || '').trim(),
    spec: (card.dataset.cardSpec || specNode?.textContent || '').trim(),
    price: Number(card.dataset.cardPrice) || amount(priceNode?.textContent || '') || 0,
    quantity: 1,
  };
}

export default function initCart(root = document) {
  const drawer = root.querySelector('#cart-drawer');
  if (!drawer || mounted.has(drawer)) return () => {};
  mounted.add(drawer);

  const doc = root.ownerDocument || root;
  const find = selector => drawer.querySelector(selector);
  const list = find('.tc-cart-items');
  const discountBox = find('.tc-cart-discount');
  const progress = find('progress');
  if (!list || !progress) {
    mounted.delete(drawer);
    return () => {};
  }
  const discountReward = Number(progress.dataset.discount) || DEFAULT_DISCOUNT_AMOUNT;
  const checkout = find('.tc-cart-actions .tc-purchase');
  const note = find('.tc-cart-summary small');
  const triggers = () =>
    root.querySelectorAll('[data-cart-trigger], .cart[aria-controls="cart-drawer"]');
  const controller = new AbortController();
  const { signal } = controller;
  let items = cartStore.read();

  function render() {
    const { eligible, total, discount } = calculateCartTotals(items, progress.max, discountReward);
    const count = items.reduce((n, line) => n + line.quantity, 0);
    find('h2 span').textContent = count + ' item';
    for (const button of triggers()) {
      button.setAttribute('aria-label', 'Keranjang belanja, ' + count + ' item');
      button.dataset.count = count;
    }
    progress.value = Math.min(progress.max, eligible);
    if (discountBox) discountBox.hidden = !eligible;
    const discountLabel = find('.tc-cart-discount label');
    if (discountLabel) {
      discountLabel.textContent = discount
        ? 'Diskon produk ' + formatRupiah(discount) + ' diterapkan'
        : 'Tambah produk senilai ' +
          formatRupiah(progress.max - eligible) +
          ' untuk diskon ' +
          formatRupiah(discountReward);
    }
    renderCartList(list, items);
    find('.tc-cart-summary strong').textContent = formatRupiah(total);
    find('.tc-cart-summary .tc-cart-row span').textContent = discount
      ? 'Total setelah diskon'
      : 'Estimasi total';
    const notes = [];
    if (items.some(line => line.service || line.prepaidService)) {
      notes.push('Layanan dimulai setelah pembayaran terverifikasi.');
    }
    if (items.some(line => line.recurring)) {
      notes.push('Langganan dihitung untuk pengiriman pertama.');
    }
    if (items.some(line => !line.service || line.requiresShipping))
      notes.push('Ongkir dihitung setelah alamat lengkap.');
    note.textContent = notes.join(' ');
    if (checkout) checkout.disabled = !count;
  }

  doc.addEventListener(
    'tc:cart-updated',
    event => {
      items = event.detail;
      render();
    },
    { signal },
  );

  function changed() {
    if (!updateCart(items, root)) note.textContent = 'Keranjang hanya tersedia di halaman ini.';
  }

  function add(detail) {
    // Commit the entire selection once. Individual service requests retain their own details.
    const lines = Array.isArray(detail) ? detail : [detail];
    for (const line of [...lines].reverse()) {
      const match = line.service
        ? -1
        : items.findIndex(
            other =>
              !other.service &&
              line.name === other.name &&
              line.price === other.price &&
              line.spec === other.spec &&
              line.plan === other.plan,
          );
      const previous = match < 0 ? 0 : items.splice(match, 1)[0].quantity;
      items.unshift({ ...line, quantity: line.quantity + previous });
    }
    changed();
  }

  function reveal() {
    if (!drawer.open) openDialog(drawer);
    list.scrollTop = find('.tc-cart-body').scrollTop = 0;
    for (const button of triggers()) {
      button.setAttribute('aria-expanded', 'true');
    }
  }

  const submit = bindCartFeedback(signal);
  root.addEventListener(
    'tc:add-to-cart',
    event => {
      const payload = event.detail;
      const buyNow = Boolean(payload && !Array.isArray(payload) && payload.buyNow);
      const entry = buyNow && payload.item ? payload.item : payload;
      if (buyNow && checkout?.dataset.route) {
        if (event.target.getAttribute('aria-disabled') === 'true') return;
        if (directStore.write([entry])) {
          location.assign(checkout.dataset.route + '?buy=now');
        } else {
          add(entry);
          reveal();
        }
        return;
      }
      submit(event.target, () => add(entry), reveal);
    },
    { signal },
  );
  root.addEventListener(
    'click',
    event => {
      const button = event.target.closest('.tc-cart-suggestion button');
      if (button) {
        const line = cardLine(button.closest('.tc-cart-suggestion'));
        submit(
          button,
          () => add(line),
          () => {
            if (drawer.open) reveal();
          },
        );
      }
    },
    { signal },
  );
  bindCartLineActions(
    list,
    () => items,
    () => changed(),
    signal,
  );
  checkout.addEventListener(
    'click',
    () => {
      if (!items.length || !checkout.dataset.route) return;
      drawer.close();
      location.assign(checkout.dataset.route);
    },
    { signal },
  );
  drawer.addEventListener(
    'close',
    () => {
      for (const trigger of triggers()) trigger.setAttribute('aria-expanded', 'false');
    },
    { signal },
  );
  window.addEventListener(
    'pageshow',
    event => {
      if (event.persisted) {
        items = cartStore.read();
        render();
      }
    },
    { signal },
  );
  render();
  return () => {
    controller.abort();
    mounted.delete(drawer);
  };
}
