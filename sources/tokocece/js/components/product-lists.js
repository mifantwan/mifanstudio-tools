import { createJsonStorage } from './storage.js';

export const limit = 3;
const mounted = new WeakSet();

// Read an older preview's selections only until the new key is written.
function listStore(key, previous) {
  const legacy = createJsonStorage(previous, () => [], 'localStorage');
  return createJsonStorage(key, () => legacy.read(), 'localStorage');
}

const listConfig = {
  favorite: {
    store: listStore('tokocece.favorites.v1', 'tc-wireframe-favorites'),
    max: Infinity,
    prepend: true,
    label(active) {
      return active ? 'Hapus dari favorit' : 'Simpan ke favorit';
    },
    announce(active, title) {
      return (
        (title ? title + ' ' : 'Produk ') +
        (active ? 'disimpan ke favorit.' : 'dihapus dari favorit.')
      );
    },
  },
  compare: {
    store: listStore('tokocece.compare.v1', 'tc-compare'),
    max: limit,
    prepend: false,
    label(active, full) {
      return active ? 'Hapus dari perbandingan' : full ? 'Kelola 3 pilihan' : 'Bandingkan';
    },
    announce(active, title) {
      return (
        (title ? title + ' ' : 'Produk ') +
        (active ? 'ditambahkan ke perbandingan.' : 'dihapus dari perbandingan.')
      );
    },
  },
};

function read(key) {
  const config = listConfig[key];
  if (!config) return [];
  const data = config.store.read();
  return Array.isArray(data)
    ? [...new Set(data.filter(id => typeof id === 'string'))].slice(
        0,
        Number.isFinite(config.max) ? config.max : undefined,
      )
    : [];
}

function getAnnouncer(doc) {
  let node = doc.querySelector('[data-tc-list-status]');
  if (!node && doc.body) {
    node = doc.createElement('span');
    node.className = 'tc-sr-only';
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    node.setAttribute('data-tc-list-status', '');
    doc.body.append(node);
  }
  return node;
}

function announce(doc, message) {
  const node = getAnnouncer(doc);
  if (!node) return;
  node.textContent = '';
  requestAnimationFrame(() => {
    node.textContent = message;
  });
}

// The component and page bundles load independently. Share one selection per document.
const stateKey = Symbol.for('tokocece.productLists.v1');
const lists = (document[stateKey] ??= {});
function reload() {
  for (const key of Object.keys(listConfig)) lists[key] = read(key);
}
if (!lists.favorite) reload();

export const selection = key => lists[key] || [];

export function setSelection(key, ids, target = document) {
  const config = listConfig[key];
  if (!config) return false;
  const next = [...new Set(ids)];
  if (next.length > config.max) return false;
  lists[key] = next;
  const saved = config.store.write(next);
  const bus = target.ownerDocument || target;
  bus.dispatchEvent(new CustomEvent('tc:lists'));
  return saved;
}

export default function initLists(root = document) {
  if (mounted.has(root)) return () => {};
  mounted.add(root);

  const doc = root.ownerDocument || root;
  const controller = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: controller.signal });

  function render() {
    for (const prompt of root.querySelectorAll('[data-join="wishlist"], [data-join="compare"]')) {
      const product = prompt.closest('.tc-buy')?.querySelector('[data-list-action="favorite"]');
      const ids = selection(prompt.dataset.join === 'wishlist' ? 'favorite' : 'compare');
      prompt.hidden = product ? !ids.includes(product.dataset.item) : !ids.length;
    }
    for (const link of root.querySelectorAll('[data-list-link]')) {
      const key = link.dataset.listLink;
      if (!listConfig[key]) continue;
      const count = selection(key).length;
      link.toggleAttribute('data-empty', !count);
      const badge = link.querySelector('[data-list-count]');
      if (badge) badge.textContent = count;
      link.setAttribute('aria-label', link.title + ', ' + count + ' produk');
    }
    for (const button of root.querySelectorAll('[data-list-action]')) {
      const { item, listAction: key } = button.dataset;
      const config = listConfig[key];
      if (!config || !item) continue;
      const ids = selection(key);
      const active = ids.includes(item);
      const full = !active && ids.length >= config.max;
      const label = config.label(active, full);
      button.setAttribute('aria-pressed', String(active));
      button.title = label;
      if (button.hasAttribute('data-list-text') || button.closest('.tc-buy')) {
        button.textContent = label;
      } else {
        const cardTitle = button.closest('article')?.querySelector('h3')?.textContent;
        button.setAttribute('aria-label', cardTitle ? label + ' · ' + cardTitle : label);
      }
    }
  }

  on(root, 'click', event => {
    const button = event.target.closest('[data-list-action]');
    if (!button) return;
    const { item, listAction: key } = button.dataset;
    const config = listConfig[key];
    if (!config || !item) return;
    const ids = selection(key);
    const cardTitle =
      button.closest('article')?.querySelector('h3')?.textContent?.trim() ||
      doc.querySelector('[data-title]')?.textContent?.trim() ||
      '';
    if (ids.includes(item)) {
      setSelection(
        key,
        ids.filter(id => id !== item),
        root,
      );
      announce(doc, config.announce(false, cardTitle));
    } else if (ids.length >= config.max) {
      announce(
        doc,
        `Maksimal ${config.max} produk dapat dibandingkan. Membuka halaman perbandingan.`,
      );
      root.querySelector('[data-list-link="compare"]')?.click();
    } else {
      setSelection(key, config.prepend ? [item, ...ids] : [...ids, item], root);
      announce(doc, config.announce(true, cardTitle));
    }
  });
  // Recommendation cards mount during the product-ready event.
  on(doc, 'tc:product-ready', () => queueMicrotask(render));
  on(doc, 'tc:lists', render);

  function refresh() {
    reload();
    doc.dispatchEvent(new CustomEvent('tc:lists'));
  }
  on(window, 'storage', refresh);
  on(window, 'pageshow', event => {
    if (event.persisted) refresh();
  });
  render();
  return () => {
    controller.abort();
    mounted.delete(root);
  };
}
