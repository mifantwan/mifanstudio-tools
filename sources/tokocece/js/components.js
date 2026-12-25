import initCart from './components/cart.js';
import initCartRecommendations from './components/cart-recommendations.js';
import { mountLayer } from './runtime.js';
import initAnnouncements from './components/announcement.js';
import initDialogs from './components/dialog.js';
import initMegaMenus from './components/mega-menu.js';
import initThemeSwitchers from './components/theme.js';

export const cleanup = mountLayer([
  initAnnouncements,
  initDialogs,
  initCartRecommendations,
  initCart,
  initMegaMenus,
  initThemeSwitchers,
]);
