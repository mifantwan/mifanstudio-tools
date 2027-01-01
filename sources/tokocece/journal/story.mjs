import { postFile } from './routes.mjs';
import { escapeHtml } from '../ssr/format.mjs';
import { themePicture } from '../theme-picture.mjs';

export function story(item, { illustrated = true, lead = false, hidden = false } = {}) {
  const { id, title, category, minutes, topic, excerpt, date, iso } = item;
  const art = illustrated
    ? themePicture(
        `../../assets/images/journal/${topic}.webp`,
        `class="tc-story-art" width="762" height="506" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'}`,
      )
    : '';
  return `<article class="tc-story" data-story="${id}"${hidden ? ' hidden' : ''}>
    <a class="tc-story-link" href="../pages/${postFile(item)}">
      ${art}
      <div class="tc-story-copy">
      <span class="tc-story-category">${escapeHtml(category)}</span>
      <h3>${escapeHtml(title)}</h3>
      ${lead ? `<p>${escapeHtml(excerpt)}</p>` : ''}
      <small><time datetime="${iso}">${date}</time> · ${minutes} menit baca</small>
    </div>
    </a>
  </article>`;
}
