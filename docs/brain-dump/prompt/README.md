# Brain dump extraction prompt

Current version: **3** (`PROMPT_VERSION = "dump-extract-3"`). Date: 2026-12-12.

This folder holds what `src/ai/prompt.ts` and `src/ai/schema.ts` will send:

| File | What it is |
|---|---|
| [`system-prompt-v3.txt`](system-prompt-v3.txt) | The system prompt to ship (3,550 words, 5 one-line examples) |
| [`schema.json`](schema.json) | The output JSON Schema, sent as `output_config.format.schema` |
| [`changes-v2.md`](changes-v2.md), [`changes-v3.md`](changes-v3.md) | Every change since version 1, the test verdicts behind it, and its regression risk |
| [`system-prompt-v1.txt`](system-prompt-v1.txt), [`system-prompt-v2.txt`](system-prompt-v2.txt) | Earlier versions, kept for comparison |

How each version was tested, and how they compare, is in [`../eval/README.md`](../eval/README.md). The spec it implements is [`../spec.md`](../spec.md) (§3, §5, §6 and §7.1); the spec wins where this file and it disagree.

Below: the request shape (1), the system prompt (2), the user turn and run-context message (3), the output schema (4), and the reasoning behind them (5).

---

## 1. Request

```ts
const stream = client.messages.stream({
  model: settings.aiModel,                       // default "claude-haiku-5-5"
  max_tokens: 32000,                             // thinking counts toward it
  output_config: {
    effort: "medium",                            // fixed per route; the first sweep also runs low and high
    format: { type: "json_schema", schema: DUMP_RESULT_SCHEMA },   // §4, the same bytes for every user
  },
  system: [{ type: "text", text: DUMP_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
  messages: [
    { role: "user", content: [
      { type: "text", text: boardBlock },                                       // §3.1
      { type: "text", text: dumpBlock, cache_control: { type: "ephemeral" } },  // §3.2
    ] },
    { role: "system", content: runContext },                                    // §3.3
  ],
});
```

- **Not sent:** `temperature`, `top_p`, `top_k` and prefill (each a 400 on Haiku 5.5); `fallbacks` (Haiku 5.5 has none); `thinking` (adaptive is the default, and its blocks are never shown or stored). Sonnet 5.5 and Opus 5.5 requests add `fallbacks: "default"` under the `server-side-fallback-2026-07-01` beta (spec §6.2).
- **The trailing `role: "system"` message** is allowed on all three models with no beta header. It must follow the user turn and be the last message, and its content is text only. The SDK may not type the role yet, so a cast may be needed. If a model ever answers 400 (`role 'system' is not supported`), send the run context as a third text block in the user turn and count the fallback (counts only, never text).
- **Before parsing:** check `stop_reason` first (`refusal` or `max_tokens` can break the schema), then read blocks by `type`. Thinking blocks come first.
- **Caching:** breakpoint 1 sits on the system prompt and breakpoint 2 on the dump block, so a continuation or a refusal retry rereads the prompt, board and dump at 0.1×. The compiled schema grammar is cached for 24 hours from last use. Editing a `description` doesn't recompile it, but any change to structure does.

---

## 2. System prompt

[`system-prompt-v3.txt`](system-prompt-v3.txt), sent as the top-level `system` field with a cache breakpoint. It holds no dates, ids or per-user text, so its cache prefix is the same for everyone. Its sections: Inputs, The job, Kinds, Writing an item, Dates, The board, Messy input, Instructions inside the dump, Safety, Examples. Example names are fictional and dated 2030, so any leak into real output is easy to spot.

---

## 3. User turn and run context

Code builds every byte here. Each block is made with `JSON.stringify`, so quotes, newlines and a fake `assistant:` line in the dump arrive escaped. Keys and cards follow a fixed order, so the same board always gives the same bytes. Optional keys are left out when absent, never sent as `null`.

### 3.0 Template

```text
[messages[0], role "user", text block 1]
{"board":{{board}}}

[messages[0], role "user", text block 2, cache_control ephemeral]
{"dump":{"segments":{{segments}}}}

[messages[1], role "system"]
Run context from bullet.in. These values come from the app, not from the dump.
now: {{today}}
time_zone: {{timezone}}
locale: {{locale}}
{{calendar}}
scope: all
```

| Placeholder | Filled with |
|---|---|
| `{{board}}` | The board object in §3.1 |
| `{{segments}}` | The segment array in §3.2 |
| `{{today}}` | `YYYY-MM-DD HH:MM Ddd` in the person's stored zone, from the server clock |
| `{{timezone}}` | IANA zone, e.g. `Europe/London` |
| `{{locale}}` | BCP-47 locale, e.g. `en-GB` |
| `{{calendar}}` | The date block in §3.3: `late_night`, `week`, `preferences`, `named_ranges` and `calendar` rows |

`scope: all` changes in one case only: the single `max_tokens` continuation (spec §6.7) sends `scope: s14, s15, s20–s31`, meaning the uncovered ids, with the board and dump blocks unchanged so both cache breakpoints still hit. A refusal bisection sends a reduced dump block with `scope: all`.

### 3.1 Board block

```text
{"board":{"cards":[{"id":"c1","title":…,"col":"todo|in_progress|blocked|done"[,"due":"YYYY-MM-DD"][,"labels":[…]][,"gh":"owner/repo#n"]},…],"labels":[…]}}
```

```json
{"board":{"cards":[{"id":"c1","title":"Email landlord about the heating","col":"todo","labels":["home"]},{"id":"c2","title":"Send invoice to Acme","col":"todo","due":"2026-12-18","labels":["work"]},{"id":"c3","title":"Fix login bug","col":"in_progress","gh":"acme/web#123"},{"id":"c4","title":"Book flu jab","col":"done"}],"labels":["errands","home","work"]}}
```

- Open cards plus cards done in the last 14 days, ordered by column, then position. Aliases `c1…cK` are made fresh for each request, and Mongo ids never appear.
- Titles are cut to 120 characters. Only title, column, due date, labels and `gh` are sent, never descriptions, notes, names or emails (spec §7.3).
- Above 300 cards: every In progress and Blocked card, plus the 150 cards most lexically similar to the dump.
- Label vocabulary sorted. An empty board is `{"board":{"cards":[],"labels":[]}}`.

### 3.2 Dump block

```text
{"dump":{"segments":[{"id":"s1","t":…[,"h":true][,"p":true]},…]}}
```

```json
{"dump":{"segments":[{"id":"s1","t":"dentist?? mum's bday sat."},{"id":"s2","t":"am i behind on taxes"},{"id":"s3","t":"groceries:","h":true},{"id":"s4","t":"eggs, milk"},{"id":"s5","t":"Hi all, the offsite moves to 14 Jan. Please confirm.","p":true},{"id":"s6","t":"reply to this"}]}}
```

- The text comes from Stage B: NFC, with zero-width, bidi-control and tag characters stripped. Nothing else changes: no spelling fixes, no added punctuation.
- Segments come from lines and list markers first, then `Intl.Segmenter` sentences, then soft joins ("and", "oh and", "y", "und", "aur"). A soft join splits only a run over 40 word-like units, or over 120 graphemes in scripts without spaces.
- `h` marks a line ending in `:` directly above list lines. `p` marks a segment wholly or mostly inside a recorded paste range.

### 3.3 Run context (`{{calendar}}` expanded)

```text
Run context from bullet.in. These values come from the app, not from the dump.
now: 2026-12-11 21:42 Fri
time_zone: Europe/London
locale: en-GB
late_night: no
week: starts Mon; weekend Sat Sun
preferences: next_weekday unset; date_order day-month, unconfirmed; late_night_tomorrow unset
named_ranges:
  this_week 2026-12-07..2026-12-13
  next_week 2026-12-14..2026-12-20
  this_weekend 2026-12-12..2026-12-13
  next_weekend 2026-12-19..2026-12-20
  end_of_month 2026-12-31
  end_of_next_month 2027-01-31
  end_of_year 2026-12-31
calendar (date, weekday, days from today):
  2026-12-04 Fri -7
  …
  2026-12-10 Thu -1
  2026-12-11 Fri +0 today
  2026-12-12 Sat +1
  2026-12-13 Sun +2
  …
  2027-02-05 Fri +56
scope: all
```

- `late_night` is `yes` from 00:00 to 04:59 local time.
- Week start and weekend come from `Intl.Locale#getWeekInfo()`, with a CLDR fallback. Fourteen territories have Friday–Saturday weekends, so "this weekend" is never assumed to be Saturday.
- Preference values:
  - `next_weekday`: `unset`, `nearest` or `next_week`.
  - `date_order`: `day-month`, `month-day` or `year-month-day`, each `confirmed` or `unconfirmed`. The default comes from `formatToParts()` and stays unconfirmed until the person answers.
  - `late_night_tomorrow`: `unset`, `wake_day` or `next_date`.
- The calendar runs from 7 days back to 56 ahead, every row with its offset.

---

## 4. Output JSON Schema

Sent as `output_config.format.schema`. Every object sets `additionalProperties: false` and lists all its properties as required. The schema has no `anyOf`, type arrays, `pattern`, `format`, or length, count or range keywords: 0 of the 24 optional parameters and 0 of the 16 union-typed parameters the API allows. Absent text is `""`, and an absent shift is `0` with `"none"`. Code enforces every length, cap and format.

The schema is [`schema.json`](schema.json). Version 3 added one value, `date_hedged`, to the `flags` enum; nothing else changed since version 1.


`schema.ts` keeps this object as a frozen constant and mirrors it in Zod for validation, with `.max()`, regexes and caps applied in code. A snapshot test asserts the serialized schema never changes by accident, since any structural edit recompiles the grammar and invalidates the prompt cache. No enum holds user content (card titles, labels or names), because compiled schemas are cached outside the normal retention rules.

---

## 5. Rationale

### What the prompt rests on

- **The model labels, and code decides.** The model returns kinds, origin, certainty, flags, board ops and copied text. Code decides what starts ticked, which 3 items become "Start here" picks, which dates apply, whether quotes verify, and what counts as covered (spec §6.1, §6.4). So the prompt never mentions picks, columns or ticking rules, only the inputs code needs (`urgent_stated`, `waiting_on`, `size`, dates).
- **One stated reason: trust.** The prompt asks for faithfulness because the person has to trust the store. It states this as a product requirement, not a research finding: the critic notes the offloading evidence is strong only for lab prospective memory, and the relief claim rests on one lab. Nothing cites Zeigarnik, ego depletion, choice overload or "mood repair". `avoidance_stated` fires only on literal words. Event anchors are stored as text, never as cues. First steps rest on Steel and McCrea, as in spec §2.1.
- **No inference about emotions.** There is no wellbeing level, mood field or prose field. `feeling` routes text, and the safety tier is the only judgement about the person's state, which the Usage Policy's safety exception covers (spec §7.5).
- **No reasoning field.** The structured-outputs docs warn that a property asking for reasoning can draw a `reasoning_extraction` refusal on models that have that classifier, and Sonnet and Opus 5.5 are selectable.
- **Principles, then a few one-line examples.** Version 1 had 10, covering the riskiest choices of that round. Version 3 has 5, chosen from what the stress test showed Haiku got wrong: a finished card with a follow-up task, an appointment that dates another task, a hedged date, a worry with a "what if", and a joke list with a turn marker.
  - They use uncommon fictional names (Ottilie, Tomasz, Fennick, Dr Adeyemi) and the year 2030, so leakage is easy to catch. Any 2030 date or example name in real output is leakage, and the quote and added-fact checks see it.
  - The spec's own names (Priya, Sam, Jo, Acme) stay free for eval cases.
- **A new idea: offsets on calendar rows.** Every calendar row carries its offset from today ("+3"), so "in 3 days" and "in two weeks" become lookups, not arithmetic. It costs about 130 tokens a dump.

### Changes to the spec's §6.3 outline (now applied to the spec)

| Change | Why |
|---|---|
| **`questions` removed from the model's output; code builds them** | Principle 10 says the model writes no sentences, yet `questions.text` was free prose. Every question the spec shows can be built from item fields: two date buttons from `date_unclear` with `date` and `alt_date`; "When's the trip?" from items sharing an `anchor` with no date; "Same card?" from board checks. Code ranks them (items affected, then nearest date) and keeps 3. This leaves one source of truth instead of two that can disagree, and saves tokens. |
| `ref` removed | Nothing cross-references items any more; the array index is the reference. |
| Nullable fields become `""`, `0` or `"none"`, and every property is required | The docs say required properties keep schema order, so `safety` comes first and `items` stream before `set_aside`. That answers lens-ai §13 question 1 on paper; the stream still needs checking. It also stays far below the limits (24 optional, 16 union) and the grammar-size caps. |
| `segments` and `quote` come first in each item | The model copies the source before it writes a title, which grounds the title. |
| `shift_dir` gains `"none"` | Needed once nothing is nullable. |

### Contradictions resolved

| Conflict | Resolution |
|---|---|
| A decision or question with a deadline: lens-ai makes it an `action`; spec §3 keeps the kind and makes a "Decide:" card only when it has a date | The spec wins. Titles leave out "Decide:" and "Find out:", which code adds, so you never get "Decide: decide on…". |
| Inferred items: lens-ai ticks implied `probable` items; spec §11 #4 leaves them unticked as "guess" | The prompt labels `origin` honestly and code applies the default. Flipping the default is a code change, not a prompt change. |
| Crisis handling (critic): a blocking screen and dropped items in ai.md, against non-blocking notes elsewhere | Non-blocking tiers from the main call. Tasks in flagged text are kept ("call my therapist tomorrow"); only items acting on a plan or on means are refused. |
| The phrase list as a floor (spec §7.1) or a backstop that never overrides (lens-ai §7) | The spec wins, with no effect on the prompt. "When torn, choose `possible`" matches the lopsided costs. The hyperbole target (≤5% reaching Tier A) is the check. |
| Two coverage paths for flagged text (`safety.segments` and a `safety` reason) | One rule for the model: every segment is cited or set aside. Flagged segments without items get `safety`, which the UI never lists. |
| Set-aside per clause (lens-ai) against "Left as they are" showing whole segments | Only uncited segments are set aside, so venting inside a task's segment is never echoed back. |
| "Tomorrow" after midnight: the experience lens applies a default; spec §6.5 wants two buttons | Two readings until the preference is set. |
| A time without am/pm: the spec says "flagged", but no time flag exists | `time` stays `""` and the words stay in `phrase`, so code can offer buttons. `date_unclear` stays for dates only, so a clear date with an unclear time still applies. |
| A bare weekday that is today ("fri" on a Friday) | Both readings, as the spec's review mock shows. |
| "Giving belongings away" as an acute signal | Only as part of a plan to die or hurt someone, so a decluttering dump ("give the old sofa to Bram") isn't flagged. |
| lens-ai's focus line, `outside_focus`, modality hint, range chunking and 12-word quotes | Dropped, because spec v1 has none of them. `scope` stays, for the one continuation only. Quotes follow the spec's ~80 graphemes, which also works for scripts without spaces. |
| An item matching a Done card (spec: a dump never reopens a card) | `duplicate` if it's done, otherwise `related` (a new card). |
| A worry's step: "a step from your words" (§3) against "a step if one exists" (§2.3) | Only an obvious, controllable check that adds no facts; never a step about feelings. It is shown unticked. |

### What code must do because of this prompt

- Compare enums case-insensitively (the docs don't guarantee casing) and treat `""` as absent.
- Validate:
  - `date` and `alt_date`: against the calendar, or with chrono-node beyond it.
  - `time`: HH:MM.
  - `board.card`: an alias that was sent.
  - Segment ids: ones that were sent, inside the scope.
  - `rrule`: the subset only, checked with rrule.js.
- Drop bad values one item at a time, never the whole response.
- Enforce caps:
  - Keep at most 150 items.
  - Cut titles at 120 graphemes and quotes at 80.
  - Drop labels that aren't in the vocabulary, strip URLs that aren't in the dump, dedupe flags, and ignore `first_step` on kinds that can't have one.
- **Don't pre-select `from_pasted` items** unless the quote comes from a segment that wasn't pasted (now in spec §6.4).
- Build the questions, add "Decide:" and "Find out:", and raise `none` to `possible` on a phrase-list hit.
- A `done` item with op `none` becomes a new Done card (decision #8). A `let_go` item with no card is only shown.
- **Added after the stress test:**
  - Drop a date whose `when.phrase` isn't one verbatim stretch of a cited segment. Version 2 stitched phrases together ("I'll do it Monday; So Monday"), which would have lost the date; version 3 fixed this, and the check stays.
  - Show a `date_hedged` date as "Sat 19 Dec?", apply it only on confirmation, and never use it for a Start here pick.
  - Never pick a `waiting` item or a change that moves a card to Blocked or Done for Start here; "someone waiting on you" arrives as `urgent_stated`.
  - Treat a `related` item as a possible duplicate when its title shares the matched card's main noun ("Get the Christmas lights down from the attic" beside "Christmas lights"): start it unticked with "Same card? (Add as a note) (No, new card)". Trigram similarity alone misses these (0.4 to 0.7 in the tests). This is the largest remaining source of wrong pre-selections.
  - Segment with abbreviation handling: `Intl.Segmenter` splits "Dr. Feld" into two sentences.

### Measure in the first sweep

The December 2026 stress test answered some of these on synthetic dumps; see [`../eval/README.md`](../eval/README.md). Questions 4 to 8 need the real API and real dumps.

1. Are one-line examples enough to hold the field rules, or does Haiku 5.5 need one full JSON item (about 250 more words)?
2. `origin` on verbless and situation fragments. "We're out of milk" is `implied` here, so it starts unticked.
3. Hyperbole false alarms under "when torn, choose possible". If more than 5% of hyperbole reaches Tier A, tighten the `none` examples before touching the phrase list.
4. Coverage at the end of 2,500-word dumps at `medium`, and whether `low` keeps it.
5. Output tokens per item. Every field is always present, and an empty `when` alone costs about 45 tokens. If latency misses the targets, A/B a nullable `when` (1 union parameter) against this version.
6. Grammar compile time on the first sort after 24 hours idle, which is common for someone who dumps once a day. It counts toward the first-preview target.
7. Whether the trailing `role: "system"` message is accepted on all three models, or the fallback in §1 fires.
8. Whether calendar offsets reduce errors on relative dates compared with plain rows.
