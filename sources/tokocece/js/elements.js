import initPagePosition from './elements/page-position.js';

// Set restoration before the browser finishes loading the document.
export const cleanup = initPagePosition();
