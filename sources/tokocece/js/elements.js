import { mountLayer } from './runtime.js';
import initThemeScenes from './elements/theme-scenes.js';
import initRestoredFocus from './elements/restored-focus.js';
import initPagePosition from './elements/page-position.js';

// Set restoration before the browser finishes loading the document.
const restorePosition = initPagePosition(document);
const stopLayer = mountLayer([initRestoredFocus, initThemeScenes]);

export const cleanup = () => {
  stopLayer();
  restorePosition();
};
