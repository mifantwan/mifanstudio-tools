import { activeRole, dashboardPath, pendingRole, workRoles } from '../components/account-view.js';
import { demoLogin, identity, rememberWork } from '../components/role-applications.js';
import { clearClientSession, registry } from '../components/client-session.js';
import { previewAccounts } from '../components/login-destination.js';

const labels = { user: 'Pembeli', ...workRoles };
const codes = { user: 'PB', agen: 'AG', mitra: 'MT', partner: 'PW', administrator: 'AD' };

// Switch between independent sample identities. Never add grants to an existing account.
function selectSample(role) {
  let email = [...previewAccounts].find(([, name]) => name === role)?.[0];
  if (role === 'user') email = 'pembeli@contoh.com';
  // A direct visit to the wireframe may have paired the default Ayu fixture.
  if (role === 'partner' && registry.read()?.actor === 'ayu@example.com') email = '';
  if (email === undefined) return false;
  clearClientSession();
  if (!identity.write(email) || !demoLogin.write('yes') || !activeRole.write(role)) return false;
  pendingRole.write('');
  rememberWork(role);
  return true;
}

export function bindRolePreview(shell, role, signal) {
  const member = shell.querySelector('[data-member][data-role-preview]');
  const connection = shell.querySelector('[data-client-page][data-connection-mode="preview"]');
  if (!member && !connection && shell.dataset.connectionMode !== 'preview') return;
  const base = member
    ? new URL(location.href.split('/accounts/')[0] + '/accounts/')
    : new URL('../accounts/', location.href);
  const personal = role === 'partner' && !!shell.querySelector('[data-buyer-view]');
  const current = personal ? 'user' : role;
  const switcher = shell.querySelector('.tc-role-switch') || document.createElement('button');
  switcher.type = 'button';
  switcher.className = 'tc-floating-action tc-role-switch';
  switcher.textContent = codes[current];
  const next = {
    administrator: 'agen',
    agen: 'mitra',
    mitra: 'partner',
    partner: 'user',
    user: 'administrator',
  }[current];
  const personalTarget = current === 'partner' && !connection;
  switcher.title =
    labels[current] + ' · Pratinjau ' + (personalTarget ? 'belanja pribadi' : labels[next]);
  switcher.setAttribute('aria-label', switcher.title);
  switcher.hidden = false;
  if (!switcher.isConnected) shell.append(switcher);
  switcher.addEventListener(
    'click',
    () => {
      if (personalTarget) return location.assign(new URL('../partner/buyer.html', base));
      if (!selectSample(next)) {
        switcher.title = 'Peran tidak dapat disimpan di peramban.';
        switcher.setAttribute('aria-label', switcher.title);
        return;
      }
      location.assign(new URL(dashboardPath(next), base));
    },
    { signal },
  );
  signal.addEventListener(
    'abort',
    () => {
      switcher.hidden = true;
    },
    { once: true },
  );
}

export default function initRolePreview(root = document) {
  const controller = new AbortController();
  bindRolePreview(
    root.body,
    root.querySelector('[data-client-page]') ? 'partner' : 'user',
    controller.signal,
  );
  return () => controller.abort();
}
