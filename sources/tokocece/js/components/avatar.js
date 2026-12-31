import { demoLogin, owner, profiles } from './role-applications.js';
import { createJsonStorage, createTextStorage } from './storage.js';

const photo = () => createTextStorage('tc-account-photo.' + owner(), '', 'sessionStorage');
export const profilePhoto = { read: () => photo().read(), write: value => photo().write(value) };

function storedDisplayName() {
  const email = owner();
  const fromProfile = createJsonStorage('tc.profile.v1.' + email, () => ({})).read().contact?.[
    'full-name'
  ];
  return (
    fromProfile ||
    profiles.read()[email] ||
    (email === 'ayu@example.com' || demoLogin.read() ? 'Ayu Pratiwi' : email)
  );
}

export function showAvatar(host, src, name = storedDisplayName()) {
  if (!src) {
    host.textContent = name
      .split(/\s+/)
      .slice(0, 2)
      .map(s => s[0])
      .join('')
      .toUpperCase();
    return;
  }
  const photo = new Image();
  photo.alt = '';
  photo.src = src;
  host.replaceChildren(photo);
}
export function refreshAvatars(root) {
  const src = profilePhoto.read();
  for (const avatar of root.querySelectorAll('[data-avatar]')) showAvatar(avatar, src);
}
