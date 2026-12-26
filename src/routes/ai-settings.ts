import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../http-error.js';
import { budgetToday } from '../ai/budget.js';
import { checkKey, createClient } from '../ai/client.js';
import { saveKey, withSavedKey } from '../ai/key.js';
import { modelChoices } from '../ai/models.js';
import { currentUserId, requireAuth } from '../auth/session.js';
import { config } from '../config.js';
import { perAccountLimit } from '../http/rate-limit.js';
import { DEFAULT_AI_MODEL, User } from '../models/user.js';

export const aiSettingsRouter = Router();
aiSettingsRouter.use(requireAuth);

const NOT_A_KEY = "That doesn't look like a complete Anthropic API key. They start with sk-ant-.";

const keySchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(1, 'Paste an Anthropic API key')
      .max(255, NOT_A_KEY)
      .refine((key) => !key.startsWith('sk-ant-admin'), "That's an admin key, which can't use Claude. Use a normal API key.")
      // From `claude setup-token`. It could work, but it uses a Claude plan, not an API account.
      .refine((key) => !key.startsWith('sk-ant-oat'), "That's a Claude sign-in token. Use an API key from the Claude Console.")
      // Real keys are around 100 characters long.
      .regex(/^sk-ant-[A-Za-z0-9_-]{40,}$/, NOT_A_KEY),
  })
  .strict();

// Saving and testing both ask Anthropic about a key, so they share one count.
const limitKeyChecks = perAccountLimit(10, 'Too many API key checks. Try again in a minute.');

// Never includes the key itself.
async function aiStatus(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, 'Not signed in');
  const model = user.settings?.aiModel ?? DEFAULT_AI_MODEL;
  return {
    connected: Boolean(user.anthropic?.keyHint),
    keyHint: user.anthropic?.keyHint ?? null,
    needsKey: user.anthropic?.needsKey === true,
    budget: await budgetToday(userId),
    model,
    models: modelChoices(model),
    brainDump: config.brainDump,
    consentVersion: user.settings?.aiConsentVersion ?? null,
  };
}

aiSettingsRouter.get('/', async (req, res) => {
  res.json({ ai: await aiStatus(currentUserId(req)) });
});

// Saves the key only once Anthropic has accepted it, so a bad key never
// replaces a good one.
aiSettingsRouter.put('/key', limitKeyChecks, async (req, res) => {
  const { key } = keySchema.parse(req.body);
  const userId = currentUserId(req);
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, 'Not signed in');

  await checkKey(createClient(key), user.settings?.aiModel ?? DEFAULT_AI_MODEL);
  await saveKey(userId, key);
  res.json({ ai: await aiStatus(userId) });
});

// Asks Anthropic about the saved key again, for example after re-enabling it in
// the Claude Console.
aiSettingsRouter.post('/test', limitKeyChecks, async (req, res) => {
  const userId = currentUserId(req);
  await withSavedKey(userId, checkKey);
  res.json({ ai: await aiStatus(userId) });
});

aiSettingsRouter.delete('/key', async (req, res) => {
  await User.updateOne({ _id: currentUserId(req) }, { $unset: { anthropic: 1 } });
  res.status(204).end();
});
