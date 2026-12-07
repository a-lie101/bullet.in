import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import { encryptSecret } from '../auth/secret-box.js';
import { currentUserId, requireAuth } from '../auth/session.js';
import { GitHubError, getViewer } from '../github/client.js';
import { SyncError, syncGithub, type SyncSummary } from '../github/sync.js';
import { User } from '../models/user.js';

export const githubRouter = Router();
githubRouter.use(requireAuth);

const tokenSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(1, 'Paste a GitHub token')
      .max(255, "That doesn't look like a GitHub token")
      .regex(/^[A-Za-z0-9_]+$/, "That doesn't look like a GitHub token"),
  })
  .strict();

// Each of these calls GitHub, so keep one account from hammering it.
function perAccountLimit(limit: number) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    keyGenerator: (req) => req.session.userId ?? 'signed-out',
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many GitHub requests. Try again in a minute.' },
  });
}

// Never a 401 here: the board reads that as "signed out of bullet.in".
function syncFailure(error: SyncError): HttpError {
  return new HttpError(error.kind === 'github' ? 502 : 400, error.message);
}

async function githubStatus(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) throw new HttpError(401, 'Not signed in');
  const github = user.github;
  return {
    connected: Boolean(github?.login),
    login: github?.login ?? null,
    connectedAt: github?.connectedAt?.toISOString() ?? null,
    lastSyncAt: github?.lastSyncAt?.toISOString() ?? null,
    lastSyncError: github?.lastSyncError ?? null,
    needsToken: github?.needsToken === true,
    syncIntervalMinutes: config.githubSyncIntervalMinutes,
  };
}

githubRouter.get('/', async (req, res) => {
  res.json({ github: await githubStatus(currentUserId(req)) });
});

// Save a token (connect, or replace the token), then import right away.
githubRouter.put('/token', perAccountLimit(10), async (req, res) => {
  const { token } = tokenSchema.parse(req.body);
  const userId = currentUserId(req);

  let login: string;
  try {
    ({ login } = await getViewer(token));
  } catch (error) {
    if (error instanceof GitHubError) {
      throw error.tokenRejected
        ? new HttpError(400, "GitHub rejected this token. Check that you copied all of it and that it hasn't expired.")
        : new HttpError(502, error.message);
    }
    throw error;
  }

  // Replaces any earlier connection, with its sync status.
  const saved = await User.updateOne(
    { _id: userId },
    { $set: { github: { token: encryptSecret(token), login, connectedAt: new Date() } } },
  );
  if (saved.matchedCount === 0) throw new HttpError(401, 'Not signed in');

  let summary: SyncSummary | null = null;
  let syncError: string | null = null;
  try {
    summary = await syncGithub(userId, { restart: true });
  } catch (error) {
    if (!(error instanceof SyncError)) throw error;
    syncError = error.message;
  }
  res.json({ github: await githubStatus(userId), summary, syncError });
});

githubRouter.post('/sync', perAccountLimit(6), async (req, res) => {
  const userId = currentUserId(req);
  try {
    const summary = await syncGithub(userId);
    res.json({ github: await githubStatus(userId), summary });
  } catch (error) {
    if (error instanceof SyncError) throw syncFailure(error);
    throw error;
  }
});

// Forget the token. Imported cards stay on the board until the user removes them.
githubRouter.delete('/', async (req, res) => {
  await User.updateOne({ _id: currentUserId(req) }, { $unset: { github: 1 } });
  res.status(204).end();
});
