import { afterEach, describe, expect, it, vi } from 'vitest';

async function configWith(name: string, value: string) {
  vi.stubEnv(name, value);
  vi.resetModules();
  return (await import('../src/config.js')).config;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('AI_DAILY_LIMIT_USD', () => {
  it.each([
    ['2.50', 2_500_000],
    ['0', 0],
    ['', 1_000_000], // Left empty in .env: the default.
  ])('reads "%s" as %i micros', async (value, micros) => {
    expect((await configWith('AI_DAILY_LIMIT_USD', value)).aiDailyLimitMicros).toBe(micros);
  });

  it.each(['-1', '$1', 'none', 'Infinity'])('refuses to start with "%s"', async (value) => {
    await expect(configWith('AI_DAILY_LIMIT_USD', value)).rejects.toThrow('AI_DAILY_LIMIT_USD must be');
  });
});

describe('ALLOW_REGISTRATION', () => {
  it('keeps Brain dump off where anyone can sign up', async () => {
    expect(await configWith('ALLOW_REGISTRATION', 'false')).toMatchObject({ allowRegistration: false, brainDump: true });
    expect(await configWith('ALLOW_REGISTRATION', 'true')).toMatchObject({ allowRegistration: true, brainDump: false });
  });
});

describe('ANTHROPIC_API_URL', () => {
  it("is Anthropic's own API unless set, without a trailing slash", async () => {
    expect((await configWith('ANTHROPIC_API_URL', '')).anthropicApiUrl).toBe('https://api.anthropic.com');
    expect((await configWith('ANTHROPIC_API_URL', 'https://proxy.example/')).anthropicApiUrl).toBe('https://proxy.example');
  });
});
