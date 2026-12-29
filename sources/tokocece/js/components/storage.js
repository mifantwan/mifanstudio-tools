/**
 * Safe browser storage adapters so UI controllers do not couple to global
 * localStorage/sessionStorage or repeat try/catch parsing logic.
 */
function resolveArea(area) {
  try {
    return typeof area === 'string' ? globalThis[area] : area;
  } catch {
    return null;
  }
}

export function createTextStorage(key, fallback = '', area = 'localStorage') {
  return {
    read() {
      try {
        return resolveArea(area)?.getItem(key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    write(value) {
      try {
        const store = resolveArea(area);
        if (!store) return false;
        store.setItem(key, String(value));
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function createJsonStorage(
  key,
  createFallback = () => [],
  area = 'sessionStorage',
  validate = null,
) {
  return {
    read() {
      try {
        const raw = resolveArea(area)?.getItem(key);
        if (!raw) return createFallback();
        const parsed = JSON.parse(raw);
        if (validate && !validate(parsed)) return createFallback();
        return parsed;
      } catch {
        return createFallback();
      }
    },
    write(value, { throwOnError = false } = {}) {
      try {
        const store = resolveArea(area);
        if (!store) throw new Error('Storage unavailable');
        store.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        if (throwOnError) throw error;
        return false;
      }
    },
  };
}
