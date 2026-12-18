# Handoff: state of bullet.in on 2026-12-18

This file lets a new Claude Code chat continue the project without the old conversation. The old chat ran from 2026-11-18 to 2026-12-18 and covered Phases 1 and 2, the review team, and the Brain dump design. [`CLAUDE.md`](../CLAUDE.md) has the standing rules; this file has the state. The owner is moving to a different Claude account, so §6 covers what that changes and how to start the new chat.

## 1. Where things stand

| What | Where | State |
|---|---|---|
| Phase 1: sign-in, cards API, React board | `main` (PR #2, plus the 401 fix in #8) | Merged |
| Phase 2: GitHub issues assigned to you | `main` (PR #10, merge 3872ed8) | Merged. Tested only against a local fake GitHub, **never with the owner's real token**. |
| Claude review team on PRs | `main` (PRs #3, #4, #6, #7, #9, #11) | Merged and working. See [`docs/code-review.md`](code-review.md). |
| Brain dump: spec, research, prompt, stress test, raw data | Branch `docs/brain-dump-spec`, **PR #12, open** | The automatic review covered only the first commit (fae815c), and only its harness scripts and the root README: "No issues found". Later commits (raw data, this file, `CLAUDE.md`) aren't reviewed, because pushes don't start a review. Waiting on the owner's decisions (§2). |
| Pre-Phase-1 project and ticket CRUD routes | Branch `backup/pre-phase-1-crud-routes`, and the local `git stash` it came from | Backup only, never merge |

`main` is at 1bad710. The old branches for PRs #1 to #11 are all merged and could be deleted, and the stash could be dropped now that the backup branch holds it (ask first). The remote branch `add-claude-github-actions-…` came from the Claude GitHub App's setup PR (#3).

**PR #12 follow-up:** Auto-fix (the desktop app's CI and review-comment watcher) was on in the old chat. A new chat should bind PR #12 and turn Auto-fix on again, if wanted.

## 2. Decisions waiting on the owner

1. **Brain dump as Phase 3**, ahead of the Outlook and GitHub-mention sources. Recommended: yes. It builds the AI client, key settings, review panel, accept and undo, and spend cap those need, and it has the simplest trust boundary. The README on PR #12 already shows it that way.
2. **The other 12 Brain dump decisions** in spec §11 ([`brain-dump/spec.md`](brain-dump/spec.md)). Each has a recommended default; the owner can accept them all at once. The ones with most effect:
   - raw dumps deleted 30 days after review;
   - inferred items start unticked;
   - a $1-a-day AI cap;
   - crisis wording shipped as a draft on the owner's instance, and reviewed by someone qualified before any public release;
   - multi-user instances off until enabled.
3. **Merge PR #12.** It's docs only, so it can merge before or after these decisions. Merging it also puts `CLAUDE.md` on `main`.
   - Optionally, first add the `claude-review` label for a full review, which uses Pro usage.
   - The raw stress-test data in `docs/brain-dump/eval/runs/` (about 4 MB, local paths scrubbed) becomes public with it. It could be dropped if the owner prefers.
4. **A license.** `package.json` says ISC, but there's no LICENSE file. That's Brain dump PR 1's job, but the owner picks the license.
5. **Later, for Phase 4 (AI sidebar sources):**
   - Scan on a timer or on demand. Recommended: on demand first.
   - Which source comes first. Recommended: GitHub mentions.
   - Outlook needs a free Azure app registration with `Mail.Read` for personal accounts. Claude walks the owner through it.
   - Before Phase 5: whether the owner's Slack workspace lets members install apps. To check, create an app at api.slack.com/apps with the `search:read` user scope and try Install to Workspace.

   Brain dump's spec settles whose Anthropic key is used: the owner's own Console key, billed per use and separate from the Pro plan.
6. **Owner-only account chores:**
   - Confirm that usage credits are off in claude.ai settings, so reaching the plan limit pauses reviews instead of charging. This was never confirmed.
   - Renew the `CLAUDE_CODE_OAUTH_TOKEN` repository secret before it expires, around 2027-11-18, using `claude setup-token`.
7. **The real-token test of Phase 2.** Claude must never handle the token. Steps for the owner:
   - Run `npm run db:dev` and `npm run dev`, then create the owner account.
   - Click Connect GitHub and paste their own token.
   - Close or unassign an issue, click Sync GitHub, and check the board.

   Token advice given:
   - A classic token with only `repo` for private repositories, or no scopes for public ones only.
   - A fine-grained token with read-only Issues also works, but covers one owner.
   - About 90 days' expiry, and authorize it for SSO organizations.

## 3. Next work for Claude

In order, once the owner says go:

1. **Brain dump PR 1, prerequisites:**
   - Fix `helmet()` in `src/app.ts`, whose default CSP sends `upgrade-insecure-requests` and likely breaks the production build over plain HTTP on a LAN. Add a header test.
   - Add the LICENSE.
   - A small Express server using `helmet()` with a script tag reproduces the CSP problem when you load it by LAN IP.
2. **Optional: a CI job** running `npm run typecheck` and `npm test`. Today GitHub runs only the Claude review. Ask before adding it, because it's a workflow change, and remember the review-workflow quirk in `CLAUDE.md`.
3. **Brain dump PRs 2 to 12**, per spec §10. Each stays under the 1,500-line review limit and is verified locally with `npm test`, `npm run typecheck` and `npm run build`, plus the checks in that table.
4. **Before shipping the prompt:**
   - Move the stress-test harness into `evals/brain-dump/` (spec PR 7).
   - Run the real API path.
   - Write the next prompt revision against the known gaps in [`brain-dump/eval/README.md`](brain-dump/eval/README.md#what-version-3-still-gets-wrong). The worst is near-duplicate "related" cards; dense dark humour raising the help-line note comes next.
   - Judges' suggestions not yet applied:
     - mark `urgent_stated` when someone asked something and is still waiting;
     - take a worry's `first_step` only from the person's own words;
     - a sub-step of an existing card becomes an `attach`.
   - The judges' full notes are in `brain-dump/eval/runs/workflow-results/r2-blind-judges-all-sets.json`.
   - Run `overlap.py` (see the eval README's "Rerunning it") before grading any new version. Don't trust a reviser's own changelog: `changes-v3.md` needed corrections.
   - Smaller spec questions the judges raised, to settle while building PRs 6 and 11:
     - whether venting about a card counts as a mention;
     - whether list lines may add facts to a matching card or only mark it "related";
     - whether a worry kept as a question is acceptable.
5. **Small things, any time (ask first for workflow changes):**
   - Markdown-only PRs, including changes to the reviewers' own `.claude/**/*.md`, are never reviewed automatically. The fix is the skip rule at `.github/workflows/claude-code-review.yml:78`. A PR that changes that file isn't reviewed itself, and the change only takes effect once merged.
   - On the next real PR review, check that the summary's "No tests changed for:" line appears only when server files changed without test changes. PR #11 changed this, and a synthetic test never reproduced the original stray line.
   - The AI model setting is stored per user (`settings.aiModel`, default `claude-haiku-5-5`, API in `src/routes/settings.ts`) but has no screen yet. Brain dump PR 4 adds one.
   - `web/src/App.tsx` has one lint warning, judged a false positive.
6. **Afterwards:** Phase 4 (Outlook with personal accounts only, GitHub mentions), Phase 5 (Slack read-only, work Microsoft 365), Phase 6 (Docker Compose packaging).

## 4. Product decisions in force

- **Distribution:** self-host first, bring-your-own keys and apps. Public SaaS maybe later.
- **GitHub (Phase 2):**
  - Connected with a pasted personal access token, stored encrypted with a key derived from `SESSION_SECRET`. An OAuth "Connect" button can come later.
  - One-way import of open issues assigned to the user, not PRs. GitHub owns the title, body, labels and state; bullet.in owns the column, position and notes.
  - A closed issue moves to Done, and a reopened one goes back to To do.
  - An issue no longer assigned to the user leaves the board. So does one the user removes, for good.
  - Syncs every 10 minutes, plus "Sync GitHub".
- **AI:**
  - The model is a user setting, defaulting to Claude Haiku 5.5 (`claude-haiku-5-5`).
  - Suggestions are always accepted or dismissed by the user before they become cards.
- **Outlook:** personal Outlook.com accounts first. Work Microsoft 365 mail needs IT admin consent and is deferred.
- **Slack:** read-only, no posting.
- **Geekbot standup button:** paused and out of the MVP. The owner isn't sure they want it.

## 5. Where the rest of the context lives

- **In the repo:**
  - [`README.md`](../README.md): features, setup and roadmap.
  - [`docs/code-review.md`](code-review.md): the review team.
  - [`docs/brain-dump/README.md`](brain-dump/README.md): the index of the spec, research, designs, prompt and stress test.
- **PR descriptions:** `gh pr view <n>` for #1 to #12. They explain each change and how it was tested.
- **Review cost:** the reviews so far cost $0.07 to $0.57 each at nominal API prices. Check `/usage` now and then.
- **On the owner's machine only, not in the repo:**
  - `.claude/handoff-notes.local.md` (git-ignored): the full consolidated notes from the old chat. It has dates, commit SHAs, every decision with its rationale, the CI debugging history and the research facts, plus local paths and notes on the owner's other projects, which is why it isn't committed. Read it when this file isn't enough.
  - Claude Code's memory notes for this folder. They belong to the old account's Claude Code setup on that machine, so a new account or machine may not load them. They're copied verbatim into Appendix A of `.claude/handoff-notes.local.md`.
  - The old chat's full transcript, a 24 MB JSONL file in Claude Code's project folder. It's searchable if something here turns out to be missing.

## 6. Moving to a different Claude account

Nothing about the code or GitHub depends on the Claude account. These things do:

1. **Getting to the work.**
   - **Same computer:** open this folder in Claude Code signed in to the new account. The checkout, `gh` login, `.env`, local database (`.data/`) and `.claude/handoff-notes.local.md` are already here.
   - **Another computer:**
     - Clone the repo and check out `docs/brain-dump-spec` (until PR #12 merges, it's the only branch with this file and `CLAUDE.md`).
     - Copy `.claude/handoff-notes.local.md` across by hand, because it's git-ignored.
     - Create `.env` from `.env.example`. A new `SESSION_SECRET` means pasting the GitHub token into the app again.
     - Run `gh auth login`.
2. **Review billing.**
   - The `CLAUDE_CODE_OAUTH_TOKEN` repository secret is the old account's token, so automatic PR reviews and `@claude` replies keep using the old account's plan until it's replaced. If the old account's subscription ends, reviews fail.
   - To move them: sign in to Claude Code as the new account, run `claude setup-token`, and paste the result into GitHub (Settings → Secrets and variables → Actions → `CLAUDE_CODE_OAUTH_TOKEN`).
   - The owner does this. The token never goes into a chat.
3. **Desktop app state.** Auto-fix watching of PR #12 was set in the old account's chat and doesn't move. In the new chat, ask Claude to bind PR #12 and turn Auto-fix on, and turn it off in the old chat so two chats don't act on the same events.
4. **Plan limits.** `CLAUDE.md` assumes a Pro plan. Tell the new chat if the new account's plan is different.

**First message for the new chat** (paste as is):

```text
You're taking over the bullet.in project in this folder from an earlier Claude Code chat on another account. You have none of its history. Read CLAUDE.md, docs/HANDOFF.md and, if it exists, .claude/handoff-notes.local.md (git-ignored private notes; read all of it, in parts). Then check the live state with git status, git log --oneline -8, git branch -a and gh pr list --state all --limit 15, and compare it with the notes.

Report back in plain language: what's on main, what's open and which branch this checkout is on; the decisions waiting on me, each with your recommendation; the next three pieces of work in order; and anything in the notes that git or gh contradicts or that looks missing. Also bind PR #12 to this chat and ask me whether to turn on Auto-fix. Don't change code, commit, merge or delete anything until I answer.
```

If its summary matches what you know, nothing important was lost. If something's missing, the old account's chat transcript is still in Claude Code's project folder on the old machine, and the private notes say where.
