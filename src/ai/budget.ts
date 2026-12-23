import { config } from '../config.js';
import { AiUsage } from '../models/ai-usage.js';

// Keeps what each account spends on AI in a day (UTC) within AI_DAILY_LIMIT_USD.
// Reserve the most a paid call could cost before making it, then settle with
// what it did cost, even if it failed.

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Reservation {
  // Replaces the reservation with the real cost: 0 if the call wasn't billed.
  // Only the first settle counts.
  settle(costMicros: number): Promise<void>;
}

// Returns null if today's budget has less than maxMicros left.
//
// The check and the reservation are one atomic update, so calls started at the
// same moment can't go over the limit together. If the server stops before a
// call settles, its reservation counts until the day ends, because the call
// may have been billed.
export async function reserveBudget(userId: string, maxMicros: number): Promise<Reservation | null> {
  const amount = wholeMicros(maxMicros);
  const today = { userId, day: utcDay() };

  // An upsert can't also check the limit, so first make sure today's document exists.
  await AiUsage.updateOne(today, { $setOnInsert: { spentMicros: 0, reservedMicros: 0 } }, { upsert: true });
  const reserved = await AiUsage.updateOne(
    { ...today, $expr: { $lte: [{ $add: ['$spentMicros', '$reservedMicros', amount] }, config.aiDailyLimitMicros] } },
    { $inc: { reservedMicros: amount } },
  );
  if (reserved.matchedCount === 0) return null;

  let settled = false;
  return {
    async settle(costMicros) {
      const cost = wholeMicros(costMicros);
      if (settled) return;
      settled = true;
      await AiUsage.updateOne(today, { $inc: { reservedMicros: -amount, spentMicros: cost } });
    },
  };
}

export async function budgetToday(userId: string) {
  const day = utcDay();
  const usage = await AiUsage.findOne({ userId, day }).lean();
  return {
    spentMicros: usage?.spentMicros ?? 0,
    limitMicros: config.aiDailyLimitMicros,
    resetsAt: new Date(Date.parse(day) + DAY_MS).toISOString(),
  };
}

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

// NaN or a negative amount would quietly lift the limit.
function wholeMicros(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError('An AI cost must be 0 micros or more');
  return Math.ceil(amount);
}
