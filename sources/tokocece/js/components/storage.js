/**
 * Safe browser storage adapters so UI controllers do not couple to global
 * localStorage/sessionStorage or repeat try/catch parsing logic.
 * Falls back to isolated in-memory stores in non-DOM test runtimes (Node).
 */
const memoryAreas = new Map();

function getMemoryStore(name) {
  let map = memoryAreas.get(name);
  if (!map) {
    map = new Map();
    memoryAreas.set(name, map);
  }
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: key => {
      map.delete(key);
    },
  };
}

function resolveArea(area) {
  try {
    if (typeof area !== 'string') return area;
    const native = globalThis[area];
    if (native && typeof native.getItem === 'function' && typeof native.setItem === 'function') {
      return native;
    }
    if (typeof document === 'undefined') return getMemoryStore(area);
    return null;
  } catch {
    return typeof document === 'undefined' && typeof area === 'string'
      ? getMemoryStore(area)
      : null;
  }
}

export function createTextStorage(key, fallback = '', area = 'localStorage') {
  return {
    read() {
      try {
        return readValue(area, key) ?? fallback;
      } catch {
        return fallback;
      }
    },
    write(value) {
      try {
        const store = resolveArea(area);
        if (!store) return false;
        writeValue(store, area, key, String(value));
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
    key,
    read() {
      try {
        const raw = readValue(area, key);
        if (!raw) return createFallback();
        const parsed = JSON.parse(raw);
        if (validate && !validate(parsed)) return createFallback();
        return parsed;
      } catch {
        return createFallback();
      }
    },
    write(value, { throwOnError = false, intent } = {}) {
      try {
        const store = resolveArea(area);
        if (!store) throw new Error('Storage unavailable');
        writeValue(store, area, key, JSON.stringify(value), intent);
        return true;
      } catch (error) {
        if (throwOnError) throw error;
        return false;
      }
    },
  };
}

// A dashboard may stage related synchronous writes together before committing them.
let transaction;
export function useWriteReview(adapter, signal) {
  transaction = adapter;
  signal.addEventListener(
    'abort',
    () => {
      if (transaction === adapter) transaction = null;
    },
    { once: true },
  );
}
function readValue(area, key) {
  return transaction?.peek(area, key) ?? resolveArea(area)?.getItem(key);
}
function writeValue(store, area, key, value, intent) {
  if (!transaction?.stage(area, key, value, store.getItem(key), intent)) store.setItem(key, value);
}
