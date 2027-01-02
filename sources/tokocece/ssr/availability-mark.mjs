import { renderAvailabilityMark } from './dashboard-icons.mjs';

export const availabilityMark = renderAvailabilityMark('tc-case-profile');

export function availabilityCard({
  idPrefix = 'inspection-availability',
  gradientId = 'tc-case-profile',
} = {}) {
  return `<section class="tc-agent-availability" aria-labelledby="${idPrefix}-heading">
 <div>
  <h2 id="${idPrefix}-heading">Penerimaan jasa inspeksi</h2>
  <p id="${idPrefix}-note" data-availability-note>Atur penerimaan tugas inspeksi baru.</p>
  <span class="tc-badge" data-availability-badge></span>
 </div>
 <button type="button" class="tc-availability-toggle tc-availability-action" data-toggle-availability data-mode="paused" aria-pressed="false" aria-labelledby="${idPrefix}-heading" aria-describedby="${idPrefix}-note" hidden>
  ${renderAvailabilityMark(gradientId)}
 </button>
</section>`;
}
