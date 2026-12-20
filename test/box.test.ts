import { createCipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { BoxError, createBox, decryptSecret, encryptSecret } from '../src/auth/secret-box.js';

// Flip a whole byte: changing the last base64url character can touch only
// padding bits, which the decoder ignores.
function flipFirstByte(part: string): string {
  const bytes = Buffer.from(part, 'base64url');
  bytes.writeUInt8(bytes.readUInt8(0) ^ 0xff, 0);
  return bytes.toString('base64url');
}

// What encryptSecret wrote before the v2 format: the same key, no key ID.
function encryptV1(plain: string): string {
  const key = Buffer.from(hkdfSync('sha256', process.env.SESSION_SECRET!, 'bullet.in', 'secret-box v1', 32));
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), data.toString('base64url')].join('.');
}

// The BoxError reason a call fails with.
function failure(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return error instanceof BoxError ? error.reason : `not a BoxError: ${String(error)}`;
  }
  return 'did not throw';
}

const ROOT = 'root-secret-root-secret-root-secret';

describe('createBox', () => {
  const box = createBox({ info: 'test-box v1', root: ROOT });

  it('round-trips text, including empty and non-ASCII text', () => {
    for (const plain of ['', 'buy milk', 'café ☕ 日本語']) {
      expect(box.decrypt(box.encrypt(plain))).toBe(plain);
    }
  });

  it('writes the v2 format, with the key ID and a fresh IV each time', () => {
    const value = box.encrypt('buy milk');
    const [version, keyId, iv, tag] = value.split('.');
    expect(value.split('.')).toHaveLength(5);
    expect(version).toBe('v2');
    expect(box.keyId).toMatch(/^[0-9a-f]{8}$/);
    expect(keyId).toBe(box.keyId);
    expect(Buffer.from(iv!, 'base64url')).toHaveLength(12);
    expect(Buffer.from(tag!, 'base64url')).toHaveLength(16);
    expect(box.encrypt('buy milk')).not.toBe(value);
  });

  it('rejects a changed IV, tag or ciphertext', () => {
    const [version, keyId, iv, tag, data] = box.encrypt('buy milk').split('.');
    expect(failure(() => box.decrypt([version, keyId, flipFirstByte(iv!), tag, data].join('.')))).toBe('tampered');
    expect(failure(() => box.decrypt([version, keyId, iv, flipFirstByte(tag!), data].join('.')))).toBe('tampered');
    expect(failure(() => box.decrypt([version, keyId, iv, tag, flipFirstByte(data!)].join('.')))).toBe('tampered');
  });

  it('rejects a shortened tag rather than checking fewer bytes', () => {
    const [version, keyId, iv, tag, data] = box.encrypt('buy milk').split('.');
    const short = Buffer.from(tag!, 'base64url').subarray(0, 4).toString('base64url');
    expect(failure(() => box.decrypt([version, keyId, iv, short, data].join('.')))).toBe('format');
  });

  it('names a key mismatch, whether the root or the kind of value differs', () => {
    const value = box.encrypt('buy milk');
    const otherRoot = createBox({ info: 'test-box v1', root: 'another-root-another-root-another' });
    const otherInfo = createBox({ info: 'other-box v1', root: ROOT });
    expect(new Set([box.keyId, otherRoot.keyId, otherInfo.keyId]).size).toBe(3);
    expect(failure(() => otherRoot.decrypt(value))).toBe('key');
    expect(failure(() => otherInfo.decrypt(value))).toBe('key');

    // The key ID is only a label: swapping in the right one doesn't help.
    const relabelled = value.replace(`.${box.keyId}.`, `.${otherRoot.keyId}.`);
    expect(failure(() => otherRoot.decrypt(relabelled))).toBe('tampered');
  });

  it('decrypts only with the same associated data', () => {
    const value = box.encrypt('call the dentist', 'user-a:dumps:1');
    expect(box.decrypt(value, 'user-a:dumps:1')).toBe('call the dentist');
    expect(failure(() => box.decrypt(value, 'user-b:dumps:1'))).toBe('tampered');
    expect(failure(() => box.decrypt(value))).toBe('tampered');
    expect(failure(() => box.decrypt(box.encrypt('call the dentist'), 'user-a:dumps:1'))).toBe('tampered');
  });

  it('rejects values it does not recognise', () => {
    const value = box.encrypt('buy milk');
    for (const bad of ['', 'not-a-box', 'v2.x', `${value}.extra`, value.replace(/^v2/, 'v3'), 'v1.a.b']) {
      expect(failure(() => box.decrypt(bad)), bad).toBe('format');
    }
  });

  it('needs a root secret', () => {
    expect(() => createBox({ info: 'test-box v1', root: '' })).toThrow('needs a root secret');
  });
});

describe('secret box', () => {
  it('saves new secrets in the v2 format', () => {
    const value = encryptSecret('ghp_secret');
    expect(value).toMatch(/^v2\.[0-9a-f]{8}\./);
    expect(decryptSecret(value)).toBe('ghp_secret');
  });

  it('still reads tokens saved in the v1 format, and still checks them', () => {
    const saved = encryptV1('ghp_saved_before_v2');
    expect(decryptSecret(saved)).toBe('ghp_saved_before_v2');

    const [version, iv, tag, data] = saved.split('.');
    expect(failure(() => decryptSecret([version, iv, tag, flipFirstByte(data!)].join('.')))).toBe('tampered');
  });
});
