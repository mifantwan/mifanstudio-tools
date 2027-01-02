import { expired } from './release.module.css';
import { releaseDeadline } from './check.js';

// Only the release stylesheet responds to this state. Leave the document and user data intact.
const root = document.documentElement;
const setHidden = hidden => root.classList.toggle(expired, hidden);

function enforce(deadline) {
  if (deadline === Infinity) {
    setHidden(false);
    return;
  }
  let timer;
  function refresh() {
    clearTimeout(timer);
    const remaining = deadline - Date.now();
    setHidden(remaining <= 0);
    if (remaining > 0) {
      timer = setTimeout(refresh, Math.min(remaining, 2147483647));
    } else {
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    }
  }
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
}

releaseDeadline(__TC_RELEASE__, location.hostname).then(enforce, () => setHidden(true));
