import mongoose from 'mongoose';

// What one account has spent on AI in one day, in micros (millionths of a US
// dollar). src/ai/budget.ts keeps it within AI_DAILY_LIMIT_USD.
const aiUsageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // YYYY-MM-DD, in UTC.
  day: { type: String, required: true },
  spentMicros: { type: Number, required: true, default: 0 },
  // Set aside for calls that are still running.
  reservedMicros: { type: Number, required: true, default: 0 },
});

// The limit holds because an account's calls all update the same document.
aiUsageSchema.index({ userId: 1, day: 1 }, { unique: true });

export const AiUsage = mongoose.model('AiUsage', aiUsageSchema);
