import initJournal from './pages/journal.js';
import initRequest from './pages/request.js';
import initProduct from './pages/product.js';
import initCatalog from './pages/catalog.js';
import { mountLayer } from './runtime.js';

export const cleanup = mountLayer([initCatalog, initJournal, initProduct, initRequest]);
