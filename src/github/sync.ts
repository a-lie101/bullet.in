import { decryptSecret } from '../auth/secret-box.js';
import { Card } from '../models/card.js';
import { User } from '../models/user.js';
import { GitHubError, getIssue, listOpenAssignedIssues, repoOf, type GitHubIssue } from './client.js';

// Imports the open GitHub issues assigned to a user as cards. GitHub owns an
// imported card's title, description, labels and link; the user owns its
// column, position, due date and notes. Rules:
// - a new open issue becomes a card at the bottom of To do
// - a closed issue moves its card to Done; reopened, back to To do
// - an issue no longer assigned to the user (or deleted, or moved to another
//   repository) loses its card
// A card the user removed stays hidden (dismissedAt) until its issue is gone.

export interface SyncSummary {
  added: number;
  updated: number;
  closed: number;
  reopened: number;
  removed: number;
  // False when there were more open issues than one sync imports.
  complete: boolean;
}

export class SyncError extends Error {
  readonly kind: 'not-connected' | 'needs-token' | 'github';

  constructor(kind: SyncError['kind'], message: string) {
    super(message);
    this.kind = kind;
  }
}

// Issues that left the assigned list are checked one by one; this caps the
// requests per sync. The rest are checked on the next sync.
const MAX_CHECKS = 50;
const MAX_LABELS = 20;
const MAX_LABEL_LENGTH = 50;
const MAX_DESCRIPTION = 20000;
const SHORTENED = '\n\n[Shortened. The full description is on GitHub.]';

type Column = 'todo' | 'done';
type ImportedFields = {
  title: string;
  description: string;
  externalUrl: string | null;
  labels: string[];
  github: { repo: string; number: number; state: 'open' | 'closed' };
};

function fieldsFrom(issue: GitHubIssue): ImportedFields {
  const body = issue.body ?? '';
  const labelNames = issue.labels
    .map((label) => (typeof label === 'string' ? label : (label.name ?? '')).trim().slice(0, MAX_LABEL_LENGTH))
    .filter(Boolean);
  return {
    title: issue.title.trim().slice(0, 300) || `Issue #${issue.number}`,
    description: body.length > MAX_DESCRIPTION ? body.slice(0, MAX_DESCRIPTION - SHORTENED.length) + SHORTENED : body,
    // The board renders this as a link, so only accept web URLs.
    externalUrl: /^https?:\/\//i.test(issue.html_url) ? issue.html_url : null,
    labels: [...new Set(labelNames)].slice(0, MAX_LABELS),
    github: { repo: repoOf(issue), number: issue.number, state: issue.state === 'closed' ? 'closed' : 'open' },
  };
}

type CardDoc = InstanceType<typeof Card>;

// Sets only what changed. Returns whether anything did.
function applyFields(card: CardDoc, fields: ImportedFields): boolean {
  let changed = false;
  for (const key of ['title', 'description', 'externalUrl'] as const) {
    if ((card.get(key) ?? null) !== fields[key]) {
      card.set(key, fields[key]);
      changed = true;
    }
  }
  if ((card.labels ?? []).join('\n') !== fields.labels.join('\n')) {
    card.set('labels', fields.labels);
    changed = true;
  }
  const github = card.github;
  if (!github || github.repo !== fields.github.repo || github.number !== fields.github.number || github.state !== fields.github.state) {
    card.set('github', fields.github);
    changed = true;
  }
  return changed;
}

function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: unknown })?.code === 11000;
}

async function importIssues(userId: string, token: string, login: string): Promise<SyncSummary> {
  const { issues, complete } = await listOpenAssignedIssues(token);
  const summary: SyncSummary = { added: 0, updated: 0, closed: 0, reopened: 0, removed: 0, complete };

  const cards = await Card.find({ userId, source: 'github' });
  const byIssueId = new Map(cards.map((card) => [card.externalId, card]));

  // Bottom of a column, looked up once and then counted up.
  const nextPositions = new Map<Column, number>();
  async function nextPosition(column: Column): Promise<number> {
    let position = nextPositions.get(column);
    if (position === undefined) {
      const last = await Card.findOne({ userId, column, dismissedAt: { $exists: false } })
        .sort({ position: -1 })
        .select('position')
        .lean();
      position = last ? last.position + 1 : 0;
    }
    nextPositions.set(column, position + 1);
    return position;
  }

  const seen = new Set<string>();
  for (const issue of issues) {
    const externalId = String(issue.id);
    if (seen.has(externalId)) continue;
    seen.add(externalId);
    const fields = fieldsFrom(issue);
    const card = byIssueId.get(externalId);

    if (!card) {
      try {
        await Card.create({ userId, source: 'github', externalId, column: 'todo', position: await nextPosition('todo'), ...fields });
        summary.added++;
      } catch (error) {
        // Another sync imported it first.
        if (!isDuplicateKey(error)) throw error;
      }
      continue;
    }

    const wasClosed = card.github?.state === 'closed';
    const changed = applyFields(card, fields);
    if (wasClosed) {
      summary.reopened++;
      if (card.column === 'done' && !card.dismissedAt) {
        card.set({ column: 'todo', position: await nextPosition('todo') });
        card.set('completedAt', undefined);
      }
    } else if (changed) {
      summary.updated++;
    }
    if (card.isModified()) await card.save();
  }

  // Cards whose issue isn't in the list: it was closed, unassigned, deleted or
  // moved, or the list hit its limit. Closed ones are already settled.
  const missing = cards.filter((card) => !seen.has(card.externalId ?? '') && card.github?.state !== 'closed');
  for (const card of missing.slice(0, MAX_CHECKS)) {
    const issue = card.github ? await getIssue(token, card.github.repo, card.github.number) : null;
    // A moved issue answers with a new id: its new card comes from the list.
    const stillMine =
      issue !== null &&
      String(issue.id) === card.externalId &&
      (issue.assignees ?? []).some((assignee) => assignee.login.toLowerCase() === login.toLowerCase());
    if (!issue || !stillMine) {
      await card.deleteOne();
      summary.removed++;
      continue;
    }

    applyFields(card, fieldsFrom(issue));
    if (issue.state === 'closed') {
      summary.closed++;
      if (card.column !== 'done' && !card.dismissedAt) {
        card.set({ column: 'done', position: await nextPosition('done'), completedAt: new Date() });
      }
    }
    if (card.isModified()) await card.save();
  }

  return summary;
}

async function recordFailure(userId: string, login: string, message: string, needsToken: boolean): Promise<void> {
  await User.updateOne(
    { _id: userId, 'github.login': login },
    { $set: { 'github.lastSyncError': message, ...(needsToken ? { 'github.needsToken': true } : {}) } },
  );
}

async function runSync(userId: string): Promise<SyncSummary> {
  const user = await User.findById(userId).select('+github.token').lean();
  const box = user?.github?.token;
  const login = user?.github?.login;
  if (!box || !login) throw new SyncError('not-connected', "GitHub isn't connected.");

  let token: string;
  try {
    token = decryptSecret(box);
  } catch {
    const message = "The saved GitHub token can't be read, for example after SESSION_SECRET changed. Paste it again.";
    await recordFailure(userId, login, message, true);
    throw new SyncError('needs-token', message);
  }

  try {
    const summary = await importIssues(userId, token, login);
    // Only if the same account is still connected.
    await User.updateOne(
      { _id: userId, 'github.login': login },
      { $set: { 'github.lastSyncAt': new Date() }, $unset: { 'github.lastSyncError': 1, 'github.needsToken': 1 } },
    );
    return summary;
  } catch (error) {
    if (error instanceof GitHubError) {
      await recordFailure(userId, login, error.message, error.tokenRejected);
      throw new SyncError(error.tokenRejected ? 'needs-token' : 'github', error.message);
    }
    throw error;
  }
}

const running = new Map<string, Promise<SyncSummary>>();

// One sync per user at a time: a second call shares the running one. With
// restart (after a new token is saved), it waits for that one and starts again.
export function syncGithub(userId: string, options: { restart?: boolean } = {}): Promise<SyncSummary> {
  const current = running.get(userId);
  if (current && !options.restart) return current;
  const promise: Promise<SyncSummary> = (current ? current.catch(() => undefined) : Promise.resolve())
    .then(() => runSync(userId))
    .finally(() => {
      if (running.get(userId) === promise) running.delete(userId);
    });
  running.set(userId, promise);
  return promise;
}
