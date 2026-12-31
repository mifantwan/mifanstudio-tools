import { owner } from './role-applications.js';
import { contact } from './shared-profile.js';
import { createTextStorage } from './storage.js';

const photo = () => createTextStorage('tc-account-photo.' + owner(), '', 'sessionStorage');
export const profilePhoto = { read: () => photo().read(), write: value => photo().write(value) };
export function showAvatar(host, src) {
  if (!src) {
    host.textContent = (contact()['full-name'] || owner())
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
