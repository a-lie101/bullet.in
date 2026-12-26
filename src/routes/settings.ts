import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import { currentUserId, requireAuth } from '../auth/session.js';
import { AI_CONSENT_VERSION, AI_MODELS, User, toPublicUser } from '../models/user.js';

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

const settingsSchema = z
  .object({
    aiModel: z.enum(AI_MODELS),
    // Agrees to the consent text the person was shown, or null to take that back.
    aiConsentVersion: z
      .literal(AI_CONSENT_VERSION, 'This text has changed. Reload the page to read the new one.')
      .nullable(),
  })
  .partial()
  .strict();

settingsRouter.patch('/', async (req, res) => {
  const input = settingsSchema.parse(req.body);
  if (input.aiConsentVersion && !config.brainDump) {
    throw new HttpError(400, 'Brain dump is off on this server, because anyone can sign up here.');
  }
  const user = await User.findById(currentUserId(req));
  if (!user) throw new HttpError(401, 'Not signed in');

  if (input.aiModel) user.set('settings.aiModel', input.aiModel);
  if (input.aiConsentVersion !== undefined) {
    user.set('settings.aiConsentVersion', input.aiConsentVersion);
    user.set('settings.aiConsentAt', input.aiConsentVersion === null ? null : new Date());
  }
  await user.save();
  res.json({ user: toPublicUser(user) });
});
