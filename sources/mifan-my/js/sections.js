import announcement from './components/announcement.js';
import navigation from './components/navigation.js';
import navigationFloating from './components/navigation-floating.js';

function init() {
    announcement();
    navigation();
    navigationFloating();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}
