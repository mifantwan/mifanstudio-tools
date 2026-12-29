import { createTextStorage } from './storage.js';

export const profilePhoto = createTextStorage('tc-account-photo', '', 'sessionStorage');
export function showAvatar(host, src) {
  if (!src) {
    host.textContent = 'AP';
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
