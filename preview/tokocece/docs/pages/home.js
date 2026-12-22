// Start fresh on reload, even after using a homepage section link.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (isReload && location.hash) {
  history.replaceState(history.state, '', location.pathname + location.search);
}

window.addEventListener('pageshow', () => {
  if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
});

const menuButton = document.querySelector('.menu');
const mobileNav = document.getElementById('mobile-menu');

function setMobileMenu(open) {
  mobileNav.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMobileMenu(mobileNav.hidden));
mobileNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMobileMenu(false);
});
function dismissMobileMenu(event) {
  if (!mobileNav.hidden && !mobileNav.contains(event.target) && !menuButton.contains(event.target)) {
    setMobileMenu(false);
  }
}
document.addEventListener('pointerdown', dismissMobileMenu);
document.addEventListener('focusin', dismissMobileMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMobileMenu(false);
    menuButton.focus();
  }
});
matchMedia('(max-width: 940px)').addEventListener('change', () => setMobileMenu(false));

const compactRows = matchMedia('(max-width: 740px)');
for (const button of document.querySelectorAll('.section-head .more')) {
  const row = document.getElementById(button.getAttribute('aria-controls'));
  function setExpanded(expanded) {
    row.classList.toggle('is-expanded', expanded);
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? 'Ringkas' : 'Lihat semua';
    button.setAttribute('aria-label', button.textContent + ' ' + row.getAttribute('aria-label'));
    row.scrollLeft = 0;
  }
  setExpanded(false);
  button.addEventListener('click', () => setExpanded(!row.classList.contains('is-expanded')));
  compactRows.addEventListener('change', () => setExpanded(false));
}
