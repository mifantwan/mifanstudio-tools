export const availabilityMark = `<svg class="tc-availability-graphic" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
  <g class="tc-availability-on">
    <path fill="var(--tc-mark-shadow)" d="M16 3 29 8v7q0 10-13 16Q3 25 3 15V8Z"/>
    <path fill="var(--tc-mark-base)" d="M16 1 29 6v7q0 11-13 17Q3 24 3 13V6Z"/>
    <path fill="var(--tc-mark-facet)" d="M16 3 5 7.4V13q0 9 11 15Z"/>
    <circle cx="16" cy="14.5" r="8.5" fill="var(--tc-mark-disc)"/>
    <path fill="none" stroke="var(--tc-mark-glyph)" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" d="M12 15l3 3 5.5-6"/>
  </g>
  <g class="tc-availability-off">
    <path fill="var(--tc-mark-shadow)" d="M16 3 29 8v7q0 10-13 16Q3 25 3 15V8Z"/>
    <path fill="var(--tc-mark-base)" d="M16 1 29 6v7q0 11-13 17Q3 24 3 13V6Z"/>
    <path fill="var(--tc-mark-facet)" d="M16 3 5 7.4V13q0 9 11 15Z"/>
    <circle cx="16" cy="14.5" r="8.5" fill="var(--tc-mark-disc)"/>
    <rect x="12.6" y="10.8" width="2.4" height="7.4" rx="1" fill="var(--tc-mark-glyph)"/>
    <rect x="17" y="10.8" width="2.4" height="7.4" rx="1" fill="var(--tc-mark-glyph)"/>
  </g>
  <g class="tc-availability-locked">
    <path fill="var(--tc-mark-shadow)" d="M16 3 29 8v7q0 10-13 16Q3 25 3 15V8Z"/>
    <path fill="var(--tc-mark-base)" d="M16 1 29 6v7q0 11-13 17Q3 24 3 13V6Z"/>
    <path fill="var(--tc-mark-facet)" d="M16 3 5 7.4V13q0 9 11 15Z"/>
    <path fill="var(--tc-mark-glyph)" d="M12.5 13v-1.8a3.5 3.5 0 0 1 7 0V13h-2v-1.8a1.5 1.5 0 0 0-3 0V13Z"/>
    <rect x="11" y="13" width="10" height="7.5" rx="2" fill="var(--tc-mark-disc)"/>
    <circle cx="16" cy="16.8" r="1.3" fill="var(--tc-mark-shadow)"/>
  </g>
</svg>`;

export const floatingAvailabilityMark = `<svg class="tc-availability-graphic" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
      <path d="M12 11V8q0-3 3-3h6q3 0 3 3v3"/>
      <rect x="3" y="11" width="30" height="21" rx="5"/>
      <path d="M3 18q15 7 30 0M18 20v5" stroke-linecap="round"/>
    </g>
    <circle cx="29" cy="29" r="11" fill="var(--tc-service-ink)"/>
    <circle cx="29" cy="29" r="9" fill="currentColor"/>
    <g fill="none" stroke="var(--tc-service-ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path class="tc-availability-on" d="m24.5 29 3 3 6-6"/>
      <path class="tc-availability-off" d="M26.5 25.5v7m5-7v7"/>
      <g class="tc-availability-locked">
        <path stroke-width="2" d="M26 29v-2a3 3 0 0 1 6 0v2"/>
        <rect x="24.5" y="28" width="9" height="6" rx="1.5" fill="var(--tc-service-ink)" stroke="none"/>
      </g>
    </g>
  </svg>`;
