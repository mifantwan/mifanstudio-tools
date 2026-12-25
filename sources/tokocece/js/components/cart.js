import { amount, formatRupiah } from './amount.js';
import bindCartFeedback from './cart-feedback.js';
import {
  DEFAULT_DISCOUNT_AMOUNT,
  buildOrderSnapshot,
  calculateCartTotals,
} from './cart-pricing.js';
import { showDetails } from './details.js';
import openDialog from './open-dialog.js';
import { saveOrder } from './order-store.js';
import { createJsonStorage } from './storage.js';

const cartStore = createJsonStorage('tokocece.cart.v1', () => [], 'sessionStorage');

function cardLine(card) {
  const titleNode = card.querySelector('[data-card-title], h3, h4');
  const specNode = card.querySelector('[data-card-spec], small');
  const priceNode = card.querySelector('[data-card-price], .tc-price, strong');
  return {
    name: (card.dataset.cardTitle || titleNode?.textContent || '').trim(),
    spec: (card.dataset.cardSpec || specNode?.textContent || '').trim(),
    price: Number(card.dataset.cardPrice) || amount(priceNode?.textContent || ''),
    quantity: 1,
  };
}

function text(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function lineControls(line, index) {
  function action(label, description) {
    const button = text('button', label);
    button.type = 'button';
    button.setAttribute('aria-label', description + ' ' + line.name);
    return button;
  }
  if (line.service || line.quantity === 1) {
    const remove = action('Hapus', 'Hapus');
    remove.dataset.removeLine = index;
    return remove;
  }
  const group = document.createElement('div');
  group.className = 'tc-cart-quantity';
  group.dataset.quantityLine = index;
  const minus = action('−', 'Kurangi jumlah');
  const plus = action('+', 'Tambah jumlah');
  minus.dataset.step = '-1';
  plus.dataset.step = '1';
  group.append(minus, text('span', line.quantity), plus);
  return group;
}

function itemView(line, index) {
  const article = document.createElement('article');
  const info = document.createElement('div');
  info.append(text('h3', line.name));
  if (line.service) {
    article.className = 'tc-cart-service';
    info.append(text('small', line.amount.join(' · ')));
    const details = document.createElement('details');
    const list = document.createElement('dl');
    showDetails(list, line.rows);
    details.append(text('summary', 'Detail layanan'), list, text('small', line.next));
    info.append(details);
  } else {
    const image = document.createElement('div');
    image.className = 'tc-cart-image';
    article.append(image);
    article.className = 'tc-cart-product';
    const detail = [line.quantity === 1 ? '1 unit' : '', line.plan, line.spec]
      .filter(Boolean)
      .join(' · ');
    if (detail) info.append(text('small', detail));
    for (const label of info.children) label.title = label.textContent;
  }
  const row = document.createElement('div');
  row.className = 'tc-cart-row';
  const price =
    line.service === 'titip-cari' ? 'Biaya dikonfirmasi' : formatRupiah(line.price * line.quantity);
  row.append(text('strong', price), lineControls(line, index));
  info.append(row);
  article.append(info);
  return article;
}

export default function initCart(root = document) {
  const drawer = root.querySelector('#cart-drawer');
  if (!drawer) return;
  const find = selector => drawer.querySelector(selector);
  const list = find('.tc-cart-items');
  const progress = find('progress');
  const discountReward = Number(progress.dataset.discount) || DEFAULT_DISCOUNT_AMOUNT;
  const checkout = find('.tc-cart-actions .tc-purchase');
  const note = find('.tc-cart-summary small');
  const triggers = () =>
    root.querySelectorAll('[data-cart-trigger], .cart[aria-controls="cart-drawer"]');
  const controller = new AbortController();
  const { signal } = controller;
  let items = cartStore.read();
  let reviewing = false;

  function render() {
    const { eligible, total, discount } = calculateCartTotals(items, progress.max, discountReward);
    const count = items.reduce((n, line) => n + line.quantity, 0);
    find('h2 span').textContent = count + ' item';
    for (const button of triggers()) {
      button.setAttribute('aria-label', 'Keranjang belanja, ' + count + ' item');
      button.dataset.count = count;
    }
    progress.value = Math.min(progress.max, eligible);
    find('.tc-cart-discount label').textContent = discount
      ? 'Diskon produk ' + formatRupiah(discount) + ' diterapkan'
      : 'Tambah produk senilai ' +
        formatRupiah(progress.max - eligible) +
        ' untuk diskon ' +
        formatRupiah(discountReward);
    list.replaceChildren(...items.map(itemView));
    if (!count) list.append(text('p', 'Keranjangmu masih kosong.'));
    find('.tc-cart-summary strong').textContent = formatRupiah(total);
    find('.tc-cart-summary .tc-cart-row span').textContent = discount
      ? 'Total setelah diskon'
      : 'Estimasi total';
    const notes = [];
    if (items.some(line => line.service === 'titip-cari')) {
      notes.push('Anggaran Titip Cari tidak ditagihkan.');
    }
    if (items.some(line => line.recurring)) {
      notes.push('Langganan dihitung untuk pengiriman pertama.');
    }
    if (count) notes.push('Belum termasuk ongkir.');
    note.textContent = notes.join(' ');
    checkout.disabled = !count;
    checkout.textContent = reviewing ? 'Buat pesanan' : 'Checkout';
    find('.tc-cart-recommendation').hidden = reviewing;
    drawer.classList.toggle('is-reviewing', reviewing);
    if (reviewing) {
      for (const detail of list.querySelectorAll('details')) detail.open = true;
    }
  }

  function changed() {
    reviewing = false;
    render();
    if (!cartStore.write(items)) {
      note.textContent = 'Keranjang hanya tersedia di halaman ini.';
    }
  }

  function add(line) {
    const match = items.findIndex(other =>
      line.service
        ? other.service === line.service
        : !other.service &&
          line.name === other.name &&
          line.price === other.price &&
          line.spec === other.spec &&
          line.plan === other.plan,
    );
    if (match >= 0) {
      const previous = items.splice(match, 1)[0];
      if (!line.service) line.quantity += previous.quantity;
    }
    items.unshift(line);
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
      const line = event.detail;
      submit(event.target, () => add(line), reveal);
    },
    { signal },
  );
  root.addEventListener(
    'click',
    event => {
      const button = event.target.closest('.tc-cart-suggestion button');
      if (button) {
        add(cardLine(button.closest('.tc-cart-suggestion')));
        reveal();
      }
    },
    { signal },
  );
  list.addEventListener(
    'click',
    event => {
      const button = event.target.closest('[data-remove-line], [data-quantity-line] button');
      if (!button) return;
      const step = Number(button.dataset.step);
      const index = Number(button.dataset.removeLine ?? button.parentElement.dataset.quantityLine);
      if (step) items[index].quantity += step;
      else items.splice(index, 1);
      changed();
      const row = list.children[Math.min(index, items.length - 1)];
      const next = row?.querySelector('[data-step="' + step + '"]') || row?.querySelector('button');
      (next || list).focus({ preventScroll: true });
    },
    { signal },
  );
  checkout.addEventListener(
    'click',
    () => {
      if (!items.length) return;
      if (!reviewing) {
        reviewing = true;
        render();
        list.scrollTop = 0;
        return;
      }
      const { total, discount } = calculateCartTotals(items, progress.max, discountReward);
      try {
        const id = saveOrder(buildOrderSnapshot(items, total, discount));
        items = [];
        changed();
        list.replaceChildren(
          text('h3', 'Pesanan ' + id + ' tersimpan'),
          text('p', 'Simpan nomor ini jika kamu perlu menghubungi tim kami.'),
        );
        list.focus();
      } catch {
        note.textContent = 'Pesanan belum disimpan. Izinkan penyimpanan sesi di browser.';
      }
    },
    { signal },
  );
  drawer.addEventListener(
    'close',
    () => {
      reviewing = false;
      render();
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
  return () => controller.abort();
}
