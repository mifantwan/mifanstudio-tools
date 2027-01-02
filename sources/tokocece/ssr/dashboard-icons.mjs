const gradients = `<defs>
  <linearGradient id="tc-sky" x2=".4" y2="1"><stop stop-color="#94ebff"/><stop offset=".5" stop-color="#398dff"/><stop offset="1" stop-color="#2045c7"/></linearGradient>
  <linearGradient id="tc-gold" x2=".4" y2="1"><stop stop-color="#fff7ac"/><stop offset=".55" stop-color="#ffbf35"/><stop offset="1" stop-color="#f47219"/></linearGradient>
</defs>`;

export const dashboardThemeGraphic = `<svg viewBox="0 0 32 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
  ${gradients}
  <g class="tc-theme-system">
    <path d="M16 23v5m-6 1h12" stroke="#234cb2" stroke-width="3"/>
    <rect x="1" y="4" width="30" height="21" rx="5" fill="#173e98"/>
    <rect x="1" y="2.5" width="30" height="21" rx="5" fill="url(#tc-sky)"/>
    <rect x="4" y="5.5" width="24" height="15" rx="2.5" fill="#183981"/>
    <path d="M16 5.5h-9.5A2.5 2.5 0 0 0 4 8v10a2.5 2.5 0 0 0 2.5 2.5H16Z" fill="#d9f6ff"/>
    <circle cx="10" cy="13" r="4.2" fill="url(#tc-gold)"/>
    <path d="M22 8.5a4.6 4.6 0 1 0 4 6.3A5 5 0 0 1 22 8.5" fill="white"/>
  </g>
  <g class="tc-theme-sun">
    <path d="M16 1.5v3m0 23v3M1.5 16h3m23 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2" stroke="#ff9427" stroke-width="3"/>
    <circle cx="16" cy="17" r="9" fill="#e35e16"/>
    <circle cx="16" cy="15.5" r="9" fill="url(#tc-gold)"/>
    <path d="M10 15q1-5 6-5" stroke="white" stroke-width="2" fill="none"/>
  </g>
  <g class="tc-theme-moon">
    <path fill="#173e98" d="M15 3a14 14 0 1 0 15 17Q10 23 15 3"/>
    <path fill="url(#tc-sky)" d="M15 1.5a14 14 0 1 0 15 17A12 12 0 0 1 15 1.5"/>
    <path d="M5 15q0-6 5-9" fill="none" stroke="white" stroke-width="1.8" opacity=".75"/>
    <path fill="url(#tc-gold)" d="m24 1 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
  </g>
</svg>`;

export function renderAvailabilityMark(gradientId = 'tc-case') {
  return `<svg class="tc-availability-graphic" viewBox="0 0 36 36" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round">
  <defs><linearGradient id="${gradientId}" x2=".35" y2="1"><stop stop-color="#9eeaff"/><stop offset=".5" stop-color="#368aff"/><stop offset="1" stop-color="#2045c7"/></linearGradient></defs>
  <path d="M10 10V7q0-4 4-4h5q4 0 4 4v3" stroke="#2045a7" stroke-width="3.5" fill="none"/>
  <rect x="1" y="10" width="31" height="21" rx="5" fill="#163681"/>
  <rect x="1" y="8" width="31" height="21" rx="5" fill="url(#${gradientId})"/>
  <path d="M2 15q13 7 29 0" stroke="#1945af" stroke-width="2" fill="none"/>
  <rect x="13" y="16" width="5" height="6" rx="1.5" fill="#ffe177"/>
  <path d="M4 13q0-2 3-2h8" stroke="white" opacity=".7" stroke-width="2" fill="none"/>
  <circle cx="26" cy="26" r="9" fill="var(--tc-service-ink)" stroke="var(--tc-surface)" stroke-width="2"/>
  <g stroke="white" stroke-width="2.6" fill="none">
    <path class="tc-availability-on" d="m22 26 3 3 5-6"/>
    <path class="tc-availability-off" d="M24 23v6m4-6v6"/>
    <g class="tc-availability-locked"><path stroke-width="2" d="M23.5 26v-2.5a2.5 2.5 0 0 1 5 0V26"/><rect x="22" y="25" width="8" height="6" rx="1.5" fill="white" stroke="none"/></g>
  </g>
</svg>`;
}

export const floatingAvailabilityMark = renderAvailabilityMark('tc-case');
