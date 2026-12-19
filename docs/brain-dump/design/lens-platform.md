# Brain dump: platform design

Lens: platform engineer. Read-only review of this repository at `main` (1bad710), 2026-12-11. Every claim about existing code cites `path:line`. The prompt wording, the output schema and the review copy belong to the AI and UX lenses. This document sets the contracts they plug into.

## 0. Decisions in one screen

1. **Save first, sort second.** The dump is written, encrypted, before Claude is called.
2. **Two documents per dump.** `BrainDump` metadata is kept. `DumpText` holds the encrypted raw text and is deleted by a MongoDB TTL index.
3. **Dump-derived content stays encrypted until the user promotes it to the board.**
4. **One `Suggestion` collection, shared with Phase 3** (`origin.kind`: `dump | email | github_mention`). "Parked" is a status.
5. **Brain-dump cards are `source: 'ai'` with an `origin` subdocument.** The edit lock narrows to re-synced (GitHub) cards.
6. **Accept is idempotent without transactions,** through a unique partial index on `origin.suggestionId`. Batch undo uses `origin.batchId`.
7. **v1 polls a persisted job instead of using SSE.** The server streams from Anthropic and saves each item as it validates.
8. **Each account brings its own Anthropic key** (secret-box, `select: false`), checked with a free `GET /v1/models/{model}`. There's no server-wide key.
9. **A daily cost cap uses an atomic reserve-and-settle** on one document per user per day.
10. **A fake Claude speaks SSE through an injected `fetch`,** so `npm test` never spends money. Evals live in `evals/brain-dump/`.
11. **Prerequisites ship first:** drop helmet's `upgrade-insecure-requests`; add the LICENSE.

## 1. Research conflicts, settled

| Conflict (`research/critic-weak-claims.md`) | Decision |
|---|---|
| Crisis: block the proposals (ai.md §6.2), or show an inline note (neurodivergence.md §7, legal §3) | **An inline, tiered, non-blocking note** (legal §3). Extraction continues. Items from flagged segments are saved with `preselect: false` and left out of "Add all". Help-seeking items ("call my therapist") are kept. Blocking would hide the tasks of the roughly 80% of flagged people who aren't at risk (legal's arithmetic). Dropping crisis segments would lose real tasks. |
| A parallel classifier that "adds no wait" | **No second call.** The schema's `wellbeing` field plus a local keyword backstop that runs before the call, so it still fires if the API refuses or fails. The note doesn't block, so schema field order doesn't matter. |
| Keep the raw dump forever, or purge at 30 or 7 days | Raw text kept **7 days after review** by default. On multi-user instances, deleted on review. Options: on review, 7 days, 30 days, keep. **Unreviewed and failed dumps are never purged automatically.** What outlives the purge is each card's verified **quote** (≤280 characters, on by default). |
| ai.md's schema has nowhere to put worries, reference info, someday items, decisions or questions | `Suggestion.kind` covers every row of psychology.md §5. Worry, idea, someday and reference default to **parked**. Decisions and questions become cards. |
| A "today" cap of 3 that sends the rest to a backlog that doesn't exist | **No Backlog column.** Up to 3 "Start here" picks are placed above the top of To do (negative positions are valid: `src/models/card.ts:17`, sorted numerically at `web/src/components/Board.tsx:31`). Justified by lower decision load, not by choice-overload findings. |
| Voice "first-class" | v1 voice is the keyboard's own dictation. Claude takes no audio (gap-capture §1), so anything more needs a speech-to-text vendor. |
| Event cues; stepping up to a stronger model for some languages | Not built. There are no notifications, and Global-MMLU is a weak proxy. A "Try with Sonnet" button covers it. |
| Cost figures | Estimates. Each dump stores its real `usage` and cost. |

## 2. Data model

### 2.1 `BrainDump` and `DumpText`

**`src/models/brain-dump.ts`** holds plaintext metadata and is never purged automatically:
- `userId`; `clientId` (a browser UUID, unique per user, so a retried save is idempotent)
- `status`: `saving → saved → processing → ready → reviewed`, or `failed`
- `error`: `{kind, message}`. `kind` is one of `no_key, key_rejected, budget, refusal, truncated, upstream, invalid_output, interrupted`. The message is ours, never Anthropic's body.
- `model`, `effort`, `promptVersion`, `segmenterVersion`, so evals and re-runs are reproducible
- `usage`: tokens and `costMicros`
- `counts`: characters, words, segments, proposed, parked, unused, accepted, dismissed and edited items. Numbers only.
- `today` and `timeZone`, sent by the client because the server has no idea of the user's zone (`web/src/dates.ts:7-10`)
- `nextSeq`, `processingStartedAt`, `reviewedAt`, `textPurgedAt`

Indexes: `{userId, createdAt:-1}`; unique `{userId, clientId}`; `{status, processingStartedAt}`.

**`src/models/dump-text.ts`**: `_id` (same as the dump's), `userId`, an encrypted `box` (`{text, pasteRanges, segments, unused:[{seg, reason}], questions}`), and `expireAt` with a TTL index (`expireAfterSeconds: 0`; documents without the field are never expired). A TTL index deletes whole documents, so the text lives apart from the metadata, and listing queries never load ciphertext. MongoDB enforces TTL itself, even while the app is down, including on the standalone `mongod` from `npm run db:dev` (`scripts/dev-db.ts:15-17`). Raw text needs no purge job.

**Write order without transactions:**
1. Upsert `BrainDump` with status `saving`.
2. Upsert `DumpText`.
3. Set status `saved`.
4. Respond 201.

The browser keeps its local draft until the 2xx, so a crash midway is completed by the retry with the same `clientId`.

### 2.2 Encryption

`src/auth/secret-box.ts:8-14` derives one AES-256-GCM key from `SESSION_SECRET` (HKDF, info `'secret-box v1'`), with no domain separation and no associated data. The plan generalises it into `createBox({info, root})` with format `v2.<keyId>.<iv>.<tag>.<data>`; `v1` still decrypts. `keyId` (8 hex characters of the derived key's hash) turns a key mismatch into a clear error.

| Secret | HKDF info | Root | Associated data |
|---|---|---|---|
| GitHub token, Anthropic key | `secret-box v1` | `SESSION_SECRET` | none (unchanged) |
| Dump text, suggestion content | `dump-box v1` | `DUMP_ENCRYPTION_KEY` if set, else `SESSION_SECRET` | `${userId}:${collection}:${docId}`, so ciphertext can't be moved into another user's document |

**Is a separate key warranted?** Not as a requirement: it sits in the same `.env`. The optional root exists so that rotating `SESSION_SECRET` doesn't destroy unreviewed dumps. Encryption protects against a leaked database dump, Atlas backups, an unauthenticated `mongod` on the LAN, or a copied `.data/mongo`. It doesn't protect against anyone who holds the `.env`, and the README says so.

### 2.3 `Suggestion`, shared with Phase 3

**`src/models/suggestion.ts`:**
- `userId`
- `origin {kind, id, ref, url?}`: `ref` is the model's item ref (`i3`); `url` is a Phase 3 source link, http(s) only, like `src/github/sync.ts:59-60`
- `attempt`, and `seq` (the polling cursor)
- `kind`: `task, project, waiting, done, decision, question, idea, someday, worry, reference`
- `disposition`: `card | parked`
- **`contentBox`**, encrypted: title, details, checklist, column, due date, date kind and phrase, labels, waiting-on, effort, first step, repeats, quote
- `grounding {segments, quoteVerified}`
- `signals {origin: explicit|implied, certainty, flags}`. Never a wellbeing field.
- `preselect`, computed by the server with no reason stored
- `board {cardId, relation}`. The model's card alias is resolved and ownership-checked by the server.
- `status`: `pending, accepted, dismissed, parked, let_go, superseded`
- `action` (`created | mentioned`), `cardId`, `acceptBatchId`, `editedFields`, `expireAt` (TTL)

Indexes:
- `{userId, origin.kind, origin.id, seq}`
- `{userId, status, updatedAt:-1}`
- TTL `{expireAt}`
- Unique `{userId, origin.kind, origin.id, origin.ref, attempt}`, so an item saved twice stays one document

**Parked is a status.** Promoting a parked item is the same code path as accepting a pending one. A separate model would duplicate the accept path and the provenance pointer.

| Status | Lifetime |
|---|---|
| `parked` | Until let go |
| `let_go` | Restorable for 30 days, then expires |
| `dismissed`, `superseded`, `accepted` from a dump | Expire with that dump's text (an accepted card is its own record) |
| From email (Phase 3) | May keep dismissal memory longer: re-scanned mail must not return (the `dismissedAt` lesson, `src/models/card.ts:42-44`) |

### 2.4 Card additions (`src/models/card.ts`)

| Field | When | Notes |
|---|---|---|
| `origin` | v1 | `{kind, id, suggestionId, batchId, quote?: ≤280 chars, at}` |
| `mentionCount`, `lastMentionedAt` | v1 | Set by "mark as mentioned" instead of creating a duplicate (gap-lifecycle §3) |
| `touchedAt` | v1 | Set by PATCH and by `/move` for the moved card only. Renumbering (`src/routes/cards.ts:142-149`) touches `updatedAt` on every card in the column, so `updatedAt` can't measure staleness. v1 only collects it. |
| `checklist` | **v1.1** | `[{text, done}]`, at most 50. In v1, sub-items are `- [ ]` lines in `description`. Not converted later, because the user may have edited them. |
| `dueKind`, `restedAt`, `private` | v1.1 / later | |

`source` keeps meaning "who owns the fields". The enum already reserves `'ai'` (`src/models/card.ts:6-8`). The new index is unique `{userId, 'origin.suggestionId'}`, partial on `$type: 'objectId'`. Reusing `externalId` (codebase.md's suggestion) would overload "imported item" and the GitHub index at `src/models/card.ts:51-54`. `toPublicCard` (`:59-76`) and `web/src/types.ts:14-31` gain `origin` and `mentionCount` in the same PR, since the reviewers check for contract mismatches (`docs/code-review.md:13-15`).

### 2.5 User and usage

`src/models/user.ts` gains:
- `anthropic {apiKey (select: false, encrypted), keyHint, checkedAt, lastError, needsKey}`, mirroring `github` (`:18-29`)
- `settings.{dumpRetention, keepSourceQuotes, aiConsentVersion, aiConsentAt, timeZone}`, beside `aiModel` (`:14-16`)
- matching additions to `toPublicUser` (`:37-44`) and `web/src/types.ts:61-66`

`src/models/ai-usage.ts` holds `{userId, day (UTC), spentMicros, reservedMicros, calls}`, unique per user and day.

### 2.6 Migrations

**None ship.** Every new field is optional with a safe absent value: `mentionCount` absent means 0, `touchedAt` falls back to `updatedAt`, `anthropic` absent means not configured. Every new index is either on a new collection or partial on a field no stored document has, so Mongoose's default `autoIndex` builds it safely. The app already relies on `autoIndex` for `src/models/card.ts:49-54`. No code creates `'ai'` cards today, so narrowing the lock changes no stored card. A future data migration goes in an idempotent `scripts/migrate-<name>.ts`.

## 3. Server

### 3.1 Modules (`src/ai/`, mirroring `src/github/`)

| File | Role |
|---|---|
| `client.ts` | `claudeFor(apiKey)` builds `new Anthropic({apiKey, baseURL, timeout, maxRetries: 1, fetch: (...a) => globalThis.fetch(...a)})`. It **asserts that `apiKey` is non-empty**: given `undefined`, the SDK falls back to `ANTHROPIC_API_KEY` or an `ant auth login` profile, which would bill the owner for another account's dump. Maps SDK errors to `AiError`. |
| `models.ts` | Prices with a "checked 2026-12-11" note: Haiku 5.5 $0.10/$0.50 per MTok (prompts up to 100K tokens), Sonnet 5.5 $2/$10, Opus 5.5 $4/$20. Cost estimate and actual cost functions. |
| `prepare.ts`, `verify.ts` | Pure functions. Prepare: Unicode normalisation with an offset map, segmenting with `Intl.Segmenter`, the 28-day calendar, the board snapshot. Verify: quote matching, the date cross-check, alias checks, clamping to card limits (`src/routes/cards.ts:20`, `src/github/sync.ts:51-64`), URL neutralising, coverage, `preselect`. |
| `schema.ts`, `prompt.ts` | One static schema for every user (Anthropic caches compiled schemas for 24 hours), **with no per-user enums**. The frozen prompt and `PROMPT_VERSION`. |
| `extract.ts` | The pure `sortDump(input, transport, onItem)`: streams, parses partial JSON, and validates each item with zod as the next begins. No database access, so evals reuse it. |
| `care.ts` | Keyword backstop and tier merge. The result lives **only in memory**. |
| `runner.ts` | One job per user in a `Map` with an `AbortController` (shape of `src/github/sync.ts:216-230`). Persists items and settles usage. |
| `maintenance.ts` | At startup and hourly, `unref`'d like `src/github/scheduler.ts:31-37`: marks stale `processing` dumps `interrupted` and clears stranded reservations. |

**The request:**
- `output_config: {effort: 'low', format: <schema>}`, with `medium` compared in evals.
- `max_tokens: 16000`, because Haiku 5.5's default adaptive thinking counts toward it. Blocks are read by `type`. No sampling parameters, no prefill: Haiku 5.5 rejects both.
- Cached frozen system prompt. The board and the dump go in the user turn as JSON strings. Date, calendar and preferences go in a mid-conversation `{role: 'system'}` message.
- Sonnet or Opus 5.5 add `fallbacks: 'default'` (beta `server-side-fallback-2026-07-01`). Haiku 5.5 has no server-side fallback, so its refusals are handled in code. Cost uses the model that actually served the request.

### 3.2 Key storage and validation

`PUT /api/settings/ai/key` validates with zod: `^sk-ant-[A-Za-z0-9_-]{20,250}$`, rejecting `sk-ant-admin` (pattern from `src/routes/github.ts:15-24`). It then calls **`GET /v1/models/{settings.aiModel}`**, which costs nothing and proves both the key and model access:

| Anthropic answers | We answer |
|---|---|
| 401 | 400 "Anthropic rejected this key" |
| 403 or 404 | 400 "this key can't use <model>" |
| 402 | 400 billing message |
| Network failure or 5xx | 502 |

Nothing is saved on failure. On success the key is stored encrypted with a `keyHint` ("…AbCd") and is never returned. `GET /api/settings/ai` returns `{configured, keyHint, model, needsKey, lastError, usageToday, retention, keepSourceQuotes, consentVersion}`, like `githubStatus` (`src/routes/github.ts:43-56`). There are also `POST …/test` and `DELETE …/key`. If the key can't be decrypted, the server sets `needsKey` (pattern at `src/github/sync.ts:190-197`).

**No server-wide key.** With `ALLOW_REGISTRATION=true` (`src/config.ts:34`), every account would spend the owner's. Only the eval harness reads `ANTHROPIC_API_KEY`.

### 3.3 Routes

Every route requires auth, parses with zod at the top, uses `.strict()` on updates, and answers 404 for foreign ids (`src/routes/cards.ts:54-62`).

| Route | Behaviour | Limit/min |
|---|---|---|
| `POST /api/dumps {clientId, text ≤20000, pasteRanges, today, timeZone, sort}` | Idempotent save; optionally starts sorting | 20 |
| `GET /api/dumps` | Metadata list, paged | — |
| `GET /api/dumps/:id?since=&text=1` | Status, counts, suggestions with `seq > since`, the in-memory care tier, and the text only when `text=1` | — |
| `POST /api/dumps/:id/sort {model?}` | Retry or "Try with Sonnet". Supersedes pending suggestions. 409 while running. | 6 |
| `DELETE /api/dumps/:id?parked=keep|delete`, `DELETE /api/dumps {confirm}` | Deletes the text, unresolved suggestions and metadata. Cards stay. | 20 / 2 |
| `GET /api/suggestions?status=&origin=` | Decrypted, at most 200 | — |
| `PATCH /api/suggestions/:id` | Edits from the tray, saved as they're made so a reload keeps them | 120 |
| `POST /api/suggestions/{accept,dismiss,park}`, `…/:id/{let-go,restore}`, `…/batches/:id/undo` | §3.4 | 30–60 |

**Size.** `express.json` caps bodies at 100 KB (`src/app.ts:19`). 20,000 characters, even at 4 bytes each, fits. A zod `max` gives a readable message instead of body-parser's (`src/error-handler.ts:33-38`). That's about 3,500 words, so v1 has no chunking. Evals decide on chunking for v1.1.

**Polling, not SSE, in v1.**
- Each item is saved the moment it validates, so `GET …?since=` every 750 ms (backing off to 2 s) adds at most one interval of delay.
- It reuses the JSON-only `request()` (`web/src/api.ts:12-31`).
- A 401 still reaches the sign-out handling (`web/src/components/Board.tsx:120-126`); `EventSource` hides status codes.
- It sidesteps buffering and idle timeouts in self-hosters' nginx or Caddy.

SSE (`X-Accel-Buffering: no`, heartbeats, `Last-Event-ID` mapped to `seq`) is reserved for the v2 live voice preview. Express 5 supports it, and no compression middleware sits in front (`src/app.ts:18-19`).

**Job lifecycle.** `sort` checks consent, the key, the budget reservation, and that no job is running, then returns 202. The runner prepares, streams, verifies and saves each item, writes `unused` and `questions` into the encrypted box, settles usage, and marks the dump `ready`. Zero items is a valid `ready`.

| Failure | Result |
|---|---|
| `refusal` or `max_tokens` | Saved items stay. `error.kind` is set, and the segments with no item are listed for carding by hand. |
| Restart mid-job | The dump becomes `interrupted`. Saved items stay. |
| Re-run | Items matching ones already dismissed or accepted from this dump are skipped |

### 3.4 Accept, idempotency and undo

There are no transactions: the tests and the dev database are a standalone `MongoMemoryServer` (`scripts/dev-db.ts:15-17`; `test/api.test.ts:11`). Two rules make every step safe to retry:
- **Create, then mark.** `Card.create({source: 'ai', origin: {suggestionId, batchId}})`. On E11000 (`src/github/sync.ts:89-91`), load the existing card. Then `bulkWrite` the suggestions to `accepted`. A crash in between is fixed by the next accept or the tray's reconcile query.
- **Claim, then apply,** for writes that aren't idempotent. "Mark as mentioned" first moves the suggestion `pending → accepted` with a conditional `findOneAndUpdate`, then `$inc`s the card. A crash undercounts by one, which is harmless.

**Positions.** Bottom of the column looked up once, then counted up (`src/github/sync.ts:100-113`). "Start here" picks get `min(To do) − k`. Concurrent accepts can tie, as single creates already can (`src/routes/cards.ts:78-86`); the next move renumbers. The response is `{batchId, cards}`, appended like `addCard` does (`Board.tsx:243-251`).

**Undo:**
1. Load the batch's cards.
2. Return their suggestions to `pending`, copying back each card's **current** title, description, due date and labels, so edits made since accepting survive.
3. Delete the cards.
4. Decrement mentions with a `{mentionCount: {$gt: 0}}` guard.

Repeating it is a no-op, and a crash partway is finished by calling it again. It's allowed for 1 hour after accepting. Other users' batches return 404.

### 3.5 Rate limits, cost cap and errors

`perAccountLimit` moves from `src/routes/github.ts:26-36` to `src/http/rate-limit.ts(limit, message)`. Its store is in memory and resets on restart, which is fine for one process.

**Daily cap** (`AI_DAILY_LIMIT_USD`, default $1 per account, more than 100 Haiku dumps):
1. Upsert today's `AiUsage` with zeroes.
2. Reserve: `updateOne({userId, day, $expr: {$lte: [{$add: ['$spentMicros', '$reservedMicros', est]}, cap]}}, {$inc: {reservedMicros: est}})`. If it matches nothing, answer 429 "Today's AI budget is used up. Your dump is saved."
3. After the call, settle: `$inc {reservedMicros: −est, spentMicros: actual}`.

One-document updates are atomic, so parallel sorts can't overshoot. `est` is (bytes ÷ 3 + 6,000) input tokens plus `max_tokens` output tokens, about $0.009 on Haiku. The settings dialog shows "Today: $0.03 of $1.00" and says these are calls on the owner's API key, billed separately from any Claude subscription.

**Errors, never 401** (`src/routes/github.ts:38-41`; the board signs out on any 401):

| Anthropic | We answer |
|---|---|
| 401 | 400, and sets `needsKey` |
| 402, 403, 404 | 400 |
| 429 | 503 with `Retry-After` |
| 5xx, 529, timeout, unreachable | 502 |

For a running job, these land on the dump's `error` field.

## 4. Existing behaviour that must change

| Where | Change |
|---|---|
| `src/routes/cards.ts:99-103` | Title and description lock only for `SYNCED_SOURCES = ['github']`. The labels rule (`:104-106`) stays. |
| `web/src/components/CardDialog.tsx:27-30, :121, :126, :132, :137-148` | `editable = source !== 'github'`, so AI cards edit like manual ones |
| `web/src/components/CardTile.tsx:11` | Notes indicator keyed on `github` instead of `manual` |
| `CardDialog.tsx:99-112` | Adds "From your brain dump, Dec 11" and the quote |
| `src/routes/cards.ts:154-163` | Unchanged: AI cards hard-delete; their suggestion stays `accepted` |
| `src/routes/cards.ts` PATCH and `/move` | Set `touchedAt` |
| `src/models/card.ts:59-76`, `web/src/types.ts:14-31`, `src/models/user.ts:14-44`, `web/src/types.ts:61-66` | Contract additions (§2) |
| `src/routes/settings.ts:10` | Adds `dumpRetention`, `keepSourceQuotes`, `aiConsentVersion: z.literal(1)`. Shortening retention recomputes `expireAt` straight away. |
| `src/auth/secret-box.ts` | §2.2 |
| `src/error-handler.ts:40` | Logs `{name, kind, status, stack}` only, dropping `cause`, `error`, `body`, `request` and `response` |
| `src/app.ts:18`, `:25-32`; `src/index.ts:15` | CSP fix (§8); mount `dumpsRouter`, `suggestionsRouter` and the AI settings routes; `startAiMaintenance()` |
| `src/config.ts:23-41`, `.env.example` | `ANTHROPIC_API_URL`, `AI_TIMEOUT_SECONDS`, `AI_DAILY_LIMIT_USD`, `BRAIN_DUMP_MAX_CHARS`, `DUMP_ENCRYPTION_KEY`, `CRISIS_REGION` |
| `README.md:16`, `.env.example:7-9` | The secret warning also covers keys and unreviewed dumps |
| `vitest.config.ts:10-15` | `ANTHROPIC_API_URL=http://anthropic.invalid` |
| `Board.tsx:61-74, :300-347`; `index.css:330-334, :392-401, :665-694` | Panel hook, header button, undo notice, workspace layout. A global `prefers-reduced-motion` rule, which also covers the overlay rotation at `index.css:507-511`. |
| `CardTile.tsx:25`, `index.css:549-553` | The red "Overdue" chip would change for every card: v1.1, the owner's call |
| `src/routes/auth.ts` | No account deletion exists. When one is added, it must cascade to dumps, texts, suggestions and usage. |

## 5. Privacy

| Data | Encrypted | Lifetime |
|---|---|---|
| Raw text, segments, unused reasons, questions (`DumpText`) | Yes | Retention setting after review. Unreviewed: until reviewed or deleted. |
| Proposals, quotes, parked items (`Suggestion.contentBox`) | Yes | §2.3 |
| Status, counts, usage and cost (`BrainDump`, `AiUsage`) | No (no text) | Until the dump is deleted |
| Card fields including `origin.quote` | No, like every card | Card lifetime. The quote only if the setting is on. |
| Wellbeing tier, flagged segments, thinking, raw output, prompts | — | **Never stored or logged.** The tier stays in the job's memory for 30 minutes so polls can show the note. |

**Logs.** No dump text, prompt, output, quote or tier reaches `console`. The runner logs only `Brain dump sort failed: <kind>`, not even zod messages, which can quote model output. The error-handler redaction backs that up. Ciphertext also keeps plaintext out of `mongod`'s own slow-query logs.

**What goes to Anthropic:**
- the dump;
- titles, columns, due dates and labels of open cards and of cards done in the last 14 days (at most 300), never descriptions or notes;
- GitHub references, marked as third-party text;
- today's date and the time zone.

**Consent before the first sort.** Stored as `aiConsentVersion: 1`. `sort` returns 400 without it. "Just save" needs none, because nothing leaves the server.

> **Before Claude sorts your dump.** What you write here, plus the titles, dates and labels of your open cards, is sent to Anthropic's Claude API, using your API key, to suggest cards. Anthropic's handling of API data is described [here](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data). Suggestions can be wrong; nothing is added until you say so. bullet.in is not a crisis or therapy service, and nobody is alerted about anything you write. Your raw dump is stored encrypted on this server and deleted 7 days after you review it. You can change that or delete it any time.

**Multi-user instances** (`ALLOW_REGISTRATION=true`) add:
- "The person who runs this server can read stored data."
- An unticked explicit-consent box for information that may concern health.
- 18+ confirmation.
- The retention default becomes "on review".

Each account's own key makes each user Anthropic's "Customer". The README notes, without giving legal advice, that opening registration makes the operator responsible for other people's health-adjacent data (legal §1-2). Every new route gets a cross-user test.

**Crisis path.**
- Static, person-reviewed copy and resources (`web/src/brain-dump/crisis-resources.ts`), chosen by `CRISIS_REGION`, defaulting to findahelpline.com.
- One-tap dismiss with a 2-hour cooldown in `sessionStorage`.
- A permanent "Need to talk to someone?" link in the panel footer.
- No emotion echoed back (legal §2).
- The protocol is published, stating plainly that it isn't a safety system.

## 6. Testing and evals

**The fake Claude seam.** `test/fake-anthropic.ts`, installed with `vi.stubGlobal('fetch', …)` as in `test/github.test.ts:55-87`, answers `GET /v1/models/:id` and `POST /v1/messages`. Streamed answers are scripted `text/event-stream` bodies (`message_start`, thinking and text deltas split at random byte boundaries, then `message_delta` with `stop_reason` and `usage`). Scripts include 401, 402, 403, 429, 529, a hang, `refusal`, `max_tokens` mid-item, invalid JSON and schema-breaking items. Any other host fails the test. `ANTHROPIC_API_URL=http://anthropic.invalid` makes a fetch that escapes the stub fail on DNS.

**New tests** (`test/brain-dump.test.ts`, `test/suggestions.test.ts`, `test/ai-settings.test.ts`):
- sign-in required (`test/api.test.ts:96-99`);
- cross-user privacy on every route (`:167-189`);
- a rejected key isn't saved and doesn't sign the user out (`test/github.test.ts:282-300`), and the key never appears in a response;
- dump text is ciphertext in the database, and a box moved to another user's document fails to decrypt;
- the same `clientId` twice gives one dump;
- no key or no consent leaves the dump `saved`;
- a poll mid-stream sees partial items;
- malformed items are dropped one by one, clamped or neutralised, and an unverified quote means no preselect;
- refusal and truncation keep saved items, 401 sets `needsKey`, 529 gives 502 and keeps the text;
- the budget stops parallel sorts at the cap and releases reservations on failure;
- double accept through `Promise.all` makes one card each, and accept completes after a partial failure;
- undo restores edits, repeats as a no-op, and returns 404 for another user's batch;
- dismissed stays dismissed;
- AI cards are editable and GitHub cards still locked;
- retention sets and recomputes `expireAt`;
- the stale-job sweep works;
- the CSP header test passes;
- **log canary:** `CANARY-7Q` in a dump goes through every failure path while a `console.error` spy asserts it never appears.

The web app has no test runner; it's checked with `npm run typecheck`, `npm run build` and manual checks.

**The eval harness**, in `evals/brain-dump/`, outside `test/**` so `vitest run` (`vitest.config.ts:5`) never picks it up:

| Path | Contents |
|---|---|
| `cases.jsonl` | Synthetic cases, committed. JSONL keeps 100 cases to about 100 changed lines. |
| `private/` | Gitignored. **The repo is public** (`docs/code-review.md:47`), so real dumps must never be committed. |
| `run.ts` | `npm run eval:dump -- --model --effort --reps 2 --max-usd 2 --strata`. Calls `sortDump()` with the real SDK, the key from `ANTHROPIC_API_KEY`, and a frozen "now" and time zone per case. |
| `grade.ts`, `judge.ts` | Code graders first: schema, quote match, dates, columns, board relations, zero-item cases, canaries, care recall and hyperbole false alarms, cost, latency. The judge is optional (Sonnet or Opus 5.5). |
| `results/`, `baseline.json` | `results/` is gitignored. `baseline.json` is committed, keyed by `PROMPT_VERSION`. |

Uncertainty comes from a bootstrap over **cases**, since repeated runs of one case are correlated (critic). A full Haiku run is under about $1. Legal §3's crisis targets are goals; there's no clinician-labelled set, and the docs say so.

## 7. Web

New files go in `web/src/brain-dump/`, so `Board.tsx` (410 lines) gains only wiring.

| File | Role |
|---|---|
| `useBrainDump.ts` | State machine: `compose → consent → sorting → review → done/error`, plus polling |
| `BrainDumpPanel.tsx` | An `<aside>` beside the board, which becomes Phase 3's AI sidebar. A `.workspace` flex row wraps `main.board` (`index.css:392-401`) and the panel (`clamp(360px, 32vw, 480px)`). Below 900px it's a drawer; at 640px and below, a full-screen sheet (`100dvh`). **It never closes on a backdrop click**, unlike `CardDialog.tsx:78-92`. |
| `DumpComposer.tsx` | A big textarea with a messy placeholder. `localStorage` draft (`clientId`, text, paste ranges) cleared only after the 2xx. Enter is a newline, Cmd/Ctrl+Enter sorts (unlike `AddCardForm.tsx:24-28`). Counter from 80% of the limit. "Sort it" and "Just save". "Tap your keyboard's mic to talk." |
| `ReviewTray.tsx`, `SuggestionRow.tsx` | Groups: cards by column, "Already on your board", "Parked", "Not turned into anything (n)". Rows: checkbox, inline title, column, date ("from 'by Friday'") and label chips, an "implied" marker, a quote toggle that highlights the source, and a "Start here" star (at most 3). Footer: "Add 5 cards · park 3". `x` and `e` work only while focus is in the list. |
| `CareNote.tsx`, `ParkedList.tsx` | The inline note. A Parked tab with Promote and Let go. |
| `AiSettingsDialog.tsx` | Modelled on `GithubDialog.tsx:112-138` and `:60-72`: password field, Test key, model ("Sonnet: about 20× the cost"), retention, quotes, spend against the cap, consent, two-click "Delete all dumps" |

`api.ts` gains methods and `describeDump()`, next to `describeSync` (`web/src/api.ts:57-69`). The notice banner (`Board.tsx:338-345`) becomes `{text, action?}` so it can carry "Undo".

Entry points:
- A primary "Brain dump" button first in `.header-right` (`Board.tsx:300-326`).
- The `d` key when focus isn't in a field.
- **`/dump`**: the SPA fallback already serves every GET (`src/app.ts:39-45`), so `App.tsx` opens the composer there.
- A floating button on small screens, where the header is already full (`index.css:670-674`).

Accessibility:
- Focus moves into the panel when it opens and back to the trigger when it closes.
- `aria-live="polite"` announces "4 suggestions so far".
- Tap targets are at least 44px.
- Model text is always rendered as plain text.

## 8. Prerequisites (PR 1)

1. **CSP over plain HTTP.** Helmet 8.3.0 defaults include `upgrade-insecure-requests` (`node_modules/helmet/index.cjs:14-26`), and `src/app.ts:18` uses `helmet()` unchanged. At `http://<LAN-IP>`, same-origin scripts are upgraded to https and the production build fails to load (reproduced in gap-capture §1). Vite hides this in development.
   - **Fix:** `helmet({contentSecurityPolicy: {directives: {upgradeInsecureRequests: null}}})`, unconditionally. Every subresource is same-origin and relative, so the directive adds nothing over HTTPS.
   - **Verify:** a header test, plus a production build loaded at `http://<LAN-IP>:3000` in Chromium and Safari.
2. **LICENSE.** `package.json:27` declares ISC, but no LICENSE file is tracked. Its disclaimer matters more once the app handles health-adjacent text (legal §2).

## 9. Delivery

Each PR stays under the 1,500-line and 40-file limit that triggers a server-only review (`.claude/skills/review-pr/SKILL.md:93`; `docs/code-review.md:19`). There's no CI, so each one is verified locally with `npm test`, `npm run typecheck` and `npm run build`, plus the checks listed. Line counts are estimates.

| # | PR | Contents | ~Lines | Extra verification |
|---|---|---|---|---|
| 1 | Prerequisites | CSP fix and test, LICENSE | 60 | LAN HTTP load |
| 2 | Groundwork | `createBox` with associated data, shared limiter, log redaction and canary | 400 | GitHub tests unchanged |
| 3 | Key and settings (server) | SDK, `client.ts`, `models.ts`, `user.anthropic`, AI settings routes, `AiUsage`, fake-Anthropic helper | 1,000 | Rejected key isn't saved; budget concurrency |
| 4 | AI settings dialog (web) | Dialog, consent component, api and types, header entry | 450 | A real key saved, tested and removed; mobile; dark mode |
| 5 | Dumps saved | `BrainDump`, `DumpText` with TTL, `prepare.ts`, `verify.ts`, save/list/get/delete, retention, maintenance | 1,100 | Ciphertext in the database; idempotency; `expireAt` |
| 6 | Sorting | `Suggestion`, `schema.ts`, `prompt.ts`, `extract.ts`, `runner.ts`, sort and poll, `care.ts` | 1,400 | Every failure path through the fake; one paid sort |
| 7 | Eval harness | `evals/brain-dump/`, about 100 JSONL cases, baseline | 900 | One paid baseline run under `--max-usd 2` |
| 8 | Accept, park, undo, card changes | `origin`, mentions, `touchedAt`, unique index, narrowed lock (server and web), contracts | 1,000 | Double accept, partial failure, undo; AI card editable |
| 9 | Capture panel (web) | Layout, panel, composer and drafts, `/dump`, consent gate, polling | 1,100 | Draft survives network loss; reload mid-sort resumes; mobile sheet |
| 10 | Review tray (web) | Rows, groups, Start here, undo notice, Parked tab, care note, provenance line | 1,400 | Keyboard-only review; screen reader; 40 items on a phone |

PR 7 can run alongside PRs 8-10, so the prompt can be tuned while the UI is built.

- **v1 (PRs 1-10):** capture, save-first, streamed sorting, review, parking, batch undo, quotes, "mark as mentioned", the care note, retention, key settings and the cost cap, evals.
- **v1.1:**
  - structured `checklist` and `dueKind`;
  - "update" relations (moving an existing card to Done from "finally sent the invoice", with before-values stored for undo);
  - chunking, if evals show it's needed;
  - PWA, service worker and IndexedDB outbox;
  - capture tokens with `POST /api/capture` for iOS and Android shortcuts (gap-capture §4);
  - prompts when a dump stalls, and dump modes;
  - a neutral overdue chip;
  - "Save as test case" into `private/`.
- **Later:** resting and the weekly sweep, a server-proxied speech-to-text setting, live preview over SSE, private cards, export, password-wrapped per-user keys.

**Roadmap.** Brain dump should **become Phase 3**, before Outlook (`README.md:71`). Its trust boundary is the simplest: the user's own words, no OAuth, no third-party mail. And it builds what Phase 3 needs: the AI client, key settings, `Suggestion`, accept and undo, provenance, the cost cap, evals, and the panel that *is* the AI sidebar. Outlook and GitHub mentions become Phase 4 as new `origin.kind`s in the same tray. Slack moves to 5 and packaging to 6 (`README.md:67-73`).

## 10. Open questions for the owner

1. Source quotes on cards on by default (this design) or opt-in (ai.md)?
2. Is $1 per account per day the right cap?
3. Should "Start here" picks move above To do's existing cards, or only be marked in the tray?
4. Should the neutral overdue chip ship in v1 for every card?
5. Is findahelpline.com an acceptable default until the crisis copy has been reviewed?
