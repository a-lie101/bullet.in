import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { budgetToday, reserveBudget } from '../src/ai/budget.js';
import { saveKey } from '../src/ai/key.js';
import { hashPassword } from '../src/auth/password.js';
import { createBox, decryptSecret } from '../src/auth/secret-box.js';
import { config } from '../src/config.js';
import { AiUsage } from '../src/models/ai-usage.js';
import { User } from '../src/models/user.js';
import { CONSENT_VERSION } from '../web/src/brain-dump/BrainDumpConsent.js';
import { GOOD_KEY, OTHER_KEY, anthropicError, createFakeAnthropic } from './helpers/fake-anthropic.js';

let mongo: MongoMemoryServer;
let app: Express;
const anthropic = createFakeAnthropic();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'bullet-in-ai-test' });
  const { createApp } = await import('../src/app.js');
  app = createApp();
  await AiUsage.init(); // The unique index, which the server also builds when it starts.
  vi.stubGlobal('fetch', anthropic.fetch);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  anthropic.reset();
});

type Agent = ReturnType<typeof request.agent>;

async function signedIn(): Promise<Agent> {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ email: 'me@example.com', password: 'correct horse battery' }).expect(201);
  return agent;
}

async function withKey(): Promise<Agent> {
  const agent = await signedIn();
  await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(200);
  anthropic.calls = [];
  return agent;
}

async function aiStatus(agent: Agent) {
  return (await agent.get('/api/settings/ai').expect(200)).body.ai;
}

async function storedKey(email = 'me@example.com'): Promise<string | null> {
  const user = await User.findOne({ email }).select('+anthropic.apiKey').lean();
  return user?.anthropic?.apiKey ?? null;
}

describe('saving an Anthropic key', () => {
  it('requires a signed-in user on every route', async () => {
    await request(app).get('/api/settings/ai').expect(401);
    await request(app).put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(401);
    // Before the key's format is looked at.
    await request(app).put('/api/settings/ai/key').send({ key: 'not a key' }).expect(401);
    await request(app).post('/api/settings/ai/test').expect(401);
    await request(app).delete('/api/settings/ai/key').expect(401);
    expect(anthropic.calls).toEqual([]);
  });

  it('starts with no key and an unspent budget', async () => {
    const agent = await signedIn();
    const { budget, models, ...rest } = await aiStatus(agent);
    expect(rest).toEqual({
      connected: false,
      keyHint: null,
      needsKey: false,
      model: 'claude-haiku-5-5',
      brainDump: true,
      consentVersion: null,
    });
    expect(models.map((model: { id: string }) => model.id)).toEqual([
      'claude-haiku-5-5',
      'claude-sonnet-5-6',
      'claude-opus-5-6',
    ]);
    expect(budget).toMatchObject({ spentMicros: 0, limitMicros: 1_000_000 });
    expect(budget.resetsAt).toMatch(/T00:00:00\.000Z$/);
    expect(Date.parse(budget.resetsAt)).toBeGreaterThan(Date.now());
  });

  it('checks the key with Anthropic, then saves it encrypted', async () => {
    const agent = await signedIn();
    const response = await agent.put('/api/settings/ai/key').send({ key: `  ${GOOD_KEY}\n` }).expect(200);
    expect(response.body.ai).toMatchObject({ connected: true, keyHint: 'sk-ant-api03-R2D...igAA', needsKey: false });

    // One free request, for the default model, with this key and no other.
    expect(anthropic.calls).toEqual([
      {
        method: 'GET',
        url: 'http://anthropic.invalid/v1/models/claude-haiku-5-5',
        authorization: `Bearer ${GOOD_KEY}`,
        xApiKey: null,
      },
    ]);

    const encrypted = await storedKey();
    expect(encrypted).toMatch(/^v2\./);
    expect(decryptSecret(encrypted!)).toBe(GOOD_KEY);
    // Queries leave it out unless they ask for it.
    expect((await User.findOne().lean())?.anthropic).toEqual({ keyHint: 'sk-ant-api03-R2D...igAA' });
  });

  it('never sends the key back, encrypted or not', async () => {
    const agent = await withKey();
    const encrypted = await storedKey();
    const responses = await Promise.all([
      agent.get('/api/settings/ai'),
      agent.post('/api/settings/ai/test'),
      agent.get('/api/auth/me'),
      agent.patch('/api/settings').send({ aiModel: 'claude-sonnet-5-6' }),
    ]);
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(response.text).not.toContain(GOOD_KEY);
      expect(response.text).not.toContain(encrypted);
    }
  });

  it('checks the model chosen in settings', async () => {
    const agent = await signedIn();
    await agent.patch('/api/settings').send({ aiModel: 'claude-opus-5-6' }).expect(200);
    await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(200);
    expect(anthropic.calls.map((call) => call.url)).toEqual(['http://anthropic.invalid/v1/models/claude-opus-5-6']);
  });

  it("doesn't save a rejected key, sign anyone out or lose the earlier key", async () => {
    const agent = await signedIn();
    const first = await agent.put('/api/settings/ai/key').send({ key: OTHER_KEY }).expect(400);
    expect(first.body.error).toMatch(/^Anthropic rejected this API key/);
    expect(await storedKey()).toBeNull();
    await agent.get('/api/auth/me').expect(200);

    await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(200);
    await agent.put('/api/settings/ai/key').send({ key: OTHER_KEY }).expect(400);
    expect(await aiStatus(agent)).toMatchObject({ connected: true, keyHint: 'sk-ant-api03-R2D...igAA', needsKey: false });
    expect(decryptSecret((await storedKey())!)).toBe(GOOD_KEY);
  });

  it.each([
    ['nothing', { key: '  ' }, /^Paste an Anthropic API key$/],
    ['an admin key', { key: GOOD_KEY.replace('api03', 'admin01') }, /admin key/],
    ['a Claude sign-in token', { key: GOOD_KEY.replace('api03', 'oat01') }, /sign-in token/],
    ["another service's key", { key: 'ghp_valid0token0for0tests' }, /doesn't look like/],
    ['part of a key', { key: GOOD_KEY.slice(0, 30) }, /doesn't look like/],
    ['a key with other text around it', { key: `ANTHROPIC_API_KEY=${GOOD_KEY}` }, /doesn't look like/],
    ['a very long value', { key: `sk-ant-api03-${'x'.repeat(250)}` }, /doesn't look like/],
    ['an unknown field', { key: GOOD_KEY, model: 'claude-opus-5-6' }, /model/],
  ])('refuses %s without asking Anthropic', async (_label, body, message) => {
    const agent = await signedIn();
    const response = await agent.put('/api/settings/ai/key').send(body).expect(400);
    expect(response.body.error).toMatch(message);
    expect(anthropic.calls).toEqual([]);
    expect(await storedKey()).toBeNull();
  });

  const SAID = 'Text from Anthropic that is not for the board';
  it.each([
    ['a refused request', 400, /single workspace.*spending limit/, () => anthropicError(400, 'invalid_request_error', SAID)],
    ['an organization on hold', 400, /on hold/, () => anthropicError(400, 'invalid_request_error', SAID, 'organization_on_hold')],
    ['a billing problem', 400, /billing problem/, () => anthropicError(402, 'billing_error', SAID)],
    ['a key without permission', 400, /isn't allowed/, () => anthropicError(403, 'permission_error', SAID)],
    ['a missing model', 400, /can't use Claude Haiku 5\.5/, () => anthropicError(404, 'not_found_error', SAID)],
    ['a rate limit', 503, /Try again in a minute.*spending limits/, () => anthropicError(429, 'rate_limit_error', SAID)],
    ['a spending limit', 503, /has reached its spending limit/, () => anthropicError(429, 'rate_limit_error', SAID, 'enforced_spend_limit_reached')],
    ['a proxy timeout', 502, /having problems/, () => new Response(SAID, { status: 408 })],
    ['a server error', 502, /having problems/, () => anthropicError(500, 'api_error', SAID)],
    ['an overloaded API', 502, /having problems/, () => anthropicError(529, 'overloaded_error', SAID)],
    ['a failed connection', 502, /Couldn't reach Anthropic/, () => Promise.reject(new TypeError(SAID))],
    ['a web page', 502, /unexpected answer/, () => new Response(SAID, { headers: { 'Content-Type': 'text/html' } })],
    ['broken JSON', 502, /unexpected answer/, () => new Response(`{"${SAID}`, { headers: { 'Content-Type': 'application/json' } })],
  ])('explains %s in its own words and saves nothing', async (_label, status, message, reply) => {
    const agent = await signedIn();
    anthropic.nextReply = reply;
    const response = await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(status);
    expect(response.body.error).toMatch(message);
    expect(response.text).not.toContain(SAID);
    expect(anthropic.calls).toHaveLength(1); // No retries while someone waits.
    expect(await storedKey()).toBeNull();
    await agent.get('/api/auth/me').expect(200);
  });
});

describe('testing and removing the saved key', () => {
  it('asks for a key when none is saved', async () => {
    const agent = await signedIn();
    const response = await agent.post('/api/settings/ai/test').expect(400);
    expect(response.body.error).toBe('Add your Anthropic API key first.');
    expect(anthropic.calls).toEqual([]);
  });

  it('marks the key when Anthropic rejects it, and clears that once it works again', async () => {
    const agent = await withKey();
    anthropic.validKeys.delete(GOOD_KEY); // Disabled in the Claude Console.
    await agent.post('/api/settings/ai/test').expect(400);
    expect(await aiStatus(agent)).toMatchObject({ connected: true, needsKey: true });
    await agent.get('/api/auth/me').expect(200);

    anthropic.validKeys.add(GOOD_KEY); // Enabled again.
    const response = await agent.post('/api/settings/ai/test').expect(200);
    expect(response.body.ai).toMatchObject({ connected: true, needsKey: false });
  });

  it("doesn't blame the key when Anthropic is down", async () => {
    const agent = await withKey();
    anthropic.nextReply = () => anthropicError(529, 'overloaded_error', 'Overloaded');
    await agent.post('/api/settings/ai/test').expect(502);
    expect(await aiStatus(agent)).toMatchObject({ connected: true, needsKey: false });
  });

  it('clears the mark when a new key is saved', async () => {
    const agent = await withKey();
    anthropic.validKeys = new Set([OTHER_KEY]);
    await agent.post('/api/settings/ai/test').expect(400);
    const response = await agent.put('/api/settings/ai/key').send({ key: OTHER_KEY }).expect(200);
    expect(response.body.ai).toMatchObject({ connected: true, keyHint: 'sk-ant-api03-Zz9...QwAA', needsKey: false });
  });

  it("doesn't mark a key that was saved while the old one was being tested", async () => {
    const agent = await withKey();
    const user = await User.findOne().lean();
    anthropic.nextReply = async () => {
      await saveKey(String(user!._id), OTHER_KEY);
      return anthropicError(401, 'authentication_error', 'invalid bearer token');
    };
    await agent.post('/api/settings/ai/test').expect(400);
    expect(await aiStatus(agent)).toMatchObject({ keyHint: 'sk-ant-api03-Zz9...QwAA', needsKey: false });
  });

  it('asks for the key again when it can no longer be decrypted', async () => {
    const agent = await withKey();
    const oldBox = createBox({ info: 'secret-box v1', root: 'the SESSION_SECRET from before it changed' });
    await User.updateOne({}, { $set: { 'anthropic.apiKey': oldBox.encrypt(GOOD_KEY) } });
    const response = await agent.post('/api/settings/ai/test').expect(400);
    expect(response.body.error).toMatch(/Paste it again/);
    expect(anthropic.calls).toEqual([]);
    expect(await aiStatus(agent)).toMatchObject({ connected: true, needsKey: true });
  });

  it('forgets the key', async () => {
    const agent = await withKey();
    await agent.delete('/api/settings/ai/key').expect(204);
    expect(await aiStatus(agent)).toMatchObject({ connected: false, keyHint: null });
    expect(await User.countDocuments({ anthropic: { $exists: true } })).toBe(0);
  });

  it("keeps each account's key to itself", async () => {
    const mine = await withKey();
    // Registration is closed, so create the second user directly.
    await User.create({ email: 'other@example.com', passwordHash: await hashPassword('other password') });
    const other = request.agent(app);
    await other.post('/api/auth/login').send({ email: 'other@example.com', password: 'other password' }).expect(200);

    expect(await aiStatus(other)).toMatchObject({ connected: false, keyHint: null });
    await other.post('/api/settings/ai/test').expect(400);
    await other.delete('/api/settings/ai/key').expect(204);
    expect(anthropic.calls).toEqual([]);
    expect(await aiStatus(mine)).toMatchObject({ connected: true });
  });

  it('limits how often an account can check keys', async () => {
    const agent = await signedIn();
    for (let i = 0; i < 5; i++) {
      await agent.put('/api/settings/ai/key').send({ key: 'not a key' }).expect(400);
      await agent.post('/api/settings/ai/test').expect(400);
    }
    const limited = await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(429);
    expect(limited.body.error).toBe('Too many API key checks. Try again in a minute.');
    await agent.post('/api/settings/ai/test').expect(429);
    expect(anthropic.calls).toEqual([]);
  });
});

describe('choosing a model', () => {
  it('keeps an older model for an account that chose it, until it moves on', async () => {
    const agent = await signedIn();
    await agent.patch('/api/settings').send({ aiModel: 'claude-opus-5-5' }).expect(200);
    const older = await aiStatus(agent);
    expect(older.model).toBe('claude-opus-5-5');
    expect(older.models).toContainEqual({ id: 'claude-opus-5-5', name: 'Claude Opus 5.5', costFactor: 40 });

    await agent.patch('/api/settings').send({ aiModel: 'claude-opus-5-6' }).expect(200);
    const current = await aiStatus(agent);
    expect(current.model).toBe('claude-opus-5-6');
    expect(current.models).toHaveLength(3);
    expect(current.models).not.toContainEqual(expect.objectContaining({ id: 'claude-opus-5-5' }));
  });
});

// Uses the version the web app sends, so these fail if it differs from the server's.
describe('agreeing to what Brain dump sends', () => {
  afterEach(() => {
    config.brainDump = true;
  });

  async function consent(agent: Agent) {
    return (await aiStatus(agent)).consentVersion;
  }

  it('starts without it, records it with the date, and lets people take it back', async () => {
    const agent = await signedIn();
    expect(await consent(agent)).toBeNull();

    const before = Date.now();
    await agent.patch('/api/settings').send({ aiConsentVersion: CONSENT_VERSION }).expect(200);
    expect(await consent(agent)).toBe(CONSENT_VERSION);
    const at = (await User.findOne().lean())?.settings?.aiConsentAt?.getTime();
    expect(at).toBeGreaterThanOrEqual(before);
    expect(at).toBeLessThanOrEqual(Date.now());

    await agent.patch('/api/settings').send({ aiConsentVersion: null }).expect(200);
    expect(await consent(agent)).toBeNull();
    expect((await User.findOne().lean())?.settings).toMatchObject({ aiConsentVersion: null, aiConsentAt: null });
  });

  it('is separate from choosing a model and saving a key', async () => {
    const agent = await signedIn();
    await agent.patch('/api/settings').send({ aiModel: 'claude-sonnet-5-6' }).expect(200);
    await agent.put('/api/settings/ai/key').send({ key: GOOD_KEY }).expect(200);
    expect(await consent(agent)).toBeNull();

    await agent.patch('/api/settings').send({ aiConsentVersion: CONSENT_VERSION }).expect(200);
    await agent.patch('/api/settings').send({ aiModel: 'claude-haiku-5-5' }).expect(200);
    await agent.delete('/api/settings/ai/key').expect(204);
    expect(await consent(agent)).toBe(CONSENT_VERSION);
  });

  it('only accepts the text the server knows', async () => {
    const agent = await signedIn();
    const other = await agent.patch('/api/settings').send({ aiConsentVersion: CONSENT_VERSION + 1 }).expect(400);
    expect(other.body.error).toMatch(/Reload the page/);
    await agent.patch('/api/settings').send({ aiConsentVersion: true }).expect(400);
    expect(await consent(agent)).toBeNull();
  });

  it("can't be given where anyone can sign up, only taken back", async () => {
    const agent = await signedIn();
    await agent.patch('/api/settings').send({ aiConsentVersion: CONSENT_VERSION }).expect(200);

    config.brainDump = false;
    expect(await aiStatus(agent)).toMatchObject({ brainDump: false });
    const refused = await agent.patch('/api/settings').send({ aiConsentVersion: CONSENT_VERSION }).expect(400);
    expect(refused.body.error).toMatch(/off on this server/);
    await agent.patch('/api/settings').send({ aiConsentVersion: null }).expect(200);
    expect(await consent(agent)).toBeNull();
  });
});

describe('daily AI budget', () => {
  const account = () => String(new mongoose.Types.ObjectId());

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stops parallel calls at the limit, then settles at what they really cost', async () => {
    const userId = account();
    // 25 at once, each reserving a tenth of the $1 limit, before today has a document.
    const reservations = await Promise.all(Array.from({ length: 25 }, () => reserveBudget(userId, 100_000)));
    const granted = reservations.filter((reservation) => reservation !== null);
    expect(granted).toHaveLength(10);
    expect(await AiUsage.countDocuments({ userId })).toBe(1);
    expect(await reserveBudget(userId, 1)).toBeNull();

    // Each cost $0.01, so $0.10 is spent and exactly $0.90 is left.
    await Promise.all(granted.map((reservation) => reservation.settle(10_000)));
    expect(await budgetToday(userId)).toMatchObject({ spentMicros: 100_000, limitMicros: 1_000_000 });
    expect(await reserveBudget(userId, 900_001)).toBeNull();
    expect(await reserveBudget(userId, 900_000)).not.toBeNull();
  });

  it('refuses a single call that could cost more than the limit', async () => {
    expect(await reserveBudget(account(), 1_000_001)).toBeNull();
  });

  it('counts a call once, even if it settles twice', async () => {
    const userId = account();
    const reservation = await reserveBudget(userId, 500_000);
    await reservation!.settle(200_000);
    await reservation!.settle(200_000);
    expect(await budgetToday(userId)).toMatchObject({ spentMicros: 200_000 });
    expect(await reserveBudget(userId, 800_001)).toBeNull();
  });

  it('counts the full cost of a call that cost more than it reserved', async () => {
    const userId = account();
    await (await reserveBudget(userId, 100_000))!.settle(1_200_000);
    expect(await budgetToday(userId)).toMatchObject({ spentMicros: 1_200_000 });
    expect(await reserveBudget(userId, 1)).toBeNull();
  });

  it('keeps accounts apart', async () => {
    const spender = account();
    expect(await reserveBudget(spender, 1_000_000)).not.toBeNull();
    expect(await reserveBudget(spender, 1)).toBeNull();
    expect(await reserveBudget(account(), 1_000_000)).not.toBeNull();
  });

  it('starts again at midnight UTC, and settles a call on the day it started', async () => {
    const userId = account();
    // Only the clock: MongoDB's driver needs real timers.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T23:59:59Z') });
    const late = await reserveBudget(userId, 1_000_000);
    expect(await reserveBudget(userId, 1)).toBeNull();
    expect((await budgetToday(userId)).resetsAt).toBe('2026-12-24T00:00:00.000Z');

    vi.setSystemTime(new Date('2026-12-24T00:00:01Z'));
    await late!.settle(700_000);
    expect(await budgetToday(userId)).toMatchObject({ spentMicros: 0, resetsAt: '2026-12-25T00:00:00.000Z' });
    expect(await reserveBudget(userId, 1_000_000)).not.toBeNull();
    const days = await AiUsage.find({ userId }).sort({ day: 1 }).lean();
    expect(days).toMatchObject([
      { day: '2026-12-23', spentMicros: 700_000, reservedMicros: 0 },
      { day: '2026-12-24', spentMicros: 0, reservedMicros: 1_000_000 },
    ]);
  });

  it.each([Number.NaN, -1, Number.POSITIVE_INFINITY])('never records a cost of %s', async (amount) => {
    const userId = account();
    await expect(reserveBudget(userId, amount)).rejects.toThrow(RangeError);
    const reservation = await reserveBudget(userId, 1_000_000);
    await expect(reservation!.settle(amount)).rejects.toThrow(RangeError);
    // Still reserved, so the limit holds.
    expect(await reserveBudget(userId, 1)).toBeNull();
  });

  it("shows today's spending in settings", async () => {
    const agent = await signedIn();
    const user = await User.findOne().lean();
    await (await reserveBudget(String(user!._id), 50_000))!.settle(12_345);
    expect((await aiStatus(agent)).budget).toMatchObject({ spentMicros: 12_345, limitMicros: 1_000_000 });
  });
});
