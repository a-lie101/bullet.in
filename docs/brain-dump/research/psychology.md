# Brain dump: psychology and cognitive science

Research for the bullet.in "Brain dump" feature. Compiled 2026-12-11.

## Bottom line

The evidence supports a narrow claim, and the feature should build on that claim alone. The claim: getting unfinished intentions out of your head and into a store you trust, then turning the important ones into concrete, specific next steps, reduces intrusive thoughts and helps follow-through. The offloading part is well supported; the plan-making part has moderate support. The popular explanations are weaker. The Zeigarnik memory effect and decision fatigue have not held up in large replications, and the idea that "open loops" fill your mind has never been tested directly. The biggest risk is not a bad dump. It is a good dump that turns into an unsorted 40-card wall. Relief comes from triage, not from the list. If the AI dumps every fragment into "To do", the feature undoes its own benefit.

Evidence labels used below:
- **Strong**: meta-analysis or several independent replications.
- **Moderate**: solid single studies or a small literature.
- **Weak**: one small study, theory only, or contested.
- **Folk**: practitioner advice with no direct test.

---

## 1. Why getting it out of your head helps (and where it doesn't)

### Working memory is small
Cowan's review puts the capacity of the focus of attention at about four chunks, not Miller's "seven plus or minus two" ([Cowan 2001](https://pubmed.ncbi.nlm.nih.gov/11515286/)). **Strong.** A person juggling a dozen open commitments cannot hold them all at once. They cycle through them, or they drop some.
*Implication:* the dump box has to absorb more than a person can hold. That means no length limit, no required structure, and no forced categories while typing.

### Cognitive offloading works if the store is trusted
Risko and Gilbert define cognitive offloading as using physical action to reduce a task's cognitive demand ([Risko & Gilbert 2016](https://pubmed.ncbi.nlm.nih.gov/27542527/)). Gilbert's "intention offloading" studies find that setting external reminders improves prospective memory. People choose to offload based on how confident they feel about their memory, not on their actual memory ability. Gilbert and colleagues' 2022 review calls intention offloading "highly effective" ([Gilbert et al. 2022](https://discovery.ucl.ac.uk/id/eprint/10151884/1/Gilbert2022_Article_OutsourcingMemoryToExternalToo.pdf)). **Strong.** Storm and Stone's "saving-enhanced memory" work found that saving a file before learning new material improved memory for the new material. The benefit vanished when saving was made to seem unreliable ([UCSC summary of Storm & Stone 2015](https://dca.ue.ucsc.edu/dca/winners/2015/665); I saw only secondary summaries, so treat this as **moderate**).
*Implication:* this is the most important design constraint. **Offloading only frees the mind if the user believes nothing will be lost.** Every fragment must land somewhere visible: a card, a parked list, a note, or a restorable "set aside" bin. Keep the raw dump and link cards back to it. One silently dropped item teaches the user that the system leaks.

### Zeigarnik vs Ovsiankina: the famous one doesn't replicate
The popular claim is that we remember unfinished tasks better (Zeigarnik). A 2025 meta-analysis found "no memory advantage for unfinished tasks." It did find a general tendency to *resume* interrupted tasks (the Ovsiankina effect). The authors conclude the Zeigarnik effect "lacks universal validity" and probably depends on experimenter authority, task involvement and individual differences ([Ghibellini & Meier 2025](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)). The Zeigarnik effect is **weak**; the Ovsiankina effect is **moderate to strong**. Secondary summaries give pooled figures, but I could not check them against the full text, so they are left out here.
*Implication:* don't justify the feature in UI copy with "unfinished tasks haunt your memory." The usable finding is resumption: started-but-unfinished work pulls people back. A card that is already "In progress" with a visible next step helps people resume. That supports a small work-in-progress set, not a big one.

### Unfinished goals intrude, and specific plans quiet them
Across several studies, unfulfilled goals caused intrusive thoughts during an unrelated reading task, made goal-related words more accessible, and hurt anagram performance. Making a *specific plan* removed these effects. Participants who later carried out their plans showed no intrusions, which suggests the plans had to be sincere. Changes in emotion were not needed ([Masicampo & Baumeister 2011](https://pubmed.ncbi.nlm.nih.gov/21688924/)). **Moderate**: one lab, one paper. I found no published direct replication, and I found no failed one. A popular write-up says plan-making reduced intrusions but did not reduce anxiety for people with long lists of unfinished goals ([Streep, Psychology Today 2013](https://www.psychologytoday.com/us/blog/tech-support/201310/why-your-to-do-list-drives-you-crazy); secondary, unverified against the paper).
*Implication:* a bare list is not the goal. The mechanism is a specific plan, and "write proposal" is not a plan. The AI should turn each actionable item into a concrete next step. Open question: does a plan the AI wrote give the same closure as one the user wrote? The finding that plans had to be sincere suggests the user should at least confirm or edit each plan. This fits the planned accept/dismiss review step.

### Bedtime to-do lists and sleep
Fifty-seven healthy young adults wrote for five minutes before an overnight polysomnography recording. One group wrote a to-do list; the other wrote a list of completed tasks. The to-do group fell asleep significantly faster, about nine minutes faster according to the Baylor press release. The more specific the to-do list, the faster they fell asleep. For the completed-list group, the pattern reversed ([Scullin et al. 2018](https://pubmed.ncbi.nlm.nih.gov/29058942/); [Baylor release](https://news.web.baylor.edu/news/story/2018/can-writing-your-dos-help-you-doze-baylor-study-suggests-jotting-down-tasks-can)). **Weak to moderate**: one small study of healthy 18 to 30 year olds, and the author called for a larger study. Related field data: across 59 employees, more unfinished tasks at the end of the work week predicted worse weekend sleep, and the link ran through *affective rumination*. Problem-solving pondering did not have this effect ([Syrek et al. 2017](https://pubmed.ncbi.nlm.nih.gov/27101340/)). **Moderate.**
*Implication:* offer a short (5-minute) "close the day" dump mode. Push for specificity in that mode. Don't show a "look what you got done" list as the bedtime ritual; in this study it was the worse condition for falling asleep. Keep bedtime mode light: capture and park. Don't make users triage 30 cards at 11pm.

### Expressive writing: real but small, and not for everyone
Pennebaker's standard method is writing about your "deepest thoughts and feelings" for 15 to 20 minutes on three or four consecutive days. Pennebaker and Smyth's book says the original 15-minute length was arbitrary ([Pennebaker 1997](https://www.amherst.edu/system/files/media/1253/Pennebaker%20%281997%29.pdf)). A meta-analysis of 146 randomized studies found a positive but small average effect, r = .075 ([Frattaroli 2006](https://pubmed.ncbi.nlm.nih.gov/17073523/)). Klein and Boals found that writing about a stressful experience increased working-memory capacity and reduced intrusive thinking over several weeks. The effects were modest, but later replications exist ([Klein & Boals 2001](https://pubmed.ncbi.nlm.nih.gov/11561925/)). Clinical guidance warns that people often feel low for a few hours after writing. It also warns that expressive writing may be contraindicated for people with severe trauma histories or psychiatric disorders ([UW therapeutic journaling tool](https://kb.wisc.edu/osher/150521)). Effect size: **strong evidence that the effect is small.**
*Implication:* emotional content belongs in a dump and may help a little, so never reject it as "not a task." But the feature is not therapy. Acknowledge feelings, keep them private, don't turn them into cards, and don't probe further.

### Naming feelings dampens reactivity
In an fMRI study of 30 people, labeling the emotion in a picture reduced amygdala response compared with other ways of processing it ([Lieberman et al. 2007](https://pubmed.ncbi.nlm.nih.gov/17576282/)). **Moderate**: a small neuroimaging sample, and the link to real-world benefit is indirect.
*Implication:* the AI can briefly *name* the emotional thread back to the user ("sounds like the landlord thing is stressing you out"). That is cheap, and it may be helpful. Avoid diagnosing or advising.

### Worry: postpone it, or make it concrete. Don't make it a task
Stimulus-control "worry periods" restrict worrying to a set time and place ([Borkovec et al. 1983](https://pubmed.ncbi.nlm.nih.gov/6615390/)). A meta-analysis of 8 samples (N = 999, mostly female, non-clinical) compared worry postponement with simply logging worries. Postponement had small effects on worry duration (d = 0.31) and worry frequency (d = 0.19) ([Dippel, Brosschot & Verkuil, meta-analysis](https://aminer.org/pub/648e81c1d68f896efa5fa157/effects-of-worry-postponement-on-daily-worry-a-meta-analysis)). **Moderate.** In "constructive worry," insomniacs wrote down worries plus possible next steps in the early evening. This lowered pre-sleep cognitive arousal compared with only listing worries (N = 33). The author's earlier dissertation found no effect on objectively measured sleep ([Carney & Waters 2006](https://informahealthcare.com/doi/abs/10.1207/s15402010bsm0401_2); [dissertation](https://repository.lsu.edu/gradschool_dissertations/564)). **Weak to moderate.** In a small GAD sample (N = 29), 91.4% of logged worry predictions did not come true ([LaFreniere & Newman 2019](https://pure.psu.edu/en/publications/exposing-worrys-deceit-percentage-of-untrue-worries-in-generalize/)). **Weak**: small, clinical sample. Watkins's trials found that training a *concrete, specific* thinking style reduced rumination compared with controls ([Watkins et al., concreteness training](https://ore.exeter.ac.uk/repository/handle/10871/11163); [primary-care RCT](https://doi.org/10.1017/s0033291711002480)). **Moderate.**
*Implication:* if a worry has a controllable next step, make a concrete card ("worried about rent" becomes "check balance, email landlord about the 3rd"). That is the constructive-worry move. If it has no such step, park it in a worry list to revisit at a chosen time. Never create "stop worrying about X" cards.

### Decision fatigue: don't build on it
Decision fatigue is usually explained by ego depletion, and ego depletion has fared badly. A 23-lab preregistered replication (N = 2,141) found d = 0.04, with a confidence interval that included zero ([Hagger et al. 2016](https://research-portal.uu.nl/en/publications/a-multilab-preregistered-replication-of-the-ego-depletion-effect/)). A 36-lab test (N = 3,531) found a non-significant d = 0.06 ([Vohs et al. 2021](https://pubmed.ncbi.nlm.nih.gov/34520296/)). The famous "hungry judges" parole result has been challenged on case ordering ([Weinshall-Margel & Shapard 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3198355)), and simulations suggest the effect size is overestimated ([JDM 2016](https://dlab.sauder.ubc.ca/sjdm/journal/16/16823/jdm16823.html)). **Weak.**
*Implication:* the case for few decisions per review rests on choice overload and plain user experience, not on depletion (see Risks). Don't promise users the feature "saves willpower."

### Attention residue and switching
After switching tasks, people still carry thoughts about the previous one, and performance on the new task drops. Finishing the first task helps, but not completely ([Leroy 2009](https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html)). A "ready-to-resume" plan, which takes under a minute and records where you stopped and what's next, reduced the residue and protected performance on the interrupting task across four studies ([Leroy & Glomb 2018](https://www.washington.edu/news/2018/01/16/task-interrupted-a-plan-for-returning-helps-you-move-on/)). **Moderate.**
*Implication:* add a "micro-dump" at context switches. When moving a card out of "In progress," ask "where did you leave off / what's next?" and save the answer on the card. It is the same mechanism at a smaller scale.

---

## 2. Productivity methods: evidence vs folk wisdom

| Method | What it says | Evidence | Verdict for bullet.in |
|---|---|---|---|
| **GTD mind sweep + trigger lists** (Allen) | Capture everything; use prompt lists ("projects started, not completed", "people waiting on you") to jog memory | No controlled trials found. Heylighen & Vidal argue it fits theories of distributed cognition and the environment as external memory ([2008](https://web-archive.southampton.ac.uk/cogprints.org/6289/1/Heylighen-Vidal-GTD-Science.pdf)). Trigger-list content known only from secondary sources ([FacileThings](https://facilethings.com/gtd-dictionary/en/incompletion-trigger-list)) | **Folk, but consistent with offloading evidence.** Use trigger prompts as optional nudges *after* the free dump |
| **GTD clarify / "next action"** | For each item: is it actionable? If so, what is the very next physical action? | Indirect support: concrete construal reduces procrastination ([McCrea et al. 2008](https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.2008.02240.x/)); specific plans reduce intrusions (Masicampo) | **Moderate.** Core of the AI conversion |
| **Two-minute rule** | Do it now if under 2 minutes | Untested; Allen calls 2 minutes a rough guide ([FacileThings](https://facilethings.com/blog/en/the-two-minute-rule)) | **Folk.** At most, flag "quick wins" |
| **Implementation intentions** (Gollwitzer) | "If situation X, then I will do Y" | Meta-analysis of 94 tests, d = 0.65 vs goal intention alone ([Gollwitzer & Sheeran 2006](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes)). Field trial: writing a date *and* time for a flu shot raised vaccination by 4.2 points; date alone was not significant ([Milkman et al. 2011](https://www.nber.org/papers/W17183)). **But** planning many goals at once undermines commitment ([Dalton & Spiller 2012](https://ideas.repec.org/a/oup/jconrs/doi10.1086-664500.html)) | **Strong, with a dose limit.** Ask for when/where on 1 to 3 items, not all |
| **Eisenhower matrix** | Sort by urgent vs important | The premise is supported: people pick urgent, low-payoff tasks over important ones, and reminding them of payoffs reduces this ([Zhu, Yang & Hsee 2018](https://hub.jhu.edu/2018/05/31/meeting-deadlines-time-management-behaviors)). No good test of the matrix itself found | **Premise moderate, tool folk.** Record *why it matters* so urgency doesn't win by default |
| **Time blocking** | Schedule tasks into calendar slots | Statistics like "53% more tasks" are not traceable to a study ([Wikipedia: Timeblocking](https://en.wikipedia.org/wiki/Timeblocking)); unverified. Closest evidence is the date-and-time effect above | **Folk.** Optional; not core |
| **Eat the frog** | Do the worst task first | Quote misattributed to Twain ([Quote Investigator](https://quoteinvestigator.com/2013/04/03/eat-frog/)); no test of the method found. Task aversiveness does predict procrastination ([Steel 2007](https://prism.ucalgary.ca/handle/1880/47914)) | **Folk.** Could flag "dreaded" items; don't enforce an order |
| **Ta-da / done lists** | Record what you finished | Progress on meaningful work was the top driver of "inner work life" in about 12,000 diary entries from 238 employees ([Amabile & Kramer](https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity)); reflecting on work improved later performance ([Di Stefano et al.](https://papers.ssrn.com/abstract=2414478)). Caveat: worse than a to-do list at bedtime (Scullin) | **Moderate.** Things the user already did should become Done cards |
| **Time management overall** | — | Meta-analysis of 158 studies, 53,000+ people: moderate links to performance and wellbeing, stronger for life satisfaction; correlational ([Aeon et al. 2021](https://ideas.repec.org/a/plo/pone00/0245066.html)) | Benefit is mostly wellbeing; design for relief, not output |

---

## 3. ADHD and executive dysfunction

- **Theory.** Barkley's model treats ADHD as a deficit in behavioral inhibition that impairs working memory and self-regulation ([Barkley 1997](https://sciences.ucf.edu/psychology/childrenslearningclinic/wp-content/uploads/sites/24/2013/08/Barkley-1997-Psych-Bulletin.pdf)). His clinical teaching holds that treatments must act "at the point of performance" (the principle is seen only in course headings; **unverified** detail).
  - *Implication:* externalized, visible next steps placed where the work happens (the board) fit the model. A dump that ends up in a separate archive does not.
- **Time perception.** Meta-analyses find timing deficits in ADHD, including a tendency to overestimate durations in children ([Zheng et al. 2022](https://link.springer.com/10.1038/s41598-022-05425-2)) and broad timing deficits across paradigms ([meta-analysis, Southampton](https://eprints.soton.ac.uk/456003)). Adult evidence is thin and mixed ([review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9962130/)). **Moderate.**
  - *Implication:* effort estimates help these users most and are least reliable from them. Show the AI's estimates as rough buckets (5 min / 30 min / half-day / multi-day), let users correct them, and don't put an estimate on everything.
- **Interventions.** CBT for adults whose ADHD symptoms persisted despite medication was built around a calendar and task-list system plus prioritizing. It beat an active control, and the gains held at 9 months (N = 86; [MGH release on Safren et al. 2010](https://www.sciencedaily.com/releases/2010/08/100824161434.htm)). Meta-cognitive therapy targeting time management and planning also beat supportive therapy ([Solanto et al. 2010](https://pubmed.ncbi.nlm.nih.gov/20231319/)). **Moderate to strong.** The common "A/B/C priority" task list in Safren's manual could not be verified from what I found.
  - *Implication:* the feature reproduces part of an evidence-based ADHD treatment (capture into one trusted list, then prioritize). It should not claim to treat anything.
- **If-then plans in ADHD.** Implementation intentions brought children with ADHD up to typical response inhibition on a Go/NoGo task, and they helped with shifting and delay of gratification ([Gawrilow & Gollwitzer 2008](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-facilitate-response-inhibition-adhd-children)). **Moderate**: small lab samples of children.
- **Practitioner advice.** Coaching sources say the dump should be messy and unedited, and that the risk comes afterwards. One warns that reviewing the whole dump daily causes overwhelm; another suggests showing one task and hiding the rest ([Tandem coaching tool](https://tandemcoach.co/coaching-tools/adhd-brain-dump/), [Inflow](https://getinflow.io/post/prioritization-and-productivity-strategies-for-adhd)). **Folk**, but it matches the choice-overload evidence.
- **Shame.** Self-forgiveness for past procrastination predicted less later procrastination, through lower negative affect, but only among heavy procrastinators. The study was self-report with N = 119 ([Wohl et al. 2010](https://bps.org.uk/research-digest/cure-procrastination-forgive-yourself)). **Weak.** Temporal landmarks ("fresh starts") increase goal initiation ([Dai, Milkman & Riis 2014](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf)). **Moderate.**
  - *Implication:* no guilt copy, no overdue shaming, and an easy "let this go" for stale cards. Monday mornings and new months are natural times to prompt a dump.

---

## 4. What makes a good brain dump (as a practice)

1. **Unfiltered first, sorted second.** GTD and the ADHD coaching sources both separate capture from processing. I found no controlled test of the separation itself, so it is **folk**, but it is consistent with working-memory limits: filtering while dumping adds decisions during the step meant to relieve load.
   - *Feature:* the input is one big box with no fields, and nothing is classified until the user hits "sort it."
2. **Prompts after the dump stalls, not before.** Trigger lists jog memory; they are folk, but low cost.
   - *Feature:* when the user pauses, show optional rotating prompts: people waiting on you, money/bills, home, health, errands, work projects, things you promised, upcoming dates.
3. **Timebox.** Scullin used 5 minutes. Pennebaker's 15 to 20 minutes was arbitrary. There is no evidence for any specific length.
   - *Feature:* offer "quick (5 min)" and "full sweep (15 min)" modes with a soft timer, never a hard cutoff.
4. **Specific beats vague.** More specific to-do lists predicted faster sleep onset (Scullin), and making specific plans removed goal intrusions (Masicampo).
   - *Feature:* the AI turns vague items into specific next steps and asks a clarifying question only when it truly can't.
5. **Emotion is allowed.** Expressive writing and affect labeling suggest small benefits.
   - *Feature:* the emotional content stays private and is acknowledged, not converted into cards.
6. **Cadence.** Use a weekly sweep (GTD weekly review, folk), a bedtime close-out (Scullin), context switches (Leroy & Glomb), and fresh-start moments (Dai et al.).
7. **Modality.** Speech input was about 2.9 to 3 times faster than smartphone typing in lab tests ([Ruan et al., Stanford](https://news.stanford.edu/stories/2016/08/stanford-study-speech-recognition-faster-texting); [arXiv](https://www.arxiv.org/pdf/1608.07323)). The claimed memory advantage of handwriting did not reliably replicate ([Morehead et al. 2019](https://www.doi.org/10.1007/s10648-019-09468-2)). Nothing I found shows one capture medium gives more relief than another.
   - *Feature:* voice is first-class. Rambling, self-correcting transcripts ("no wait, it's Thursday") must parse cleanly. Pasting in a photo of a paper list is a reasonable later addition.

---

## 5. Taxonomy: what a brain dump contains

The classification has two layers. The first decides *where an item goes*; the second decides *what to extract* from it.

| Type | Definition | Example from a dump | Where it goes in bullet.in |
|---|---|---|---|
| **Next action** | A single physical, visible step doable in one sitting | "email Sam the invoice" | To do card |
| **Project** | An outcome needing 2+ steps | "sort out the car" | Parent card (or title) + first next action as card; remaining steps as checklist |
| **Appointment / hard date** | Bound to a specific time | "dentist Tue 3pm" | Card with due date/time (calendar export later) |
| **Deadline** | Must be done *by* a date | "taxes by Jan 31" | Card with due date; AI proposes a start step |
| **Waiting-for** | The ball is in someone else's court | "still waiting on Priya's review" | **Blocked** card with who + since when |
| **Reminder / check** | A future nudge with no work now | "check if refund landed Friday" | Card with date, marked lightweight |
| **Recurring chore** | Repeats | "water plants", "pay rent" | Card flagged recurring (needs a model decision) |
| **Decision to make** | A choice, not an action | "should I take the Berlin offer?" | Card whose next action is "list pros/cons" or "decide by X" |
| **Question to answer** | Information needed | "what's the visa rule for…" | Card "find out X" or attached to the related card |
| **Someday / maybe** | Wanted but not committed | "learn Rust someday" | **Not on the board.** Parked list, reviewed occasionally |
| **Idea** | Creative seed, no commitment | "app that sorts recipes by fridge" | Ideas/parked list; a one-click "make it a card" |
| **Reference info** | Facts to keep, no action | "gate code is 4411", "Jo's new number" | Note attached to the related card, or a notes store; never a task |
| **Already done** | Completed things mentioned in passing | "finally called mum" | **Done** card (ta-da credit) |
| **Worry / concern** | Anxious thought about an outcome | "I think my manager hates me" | Worry list; the AI offers *one* optional concrete step if one exists |
| **Feeling / vent** | Emotional expression | "so tired of everything" | Acknowledged, kept with the raw dump, never a card |
| **Noise / musing** | Filler, tangents, jokes, stream of consciousness | "lol why do cats do that" | Set aside, recoverable, no comment |
| **Possible distress signal** | Language suggesting crisis or self-harm | — | Not processed as a task. Shows a short, non-alarmist message with crisis resources (policy decision needed) |

One fragment can contain several types ("need to call the bank about the fee, which is stressing me out, and also I paid the gas bill"). The AI must split at the level of clauses, not lines. It must also merge duplicates and near-duplicates, including against cards already on the board.

---

## 6. What to extract per item, ranked by evidence

| Field | Evidence it helps follow-through | Recommendation |
|---|---|---|
| **Concrete next physical action (verb-first title)** | Moderate to strong (McCrea; Masicampo; implementation-intention logic) | **Always** for actionable items |
| **When (date and time) for the chosen few** | Strong: date+time beat date alone (Milkman); d = 0.65 for if-then plans. Diluted when applied to many goals (Dalton & Spiller) | Ask for 1 to 3 "today/this week" items only |
| **Due date / deadline** | Indirect; deadlines drive action but feed the mere-urgency bias | Extract only if stated or clearly implied. Never invent one. Showing "in 12 days" instead of a far-off date may help people start sooner ([Lewis & Oyserman 2015](https://www.psychologicalscience.org/news/releases/framing-time-in-days-not-years-could-spur-action-toward-goals.html); moderate, small samples) |
| **Why it matters** | Moderate: reminding people of payoffs reduced the urgency bias (Zhu et al.) | Short and optional. Keep the user's own words |
| **Who it involves / waiting on** | Folk (GTD), but it is the defining field for Blocked | Extract names. Mark waiting-for items |
| **Effort estimate** | Weak: planning fallacy. Unpacking tasks into parts raised estimates in Kruger & Evans 2004, but replications are mixed ([summary](https://en.wikipedia.org/wiki/Planning_fallacy); secondary only) | Rough buckets, editable. Flag "this is big" and offer to split |
| **Energy / context** (@phone, @errand, low-energy) | Folk; fits Heylighen & Vidal's situated-action argument; untested | Optional tag. Useful for "I'm wiped, what can I do?" filters |
| **Dread / aversiveness** | Moderate: task aversiveness predicts procrastination (Steel) | Optional private flag. Lets the AI suggest smaller first steps |
| **Source span** (link to the raw dump text) | Supports trust (Storm & Stone reliability condition) | **Always.** Store offsets back to the original text |

---

## 7. Risks and how to defuse them

1. **The overwhelm wall.** Choice overload depends on conditions, and meta-analyses disagree. Scheibehenne et al. found a pooled effect near zero ([2010](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf)). Chernev et al. found it significant once moderators were included: task difficulty, preference uncertainty and a goal of minimizing effort ([2015](https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual)). An overloaded person facing a long, unsorted list matches all three.
   - *Defuse it:* results go to a **review tray**, not the board. Group them by type with counts ("14 actions, 3 waiting, 6 parked, 4 just feelings"). Allow bulk accept. Suggest a "today" set of no more than 3, and keep a WIP limit on In progress.
2. **Plan dilution.** Asking for if-then plans on 20 items undermines commitment (Dalton & Spiller).
3. **The urgency trap.** Sorting by due date favours trivial-but-urgent items (Zhu et al.).
   - *Defuse it:* rank by importance plus dates, and show "why."
4. **False closure.** A plan quiets intrusions before any action happens (Masicampo).
   - *Defuse it:* gentle next-step check-ins on stale cards, never guilt.
5. **Worries as tasks, and abstract rumination.** "Fix my anxiety" as a card is useless. A dump that is all "why am I like this" is the maladaptive style (Watkins).
   - *Defuse it:* offer one concrete question, and accept "no."
6. **Trust breakage.** Dropped items, invented deadlines and silent merges all break the reliability condition that makes offloading work.
   - *Defuse it:* show merges, keep the raw dump, and make undo easy.
7. **Emotional and crisis content.** Expressive writing can leave people low, and some dumps will contain distress.
   - *Defuse it:* no therapy-speak, a private raw dump, and a defined crisis path.
8. **Over-claiming.** Zeigarnik, decision fatigue, eat-the-frog and time-blocking statistics are weak or unverified.

---

## 8. Design implications (consolidated)

1. Capture and sorting are separate phases. Capture is free text or voice, with no fields and no limit.
2. Lose nothing. Every clause is routed somewhere recoverable, and each card links to its source span in the kept raw dump.
3. Only actions, projects, dates, waiting-fors and done items reach the board. Everything else is parked.
4. Card titles are verb-first concrete next actions. The outcome is kept as a project or checklist.
5. Waiting-for items go to Blocked. Already-done items go to Done.
6. Ask for date+time or if-then plans on 1 to 3 items only.
7. Results go to a review tray first: grouped, bulk-acceptable, with a "today" slice of no more than 3 and a WIP limit.
8. Never invent dates. Effort estimates are coarse and editable.
9. Worries become one optional concrete step, or get parked. No "stop worrying" cards.
10. Name emotion briefly, keep it private, and define a crisis-language path.
11. Voice is first-class and handles self-corrections.
12. Modes: bedtime 5-minute close-out (capture and park only), 15-minute full sweep, weekly review, and context-switch micro-dumps.
13. Trigger prompts appear only when the user stalls.
14. The tone is non-judgmental, with easy "let go" for stale items.
15. Product copy rests on offloading and planning, not Zeigarnik or willpower.

## Open questions

- Do AI-written next actions give the same "closure" as plans users write themselves (Masicampo's sincerity condition)? This could be tested by comparing edit/confirm rates with later completion rates.
- Where do the non-card stores live (someday, ideas, worries, reference)? The four-column board has no home for them. Adding them changes the product's scope.
- Crisis-language policy for a self-hosted personal tool. Who decides what message and resources appear, and in which locale?
- Privacy. Raw dumps hold intimate content and are sent to the Anthropic API under the user's own key. How long should raw dumps be kept, should they be encrypted at rest, and can a user delete one dump?
- Does seeing a freshly filled board at bedtime cancel out the sleep benefit Scullin found with paper lists? Bedtime mode may need to hide the board.
- Recurring chores need a data-model decision (recurrence) that the current card schema may lack.
- Deduplicating against existing cards, including imported GitHub issues and Phase 3 suggestions: when should the AI merge, link, or ask?
- Success metrics: completion rate of dump-originated cards, stale-card rate, accept/dismiss ratio, and a one-tap "feel lighter?" self-report.

---

## Sources

- Aeon, Faber & Panaccio 2021, Does time management work? A meta-analysis (PLOS ONE): https://ideas.repec.org/a/plo/pone00/0245066.html
- Amabile & Kramer, progress principle (HBS Working Knowledge): https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity
- Barkley 1997, Behavioral inhibition, sustained attention, and executive functions (Psychological Bulletin): https://sciences.ucf.edu/psychology/childrenslearningclinic/wp-content/uploads/sites/24/2013/08/Barkley-1997-Psych-Bulletin.pdf
- Borkovec et al. 1983, Stimulus control applications to the treatment of worry: https://pubmed.ncbi.nlm.nih.gov/6615390/
- Carney & Waters 2006, structured problem-solving and pre-sleep arousal: https://informahealthcare.com/doi/abs/10.1207/s15402010bsm0401_2 ; Carney dissertation: https://repository.lsu.edu/gradschool_dissertations/564
- Chernev, Böckenholt & Goodman 2015, choice overload meta-analysis: https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual
- Cowan 2001, The magical number 4: https://pubmed.ncbi.nlm.nih.gov/11515286/
- Dai, Milkman & Riis 2014, The fresh start effect: https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf
- Dalton & Spiller 2012, Too much of a good thing (JCR): https://ideas.repec.org/a/oup/jconrs/doi10.1086-664500.html
- Di Stefano, Gino, Pisano & Staats, Learning by thinking: https://papers.ssrn.com/abstract=2414478
- Dippel, Brosschot & Verkuil, Effects of worry postponement on daily worry: a meta-analysis: https://aminer.org/pub/648e81c1d68f896efa5fa157/effects-of-worry-postponement-on-daily-worry-a-meta-analysis
- FacileThings, GTD incompletion trigger list (secondary): https://facilethings.com/gtd-dictionary/en/incompletion-trigger-list ; two-minute rule: https://facilethings.com/blog/en/the-two-minute-rule
- Frattaroli 2006, Experimental disclosure and its moderators: https://pubmed.ncbi.nlm.nih.gov/17073523/
- Gawrilow & Gollwitzer 2008, Implementation intentions facilitate response inhibition in children with ADHD: https://www.socmot.uni-konstanz.de/publications/implementation-intentions-facilitate-response-inhibition-adhd-children
- Ghibellini & Meier 2025, Interruption, recall and resumption: a meta-analysis of the Zeigarnik and Ovsiankina effects: https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html
- Gilbert et al. 2022, Outsourcing memory to external tools (intention offloading review): https://discovery.ucl.ac.uk/id/eprint/10151884/1/Gilbert2022_Article_OutsourcingMemoryToExternalToo.pdf
- Gollwitzer & Sheeran 2006, Implementation intentions meta-analysis: https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes
- Hagger et al. 2016, Multilab preregistered replication of ego depletion: https://research-portal.uu.nl/en/publications/a-multilab-preregistered-replication-of-the-ego-depletion-effect/
- Heylighen & Vidal 2008, Getting Things Done: the science behind stress-free productivity: https://web-archive.southampton.ac.uk/cogprints.org/6289/1/Heylighen-Vidal-GTD-Science.pdf
- Hungry-judge effect simulations (JDM 2016): https://dlab.sauder.ubc.ca/sjdm/journal/16/16823/jdm16823.html
- Klein & Boals 2001, Expressive writing can increase working memory capacity: https://pubmed.ncbi.nlm.nih.gov/11561925/
- LaFreniere & Newman 2019, Exposing worry's deceit: https://pure.psu.edu/en/publications/exposing-worrys-deceit-percentage-of-untrue-worries-in-generalize/
- Leroy 2009, Attention residue: https://ideas.repec.org/a/eee/jobhdp/v109y2009i2p168-181.html
- Leroy & Glomb 2018, Tasks interrupted / ready-to-resume plan: https://www.washington.edu/news/2018/01/16/task-interrupted-a-plan-for-returning-helps-you-move-on/
- Lewis & Oyserman 2015, When does the future begin?: https://www.psychologicalscience.org/news/releases/framing-time-in-days-not-years-could-spur-action-toward-goals.html
- Lieberman et al. 2007, Putting feelings into words: https://pubmed.ncbi.nlm.nih.gov/17576282/
- Masicampo & Baumeister 2011, Consider it done!: https://pubmed.ncbi.nlm.nih.gov/21688924/
- McCrea, Liberman, Trope & Sherman 2008, Construal level and procrastination: https://www.psychologicalscience.org/journals/psychological-science/j.1467-9280.2008.02240.x/
- Milkman et al. 2011, Implementation intention prompts and flu vaccination: https://www.nber.org/papers/W17183
- Morehead, Dunlosky & Rawson 2019, replication of "pen is mightier than the keyboard": https://www.doi.org/10.1007/s10648-019-09468-2
- Pennebaker 1997, Writing about emotional experiences as a therapeutic process: https://www.amherst.edu/system/files/media/1253/Pennebaker%20%281997%29.pdf
- Planning fallacy overview incl. Kruger & Evans 2004 (secondary): https://en.wikipedia.org/wiki/Planning_fallacy
- Quote Investigator, "Eat a live frog": https://quoteinvestigator.com/2013/04/03/eat-frog/
- Risko & Gilbert 2016, Cognitive offloading: https://pubmed.ncbi.nlm.nih.gov/27542527/
- Ruan et al. 2016/2017, Speech vs keyboard text entry: https://news.stanford.edu/stories/2016/08/stanford-study-speech-recognition-faster-texting ; https://www.arxiv.org/pdf/1608.07323
- Safren et al. 2010 CBT for adult ADHD (MGH release): https://www.sciencedaily.com/releases/2010/08/100824161434.htm
- Scheibehenne, Greifeneder & Todd 2010, Can there ever be too many options?: https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf
- Scullin et al. 2018, Bedtime writing (to-do vs completed lists): https://pubmed.ncbi.nlm.nih.gov/29058942/ ; Baylor release: https://news.web.baylor.edu/news/story/2018/can-writing-your-dos-help-you-doze-baylor-study-suggests-jotting-down-tasks-can
- Solanto et al. 2010, Meta-cognitive therapy for adult ADHD: https://pubmed.ncbi.nlm.nih.gov/20231319/
- Steel 2007, The nature of procrastination: https://prism.ucalgary.ca/handle/1880/47914
- Storm & Stone 2015, saving-enhanced memory (secondary summary): https://dca.ue.ucsc.edu/dca/winners/2015/665
- Streep 2013, Why your to-do list drives you crazy (Psychology Today): https://www.psychologytoday.com/us/blog/tech-support/201310/why-your-to-do-list-drives-you-crazy
- Syrek et al. 2017, Zeigarnik's sleepless nights: https://pubmed.ncbi.nlm.nih.gov/27101340/
- Time blocking (Wikipedia; statistics unverified): https://en.wikipedia.org/wiki/Timeblocking
- Time perception in ADHD: Zheng et al. 2022 https://link.springer.com/10.1038/s41598-022-05425-2 ; meta-analysis (Southampton) https://eprints.soton.ac.uk/456003 ; adult review https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9962130/
- UW Osher Center, Therapeutic journaling tool (contraindications): https://kb.wisc.edu/osher/150521
- Vohs et al. 2021, Multisite paradigmatic test of ego depletion: https://pubmed.ncbi.nlm.nih.gov/34520296/
- Watkins et al., concreteness training: https://ore.exeter.ac.uk/repository/handle/10871/11163 ; primary-care RCT: https://doi.org/10.1017/s0033291711002480
- Weinshall-Margel & Shapard 2011, Overlooked factors in the analysis of parole decisions: https://pmc.ncbi.nlm.nih.gov/articles/PMC3198355
- Wohl, Pychyl & Bennett 2010, self-forgiveness and procrastination (BPS digest): https://bps.org.uk/research-digest/cure-procrastination-forgive-yourself
- Zhu, Yang & Hsee 2018, The mere urgency effect: https://hub.jhu.edu/2018/05/31/meeting-deadlines-time-management-behaviors
- ADHD practitioner sources (folk): https://tandemcoach.co/coaching-tools/adhd-brain-dump/ ; https://getinflow.io/post/prioritization-and-productivity-strategies-for-adhd
