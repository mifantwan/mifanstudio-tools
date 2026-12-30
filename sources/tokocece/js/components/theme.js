import { createTextStorage } from './storage.js';

const modes = {
  system: { label: 'Ikuti sistem', next: 'light' },
  light: { label: 'Terang', next: 'dark' },
  dark: { label: 'Gelap', next: 'system' },
};
const mountedDocs = new WeakSet();
const STORAGE_KEY = 'tokocece.theme.v1';

export default function initThemeSwitchers(root = document) {
  const doc = root.ownerDocument || root;
  if (mountedDocs.has(doc)) return;
  mountedDocs.add(doc);

  const win = doc.defaultView;
  const prefersDark = win.matchMedia('(prefers-color-scheme: dark)');
  const store = createTextStorage(STORAGE_KEY, 'system');
  const button = doc.querySelector('.tc-theme-switch');
  // The design library also previews the system setting.
  const picker = doc.querySelector('[data-theme-picker]');
  const headThemes = [
    ...doc.querySelectorAll('link[rel="icon"][media], meta[name="theme-color"][media]'),
  ]
    .map(node => {
      const scheme = node.media.includes('dark')
        ? 'dark'
        : node.media.includes('light')
          ? 'light'
          : '';
      return scheme ? [node, scheme] : null;
    })
    .filter(Boolean);
  let choice;

  function apply(value) {
    choice = value === 'light' || value === 'dark' ? value : 'system';
    const dark = choice === 'system' ? prefersDark.matches : choice === 'dark';
    const active = dark ? 'dark' : 'light';
    doc.documentElement.dataset.theme = active;
    for (const [node, scheme] of headThemes) {
      const query =
        choice === 'system'
          ? `(prefers-color-scheme: ${scheme})`
          : scheme === active
            ? 'all'
            : 'not all';
      if (node.media !== query) node.media = query;
    }
    if (picker) picker.value = choice;
    if (button) {
      const { label, next } = modes[choice];
      button.dataset.mode = choice;
      button.setAttribute('aria-label', `Tema ${label}. Ganti ke ${modes[next].label}`);
      button.hidden = false;
    }
  }

  function select(value) {
    apply(value);
    store.write(choice);
  }

  const cycleMode = () => select(modes[choice].next);
  const onPick = () => select(picker.value);
  const onSystemChange = () => {
    if (choice === 'system') apply(choice);
  };
  const onStorage = event => {
    if (event.key === STORAGE_KEY || event.key === null) apply(store.read());
  };

  apply(store.read());
  button?.addEventListener('click', cycleMode);
  picker?.addEventListener('change', onPick);
  prefersDark.addEventListener('change', onSystemChange);
  win.addEventListener('storage', onStorage);

  return () => {
    button?.removeEventListener('click', cycleMode);
    picker?.removeEventListener('change', onPick);
    prefersDark.removeEventListener('change', onSystemChange);
    win.removeEventListener('storage', onStorage);
    mountedDocs.delete(doc);
  };
}
