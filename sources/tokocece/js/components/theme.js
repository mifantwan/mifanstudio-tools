import { createTextStorage } from './storage.js';

const mounted = new WeakSet();

export default function initThemeSwitchers(root = document) {
  const cleanups = [];
  const doc = root.ownerDocument || root;
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');

  for (const picker of root.querySelectorAll('[data-theme-picker], select#theme')) {
    if (mounted.has(picker)) continue;
    mounted.add(picker);

    const store = createTextStorage(
      picker.dataset.storageKey || 'tc-docs-theme',
      'system',
      'localStorage',
    );

    const applyTheme = () => {
      const system = prefersDark.matches ? 'dark' : 'light';
      doc.documentElement.dataset.theme = picker.value === 'system' ? system : picker.value;
    };

    picker.value = store.read();

    const onChange = () => {
      applyTheme();
      store.write(picker.value);
    };

    picker.addEventListener('change', onChange);
    prefersDark.addEventListener('change', applyTheme);
    applyTheme();

    cleanups.push(() => {
      picker.removeEventListener('change', onChange);
      prefersDark.removeEventListener('change', applyTheme);
      mounted.delete(picker);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
