import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkKey, createClient } from '../src/ai/client.js';
import { MODELS, costMicros, modelChoices } from '../src/ai/models.js';
import { AI_MODELS } from '../src/models/user.js';
import { GOOD_KEY, OTHER_KEY, createFakeAnthropic } from './helpers/fake-anthropic.js';

const anthropic = createFakeAnthropic();

beforeEach(() => {
  anthropic.reset();
  vi.stubGlobal('fetch', anthropic.fetch);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('createClient', () => {
  it("uses the account's key and our address, whatever the environment says", async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', OTHER_KEY);
    vi.stubEnv('ANTHROPIC_AUTH_TOKEN', 'sk-ant-oat01-someone-else');
    vi.stubEnv('ANTHROPIC_BASE_URL', 'http://elsewhere.invalid');
    vi.stubEnv('ANTHROPIC_CUSTOM_HEADERS', `Authorization: Bearer ${OTHER_KEY}\nX-Api-Key: ${OTHER_KEY}`);

    await checkKey(createClient(GOOD_KEY), 'claude-haiku-5-5');
    expect(anthropic.calls).toEqual([
      {
        method: 'GET',
        url: 'http://anthropic.invalid/v1/models/claude-haiku-5-5',
        authorization: `Bearer ${GOOD_KEY}`,
        xApiKey: null,
      },
    ]);
  });

  it('sends no traces, even if the environment asks for them', () => {
    vi.stubEnv('ANTHROPIC_OPEN_TELEMETRY', 'true');
    vi.stubEnv('ANTHROPIC_OPEN_TELEMETRY_TRACES_CONTENT_MODE', 'content');
    expect(createClient(GOOD_KEY).openTelemetry.traces.enabled).toBe(false);
  });

  it('refuses an empty key instead of falling back to another login', () => {
    vi.stubEnv('ANTHROPIC_API_KEY', OTHER_KEY);
    expect(() => createClient('')).toThrow('needs a key');
  });
});

describe('checkKey', () => {
  it("gives up after 15 seconds, not the SDK's 10 minutes", async () => {
    vi.useFakeTimers();
    // Never answers, but notices when the request is cancelled, like the real fetch.
    anthropic.nextReply = (init) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
      });

    let outcome: unknown = 'waiting';
    const check = checkKey(createClient(GOOD_KEY), 'claude-haiku-5-5').catch((error: unknown) => {
      outcome = error;
    });
    await vi.advanceTimersByTimeAsync(14_000);
    expect(outcome).toBe('waiting');
    await vi.advanceTimersByTimeAsync(1_000);
    await check;
    expect(outcome).toMatchObject({ kind: 'unavailable', status: 502, message: expect.stringMatching(/Couldn't reach/) });
    expect(anthropic.calls).toHaveLength(1);
  });
});

describe('costMicros', () => {
  function usage(fields: Partial<Parameters<typeof costMicros>[1]>): Parameters<typeof costMicros>[1] {
    return {
      input_tokens: 0,
      cache_creation_input_tokens: null,
      cache_read_input_tokens: null,
      output_tokens: 0,
      inference_geo: 'global',
      ...fields,
    };
  }

  // Worked out by hand from Anthropic's price list, for 10,000 input, 20,000
  // cache write, 30,000 cache read and 4,000 output tokens.
  it.each([
    ['claude-haiku-5-5', 1_000 + 2_500 + 300 + 2_000],
    ['claude-sonnet-5-6', 20_000 + 50_000 + 3_000 + 40_000],
    ['claude-opus-5-6', 40_000 + 100_000 + 6_000 + 80_000],
    ['claude-sonnet-5-5', 20_000 + 50_000 + 3_000 + 40_000],
    ['claude-opus-5-5', 40_000 + 100_000 + 6_000 + 80_000],
  ] as const)('adds up every kind of token at the price of %s', (model, micros) => {
    const mixed = usage({
      input_tokens: 10_000,
      cache_creation_input_tokens: 20_000,
      cache_read_input_tokens: 30_000,
      output_tokens: 4_000,
    });
    expect(costMicros(model, mixed)).toBe(micros);
  });

  it('charges five times as much for a Haiku prompt over 100,000 tokens, cached ones included', () => {
    const atLimit = usage({ input_tokens: 20_000, cache_read_input_tokens: 80_000, output_tokens: 1_000 });
    expect(costMicros('claude-haiku-5-5', atLimit)).toBe(2_000 + 800 + 500);
    const overLimit = usage({ input_tokens: 20_000, cache_read_input_tokens: 80_020, output_tokens: 1_000 });
    expect(costMicros('claude-haiku-5-5', overLimit)).toBe(10_000 + 4_001 + 2_500);
    // Sonnet has one price at any length.
    expect(costMicros('claude-sonnet-5-6', usage({ input_tokens: 500_000 }))).toBe(1_000_000);
  });

  it('adds the 10% charge for US-only inference', () => {
    expect(costMicros('claude-haiku-5-5', usage({ input_tokens: 10_000, inference_geo: 'us' }))).toBe(1_100);
  });

  it('has a name and price for every model people can choose', () => {
    expect(Object.keys(MODELS).sort()).toEqual([...AI_MODELS].sort());
  });
});

describe('modelChoices', () => {
  const current = [
    { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', costFactor: 1 },
    { id: 'claude-sonnet-5-6', name: 'Claude Sonnet 5.6', costFactor: 20 },
    { id: 'claude-opus-5-6', name: 'Claude Opus 5.6', costFactor: 40 },
  ];

  it('offers the current models, with how their cost compares', () => {
    expect(modelChoices('claude-haiku-5-5')).toEqual(current);
    expect(modelChoices('claude-opus-5-6')).toEqual(current);
  });

  it('keeps an older model for an account that chose it', () => {
    expect(modelChoices('claude-sonnet-5-5')).toEqual([
      ...current,
      { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', costFactor: 20 },
    ]);
  });
});
