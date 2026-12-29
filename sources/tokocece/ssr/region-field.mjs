import { readFileSync } from 'node:fs';
import { escapeHtml } from './format.mjs';
import { searchSelect } from './search-select.mjs';

// Province and regency names from https://tokocece.com/mitra. No live capacity data.
const regions = JSON.parse(
  readFileSync(new URL('../company/regions.json', import.meta.url), 'utf8'),
);
export const provinces = Object.keys(regions);

export function regionField({
  id = 'city',
  name = 'city',
  label = 'Kota atau kabupaten',
  value = '',
  placeholder = 'Cari kota atau kabupaten',
} = {}) {
  return searchSelect({
    id,
    label,
    placeholder,
    select: `<select id="${id}" class="tc-select" data-region required name="${name}">
  <option value="">${escapeHtml(placeholder)}</option>
  ${provinces.map(province => `<optgroup label="${escapeHtml(province)}">${regions[province].map(city => `<option${value === city ? ' selected' : ''}>${escapeHtml(city)}</option>`).join('')}</optgroup>`).join('')}
  </select>`,
  });
}
