const desktopMenu = document.querySelector('.tc-mega');
const desktopWidth = matchMedia('(min-width: 941px)');
let activeTrigger;

function closeMenu(restoreFocus = false) {
  if (!activeTrigger) return;
  const trigger = activeTrigger;
  activeTrigger = null;
  trigger.setAttribute('aria-expanded', 'false');
  document.getElementById(trigger.getAttribute('aria-controls')).hidden = true;
  if (restoreFocus) trigger.focus({ preventScroll: true });
}

desktopMenu.addEventListener('click', event => {
  const trigger = event.target.closest('.tc-mega-trigger');
  if (trigger && desktopWidth.matches) {
    const wasOpen = trigger === activeTrigger;
    closeMenu();
    if (wasOpen) return;
    activeTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    panel.hidden = false;
    panel.scrollTop = 0;
  } else if (event.target.closest('.tc-mega-close')) {
    closeMenu(true);
  } else if (!event.target.closest('.tc-mega-panel') || event.target.closest('a')) {
    closeMenu();
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu(true);
});
function closeOutside(event) {
  if (!desktopMenu.contains(event.target)) closeMenu();
}
document.addEventListener('pointerdown', closeOutside);
document.addEventListener('focusin', closeOutside);
desktopWidth.addEventListener('change', () => closeMenu());
