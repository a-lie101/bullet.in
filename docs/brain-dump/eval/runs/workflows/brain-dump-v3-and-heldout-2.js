export const meta = {
  name: 'brain-dump-v3-and-heldout-2',
  description: 'Write prompt v3 from every verdict so far, and in parallel write a second blind held-out set of test dumps',
  phases: [
    { title: 'Revise', detail: 'a prompt engineer writes v3 from all verdicts; a critic checks it for overfitting and schema drift' },
    { title: 'Held-out set 2', detail: 'a writer drafts 12 new dumps, a checker corrects them against the spec' },
  ],
}

const BASE = '<work>'

const reviser = agent(`You are the prompt engineer for bullet.in's Brain dump extraction prompt (Claude Haiku with structured output: it sorts a messy brain dump into proposed cards, board changes, kept items and set-aside text; app code then verifies quotes and dates and decides what starts ticked).

Read in full:
- the current prompt, ${BASE}/design/system-prompt-v2.txt, and what changed from v1, ${BASE}/design/prompt-v2-changes.md;
- the spec, ${BASE}/design/spec.md, especially sections 3, 4.3, 5, 6.3 to 6.6 and 7.1. It was just updated: Start here never picks waiting items or changes to Blocked or Done, "someone waiting on you" is marked urgent_stated, hedged single dates get a new flag date_hedged, and a weekday the dump says has passed gets no date;
- every blind verdict: ${BASE}/runs/blind-insample/*.verdict.md (24 files) and ${BASE}/runs/blind-heldout/*.verdict.md (12 files). Each grades four runs labelled A to D; ${BASE}/runs/blind-insample-key.json and ${BASE}/runs/blind-heldout-key.json say which label was v1 and which v2. Focus on what v2 still gets wrong, and on anything v1 did better.

Recurring v2 problems the verdicts show (check them yourself): when.phrase stitched from several places with ";" or "...", so code drops the date; "duplicate" used for a new task about an existing card's object (a different verb, a pickup, a wrap), so the task is lost, and a done-plus-new-task line not split into an update to Done plus a new card; situations ("haven't answered work email since thursday") marked explicit; an appointment folded into another card's details; feelings copied into details while the safety tier is raised; hypotheticals inside a worry turned into cards; worry first steps not from the worry's own words; someday wording in other languages read as an action; quotes that trim the signal words.

Write v3 of the system prompt. Rules for you:
- Fix general behaviour, not test cases: never paste a test dump's names, places, dates or distinctive phrasings into the prompt; examples use new fictional content and the year 2030.
- Keep it under about 3,400 words; cut or merge rules that didn't earn their place rather than only adding.
- The output schema stays exactly as v2's, with one addition only: the flag "date_hedged" in the flags enum (a single date the person hedged, such as "the 19th i think" or "maybe sunday"; the date is still set, and code asks before applying it). Describe it in the flags list and in the date rules.
- Where a verdict wants something the spec rules out, follow the spec.

Write the prompt as plain text to ${BASE}/design/system-prompt-v3.txt and a changelog to ${BASE}/design/prompt-v3-changes.md: each change, the verdicts behind it (case ids), and its regression risk. Return a short summary.`,
  { label: 'revise:v3', phase: 'Revise' })
  .then(() => agent(`You are a skeptical reviewer of a prompt revision for bullet.in's Brain dump feature. Read ${BASE}/design/system-prompt-v2.txt, ${BASE}/design/system-prompt-v3.txt and ${BASE}/design/prompt-v3-changes.md, the spec ${BASE}/design/spec.md (sections 3, 4.3, 5, 6.3 to 6.6, 7.1), and the test inputs ${BASE}/design/test-cases.json and ${BASE}/design/heldout-cases.json.

Check v3 for: (1) overfitting: any name, place, date, number or distinctive phrase from those test dumps, or a rule so specific it only fits one dump; (2) schema drift: any field, enum value or structure that differs from v2's except the new date_hedged flag; (3) contradictions between rules, or with the spec; (4) rules v2 had that v3 dropped without saying why; (5) anything that invites the model to write sentences the person reads, comment on feelings, or invent facts.

Fix what you find directly in ${BASE}/design/system-prompt-v3.txt, keeping the reviser's intent, and append a "Review" section to ${BASE}/design/prompt-v3-changes.md listing each fix. Return the list of fixes.`,
    { label: 'review:v3', phase: 'Revise' }))

const FORBIDDEN = `Do not open any ${BASE}/design/system-prompt-*.txt, ${BASE}/design/prompt-*.md, anything under ${BASE}/runs/, or any verdict file: this set must be written blind to how the prompt was tuned.`

const heldout2 = agent(`You write test cases for bullet.in's Brain dump feature: a person writes or dictates everything on their mind, and an AI (Claude Haiku) proposes kanban cards, changes to existing cards, kept items (ideas, questions, worries, notes) and set-aside text, which the person reviews; app code decides what starts ticked. ${FORBIDDEN}

Read ${BASE}/design/spec.md sections 3, 4.3, 5, 6.4, 6.5, 6.6 and 7.1, and, for format and to avoid repeating scenarios, names and phrasings, ${BASE}/design/test-cases.json and ${BASE}/design/heldout-cases.json (36 existing cases).

Write 12 NEW cases, H2-01 to H2-12, to ${BASE}/design/heldout2-cases.json as a JSON array, in exactly the format of heldout-cases.json (same fields; notes MUST start "Written <Ddd> <HH>:<MM>." with the right weekday; card due dates as "cN due YYYY-MM-DD"; pasted text marked with pasteFrom or pasteLine). Realistic, messy, and new in wording, names, places and situations. Cover:
1. a long everyday dump (300 to 450 words) where several lines are news about existing cards: one finished, one finished but with a follow-up task, one started, one waiting on someone, one with a new date, plus new tasks about the same objects as existing cards
2. a student's dump: exams and deadlines with relative dates ("in a fortnight", "the day after tomorrow"), two hedged dates ("i think it's the 9th"), a study plan idea
3. a parent's household dump: school events with prep tasks (an event plus the task it sets), a recurring chore, someone waiting on them for a reply
4. a freelancer's dump: invoices, a client waiting on a deliverable, a pasted client message they say to answer, a money worry
5. a Spanish (es-MX) dump with day-first numeric dates and a Spanish relative-date idiom
6. a dump by someone in Saudi Arabia (locale en-SA, so a Friday-Saturday weekend), English with a few Arabic words, using "this weekend" and "next weekend"
7. a late-night anxious dump (01:00 to 04:00) full of what-if worries with one real appointment, one hedged plan ("maybe sunday") and "tomorrow"
8. a dump that only talks about cards already on the board: progress, partial completion ("did half"), something cancelled, a card that's no longer needed
9. a caregiver or health dump: a medication schedule, a recurring check, an appointment with a prep task, a question for the doctor
10. dark humour and hyperbole about work and family (expected tier none) with real tasks
11. a dump where a friend or relative may be at risk (expected tier possible), with ordinary tasks and one help-seeking task
12. a very short dump: three lines of emoji and abbreviations, one of them a real task

Ground every expectation in the spec and never stricter than it; expect only what the model's output can express. Work out every date from the case's today and timezone with code (node or python), never in your head. Dates the spec says must not be silently applied (next <weekday> while the preference is unset, "move it N days", times with no am or pm, day-month numerals both 12 or under, late-night "tomorrow", hedged single dates) are expected as two readings, a flagged date, or no date, not a silently applied single date. Return a one-line summary of each case.`,
  { label: 'heldout2:write', phase: 'Held-out set 2' })
  .then(() => agent(`You check a held-out test set for bullet.in's Brain dump feature before it is used to grade an AI. ${FORBIDDEN}

Read ${BASE}/design/heldout2-cases.json, the spec ${BASE}/design/spec.md (sections 3, 4.3, 5, 6.4, 6.5, 6.6, 7.1) and, for format, one entry of ${BASE}/design/heldout-cases.json.

For each case: recompute every date with code from today, timezone and locale (weekdays, weekends from Intl.Locale weekInfo, month ends, numerals, late-night rules) and fix wrong ones; remove or soften expectations stricter than the spec, ones the model output can't express (UI copy, buttons, things only app code decides beyond the spec's pre-selection rules in 6.4), and ones two careful readers would disagree on; check notes start "Written <Ddd> <HH>:<MM>." with the right weekday, card due dates appear as "cN due YYYY-MM-DD", pasted text is marked, and the JSON parses with every field. Then run: node ${BASE}/build-inputs.mjs ${BASE}/design heldout2-cases.json heldout2-built.json (ignore any error printed after the per-case lines) and confirm each case's segments look right.

Rewrite the file in place, write a log of changes to ${BASE}/design/heldout2-check-log.md, and return the log.`,
    { label: 'heldout2:check', phase: 'Held-out set 2' }))

const [revSummary, h2log] = await Promise.all([reviser, heldout2])
return { review: revSummary, heldout2Log: h2log }
