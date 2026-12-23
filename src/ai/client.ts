import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import type { AiModel } from '../models/user.js';
import { MODELS } from './models.js';

// The ways a Claude API call can fail, with the status our own routes answer.
// Never a 401: the board reads that as "you're signed out of bullet.in".
const STATUS = {
  'no-key': 400,
  'bad-key': 400, // Anthropic rejected the key, or the saved one can't be decrypted
  refused: 400, // the key works, but not for this
  busy: 503, // a rate limit or spending limit
  unavailable: 502, // Anthropic is down, overloaded or out of reach
} as const;

export class AiError extends HttpError {
  constructor(
    readonly kind: keyof typeof STATUS,
    message: string,
  ) {
    super(STATUS[kind], message);
    this.name = 'AiError';
  }
}

// Every call to Claude uses a client made here. The SDK reads ANTHROPIC_*
// variables for anything not set in code, and one meant for another tool on
// this machine, such as Claude Code, could then decide whose account pays,
// where requests go, or whether prompts end up in logs and traces.
export function createClient(apiKey: string): Anthropic {
  if (!apiKey) throw new Error('A Claude API client needs a key');
  return new Anthropic({
    apiKey,
    baseURL: config.anthropicApiUrl,
    // ANTHROPIC_CUSTOM_HEADERS applies even so, and would replace the key.
    defaultHeaders: [
      ['authorization', `Bearer ${apiKey}`],
      ['x-api-key', null],
    ],
    logLevel: 'off',
    openTelemetry: false,
  });
}

const CHECK_TIMEOUT_MS = 15_000;

// Asks Anthropic whether the client's key works and can use the model. Free:
// it uses no tokens. Throws an AiError if the answer is no, or doesn't come.
export async function checkKey(client: Anthropic, model: AiModel): Promise<void> {
  let answer: { type?: unknown };
  try {
    // No retries: someone is waiting, and the SDK would sit out a long retry-after.
    answer = await client.models.retrieve(model, {}, { timeout: CHECK_TIMEOUT_MS, maxRetries: 0 });
  } catch (error) {
    throw toAiError(error, model);
  }
  // A web page, say, from a proxy set as ANTHROPIC_API_URL.
  if (answer?.type !== 'model') throw unexpectedAnswer();
}

function unexpectedAnswer(): AiError {
  return new AiError('unavailable', 'Anthropic sent an unexpected answer. Try again in a minute.');
}

// Says what went wrong in our own words: Anthropic's can quote the request.
// Anything that isn't about the API's answer is a bug, so it's passed on unchanged.
function toAiError(error: unknown, model: AiModel): unknown {
  // From the SDK's JSON.parse, when the answer isn't valid JSON.
  if (error instanceof SyntaxError) return unexpectedAnswer();
  if (!(error instanceof Anthropic.APIError)) return error;
  if (error instanceof Anthropic.APIConnectionError) {
    return new AiError('unavailable', "Couldn't reach Anthropic. Try again in a minute.");
  }

  const status = error.status ?? 500;
  if (status === 401) {
    return new AiError('bad-key', 'Anthropic rejected this API key. It may be incomplete, expired, disabled or deleted.');
  }
  if (status === 402) {
    return new AiError('refused', "There's a billing problem with this API key's account. Check it in the Claude Console.");
  }
  if (status === 403) {
    return new AiError(
      'refused',
      "This API key isn't allowed to use Claude. Use a normal key, not an admin one, or check its workspace in the Claude Console.",
    );
  }
  if (status === 404) {
    return new AiError('refused', `This API key can't use ${MODELS[model].name}. Choose another model or another key.`);
  }
  if (error instanceof Anthropic.EnforcedSpendLimitReachedError || error instanceof Anthropic.ContractSpendLimitReachedError) {
    return new AiError('busy', "This API key's account has reached its spending limit. Check it in the Claude Console.");
  }
  if (status === 429) {
    // Not every endpoint says when it was a spending limit.
    return new AiError(
      'busy',
      "Anthropic is limiting this API key. Try again in a minute. If that doesn't help, check your spending limits in the Claude Console.",
    );
  }
  if (error instanceof Anthropic.OrganizationOnHoldError) {
    return new AiError('refused', "Anthropic has put this API key's organization on hold. Check it in the Claude Console.");
  }
  if (status < 500 && status !== 408) {
    // The two likely causes, which only Anthropic's text tells apart: a key for
    // a whole organization, or a spending limit someone set in the Console.
    return new AiError(
      'refused',
      "Anthropic can't use this API key. In the Claude Console, check that it's for a single workspace and hasn't reached a spending limit you set.",
    );
  }
  return new AiError('unavailable', 'Anthropic is having problems. Try again in a minute.');
}
