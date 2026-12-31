import { createJsonStorage } from './storage.js';

export function storeBrand(code) {
  return createJsonStorage('tc.store-brand.v1.' + code, () => ({}));
}
