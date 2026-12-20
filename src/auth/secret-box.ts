import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { config } from '../config.js';

// Encrypts values kept in the database with AES-256-GCM. Each kind of value
// gets its own key, derived with HKDF from a root secret and the box's `info`.
// Optional associated data ties a value to where it's stored: decrypting it
// anywhere else fails, so it can't be copied into another user's document.
//
// Format: v2.<keyId>.<iv>.<tag>.<data>. The key ID is the first 8 hex
// characters of the key's SHA-256 hash, so a value encrypted under another
// root, for example before SESSION_SECRET changed, fails with a clear error.
// Values in the older v1 format (no key ID) still decrypt.
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class BoxError extends Error {
  constructor(
    readonly reason: 'format' | 'key' | 'tampered',
    message: string,
  ) {
    super(message);
    this.name = 'BoxError';
  }
}

export interface Box {
  readonly keyId: string;
  encrypt(plain: string, associatedData?: string): string;
  // Throws a BoxError if the value is malformed, was encrypted with another
  // key, was changed, or is decrypted with different associated data.
  decrypt(value: string, associatedData?: string): string;
}

export function createBox({ info, root }: { info: string; root: string }): Box {
  if (!root) throw new Error(`The ${info} box needs a root secret`);
  const key = Buffer.from(hkdfSync('sha256', root, 'bullet.in', info, 32));
  const keyId = createHash('sha256').update(key).digest('hex').slice(0, 8);

  return {
    keyId,

    encrypt(plain, associatedData = '') {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES });
      if (associatedData) cipher.setAAD(Buffer.from(associatedData, 'utf8'));
      const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
      const tag = cipher.getAuthTag();
      return ['v2', keyId, iv.toString('base64url'), tag.toString('base64url'), data.toString('base64url')].join('.');
    },

    decrypt(value, associatedData = '') {
      const parts = value.split('.');
      let encoded: string[];
      if (parts[0] === 'v2' && parts.length === 5) {
        if (parts[1] !== keyId) {
          throw new BoxError('key', 'This value was encrypted with a different key');
        }
        encoded = parts.slice(2);
      } else if (parts[0] === 'v1' && parts.length === 4) {
        encoded = parts.slice(1);
      } else {
        throw new BoxError('format', 'Unrecognised encrypted value');
      }

      const [iv, tag, data] = encoded.map((part) => Buffer.from(part, 'base64url'));
      // A shorter tag would be easier to forge, so accept only the full 16 bytes.
      if (iv?.length !== IV_BYTES || tag?.length !== TAG_BYTES || !data) {
        throw new BoxError('format', 'Unrecognised encrypted value');
      }
      const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_BYTES });
      decipher.setAuthTag(tag);
      if (associatedData) decipher.setAAD(Buffer.from(associatedData, 'utf8'));
      try {
        return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
      } catch {
        throw new BoxError('tampered', 'This value was changed, or belongs somewhere else');
      }
    },
  };
}

// Secrets such as a GitHub token. Rooted in SESSION_SECRET, so a self-hoster
// has nothing more to configure. Changing SESSION_SECRET makes saved secrets
// unreadable: people then paste their token again.
const secretBox = createBox({ info: 'secret-box v1', root: config.sessionSecret });

export function encryptSecret(plain: string): string {
  return secretBox.encrypt(plain);
}

export function decryptSecret(value: string): string {
  return secretBox.decrypt(value);
}
