import { story } from './story.mjs';

export function editorialPicks(items) {
  const chosen = ['laptop', 'rakit', 'inspeksi']
    .map(id => items.find(item => item.id === id))
    .filter(Boolean);
  return [...chosen, ...items.filter(item => !chosen.includes(item))].slice(0, 3);
}

export function frontPage([lead, ...related]) {
  if (!lead) return '';
  return `<section class="tc-journal-picks" aria-labelledby="journal-picks-title">
    <h2 id="journal-picks-title" class="tc-sr-only">Pilihan redaksi</h2>
    ${story(lead, { lead: true })}
    <div class="tc-edition-column">
      ${related.map(item => story(item, { illustrated: false })).join('')}
    </div>
  </section>`;
}
