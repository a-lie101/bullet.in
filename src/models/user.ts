import mongoose, { type InferSchemaType } from 'mongoose';

// Claude models an account can use, in the order settings lists them. Haiku is
// the default while we find out whether it's good enough. Settings no longer
// offers the last two, but accounts that chose them keep them (src/ai/models.ts).
export const AI_MODELS = [
  'claude-haiku-5-5',
  'claude-sonnet-5-6',
  'claude-opus-5-6',
  'claude-sonnet-5-5',
  'claude-opus-5-5',
] as const;
export type AiModel = (typeof AI_MODELS)[number];
export const DEFAULT_AI_MODEL: AiModel = 'claude-haiku-5-5';

// The version of the text people agree to before Claude sorts their dumps
// (web/src/brain-dump/BrainDumpConsent.tsx). Raise both numbers when that text
// changes, so that everyone is asked again.
export const AI_CONSENT_VERSION = 1;

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    name: { type: String, trim: true, maxlength: 100 },
    // select: false keeps the hash out of every query unless asked for explicitly.
    passwordHash: { type: String, required: true, select: false },
    settings: {
      aiModel: { type: String, enum: AI_MODELS, default: DEFAULT_AI_MODEL },
      // The consent text this person agreed to, and when. Null or absent: none.
      aiConsentVersion: { type: Number },
      aiConsentAt: { type: Date },
    },
    // Set while a GitHub account is connected (see src/github/).
    github: {
      // The personal access token, encrypted with src/auth/secret-box.ts.
      // select: false keeps it out of every query unless asked for explicitly.
      token: { type: String, select: false },
      login: { type: String },
      connectedAt: { type: Date },
      lastSyncAt: { type: Date },
      lastSyncError: { type: String },
      // GitHub rejected the token, or it can't be decrypted: scheduled syncs
      // skip this account until a new token is saved.
      needsToken: { type: Boolean },
    },
    // Set while an Anthropic API key is saved (see src/ai/).
    anthropic: {
      // The key, encrypted with src/auth/secret-box.ts.
      // select: false keeps it out of every query unless asked for explicitly.
      apiKey: { type: String, select: false },
      // Its first and last characters, to tell which key is saved.
      keyHint: { type: String },
      // Anthropic rejected the key, or it can't be decrypted. Cleared when it
      // works again or a new one is saved.
      needsKey: { type: Boolean },
    },
  },
  { timestamps: true },
);

export type UserFields = InferSchemaType<typeof userSchema>;
export const User = mongoose.model('User', userSchema);

export function toPublicUser(user: { _id: unknown; email: string; name?: string | null; settings?: { aiModel?: string | null } | null }) {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name ?? null,
    settings: { aiModel: user.settings?.aiModel ?? DEFAULT_AI_MODEL },
  };
}
