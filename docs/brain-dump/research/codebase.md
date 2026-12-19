# Brain dump: fit with the bullet.in codebase

Research for the "Brain dump" product spec. Read-only review of this repository at `main` (1bad710), 2026-12-11. Every claim cites `path:line`. Nothing was run or edited.

## 1. The card model today

### Fields

`src/models/card.ts:10-47` defines one `Card` collection, scoped by `userId` (`:12`):

| Field | Definition | Notes for brain dump |
|---|---|---|
| `title` | required, trimmed, max 300 (`:13`) | The AI must clamp titles to 300. |
| `description` | max 20,000, default `''` (`:14`) | Shown as "Notes" on manual cards (`web/src/components/CardDialog.tsx:126`). |
| `column` | enum `todo / in_progress / blocked / done` (`:3`, `:15`) | Fixed. There is no Inbox, Someday or Backlog column. |
| `position` | number, "lowest first. Gaps are fine." (`:16-17`) | No `min`, so negative values would sort to the top. |
| `source` | enum `manual / github / ai` (`:8`, `:18`) | `ai` is reserved for "suggested by AI (a later phase)" (`:6-7`). |
| `externalId`, `externalUrl` | optional strings (`:19-21`) | Unique per `userId + source` when `externalId` is a string (`:51-54`). |
| `labels` | string array (`:22`) | Routes cap it at 20 labels of 1-50 chars (`src/routes/cards.ts:20`). |
| `dueDate` | date stored as midnight UTC, "only the date part matters" (`:23-24`) | Validated as a real `YYYY-MM-DD` (`src/routes/cards.ts:11-18`). |
| `completedAt` | set entering Done, cleared leaving (`:25-26`; `src/routes/cards.ts:134-140`) | |
| `notes` | user's notes on imported cards, max 20,000 (`:27-29`) | |
| `github` | `{repo, number, state}` subdocument (`:30-41`) | GitHub-specific. |
| `dismissedAt` | hides a removed imported card so sync doesn't bring it back (`:42-44`) | A pattern to reuse for dismissed suggestions. |
| `createdAt/updatedAt` | timestamps (`:46`) | |

`toPublicCard` (`:59-76`) is hand-mirrored by the web `Card` type (`web/src/types.ts:14-31`). There is no shared types package, so every new field has to be added to both files. The review team checks for "client/server contract mismatches" (`docs/code-review.md:13-15`).

### What a brain-dump card can express today

A title, a free-text body, a column, an order, labels (usable for context tags such as `errands` or `calls`), and one due date. That covers a plain "do X by Friday" item.

### What it can't express

- **Checklists or subtasks.** No sub-items and no parent/child link. A multi-step item ("plan the trip") can only become one card with a text list in `description`, or several unrelated cards.
- **Priority, effort, energy or time-of-day.** None exist. Labels are the only stand-in, and they're free text (`src/routes/cards.ts:20`), so they can't be sorted or filtered.
- **Recurrence.** No rule and no next-occurrence logic. The only background job is the GitHub sweep (`src/github/scheduler.ts:9-37`).
- **A start date or "not before" date.** There's only `dueDate`.
- **A link back to the dump.** `externalId` and `externalUrl` mean "imported item" (`src/models/card.ts:19-21`). `externalUrl` is rendered as a link, so the sync only accepts http(s) URLs there (`src/github/sync.ts:59-60`). It isn't the right place for an internal dump ID.
- **Parked, non-actionable items** (worries, ideas, notes to self). The four columns are hard-coded in four places: `src/models/card.ts:3`, `web/src/types.ts:1-8`, `layoutFromCards` (`web/src/components/Board.tsx:29-33`), and the column-dot CSS (`web/src/index.css:437-448`). Parked items therefore belong in the dump or suggestion model, not on the board.
- **Archive.** Done grows forever. `GET /cards` returns every visible card with no paging (`src/routes/cards.ts:64-71`).

### The edit lock

Two rules key off "not manual", so they would wrongly apply to brain-dump cards:

- The server rejects title and description edits on any card whose `source !== 'manual'` (`src/routes/cards.ts:99-103`). The web app makes those fields read-only the same way (`web/src/components/CardDialog.tsx:27-30`, `:121`, `:132`).
- The notes indicator and the "Notes" label switch on `source === 'manual'` (`web/src/components/CardTile.tsx:11`; `CardDialog.tsx:126`, `:137-148`).

Brain-dump cards created with `source: 'ai'` would be read-only. Users couldn't fix the AI's wording, which defeats the purpose. The lock exists because GitHub owns those fields and re-syncs them (`src/github/sync.ts:6-8`). Nothing re-syncs a dump card, so the rule should become "GitHub (or any re-synced source) is locked", not "anything but manual". Phase 3's accepted email suggestions raise the same question.

The create endpoint also can't build a full dump card. `createSchema` takes only `title`, `description`, `column`, `dueDate` and `labels` (`src/routes/cards.ts:22-28`): no `notes`, no `source`, no position. The web client sends only `title` and `column` (`web/src/api.ts:42`). Accepting suggestions therefore needs its own server path rather than N calls to `POST /cards`.

## 2. How the feature plugs into the server

### New models

Nothing like a dump or a suggestion exists today; the only models are `User` and `Card` (README `:58`). A shape that fits the codebase's conventions:

- **`BrainDump`**: `userId`, raw `text`, `status` (`processing / ready / failed`), `model` used, `error`, token usage, client `today` and time zone, timestamps; index `{userId, createdAt}`. Save the raw text before calling Claude, so closing the tab or an API failure never loses the dump. The GitHub connect route follows the same order: it saves the token first, then syncs and reports `syncError` separately (`src/routes/github.ts:79-94`).
- **`Suggestion`** (a shared collection, not embedded): `userId`, `origin: {kind: 'dump' | 'email' | 'github-mention', id}`, the proposed card fields (title, description, labels, dueDate, column), extras the board can't store yet (subtasks, priority, energy, "parked" type), `status` (`pending / accepted / dismissed / edited`), `cardId` once accepted, timestamps. Phase 3 needs exactly this, so building it here means Phase 3 adds origins instead of a second model.
- **Card provenance**: either `origin: {kind, id}` or `suggestionId` on `Card`, plus `toPublicCard` and `web/src/types.ts` updates. Then `CardDialog` can say "From your brain dump on Dec 11", like its GitHub provenance line (`web/src/components/CardDialog.tsx:99-112`).

Keep suggestions bounded (for example, at most 50-100 per dump) and clamp every field to the card limits before saving. `fieldsFrom` in the GitHub sync is the model: it trims, caps lengths, dedupes labels and falls back when a title is empty (`src/github/sync.ts:34-40`, `:51-64`).

### Routes and validation

Conventions to copy:

- **One router per area**, mounted in `src/app.ts:25-32`, with `router.use(requireAuth)` at the top (`src/routes/cards.ts:8-9`; `src/routes/github.ts:12-13`; `src/auth/session.ts:58-70`).
- **zod schemas** parsed at the start of each handler. Use `.strict()` on updates so unknown keys fail (`src/routes/cards.ts:31-40`; a test relies on it at `test/api.test.ts:124`). Use `.partial().strict()` for settings (`src/routes/settings.ts:10`). Error messages are user-facing ("Title is required", `src/routes/cards.ts:23`). `ZodError` becomes a 400 with `error` and `details[]` (`src/error-handler.ts:12-18`).
- **Ownership**: find documents by `{_id, userId}`, and answer 404 for bad or foreign IDs (`findOwnedCard`, `src/routes/cards.ts:54-62`).
- **Errors**: throw `HttpError` (`src/http-error.ts:1-10`). Never send a 401 for an upstream failure, because the board treats any 401 as "signed out" (`src/routes/github.ts:38-41`; `src/github/client.ts:3-5`; `web/src/components/Board.tsx:120-126`). An Anthropic "invalid key" must map to 400, and an outage or timeout to 502.

Likely routes: `POST /api/dumps`, `GET /api/dumps[/:id]`, `POST /api/dumps/:id/retry`, `GET /api/suggestions`, `PATCH /api/suggestions/:id`, and bulk `POST /api/suggestions/accept` and `/dismiss`.

Input size: `express.json` caps bodies at 100 KB (`src/app.ts:19`). An oversized body gets body-parser's own 4xx text (`src/error-handler.ts:33-38`), so give the dump text an explicit zod `max` and a client-side counter. The card fields' 20,000-character limit is a natural ceiling.

### Creating and positioning cards

- `POST /cards` puts a new card at the bottom with one "last position" query per call (`src/routes/cards.ts:78-86`). Two concurrent creates can get the same position. That's tolerable for one card, but fragile for twenty.
- For bulk accept, copy the sync's `nextPosition`: look up the bottom once, then count up (`src/github/sync.ts:100-113`). The cards keep the dump's order.
- To put urgent items at the top of To do, use positions below the current minimum. The schema allows negatives (`src/models/card.ts:17`), and the board sorts numerically (`web/src/components/Board.tsx:31`). The next move renumbers the column from 0 (`src/routes/cards.ts:142-149`).
- **No transactions.** The codebase uses none. `npm run db:dev` and the tests use a standalone `MongoMemoryServer` (`scripts/dev-db.ts:15-17`; `test/api.test.ts:11`), so multi-document transactions aren't available to self-hosters on a plain mongod. Make accept idempotent instead: set each new card's `externalId` to the suggestion ID, so the unique partial index (`src/models/card.ts:51-54`) rejects a double accept. Catch error 11000 the way the sync does (`src/github/sync.ts:89-91`, `:123-131`), then mark the suggestion accepted. A retry after a partial failure then completes the rest. If `externalId` is used this way, the delete route's special-casing of `github` (`src/routes/cards.ts:154-163`) has to stay keyed on `github`.
- Return the created cards, or the full list as `/move` does (`src/routes/cards.ts:151`). The board then appends them, as `addCard` does (`web/src/components/Board.tsx:243-251`), or reloads with `loadCards` (`:128-138`), as it does after GitHub connects (`:392-399`).

### Patterns to reuse from the GitHub import

- **Dismissal memory**: `dismissedAt` hides an item so it isn't re-imported (`src/models/card.ts:42-44`; `src/routes/cards.ts:43`, `:156-159`). This is tested at `test/github.test.ts:253-268`. Suggestions need the same "dismissed stays dismissed" behaviour, especially Phase 3's re-scanned emails. For dumps it lets a re-run skip items the user already rejected.
- **One job per user**: an in-memory map makes a second call share the running sync, with an explicit restart option (`src/github/sync.ts:216-230`). Use the same for "process this dump", to stop double submits spending twice.
- **Status on the parent document**: `lastSyncError`, `needsToken` and `lastSyncAt` live on `user.github` (`src/models/user.ts:17-29`), are written by `recordFailure` (`src/github/sync.ts:177-182`) and shown with an attention dot (`web/src/components/Board.tsx:314-319`). Mirror these as `user.anthropic.lastError` and `needsKey`.
- **Upstream client shape**: a typed error with a `tokenRejected` getter (`src/github/client.ts:6-17`), a 15-second timeout (`:33`, `:59-76`), friendly messages per status (`:37-45`), and a cheap call to validate credentials on save (`getViewer`, `:78-84`).
- **Defensive output handling**: the sync only stores http(s) links (`src/github/sync.ts:59-60`). Treat Claude's output the same way: parse with zod, clamp lengths, drop or neutralise URLs.
- **Notice text**: `describeSync` (`web/src/api.ts:57-69`) feeds the info banner (`web/src/components/Board.tsx:338-345`); "Brain dump: 7 tasks, 3 parked" fits there.

### Settings: encrypted Anthropic key and model choice

- `secret-box.ts` is generic. It uses AES-256-GCM with a key derived by HKDF from `SESSION_SECRET`, with a versioned format (`src/auth/secret-box.ts:4-33`). It works for an Anthropic key unchanged. The README already warns that changing the secret means pasting tokens again (`README.md:16`; `.env.example:7-9`). That warning needs to say "keys" too.
- Store the key the way the GitHub token is stored: `select: false`, encrypted (`src/models/user.ts:19-21`). Read it with `.select('+anthropic.apiKey')` (`src/github/sync.ts:185`). If decryption fails, set `needsKey` and ask for the key again (`src/github/sync.ts:190-197`).
- Model choice already exists. `AI_MODELS` lists Haiku, Sonnet and Opus 5.5 with Haiku as the default (`src/models/user.ts:3-6`, `:15`), `PATCH /api/settings` changes it (`src/routes/settings.ts:10-20`), and it's tested (`test/api.test.ts:191-200`). **The web app has no settings screen**: `aiModel` appears only in a type (`web/src/types.ts:65`). Brain dump needs a Settings or AI dialog with the key, the model and a "test key" action, modelled on `GithubDialog` (password input, "stored encrypted and never shown again", two-click disconnect: `web/src/components/GithubDialog.tsx:112-138`, `:60-72`).
- Validate the key format with a regex, like `tokenSchema` (`src/routes/github.ts:15-24`). Never return the key; return `{configured, lastError, needsKey}`, as `githubStatus` does (`:43-56`).
- **Optional server-wide fallback**: `ANTHROPIC_API_KEY` in `.env` would suit a single-user self-host. On an instance with `ALLOW_REGISTRATION=true` (`src/config.ts:34`), though, every user would spend the owner's key, so decide that explicitly.

### Rate limiting and cost guard

- `perAccountLimit(n)` keys a one-minute `express-rate-limit` window on the session's user (`src/routes/github.ts:26-36`). Its message is GitHub-specific, so move it into a shared helper. The store is the in-memory default, so limits reset on restart and aren't shared between processes.
- AI calls spend the self-hoster's money. Combine a per-minute limit on `POST /dumps` and retry with a zod size cap, a cap on suggestions per dump, and stored token usage per dump, so the UI can show cost and a daily cap can be added later.

### Config and .env conventions

`src/config.ts` reads `.env` through `dotenv`, fails fast with an instructive message (`:3-9`, `:18-21`), and exports one `config` object with a comment per field (`:23-41`). `.env.example` documents each variable with a plain-English comment and a default (`.env.example:1-29`). New candidates: `ANTHROPIC_API_KEY` (optional fallback), `ANTHROPIC_API_URL` (for proxies; compare `GITHUB_API_URL`, `src/config.ts:37-38`), `AI_TIMEOUT_SECONDS`, and `BRAIN_DUMP_MAX_CHARS`. No Anthropic SDK is installed (`package.json:32-42`).

### Tests

- Vitest with an in-memory MongoDB, a `supertest` agent per user, and collections emptied before each test (`test/api.test.ts:10-35`). `vitest.config.ts:10-15` supplies the env.
- Upstream services are faked by stubbing global `fetch` (`test/github.test.ts:55-87`). The Anthropic client must keep that seam: raw `fetch` like `src/github/client.ts:59-76`, or the SDK with an injected `fetch`. Then `npm test` never calls the real API or costs money.
- Tests to write, copying existing ones: sign-in required (`test/api.test.ts:96-99`); cross-user privacy (`:167-189`); rejected key without signing out (`test/github.test.ts:282-300`); dismissals stick (`:253-268`). New ones: malformed or oversized model output; a double accept creates one card.

## 3. The web app

### Structure

There's no router: `App.tsx` is a session state machine (`web/src/App.tsx:7-46`), and `Board` owns all state, including which dialog is open (`web/src/components/Board.tsx:61-74`, `:378-407`). The API helper is JSON-only (`web/src/api.ts:12-31`), so streaming progress would need its own reader. Dependencies are React and dnd-kit only (`web/package.json:12-18`).

### Style conventions

- Plain CSS with `:root` tokens and a full dark-mode set (`web/src/index.css:1-69`). The frontend reviewer flags hard-coded colours (`.claude/agents/review-frontend.md:33`).
- Buttons: `.button` with `--primary`, `--ghost`, `--ghost-danger`, `--danger`, `--small` and `--block` variants, plus `.link-button` (`index.css:155-238`). Header buttons are `button--ghost button--small` (`Board.tsx:302-325`).
- Forms: `.field` (label text in a `span`), `.field-row`, `.form-error` (`index.css:240-292`).
- Banners: `.banner` for errors (`role="alert"`) and `.banner--info` for notices (`role="status"`), each with a Dismiss link (`Board.tsx:329-345`; `index.css:366-380`).
- Chips: `.chip`, `--today`, `--overdue`, `--github` (`index.css:527-553`, `:660-663`). A "from dump" or energy chip fits here.
- Dialogs: native `<dialog>` opened with `showModal()` in an effect. Escape and backdrop clicks close it (`CardDialog.tsx:32-35`, `:78-92`). Width is `min(540px, 100vw - 32px)` (`index.css:599-607`).

### Accessibility patterns already used

`:focus-visible` outlines (`index.css:98-101`); `.visually-hidden` (`:107-114`), used for a hidden dialog heading (`CardDialog.tsx:95-97`) and the "(needs attention)" text (`Board.tsx:316-317`); `aria-labelledby` on dialogs; `aria-describedby` hints (`CardDialog.tsx:174-179`); `role="alert"` errors; `aria-busy` while loading (`Board.tsx:347`); counts with an `aria-label` (`BoardColumn.tsx:26-28`); dnd-kit screen-reader instructions and title-based announcements (`Board.tsx:40-43`, `:108-118`); Space to pick up and Enter to open cards (`CardTile.tsx:48-57`); two-click confirmation for destructive actions (`CardDialog.tsx:63-76`). Missing: no `prefers-reduced-motion` rule, while the drag overlay rotates (`index.css:507-511`); no global keyboard shortcuts; no `localStorage` drafts.

### Mobile behaviour

At 640px or narrower, the user name and `.wide-only` text hide to make room for the header buttons (`index.css:670-674`; `Board.tsx:308`). Columns become 85vw scroll-snap panes (`index.css:676-685`), `field-row` stacks (`:687-689`), and dialog padding shrinks (`:691-693`). Touch drag needs a 200 ms press (`Board.tsx:100-101`). The header already holds Sync, GitHub and Sign out, so a fourth button needs the `wide-only` treatment or an icon.

### Where the entry point and review screen fit

- **Entry point**: a `button--primary button--small` "Brain dump" in `.header-right`, before the GitHub buttons (`Board.tsx:300-326`). It would be the only primary button in the header. Add a keyboard shortcut and, on small screens, possibly a floating button.
- **Capture UI**: a dialog with a large textarea. Two risks. First, the dialog closes on backdrop click and Escape (`CardDialog.tsx:78-92`), so a stray click would throw away minutes of typing; the frontend reviewer explicitly looks for "forms that lose typed input" and "dialogs that close ... unexpectedly" (`.claude/agents/review-frontend.md:30`). Capture needs autosaved drafts (`localStorage`) and no close-on-backdrop. Second, Enter submits in `AddCardForm` (`AddCardForm.tsx:24-28`), but in a dump Enter must be a newline; submit with Cmd/Ctrl+Enter or a button.
- **Review screen**: 540px is tight for an editable list of 10-40 suggestions. Use a wide dialog variant (full-screen sheet on mobile), or better, a right-hand panel beside the board. That panel is Phase 3's "AI sidebar". The board is a horizontally scrolling grid inside a 100vh flex column (`index.css:330-334`, `:392-401`), so a sidebar means wrapping `main.board` in a flex row.

## 4. What Phase 3 can share

Phase 3 is the AI sidebar of email and GitHub-mention action items (`README.md:71`), each accepted or dismissed before it becomes a card. Brain dump can build first:

1. `src/ai/client.ts`: timeout, typed error with `keyRejected`, never a 401 (pattern: `src/github/client.ts`).
2. Encrypted key on `user.anthropic`, its status fields and routes, and a settings dialog with the model picker (backend: `src/routes/settings.ts:10-20`).
3. The `Suggestion` model with `origin`, accept/dismiss/edit routes, idempotent bulk accept, dismissal memory.
4. The review panel or sidebar.
5. A structured-output contract: zod schema, clamping, "treat input as data" prompting. The security reviewer already checks prompts for untrusted text (`.claude/agents/review-security.md:37`); a dump can contain pasted email.
6. Card provenance (`origin`), the narrowed edit lock (section 1), and a shared per-account rate limiter.

## 5. Constraints and risks

- **TypeScript strictness differs.** The server sets `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` (`tsconfig.json:16-17`). Code therefore spreads optional fields conditionally instead of assigning `undefined` (`src/routes/cards.ts:89-90`; `src/routes/auth.ts:60`), and checks indexed values (`src/github/client.ts:104-105`; `src/auth/secret-box.ts:26-27`). Zod `.optional()` output typed `T | undefined` won't pass straight into Mongoose `create`. The web config sets neither flag, nor `strict` (`web/tsconfig.app.json:1-26`); recent TypeScript versions default `strict` on. The server uses TypeScript 6 (`package.json:53`) and the web app TypeScript 7 (`web/package.json:25`).
- **No CI.** `npm test` and `npm run typecheck` are local only (`package.json:17-18`). The reviewers count code that won't compile or tests that fail as real issues for this reason (`.claude/skills/review-pr/SKILL.md:167`).
- **The review team's size limits.** A PR over 1,500 changed lines or 40 files gets a server-only review unless it's labelled (`.claude/skills/review-pr/SKILL.md:93`; `docs/code-review.md:19`). Brain dump should ship as about 3-4 PRs: (a) AI client, key and settings UI; (b) Suggestion and dump models and routes; (c) capture and review UI; (d) provenance and polish.
- **Single-user vs multi-user.** The default is one account (`src/config.ts:32-34`), but the security reviewer treats the app as multi-user (`.claude/agents/review-security.md:12`), and every query must filter by `userId` (`src/routes/cards.ts:59`, `:65`). Per-user keys and per-user rate limits follow from that.
- **Self-hosting.** It runs on standalone MongoDB with no transactions (`scripts/dev-db.ts:15-17`). There's no job queue, only in-process maps and timers (`src/github/sync.ts:216`; `src/github/scheduler.ts:31-37`). A restart mid-extraction leaves a dump stuck in `processing`, so treat stale ones as failed and offer retry. The key derives from `SESSION_SECRET` (`src/auth/secret-box.ts:12`).
- **Time zones.** Due dates are calendar days (`src/models/card.ts:23-24`). The browser computes "today" locally (`web/src/dates.ts:7-10`), and the server has no idea of the user's zone. The client must send `today` and its IANA zone with each dump, or "tomorrow" will be off near midnight.
- **Privacy.** Dumps can be intimate. Unhandled errors are logged with `console.error(error)` (`src/error-handler.ts:40`), so nothing that holds dump text should reach that path. Decide on retention (delete the raw text after review?) and whether to encrypt it at rest.
- **Cost.** Every extraction is pay-per-token on the self-hoster's key, separate from any Claude subscription. Fake the API in tests and show usage.
