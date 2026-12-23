import { AI_MODELS } from '../../src/models/user.js';

// A fake Claude API. Stub the global fetch with `fake.fetch` and the real SDK
// talks to it, so tests cover how bullet.in uses the SDK without the network.

// Long enough to pass the format check, and obviously not real.
export const GOOD_KEY = 'sk-ant-api03-R2D-fake-key-for-tests-only-0123456789-abcdefghij-igAA';
export const OTHER_KEY = 'sk-ant-api03-Zz9-another-fake-key-for-tests-0123456789-abcde-QwAA';

interface FakeCall {
  method: string;
  url: string;
  // Both headers a key can travel in.
  authorization: string | null;
  xApiKey: string | null;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'request-id': 'req_fake' },
  });
}

// An error in the API's own shape: https://platform.claude.com/docs/en/api/errors
export function anthropicError(status: number, type: string, message: string, errorCode?: string): Response {
  const details = errorCode ? { details: { error_code: errorCode } } : {};
  return json(status, { type: 'error', error: { type, message, ...details }, request_id: 'req_fake' });
}

export function createFakeAnthropic() {
  const fake = {
    validKeys: new Set<string>(),
    calls: [] as FakeCall[],
    // Answers the next request instead of the rules below. Throw to fail the connection.
    nextReply: null as ((init: RequestInit) => Response | Promise<Response>) | null,

    reset() {
      fake.validKeys = new Set([GOOD_KEY]);
      fake.calls = [];
      fake.nextReply = null;
    },

    async fetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
      const url = new URL(String(input));
      const headers = new Headers(init.headers);
      const authorization = headers.get('authorization');
      const method = (init.method ?? 'GET').toUpperCase();
      fake.calls.push({ method, url: url.href, authorization, xApiKey: headers.get('x-api-key') });

      const reply = fake.nextReply;
      fake.nextReply = null;
      if (reply) return reply(init);

      if (!fake.validKeys.has(authorization?.replace(/^Bearer /, '') ?? '')) {
        return anthropicError(401, 'authentication_error', 'invalid bearer token');
      }
      const model = url.pathname.match(/^\/v1\/models\/([^/]+)$/)?.[1];
      if (method === 'GET' && AI_MODELS.some((id) => id === model)) {
        return json(200, { type: 'model', id: model, display_name: model, lifecycle: 'active' });
      }
      return anthropicError(404, 'not_found_error', `not found: ${url.pathname}`);
    },
  };
  fake.reset();
  return fake;
}
