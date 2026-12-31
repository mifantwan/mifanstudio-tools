import openDialog from './open-dialog.js';

const format = options => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' });
const short = format({ day: 'numeric', month: 'short', year: 'numeric' });
const long = format({ dateStyle: 'full' });
const monthName = format({ month: 'long', year: 'numeric' });
const monthShort = format({ month: 'short' });
const date = value => new Date(value + 'T00:00:00Z');
const iso = value => value.toISOString().slice(0, 10);
const offset = (value, n) => iso(new Date(+date(value) + n * 86400000));
function shift(value, n) {
  const d = date(value),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  d.setUTCDate(Math.min(day, last.getUTCDate()));
  return iso(d);
}

// Keep edits local until Apply so Escape and backdrop dismissal never alter a report.
export function bindCalendar(root, { range = [], single, today }, signal) {
  const dialog = root.querySelector('.tc-calendar');
  const find = s => dialog.querySelector(s);
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  const grid = find('.tc-calendar-grid');
  const period = find('[data-period]');
  const inputs = [...range, single];
  const triggers = inputs.map(input => input.parentElement.querySelector('button'));
  const bounds = [...dialog.querySelectorAll('[data-bound]')];
  let fields, active, values, cursor, months, opener;
  function sync() {
    inputs.forEach((input, i) => {
      const button = triggers[i];
      const text = input.value ? short.format(date(input.value)) : 'Pilih tanggal';
      button.querySelector('span').textContent = text;
      button.setAttribute(
        'aria-label',
        input.parentElement.querySelector('label').textContent + ', ' + text,
      );
      button.toggleAttribute('data-empty', !input.value);
    });
  }
  function allowed(day) {
    const { min, max } = fields[active];
    return (!min || day >= min) && (!max || day <= max);
  }
  function clamp(day) {
    const { min, max } = fields[active];
    return min && day < min ? min : max && day > max ? max : day;
  }
  function draw(focus = false) {
    cursor = clamp(cursor);
    const pair = fields === range;
    const start = cursor.slice(0, 7) + '-01';
    const year = cursor.slice(0, 4);
    find('[data-range]').hidden = !pair;
    find('[data-reset-date]').hidden = !pair;
    for (const button of dialog.querySelectorAll('[data-preset]:not([data-preset=today])'))
      button.hidden = !pair;
    bounds.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === active));
      button.querySelector('strong').textContent = values[i]
        ? short.format(date(values[i]))
        : 'Pilih tanggal';
    });
    period.textContent = months ? year : monthName.format(date(cursor));
    period.setAttribute(
      'aria-label',
      period.textContent + (months ? ', kembali ke hari' : ', pilih bulan'),
    );
    for (const button of dialog.querySelectorAll('[data-move]')) {
      const direction = Number(button.dataset.move);
      button.setAttribute(
        'aria-label',
        (months ? 'Tahun' : 'Bulan') + (direction < 0 ? ' sebelumnya' : ' berikutnya'),
      );
      const next = shift(start, direction * (months ? 12 : 1));
      const size = months ? 4 : 7;
      const { min, max } = fields[active];
      button.disabled = !!(
        (min && next.slice(0, size) < min.slice(0, size)) ||
        (max && next.slice(0, size) > max.slice(0, size))
      );
    }
    find('.tc-weekdays').hidden = months;
    grid.classList.toggle('is-months', months);
    grid.setAttribute('aria-label', months ? 'Pilih bulan' : 'Pilih hari');
    grid.replaceChildren();
    const first = (date(start).getUTCDay() + 6) % 7;
    for (let i = 0; i < (months ? 12 : 31); i++) {
      const value = months ? shift(year + '-01-01', i) : offset(start, i);
      if (!months && value.slice(0, 7) !== start.slice(0, 7)) break;
      const d = date(value),
        button = document.createElement('button');
      button.type = 'button';
      button.dataset.day = value;
      button.textContent = months ? monthShort.format(d) : String(d.getUTCDate());
      button.setAttribute('aria-label', months ? monthName.format(d) : long.format(d));
      if (!months && !i) button.style.gridColumnStart = String(first + 1);
      button.disabled = months
        ? !allowed(value) && !allowed(offset(shift(value, 1), -1))
        : !allowed(value);
      if (!months && value === today()) button.setAttribute('aria-current', 'date');
      button.setAttribute(
        'aria-pressed',
        String(months ? value === start : values.includes(value)),
      );
      button.toggleAttribute(
        'data-between',
        !months && pair && !!values[0] && value > values[0] && value < values[1],
      );
      button.tabIndex = !button.disabled && value === (months ? start : cursor) ? 0 : -1;
      grid.append(button);
    }
    if (!grid.querySelector('button[tabindex="0"]:not(:disabled)')) {
      const fallback = grid.querySelector('button:not(:disabled)');
      if (fallback) fallback.tabIndex = 0;
    }
    if (focus) grid.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
  }
  function move(value) {
    cursor = clamp(value);
    draw(true);
  }
  function choose(value) {
    if (!allowed(value)) return;
    if (months) {
      months = false;
      move(value);
      return;
    }
    cursor = value;
    values[active] = value;
    if (fields === range) {
      if (values[0] && values[1] && values[0] > values[1]) values[1 - active] = '';
      if (active === 0 || !values[0]) active = 1 - active;
    }
    draw(true);
  }
  inputs.forEach((input, i) => {
    const trigger = triggers[i];
    const label = input.parentElement.querySelector('label');
    label.htmlFor = trigger.id;
    input.hidden = true;
    trigger.hidden = false;
    trigger.setAttribute('aria-controls', dialog.id);
    on(input, 'input', sync);
    on(trigger, 'click', event => {
      opener = trigger;
      fields = input === single ? [single] : range;
      active = fields.indexOf(input);
      values = fields.map(field => field.value);
      months = false;
      cursor = values[active] || values[1 - active] || today();
      find('h2').textContent = input === single ? label.textContent : 'Periode pembayaran';
      draw();
      opener.setAttribute('aria-expanded', 'true');
      openDialog(dialog);
      dialog.scrollTop = 0;
      if (!event.detail) grid.querySelector('[tabindex="0"]')?.focus();
    });
    signal.addEventListener(
      'abort',
      () => {
        label.htmlFor = input.id;
        input.hidden = false;
        trigger.hidden = true;
        trigger.removeAttribute('aria-controls');
      },
      { once: true },
    );
  });
  on(dialog, 'close', () => opener?.setAttribute('aria-expanded', 'false'));
  on(dialog, 'click', event => {
    const button = event.target.closest('button');
    if (!button) {
      if (event.detail === 0) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom)
      )
        dialog.close();
      return;
    }
    const data = button.dataset;
    if ('dismiss' in data) return dialog.close();
    if (data.day) return choose(data.day);
    if (data.bound) {
      active = Number(data.bound);
      months = false;
      cursor = values[active] || cursor;
    }
    if (data.move) {
      const value = shift(cursor, Number(data.move) * (months ? 12 : 1));
      cursor = allowed(value) ? value : fields[active].max || fields[active].min;
    }
    if ('period' in data) months = !months;
    if (data.preset) {
      cursor = today();
      months = false;
      if (fields === range)
        values = [
          data.preset === 'month'
            ? cursor.slice(0, 7) + '-01'
            : data.preset === 'week'
              ? offset(cursor, -6)
              : cursor,
          cursor,
        ];
      else values = [cursor];
    }
    if ('resetDate' in data) {
      values = ['', ''];
      active = 0;
      months = false;
    }
    if ('applyDate' in data) {
      fields.forEach((field, i) => (field.value = values[i]));
      dialog.close();
      for (const field of fields) {
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }
    draw();
  });
  on(grid, 'keydown', event => {
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (months) {
        move(cursor.slice(0, 4) + (event.key === 'Home' ? '-01-01' : '-12-01'));
      } else {
        const monthStart = cursor.slice(0, 7) + '-01';
        move(event.key === 'Home' ? monthStart : offset(shift(monthStart, 1), -1));
      }
      return;
    }
    const step = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: months ? -3 : -7,
      ArrowDown: months ? 3 : 7,
    }[event.key];
    const page = { PageUp: -1, PageDown: 1 }[event.key];
    if (!step && !page) return;
    event.preventDefault();
    move(
      page
        ? shift(cursor, page * (months || event.shiftKey ? 12 : 1))
        : months
          ? shift(cursor, step)
          : offset(cursor, step),
    );
  });
  signal.addEventListener('abort', () => dialog.close(), { once: true });
  sync();
  return sync;
}
