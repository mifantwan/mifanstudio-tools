import openDialog from './open-dialog.js';

export function bindTime(root, signal) {
  const field = root.querySelector('[data-booking-time]');
  const trigger = root.querySelector('[data-time-trigger]');
  const dialog = root.querySelector('.tc-time');
  const lists = [...dialog.querySelectorAll('[role=listbox]')];
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  const two = n => String(n).padStart(2, '0');
  const label = field.previousElementSibling;
  let values;
  function sync() {
    const value = field.value || 'Pilih jam';
    trigger.querySelector('span').textContent = value;
    trigger.setAttribute('aria-label', 'Jam WIB, ' + value);
    trigger.toggleAttribute('data-empty', !field.value);
  }
  function select(i, n) {
    const list = lists[i];
    values[i] = Math.max(0, Math.min(list.children.length - 1, n));
    const option = list.children[values[i]];
    list.querySelector('[aria-selected=true]')?.setAttribute('aria-selected', 'false');
    option.setAttribute('aria-selected', 'true');
    list.setAttribute('aria-activedescendant', option.id);
    list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
    dialog.querySelector('[data-clock]').textContent = values.map(two).join(':') + ' WIB';
  }
  lists.forEach((list, i) => {
    for (let n = 0; n < (i ? 60 : 24); n++) {
      const option = document.createElement('div');
      option.id = 'clock-' + i + '-' + n;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.textContent = two(n);
      list.append(option);
    }
    on(list, 'click', e => {
      if (e.target.matches('[role=option]')) select(i, Number(e.target.textContent));
    });
    on(list, 'keydown', e => {
      const current = values[i];
      const target = {
        ArrowUp: current - 1,
        ArrowDown: current + 1,
        Home: 0,
        End: list.children.length - 1,
        PageUp: current - 5,
        PageDown: current + 5,
      }[e.key];
      if (target !== undefined) {
        e.preventDefault();
        select(i, target);
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        lists[1 - i].focus();
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        (i ? dialog.querySelector('[data-time-apply]') : lists[1]).focus();
      }
    });
  });
  field.hidden = true;
  trigger.hidden = false;
  label.htmlFor = trigger.id;
  trigger.setAttribute('aria-controls', dialog.id);
  on(trigger, 'click', e => {
    values = (field.value || '10:00').split(':').map(Number);
    trigger.setAttribute('aria-expanded', 'true');
    openDialog(dialog);
    values.forEach((n, i) => select(i, n));
    if (!e.detail) lists[0].focus();
  });
  on(dialog, 'close', () => trigger.setAttribute('aria-expanded', 'false'));
  on(dialog, 'click', e => {
    if (e.target === dialog && e.detail !== 0) {
      const rect = dialog.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        dialog.close();
        return;
      }
    }
    if (e.target.closest('[data-time-close]')) dialog.close();
    if (e.target.closest('[data-time-apply]')) {
      field.value = values.map(two).join(':');
      sync();
      dialog.close();
      for (const type of ['input', 'change'])
        field.dispatchEvent(new Event(type, { bubbles: true }));
    }
  });
  on(field, 'input', sync);
  signal.addEventListener(
    'abort',
    () => {
      dialog.close();
      label.htmlFor = field.id;
      field.hidden = false;
      trigger.hidden = true;
      trigger.removeAttribute('aria-controls');
      lists.forEach(list => list.replaceChildren());
    },
    { once: true },
  );
  sync();
  return sync;
}
