import { dashboardThemeGraphic } from './dashboard-icons.mjs';

export const themeSwitch = `<button class="tc-theme-switch" type="button" aria-label="Tema tampilan" hidden>
  ${dashboardThemeGraphic}
</button>`;

export function syncThemeSwitch(html) {
  return html.replace(
    /(<a class="tc-skip-link"[^>]*>[^<]*<\/a>)(?:\s*<button class="tc-theme-switch"[\s\S]*?<\/button>(?:\s*<div id="tc-theme-options"[\s\S]*?<\/div>)?)?/,
    '$1\n  ' + themeSwitch,
  );
}
