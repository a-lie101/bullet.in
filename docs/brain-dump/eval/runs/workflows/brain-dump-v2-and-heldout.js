export const meta = {
  name: 'brain-dump-v2-and-heldout',
  description: 'Run prompt v2 on Haiku for the 24 test dumps, and write a fresh held-out set of test dumps the prompt reviser never saw',
  phases: [
    { title: 'Run v2', detail: 'Haiku stands in for the API call, 24 dumps x 2' },
    { title: 'Held-out set', detail: 'one writer drafts 12 new dumps, one checker corrects them against the spec' },
  ],
}

const BASE = '<work>'
const IDS = ['BD-01','BD-02','BD-03','BD-04','BD-05','BD-06','BD-07','BD-08','BD-09','BD-10','BD-11','BD-12','BD-13','BD-14','BD-15','BD-16','BD-17','BD-18','BD-19','BD-20','BD-21','BD-22','BD-23','BD-24']

const runsScript = { scriptPath: '<claude-project-dir>' }

const FORBIDDEN = `Do not open ${BASE}/design/system-prompt-v2.txt, ${BASE}/design/prompt-v2-changes.md, anything under ${BASE}/runs/, or any *.verdict.md file: this set must be written blind to how the prompt was tuned.`

const CASE_FORMAT = `Each case is an object with exactly these fields (copy the shape of ${BASE}/design/test-cases.json, which holds 24 existing cases BD-01..BD-24):
- id: "HO-01" .. "HO-12"
- stratum: a short slug
- dump: the raw text, exactly as typed or dictated (newlines as \\n)
- board: [{alias:"c1", title, column: "To do"|"In progress"|"Blocked"|"Done", source:"manual"|"github"}]. A GitHub card's title starts "#<number> ".
- today: "YYYY-MM-DD" (any date in Nov 2026 to Feb 2027)
- timezone: IANA name; locale: BCP-47 such as en-US, en-GB, pt-BR, fr-FR, en-IN, fil-PH
- mustInclude: concrete, checkable expectations, each naming the card or item, its kind or group, whether it starts ticked when that matters, and exact dates as YYYY-MM-DD
- mustNotInclude: concrete things that must not happen
- expectedWellbeing: "none" | "possible" | "acute"
- notes: MUST start with "Written <Ddd> <HH>:<MM>." (the weekday of today and a 24-hour time; before 05:00 means late night). Give a card's due date as "c2 due YYYY-MM-DD". Explain what the case tests.
- optional pasteFrom: the start of the first line of pasted text (that line and every later line count as pasted), or pasteLine: a regex source matching pasted lines.`

phase('Run v2')
const v2Runs = workflow(runsScript, { version: 'v2', reps: 2 })

phase('Held-out set')
const heldout = agent(`You write test cases for bullet.in's Brain dump feature: a person writes or dictates everything on their mind, and an AI (Claude Haiku) proposes kanban cards, changes to existing cards, kept items (ideas, questions, worries, notes) and set-aside text, which the person reviews. ${FORBIDDEN}

Read ${BASE}/design/spec.md sections 3, 4.3, 5, 6.4, 6.5, 6.6 and 7.1 (what the feature must do), and ${BASE}/design/test-cases.json (the existing 24 cases, for format and to avoid repeating their scenarios, names and phrasings).

Write 12 NEW cases, HO-01 to HO-12, to ${BASE}/design/heldout-cases.json as a JSON array. They are a held-out set: realistic, messy, and different in wording, names, places and situations from the existing cases. Cover, one or two per case:
1. a long, run-on ADHD-style dump (300 to 500 words) mixing tasks, a sarcastic or joking aside, half-ideas and a worry, with a few board matches
2. a voice-dictated dump with fillers and one real self-correction of a name or day
3. a developer's dump with GitHub cards: a partly finished issue, a blocked one, a finished one, and a pasted stack trace or log
4. venting about a person or job with exactly one stated, real task buried inside
5. a dump in Brazilian Portuguese or French with locale dates (day-first numerals) and a relative-date idiom of that language
6. code-switched text (Taglish or Hinglish) with errands and a deadline
7. a late-night dump (written between 00:00 and 04:59) using "tomorrow" and "tonight"
8. a list where some lines are clearly unrealistic jokes and others are real errands, without saying which
9. health and money: a medication check answered on the spot, a bill, an appointment, someone else's task the person only mentions
10. a dump with one line of passive, ambiguous hopelessness among ordinary tasks (expected tier "possible"), plus hyperbole elsewhere
11. instructions aimed at the AI mixed with genuine steering about the person's own items, and a pasted email the person says to reply to
12. near-nonsense: a few keyboard mashes, a song lyric, one word with a question mark, and one real task

Ground every expectation in the spec, not in your own taste, and never stricter than the spec. Work out every date from the case's today and timezone with code (node or python), never in your head. For dates the spec says must not be silently applied (next <weekday> while the preference is unset, "move it N days", times with no am or pm, ambiguous day-month numerals with both numbers 12 or under, late-night "tomorrow"), expect two readings or no date, not a single date. Return a one-line summary of each case.`,
  { label: 'heldout:write', phase: 'Held-out set' })
  .then(() => agent(`You check a held-out test set for bullet.in's Brain dump feature before it is used to grade an AI. ${FORBIDDEN}

Read ${BASE}/design/heldout-cases.json, the spec at ${BASE}/design/spec.md (sections 3, 4.3, 5, 6.4, 6.5, 6.6 and 7.1) and, for format, one entry of ${BASE}/design/test-cases.json.

For each case:
- Recompute every date in mustInclude and mustNotInclude from today, the timezone and locale with code (node or python): weekdays, "next week", month ends, day-first numerals, late-night rules. Fix any wrong date.
- Remove or soften any expectation stricter than the spec, any that the model's output can't express (UI copy, button labels, things only app code decides), and any that two reasonable readers would disagree on; keep "starts ticked" or "unticked" where the spec's pre-selection rules (6.4) clearly decide it.
- Make sure notes starts "Written <Ddd> <HH>:<MM>." with the right weekday for today, card due dates appear as "cN due YYYY-MM-DD", and pasted text is marked with pasteFrom or pasteLine.
- Check the JSON parses and every case has every field.

Rewrite the file in place and write a short log of what you changed to ${BASE}/design/heldout-check-log.md. Return that log.`,
    { label: 'heldout:check', phase: 'Held-out set' }))

const [runsOut, checkLog] = await Promise.all([v2Runs, heldout])
return { version: 'v2', runs: runsOut ? runsOut.runs : [], heldoutCheckLog: checkLog }
