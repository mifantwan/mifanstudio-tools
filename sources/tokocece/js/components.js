import { initRequiredSearch } from './components/feedback.js';
import initCart from './components/cart.js';
import initCartRecommendations from './components/cart-recommendations.js';
import initLists from './components/product-lists.js';
import { mountLayer } from './runtime.js';
import initAnnouncements from './components/announcement.js';
import initDialogs from './components/dialog.js';
import initMegaMenus from './components/mega-menu.js';
import initThemeSwitchers from './components/theme.js';

function accountFields(root) {
  if (
    !root.querySelector(
      '.tc-account-form, [data-address-book], [data-resend], [data-delete-guard], [data-security-hub], [data-request-review]',
    )
  )
    return;
  let active = true;
  let dispose;
  import(/* webpackChunkName: "tc-account" */ './components/account-fields.js').then(
    ({ default: init }) => {
      if (active) dispose = init(root);
    },
  );
  return () => {
    active = false;
    dispose?.();
  };
}

export const cleanup = mountLayer([
  accountFields,
  initAnnouncements,
  initRequiredSearch,
  initDialogs,
  initCartRecommendations,
  initCart,
  initMegaMenus,
  initLists,
  initThemeSwitchers,
]);
