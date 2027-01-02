import { dashboardThemeGraphic } from './dashboard-icons.mjs';
const storefrontGraphic = `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <g class="tc-theme-system">
      <rect x="1" y="4" width="30" height="20" rx="4" fill="currentColor"/>
      <rect x="4" y="7" width="24" height="14" rx="2" fill="var(--tc-primary)"/>
      <path fill="var(--tc-theme-sun-glow)" d="M4 19Q11 9 26 7H6a2 2 0 0 0-2 2Z"/>
      <path stroke="currentColor" stroke-linecap="round" stroke-width="3" d="M16 24v4m-6 0h12"/>
    </g>
    <g class="tc-theme-moon">
      <path fill="var(--tc-theme-moon-glow)" d="M16 2a14 14 0 1 0 14 17A12 12 0 0 1 16 2Z"/>
      <path fill="var(--tc-theme-moon-shade)" d="M3 11a14 14 0 0 0 27 8Q12 35 3 11Z"/>
      <path fill="currentColor" d="m24 2 1.8 5.2L31 9l-5.2 1.8L24 16l-1.8-5.2L17 9l5.2-1.8Z"/>
    </g>
    <g class="tc-theme-sun">
      <path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/>
      <circle cx="16" cy="16" r="8.5" fill="var(--tc-theme-sun-core)"/>
      <circle cx="15.5" cy="15" r="7.4" fill="var(--tc-theme-sun-glow)"/>
      <path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M11 15q1-4 5-4"/>
    </g>
  </svg>`;
const switchButton =
  graphic => `<button class="tc-theme-switch" type="button" aria-label="Tema tampilan" hidden>
  ${graphic}
</button>`;

export const themeSwitch = switchButton(storefrontGraphic);
export const dashboardThemeSwitch = switchButton(dashboardThemeGraphic);

export function syncThemeSwitch(html, button = themeSwitch) {
  return html.replace(
    /(<a class="tc-skip-link"[^>]*>[^<]*<\/a>)(?:\s*<button class="tc-theme-switch"[\s\S]*?<\/button>(?:\s*<div id="tc-theme-options"[\s\S]*?<\/div>)?)?/,
    '$1\n  ' + button,
  );
}
