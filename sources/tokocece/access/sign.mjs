import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const week = 7 * 24 * 60 * 60 * 1000;

// Use the same exact names and leading wildcards as the Nginx host maps.
export function signRelease(source = readFileSync(new URL('hosts.map', import.meta.url), 'utf8')) {
  const hosts = source
    .replace(/#.*/g, '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (!hosts.length) throw new Error('Empty Toko Cece host list');
  const hashes = hosts.map(line => {
    const match = /^((?:\*\.)?(?:[a-z0-9-]+\.)+[a-z0-9-]+)\s+1;$/.exec(line);
    if (!match || match[1].split('.').some(label => /^-|-$/.test(label) || label.length > 63)) {
      throw new Error('Invalid hosts.map entry ' + line);
    }
    return createHash('sha256').update(match[1]).digest('base64');
  });

  // A fresh key signs just this build. Never persist or bundle the private key.
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const expires = Date.now() + week;
  const payload = Buffer.from(JSON.stringify({ hashes, expires })).toString('base64');
  const signature = sign('sha256', Buffer.from(payload), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return {
    payload,
    signature: signature.toString('base64'),
    key: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
  };
}
