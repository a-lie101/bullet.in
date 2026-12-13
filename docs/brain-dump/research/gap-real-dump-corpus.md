# Gap: what real brain dumps contain and how people phrase them

Date: 2026-12-11. Evidence labels: **strong / moderate / weak / folk**.

**Method and limits.** The web-search budget was already used up, so I ran no searches. I fetched known primary sources directly instead: ACL Anthology, arXiv, CLDR, MDN and Crossref. Not opened:
- Bellotti 2004 and Guy 2016 (paywalled);
- Haraty et al.;
- the primary Graus 2016 (used through the MS-LaTTE summary);
- the McGlone & Harding full text;
- the Doist blog, videos and worksheets.

"No data" means not found in this pass.

## Bottom line

- **I found no published corpus of brain dumps.** Doist recorded 100+ employees in 35 countries but published no composition figures. Every distribution ai.md assumes stays an **assumption** until the diary study (§6) runs.
- The closest real data is typed to-do items:
  - Wunderlist items average **2.4 tokens**, and **87.8% lack an action verb** (n = 6.5M).
  - In a random sample of 3,169 to-dos, **47%** couldn't be interpreted.
- Speech repairs are common, but **most are verbatim restarts**. Content substitutions ("Sam, no, Sarah") are the minority, and the dangerous ones.
- "Move it forward two days" splits about **50/50**. **132 of 365** dates are ambiguous between DD/MM and MM/DD. Weekends differ in 18 territories.

## 1. Composition

| Type | Best estimate found | Source | Label |
|---|---|---|---|
| Next action | Of 1,611 usable to-dos: buy 30%, service 18%, self-improvement 11%, school 10%, communication 17%, calendar 3.4% | Landes & Di Eugenio (typed) | weak–moderate |
| **Collection member** ("milk") | Grocery and packing items are **>70% of distinct** Wunderlist items. k-anonymisation inflates the share of common items. | MS-LaTTE | moderate |
| Project / vague outcome | Among the reasons that excluded 47% of items; no breakdown | Landes | weak |
| Reminder | Notification time clusters by task type; creation time predicts it better than the title does | Graus 2016, via MS-LaTTE | moderate |
| Someday / reference | A "Note" class was needed ("baby names"); share unpublished | LITE | weak |
| Deadline, waiting-for, recurring, decision, question, already-done, idea, worry, vent, noise, distress | **No data.** To-do apps filter out the emotional types, so list corpora undercount them | — | folk |
| Uninterpretable | **47%** (1,479/3,169): ambiguous, meaningless, non-English or generic | Landes | moderate |
| Items per dump (median, P90); dump length | **No data** | — | — |

*Implications:*
- Promote **collection member** to a type and an eval stratum.
- Expect a big "kept, not carded" bucket, and make rescuing items from it cheap.
- Don't size the tray, chunking or cost from guesses. Log counts only, never text, and run §6.

## 2. Phrasing patterns, ranked

| # | Pattern | Evidence | Label | Extractor must… |
|---|---|---|---|---|
| 1 | Verbless ("dentist") | 87.8% of Wunderlist items; 61% of Landes's | **strong** | Infer the verb; never call it noise |
| 2 | Very short | Mean 2.4 tokens | **strong** | Accept short errands at normal confidence |
| 3 | Context supplies the verb | Verbs in 3.3% of shopping-list items vs 29.7% in "inbox" | **strong** | Use headings and neighbours ("groceries: eggs") |
| 4 | Person named | At most ~38% (637 person arguments across 1,690 items; corpus label inconsistent) | weak | Keep names verbatim; match the board |
| 5 | Outside reference ("that thing with Sam") | 31 of 100 email commitments needed the prior email | weak proxy | Flag `needs_context`; offer board matches; don't guess |
| 6 | Explicit time | ≤7% (118/1,690) | weak | No date is normal; never invent one |
| 7–9 | Mix of temporal forms; mid-dump revision; items already on the board | **No data** | — | Measure in §6 |

## 3. Spoken versus typed

- **Speed.** Speech runs at 153 words per minute against 52 on a keyboard in English, and 123 against 43 in Mandarin. Uncorrected error rates are 1.30% and 0.79% (Ruan et al.; **moderate**). *Implications:*
  - Five minutes of speech is about 750 words. Five minutes of typing is at most 250.
  - The 2,000-word chunk threshold is about 13 minutes of speech.
  - Set limits in tokens.
- **Disfluency.** 5.9% of Switchboard words are disfluent, and 65% of sentences (3,725/5,769) contain an edited span (**strong**, conversation). Dictation probably has fewer (unverified).
- **Repairs.** Over 60% of the words a speaker repairs are copied exactly in the repair itself (Johnson & Charniak 2004), so most repairs are restarts. *Implication:* weight the repair stratum toward **substitutions**.
- **ADHD.** In a sentence task (194 people, about 43K words) there were 1.6 disfluencies per 100 words. The ADHD-combined group made **more repairs** than other groups, more so under load (Engelhardt 2010; **moderate**, one study).
- **Transcripts.** No data on how speech-recognition engines handle fillers and punctuation. *Implication:* don't rely on punctuation, and keep the transcript editable.

## 4. Segments

- **ADHD:** more repairs. Longer dumps or more vents are **folk**.
- **Parents and caregivers:** Daminger 2019 (70 interviews) describes cognitive labour as anticipating, identifying options, deciding and monitoring. Women do more anticipating and monitoring (**moderate**, qualitative). *Implications:*
  - Monitoring ("check the form got signed") maps to reminder or waiting-for.
  - Anticipation ("figure out summer camp") maps to decision or question.
  - A named person isn't automatically the one doing the task.
- **Students:** school work is about 10% of Landes's to-dos. Nothing more.
- **Developers:** **no data**. Folk expectations are ticket references (#123, ABC-45), URLs, code names and jargon. *Implications:*
  - Never rewrite identifiers.
  - Resolve #123 against imported GitHub cards before creating a new card.
  - The owner's dumps are the best sample.

## 5. Locale pitfalls

| Pitfall | Data (label) | Handling |
|---|---|---|
| DD/MM vs MM/DD | MDY is primary in the US. The Philippines writes numeric dates MDY, and Canada uses all three orders. CN, JP, KR, TW and HU use YMD. 36% of dates are ambiguous (my arithmetic) (**strong**) | Store the date order from `formatToParts()` as an editable setting. Chips spell the month ("3 Apr"). Flag ambiguous dates while the setting is unset. |
| Week start | CLDR: Sunday first in 56 territories (US, CA, BR, IN, JP, MX, IL, SA…), Saturday in 14, Friday in the Maldives, Monday elsewhere (**strong**) | Use `Intl.Locale#getWeekInfo()` (Baseline 2026) with a CLDR fallback. Chips show the resolved range for "this week" and "next week". |
| Weekend | Friday–Saturday in 14 territories, Friday only in Iran, Thursday–Friday in Afghanistan, Sunday only in India and Uganda (**strong**) | Replace ai.md's "this weekend = Saturday" with `weekend[0]`. |
| "Next Friday" | Ambiguity documented; no survey found; a UK/US split is unverified (**weak**) | Keep ai.md's stored preference and flag. |
| "Move forward two days" | About 50/50 at baseline. Context pushes the "Friday" share from 33% to 80% (Boroditsky & Ramscar; McGlone & Harding) (**strong**, US samples) | Never apply it automatically. Show both dates as buttons. |
| Eight-day idioms | German "heute in acht Tagen" means one week (**moderate**) | Few-shot examples; flag. |
| No spaces | `split(" ")` fails for Japanese, Chinese, Thai, Lao, Khmer and Burmese. `Intl.Segmenter` handles them (**strong**) | Replace the ">40 words" and "≤12-word quote" rules with `isWordLike` counts. Check quotes by substring match and cap them in characters. |
| Code-switching | 3.5% of 50M tweets: 12% in Istanbul, 1% in Houston, 17% of Indian Facebook posts (**moderate**; private notes are likely higher) | Detect language per item; never translate. Add Hinglish and Spanglish cases. |
| Clock idioms | UK "half five" is 5:30; German "halb fünf" is 4:30 (**folk**) | Flag. |

## 6. Diary-study protocol (designed, not run)

**Participants.** The owner plus 5–10 adults. Aim for at least 3 with self-identified ADHD, 2 caregivers, 1 student, 2 developers, 2 who code-switch, and 1 outside the US.

**Consent.** Written, and covering:
- who sees the data (the owner and one second coder);
- deletion of raw text within 60 days;
- withdrawal at any time;
- LLM processing only with explicit opt-in;
- crisis resources, and a request to leave distress out or mark it `[skip]`.

**Capture (14 days).** Natural dumps only, with no quota. Use a minimal form or a dev build with a "save for research" toggle. Record:
- the text, or the raw and edited transcripts plus the engine (audio is deleted);
- modality, duration, time, time zone and locale;
- optional mood (1–5);
- a board snapshot.

Within 24 hours the author ticks which items were real tasks; that is the ground truth. A 10-minute exit interview closes the study.

**Redaction.** Done by the participant, with helper tools:
- emails, phones, URLs and addresses become tags;
- names become consistent pseudonyms ([P1]);
- sensitive details become `[SENSITIVE:health]`;
- spelling and fillers stay untouched.

**Coding.** The unit is a clause-level fragment.
- **(A) Type:** the 17 types, plus collection member, pasted text, aimed at the AI, and meta-talk.
- **(B) Attributes:**
  - verb present;
  - depends on outside context;
  - people named;
  - temporal class: none, explicit date, numeric date with its format, weekday, this/next X, "in N days", period end, event-relative, vague, time of day, recurrence, or a forward/back shift;
  - self-repair: restart, substitution or deletion;
  - already on the board: exact, near or none;
  - language switch;
  - identifiers;
  - hyperbole.
- **(C) Dump level:** `Intl.Segmenter` units and characters, duration, fragment count, number of author-confirmed tasks, modality, time of day.

**Reliability.** Calibrate on 10 dumps. Then two coders each code 25% of dumps independently, targeting κ ≥ 0.70 for type and ≥ 0.80 for binary attributes. LLM pre-coding is allowed only after calibration, always adjudicated by a human, and never on test data.

**Analysis and eval weighting.**
- Report participant-clustered bootstrap CIs; people are the real sample size. Report the median and P90 of items per dump by segment and modality.
- Weight eval strata by observed share, with a floor of 6 cases for critical rare strata (injection, forward/back shifts, ambiguous dates, and synthetic distress).
- Hold out 30% of **participants** as a frozen test set.

**Timeline.** Week 0: setup. Weeks 1–2: capture. Week 3: coding. Week 4: analysis.

## Sources

- MS-LaTTE: https://aclanthology.org/2022.lrec-1.577/
- LITE: https://aclanthology.org/2022.naacl-main.172/
- Landes & Di Eugenio: https://arxiv.org/abs/1806.07999
- Smart To-Do: https://aclanthology.org/2020.acl-main.767
- Ruan et al.: https://arxiv.org/abs/1608.07323
- Jamshid Lou & Johnson 2020: https://aclanthology.org/2020.acl-main.346/
- Tran et al. 2018: https://aclanthology.org/N18-1007/
- Johnson & Charniak 2004: https://aclanthology.org/P04-1005/
- Engelhardt et al. 2010: https://link.springer.com/content/pdf/10.3758/MC.38.5.617.pdf
- Daminger 2019 (abstract): https://doi.org/10.1177/0003122419859007
- Boroditsky & Ramscar: http://conferences.inf.ed.ac.uk/cogsci2001/pdf-files/0104.pdf
- Rijhwani et al. 2017: https://aclanthology.org/P17-1180/
- CLDR weekData: https://github.com/unicode-org/cldr/blob/main/common/supplemental/supplementalData.xml
- MDN, `getWeekInfo` and `Intl.Segmenter`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter
- Wikipedia, *Week* and *List of date formats by country*; Wiktionary, *next*
- Product Talk, Ramble: https://www.producttalk.org/building-todoist-ramble-how-doist-turned-voice-braindumps-into-real-time-task-capture/
