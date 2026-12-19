# Brain dump to tickets: existing products and UX patterns (December 2026)

Research for the bullet.in "Brain dump" feature. Area: existing products, interaction patterns, failure modes and open gaps.

## 0. Method and evidence quality

- Tags: **[V]** vendor docs or marketing, **[I]** independent press or review, **[U]** first-hand user report (Product Hunt, App Store, G2), **[R]** research.
- **Reddit was not reachable.** The fetch tool blocks it and search returned almost no threads, so user sentiment comes from small, positive-leaning Product Hunt, App Store and G2 samples. Treat the complaints as indicative, not representative.
- Many comparison posts come from **Saner.ai, a competitor**. I use them only for facts about Saner itself or facts confirmed elsewhere.
- Almost no vendor publishes extraction accuracy. The only number I found: Ramble's "task-creation success" rose from about 40% to 62% during its beta [I, TechCrunch reporting Doist]. The metric isn't defined. Even a well-resourced team shipped a first version that failed often.

## 1. Product survey

"Review" means the user sees and confirms proposals before anything is written.

### Task apps that parse a dump into tasks

| Product | Behaviour | Input | Review | Dates / subtasks / projects / priority / dupes | Price |
|---|---|---|---|---|---|
| **Todoist Ramble** | A Gemini live-audio model makes add/edit/delete tool calls while you speak, with no transcript step. Cards appear live [V][I] | Voice. Global hotkey, widgets, lock screen, Action Button, Wear OS, 40+ languages [V] | **Yes.** Nothing is saved until "that's all" or **Add tasks**. Voice corrections: "Actually, I meant…", "Remove that" [V] | "Thursday afternoon" sets the do-date. "By Friday" sets the deadline. Priority is supported. Uses the current view's project or label, or a named one. **No subtasks.** Dupes undocumented [V] | Free: 10 sessions a month, **counted only if at least one task is found** [V] |
| **Todoist "Extract tasks…"** | Paste up to 25,000 chars, an image or a PDF/MD/TXT and get a preview [V] | Text, file, image, plus an optional **instruction** ("Only extract the action items assigned to me") [V] | **Yes.** Edit, remove or add tasks in the preview [V] | Name, description, date, deadline, duration, project, section, label, priority, assignee. No subtasks. URLs and receipts yield nothing without an instruction [V] | Shares Ramble's quota [V] |
| **goblin.tools** | **Compiler**: dump to actions. **Magic ToDo**: steps, with "spiciness" (1-5 peppers) setting granularity. **Estimator**: time guess. **Judge**: tone. **Taskmaster**: one at a time [V] | Text [V] | The output is an editable list, with no destination [V] | None. Granularity is user-set | Web free. App $0.99. Pro $3.99/mo adds sync [V] |
| **TickTick** | AI Voice Add: "Multiple tasks in a single input can also be split automatically". Also an AI chat and MCP [V] | Voice (mobile), chat | Undocumented | Date, list, tags, priority [V] | Premium |
| **Superlist Talk** | Live transcript. On the checkmark, the AI drafts tasks, lists or a doc [V] | Voice, Action Button | You confirm the transcript first | Due dates and subtasks [V] | Plan-gated |
| **Apple Reminders** (iOS 26) | Share text and get "Suggestions". Auto-Categorize sorts a list into sections [V][I] | Share sheet | **Yes.** Add per item or **Include All**, then pick a list [V] | Dates undocumented | Apple Intelligence devices only [V] |
| **Things 3** | No LLM. Pasting several lines makes one to-do per line. Siri AI arrived in 3.24 [I] | Paste, share sheet, Siri | No. New items are highlighted [I] | Manual | One-time purchase |

### ADHD-positioned and "AI brain" products

| Product | Behaviour | Review | Notes |
|---|---|---|---|
| **Tiimo** | "Brain dump your tasks", then one-click **AI priority grouping**. Co-planner makes time-estimated steps on a visual timeline [V] | Undocumented. Editable by typing, voice or drag | 4.6 stars from 23K ratings. Free tier has "limited AI chats" [V] |
| **Saner.ai** | The assistant auto-extracts tasks from notes, voice and paste [V] | Not built in: "You still have to review the final list yourself" [V] | Admits AI "often invents extra work you did not ask for" [V]. Reported crashes and cancellation trouble [I] |
| **Mem Agent** | Sorts a dump into **commitments, ideas, questions, worries/observations, reference**. A **capacity cap** (e.g. three actions). Unchosen ideas aren't "overdue items" [V] | **Yes.** You approve the plan. Readings about emotion or health always need your review [V] | $29/mo. Reported sunset 15 Jan 2027 [I, single source, unverified] |
| **Llama Life** | AI splits one task into steps. One-at-a-time timers and a "Not Now" list [V] | n/a | No free-text dump found |
| **Structured** | "Structured AI" builds day schedules and scans paper planners [V] | Undocumented | AI behind Pro [I] |
| **Offload** (indie) | A spoken or typed dump becomes tasks, events and notes, sent to Apple Reminders and Calendar [V] | **Yes.** Review and fix before sending | Two free dumps |
| **BrainDump: Voice Tasks & Focus** (indie) | One button, talk, get cards. **Swipe right** for a focus timer, **left** for later, **down** for done. Missed cards "quietly resurface without guilt" [V] | The swipe is the review | No reviews yet |
| **ADHD Sprint Planner** (indie) | Dump to **1-5 tasks, capped on purpose**. Its prompt adds "Parked for later:" for the rest [V] | Reorder, reword, delete | Drops items past five and the original text. Dumps go to Gemini [V] |
| **Voicethoughts / Daily Dump AI** | Sort recordings into **Ideas, Todos, Rants, Journal** [V] | Unclear | Tiny rating counts |
| **AudioPen** | Rambling voice to clean text or lists [V] | Edit the text | Complaint: rewriting is "excessive" [I] |

### Planners, suites and team tools

- **Sunsama.** No dump parser. **Sunny**, the chat assistant, creates tasks. It reads connected tools read-only and makes tasks that **link back to the source**, asks before writing to other tools, and has had a collapsible reasoning summary since June 2026. There is also an official OAuth MCP server [V]. About $22/mo [I].
- **Motion.** Highlight text to make one task, or let the AI split it. A bulleted list gives one task per bullet. It "take[s] an educated guess" at deadline and duration and picks the project. Notetaker action items become tasks once approved [V]. Called rigid, cluttered and expensive [I][U].
- **Akiflow.** A universal inbox fed by integrations. The Aki assistant (chat, command bar, WhatsApp) turns forwarded emails and voice messages into tasks and parses "Call John today at 3pm for 1 hour" [V]. A user request asks for an assistant that *suggests* tasks from email [U].
- **Amie.** Natural-language todos (Cmd+K), AI scheduling onto the calendar [V].
- **Notion AI.** AI blocks make checkboxes inside the page, not database rows [I]. The custom-agent Action Item Extractor (Business tier) files tasks with owner, date and **exact quote**. Notion's recipe tags rows **"Created by AI"** and keeps the source text in the body [V].
- **Reflect.** Stores voice transcripts with the audio and has an "extract action items" prompt. Task support is light [V][I].
- **Microsoft Planner Agent.** Single or batch tasks, including from email, files and meetings. **"Created in draft mode by default"** as task cards you review, edit and approve. Needs a Copilot licence [V]. No brain-dump feature confirmed for **Microsoft To Do** (unverified).
- **Google.** Gmail "Add to Tasks". Gemini in Gmail can make tasks from a summary card. A September 2026 update says Gemini can create to-do lists in Google Tasks [V]. Gemini Tasks (agentic, free since December 2026) documents no review step [I].
- **Linear.** `@Linear` in Slack can create several issues from one thread [V]. **Triage Intelligence** shows suggestions in a separate module, styled differently from human-set fields, with **reasoning on hover** and accept/dismiss. Duplicates are found by semantic retrieval, then an LLM labels each candidate duplicate, related or unrelated. Business tier only, 1-4 minutes [V].
- **Jira/Confluence Rovo.** `/create-work-items`, then a **Preview** canvas where you edit, or ask chat to "split" or condense, then **Create all** (no per-item create documented). Premium tier [V]. It "can struggle with complex bulk requests" [U].

### Doing it by hand with ChatGPT or Claude

Doist's user research found people brainstorming **on paper or in ChatGPT voice mode before committing tasks to Todoist** [I], the clearest evidence that dump-then-structure is real behaviour. Understood.org (clinically reviewed, 2025) recommends dumping everything into a chatbot and sorting by urgency, time or energy ("Which should I do first if I only have 90 minutes?"), adding ADHD context, and double-checking results [I]. Prompt newsletters use **Now / Later / Trash with a next action only for Now** [U]. The weak point is the hand-off: the result sits in a chat and must be retyped, though MCP servers (Sunsama, TickTick, Linear) now bridge it [V].

## 2. Praise and complaints

**Praise:** Ramble is "the SINGLE reason I would stay with Todoist" and "invaluable and actually accurate" (G2) [U]. goblin.tools is "like magic for my ADHD mind", with 4.8 stars from 3.1K ratings; being free and needing no account is praised [U]. Motion's automatic rescheduling is "life-changing" for some [U].

**Complaints:**
- **Missed details:** Ramble ignored "by 2pm" and confused "Ads" with "Adds" [U]. A r/todoist user asked about mixed French and English (seen through a mirror) [U].
- **Over-splitting:** "the breakdown into tasks seemed excessive" (goblin.tools) [U]. Breakdowns also feel generic on repeat use [I].
- **Invented work and clutter:** "twenty automated tasks that you never intend to finish" (Saner) [V].
- **Over-editing the user's words:** AudioPen [I].
- **Lost input:** goblin.tools results vanish unless you pay for Pro [I]. Sprint Planner discards extras and the raw text [V].
- **Paywalls, device gates and crashes:** Ramble's quota, Apple Intelligence hardware, top-tier-only AI at Notion, Linear and Rovo, and app crashes in goblin.tools and Saner [U][V][I].

## 3. UX patterns that work, and what each means for bullet.in

1. **Draft, then commit** (Todoist, Apple, Planner, Rovo, Offload). Linear says it wants to "maintain a human in the loop" [V]. *Implication:* nothing touches the board until the user confirms. Reuse the Phase 3 accept/dismiss tray; the card model already has `source: 'ai'`.
2. **Easy correction beats perfect accuracy.** That's Doist's principle [I], and it matches Amershi et al.'s guidelines "support efficient dismissal" and "support efficient correction" (18 guidelines checked by 49 practitioners against 20 products; an expert evaluation, not an outcome trial) [R]. *Implication:* inline-editable title, column, label and date chips. Keyboard: `j/k`, `x` to toggle, `e` to edit, `Enter` to commit. Allow text corrections ("drop the dentist one").
3. **Streaming preview** (Ramble, Superlist) [V]. *Implication:* stream proposals into the tray as the model emits them, so long dumps never look frozen.
4. **Per-item select plus a bulk action.** Apple has Add and Include All. Rovo's Create-all-only loses control [V]. *Implication:* checkboxes plus "Add N cards".
5. **A steering instruction** (Todoist), and saved guidance (Sunny, Linear) [V]. *Implication:* an optional "focus" line plus standing preferences.
6. **Ground the model in the user's structure.** Doist puts all projects and labels plus today's date in the prompt instead of building retrieval [I]. *Implication:* send labels, open card titles and IDs, and today's date and timezone with every dump. One user's board fits in the prompt.
7. **Provenance.** Notion's "Created by AI" tag and quote, Sunsama's source links, Linear's distinct styling and hover reasoning [V]. *Implication:* each card stores `dumpId` and the source span. **Hovering a proposal highlights its phrase in the dump**, and the card's notes keep the quote.
8. **Buckets for things that aren't tasks** (Mem, Voicethoughts, "Parked for later") [V]. *Implication:* the parser returns typed items. Only tasks become cards. Ideas, questions and notes go to a "Parked" list you can promote in one click. Vents are acknowledged and never turned into tasks.
9. **Capacity limits** (Mem about three, Sprint Planner five) [V]. *Implication:* everything goes into To do, but the tray suggests at most three "Start here" picks.
10. **Granularity on demand** (spiciness) [V]. *Implication:* no automatic splitting. A per-card "Break down" writes a checklist into the description, since cards have no subtasks.
11. **Capture from anywhere** (hotkeys, widgets, share sheet, email forwarding) [V]. *Implication:* a global shortcut and a paste-friendly full-height textarea now. Browser voice and an email-in address later.
12. **Charge only for useful sessions** (Ramble) [V]. *Implication:* with bring-your-own-key, show each dump's token cost, and never penalise an empty result.
13. **Resurface without guilt** (BrainDump, Mem) [V]. *Implication:* parked items never get due dates or red badges.

## 4. Failure modes, and how to design against them

| Failure | Evidence | Design response |
|---|---|---|
| Invented or over-interpreted tasks | Saner [V]. Doist had to teach the model to capture literally rather than carry tasks out [I] | Keep the user's words and add no unstated steps. Inferred items get a "guess" style and **start unchecked** |
| Over-splitting | goblin.tools [U] | One card per commitment. Splitting is opt-in |
| Rewriting the user's voice | AudioPen [I] | Lightly cleaned verbatim titles. The source span is a hover away |
| Losing the raw dump | goblin.tools, Sprint Planner | Save the dump **before** calling the model, so a failure, timeout or empty result never loses text |
| Misread dates | Ramble "by 2pm" [U] | Each date chip shows its source ("from 'by Friday'"). Resolve against today's date and timezone. Only `dueDate` exists, so flag "do on" phrasing |
| Requests for help treated as tasks | Ramble "isn't optimized for assistance requests" [V] | Classify "help me think about X" as a question and park it |
| Mixed languages and jargon | r/todoist [U] | Keep the user's language. Never translate |
| Rubber-stamping | Beck et al. 2025 (preprint, n=2,784, annotation task): forcing corrections **reduced** engagement and **increased** acceptance of wrong suggestions. People who liked automation over-relied on it [R] | Make review cheap. Flag only uncertain items, show what was inferred versus stated, and don't force edits. The transfer from annotation to task triage is unproven |
| Backlog flood | Saner [V] | A summary ("9 tasks, 4 parked, 2 updates"), "Start here" picks, **batch undo** |

## 5. Gaps bullet.in could own

1. **Mapping a dump onto workflow state.** Every surveyed product drops items into an inbox. None that I found infers status. A board can: "already started the deck" goes to **In progress**, "waiting on Sam" to **Blocked** with the blocker in notes, and "finally sent the invoice" to **Done**, which logs a win. This absence is unverified across every app.
2. **Updating cards, not only creating them.** No personal tool documents duplicate handling. Only Linear, on top tiers, does retrieval plus an LLM judge [V]. bullet.in can propose **diffs**: "'Fix login bug' (In progress): move to Blocked?" or "Duplicate of 'Email landlord': merge?", shown with before and after.
3. **Source highlighting.** No product I found lights up the exact span in the original dump when you hover a proposal.
4. **Taking junk well.** Products only document "no tasks found". bullet.in can say "Here's what I heard: 0 tasks, 2 worries, 1 idea. Keep it as a note?" It never errors and never invents.
5. **A private place to dump.** Dumps hold health, money and relationship content. Sprint Planner warns that its dumps go to Google [V], and Mem isn't end-to-end encrypted [I]. A self-hosted app using the owner's own key is a real differentiator; state plainly that the dump text goes to Anthropic.
6. **Undo for the whole batch.** None documented. "Added 7 cards · Undo", backed by a batch ID, lowers the cost of trying.
7. **One review tray for every AI source.** Phase 3 (email and GitHub) and brain dump should share one tray, one provenance model and one set of shortcuts. Akiflow users are asking for exactly this "suggest, don't auto-create" behaviour [U].

## 6. Open questions

- Should confident items start checked and inferred items unchecked, or should everything start unchecked like Apple's per-item Add? Test it ourselves, because the rubber-stamping evidence is a preprint about a different task.
- Should "do on" and "due by" be separate fields? Todoist splits them; bullet.in has only `dueDate`.
- Voice in version 1? The leaders are voice-first. Browser speech-to-text followed by text parsing is cheaper but loses Ramble-style live correction.
- Maximum dump size (Todoist allows 25,000 characters), and whether to chunk long dumps.
- Is inferring Done (logging past wins) welcome, or presumptuous?
- Evals: Doist built LLM-judge evals from recordings by 100+ employees in 35 countries [I]. We need a corpus of rambling and off-topic dumps before shipping.

## Sources

- Todoist, Dictate to add tasks with Ramble: https://www.todoist.com/help/articles/dictate-to-add-tasks-with-ramble-P1Raq7vVF
- Todoist, Capture tasks from text, images, and documents: https://www.todoist.com/help/todoist/todoist-and-ai/capture-tasks-from-text-images-and-documents-cAflh0WKe
- Todoist, Tell Todoist exactly what to pull from your notes: https://www.todoist.com/help/todoist/product-updates/tell-todoist-exactly-what-to-pull-from-your-notes-september-2-LGHUDJ26u
- TechCrunch, Todoist Ramble launch (21 Jan 2026): https://techcrunch.com/2026/01/21/todoists-app-now-lets-you-add-tasks-to-your-to-do-list-by-speaking-to-its-ai/
- Product Talk, Building Todoist Ramble (show notes): https://www.producttalk.org/building-todoist-ramble-how-doist-turned-voice-braindumps-into-real-time-task-capture/
- Product Hunt, Ramble by Todoist: https://www.producthunt.com/p/todoist/ramble-by-todoist
- G2, Todoist reviews: https://www.g2.com/products/todoist/reviews_and_filters
- r/todoist via mirror: https://libreddit.winscloud.net/r/todoist
- goblin.tools: https://goblin.tools/
- App Store, Goblin Tools: https://apps.apple.com/us/app/goblin-tools/id6449003064
- Product Hunt, goblin tools: https://www.producthunt.com/posts/goblin-tools
- Saner.ai, Goblin.tools review (competitor): https://www.saner.ai/blogs/goblin-tools-review
- App Store, Tiimo: https://apps.apple.com/app/tiimo/id1480220328
- Tiimo, AI planner: https://tiimoapp.com/resource-hub/ai-planner
- Saner.ai, Turn notes into tasks: https://www.saner.ai/blogs/turn-notes-into-tasks
- Saner.ai, Best AI for brain dump: https://www.saner.ai/blogs/best-ai-for-brain-dump
- yespress, Saner.ai review: https://yespress.io/saner-ai
- Mem, Brain dump task planning: https://get.mem.ai/agent-use-cases/brain-dump-task-planning
- Dynamic Business, Mem Agent: https://dynamicbusiness.com/ai-tools/mem-agent-for-note-taking-and-task-tracking.html
- Sunsama, MCP: https://help.sunsama.com/docs/integrations/mcp
- Sunsama, Sunny: https://help.sunsama.com/docs/usage-guides/sunny
- Carly, Sunsama review: https://www.usecarly.com/blog/sunsama-review/
- Motion, AI tier: https://www.usemotion.com/blog/ai
- Motion, AI Notetaker notes: https://help.usemotion.com/motion-ai-notetaker-and-motion-docs/motion-ai-notetaker-notes
- Capterra, Motion reviews: https://www.capterra.com/p/214264/Motion/reviews/
- ClickUp, Motion review: https://clickup.com/blog/motion-review/
- Akiflow, Meet Aki: https://product.akiflow.com/help/articles/9441910-meet-aki
- Akiflow, Universal inbox: https://akiflow.com/universal-inbox
- Akiflow feature request: https://akiflow.featurebase.app/p/akiflow-assistant-that-reads-emails-and-whatsapp-messages-to-suggest
- Structured, Planning assistance: https://structured.app/planning-assistance
- Saner.ai, Structured review (competitor): https://www.saner.ai/blogs/structured-review
- App Store, Llama Life: https://apps.apple.com/us/app/adhd-organizer-llama-life/id6454469750
- Amie, Tasks docs: https://amie.so/documentation/features/tasks
- Notion, Create tasks and projects from messy notes: https://www.notion.com/product/ai/use-cases/create-tasks-and-projects-from-messy-notes
- Notion, Action Item Extractor: https://www.notion.com/custom-agent-templates/gaw-action-item-extractor
- eesel, Notion AI action items: https://www.eesel.ai/blog/notion-ai-action-items-extraction
- TickTick, What's New: https://help.ticktick.com/articles/7082552170989486080
- MacStories, Things 3.5: https://www.macstories.net/ios/things-3-5-brings-ui-refinements-tagging-and-automation-improvements-clipboard-integration/
- MacRumors, Things 3 for iOS 27: https://macrumors.com/2026/09/14/things-3-updated-for-ios-27
- Reflect, AI note-taking: https://reflect.app/blog/ai-note-taking-for-better-notes
- Zapier, Best AI notes apps: https://zapier.com/blog/best-ai-notes-apps/
- Microsoft, Planner Agent GA: https://techcommunity.microsoft.com/blog/plannerblog/planner-agent-in-microsoft-365-copilot-is-now-generally-available/4527629
- Microsoft, Planner Agent in Copilot: https://support.microsoft.com/en-us/planner/what-can-you-do-with-planner-agent-in-copilot
- Apple, Suggested reminders iOS 26: https://support.apple.com/124025
- 9to5Mac, Reminders Auto-Categorize: https://9to5mac.com/2025/08/15/reminders-in-ios-26-has-a-powerful-new-tool-for-organizing-tasks/
- Google, Create a task in Gmail: https://support.google.com/mail/answer/9920317?hl=en
- Google Workspace Updates, Sept 2026: https://workspaceupdates.googleblog.com/2026/09/create-content-schedule-events-and-coordinate-tasks-across-Workspace-regardless-of-what-app-you-are-in.html
- 9to5Google, Gemini Tasks free: https://9to5google.com/2026/12/02/gemini-tasks-free-world/
- Linear, Introducing Linear Agent: https://linear.app/changelog/2026-03-24-introducing-linear-agent
- Linear, Triage Intelligence docs: https://linear.app/docs/triage-intelligence
- Linear, How we built Triage Intelligence: https://linear.app/now/how-we-built-triage-intelligence
- Linear, AI at Linear: https://linear.app/docs/ai-at-linear
- Atlassian, Create work items with Rovo: https://support.atlassian.com/jira-software-cloud/docs/create-work-items-with-rovo/
- Atlassian Community, Jira work items from Confluence: https://community.atlassian.com/forums/Teamwork-Collection-articles/New-ways-to-create-Jira-work-items-from-Confluence-now-live/ba-p/3105635
- Superlist, Talk: https://help.superlist.com/en/articles/224824-create-tasks-and-notes-with-your-voice-talk
- Product Hunt, Offload: https://www.producthunt.com/p/offload-adhd-organizer/offload-bfdcab4a-466e-4cb0-af7d-5a6c5623dc93
- Product Hunt, BrainDump: Voice Tasks & Focus: https://www.producthunt.com/products/braindump-voice-tasks-focus
- ADHD Sprint Planner: https://exploreaitogether.com/free-adhd-task-planner-app/
- App Store, Voicethoughts: https://apps.apple.com/us/app/voicethoughts-ai-brain-dump/id6745749081
- App Store, Daily Dump AI: https://apps.apple.com/ng/app/daily-dump-ai/id6747687948
- AudioPen: https://audiopen.ai/
- Byteful Sunday, AudioPen review: https://bytefulsunday.substack.com/p/my-honest-review-of-audiopen-ai-a
- Understood.org, 6 ways AI can help you manage ADHD symptoms: https://www.understood.org/en/articles/adhd-ai-tools
- Michael Crist, ADHD prompts: https://michaelcrist.substack.com/p/7-adhd-prompts
- Amershi et al., Guidelines for Human-AI Interaction (CHI 2019): https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/
- Microsoft Research blog, Guidelines for human-AI interaction design: https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design
- Beck, Eckman, Kern, Kreuter, Bias in the Loop (arXiv preprint 2025): https://arxiv.org/abs/2509.08514
