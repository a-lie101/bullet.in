# Brain dump for ADHD, other conditions, and accessibility

Research for the bullet.in "Brain dump" spec. Written 2026-12-11.

**Evidence labels.** **Strong**: meta-analysis or replicated RCTs. **Moderate**: one RCT, small trials, or peer-reviewed qualitative/HCI studies. **Weak**: clinician observation, coach models, community terms, vendor pages. Reddit blocks this research tool, so community claims come second-hand and are marked as such.

## 1. Summary

The case for brain dumping rests on solid ground. Externalizing tasks offloads working memory, and ADHD reliably impairs working memory and time-based prospective memory. Making a concrete plan for a goal reduces intrusive thoughts about it. The weak link is what happens next. Adults with ADHD use to-do tools as often as anyone else but rate them as less effective. The stated reasons are shame, overdue pressure, setup cost and rigid structure. Starting a task is an emotional problem more than a knowledge problem. So the feature should capture with almost no effort, sort gently, ask for few decisions, show nothing that shames, and treat feelings in the dump as data rather than tickets. Some dumps will contain crisis content. ADHD carries a higher risk of suicidal ideation, so the feature needs a deliberate safety path from day one.

## 2. Why externalizing helps

**Barkley: point of performance (model moderate; wording second-hand).** Barkley's 1997 model frames ADHD as a deficit in behavioural inhibition that impairs working memory and internally guided behaviour. His treatment principle, as summarized by PESI and a 2013 CHADD *Attention* article (Katz), is to put information, time and motivation into the environment where the task happens. I did not open the primary text.
*Implication:* capture is half the job; cards must surface where action happens. A card should be readable in two seconds, next physical action first.

**Working memory and prospective memory (strong / moderate).** A 2013 meta-analysis of 38 studies found working-memory deficits in adult ADHD. In prospective memory (remembering to do things later), time-based tasks are consistently impaired across ages, while event-based tasks look largely spared (Springer 2018 review). In a lab study of 45 unmedicated adults, deficits came mainly from planning.
*Implication:* prefer event cues ("when I open my laptop on Monday", "when the parcel arrives") over clock alarms. The AI can suggest these from the dump's own words.

**Cognitive offloading depends on trust (moderate).** People offload when they believe the outside store beats their own memory (Risko & Gilbert 2016; Gilbert 2022).
*Implication:* save the raw dump before any AI step runs. A failed AI call must never lose the user's words; one lost dump breaks trust in the store.

**Plan-making quiets unfinished goals (moderate, single lab).** Masicampo & Baumeister (2011) found that making a specific plan removed the intrusive thoughts caused by unfulfilled goals. A secondary write-up notes that anxiety did not drop. Scullin et al. (2018; n=57, healthy young adults) found that writing a specific to-do list at bedtime cut time to fall asleep by about 9 minutes compared with journaling about completed tasks.
*Implication:* relief comes from a specific plan, not venting alone. Each card should answer "what's the next step, and when?" An optional "When might you do this?" prompt is supported. Neither study used ADHD samples.

**Popular claims to downgrade.** The Zeigarnik effect (unfinished tasks are remembered better) failed in a 2025 meta-analysis (Ghibellini & Meier). The urge to *resume* tasks (the Ovsiankina effect) held up. Expressive writing works, but the average effect is small (Frattaroli 2006: r = .075 across 146 studies).
*Implication:* don't sell it as therapy; its job is clearing the head and concretizing next actions.

## 3. Why lists fail: initiation, emotion, motivation, time

**Procrastination is mood repair (strong).** Steel's 2007 meta-analysis (691 correlations) found task aversiveness and impulsiveness among the strongest predictors of procrastination. Sirois & Pychyl (2013) frame procrastination as putting short-term mood repair ahead of the goal.
*Implication:* the AI should spot aversive tasks ("ugh, taxes", "dreading", "been avoiding") and make the first step smaller and less emotionally loaded, without moralizing.

**Wall of Awful (weak; coach model, untested).** Brendan Mahan's metaphor says each past failure, criticism or shame tied to a task adds a brick. Unhelpful responses are staring, going around and smashing through. Recommended responses are "climbing it" (name the emotion, start anyway) and "putting a door in it" (change your state first: walk, music, body doubling).
*Implication:* let a card carry a private "why it's heavy" note. Offer a door-shaped first step ("open the email; don't reply yet"). Don't use the Blocked column for emotional stuckness unless the user chooses to. If they do, word it neutrally ("stuck", not "failed").

**Interest-based nervous system (weak; clinical observation).** Dodson's ICNU model says people with ADHD are activated by interest, challenge, novelty and urgency rather than importance. It comes from his clinical practice, not from trials.
*Implication:* optional framing on cards, such as a playful title or a "challenge" version of a step. Never invent fake urgency or deadlines.

**Time perception (strong for timing deficits, mixed for adults).** A 2021 meta-analysis of 55 studies found broad timing deficits in ADHD. An adult-focused review (Mette 2023) found few studies and mixed results. "Time blindness" is a popular label, not a research construct.
*Implication:* show time estimates as ranges with buffers, never as precise promises. Show elapsed time ("added 3 weeks ago") neutrally, not as a red overdue count.

**Hyperfocus (moderate; self-report).** Adults with more ADHD symptoms report more hyperfocus (Hupfeld et al. 2019; the questionnaire is criticized as anecdote-derived).
*Implication:* dumps come in bursts, often late at night. Keep capture instant, and let review wait.

**Emotional dysregulation (strong) vs. rejection sensitive dysphoria (weak).** Emotion dysregulation is common in ADHD across the lifespan and drives a lot of impairment (Shaw et al. 2014, *Am J Psychiatry*). RSD is a Dodson clinical concept, is not in the DSM, and has a thin research base. Adults with ADHD describe repeated criticism eroding their self-worth (Beaton, Sirois & Milne 2022, qualitative).
*Implication:* copy must never scold, grade or compare. AI text should avoid "you should have" and "still haven't". A feature that reads like criticism will be abandoned.

**Shame and moral neutrality (weak but widely endorsed).** KC Davis's line that "care tasks are morally neutral" is a core community framing.
*Implication:* neutral language ("Do laundry") beats evaluative language ("finally deal with the disgusting laundry").

**"Object permanence" and "doom piles" (community terms).** "Out of sight, out of mind" is a metaphor for working-memory and attention problems, not Piaget's concept. "DOOM" (Didn't Organize, Only Moved) is a community backronym from TikTok and ADDitude.
*Implication:* (a) items buried in a backlog effectively stop existing, so the board must surface a small "today" set; (b) dumps will be doom piles in text form. Mixed categories in one sentence are normal input, not an error.

## 4. What clinicians and coaches recommend

| Practice | Source and strength | Implication |
|---|---|---|
| One calendar plus one task-list system; break overwhelming tasks into steps; write distractions down instead of acting on them | Safren et al. 2010, *JAMA* RCT (n=86), CBT for medicated adults: response 53% vs 23% (moderate–strong). Solanto et al. 2010 meta-cognitive therapy RCT (n=88) on time management and planning (moderate) | The dump is the "write the distraction down" move. bullet.in should be the single list, not one more silo. Always offer step breakdown. |
| Master list, then a short daily list of 1–3 items, worded as concrete actions | CHADD guidance (weak/expert) | Two tiers: the dump creates a backlog; the user picks at most ~3 for To do. Titles start with a verb ("Email Sam re: lease", not "lease"). |
| If-then plans | Gollwitzer & Sheeran 2006 meta-analysis, d = .65 over 94 tests (strong in general). ADHD child studies by Gawrilow et al. are small and from one lab (moderate) | Optional "When… I will…" field, filled in from the dump when the user already said when. |
| Activity scheduling in tiny, valued steps | Behavioral activation meta-analyses: g = 0.83 vs inactive controls, low study quality (Stein et al. 2021) (moderate–strong) | Low-energy mode: one tiny, valued action, framed as enough. |
| Limit choices | Choice-overload meta-analysis: mean effect about zero (Scheibehenne 2010) | Fewer decisions at once still helps, but justify it by decision load, not "choice overload" science. |
| Body doubling | No controlled adult ADHD trials; some nulls (arXiv 2509.12153) (weak) | At most a later optional feature. |
| Celebrate progress | Amabile & Kramer, ~12,000 diary entries; setbacks weigh 2–3× more than progress (moderate, non-clinical) | Quiet acknowledgement in Done. No breakable streaks. |

## 5. What ADHD users say helps and hurts

- **Tools feel less effective, though use is similar.** Adults with ADHD rate calendars, to-do lists and reminders as less effective than non-ADHD users do (Desrochers et al., ASSETS 2019; I read only the abstract and later citations).
- **Planning can cause anxiety, and tool upkeep becomes procrastination.** Chen et al. (CSCW 2026; 22 interviews, 20 speed-dating participants): "I sometimes spend more time organizing the to-do app than doing the task." Others found apps too complicated to set up. Red overdue markers discouraged; a softer "mild haze" comforted. Participants disliked pattern-based nudges (surveillance) and a mandatory emotional check-in (friction). They valued flexible plans, gentle streaks, and support that doesn't judge.
- **Users want control of AI breakdowns.** Zhu et al. (CHI 2026; 20 students with ADHD, 5 experts) found students wanted to stay in charge of decomposition. Experts warned against cognitive outsourcing and dependence, and recommended editable priorities, interest-first sequencing, time buffers, a few subtasks at a time, and no punishment-based feedback.
- **Privacy and no nagging.** In a small survey (Deshmukh 2025, n=25), 77% rated privacy very important or mandatory. Participants called apps "guilt-inducing" and favoured soft, scheduled check-ins.
- **Abandonment is the default.** In an ADHD app feasibility study (Knouse et al. 2022), 240 people enrolled and 95 completed the 7-week assessment. Blogs and app pages describe a "red backlog, then shame, then delete" cycle (second-hand).
- **The market has converged here.** Goblin Tools' "Compiler" turns brain dumps into tasks for neurodivergent users. Tiimo, a visual AI planner for ADHD, was Apple's 2025 iPhone App of the Year. Todoist "Ramble" (generally available January 2026) turns spoken rambles into tasks and accepts spoken corrections ("Actually, make that Thursday").

*Implications:* zero setup; no overdue red or streaks; editable, dismissable AI proposals (the Phase 3 pattern); undo everywhere; voice with spoken corrections; a local-first privacy story.

## 6. Other conditions and accessibility

**Autism.** Autistic inertia (difficulty starting, stopping and switching) worsens with stress and is eased by prompting and scaffolding (Buckle et al. 2021; 32 adults; moderate). Monotropism is influential but lightly tested. Home Office posters: plain English, bullets, descriptive buttons, no idioms, no clutter. Autistic workers liked GPT-4's direct, bulleted answers (Jang & Begel, CHI 2024; n=11); a job coach flagged ungrounded assumptions.
*Implications:* the same steps every time; literal labels ("Add 5 cards to To do"); no surprise auto-moves; playful copy and animation can be switched off; literal AI text.

**Anxiety.** Worry postponement (writing worries down for a scheduled "worry time") reduces worry in GAD in small, heterogeneous RCTs (Krzikalla et al. 2024; moderate).
*Implications:* separate "worries" (not actionable) from tasks and keep them in a private parking lot, not on the board. Preview every change before it happens. Keep undo visible. Use reassuring, specific microcopy ("Nothing is added until you say so").

**Depression.** Major depression is reliably linked to executive-function impairment (Snyder 2013; effect sizes 0.32–0.97; strong). Behavioral activation supports tiny, valued activities.
*Implications:* a low-energy mode that proposes one smallest step, hides the backlog, and treats "rest" as a legitimate card. In this mode, never show totals of undone items.

**Dyslexia and dysgraphia.** Speech-to-text evidence is mixed and mostly from children; dyslexic adults informally report preferring to separate generating ideas from editing. British Dyslexia Association guidance (second-hand): sans-serif text, 12–14 pt, 1.5 line spacing, off-white background, no italics.
*Implications:* tolerate misspellings, missing punctuation, run-ons, phonetic spelling and mixed languages. Never "correct" the raw dump in place. Keep titles short and plain. Offer read-aloud.

**Long COVID, TBI, burnout.** INCOG 2.0 (2023) recommends external memory aids after brain injury, with electronic reminders preferred for severe impairment (level A). Long COVID guidance (Oxford; Leeds LOCOMOTION) stresses pacing, counting cognitive effort as energy, and treating brain fog as a stop signal. Spoon theory (Miserandino 2003) is the community's energy metaphor.
*Implications:* optional effort tags (low / medium / high energy); energy-based "today" caps; short sessions; no sustained reading.

**Cognitive accessibility standards.** W3C COGA objectives include: don't rely on memory, avoid distraction, help users avoid and correct mistakes, use clear content, and support personalization. WCAG 3.1.5 (AAA) targets lower-secondary reading level.
*Implication:* write all AI-generated and UI text at about that level, and test it.

**Voice transcription can invent content.** Whisper hallucinated in about 1% of transcriptions in mid-2023. About 38% of those hallucinations contained harmful content such as violence, and they were more common for speakers with long pauses, as in aphasia (Koenecke et al., FAccT 2024; rates have since dropped).
*Implications:* show the transcript before parsing. Keep the audio-to-text step separate from the AI step. Never act on a crisis or abuse signal from voice input without gentle, non-assumptive wording ("If any of this is about you…").

## 7. Safety: distress, self-harm, abuse, crises

**Risk is real in this population.** A meta-analysis found ADHD associated with suicidal ideation (OR 3.53) and attempts (OR 2.37) (Septier et al. 2019; all ages; association, not causation). A dump is unfiltered by design, so distress will appear.

**LLMs alone are not a reliable safety layer.** In McBain et al. (2025), chatbots handled very-low- and very-high-risk suicide questions appropriately but were inconsistent at intermediate risk. The models tested were from late 2024. Separately, hyperbole ("this deadline is killing me") is a known source of false positives (Qadir et al., JMIR Mental Health 2026).

**Published guidance.** Samaritans (for tech companies): short, plain, kind, non-judgemental messages; no assumptions; encourage reaching out; state what the service can and cannot do; no therapeutic support unless trained. APA advisory (Nov 2025): not a substitute for care; crisis capability is "limited and unpredictable"; prevent unhealthy dependence; safe-by-default privacy. California SB 243 requires *companion chatbots* to publish a crisis-referral protocol. bullet.in is probably not one (not a legal opinion), but it is a sensible benchmark. JED: no lethal-means information, no monetizing emotional data.

**Design for bullet.in:**
1. **Classify each fragment, not the whole dump.** Every fragment gets a type: task, idea, worry, feeling, or wellbeing concern. Feelings and worries never become cards by default.
2. **Calm, proportional response.** On possible self-harm, suicidal intent, or a current abuse or medical emergency, show a short inline note above the results ("It sounds like a lot is going on. If you're thinking about hurting yourself, you can reach someone now:") with local resources. Still process the rest of the dump. No blocking, lecturing or modals. One tap dismisses it ("I'm OK / figure of speech"), with no follow-up.
3. **Make resources configurable.** Self-hosters set their country. The default is findahelpline.com (ThroughLine; 1,300+ helplines in 130+ countries, with an API whose pricing I couldn't confirm), plus 988 for US instances.
4. **Never** auto-contact anyone, store a "risk score", send flags to analytics, or offer counselling. Publish the protocol in the docs.
5. **Medical and legal items can be cards with neutral titles** ("Call GP about chest pain"). An acute emergency gets the emergency number, not a card. The AI never adds medical or legal advice to card text.
6. **Abuse safety.** NNEDV notes that survivors are a large share of any product's users. Offer user-chosen "private" cards (blurred titles) and avoid sensitive details in titles shown on a board that might be visible on a shared screen.
7. **Privacy.** Mozilla rated most mental-health apps poorly on privacy. Brain dumps are health-adjacent data. Keep them in the self-hosted database. Send only the dump text to the model. Let users delete dumps and choose auto-purge for the raw text. Anthropic's docs say retained API data isn't used for training without permission, and flagged content may be kept up to 2 years. Link to the current retention policy rather than paraphrasing it.

## 8. Design principles (evidence → feature)

1. **Capture first, save always**: raw text or audio stored before the AI runs (offloading needs trust).
2. **One box, no required fields** (setup cost is a top complaint).
3. **Accept anything**: typos, run-ons, rants, half-thoughts, venting. "Nothing to add, and that's fine" is a valid result.
4. **Typed output**: task, idea, worry, feeling, safety signal (worry postponement; Samaritans).
5. **Propose, don't impose**: editable accept/dismiss list, as in Phase 3 (Zhu 2026; Chen 2026).
6. **Verb-first titles plus an optional tiny first step** (CHADD; Safren CBT).
7. **Small today set**: at most ~3 to To do; the rest to a backlog (CHADD; working memory).
8. **No shame mechanics**: no overdue red, no streaks, neutral ageing (Chen 2026; KC Davis).
9. **No invented dates; time as ranges; event cues over alarms** (time perception; prospective memory).
10. **Predictable, literal, calm, plain-language UI** (COGA; WCAG 3.1.5; Home Office).
11. **Energy-aware**: effort tags and a low-energy mode (behavioral activation; pacing).
12. **Voice with transcript review and spoken corrections** (Careless Whisper; Ramble).
13. **Built-in safety path** (section 7).
14. **Anti-dependency**: the AI suggests, the user decides (Zhu 2026 experts).

## 9. Open questions

- Does AI sorting raise follow-through for ADHD users, or just make tidier lists? No trial exists; track dump-cards that reach Done.
- What's the right default cap for "today": 1, 3, or set by the user?
- Should worries and feelings be stored at all, or discarded after the session by default?
- How should a crisis note be worded for a single-user, self-hosted tool where the "operator" is the user? This needs clinician review.
- Should "Blocked" be split into external blockers and "feels heavy"?
- Voice: use the browser's speech recognition (privacy varies by browser) or a self-hosted model?

## Sources

- Barkley 1997, *Psychological Bulletin* model: https://pubmed.ncbi.nlm.nih.gov/9276836/
- PESI summary of Barkley's school rules: https://www.pesi.com/blogs/10-rules-for-managing-adhd-in-school/
- Katz 2013, CHADD *Attention*, "Interventions at the Point of Performance": https://chadd.org/attention-article/interventions-at-the-point-of-performance/
- Adult ADHD working memory meta-analysis: https://pubmed.ncbi.nlm.nih.gov/23688211/
- Prospective memory in ADHD (2018): https://link.springer.com/article/10.1007/s12402-018-0273-x
- Complex prospective memory in adult ADHD: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3590133/
- Risko & Gilbert 2016, Cognitive Offloading: https://pubmed.ncbi.nlm.nih.gov/27542527/
- Gilbert 2022, Intention offloading: https://discovery.ucl.ac.uk/id/eprint/10151884/1/Gilbert2022_Article_OutsourcingMemoryToExternalToo.pdf
- Masicampo & Baumeister 2011: https://pubmed.ncbi.nlm.nih.gov/21688924/
- Psychology Today on plan-making and anxiety: https://www.psychologytoday.com/us/blog/tech-support/201310/why-your-to-do-list-drives-you-crazy
- Scullin et al. 2018: https://pubmed.ncbi.nlm.nih.gov/29058942/ ; https://news.web.baylor.edu/news/story/2018/can-writing-your-dos-help-you-doze-baylor-study-suggests-jotting-down-tasks-can
- Ghibellini & Meier 2025, Zeigarnik meta-analysis: https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html
- Frattaroli 2006: https://www.gwern.net/doc/psychology/2006-frattaroli.pdf
- Steel 2007: https://prism.ucalgary.ca/handle/1880/47914
- Sirois & Pychyl 2013: https://eprints.whiterose.ac.uk/91793
- Wall of Awful summaries: https://lifeskillsadvocate.com/blog/wall-of-awful/ ; https://chadd.org/adhd-in-the-news/getting-started-on-inexplicably-tough-tasks/
- Dodson ICNU (clinical-practice caveat): https://neurodivergentinsights.com/interest-based-nervous-system/ ; https://psychologytoday.com/ie/blog/empowered-with-adhd/202408/this-concept-transformed-my-life-with-adhd
- Time perception: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9962130/ ; https://pmc.ncbi.nlm.nih.gov/articles/PMC8293837
- Hupfeld et al. 2019: https://pubmed.ncbi.nlm.nih.gov/30267329/
- Shaw et al. 2014: https://pubmed.ncbi.nlm.nih.gov/24480998/
- RSD evidence status: https://www.simplypsychology.org/rejection-sensitivity-dysphoria-adhd.html
- Beaton, Sirois & Milne 2022: https://eprints.whiterose.ac.uk/183986/1/journal.pone.0263366.pdf
- KC Davis: https://slate.com/technology/2022/04/kc-davis-interview-struggle-care.html
- Object permanence as metaphor: https://www.simplypsychology.org/object-permanence-and-adhd.html
- Doom piles: https://www.psychologytoday.com/us/blog/mythbusting-adhd/202306/is-your-adhd-making-you-a-doom-piler ; https://www.additudemag.com/doom-piling-adhd-sign-clutter/
- Safren et al. 2010: https://pmc.ncbi.nlm.nih.gov/articles/PMC3641654
- Solanto et al. 2010: https://pubmed.ncbi.nlm.nih.gov/20231319/
- CHADD to-do lists: https://chadd.org/for-adults/time-management-and-adhd ; https://chadd.org/adhd-weekly/theres-art-to-creating-a-to-do-list/ ; https://chadd.org/attention-article/choose-the-right-apps/
- Gollwitzer & Sheeran 2006: https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes
- Gawrilow et al. 2011: https://www.socmot.uni-konstanz.de/sites/default/files/Gawrilow_Gollwitzer_Oettingen_Executive_Function_JSCP_2011.pdf
- Behavioral activation: https://pubmed.ncbi.nlm.nih.gov/32138802/ ; https://pubmed.ncbi.nlm.nih.gov/24936656/
- Scheibehenne et al. 2010: https://ideas.repec.org/a/oup/jconrs/v37y2010i3p409-425.html
- Body doubling: https://arxiv.org/html/2509.12153v1
- Amabile & Kramer: https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity
- Desrochers et al. 2019: https://commons.clarku.edu/faculty_computer_sciences/15
- Chen, Meng & Nie, CSCW 2026: https://arxiv.org/html/2603.17258v1
- Zhu, Yu & Luo, CHI 2026: https://arxiv.org/html/2602.09381v1
- Deshmukh 2025: https://arxiv.org/html/2507.06864v1
- Knouse et al. 2022: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9931323/
- Overdue-guilt pattern (vendor/blog, second-hand): https://www.getinflow.io/post/best-alternatives-todoist-adhd
- Goblin Tools: https://goblin.tools/About ; https://play.google.com/store/apps/details?id=com.goblintools
- Tiimo, App of the Year 2025: https://apple.com/newsroom/2025/12/apple-unveils-the-winners-of-the-2025-app-store-awards
- Todoist Ramble: https://techcrunch.com/2026/01/21/todoists-app-now-lets-you-add-tasks-to-your-to-do-list-by-speaking-to-its-ai/
- Buckle et al. 2021, autistic inertia: https://pmc.ncbi.nlm.nih.gov/articles/PMC8314008
- Monotropism: https://pubmed.ncbi.nlm.nih.gov/15857859/ ; https://www.autism.org.uk/learn/knowledge-hub/professional-practice/what-is-monotropism
- Home Office autism poster: https://accessibility.blog.gov.uk/2016/09/02/dos-and-donts-on-designing-for-accessibility/
- Jang & Begel, CHI 2024: https://arxiv.org/html/2403.03297v2
- Worry postponement RCT: https://pubmed.ncbi.nlm.nih.gov/39119056/
- Snyder 2013: https://pmc.ncbi.nlm.nih.gov/articles/PMC3436964
- Speech-to-text and dyslexia: https://publications.ici.umn.edu/nceo/accommodations-toolkit/speech-to-text-research
- Dyslexia style guidance (second-hand BDA figures): https://dyslexiascotland.org.uk/dyslexia-friendly-typed-formats ; https://smashingmagazine.com/2021/11/dyslexia-friendly-mode-website
- INCOG 2.0 Memory: https://pubmed.ncbi.nlm.nih.gov/36594861/
- Long COVID pacing: https://hexi.ox.ac.uk/Long-Covid-In-Adults/Managing-Long-Covid-day-to-day ; https://locomotion.leeds.ac.uk/wp-content/uploads/sites/74/2024/03/Long-COVID-Managing-Cognitive-Changes-LOCOMOTION-V1.0-01-03-2024.pdf
- Spoon theory: https://wikipedia.com/wiki/Spoon_theory
- W3C COGA: https://www.w3.org/TR/coga-usable
- WCAG 3.1.5: https://www.w3.org/WAI/WCAG21/Understanding/reading-level
- Koenecke et al. 2024, Careless Whisper: https://arxiv.org/abs/2402.08021
- Septier et al. 2019: https://eprints.soton.ac.uk/431399
- McBain et al. 2025 (RAND): https://www.rand.org/news/press/2025/08/ai-chatbots-inconsistent-in-answering-questions-about.html
- Qadir et al. 2026, hyperbole: https://mental.jmir.org/2026/1/e76051/PDF
- Samaritans, communicating with users in distress: https://samaritans.org/about-samaritans/research-policy/internet-suicide/guidelines-tech-industry/communicating-with-users
- APA health advisory, Nov 2025: https://www.eurekalert.org/news-releases/1105801 ; https://apa.org/topics/artificial-intelligence-machine-learning/health-advisory-chatbots-wellness-apps
- California SB 243: https://fpf.org/blog/understanding-the-new-wave-of-chatbot-legislation-california-sb-243-and-beyond/
- JED open letter: https://jedfoundation.org/open-letter-to-the-ai-and-technology-industry/
- Find A Helpline / ThroughLine: https://findahelpline.com ; https://developer.throughlinecare.com
- Mozilla *Privacy Not Included, mental-health apps: https://www.mozillafoundation.org/en/privacynotincluded/articles/top-mental-health-and-prayer-apps-fail-spectacularly-at-privacy-security/
- NNEDV Safety Net: https://www.techsafety.org/for-technologists ; https://techsafety.org/blog/2017/8/30/so-you-wanna-build-an-app-safety-first
- Anthropic API data retention: https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention
