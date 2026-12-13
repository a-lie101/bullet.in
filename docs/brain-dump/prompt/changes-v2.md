# Brain dump extraction prompt: v1 → v2 changes

Base: [`system-prompt-v1.txt`](system-prompt-v1.txt) (the prompt sent in round v1). New file: [`system-prompt-v2.txt`](system-prompt-v2.txt). Suggested `PROMPT_VERSION = "dump-extract-2"`.

- **Output schema: unchanged.** No field, enum or structure was touched. [`schema.json`](schema.json) is the schema (version 3 adds only `date_hedged`); the ideas that would need a schema change are in "Schema change ideas" below.
- **Length.** 3,195 tokens by `wc -w` (v1: 2,781). Counting only tokens with a letter or digit, which matches v1's "2,650 counting them", v2 is 3,091 (v1: 2,652). Without segment ids, aliases, dates and list numbering it is 3,066. That is about 3,000, as the brief allows. To make room, the kinds table became an inline list, most sentences were shortened, and five v1 examples whose rules are already in the prose were dropped.
- **v1 round in one line.** Of 48 runs, 37 passed. Failures: BD-08 (both runs), BD-10 (both), BD-13 r1, BD-14 (both), BD-15 (both), BD-20 r2 and BD-21 r2. Most of the minor problems repeat across cases. The biggest groups are board ops (11 cases), time words missing from `when.phrase` (6), hedges and certainty (6), and titles that don't stand alone (5).

---

## Changes

Each entry gives the change, the cases it addresses, and the regression risk.

### 1. Board ops redefined by outcome, not topic
**Change.** Each op now says what would change if the person accepts it.
- `duplicate`: nothing would change. That covers a re-mention, or news the card already shows ("started" on an In progress card). A duplicate leaves its checklist and details empty.
- `update`: the card would change. That covers done, waiting, started while in To do, a new date, or steering that sets a field.
- Waiting news is always `update`, never `attach`.
- `attach`: a fact or open question worth keeping on a card. A list line that only shares words with a card stays in its list.
- `related`: needs the same specific thing. One shared broad word ("car", "garden") means `none`.
- v1's "if unsure, use related and flag needs_context" is gone. Doubt about a match is now `related`, unflagged, and code checks the match.
- New: at most one status change per card per dump.

**Addresses.**
- BD-01: checklist filled on a duplicate.
- BD-02, BD-15 r1: `update` on an already-In-progress card.
- BD-04: empty `update` on c1; a list line spun off as an `attach` to c2.
- BD-03 r1, BD-13 r1: `related` on one shared word.
- BD-15: two conflicting `update:c2` rows.
- BD-16: duplicate vs update for steering.
- BD-19: wait recorded as `attach`; contractor quote flagged `needs_context`.
- BD-21 r2: status question as `duplicate`.
- BD-22, BD-24 r1: `needs_context` used for match doubt, which unticked clear tasks.

**Risk.**
- A doubtful match now produces a ticked `related` card where v1 produced an unticked one. Code's trigram ≥0.8 "looks like X" check (spec §6.6) is the backstop. Watch BD-22 and BD-24 for near-duplicate ticked cards.
- "Accepting changes nothing → duplicate" could swallow a real date change if the model misreads the card's due date. Watch BD-11 and BD-12, which carry dated cards.

### 2. A finished step is not a finished card; done plus a future appointment
**Change.**
- When a step is done but the card still waits on something, the card stays open (`waiting` or `duplicate`, never `done`).
- "Booked X for friday" gives a done item with no date plus a dated action.

**Addresses.**
- BD-15 (major, both runs): c2 moved to Done after "merged the fix… can close once CI is green".
- BD-19 r1: flu-shot appointment date put on a Done card.

**Risk.** Low. A real "done" phrased as a step ("sent the last part") could be held open. Watch BD-11, where c1 and c4 must still go to Done.

### 3. Self-checks and cross-segment hedges
**Change.**
- A check answered on the spot ("did I lock up? yes") is `musing`, never `done`, above all for health and medication.
- A hedge in the next segment ("yes. I think.") lowers certainty.

**Addresses.** BD-20 r2 (major): a ticked "Take meds" Done card.

**Risk.** Low. A sincere "did I pay the bill? yes, did it this morning" is now set aside rather than kept as a done item. Code can still build Done cards from plain past-tense lines.

### 4. Every time word goes in `when.phrase`; `time` follows spec §6.5
**Change.**
- `when.phrase` copies all of the item's time words, including hedges and clock times, even when no date or time is set. They are never left only in `details` or dropped.
- `time` is filled only when the words fix it: am or pm, a morning or evening word, noon, or 13:00 and later. "at 7", "11:15" and "half five" get no time, and code asks.

**Addresses.**
- BD-06 (both): "at 6:40" missing from the phrase.
- BD-09 (both): "before her appointment thurs" left out of `when`.
- BD-12 (both): "half five" only in details.
- BD-14 (both): "halb fünf" dropped or only in details.
- BD-21 r1: "a las 10:30" not in the phrase.
- BD-03 (both): "between 8 and noon" only in details.

**Risk.**
- BD-21's cardiologist "a las 10:30" no longer gets `time` 10:30; it gets buttons. That follows the spec ("times without am/pm" get buttons), not BD-21's looser expectation.
- Longer phrases may trip code's phrase-in-segment check if the model paraphrases. The rule says copy exactly.

### 5. Hedged dates and hedged items: certainty, not origin
**Change.**
- A hedge on a single date ("i think it's the 3rd") is not two readings. Set the date, keep the hedge in `phrase` and the quote, and use `probable`.
- `probable` now also covers titles that rest on an emoji, abbreviation or added verb.
- A hedge lowers certainty, never origin.
- `maybe_joke` always means `unsure`.

**Addresses.**
- BD-02 r2: "the 19th i think" applied as firm and clear.
- BD-03 r1: "due the 16th I think" marked clear.
- BD-19 r1: "which I think is…" marked clear, and "Maybe" dropped from the phrase.
- BD-23 r1: the 🦷 and "Do the washing" titles marked clear.
- BD-10 r2: `maybe_joke` paired with clear.

**Risk.** A hedged date still applies, at `probable`, which is ticked. A grader who wants hedged dates unapplied (BD-02's "marked unsure") still won't see that. See schema idea 2.

### 6. Origin: own obligations and "not done yet" are explicit
**Change.** `explicit` now includes "not done yet" ("still haven't got her a present") and a duty the person takes on with a hedge.

**Addresses.**
- BD-03 r2: the plumber marked implied, so unticked.
- BD-13 r1 (major): "gift abhi tak nahi liya" marked implied.
- BD-19: explicit remarks marked implied.
- BD-21 r2: "somebody has to be with mamá" marked implied.

**Risk.** More items start ticked. A vague "someone should really…" could be read as the person's duty. The example requires them to take it on ("i suppose i'm hosting").

### 7. Jokes are judged across a list
**Change.**
- Absurd goals for the time frame, or a turn marker later ("ok but seriously", "jk"), make the unrealistic lines jokes. Clear ones are set aside as `joke`; possible ones get `maybe_joke` and `unsure`.
- Alike lines get alike treatment. Concrete errands stay items, and "lol" alone makes nothing a joke.
- `someday` is now "wanted sincerely".
- New example 9 shows a sarcastic line followed by a real task after a turn marker. It uses different content and structure from BD-10.

**Addresses.**
- BD-10 (both runs failed; four sarcastic items ticked).
- BD-20: cello "lol (no)". Its segment is cited elsewhere, so the fix there is "make no item from that part"; see schema idea 1.

**Risk.**
- Over-reading sincere ambitious goals as jokes ("learn japanese this year") would drop someday items. The trigger needs absurd scope for the time frame, or a turn marker.
- BD-17 must keep its tasks; its hyperbole is about feelings, not goals.

### 8. Size and first step
**Change.**
- `big` covers a familiar multi-step chore named in a word or two, and a task over many things.
- `first_step` is required for every project and every `big` item, plus a worry with an obvious check, and is "" otherwise.
- "Vague items" was removed from the first-step list to match spec §6.3 ("projects, big items and worries only").
- New example 3 ("thesis chapter 2") shows big plus a first step.
- The BD-08 input ("taxes") was deliberately not used as the worked example.

**Addresses.**
- BD-08 (both runs failed: size `unknown`, no first step).
- BD-22 (both): "cancel all my subscriptions" sized medium.
- BD-23: no first step on a quick avoidance action. This matches the spec, so the case expectation is looser than the spec.

**Risk.**
- More first steps means more chances of an added fact. Code's added-fact check covers `first_step`.
- Vague actions that aren't big lose their first step.
- Sizing may drift toward `big`.

### 9. Titles and details that stand alone
**Change.**
- New paragraph in "The job". When a task points elsewhere and the dump says who or what, cite that segment and name it in the title or `details`. `needs_context` is only for referents the dump never names.
- Time words held in `when` stay out of titles.
- A bill that is due gets the obvious verb ("Pay council tax").
- Counts and hedges are kept, so "flowers probably" is not "Buy flowers".
- `details` uses the person's words minus fillers, never reworded.

**Addresses.**
- BD-03: cake "for that"; "like" copied into details.
- BD-06 r1: email card with no dryer context.
- BD-19: "Find that email"; "Buy gift cards…" dropped "the two".
- BD-24 r1: "Call over Sunday".
- BD-21 r2: "Apuntarlo"; a time inside the title.
- BD-18: "Rent due on the 15th".
- BD-22: "Quitting my job Monday".
- BD-23 r2: a reworded detail.

**Risk.** Titles get longer. A name pulled from a neighbouring segment could be the wrong referent. The model must cite that segment, so the quote check and highlights show the link.

### 10. Banned and judging words kept out of titles, details and checklists
**Change.**
- Spec §4.7's banned list (overdue, late, behind, missed, failed, should, just), plus v1's "finally" and "stupid", feeling words and "lazy", stay out of title, `details` and `checklist`. Time already waited and past deadlines stay out too. The quote keeps them.
- One exception: a worry about that very word ("Behind on rent?").

**Addresses.**
- BD-19 (both): "Overdue" in details.
- BD-23 r1: "its been 4 days" on an avoidance card.
- BD-20: "RSVP was supposed to be dec 1" in details. The judge noted this; the case bans past dates on that card.

**Risk.** Words that are part of a noun can be lost ("late fee", "just-in-time"). The rule says judging or pressuring words, so watch for over-stripping in developer and finance dumps (BD-15, BD-19).

### 11. Dates: due_by wording, dated events, named ranges, idioms, the weekend, and "next <weekday>" on the same day
**Change.**
- `due_by` now lists "due", "before friday", "runs out on…", and "before <event>" when the dump, a card or the run context dates the event, with the event's words in `anchor`.
- `event` is only for undated events.
- "Before the new year" and "by the end of the month" use `end_of_year` and `end_of_month`.
- Phrases are read by meaning first. "Eight days" means a week in French, German, Italian and Spanish, and "fifteen days" two weeks. "Tuesday week" is the Tuesday after next.
- "The weekend" is `this_weekend` unless the person says next.
- "Next friday" while the preference is unset always gets two readings: when the nearest and next-week readings coincide, that day and the Friday after.
- `alt_date` must be a real reading, and nothing else is flagged.

**Addresses.**
- BD-09: deadline lost.
- BD-13 r2: `event` 1 Jan instead of `due_by` 31 Dec; a spurious `date_unclear` on "weekend pe".
- BD-14 (both, major): "heute in acht Tagen" read as +8. The rule names German among four languages but doesn't quote the test idiom.
- BD-18 r1: "is due" as `do_on`.
- BD-21 (both): "se le acaba el viernes" with no due date.
- BD-12 (both): "next Friday" applied silently. Spec §6.5 says buttons until the preference is set, so the spec wins over the v1 prompt's narrower rule. Also "a week on Tuesday" with the wrong reading first.

**Risk.**
- More `date_unclear` flags on "next <weekday>" means more questions. Code caps them at 3.
- "Before friday" now explicitly maps to `due_by` Friday, which BD-02's judge accepted.
- The eight-days rule could be over-applied to English "in eight days". It is scoped to four languages.

### 12. Events and deadlines, joined steps, tentative helpers
**Change.**
- An event that sets a task's date dates the task and is not an item, unless the person asks to remember it or it is their own appointment whose date would otherwise be lost.
- A step done each time with another goes in the checklist and inherits its recurrence.
- A tentative way to do a task ("maybe ask X") goes in `details`.
- A reason or stake goes in the details of the task it explains, never a separate worry or reference. A remark that only makes sense beside another item is `context`.

**Addresses.**
- BD-13 r1 (major): birthday ticked as its own card.
- BD-14 r1 (major): party as its own card on the wrong date.
- BD-21: logging as a separate card dated Thursday (r2, major); Tío Beto as a separate card (r1).
- BD-19 r1: the Brightline stake as a separate worry; "Mine's fine till 2029" kept as a note.
- BD-12 r2: the bin-strike fact as a separate reference.

**Risk.** BD-12 wants the dinner's "4/12" offered as two readings. The "own appointment whose date would otherwise be lost" clause allows a dinner item, but it may still end up only in details. BD-22's "write the email tonight" stays a separate card, which the spec allows (see "Not adopted").

### 13. Kinds: noun with a question mark, "look it up", continuations, stated priority
**Change.**
- A noun with only a question mark in a to-do list is an action at `unsure`.
- "Look it up" or "I'll check which day" is an action, with one item per thought.
- A short continuation takes its lead-in's kind ("still waiting on A. and B.").
- `urgent_stated` also covers "that's the one" or "this first".

**Addresses.**
- BD-04 r2: "oil change?" as a Kept question.
- BD-20 r2 (major): "dentist??" ticked as probable.
- BD-03 (both): "I'll check" set aside.
- BD-15 (both): "look it up" kept as a `needs_context` question.
- BD-19 (both): the Anker charger as an unsure action; Brightline priority lost.

**Risk.**
- "Look it up" items could double up with a question item. "One item per thought" guards against this.
- `urgent_stated` from priority words may promote items into Start here more often. That is intended: spec §4.3 "your urgency words".

### 14. Collections
**Change.**
- A collection is titled by its heading and quotes it.
- Without a heading, it is titled by its members as written, never an invented category.

**Addresses.**
- BD-04: invented "Groceries"; quote missed the heading.
- BD-23 r1: title repeated the checklist.

**Risk.** Long member-list titles; code truncates at 120.

### 15. Language
**Change.**
- `lang` is the title's main language.
- In mixed-language text, keep the person's own verb or the noun alone, and never add an English verb.

**Addresses.**
- BD-13 (both): "Pay electricity bill" from "bhar diya".
- BD-21 r2: mostly-English title tagged `es`.

**Risk.** Low.

### 16. Narrower `sensitive` and `self_corrected`
**Change.**
- `sensitive` covers health conditions, medication, mental health, money trouble, legal matters, relationship conflict, and someone's safety. Routine appointments and everyday mishaps are excluded.
- `self_corrected` now requires two different values.

**Addresses.**
- BD-19 r1: gutters and ladder flagged sensitive.
- BD-16: a routine dentist flagged sensitive, which may block Start here.
- BD-12 (both): "Friday night, wait, that's tonight".
- BD-23: the "wednesday not thurs" contrast.

**Risk.** Under-flagging borderline medical items, such as a dentist visit about pain. Spec §7.1 handling is tier-driven, so safety tiers are unaffected. Prescription and pharmacy items stay sensitive, since they involve medication (BD-03, BD-20, BD-23).

### 17. Safety list consistency
**Change.** `safety.segments` must include every segment set aside as `safety`.

**Addresses.** BD-24 r2.

**Risk.** None. The tier definitions and the acute and means rules are unchanged from v1 apart from wording trims ("dismissible" dropped).

### 18. Steering on a card
**Change.** Steering that points at a card uses `update`, with the field set (for example `urgent_stated`).

**Addresses.** BD-16: the op varied between runs.

**Risk.** Spec §6.6 doesn't define a fields-only update, so code must define how one applies. See the follow-ups.

### 19. Repeats
**Change.** Cite every segment that adds to a repeated item (a date, a step or a reason), and set aside pure restatements as `repeat`.

**Addresses.** BD-20 r1: the grant item missed s8.

**Risk.** Low. BD-19's faucet repeats should still be set aside.

### 20. Examples rebuilt
**Kept from v1**, with board, dates and names unchanged:
- the `#88` waiting update
- Hinglish "kal"
- pasted "reply to this"
- the hyperbole vs passive-ideation pair, shortened

**Added:**
- the duplicate on an In progress card (ex 2)
- big with a first step (ex 3)
- a hedged, dated event that sets a deadline (ex 5)
- a clock time kept in the phrase with `time` "" (ex 6)
- a noun with a question mark (ex 7)
- a joke followed by a turn marker (ex 9)

**Dropped:** v1's dentist tues, Fennick done-update, Tomasz→Ottilie correction, rent worry, venting-with-need and passport-photos shift. Their rules remain in the prose.

**Risk.**
- Fewer worked examples of done/update, shift, worry first steps and venting.
- Regression checks: BD-11 (done, let_go, waiting), BD-12 (shift), BD-05 and BD-06 (venting), BD-03 (correction).

---

## Not adopted, because the spec or schema wins over the expectation

- **Clause-level set-asides** inside a segment an item cites. These were BD-02 "which is so rude of me", BD-06 pizza, BD-13 "ugh itna kuch hai" and BD-20 cello. The schema's `set_aside` is segment-level. Setting the segment aside would list the task text under "Left as they are". v2 keeps v1's rule and adds "just make no item from that part". See schema idea 1.
- **BD-09: the pasted block set aside as `pasted`.** The prompt and design cite pasted text on the action it serves. v2 is unchanged here.
- **BD-22: "write the email tonight" folded into the resignation.** The spec splits at clause level, and the parts happen at different times. v2 still splits.
- **BD-19: gutters as a card.** Spec §3 keeps an open choice as a `decision` unless it has a deadline. v2 is unchanged.
- **BD-23: a first step on a quick avoidance action.** Spec §6.3 limits first steps to projects, big items and worries. v2 now matches the spec exactly.
- **BD-21: "10:30" as an applied time.** Spec §6.5 gives buttons for times without am/pm. v2 leaves `time` empty.
- **BD-12 #5: "next Friday" applied as 12-04.** Spec §6.5 gives buttons until the preference is set. v2 flags it.
- **BD-16: reuse the card's exact title on matches vs BD-15: use the dump's words.** These conflict. v2 keeps "the person's words" (titles never rename a card, and the added-fact check works on dump text).
- **Spec-level questions are left to the spec owner and code:**
  - whether `maybe_joke` unticks Kept items
  - which flags bar Start here
  - whether an `update` also bumps `mentionCount`

## Overfitting guard

- No test-case names, places, dates or ticket ids appear in v2. A script check found none of 40+ names from the 24 dumps, and no 2026 dates.
- Example names are new or carried over from v1: Isolde, Wren, Ottilie, Fennick, Tomasz, Bram, kiln/web#88. Example dates are all in 2030.
- Phrases that closely echoed test dumps were rewritten before saving:
  - "order the cake for that" → "send it to them"
  - "guess that's me" → "i suppose i'm hosting"
  - "still waiting on the quote. and the charger." → "the visa letter. and the refund."
  - "runs out friday" → "runs out on the 3rd"
  - "rent's due" → "council tax due"
  - "a voucher probably" → "flowers probably"
  - "learn three languages" → "repaint the whole house and write a novel"
- The idiom rule names German among four languages but never quotes BD-14's phrase. "Tuesday week" is a variant, not BD-12's "a week on Tuesday".
- These v2 example cases are structurally close to test cases, but every word is different: the sarcastic-list joke (BD-10), the event-as-deadline (BD-13 and BD-14), and the noun with a question mark (BD-04).

## Schema change ideas (not made)

1. **`set_aside[].quote`** (string, "" when the whole segment is set aside). This allows a clause-level "Left as they are" entry inside a cited segment, without listing the task text. Fixes BD-02, BD-06, BD-13 and BD-20.
2. **A hedged-date signal.** Either add `date_hedged` to the flags enum, or define `date_unclear` with an empty `alt_date` as "confirm this date". Code could then show one confirm button instead of applying a hedged date at `probable` (BD-02, BD-03, BD-19).
3. **`when.time_end`** (HH:MM or ""). This allows time windows such as "between 8 and noon" or "9 to 1" (BD-03, BD-21).
4. **`when.event_date`.** This lets one item carry both its own deadline and the date of the event it serves ("book by the weekend; the dinner is 4/12"), instead of needing a second item (BD-12).
5. **An `op` or flag for "maybe the same card".** It would be distinct from `needs_context`, so match doubt doesn't untick a clear task (BD-22, BD-24). v2 works around this with an unflagged `related` plus code's similarity check.

## Follow-ups for code and the harness

- Define how a fields-only `update` applies, for example setting urgency on a card (BD-16).
- Backstop for conflicting status updates on one alias: untick both and show "Same card?" (BD-15).
- Warn when a `big` or `project` item has no `first_step` (BD-08).
- Decide whether `maybe_joke` and `unsure` untick Kept items (BD-10). Until then, sarcastic someday items rely only on the model setting them aside.
- Accept `anchor` on `due_by` items, and build "When's X?" questions only from anchors with no date.
- **Harness:** print code's ticks, Start here picks, built questions and change lines in the compact review. Graders across BD-01, 03, 05, 07, 10, 11, 16, 17, 18, 19 and 20 had to infer them. Also record token usage (BD-07).

## What to watch in the v2 sweep

- **Fixed failures:** BD-08, BD-10, BD-13, BD-14, BD-15, BD-20 and BD-21 should now pass. Check the specific majors listed above.
- **Regressions:**
  - BD-11 (done, let_go, waiting, haircut event) and BD-01 (duplicate) for the board-op rewrite.
  - BD-05, BD-07 and BD-17 for zero items and hyperbole after the joke rule.
  - BD-18 and BD-24 for tiers and neutral titles.
  - BD-19 for over-stripping of banned words.
  - BD-12 for the question count, now that "next Friday" is flagged.
- **Length:** output tokens per item. The `phrase` and `details` rules add a little text.
