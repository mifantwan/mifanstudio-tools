import customSelect from './components/custom-select.js';
import floatingWidget from './components/floating-widget.js';
import notifications from './components/notifications.js';

function init() {
    customSelect();
    floatingWidget();
    notifications();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}
