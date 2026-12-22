for (const code of document.querySelectorAll('pre code')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy code';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(code);
      button.textContent = 'Selected — press Ctrl/Cmd+C';
    }
    setTimeout(() => { button.textContent = 'Copy code'; }, 2500);
  });
  code.parentElement.after(button);
}

const themePicker = document.querySelector('#theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const system = prefersDark.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = themePicker.value === 'system' ? system : themePicker.value;
}
try {
  themePicker.value = localStorage.getItem('tc-docs-theme') || 'system';
} catch { /* Storage may be disabled for local files. */ }
themePicker.addEventListener('change', () => {
  applyTheme();
  try { localStorage.setItem('tc-docs-theme', themePicker.value); } catch { /* Session only. */ }
});
prefersDark.addEventListener('change', applyTheme);
applyTheme();

const baseInput = document.querySelector('#type-base');
const scaleRows = document.querySelectorAll('.type-scale li');
let followScreen = true;

function updateScale() {
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  if (followScreen) baseInput.value = Number(rootSize.toFixed(3));
  const base = followScreen ? rootSize : baseInput.valueAsNumber;
  for (const row of scaleRows) {
    const sample = row.querySelector('[lang]');
    const rem = parseFloat(getComputedStyle(sample).fontSize) / rootSize;
    row.querySelector('output').value = baseInput.validity.valid && Number.isFinite(base)
      ? `${Number(rem.toFixed(3))}rem · ${(base * rem).toFixed(2)}px`
      : '—';
  }
}
baseInput.addEventListener('input', () => {
  followScreen = false;
  updateScale();
});
document.querySelector('#type-reset').addEventListener('click', () => {
  followScreen = true;
  updateScale();
});
window.addEventListener('resize', updateScale);
updateScale();
