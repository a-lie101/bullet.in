import type Anthropic from '@anthropic-ai/sdk';
import { decryptSecret, encryptSecret } from '../auth/secret-box.js';
import { HttpError } from '../http-error.js';
import { DEFAULT_AI_MODEL, User, type AiModel } from '../models/user.js';
import { AiError, createClient } from './client.js';

// Shortens a key the way the Claude Console lists it ("sk-ant-api03-R2D...igAA"),
// so the saved one can be found there.
function hint(apiKey: string): string {
  return `${apiKey.slice(0, 16)}...${apiKey.slice(-4)}`;
}

// Replaces any earlier key, and its needsKey flag. Check the key first (checkKey).
export async function saveKey(userId: string, apiKey: string): Promise<void> {
  const saved = await User.updateOne(
    { _id: userId },
    { $set: { anthropic: { apiKey: encryptSecret(apiKey), keyHint: hint(apiKey) } } },
  );
  if (saved.matchedCount === 0) throw new HttpError(401, 'Not signed in');
}

// Calls Claude with the account's saved key and chosen model, and keeps its
// needsKey flag up to date with whether Anthropic accepts the key.
export async function withSavedKey<T>(
  userId: string,
  call: (client: Anthropic, model: AiModel) => Promise<T>,
): Promise<T> {
  const user = await User.findById(userId).select('+anthropic.apiKey').lean();
  const encryptedKey = user?.anthropic?.apiKey;
  if (!encryptedKey) throw new AiError('no-key', 'Add your Anthropic API key first.');

  // Matching on the encrypted key leaves the flag alone if another key was
  // saved in the meantime.
  const setNeedsKey = (needsKey: boolean) =>
    User.updateOne({ _id: userId, 'anthropic.apiKey': encryptedKey }, { $set: { 'anthropic.needsKey': needsKey } });

  let apiKey: string;
  try {
    apiKey = decryptSecret(encryptedKey);
  } catch {
    await setNeedsKey(true);
    throw new AiError(
      'bad-key',
      "Your saved API key can't be read, for example because SESSION_SECRET changed. Paste it again.",
    );
  }

  let result: T;
  try {
    result = await call(createClient(apiKey), user.settings?.aiModel ?? DEFAULT_AI_MODEL);
  } catch (error) {
    if (error instanceof AiError && error.kind === 'bad-key') await setNeedsKey(true);
    throw error;
  }
  if (user.anthropic?.needsKey) await setNeedsKey(false);
  return result;
}
