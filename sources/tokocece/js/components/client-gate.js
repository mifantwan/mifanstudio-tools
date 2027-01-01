import { currentRole } from './account-view.js';
import { preferredWork, permittedRoles } from './role-applications.js';
import { clusterId, directPartner } from './regional-directory.js';
import { availabilityOwner } from './preview-staff.js';
import { agenAvailability, setAgenAvailability } from './agent-settings.js';
import {
  connected,
  syncClient,
  clearClientSession,
  registry,
  remainingLease,
  syncedAvailability,
} from './client-session.js';

export function guardDashboard(shell, mount) {
  const role = currentRole();
  const partner =
    shell.querySelector('[data-regional]') ||
    role === 'partner' ||
    ((!role || role === 'user') && preferredWork() === 'partner');
  if (!partner) {
    shell.inert = false;
    return mount();
  }
  const cluster = clusterId();
  const preview = shell.dataset.connectionMode === 'preview';
  const controller = new AbortController();
  const { signal } = controller;
  let dispose,
    timer,
    expiry,
    checking = false;
  const valid = () =>
    connected(cluster, preview, location.hostname) &&
    clusterId() === cluster &&
    permittedRoles()?.has('partner') !== false;
  function lock(state) {
    if (signal.aborted) return;
    shell.inert = true;
    shell.hidden = true;
    clearClientSession();
    controller.abort();
    location.replace('../accounts/client-' + state + '.html');
  }
  async function refresh() {
    if (checking || signal.aborted) return;
    if (!cluster || permittedRoles()?.has('partner') === false) return lock('denied');
    checking = true;
    const state = await syncClient(preview, cluster);
    checking = false;
    if (signal.aborted) return;
    if (state !== 'connected') return lock(state);
    if (!valid()) return lock('expired');
    if (!dispose) {
      shell.inert = false;
      shell.hidden = false;
      dispose = mount();
    }
    if (directPartner()) {
      const account = availabilityOwner('mitra');
      if (agenAvailability(account) !== syncedAvailability()) {
        if (!setAgenAvailability(syncedAvailability(), account)) return lock('offline');
        shell.dispatchEvent(new Event('tc-inspection-availability'));
      }
    }
    clearTimeout(timer);
    clearTimeout(expiry);
    expiry = setTimeout(() => {
      if (!valid()) lock('expired');
    }, remainingLease() + 1);
    timer = setTimeout(refresh, 30000);
  }
  const guard = event => {
    if (!valid()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      lock('expired');
    }
  };
  for (const type of ['click', 'submit', 'change', 'input'])
    shell.addEventListener(type, guard, { capture: true, signal });
  window.addEventListener('offline', () => lock('offline'), { signal });
  window.addEventListener(
    'storage',
    e => {
      if (preview && (e.key === registry.key || !e.key)) {
        if (!valid()) lock('expired');
        else refresh();
      }
    },
    { signal },
  );
  window.addEventListener(
    'pageshow',
    e => {
      if (e.persisted) location.reload();
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) refresh();
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer);
      clearTimeout(expiry);
      dispose?.();
    },
    { once: true },
  );
  refresh();
  return () => controller.abort();
}
