import { mountLayer } from './runtime.js';
import initBrands from './sections/brands.js';
import initFooters from './sections/footer.js';
import initHeaders from './sections/header.js';
import initProductExtras from './sections/product-extras.js';
import initReviews from './sections/reviews.js';

export const cleanup = mountLayer([
  initHeaders,
  initReviews,
  initBrands,
  initFooters,
  initProductExtras,
]);
