import type { Express } from 'express';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { decryptSecret, encryptSecret } from '../src/auth/secret-box.js';

let mongo: MongoMemoryServer;
let app: Express;

// A fake GitHub API: issues live in `github.issues`, and fetch is stubbed to answer from them.
interface FakeIssue {
  id: number;
  number: number;
  repo: string;
  title: string;
  body?: string;
  state: 'open' | 'closed';
  labels?: string[];
  assignees: string[];
  pullRequest?: boolean;
}

const VALID_TOKEN = 'ghp_valid0token0for0tests';
const github = {
  token: VALID_TOKEN,
  login: 'octocat',
  issues: [] as FakeIssue[],
  pageSize: 100,
  // Replaces the "next" link on the first page, to test where pagination goes.
  firstPageNextLink: null as string | null,
  calls: [] as string[],
};

function reply(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

function apiIssue(issue: FakeIssue) {
  return {
    id: issue.id,
    number: issue.number,
    title: issue.title,
    body: issue.body ?? null,
    state: issue.state,
    html_url: `https://github.com/${issue.repo}/issues/${issue.number}`,
    labels: (issue.labels ?? []).map((name) => ({ name })),
    assignees: issue.assignees.map((login) => ({ login })),
    repository_url: `https://api.github.com/repos/${issue.repo}`,
    repository: { full_name: issue.repo },
    ...(issue.pullRequest ? { pull_request: { url: 'x' } } : {}),
  };
}

async function fakeGitHub(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = new URL(String(input));
  github.calls.push(`${url.origin}${url.pathname}${url.search}`);
  if (url.origin !== 'https://api.github.com') return reply(500, { message: 'unexpected host' });
  if (new Headers(init?.headers).get('authorization') !== `Bearer ${github.token}`) {
    return reply(401, { message: 'Bad credentials' });
  }
  if (url.pathname === '/user') return reply(200, { login: github.login });
  if (url.pathname === '/issues') {
    const open = github.issues.filter((issue) => issue.state === 'open' && issue.assignees.includes(github.login));
    const page = Number(url.searchParams.get('page') ?? '1');
    const items = open.slice((page - 1) * github.pageSize, page * github.pageSize);
    let next: string | null =
      page * github.pageSize < open.length
        ? `https://api.github.com/issues?filter=assigned&state=open&per_page=100&page=${page + 1}`
        : null;
    if (page === 1 && github.firstPageNextLink) next = github.firstPageNextLink;
    return reply(200, items.map(apiIssue), next ? { Link: `<${next}>; rel="next"` } : {});
  }
  const match = url.pathname.match(/^\/repos\/([^/]+)\/([^/]+)\/issues\/(\d+)$/);
  if (match) {
    const issue = github.issues.find((item) => item.repo === `${match[1]}/${match[2]}` && item.number === Number(match[3]));
    return issue ? reply(200, apiIssue(issue)) : reply(404, { message: 'Not Found' });
  }
  return reply(404, { message: 'Not Found' });
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'bullet-in-github-test' });
  const { createApp } = await import('../src/app.js');
  app = createApp();
  vi.stubGlobal('fetch', fakeGitHub);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await mongoose.disconnect();
  await mongo?.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  github.token = VALID_TOKEN;
  github.issues = [];
  github.pageSize = 100;
  github.firstPageNextLink = null;
  github.calls = [];
});

async function signedIn() {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ email: 'me@example.com', password: 'correct horse battery' }).expect(201);
  return agent;
}

async function connected(issues: FakeIssue[]) {
  github.issues = issues;
  const agent = await signedIn();
  const response = await agent.put('/api/github/token').send({ token: VALID_TOKEN }).expect(200);
  return { agent, response };
}

async function cards(agent: ReturnType<typeof request.agent>) {
  const response = await agent.get('/api/cards').expect(200);
  return response.body.cards as Array<Record<string, any>>;
}

function issue(id: number, fields: Partial<FakeIssue> = {}): FakeIssue {
  return { id, number: id, repo: 'acme/app', title: `Issue ${id}`, state: 'open', assignees: ['octocat'], ...fields };
}

describe('connecting GitHub', () => {
  it('requires a signed-in user', async () => {
    await request(app).get('/api/github').expect(401);
    await request(app).put('/api/github/token').send({ token: VALID_TOKEN }).expect(401);
  });

  it('saves the token encrypted and imports open issues assigned to the user', async () => {
    const { agent, response } = await connected([
      issue(1, { title: 'Fix login', body: 'Steps to reproduce', labels: ['bug', 'p1'] }),
      issue(2, { assignees: ['someone-else'] }),
      issue(3, { state: 'closed' }),
      issue(4, { pullRequest: true }),
    ]);

    expect(response.body.github).toMatchObject({ connected: true, login: 'octocat', needsToken: false, lastSyncError: null });
    expect(response.body.summary).toMatchObject({ added: 1, removed: 0, complete: true });
    expect(JSON.stringify(response.body)).not.toContain(VALID_TOKEN);

    const [card, ...others] = await cards(agent);
    expect(others).toHaveLength(0);
    expect(card).toMatchObject({
      title: 'Fix login',
      description: 'Steps to reproduce',
      column: 'todo',
      source: 'github',
      labels: ['bug', 'p1'],
      externalUrl: 'https://github.com/acme/app/issues/1',
      github: { repo: 'acme/app', number: 1, state: 'open' },
      notes: '',
    });

    const stored = await mongoose.connection.db!.collection('users').findOne({});
    expect(stored?.github?.token).toBeTypeOf('string');
    expect(stored?.github?.token).not.toContain(VALID_TOKEN);
    expect(decryptSecret(stored!.github.token)).toBe(VALID_TOKEN);

    const status = await agent.get('/api/github').expect(200);
    expect(status.body.github).toMatchObject({ connected: true, login: 'octocat' });
    expect(status.body.github.lastSyncAt).toBeTypeOf('string');
    expect(JSON.stringify(status.body)).not.toContain('token":');
  });

  it("rejects a token GitHub refuses, or that isn't a token, and saves nothing", async () => {
    const agent = await signedIn();
    const refused = await agent.put('/api/github/token').send({ token: 'ghp_not0a0real0token' }).expect(400);
    expect(refused.body.error).toMatch(/GitHub rejected this token/);
    await agent.put('/api/github/token').send({ token: 'not a token; rm -rf' }).expect(400);
    const status = await agent.get('/api/github').expect(200);
    expect(status.body.github.connected).toBe(false);
  });

  it('forgets the token on disconnect and keeps the imported cards', async () => {
    const { agent } = await connected([issue(1)]);
    await agent.delete('/api/github').expect(204);
    const status = await agent.get('/api/github').expect(200);
    expect(status.body.github.connected).toBe(false);
    expect(await cards(agent)).toHaveLength(1);
    const stored = await mongoose.connection.db!.collection('users').findOne({});
    expect(stored?.github).toBeUndefined();
    await agent.post('/api/github/sync').expect(400);
  });
});

describe('syncing GitHub issues', () => {
  it("updates GitHub's fields and keeps the user's column, due date and notes", async () => {
    const { agent } = await connected([issue(1, { labels: ['bug'] })]);
    const [card] = await cards(agent);
    await agent.post(`/api/cards/${card!.id}/move`).send({ column: 'in_progress', index: 0 }).expect(200);
    await agent.patch(`/api/cards/${card!.id}`).send({ notes: 'Ask Sam', dueDate: '2026-12-24' }).expect(200);

    github.issues[0] = issue(1, { title: 'Renamed', labels: ['bug', 'ui'], body: 'More detail' });
    const sync = await agent.post('/api/github/sync').expect(200);
    expect(sync.body.summary).toMatchObject({ added: 0, updated: 1 });

    const [updated] = await cards(agent);
    expect(updated).toMatchObject({
      title: 'Renamed',
      description: 'More detail',
      labels: ['bug', 'ui'],
      column: 'in_progress',
      notes: 'Ask Sam',
      dueDate: '2026-12-24',
    });

    // GitHub owns the title, description and labels.
    await agent.patch(`/api/cards/${card!.id}`).send({ title: 'Mine' }).expect(400);
    await agent.patch(`/api/cards/${card!.id}`).send({ labels: ['mine'] }).expect(400);

    // A second sync with nothing new changes nothing.
    const again = await agent.post('/api/github/sync').expect(200);
    expect(again.body.summary).toMatchObject({ added: 0, updated: 0, closed: 0, reopened: 0, removed: 0 });
  });

  it('moves a closed issue to Done and a reopened one back to To do', async () => {
    const { agent } = await connected([issue(1)]);

    github.issues[0]!.state = 'closed';
    const closed = await agent.post('/api/github/sync').expect(200);
    expect(closed.body.summary).toMatchObject({ closed: 1, removed: 0 });
    let [card] = await cards(agent);
    expect(card).toMatchObject({ column: 'done', github: { state: 'closed' } });
    expect(card!.completedAt).toBeTypeOf('string');

    // Closed cards aren't looked up again on every sync.
    github.calls = [];
    await agent.post('/api/github/sync').expect(200);
    expect(github.calls.some((call) => call.includes('/repos/'))).toBe(false);

    github.issues[0]!.state = 'open';
    const reopened = await agent.post('/api/github/sync').expect(200);
    expect(reopened.body.summary).toMatchObject({ reopened: 1 });
    [card] = await cards(agent);
    expect(card).toMatchObject({ column: 'todo', completedAt: null, github: { state: 'open' } });
  });

  it('removes cards for issues no longer assigned to the user or deleted', async () => {
    const { agent } = await connected([issue(1), issue(2)]);
    expect(await cards(agent)).toHaveLength(2);

    github.issues = [issue(1, { assignees: ['someone-else'] })]; // 1 reassigned, 2 deleted
    const sync = await agent.post('/api/github/sync').expect(200);
    expect(sync.body.summary).toMatchObject({ removed: 2 });
    expect(await cards(agent)).toHaveLength(0);
  });

  it("keeps a removed card hidden instead of importing it again", async () => {
    const { agent } = await connected([issue(1)]);
    const [card] = await cards(agent);
    await agent.delete(`/api/cards/${card!.id}`).expect(204);
    expect(await cards(agent)).toHaveLength(0);

    const sync = await agent.post('/api/github/sync').expect(200);
    expect(sync.body.summary).toMatchObject({ added: 0 });
    expect(await cards(agent)).toHaveLength(0);
    await agent.patch(`/api/cards/${card!.id}`).send({ notes: 'x' }).expect(404);

    // Once the issue is no longer the user's, the hidden card goes for good.
    github.issues = [issue(1, { assignees: [] })];
    await agent.post('/api/github/sync').expect(200);
    expect(await mongoose.connection.db!.collection('cards').countDocuments()).toBe(0);
  });

  it('follows pages on GitHub, but never to another host', async () => {
    github.pageSize = 2;
    const { agent, response } = await connected([1, 2, 3, 4, 5].map((id) => issue(id)));
    expect(response.body.summary).toMatchObject({ added: 5, complete: true });
    expect((await cards(agent)).map((card) => card.title)).toEqual(['Issue 1', 'Issue 2', 'Issue 3', 'Issue 4', 'Issue 5']);

    github.firstPageNextLink = 'https://evil.example/issues?page=2';
    github.calls = [];
    await agent.post('/api/github/sync').expect(200);
    expect(github.calls.some((call) => call.startsWith('https://evil.example'))).toBe(false);
  });

  it('reports a revoked token without signing the user out', async () => {
    const { agent } = await connected([issue(1)]);
    github.token = 'ghp_a0different0token';

    const sync = await agent.post('/api/github/sync').expect(400);
    expect(sync.body.error).toMatch(/rejected the token/);
    await agent.get('/api/auth/me').expect(200);

    const status = await agent.get('/api/github').expect(200);
    expect(status.body.github).toMatchObject({ connected: true, needsToken: true });
    expect(status.body.github.lastSyncError).toMatch(/rejected the token/);
    expect(await cards(agent)).toHaveLength(1);

    // Saving a working token clears the error.
    github.token = VALID_TOKEN;
    await agent.put('/api/github/token').send({ token: VALID_TOKEN }).expect(200);
    const fixed = await agent.get('/api/github').expect(200);
    expect(fixed.body.github).toMatchObject({ needsToken: false, lastSyncError: null });
  });
});

describe('secret box', () => {
  it('round-trips and rejects tampering', () => {
    const box = encryptSecret('ghp_secret');
    expect(box).not.toContain('ghp_secret');
    expect(decryptSecret(box)).toBe('ghp_secret');
    expect(encryptSecret('ghp_secret')).not.toBe(box);

    // Flip a whole byte: changing the last base64url character can touch only
    // padding bits, which the decoder ignores.
    const flipFirstByte = (part: string) => {
      const bytes = Buffer.from(part, 'base64url');
      bytes.writeUInt8(bytes.readUInt8(0) ^ 0xff, 0);
      return bytes.toString('base64url');
    };
    const [version, iv, tag, data] = box.split('.');
    expect(() => decryptSecret([version, iv, tag, flipFirstByte(data!)].join('.'))).toThrow();
    expect(() => decryptSecret([version, iv, flipFirstByte(tag!), data].join('.'))).toThrow();
    expect(() => decryptSecret('not-a-box')).toThrow();
  });
});
