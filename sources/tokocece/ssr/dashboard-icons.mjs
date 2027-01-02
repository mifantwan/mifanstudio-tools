const gradients = `<defs>
  <linearGradient id="tc-sky" x2="0" y2="1"><stop stop-color="#709ee0"/><stop offset="1" stop-color="#4b78c1"/></linearGradient>
  <linearGradient id="tc-gold" x2="0" y2="1"><stop stop-color="#f8ce66"/><stop offset="1" stop-color="#efa33e"/></linearGradient>
</defs>`;

export const dashboardThemeGraphic = `<svg viewBox="0 0 32 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  ${gradients}
  <g class="tc-theme-system">
    <path d="M16 23v5m-6 1h12" stroke="#4b78c1" stroke-width="3"/>
    <rect x="1" y="2.5" width="30" height="21" rx="5" fill="url(#tc-sky)"/>
    <rect x="4" y="5.5" width="24" height="15" rx="2.5" fill="#304d78"/>
    <path d="M16 5.5h-9.5A2.5 2.5 0 0 0 4 8v10a2.5 2.5 0 0 0 2.5 2.5H16Z" fill="#d9f6ff"/>
    <circle cx="10" cy="13" r="4.2" fill="url(#tc-gold)"/>
    <path d="M22 8.5a4.6 4.6 0 1 0 4 6.3A5 5 0 0 1 22 8.5" fill="white"/>
  </g>
  <g class="tc-theme-sun">
    <path d="M16 1.5v3m0 23v3M1.5 16h3m23 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2" stroke="#e89549" stroke-width="3"/>
    <circle cx="16" cy="16" r="8.5" fill="url(#tc-gold)"/>
  </g>
  <g class="tc-theme-moon">
    <path fill="url(#tc-sky)" d="M15 1.5a14 14 0 1 0 15 17A12 12 0 0 1 15 1.5"/>
    <path fill="url(#tc-gold)" d="m24 1 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
  </g>
</svg>`;

export function renderAvailabilityMark(gradientId = 'tc-case') {
  return `<svg class="tc-availability-graphic" viewBox="0 0 36 36" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">
  <defs><linearGradient id="${gradientId}" x2="0" y2="1"><stop stop-color="#709ee0"/><stop offset="1" stop-color="#4b78c1"/></linearGradient></defs>
  <path d="M10 10V7q0-4 4-4h5q4 0 4 4v3" stroke="#4b78c1" stroke-width="3.5" fill="none"/>
  <rect x="1" y="8" width="31" height="21" rx="5" fill="url(#${gradientId})"/>
  <path d="M2 15q13 7 29 0" stroke="#385b91" stroke-width="2" fill="none"/>
  <rect x="13" y="16" width="5" height="6" rx="1.5" fill="#f8ce66"/>
  <circle cx="26" cy="26" r="9" fill="var(--tc-service-ink)" stroke="var(--tc-surface)" stroke-width="2"/>
  <g stroke="white" stroke-width="2.6" fill="none">
    <path class="tc-availability-on" d="m22 26 3 3 5-6"/>
    <path class="tc-availability-off" d="M24 23v6m4-6v6"/>
    <g class="tc-availability-locked"><path stroke-width="2" d="M23.5 26v-2.5a2.5 2.5 0 0 1 5 0V26"/><rect x="22" y="25" width="8" height="6" rx="1.5" fill="white" stroke="none"/></g>
  </g>
</svg>`;
}

export const floatingAvailabilityMark = renderAvailabilityMark('tc-case');
