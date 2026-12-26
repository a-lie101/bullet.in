import { inspect } from 'node:util';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { checkKey, createClient } from '../src/ai/client.js';
import { errorHandler } from '../src/error-handler.js';
import { syncEveryone } from '../src/github/scheduler.js';
import { SyncError, syncGithub } from '../src/github/sync.js';
import { describeError } from '../src/log.js';
import { User } from '../src/models/user.js';
import { anthropicError, createFakeAnthropic } from './helpers/fake-anthropic.js';

vi.mock('../src/github/sync.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/github/sync.js')>();
  return { ...actual, syncGithub: vi.fn() };
});

// Stands in for anything a person wrote or a service sent back: dump text,
// card titles, prompts, model output, API response bodies.
const CANARY = 'CANARY-7Q';

let consoleError: MockInstance;
let consoleSpies: MockInstance[];

// Everything any console method was given, objects expanded in full.
function everythingLogged(): string {
  return consoleSpies.flatMap((spy) => spy.mock.calls.map((args) => inspect(args, { depth: null }))).join('\n');
}

beforeEach(() => {
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  consoleSpies = [
    consoleError,
    ...(['log', 'info', 'warn', 'debug', 'trace'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    ),
  ];
  vi.mocked(syncGithub).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The ways an error can carry text: its message, extra properties, a cause, a
// message with lines that look like stack frames, its name and kind, a list
// of errors, and values thrown that aren't errors at all.
function canaryErrors(): Array<[string, unknown]> {
  const renamed = Object.assign(new Error('Sort failed'), { kind: `about ${CANARY}` });
  renamed.name = `Sort failed for ${CANARY}`;
  return [
    [
      'an API error with its request and response',
      Object.assign(new Error(`400 {"error": "${CANARY}"}`), {
        status: 500,
        error: { message: CANARY },
        request: { body: { prompt: CANARY } },
        headers: { 'x-api-key': CANARY },
      }),
    ],
    ['an error with a cause', new Error('Sort failed', { cause: new Error(CANARY) })],
    ['a message with lines that look like frames', new Error(`Sort failed\n    at ${CANARY} (file:///app.js:1:1)`)],
    ['an error whose name and kind quote text', renamed],
    ['a list of errors', new AggregateError([new Error(CANARY)], `Several failed: ${CANARY}`)],
    ['a thrown string', `Sort failed for ${CANARY}`],
    ['a thrown object', { message: CANARY, body: { text: CANARY } }],
  ];
}

describe('error handler log', () => {
  it.each(canaryErrors())('keeps the text of %s out of the log', async (_label, thrown) => {
    const app = express();
    app.get('/fail', () => {
      throw thrown;
    });
    app.use(errorHandler);

    const response = await request(app).get('/fail').expect(500);
    expect(response.body).toEqual({ error: 'Something went wrong' });
    expect(everythingLogged()).not.toContain(CANARY);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(everythingLogged()).toContain('Request failed:');
  });

  it('still logs the class, kind, status and where the error was thrown', () => {
    const error = Object.assign(new Error(CANARY), { kind: 'needs-token', status: 502 });
    error.name = 'SyncError';
    const [summary, ...frames] = describeError('GitHub sync failed', error).split('\n');
    expect(summary).toBe('GitHub sync failed: SyncError (kind needs-token, status 502)');
    expect(frames.length).toBeGreaterThan(0);
    expect(frames[0]).toMatch(/^ {4}at .*logging\.test\.ts:\d+:\d+/);
    expect(frames.join('\n')).not.toContain(CANARY);
  });

  it('never throws while describing an error', () => {
    const hostile = new Error('Sort failed');
    Object.defineProperty(hostile, 'stack', {
      get() {
        throw new Error(CANARY);
      },
    });
    expect(describeError('Request failed', hostile)).toBe("Request failed: an error that couldn't be described");
  });
});

describe('GitHub sync log', () => {
  // User.find(...).select('_id').lean(), resolving to these accounts.
  const findUsers = (users: Array<{ _id: string }>) =>
    ({ select: () => ({ lean: async () => users }) }) as unknown as ReturnType<typeof User.find>;

  it("keeps a failed sync's error text out of the log", async () => {
    vi.spyOn(User, 'find').mockReturnValue(findUsers([{ _id: 'user-1' }]));
    vi.mocked(syncGithub).mockRejectedValueOnce(
      Object.assign(new Error(`Issue "${CANARY}" failed`), { response: { body: CANARY } }),
    );

    await syncEveryone();
    expect(syncGithub).toHaveBeenCalledWith('user-1');
    expect(everythingLogged()).not.toContain(CANARY);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(everythingLogged()).toContain('GitHub sync failed: Error');
  });

  it("keeps the error text out when listing accounts fails", async () => {
    vi.spyOn(User, 'find').mockImplementation(() => {
      throw new Error(`Query for ${CANARY} failed`);
    });

    await syncEveryone();
    expect(everythingLogged()).not.toContain(CANARY);
    expect(consoleError).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a sync error, which the board shows instead', async () => {
    vi.spyOn(User, 'find').mockReturnValue(findUsers([{ _id: 'user-1' }]));
    vi.mocked(syncGithub).mockRejectedValueOnce(new SyncError('github', CANARY));

    await syncEveryone();
    expect(everythingLogged()).toBe('');
  });
});

describe('Claude API log', () => {
  const anthropic = createFakeAnthropic();
  const key = `sk-ant-api03-${CANARY}`;

  beforeEach(() => {
    anthropic.reset();
    anthropic.validKeys.add(key);
    vi.stubGlobal('fetch', anthropic.fetch);
    // Makes the SDK print whole requests and responses, unless the client says otherwise.
    vi.stubEnv('ANTHROPIC_LOG', 'debug');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('logs nothing when a call works', async () => {
    await checkKey(createClient(key), 'claude-haiku-5-5');
    expect(everythingLogged()).toBe('');
  });

  const page = (type: string) => new Response(`{"${CANARY}`, { headers: { 'Content-Type': type } });
  it.each<[string, () => Response | Promise<Response>]>([
    ['a refused request', () => anthropicError(400, 'invalid_request_error', CANARY)],
    ['a rejected key', () => anthropicError(401, 'authentication_error', CANARY)],
    ['a billing problem', () => anthropicError(402, 'billing_error', CANARY)],
    ['a missing permission', () => anthropicError(403, 'permission_error', CANARY)],
    ['a missing model', () => anthropicError(404, 'not_found_error', CANARY)],
    ['a rate limit', () => anthropicError(429, 'rate_limit_error', CANARY)],
    ['a server error', () => anthropicError(500, 'api_error', CANARY)],
    ['a failed connection', () => Promise.reject(new TypeError(CANARY))],
    ['a web page', () => page('text/html')],
    ['broken JSON', () => page('application/json')],
  ])('keeps the text of %s out of the log and the answer', async (_label, reply) => {
    anthropic.nextReply = reply;
    const app = express();
    app.get('/check', async () => {
      await checkKey(createClient(key), 'claude-haiku-5-5');
    });
    app.use(errorHandler);

    const response = await request(app).get('/check');
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).not.toBe(401);
    expect(response.text).not.toContain(CANARY);
    expect(everythingLogged()).toBe('');
  });
});
