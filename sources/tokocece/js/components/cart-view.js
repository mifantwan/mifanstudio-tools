import { itemMedia, oneLine, serviceSummary } from './item-media.js';
import { formatRupiah } from './amount.js';
import { showDetails } from './details.js';

export function textNode(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function lineControls(line, index) {
  function action(label, description) {
    const button = textNode('button', label);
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
  group.append(minus, textNode('span', line.quantity), plus);
  return group;
}

export function renderCartItem(line, index) {
  const article = document.createElement('article');
  const info = document.createElement('div');
  info.append(oneLine('h3', line.name));
  const media = itemMedia(line);
  media.classList.add('tc-cart-image');
  article.append(media);
  if (line.service) {
    article.className = 'tc-cart-product tc-cart-service';
    info.append(oneLine('small', serviceSummary(line)));
    const details = document.createElement('details');
    const list = document.createElement('dl');
    showDetails(list, line.rows);
    details.append(textNode('summary', 'Detail layanan'), list, textNode('small', line.next));
    info.append(details);
  } else {
    article.className = 'tc-cart-product';
    const detail = [line.quantity === 1 ? '1 unit' : '', line.plan, line.spec]
      .filter(Boolean)
      .join(' · ');
    if (detail) info.append(textNode('small', detail));
    for (const label of info.children) label.title = label.textContent;
  }
  const row = document.createElement('div');
  row.className = 'tc-cart-row';
  const price = line.pricePending ? 'Biaya dikonfirmasi' : formatRupiah(line.price * line.quantity);
  row.append(textNode('strong', price), lineControls(line, index));
  info.append(row);
  article.append(info);
  return article;
}

export function renderCartList(container, items) {
  container.replaceChildren(...items.map(renderCartItem));
  if (!items.length) container.append(textNode('p', 'Keranjangmu masih kosong.'));
}

export function bindCartLineActions(container, getItems, onMutate, signal) {
  container.addEventListener(
    'click',
    event => {
      const button = event.target.closest('[data-remove-line], [data-quantity-line] button');
      if (!button) return;
      const items = getItems();
      const step = Number(button.dataset.step);
      const index = Number(button.dataset.removeLine ?? button.parentElement.dataset.quantityLine);
      if (!items[index]) return;
      if (step) {
        const nextQty = items[index].quantity + step;
        if (nextQty <= 0) items.splice(index, 1);
        else items[index].quantity = nextQty;
      } else items.splice(index, 1);
      onMutate(items);
      const row = container.children[Math.min(index, items.length - 1)];
      const next = row?.querySelector('[data-step="' + step + '"]') || row?.querySelector('button');
      (next || container).focus({ preventScroll: true });
    },
    { signal },
  );
}
