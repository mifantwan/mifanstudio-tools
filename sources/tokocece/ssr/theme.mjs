export const themeSwitch = `<button class="tc-theme-switch" type="button" aria-label="Tema tampilan" hidden>
  <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <g class="tc-theme-system">
      <path fill="currentColor" d="M13 22h6v4h5v2H8v-2h5Z"/>
      <rect x="2" y="4" width="28" height="19" rx="3" fill="currentColor"/>
      <rect x="4.5" y="6.5" width="23" height="14" rx="1.5" fill="var(--tc-primary)"/>
      <path fill="var(--tc-theme-sun-glow)" d="M6 6.5h10v14H6A1.5 1.5 0 0 1 4.5 19V8A1.5 1.5 0 0 1 6 6.5Z"/>
    </g>
    <g class="tc-theme-moon">
      <path fill="var(--tc-theme-moon-glow)" d="M17 3a13 13 0 1 0 12 17A12 12 0 0 1 17 3Z"/>
      <path fill="var(--tc-theme-moon-shade)" d="M4 11a13 13 0 0 0 25 9C21 29 5 24 4 11Z"/>
      <path fill="currentColor" d="m24 3 1.4 4.6L30 9l-4.6 1.4L24 15l-1.4-4.6L18 9l4.6-1.4Z"/>
    </g>
    <g class="tc-theme-sun">
      <path fill="currentColor" d="M14 6 16 0l2 6Zm0 20 2 6 2-6ZM6 14l-6 2 6 2Zm20 0 6 2-6 2ZM7.5 10 4.7 4.7 10 7.5Zm17 12 2.8 5.3-5.3-2.8Zm-17 0-2.8 5.3 5.3-2.8Zm17-12 2.8-5.3L22 7.5Z"/>
      <circle cx="16" cy="16" r="8" fill="var(--tc-theme-sun-core)"/>
      <circle cx="15" cy="14.5" r="6.5" fill="var(--tc-theme-sun-glow)"/>
    </g>
  </svg>
</button>`;

export function syncThemeSwitch(html) {
  return html.replace(
    /(<a class="tc-skip-link"[^>]*>[^<]*<\/a>)(?:\s*<button class="tc-theme-switch"[\s\S]*?<\/button>(?:\s*<div id="tc-theme-options"[\s\S]*?<\/div>)?)?/,
    '$1\n  ' + themeSwitch,
  );
}
