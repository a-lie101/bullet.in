import type Anthropic from '@anthropic-ai/sdk';
import { AI_MODELS, DEFAULT_AI_MODEL, type AiModel } from '../models/user.js';

// US dollars per million tokens, which is the same number as micros
// (millionths of a dollar) per token.
interface Price {
  input: number;
  cacheWrite: number; // the 5-minute cache, the only one bullet.in uses
  cacheRead: number;
  output: number;
}

interface ModelInfo {
  name: string;
  // A newer version is offered instead, but accounts that chose this one keep it.
  superseded?: true;
  price: Price;
  // Applies to the whole request once its prompt is longer than `over` tokens.
  longPrompt?: { over: number; price: Price };
}

// From https://platform.claude.com/docs/en/about-claude/pricing, checked on 2026-12-26.
export const MODELS: Record<AiModel, ModelInfo> = {
  'claude-haiku-5-5': {
    name: 'Claude Haiku 5.5',
    price: { input: 0.1, cacheWrite: 0.125, cacheRead: 0.01, output: 0.5 },
    longPrompt: { over: 100_000, price: { input: 0.5, cacheWrite: 0.625, cacheRead: 0.05, output: 2.5 } },
  },
  'claude-sonnet-5-6': {
    name: 'Claude Sonnet 5.6',
    price: { input: 2, cacheWrite: 2.5, cacheRead: 0.1, output: 10 },
  },
  'claude-opus-5-6': {
    name: 'Claude Opus 5.6',
    price: { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 },
  },
  'claude-sonnet-5-5': {
    name: 'Claude Sonnet 5.5',
    superseded: true,
    price: { input: 2, cacheWrite: 2.5, cacheRead: 0.1, output: 10 },
  },
  'claude-opus-5-5': {
    name: 'Claude Opus 5.5',
    superseded: true,
    price: { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 },
  },
};

// The models settings offers an account: the current ones, plus the one it has
// chosen if that has been superseded.
export function modelChoices(chosen: AiModel) {
  return AI_MODELS.filter((id) => !MODELS[id].superseded || id === chosen).map((id) => ({
    id,
    name: MODELS[id].name,
    // Times the default model's price. Input and output keep the same ratio.
    costFactor: Math.round(MODELS[id].price.output / MODELS[DEFAULT_AI_MODEL].price.output),
  }));
}

type BilledUsage = Pick<
  Anthropic.Usage,
  'input_tokens' | 'cache_creation_input_tokens' | 'cache_read_input_tokens' | 'output_tokens' | 'inference_geo'
>;

// What one response cost, in micros. Thinking is already part of output_tokens.
export function costMicros(model: AiModel, usage: BilledUsage): number {
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  // input_tokens leaves out cached tokens, but they count towards the prompt's length.
  const promptTokens = usage.input_tokens + cacheWrite + cacheRead;

  const { price: standard, longPrompt } = MODELS[model];
  const price = longPrompt && promptTokens > longPrompt.over ? longPrompt.price : standard;
  const micros =
    usage.input_tokens * price.input +
    cacheWrite * price.cacheWrite +
    cacheRead * price.cacheRead +
    usage.output_tokens * price.output;

  // Keeping inference in the US costs 10% more. We never ask for it, but the
  // key's workspace can make it the default.
  return Math.round(usage.inference_geo === 'us' ? micros * 1.1 : micros);
}
