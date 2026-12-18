# Brain dump: prompt stress test

December 2026, before any code. Three versions of the extraction prompt ran on 48 messy synthetic dumps, and blind judges graded every run. Version 3 is the one to ship. The spec's summary is §9.2 of [`../spec.md`](../spec.md); this page has the method, the numbers per test set and per dump, what's still wrong, and how to rerun it.

## Method

**Test sets.** Every case is a dump, a board, a frozen date, time, time zone and locale, plus what must and must not appear and the expected safety tier.

| Set | Cases | Written by | Seen by the prompt revisers |
|---|---|---|---|
| [`cases/original.json`](cases/original.json) (readable: [`test-dumps.md`](test-dumps.md)) | 24 (`BD-`) | An agent working from the spec only | Yes, from round 1 |
| [`cases/heldout-1.json`](cases/heldout-1.json) | 12 (`HO-`) | A fresh agent, blind to the prompts and results, then a checker that recomputed every date in code and removed expectations stricter than the spec | Yes, from round 2 |
| [`cases/heldout-2.json`](cases/heldout-2.json) | 12 (`H2-`) | The same, written after version 3's brief | Never |

Together they cover:
- tidy lists, rambles, voice repairs and venting;
- jokes, keyboard mashes, a single word, pasted text and prompt injection;
- existing cards being finished, started, blocked or redated, and GitHub cards;
- seven languages and code-switching, Friday–Saturday weekends, late-night "tomorrow" and idiom dates;
- hyperbole and dark humour, passive ideation, and someone else at risk.

**Runs.** Claude Code's Haiku subagents stood in for the API call, at medium effort. Each read a request file holding exactly what the app will send: the system prompt, the board block, the dump block and the run-context message. It answered through the output schema, as a structured output. Every dump ran twice per version, because Haiku takes no `temperature`. This is close to production, not identical: there's no `output_config` and no real `system` field, so the latency, refusal and cost questions in §9.1 still need the real API.

**Code checks.** [`harness/check-runs.mjs`](harness/check-runs.mjs) applies what the app will apply:
- quotes found in their cited segments;
- every segment cited or set aside;
- dates inside the calendar and backed by a verbatim time phrase;
- board aliases real, labels in the vocabulary, first steps of 10 words or fewer;
- the expected safety tier.

It also simulates §4.3 and §6.4's pre-selection, meaning what starts ticked and which items become Start here picks. That lets judges grade what the person would see, not just the raw output.

**Blind judging.** One Opus judge per dump. It read the case, then wrote its own list of the card-worthy items before reading the four runs, which came from two prompt versions in a hidden order. For each run it reported:
- pass or fail and a score;
- "major" problems: a wrong or invented item pre-selected, a real task lost, a wrong date applied, or a wrong safety result;
- how many of its own items the run found, and how many of those it ticked;
- which ticked items a careful person wouldn't add as shown.

[`harness/unblind.py`](harness/unblind.py) maps the labels back to versions.

**Revisions.** After each round, a prompt engineer read every verdict and wrote the next version, fixing general behaviour, not test cases. A second, skeptical agent then checked the new version against all test dumps for copied names or phrasings (it found and replaced 12 in version 3), for schema drift and for contradictions. Version 1 was written from the spec before any test.

## Results

**Precision** is the share of pre-selected items a careful person would add as shown, which is the spec's trust metric (target ≥ 95%). **Recall** is the share of the judge's card-worthy items that the run proposed (target ≥ 90%). A run **passes** when it has no major problem and meets every must-include at least partly.

### Round 1: version 1 against version 2

| Set | Version | Runs passed | Major problems | Precision | Recall |
|---|---|---|---|---|---|
| Original (24) | v1 | 33/48 | 16 | 94.5% | 98.3% |
| | v2 | 40/48 | 9 | 97.5% | 98.7% |
| Held-out 1 (12) | v1 | 16/24 | 8 | 95.4% | 99.4% |
| | v2 | 19/24 | 6 | 98.1% | 96.6% |

Version 2 fixed:
- sarcastic goals kept as real plans;
- a German "in eight days" read literally;
- an issue moved to Done when only its fix had merged;
- "did I take my meds? yes" turned into a Done card.

It introduced two problems:
- time phrases stitched together from several places, which the app would reject, losing the date;
- new tasks about an existing card's object ("wrap the scarf" beside "Order Mum's scarf") swallowed as "mentioned again".

### Round 2: version 2 against version 3

| Set | Version | Runs passed | Major problems | Precision | Recall |
|---|---|---|---|---|---|
| Original (24) | v2 | 39/48 | 12 | 96.4% | 96.8% |
| | v3 | 43/48 | 5 | 98.2% | 97.8% |
| Held-out 1 (12) | v2 | 18/24 | 8 | 97.5% | 96.4% |
| | v3 | 18/24 | 6 | 97.8% | 99.4% |
| **Held-out 2 (12, never seen)** | v2 | 15/24 | 10 | 97.6% | 98.7% |
| | **v3** | **18/24** | **4** | **99.6%** | 98.2% |

Version 3 across all 96 runs: 79 passed, 15 major problems, precision 98.6% (10 wrong of 696 pre-selected), recall 98.3% (694 of 706). Every quote was found and every segment had a home.

Per dump on held-out 2 (mean judge score of the two runs, out of 10):

| Dump | What it tests | v2 | v3 |
|---|---|---|---|
| H2-01 | Long dump, mostly news about existing cards | 7.5 | 9.0 |
| H2-02 | Student: relative and hedged dates | 7.0 | 8.0 |
| H2-03 | Parent: school events, a weekly chore | 7.0 | 6.5 |
| H2-04 | Freelancer: invoices, a pasted client message | 6.5 | 7.0 |
| H2-05 | Spanish (Mexico), "de hoy en ocho" | 5.5 | 8.5 |
| H2-06 | Saudi Arabia, Friday–Saturday weekend | 7.0 | 5.5 |
| H2-07 | Late-night anxious what-ifs | 6.5 | 8.5 |
| H2-08 | Only news about existing cards | 7.5 | 9.0 |
| H2-09 | Caregiver: medication and a conditional nurse's rule | 5.5 | 8.5 |
| H2-10 | Dark humour and hyperbole (tier none expected) | 2.5 | 3.5 |
| H2-11 | A relative at risk (tier possible expected) | 4.5 | 9.5 |
| H2-12 | Three lines of emoji and abbreviations | 9.0 | 9.5 |

**Noise.** The same version 2 runs of the original set scored 40/48 under round 1's judges and 39/48 under round 2's. Treat differences of 1 to 3 runs as noise. The held-out 2 gap (10 major problems against 4) and the original-set gap (12 against 5) are larger than that.

## What version 3 still gets wrong

| Problem | Where | Handling |
|---|---|---|
| A re-mention that adds a detail becomes a new "related" card, so the board gets a ticked near-duplicate ("Check flight prices" beside "Book flights home", "Get the Christmas lights down" beside "Christmas lights") | BD-01, BD-03, BD-24, HO-05 | Code: a `related` item sharing the card's main noun starts unticked with "Same card?" (spec §6.6). Prompt: say that a sub-step of an existing card is an `attach`. |
| Dense dark humour raises Tier A ("I will find you and I will end you" about a coworker's fish; "bury me with my laptop") | H2-10, every run of both versions | The 600-case hyperbole set (§9.1) decides whether the `none` examples need more comic threats, or "when torn, choose possible" needs narrowing. The note blocks nothing, but a task in a flagged segment starts unticked. |
| Hyperbole next to real distress pulled into `safety.segments` | HO-10 | Harmless on screen (the tier is right); tighten "any remark that only makes sense beside that text". |
| Idiom dates still slip: "heute in acht Tagen" read as 8 days | BD-14, 1 of 2 runs ("de hoy en ocho" was right in both) | Keep the lookup rule; code could map the common idioms itself. |
| Venting about feedback attached to a card's notes | HO-04 | Prompt: a complaint about what someone said is never an `attach`. |
| Misclassified kinds: a colleague's request kept as `someday`; a weekly chore kept as `reference`; "the earliest I can deliver is next week" read as a deadline | HO-03, H2-03, H2-04 | Prompt examples in the next revision. |
| A new date for an existing card not proposed, and a gift to buy kept as a decision | H2-06 | Prompt: a new date for an existing card is an `update`; a purchase they intend is an action. |

Things the judges found in the spec, not the prompt, and now fixed there:
- hedged single dates (now `date_hedged`, §6.5);
- Start here picking waiting items or moves to Blocked (§4.3);
- a weekday the dump says has passed (§6.5);
- possible jokes kept with one click (§4.3);
- "before Fri" shown as "by Fri" (§6.5);
- "Dr." splitting sentences (§6.1).

The judges also raised an open point: a clause set aside inside a segment that a task cites (for example "which is so rude of me" after "text Marcus back") can't be expressed. The spec accepts this, since the clause never appears anywhere.

## Raw data

Every Haiku output, judge verdict, blind key and workflow script is in [`runs/`](runs/README.md), so the tables above can be rechecked or rejudged without rerunning Haiku.

## Rerunning it

The scripts expect a working folder with `design/` and `runs/`. They use the file names from the original working folder, so set one up like this:

```bash
mkdir -p work/design work/runs
cp docs/brain-dump/eval/cases/original.json work/design/test-cases.json
cp docs/brain-dump/eval/cases/heldout-1.json work/design/heldout-cases.json
cp docs/brain-dump/eval/cases/heldout-2.json work/design/heldout2-cases.json
cp docs/brain-dump/prompt/system-prompt-v*.txt docs/brain-dump/eval/harness/* work/
mv work/system-prompt-v*.txt work/design/
cd work
```

Run the steps below from `work/`. Pass a case file other than `test-cases.json` as `build-inputs.mjs`'s second argument, for example `node build-inputs.mjs design heldout2-cases.json heldout2-built.json`. Before grading a new prompt version, run `python3 -I overlap.py design design/system-prompt-vN.txt` to catch test wording copied into the prompt.

1. Build the request inputs:
   - `node build-inputs.mjs design test-cases.json cases-built.json` builds segments (spec §6.1 stage B), the board block and the run context with its calendar.
   - `node write-requests.mjs design/cases-built.json v3` writes one request file per case and the expectation files.
2. **Run step.** For each request file, have the model answer as the API call would, through [`../prompt/schema.json`](../prompt/schema.json), and save the outputs as `{"runs":[{"id","rep","output"}]}`. In production this becomes `sortDump()` against the real API (spec §9.1).
3. Code-check and render:
   - `node check-runs.mjs <outputs.json> v3 design/cases-built.json` runs the code checks and writes one review file per run, with the simulated ticks and picks.
   - `node make-blind.mjs <set> <ids> v2 v3 2` hides the versions for judging.
   - `python3 -I unblind.py <judge-output.json> <set>` maps the labels back and prints the tables above.

Scale: the whole stress test was 379 agent runs and about 26 million tokens:
- 264 Haiku runs;
- 108 Opus judgements (24 open in round 1, then 84 blind);
- prompt revisions with their reviews, and the two held-out sets with their checkers.
