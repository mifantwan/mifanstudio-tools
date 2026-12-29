for (const code of document.querySelectorAll('pre code')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy code';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      button.textContent = 'Selected — press Ctrl/Cmd+C';
    }
    setTimeout(() => {
      button.textContent = 'Copy code';
    }, 2500);
  });
  code.parentElement.after(button);
}

const baseInput = document.querySelector('[data-type-base]');
const resetButton = document.querySelector('[data-type-reset]');
const scaleRows = document.querySelectorAll('.type-scale li');

if (baseInput && resetButton && scaleRows.length) {
  let followScreen = true;

  const updateScale = () => {
    const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (followScreen) baseInput.value = Number(rootSize.toFixed(3));
    const base = followScreen ? rootSize : baseInput.valueAsNumber;
    for (const row of scaleRows) {
      const sample = row.querySelector('[lang]');
      const output = row.querySelector('output');
      if (!sample || !output) continue;
      const rem = parseFloat(getComputedStyle(sample).fontSize) / rootSize;
      output.value =
        baseInput.validity.valid && Number.isFinite(base)
          ? `${Number(rem.toFixed(3))}rem · ${(base * rem).toFixed(2)}px`
          : '—';
    }
  };

  baseInput.addEventListener('input', () => {
    followScreen = false;
    updateScale();
  });
  resetButton.addEventListener('click', () => {
    followScreen = true;
    updateScale();
  });
  window.addEventListener('resize', updateScale);
  updateScale();
}
