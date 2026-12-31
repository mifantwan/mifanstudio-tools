import { copyText } from './clipboard.js';

export function bindDokuPreview(root, selected, signal) {
  const panel = root.querySelector('[data-doku]');
  if (!panel) return;
  const button = panel.querySelector('[data-copy-va]');
  const number = panel.querySelector('[data-va]');
  function update() {
    const method = root.querySelector('input[type=radio]:checked')?.value || selected;
    for (const item of panel.querySelectorAll('[data-channel]'))
      item.hidden = item.dataset.channel !== method;
    button.textContent = 'Salin';
  }
  update();
  root.addEventListener('change', update, { signal });
  button.addEventListener(
    'click',
    async () => {
      button.textContent = (await copyText(number.textContent, number))
        ? 'Tersalin'
        : 'Salin manual';
    },
    { signal },
  );
}
