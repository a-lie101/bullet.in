import { config } from '../config.js';
import { logError } from '../log.js';
import { User } from '../models/user.js';
import { SyncError, syncGithub } from './sync.js';

let sweeping = false;

// Syncs every connected account in turn. Accounts whose token GitHub rejected
// are skipped until a new token is saved; their error shows on the board.
// Exported for tests.
export async function syncEveryone(): Promise<void> {
  if (sweeping) return;
  sweeping = true;
  try {
    const users = await User.find({ 'github.login': { $exists: true }, 'github.needsToken': { $ne: true } })
      .select('_id')
      .lean();
    for (const user of users) {
      try {
        await syncGithub(String(user._id));
      } catch (error) {
        // SyncErrors are saved on the account for the board to show.
        if (!(error instanceof SyncError)) logError('GitHub sync failed', error);
      }
    }
  } catch (error) {
    logError('GitHub sync failed', error);
  } finally {
    sweeping = false;
  }
}

export function startGithubScheduler(): void {
  const minutes = config.githubSyncIntervalMinutes;
  if (minutes <= 0) return;
  const timer = setInterval(() => void syncEveryone(), minutes * 60_000);
  // Don't keep the process alive just for this.
  timer.unref();
}
