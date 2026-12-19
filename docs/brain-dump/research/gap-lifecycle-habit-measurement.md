# Brain dump after the first session: onboarding, habit, decay, return, measurement

**Evidence labels**
- **Strong:** meta-analyses, standards, large datasets.
- **Moderate:** one peer-reviewed study or archival dataset.
- **Weak:** small or qualitative studies, vendor documentation.
- **Folk:** practitioner lore or my own judgement.

The web-search budget ran out partway, so some claims are **unverified**. Earlier reports are not repeated.

## Bottom line

- **The first fortnight decides retention.** In Knouse et al. (2022), 36% dropped out before week 2; only 4% more by week 7.
- **Habits take months** (median 59–66 days, range 4–335). One missed day is harmless, so never punish a gap.
- **"Feel lighter?" right after a dump proves nothing.** People dump when they feel worst, so they improve anyway (regression to the mean). Measure at fixed times, in a single-case ABAB design.
- **Without notifications, opening the app is the cue.** Make that moment smart; let the user's own calendar do any reminding.
- **Decay:** haze, then check-in, then rest (recoverable). Never red, never silent deletion.

## 1. First run

**Evidence**
- **Setup burden breeds anxiety** ("Many apps are too complicated to set up"; Chen et al., CSCW 2026, 22 interviews). **Weak.**
- **Dropout is front-loaded.** Knouse et al.: 241 consented, 95 finished the week-7 assessment; dropout was 36% before week 2, then 3%, then 1%. **Moderate** (open trial, no control, authors tied to the app).
- No study compares a blank box with a scaffolded start (**unverified**).
- **Vendors (all weak):**
  - Tiimo pitches against the blank slate.
  - Ramble's help teaches openers ("I need to…") and spoken fixes ("Scratch that"), and greys out Add until a task is found.
  - goblin.tools needs no account.
  - Mem goes read-only on 18 December 2026 and shuts down in January 2027: portability is part of trust.

**Recommended onboarding (folk)**
1. Open on the dump box, not settings, with a deliberately messy placeholder ("ugh dentist?? mum's bday sat, am I behind on taxes").
2. **See an example** plays a *pre-computed* result (tray, parked items, start-here picks): free, and it works before an API key exists.
3. No minimum length. After about 20 seconds idle, offer three starter chips: what's nagging you, what's due this week, who you're waiting on.
4. With no key, save the dump first, then ask for a key.
5. Success is one accepted card within two minutes. Then show at most three start-here picks and stop: no labels, profile or tour.
6. Then offer an optional anchor: "When I ___, I'll empty my head for 2 minutes" (implementation intentions: **strong**).

## 2. Habit and cadence

**Evidence**
- **Lally et al. 2010** (82 completers): a cued daily behaviour plateaued after about 66 days (18 to a predicted 254). One missed day had little effect; many lowered the plateau. Exercise took about 1.5× as long as eating or drinking. **Moderate.**
- **Singh et al. 2024** review (20 studies, 2,601 people): medians 59–66 days, means 106–154. Morning and self-chosen habits were stronger. 11 of 20 studies had high risk of bias; only 4 reported time to habit. **Moderate.**
- **Wood & Neal:** habits form through rewarded repetition in a stable context. **Strong.**
- **ADHD:** no time-to-habit study in diagnosed adults found; one lab task linked symptoms only modestly to habit expression (Ceceli et al. 2019). **Weak.** Treat the figures as a minimum.
- **Nudges cut both ways** (Chen et al.): one "feels like it's watching me"; another wanted the system to "come to me". Participants wanted control over frequency, tone and prominence. **Weak.**

**Implications:** judge the habit after 2–5 months; no streaks or missed-day displays; the user picks the anchor; the first card appears within seconds.

**Cadence without notifications (folk)**

| Cue | Mechanism |
|---|---|
| First open of the day | A slim chip: "Empty your head?"; after a user-set evening hour, "Close the day (5 min)" (capture and park only) |
| Landmarks | First open of a week or month, or a birthday: "New week. Fresh dump?" |
| `/dump` URL | Straight into capture: bookmark, pinned tab, PWA icon, Raycast, iOS Shortcut |
| Own calendar | A downloadable recurring `.ics` event; the user's calendar alerts, not bullet.in |
| Weekly sweep | Inline on the first open after the chosen day; missed sweeps never pile up |

**Optional notification path**
- **Web Push** needs a service worker, VAPID keys, stored subscriptions and a scheduler (today only the GitHub sync has a timer). iOS requires a Home Screen web app on 16.4+ and a permission request after a tap; no Apple developer account (WebKit; **strong**).
- **Email digest:** SMTP setup, and another place to feel guilty.
- **Rules (folk):**
  - Off by default.
  - At most one a day, at times the user sets.
  - No counts: "Got 2 minutes?", never "12 overdue".
  - "Pause a week" in one tap.
  - Pause automatically after 3 are ignored.
  - Effects on wellbeing: **unverified** (primary studies not opened).

## 3. Repeated dumps, resurfacing and decay

**Evidence**
- **Sunsama** archives tasks that roll over "more than four days" in a row (1–14 days, or off), and tells users to make their *own* weekly "Review Backlog" task. Things' Someday relies on users who "regularly review". **Weak.**
- No data found on whether someday lists get reviewed or how many keep a GTD weekly review (**unverified**); vendors building auto-archive suggests reviews lapse (inference). Todoist's overdue handling: **unverified**.
- Nothing links repeated mentions to rumination. Specific plans quiet unfinished-goal intrusions, and concreteness training reduces rumination (psychology.md). Treat a repeat as an **open loop**, not a symptom.

**Policy (folk)**

| Item | Rule |
|---|---|
| Duplicate in a new dump | No second card: bump `mentionCount` and `lastMentionedAt` on the existing item; the tray says "mentioned again" |
| In 3+ dumps within 14 days, no progress | Once, in the tray, never pushed: "This keeps coming up. One small next step, or set it aside for your weekly look?" Has a "don't point this out" toggle. Crisis wording still goes to the safety path |
| To do card untouched 14 days | A "resting" haze (Chen's participants found a "mild haze" comforting; red discouraged) |
| Untouched 30 days | The sweep asks: Keep, Smaller step, Park, or Let go (archived, undoable, never "failure") |
| Past its due date | "was due Tue" plus "move to this week". No red |
| Worries | Parked with a revisit point (sweep or user-set worry time); each revisit asks "any next step?" |
| Ideas and someday | The sweep shows at most 3, oldest unseen first; skipped in 3 sweeps means rested (searchable, recoverable) |
| Reference | Searchable, never resurfaced |
| Fresh start ("bankruptcy") | One tap rests every card older than N days, with a summary and undo |

## 4. Abandonment and return

**Evidence**
- Across 93 mental-health apps, median retention was 69.4% on day 1, 3.9% on day 15 and 3.3% on day 30 (Baumel et al. 2019). **Strong** as description; not ADHD-specific.
- Adults with ADHD are dissatisfied with time-management tools (Desrochers et al. 2019, short paper). No peer-reviewed data on ADHD "app hopping" found (**folk / unverified**).
- In Knouse et al., session counts did not predict improvement; using specific components did. Don't optimise for opens.
- **Fresh starts.** Gym visits rose after a new week (+33.4%), month (+14.4%), year (+11.6%), semester (+47.1%) and birthday (+7.5%) (Dai, Milkman & Riis 2014). **Moderate**: the data are archival and correlational, and show people *starting* goals, not keeping them.

**Return after 7+ days away (folk)**
1. Capture first: "Welcome back. What's on your mind?" The old board stays collapsed.
2. Stale cards fold into "Resting (31)". Offer the fresh-start rest.
3. Name a nearby landmark ("new month").
4. Never say "you were away 23 days".

## 5. Measurement

**Self-report instruments**
- **PSS-4:** reliability varies by sample, PSS-10 is better, and both recall the past month. **Moderate.** Monthly at most.
- **A single stress item** (Elo et al. 2003, about 5,000 people) is valid "for group-level analysis", not one person. **Moderate.**
- **Pre-Sleep Arousal Scale, raw NASA-TLX:** sources not opened (**unverified**); TLX measures task workload, not life load.
- **Recommendation (folk):** one daily 0–10 item, "How heavy does your head feel?", at a **fixed time** (say, first open after 5pm), never right after a dump; optionally a bedtime "How busy is your mind?". Unvalidated, so read only within-person trends.

**Behavioural proxies**
- 14- and 30-day done rates and median time to done, by origin.
- Stale rate (open cards untouched over 14 days), re-mention rate, let-go rate (neutral).
- Weeks with a dump, and returns after 14+ days away.

Never count dumps or time in app as success. Compare each origin with its own trend: dump cards may be vaguer than manual ones.

**Local-only storage (never the dump text)**
- **`DumpEvent`:** time, mode, word count, seconds spent typing, and how many items were proposed, accepted, edited, dismissed or parked (by type), plus tokens, cost and duplicate hits.
- **On `Card`:** `origin.dumpId`, `mentionCount`, `lastTouchedAt`, `doneAt`, `restedAt`.
- **`Checkin`:** time, item, value.
- **Raw text** is purged after a period the user sets (30 days by default). The counts stay. Everything exports as CSV.

**What the user sees.** An opt-in monthly "Look back" ("Done from dumps: 23. Let go: 9. Resting: 4"), with an optional heaviness sparkline. No pattern insights unless asked: pattern-based nudges felt like surveillance (Chen).

**What others measured**
- **Doist:** Ramble's undefined "task-creation success" rose from about 40% to 62% in beta (TechCrunch, via products.md); LLM-judge evals on recordings from 100+ employees; lesson: easy correction beats first-time accuracy.
- **Chen et al.** call for outcomes "beyond completion rates": initiation, less shame, steadier attention.
- **Tiimo, Linear:** **unverified**.

**N-of-1 protocol.** This follows the What Works Clearinghouse (WWC) single-case standards, which are **strong** as method.
- **Question.** Does Brain dump (B) beat manual entry (A)? The primary outcome is daily heaviness, the secondary the 14-day done rate.
- **Design.** A–B–A–B with 2 weeks per phase: 8 weeks, and at least 10 workday points per phase.
  - The WWC standard needs 4 phases, at least 5 points per phase, and 3 demonstrations of the effect.
  - AB and ABA designs don't meet it.
- **Carryover.** WWC warns ABAB fits poorly when effects can't reverse, and the dumping habit may persist into A. If so, alternate B against C by randomised week (C: plain dump, cards made by hand). This isolates the AI's contribution and needs 5 repetitions (10 weeks).
- **Rules.**
  - Write down the plan and the primary outcome first.
  - Randomise phase lengths within limits.
  - Freeze the model and prompt.
  - Log illness, travel and deadlines.
- **Analysis.** Visual analysis of level, trend, variability, immediacy, overlap and consistency.
- **Caveats.** The owner is unblinded, so weight the behavioural outcome. Novelty inflates the first B phase; the second is the real check. The habit is still forming at 8 weeks, so re-test at about 4 months.

## Open questions

- Resting: a new `Card` state, or a `dismissedAt`-style flag?
- Is `.ics` enough for one self-hoster, or is Web Push worth building?
- Raw dump retention: evals versus privacy?
- Will the owner accept 8–10 weeks with the feature off half the time?
- All thresholds are invented and need tuning.
- Missing: ADHD-specific habit and churn data; a validated single-item mental-load measure.

## Sources

- Knouse et al. 2022: https://pmc.ncbi.nlm.nih.gov/articles/PMC9931323/
- Chen, Meng & Nie, CSCW 2026: https://arxiv.org/html/2603.17258v1
- Desrochers et al. 2019: https://commons.clarku.edu/faculty_computer_sciences/15
- Lally et al. 2010: https://bps.org.uk/research-digest/how-form-habit ; https://api.crossref.org/works/10.1002/ejsp.674
- Singh et al. 2024: https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/
- Wood & Neal 2007: https://dornsife.usc.edu/wendy-wood/wp-content/uploads/sites/183/2023/10/wood.neal_.2007psychrev_a_new_look_at_habits_and_the_interface_between_habits_and_goals.pdf
- Ceceli et al. 2019: https://pmc.ncbi.nlm.nih.gov/articles/PMC6733985
- Dai, Milkman & Riis 2014: https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf
- Baumel et al. 2019: https://pmc.ncbi.nlm.nih.gov/articles/PMC6785720/
- PSS-4: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11742941/ ; https://pubmed.ncbi.nlm.nih.gov/25031113/
- Elo et al. 2003: https://www.sjweh.fi/article/752
- Kratochwill et al. 2010 (WWC): https://ies.ed.gov/ncee/wwc/Docs/ReferenceResources/wwc_scd.pdf
- WebKit Web Push: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- Ramble help: https://www.todoist.com/help/articles/dictate-to-add-tasks-with-ramble-P1Raq7vVF
- Product Talk on Ramble: https://www.producttalk.org/building-todoist-ramble-how-doist-turned-voice-braindumps-into-real-time-task-capture/
- Sunsama: https://help.sunsama.com/docs/usage-guides/archive ; https://help.sunsama.com/docs/usage-guides/backlog
- Things: https://culturedcode.com/things/guide/
- Tiimo: https://tiimoapp.com/resource-hub/ai-planner
- goblin.tools: https://goblin.tools/About
- Mem: https://get.mem.ai/
