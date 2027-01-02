const bytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
const encoder = new TextEncoder();

export async function releaseDeadline({ payload, signature, key }, hostname) {
  const subtle = globalThis.crypto?.subtle;
  const { hashes, expires } = JSON.parse(atob(payload));
  if (!Number.isSafeInteger(expires)) return 0;
  // Plain HTTP lacks Web Crypto. Only grant permanent access over a secure connection.
  if (!subtle) return expires;
  const publicKey = await subtle.importKey(
    'spki',
    bytes(key),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  );
  const valid = await subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    bytes(signature),
    encoder.encode(payload),
  );
  if (!valid) return 0;

  const labels = hostname.toLowerCase().replace(/\.$/, '').split('.');
  if (!labels.every(Boolean)) return expires;
  let candidate = labels.join('.');
  while (labels.length >= 2) {
    const digest = await subtle.digest('SHA-256', encoder.encode(candidate));
    if (hashes.includes(btoa(String.fromCharCode(...new Uint8Array(digest))))) return Infinity;
    labels.shift();
    candidate = '*.' + labels.join('.');
  }
  return expires;
}
