// Both dashboard shells display the same personal history, separate from work orders.
export function personalFile(key = '', tab = '') {
  return key ? 'personal-' + key + '-' + tab + '.html' : 'personal.html';
}
