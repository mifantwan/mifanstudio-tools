import { mountLayer } from './runtime.js';

// Each HTML page contains its own content. Only load the enhancements it uses.
const enhancements = [
  [
    '[data-member][data-role-preview], [data-client-page][data-connection-mode="preview"]',
    () => import(/* webpackChunkName: "tc-role-preview" */ './sections/role-preview.js'),
  ],
  ['[data-client-page]', () => import(/* webpackChunkName: "tc-client" */ './pages/client.js')],
  ['[data-regional]', () => import(/* webpackChunkName: "tc-regional" */ './pages/regional.js')],
  [
    '.tc-admin:not(:has([data-regional]))',
    () => import(/* webpackChunkName: "tc-administrator" */ './pages/administrator.js'),
  ],
  [
    '.tc-photo-editor',
    () => import(/* webpackChunkName: "tc-profile-photo" */ './pages/profile-photo.js'),
  ],
  [
    '.tc-order-view, [data-recent-order], .tc-review-index',
    () => import(/* webpackChunkName: "tc-receipt" */ './pages/receipt.js'),
  ],
  [
    '[data-seller-visit]',
    () => import(/* webpackChunkName: "tc-seller-visit" */ './pages/seller-visit.js'),
  ],
  ['.tc-catalog', () => import(/* webpackChunkName: "tc-catalog" */ './pages/catalog.js')],
  ['[data-flow]', () => import(/* webpackChunkName: "tc-shopping" */ './pages/shopping.js')],
  ['[data-help]', () => import(/* webpackChunkName: "tc-help" */ './pages/help.js')],
  ['[data-company]', () => import(/* webpackChunkName: "tc-company" */ './pages/company.js')],
  ['[data-preferences]', () => import(/* webpackChunkName: "tc-policies" */ './pages/policies.js')],
  [
    '[data-directory], [data-store-products]',
    () => import(/* webpackChunkName: "tc-storefront" */ './pages/storefront.js'),
  ],
  ['.tc-journal', () => import(/* webpackChunkName: "tc-journal" */ './pages/journal.js')],
  [
    '[data-comment-preview]',
    () => import(/* webpackChunkName: "tc-comments" */ './pages/comment-preview.js'),
  ],
  ['.tc-detail', () => import(/* webpackChunkName: "tc-product" */ './pages/product.js')],
  ['form[data-service]', () => import(/* webpackChunkName: "tc-request" */ './pages/request.js')],
];

function enhance([selector, load]) {
  return root => {
    if (!root.querySelector(selector)) return;
    let active = true;
    let dispose;
    load().then(({ default: init }) => {
      if (active) dispose = init(root);
    });
    return () => {
      active = false;
      dispose?.();
    };
  };
}

function startPages(root) {
  const mount = () => {
    const cleanup = enhancements.map(entry => enhance(entry)(root)).filter(Boolean);
    return () => cleanup.forEach(stop => stop());
  };
  const shell = root.querySelector('.tc-admin');
  if (!shell) return mount();
  shell.inert = true;
  let active = true,
    dispose;
  import(/* webpackChunkName: "tc-client-gate" */ './components/client-gate.js').then(
    ({ guardDashboard }) => {
      if (active) dispose = guardDashboard(shell, mount);
    },
  );
  return () => {
    active = false;
    dispose?.();
  };
}
export const cleanup = mountLayer([startPages]);
