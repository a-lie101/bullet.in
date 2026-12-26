import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

const sessionSecret = required('SESSION_SECRET');
if (sessionSecret.length < 32) {
  throw new Error('SESSION_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32');
}

const isProduction = process.env.NODE_ENV === 'production';
const allowRegistration = process.env.ALLOW_REGISTRATION === 'true';

const syncMinutes = Number(process.env.GITHUB_SYNC_INTERVAL_MINUTES ?? 10);
if (!Number.isFinite(syncMinutes) || syncMinutes < 0) {
  throw new Error('GITHUB_SYNC_INTERVAL_MINUTES must be a number of minutes, or 0 to turn scheduled syncs off.');
}

// || rather than ??: a variable left empty means the default, not a limit of 0.
const aiDailyLimitUsd = Number(process.env.AI_DAILY_LIMIT_USD || 1);
if (!Number.isFinite(aiDailyLimitUsd) || aiDailyLimitUsd < 0) {
  throw new Error('AI_DAILY_LIMIT_USD must be a number of US dollars, such as 1 or 0.50.');
}

export const config = {
  // Production: one server serves the app and the API on PORT.
  // Development: the API runs on API_PORT behind Vite's dev server, which forwards /api to it.
  port: Number((isProduction ? process.env.PORT : process.env.API_PORT) ?? 3000),
  mongodbUri: required('MONGODB_URI'),
  // Used instead of any database name in MONGODB_URI.
  mongodbDbName: process.env.MONGODB_DB_NAME || 'bullet-in',
  sessionSecret,
  isProduction,
  // Self-hosted instances only allow the first account by default.
  // Set ALLOW_REGISTRATION=true to let more people sign up.
  allowRegistration,
  // Brain dump is off where anyone can sign up: keeping other people's dumps needs
  // extra consent and other defaults first (docs/brain-dump/spec.md, §7.6).
  brainDump: !allowRegistration,
  // Set when running behind a reverse proxy (nginx, Caddy, etc.) so secure cookies work.
  trustProxy: process.env.TRUST_PROXY === 'true',
  // GitHub's REST API. Change it for GitHub Enterprise Server (https://<host>/api/v3).
  githubApiUrl: (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, ''),
  // How often to import GitHub issues for every connected account. 0 turns it off.
  githubSyncIntervalMinutes: syncMinutes,
  // The Claude API. Each account uses its own key (see src/ai/).
  anthropicApiUrl: (process.env.ANTHROPIC_API_URL || 'https://api.anthropic.com').replace(/\/+$/, ''),
  // The most each account can spend on AI in a day, in micros (millionths of a US dollar).
  aiDailyLimitMicros: Math.round(aiDailyLimitUsd * 1_000_000),
};
