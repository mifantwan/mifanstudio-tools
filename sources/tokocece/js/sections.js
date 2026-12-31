import initAccountFeatures from './sections/account-features.js';
import initAccountNav from './sections/account-nav.js';
import { mountLayer } from './runtime.js';
import initBrands from './sections/brands.js';
import initFooters from './sections/footer.js';
import initHeaders from './sections/header.js';
import initReviews from './sections/reviews.js';

export const cleanup = mountLayer([
  initHeaders,
  initAccountNav,
  initAccountFeatures,
  initReviews,
  initBrands,
  initFooters,
]);
