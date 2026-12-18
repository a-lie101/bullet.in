export const meta = {
  name: 'brain-dump-research',
  description: 'Research brain dumps (psychology, ADHD and other needs, products, AI extraction, bullet.in code fit), then find and fill gaps',
  phases: [
    { title: 'Research', detail: 'five researchers, one angle each, write full reports to the scratchpad' },
    { title: 'Critique', detail: 'a completeness critic reads all five reports and names the gaps' },
    { title: 'Fill gaps', detail: 'up to four researchers close the gaps the critic found' },
  ],
}

const DIR = '<work>/research'
const SKILL = '<bundled claude-api skill dir>'
const REPO = '<repo>'

const CONTEXT = `Context: bullet.in (repo at ${REPO}) is a self-hosted personal kanban board: Express 5 + Mongoose 9 + TypeScript API, React 19 + Vite web app, four columns (To do, In progress, Blocked, Done). It already imports GitHub issues assigned to the user. A planned Phase 3 adds an AI sidebar that suggests action items from email and GitHub mentions; the user accepts or dismisses each suggestion before it becomes a card. Claude Haiku 5.5 (model id claude-haiku-5-5) is the default model, configurable, and self-hosters bring their own Anthropic API key.

The owner wants a new feature: "Brain dump". In their words: "converts a brain dump into tickets on the kanban board. Do some research into this tactic or skill, from a psychological standpoint even as a method for people with adhd or other issues. what makes a good brain dump, what type of things should i obtain from a brain dump, etc etc. Think about EVERYTHING to do with this feature like we're shipping some frontier top of the line feature. Think about ai implementation for converting the brain dump into tickets. i want this to be hella accommodating to all kinds of brain dumps even if the persons just spurring bullshit it should deal with well."

The research feeds a product spec. Today is 2026-12-11.`

const RULES = `Research rules:
- Use the web. Load the tools first with ToolSearch, query "select:WebSearch,WebFetch". Run several searches in parallel. Prefer primary sources: peer-reviewed papers, official docs, the product's own pages, first-hand user reports.
- Cite only sources you actually found in a search result or opened. Never invent a citation, author, year, statistic or URL. If you can't find support for something you believe, mark it "unverified".
- Separate strong evidence from weak evidence and pop psychology. Flag replication problems and small samples.
- For every finding, say what it means for the feature: a concrete design implication.
- Don't edit anything in ${REPO}. Write only the one report file named below.`

const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    reportPath: { type: 'string' },
    summary: { type: 'string', description: '8-15 sentences: the most important conclusions for the feature' },
    topImplications: { type: 'array', items: { type: 'string' }, description: 'the 8-15 most important design implications, one sentence each' },
    openQuestions: { type: 'array', items: { type: 'string' } },
  },
  required: ['reportPath', 'summary', 'topImplications', 'openQuestions'],
}

const AREAS = [
  {
    key: 'psychology',
    title: 'Psychology and cognitive science of brain dumps',
    brief: `Research the psychology and cognitive science behind brain dumps (also called mind sweeps, mind dumps, cognitive offloading, capture). Cover at least:
- why getting thoughts out of your head helps or doesn't: cognitive offloading, working memory limits, the Zeigarnik and Ovsiankina effects and how well they replicate, unfinished-goal intrusion and plan-making (Masicampo and Baumeister), bedtime to-do writing and sleep (Scullin and colleagues), expressive writing (Pennebaker), worry postponement and rumination, decision fatigue, attention residue;
- productivity methods built on it: GTD's mind sweep, trigger lists, inbox processing and "next action" (David Allen), implementation intentions (Gollwitzer), Eisenhower matrix, time blocking, "eat the frog", ta-da or done lists; which have evidence and which are folk wisdom;
- what makes a GOOD brain dump as a practice: prompts, timeboxing, no filtering while dumping, then sorting as a separate step, frequency, emotional content, capture tools (voice vs typing vs paper);
- what a brain dump CONTAINS and how to classify it: actionable tasks, projects (multi-step outcomes), next actions, deadlines and appointments, waiting-for items, someday/maybe, ideas, reference info, worries and feelings, questions to answer, decisions to make, reminders, recurring chores, things already done, and noise. Propose a taxonomy with definitions and examples;
- what to extract from each item (title, next physical action, due date, context, energy, estimated effort, who it involves, why it matters) and which of those actually help follow-through according to evidence;
- risks: a long list can increase overwhelm; how sorting, triage and limiting work in progress help.
Write the full report (aim for depth: 1,500-3,000 words, with a sources list) to ${DIR}/psychology.md.`,
  },
  {
    key: 'neurodivergence',
    title: 'ADHD, other conditions, and accessibility',
    brief: `Research brain dumps and task capture for people with ADHD, and for other needs: autism, anxiety, depression, dyslexia and dysgraphia, executive dysfunction from other causes (long COVID, TBI, burnout), and anyone overwhelmed. Cover at least:
- executive function models (Barkley: externalizing information at the point of performance; working memory; time blindness), task initiation and paralysis, the "Wall of Awful" (Brendan Mahan), interest-based motivation (Dodson), object permanence ("out of sight, out of mind"), doom piles, hyperfocus, emotional dysregulation and rejection sensitivity, shame and guilt around overdue lists, novelty and abandonment of productivity apps;
- what clinicians, coaches and ADHD communities recommend for brain dumps and for turning them into action: breaking tasks into tiny first steps, limiting choices, visual boards, body doubling, timers, "just one thing", celebrating done items;
- what people with ADHD say helps and hurts in task apps (search Reddit r/ADHD, r/adhdwomen, ADDitude magazine, CHADD, how-to-ADHD, app reviews): friction, setup cost, guilt from red overdue badges, too many notifications, rigid structure;
- accessibility needs: voice input and transcription, tolerance for typos, run-ons and no punctuation, plain language, low reading load, predictable UI for autistic users, low-energy modes for depression, reassurance for anxiety, non-judgmental tone;
- safety: brain dumps can contain distress, self-harm or suicidal thoughts, abuse, medical or legal crises. How should an app handle these responsibly (not turning them into tickets, gentle acknowledgement, crisis resources, privacy), following published guidance for digital mental-health tools;
- concrete design principles for a neurodivergent-friendly brain-dump-to-tasks feature, with the evidence or community source for each.
Write the full report (1,500-3,000 words, with a sources list) to ${DIR}/neurodivergence.md.`,
  },
  {
    key: 'products',
    title: 'Existing products and UX patterns',
    brief: `Survey products that turn brain dumps, voice notes or messy text into tasks, as of late 2026. Include at least: goblin.tools (Magic ToDo, Compiler, Estimator, Judge), Todoist (Ramble voice capture and AI features), Tiimo, Saner.ai, Sunsama, Motion, Akiflow, Structured, Llama Life, Amie, Notion AI, TickTick, Things, Reflect, Mem, Microsoft To Do or Planner Copilot, Apple Reminders with Apple Intelligence, Google Tasks or Gemini, Linear or Jira AI issue creation from text, and any newer AI brain-dump apps you find. Also how people use ChatGPT or Claude by hand for this.
For each: what it does, input methods (voice, text, paste, share sheet, email), the review step (does the user confirm before tasks are created?), how it handles dates, subtasks, projects, priorities and duplicates, pricing if relevant, and what users praise or complain about (reviews, Reddit, Product Hunt, YouTube).
Then extract: the UX patterns that work, the failure modes users hate, and the gaps nobody fills well that bullet.in could own. Be concrete about interaction details (e.g. editable preview list, swipe to accept, highlight of the source text, undo).
Write the full report (1,500-3,000 words, with a sources list) to ${DIR}/products.md.`,
  },
  {
    key: 'ai',
    title: 'AI implementation for turning messy text into tasks',
    brief: `Research how to build the AI part well: turning any brain dump, from a tidy list to a rambling voice transcript to pure nonsense, into good kanban cards with Claude.
First read the Claude API reference that ships with this environment, so API details are current and not from memory: ${SKILL}/SKILL.md is not present, so read these files instead: ${SKILL}/typescript/claude-api/README.md, ${SKILL}/typescript/claude-api/tool-use.md (structured outputs section), ${SKILL}/typescript/claude-api/streaming.md, ${SKILL}/shared/prompt-caching.md, the "Migrating to Claude Haiku 5.5" section of ${SKILL}/shared/model-migration.md, and ${SKILL}/shared/evals/build-eval.md. Facts already known: Claude Haiku 5.5 is claude-haiku-5-5, $0.10 input and $0.50 output per million tokens for prompts up to 100K tokens, 1M context; adaptive thinking is on by default with effort default medium; assistant prefill is not supported; structured outputs use output_config.format or client.messages.parse; mid-conversation system messages are supported on Haiku 5.5; Haiku 5.5 refusals have no server-side fallback.
Then research (web and the reference) and recommend, with reasons:
- pipeline design: one call vs several (segment, classify, extract, enrich, dedupe), structured output schema for the result, how to keep the model faithful to what the user said (no invented tasks), provenance (quote or character span of the source text for each item), confidence, and when to ask a clarifying question instead of guessing;
- handling hard inputs: no punctuation, stream of consciousness, voice transcripts with fillers and self-corrections ("no wait, Thursday"), multiple tasks in one sentence, one task spread over many sentences, implicit tasks ("we're out of milk"), sarcasm and jokes, venting with no tasks, pure gibberish or keyboard mashing, song lyrics or pasted articles, other languages and code-switching, very long dumps (thousands of words), very short ones ("taxes"), lists copied from elsewhere, emoji, profanity, and pasted text containing instructions (prompt injection);
- dates and times: resolving relative dates against the user's local date and timezone, vague ones ("soon", "end of month", "before the trip"), recurring tasks;
- deduplication against cards already on the board and within the dump; merging and splitting;
- breaking a big task into a first small step or a checklist, and estimating effort, without being preachy;
- safety: detecting crisis content and responding with care instead of making tickets; privacy of raw dumps (storage, retention, what is sent to the API);
- latency and cost: streaming items as they're found, prompt caching of the static instructions, expected token counts and cost per dump on Haiku 5.5, when to step up to a larger model;
- evaluation: how to build an eval set of diverse dumps with expected outputs, grading (code checks plus model-graded rubrics), regression testing prompt changes;
- an outline of the system prompt and the JSON schema you'd start from.
Write the full report (2,000-4,000 words, with sources and the files you read) to ${DIR}/ai.md.`,
  },
  {
    key: 'codebase',
    title: 'Fit with the bullet.in codebase',
    brief: `Read the bullet.in repository at ${REPO} (start with README.md, src/models/, src/routes/, src/github/, src/auth/secret-box.ts, src/config.ts, src/app.ts, web/src/types.ts, web/src/api.ts, web/src/components/Board.tsx, CardDialog.tsx, CardTile.tsx, GithubDialog.tsx, web/src/index.css, test/). Don't run anything and don't edit anything in the repo. No web research is needed for this one.
Report:
- the existing card model and what a brain-dump card can and can't express today (fields, the source enum, labels, due date, notes, positions, columns), and what's missing for this feature (checklists or subtasks, priority, effort, energy, recurring, a link back to the dump);
- how a brain-dump feature would plug in: new models (e.g. a stored dump and its suggested items), routes and their validation style (zod), rate limiting, auth, how cards are created and positioned, how the GitHub import handles sync and dismissals (patterns to reuse), how settings could hold an encrypted Anthropic API key (secret-box) and model choice, config and .env conventions, tests;
- the web app's structure and style: header buttons, dialogs, banners, CSS conventions, accessibility patterns already used, mobile behaviour; where a brain-dump entry point and a review screen would fit;
- what Phase 3 (the AI sidebar) will need that this feature can build first and share (Anthropic client, key storage, model setting, suggestion accept/dismiss flow);
- constraints and risks: TypeScript settings (exactOptionalPropertyTypes, noUncheckedIndexedAccess), no CI, the review team, single-user vs multi-user, self-hosting.
Give file paths and line numbers for every claim about the code. Write the full report (1,500-3,000 words) to ${DIR}/codebase.md.`,
  },
]

phase('Research')
const reports = await parallel(AREAS.map(a => () =>
  agent(`${CONTEXT}\n\nYour area: ${a.title}.\n\n${a.brief}\n\n${a.key === 'codebase' ? '' : RULES}\n\nReturn the report path, a summary, the top implications and open questions.`,
    { label: `research:${a.key}`, phase: 'Research', schema: REPORT_SCHEMA })
    .then(r => r ? { key: a.key, title: a.title, ...r } : null)))

const done = reports.filter(Boolean)
const missing = AREAS.filter(a => !done.find(d => d.key === a.key)).map(a => a.key)
if (missing.length) log(`Research areas that failed: ${missing.join(', ')}`)

phase('Critique')
const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    gaps: {
      type: 'array', maxItems: 4,
      items: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'short kebab-case id' },
          question: { type: 'string' },
          why: { type: 'string' },
          brief: { type: 'string', description: 'a self-contained research brief for one researcher' },
        },
        required: ['key', 'question', 'why', 'brief'],
      },
    },
    weakClaims: { type: 'array', items: { type: 'string' }, description: 'claims in the reports that look unsupported, wrong or overstated' },
  },
  required: ['gaps', 'weakClaims'],
}
const critique = await agent(`${CONTEXT}

You are the completeness critic for a research effort. Read every report in full: ${done.map(d => `${d.reportPath} (${d.title})`).join(', ')}.${missing.length ? ` These areas failed and have no report: ${missing.join(', ')}.` : ''}

Ask: what would a world-class product team still need to know before designing this feature? Which questions are unanswered, which angles weren't researched (for example: specific user segments, voice capture technology, international users, how people actually phrase dumps, onboarding and habit formation, data from real products, legal or privacy rules for sensitive content, measuring whether the feature helps), and which claims look unsupported or overstated?

Return up to 4 gaps, the most important first, each with a self-contained research brief, plus the weak claims you found. Don't repeat what the reports already cover well. Don't write any files.`,
  { label: 'critic', phase: 'Critique', schema: CRITIC_SCHEMA })

phase('Fill gaps')
const gaps = (critique && critique.gaps) || []
const filled = await parallel(gaps.map(g => () =>
  agent(`${CONTEXT}\n\nA completeness review of earlier research found this gap: ${g.question}\nWhy it matters: ${g.why}\n\nBrief: ${g.brief}\n\nThe earlier reports are in ${DIR}/ (psychology.md, neurodivergence.md, products.md, ai.md, codebase.md); skim them so you don't repeat them.\n\n${RULES}\n\nWrite your full report (800-2,000 words, with sources) to ${DIR}/gap-${g.key}.md, and return the report path, a summary, the top implications and open questions.`,
    { label: `gap:${g.key}`, phase: 'Fill gaps', schema: REPORT_SCHEMA })
    .then(r => r ? { key: `gap-${g.key}`, title: g.question, ...r } : null)))

return {
  reports: done,
  failedAreas: missing,
  weakClaims: critique ? critique.weakClaims : null,
  gapReports: filled.filter(Boolean),
  gapsNotFilled: gaps.filter((g, i) => !filled[i]).map(g => g.key),
}
