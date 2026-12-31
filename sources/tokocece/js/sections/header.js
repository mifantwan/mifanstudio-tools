const mounted = new WeakSet();

export default function initHeaders(root = document) {
  const cleanups = [];
  const doc = root.ownerDocument || root;
  const mobileMedia = matchMedia('(max-width: 58.75rem)');

  for (const menuButton of root.querySelectorAll(
    '.tc-header .menu[aria-controls], [data-mobile-menu-toggle][aria-controls]',
  )) {
    if (mounted.has(menuButton)) continue;
    const mobileNav = doc.getElementById(menuButton.getAttribute('aria-controls'));
    if (!mobileNav) continue;
    mounted.add(menuButton);

    if (mobileNav.tagName === 'DIALOG') {
      const onNavClick = event => {
        if (event.target.closest('a') && mobileNav.open) {
          mobileNav.close();
        }
      };
      const onMediaChange = () => {
        if (!mobileMedia.matches && mobileNav.open) {
          mobileNav.close();
        }
      };

      mobileNav.addEventListener('click', onNavClick);
      mobileMedia.addEventListener('change', onMediaChange);

      cleanups.push(() => {
        if (mobileNav.open) mobileNav.close();
        mobileNav.removeEventListener('click', onNavClick);
        mobileMedia.removeEventListener('change', onMediaChange);
        mounted.delete(menuButton);
      });
      continue;
    }

    const setMobileMenu = open => {
      mobileNav.hidden = !open;
      menuButton.setAttribute('aria-expanded', String(open));
    };

    const onButtonClick = () => setMobileMenu(mobileNav.hidden);
    const onNavClick = event => {
      if (event.target.closest('a')) setMobileMenu(false);
    };
    const dismissMobileMenu = event => {
      if (
        !mobileNav.hidden &&
        !mobileNav.contains(event.target) &&
        !menuButton.contains(event.target)
      ) {
        setMobileMenu(false);
      }
    };
    const onKeydown = event => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        setMobileMenu(false);
        menuButton.focus();
      }
    };
    const onMediaChange = () => setMobileMenu(false);

    menuButton.addEventListener('click', onButtonClick);
    mobileNav.addEventListener('click', onNavClick);
    doc.addEventListener('pointerdown', dismissMobileMenu);
    doc.addEventListener('focusin', dismissMobileMenu);
    doc.addEventListener('keydown', onKeydown);
    mobileMedia.addEventListener('change', onMediaChange);

    cleanups.push(() => {
      setMobileMenu(false);
      menuButton.removeEventListener('click', onButtonClick);
      mobileNav.removeEventListener('click', onNavClick);
      doc.removeEventListener('pointerdown', dismissMobileMenu);
      doc.removeEventListener('focusin', dismissMobileMenu);
      doc.removeEventListener('keydown', onKeydown);
      mobileMedia.removeEventListener('change', onMediaChange);
      mounted.delete(menuButton);
    });
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
