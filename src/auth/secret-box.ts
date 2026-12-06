import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { config } from '../config.js';

// Encrypts secrets kept in the database, such as a GitHub token, with
// AES-256-GCM. The key is derived from SESSION_SECRET, so a self-hoster has
// nothing more to configure. Changing SESSION_SECRET makes saved secrets
// unreadable: people then paste their token again.
const VERSION = 'v1';

let cachedKey: Buffer | undefined;
function key(): Buffer {
  cachedKey ??= Buffer.from(hkdfSync('sha256', config.sessionSecret, 'bullet.in', 'secret-box v1', 32));
  return cachedKey;
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), data.toString('base64url')].join('.');
}

// Throws if the value was tampered with or encrypted with another key.
export function decryptSecret(box: string): string {
  const [version, iv, tag, data] = box.split('.');
  if (version !== VERSION || !iv || !tag || data === undefined) {
    throw new Error('Unrecognised secret format');
  }
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}
