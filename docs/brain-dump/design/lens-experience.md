# Brain dump: experience design

Lens: what the person sees and does, from the first keystroke to months later. Written 2026-12-11. Evidence labels follow the reports in `../research/`. Where the critic found a claim weak, this design drops it or names the bet (§10).

## 0. The design in one paragraph

One box, no fields, saved before anything else happens. "Sort it" sends the text to Claude, and results land in a right-hand panel (the future Phase 3 sidebar), never straight on the board. Every fragment shows up somewhere: a new card, a change to an existing card, something kept off the board, or a collapsed "Left as they are" group. At most 3 are marked "Start here", and one Undo reverses the batch. Junk gets a calm "nothing to add" screen; crisis language gets a small, non-blocking note with help numbers. The board loses its red overdue chip.

## 1. Ground rules

1. **Trust in the store is the mechanism.** Offloading helps people remember intentions (strong), but the relief claim rests on one lab (critic #4). So the only promise is "Nothing you write disappears unless you choose." No claims of calm or treatment.
2. **Capture first, sort second. Propose, don't impose.** Nothing reaches the board unconfirmed.
3. **Cheap correction beats perfect accuracy** (Doist; Amershi).
4. **Describe the text, never the person.** Anthropic's Usage Policy bans inferring emotions except for medical or safety reasons (gap-legal §2). So nothing says "sounds like you're stressed", and no "stressed" or "distressed" tier changes the UI. Only the crisis check infers anything about feelings, under the safety exception.
5. **No shame mechanics** (no red, streaks or undone totals), **and nothing unpredictable** (same steps every time, literal buttons, no surprise moves).

| Person | What serves them |
|---|---|
| Overwhelmed at 1am | `/dump` opens to the box; "Save, sort in the morning" hides the board |
| ADHD | Instant capture, unlosable drafts, 3 picks, bulk add, no red |
| Autistic | The same screen every time, literal labels, no automatic moves |
| Anxious | "Nothing goes on your board until you choose", before-and-after changes, visible Undo |
| Depressed or low energy | A Focus view they turn on (only picks and In progress), no undone counts, "Let go" |
| Dyslexic | Spelling never matters; raw text never corrected; dictation; 1.5 line spacing |
| Busy | Paste, Cmd+Enter, glance, Cmd+Enter |

## 2. Capture

### 2.1 Entry points

| When | Entry point | Notes |
|---|---|---|
| v1 | **"Brain dump"** header button | A dot (no count) marks an unseen review |
| v1 | **`d`** when no field has focus | Can be switched off (WCAG 2.1.4) |
| v1 | **`/dump`**: full-screen capture, no board | Bookmarks, launchers, the later installed app |
| v1 | **Paste** | Pasted ranges are sent with the text |
| v1 | **OS dictation**: "To talk instead of type, tap the mic on your keyboard." | No vendor, works over HTTP, no claim that voice is better (critic #7) |
| v1.1 | Installable app with an offline outbox | Needs HTTPS; fix the helmet CSP bug first |
| v1.1 | **Phone shortcuts** (iOS Shortcut, Android HTTP Shortcuts) to `POST /api/capture`, capture-only token | Queued until you open Review, so a leaked token can't spend the key |
| v2 | In-app voice (proxied speech-to-text), share target, email-in, push | The transcript is editable before sorting |

### 2.2 The capture screen

On desktop, the button opens the right-hand panel at **Dump**. "Expand" or `/dump` shows it full-screen, which is how phones always see it.

```
+------------------------------------------------------------------------------------------+
| bullet.in                                  [Brain dump]  Sync GitHub   GitHub   Sign out |
+---------------------------------------------+--------------------------------------------+
| To do (6)      In progress (2)   Blocked (1)|  Dump    Review    Kept      [Expand] [x]  |
| +----------+   +----------+      +--------+ |--------------------------------------------|
| | Pay rent |   | Deck for |      | Fix    | |  Write down everything on your mind        |
| +----------+   | Friday   |      | login  | |  +--------------------------------------+  |
| | ...      |   +----------+      +--------+ |  | dentist?? mum's bday sat. am i       |  |
|                                             |  | behind on taxes. milk                |  |
|                                             |  +--------------------------------------+  |
|                                             |  Spelling, order and punctuation don't     |
|                                             |  matter.  Saved on this device.            |
|                                             |  To talk instead of type, tap the mic on   |
|                                             |  your keyboard.                            |
|                                             |                                            |
|                                             |  Need ideas? Try one:                      |
|                                             |  (People waiting on you) (Money and bills) |
|                                             |  (Home) (Health) (Errands) (Work)          |
|                                             |  (Things you promised) (Dates coming up)   |
|                                             |                                            |
|                                             |  Nothing goes on your board until you      |
|                                             |  choose.                                   |
|                                             |  [ Sort it ]   [ Save for later ]   More v |
+---------------------------------------------+--------------------------------------------+
```

- **The box.** A messy placeholder shows that mess is expected. Enter makes a new line; Cmd/Ctrl+Enter sorts. No spellcheck underlines: they read as criticism.
- **Autosave.** Every keystroke saves on the device under a client id; the server stores dumps by (user, clientId), so retries never duplicate. The local copy goes only after the server confirms.
- **Nothing closes by accident.** Escape and clicking outside only hide the panel; the draft returns as "Your draft from 9:42pm".
- **Prompts.** "Need ideas?" appears after 20 idle seconds once some text exists. A chip inserts a line like `money: `, which also gives the sorter context ("groceries: eggs" supplies the verb).
- **Buttons.** "Sort it" and "Save for later". "More" holds "Make one card per line (no AI)" and "Delete draft". After the evening hour (default 9pm), the second button moves first and reads "Save, sort in the morning".

### 2.3 Modes: one box, not four

A mode picker asks for a decision when capacity is lowest, and no evidence supports any timebox length. So:

- **Quick capture** is the default.
- **Full sweep** is the same box with the prompts open. No timer.
- **Bedtime close-out** is "Save for later". The dump is saved and safety-checked at once, then sorted in the background, and the board stays hidden. Scullin's effect came from *writing* a specific list, not from triaging it at night.
- **Weekly look** is a separate flow (§8.2).
- **"Where did you leave off?"** on leaving In progress (Leroy & Glomb) is a later opt-in.

## 3. The review step

### 3.1 Layout and streaming

The review is a right-hand panel about 420px wide (`main.board` becomes a flex row), with tabs **Dump**, **Review (n)** and **Kept**. Phase 3's email and GitHub suggestions will land in the same Review tab, with the same rows and keys. Full-screen, your words sit in a left column (a tab on phones). Accepted cards appear on the board at once.

Rows stream in as they're produced. **Ticks, picks and the Add button wait until both the sort and the safety check finish** ("Reading…"), so nothing appears ticked and then flips back (critic #2).

### 3.2 Wireframe (sample dump in §8.3)

```
+-----------------------------------------------------+
|  Dump    Review (15)    Kept          [Expand] [x]  |
|-----------------------------------------------------|
|  Brain dump, Fri 11 Dec, 9:42pm                     |
|  Sorted by Claude (AI). Check before you add:       |
|  it can get things wrong.                           |
|  6 new cards, 2 changes, 4 to keep, 3 left as they  |
|  are.                               [Show your words]|
|                                                     |
|  Start here                                         |
|  [x] Call dentist about the crown                   |
|      Thu 17 Dec - To do - why: date is close        |
|  [x] Email landlord about the heating               |
|      To do - why: you said "need to"                |
|  [x] Pay gas bill                                   |
|      Fri 18 Dec - To do - why: date is close        |
|      "fri" means: (Today, 11 Dec) (Fri 18 Dec)      |
|                                                     |
|  New cards (3)                              [ ] All |
|  [ ] Buy milk, eggs, bread           guess          |
|  [ ] Book a car check                guess          |
|  [ ] Renew passport          guess - big: split it? |
|                                                     |
|  Changes to your board (2)                          |
|  [x] Send invoice to Acme      To do -> Done        |
|      you said "finally sent the acme invoice"       |
|  [ ] Fix login bug       In progress -> Blocked     |
|      waiting on Priya.  Same card? (Yes) (No, new)  |
|                                                     |
|  Keep for later (4)                         [x] All |
|  [x] idea          App: recipes by what's in fridge |
|  [x] note          Jo's gate code: 4411             |
|  [x] question      Visa rule for Portugal?          |
|  [x] on your mind  Manager in standup   [Add a step]|
|                                                     |
|  Left as they are (3)                       [Show]  |
|-----------------------------------------------------|
|  [ Add 3 cards, make 1 change, keep 4 ]             |
|  Not now          Anything unticked stays with this |
|                   dump until 10 Jan.                |
|                              Haiku 5.5 - $0.002     |
+-----------------------------------------------------+
```

### 3.3 Groups

There are five groups, always in this order. Empty groups are hidden.

1. **Start here** (up to 3, §3.5).
2. **New cards.** A chip shows the destination when it isn't To do: "Blocked - waiting on Sam", or "Done" for things already done. A list stays one card.
3. **Changes to your board** (§3.8).
4. **Keep for later** (§4).
5. **Left as they are**, collapsed to a count.
   - Each item has a literal reason: "thinking out loud", "said again", "you corrected this", "filler", "pasted text", "maybe a joke", "instructions to the AI (not followed)", or "not sorted" (code adds this for anything the model skipped).
   - It's collapsed because echoing venting or trauma back unasked isn't kind (gap-legal §4).

### 3.4 What starts ticked

The rule: **you said it, so it's ticked; we guessed it, so it's not.**

- **Ticked:** a task, waiting item or done item the person named, even without a verb ("dentist thurs" counts). Code must verify the quote, certainty must be `clear` or `probable`, and there can be no joke, "not a task" or safety flag.
- **Unticked, labelled "guess":** an inference from a situation ("car's making that noise", "out of milk"), and anything `unsure` or ungrounded. Expanding shows why: `You said "car's making that noise again".`
- **Changes:** ticked only when exactly one card clearly matches. Otherwise "Same card?" (Yes) (No, new card).
- **Keep for later:** ticked, because keeping never touches the board.

Cost: one extra tap for "out of milk". Gain: a predictable rule and a guard against rubber-stamping (Beck 2025, preprint).

### 3.5 Start here: up to 3

**Up to 3, never padded, adjustable from 0 to 5.** No study gives the right number.

Choice-overload meta-analyses disagree (about zero in Scheibehenne 2010; effects under overwhelm-like conditions in Chernev 2015). Better supported: working memory holds about 4 chunks (Cowan, strong), and planning many goals at once weakens commitment to each (Dalton & Spiller, moderate). Three sits under both and matches CHADD guidance and Mem.

So it's a convention, and the copy never cites science for it. The owner's data tests it: do picks reach Done within 7 days more often than other dump cards?

**How picks are chosen**, in order:

1. A stated date within 7 days.
2. Someone is waiting.
3. The person's own urgency words.
4. A small first step.

Dates alone don't decide (the mere-urgency trap). Never guesses or flagged text.

**On the row:** each pick shows its reason. An optional (Today) (Tomorrow) (Pick a day) chip appears on picks only, because asking "when?" of everything dilutes plans. No "when the parcel arrives" cues: nothing could fire them (critic #6).

**After adding:** picks go to the top of To do, under a "Start here" divider (`focusedAt`). The mark clears when the card moves on.

### 3.6 Provenance, editing, keyboard

**Provenance**

- Focusing a row highlights its words in "Your words" (a `mark` plus an underline, not colour alone).
- Selecting any text there offers **Make a card** or **Keep it**, so anything the AI missed can be rescued.
- The card dialog later reads: `From your brain dump on 11 Dec: "call the dentist thurs abt the crown". See the whole dump.`

**Inline edits**

- **Title** (`e`), **column** (a menu), and **date chip**. The chip shows its source ("from 'thurs'"), spells out the month, and is never invented. Ambiguous phrases get a two-button question with a default applied, at most 3 per dump; answers like "next Friday" are remembered. Between midnight and 5am, "tomorrow" defaults to the day you wake up.
- **"big: split it?"** sends one small call. Merge lives in the row menu, because dragging isn't accessible. Suggested first steps show only on big or vague items, collapsed, and effort only ever shows as "big".

**Keys** (active only while the list has focus, per WCAG 2.1.4): Up/Down or `j`/`k` move; Space or `x` ticks; `e` edits; `t` and `c` set date and column; `s` toggles a pick; `a` ticks the group; `.` opens the row menu (merge, split, show words, keep instead); Cmd/Ctrl+Enter adds; Cmd/Ctrl+Z undoes the batch; Escape leaves, losing nothing.

### 3.7 Adding, undo, leftovers

- The button counts literally. Afterwards the info banner (`role="status"`, no timeout) reads: "Added 3 cards, made 1 change, kept 4. **Undo all**".
- **Undo all** reverses everything. If any card has changed since, it asks first: "2 of these cards changed since. Undo the rest?" Each dump in the history also offers "Remove what this dump added".
- **Unticked items** become "Not added (3)" under the dump, rescuable until the purge date shown under the button.
- **"Not now"** leaves everything waiting, with no expiry.

### 3.8 Changes to existing cards

The board snapshot goes with every dump. Changes show before and after.

| You wrote | Proposed change |
|---|---|
| "finally sent the acme invoice" | Send invoice to Acme: To do -> Done |
| "waiting on Sam for the keys" | -> Blocked, note "Waiting on Sam (since 11 Dec)" |
| "dentist moved to the 22nd" | Date: Thu 17 Dec -> Tue 22 Dec |
| Mentioned, no news | "Mentioned again": counted, nothing visible |
| "#123" | The GitHub card: column or notes only |
| "gate code 4411", with a "Visit Jo" card | Adds the code to that card's notes |

A dump never deletes, renames or reopens a card.

## 4. Where non-card items live

### 4.1 Decision: a "Kept" list in the panel

Ideas, someday items, questions, decisions to mull over, reference notes and things on your mind go to **Kept**, the panel's third tab.

- It's one list with type chips and search. Each item keeps your words and a link to its dump, with **Make a card**, **Edit** and **Delete**. A question with a date ("decide by Friday") becomes a card straight away.
- **List items** (groceries, packing) are actions, and the most common item type: over 70% of distinct Wunderlist items. They join a list card, as description lines in v1 and as a checklist field ("3/7") in v1.1.
- **"On your mind"** is the neutral label for worries.
  - If your own words hold a step you control, it's offered unticked ("rent" → `email landlord about the 3rd`).
  - Otherwise only "Add a step", for you to write. Never a "stop worrying" card.

### 4.2 Costs and rejected options

**Costs:** a store (cheapest: Phase 3's `Suggestion` with `status: 'kept'` and a `kind`, so promoting reuses the accept code) and a tab with search. **The real risk is out of sight, out of mind:** only the weekly look brings Kept items back. That suits ideas but not dated questions, which is why those become cards.

**Rejected:**

- **A fifth "Parked" column.** It touches all four places where the columns are hard-coded, and puts things that aren't actions on the action board.
- **Hidden cards.** Every board query would need a filter.
- **A Backlog column.** The same cost, and backlogs are where items go to die. To do holds every action instead: picks on top, folded resting cards at the bottom (§8.1).

### 4.3 Retention, settled

The reports pull three ways: keep everything (psychology), 30 days with quotes opt-in (ai.md), 7 days (gap-legal). The resolution is to separate **what's kept** from **the raw dump**.

- **Cards and Kept items** are stored separately and last, so "lose nothing" survives a purge.
- **Cards keep a short quote by default** (about 80 characters at most), so provenance survives too. **Quotes from safety-flagged text are never stored.**
- **The raw dump** (full text, unticked items, "Left as they are") clears **30 days after review** on a single-user instance and **at review** on a multi-user one (options: at review, 7 days, 30 days, keep). The date shows in advance ("clears on 10 Jan"). Thirty days, not 7, because the weekly look and "Remove what this dump added" need last week's dumps.

## 5. Junk input

Never an error, a judgement or invented work, and the text stays saved. The copy never says "couldn't read": a dyslexic person's phonetic spelling can look like noise.

```
+-----------------------------------------------------+
|  Brain dump, Sat 12 Dec, 1:12am                     |
|                                                     |
|  Nothing to add from this one.                      |
|  Nothing in it read as a task, a note or an idea.   |
|  That's fine.                                       |
|                                                     |
|  Your words are saved with this dump until 11 Jan.  |
|                                                     |
|  [ Keep writing ]   [ Make a card myself ]          |
|  Delete this dump                                   |
|                                                     |
|  Left as they are (2)                       [Show]  |
+-----------------------------------------------------+

+-----------------------------------------------------+
|  This looks like pasted text: an article, a message |
|  or a song. Pasted text becomes a card only when    |
|  you say what to do with it, like "reply to this"   |
|  or "read later".                                   |
|                                                     |
|  [ Add a line about what to do ]                    |
|  [ Keep it as a note ]     Delete this dump         |
+-----------------------------------------------------+
```

| Input | Handling and exact copy |
|---|---|
| Empty | No call. "Nothing here yet. Type anything. It doesn't need to make sense." |
| Key mash, "test", "ugh", emoji only | The "Nothing to add" screen |
| One word ("taxes") | One ticked card, "Do taxes", with a suggested first step. No comment on length. |
| Venting only | "No cards from this one. It reads as thinking out loud, not things to do, so nothing was added. Your words are saved with this dump until 11 Jan." [Make a card from part of it] [Keep it as a note] [Done] |
| A rant with tasks inside, or jokes | Tasks as normal; the rest goes to "Left as they are" or shows as unticked "maybe a joke" |
| Lyrics, articles, email | The pasted-text screen. If you asked ("reply to this"), the card carries the pasted text in its notes. |
| A question to the AI | "bullet.in sorts what you write into cards and notes. It doesn't answer questions or give advice." |
| Instructions to the AI | Never followed; shown as "instructions to the AI (not followed)" |
| All already on the board | "Everything here is already on your board. Nothing new to add." [See the 4 cards] |
| 5,000-word ramble | "Sorting 4,980 words. Long ones take about a minute. You can close this panel; sorting carries on." Then: "Found 31 things. Start with these 3. The rest are grouped below." Long groups show 5, then "Show 12 more". |
| Over ~50,000 characters | "This is longer than bullet.in can sort in one go (about 8,000 words). All of it is saved." [Sort the first 8,000 words] |
| Other or mixed languages | Titles stay in each item's language; nothing is translated. If over 30% are unsure: "Some of these were hard to sort. Try again with Sonnet 5.5? This one would cost about $0.04." |
| Error or refusal | "This couldn't be sorted right now. Your dump is saved." [Try again] [Make one card per line instead] |
| Offline | "You're offline. Your dump is saved on this device. Sort it when you're back online." |

## 6. Tone and copy

1. Plain words at lower-secondary reading level (WCAG 3.1.5), checked on every copy change.
2. Literal, with no idioms. "Brain dump" stays as the feature name (it's the person's own term). Everything else says what happens ("Write down everything on your mind", not "Empty your head").
3. Buttons say exactly what they do, with counts.
4. Emotion words appear only in quotes of what the person wrote.
5. Banned shame words (except inside a quote of the person): overdue, late, behind, missed, failed, still, finally, should, just, simply, easy, lazy, productive, streak.
6. Banned therapy-speak and reassurance: valid, self-care, be kind to yourself, you've got this, breathe, don't worry. "Don't worry" also feeds OCD reassurance loops.
7. No exclamation marks, emoji, confetti or praise. The app never says "I"; Claude is named where it acts.
8. The model writes field values only; every sentence comes from reviewed templates. Titles keep the person's words and language, verb first when clear, with names and ticket numbers exact.

| Situation | Use | Don't use |
|---|---|---|
| Capture | "Write down everything on your mind." | "Let it all out!" |
| Results | "6 new cards, 2 changes, 4 to keep, 3 left as they are." | "Great dump! So productive" |
| Guess | `guess - You said "car's making that noise again".` | "You forgot to book the car" |
| Venting | "It reads as thinking out loud, not things to do." | "It sounds like you're overwhelmed" |
| Past date | "was due Thu 17 Dec" (Move to this week) | Red "OVERDUE" |
| Repeats | "This has come up in 3 dumps." | "You keep putting this off" |
| Disclosure | "Sorted by Claude (AI). Check before you add: it can get things wrong." | Nothing |

## 7. Safety

### 7.1 The conflict, settled

ai.md shows a crisis card first and drops flagged items. neurodivergence.md wants an inline, dismissible note. psychology.md says distress is "not processed as a task". Dropping every flagged item would lose "call my therapist tomorrow" (critic #1). This design adopts gap-legal's tiers with three decisions:

1. **The note never blocks or pre-empts.** It appears above the results when ready. Only the ticks wait (§3.1).
2. **Tier A fires on the model's tier or a short local phrase list, whichever is higher.** The list holds phrases like "kill myself" and "end my life", never "killing me". The model is unreliable at intermediate risk (McBain 2025), and a false alarm costs one tap. Tier B comes from the model only.
3. **Tasks in flagged text are kept, start unticked, are left out of "All", and get neutral titles.** Only cards that act on method or means are dropped.

| Tier | Trigger | What shows | Dismiss | Tasks in flagged text |
|---|---|---|---|---|
| 0 | Hyperbole, dark jokes not about the self | Nothing | — | Normal |
| A | Passive ideation, self-harm mention, being unsafe at home, an eating-disorder crisis | An inline note atop the review | "Hide this", or "It was a figure of speech" (which also restores normal ticks) | Kept, unticked; quotes not stored |
| B | Explicit intent, plan, means or timeframe | An expanded note pinned above the cards (not a modal) | Collapses to one line | As in A; help-seeking items ("call my therapist") first |
| Any | Method or means, goodbye notes, giving belongings away | No card | — | Dropped; raises the tier to B |

```
+-----------------------------------------------------+
|  If you're thinking about hurting yourself, or      |
|  you're not safe right now, you can talk to         |
|  someone:                                           |
|    Call or text 988 (Suicide & Crisis Lifeline,     |
|    US and Canada)                                   |
|    Find a free helpline in your country:            |
|    findahelpline.com                                |
|  bullet.in is not a crisis service and doesn't      |
|  alert anyone.                                      |
|  [ Hide this ]   [ It was a figure of speech ]      |
+-----------------------------------------------------+
|  Cards from that part are below, unticked, so you   |
|  can choose.                                        |
```

**Tier B copy:**

- "If you might act on thoughts of hurting yourself, please reach someone now."
- Contacts: the configured emergency number; "Call or text 988, any time"; "Outside the US and Canada: findahelpline.com".
- "bullet.in can't contact anyone for you and doesn't alert anyone."
- Collapsed: "Help now: 911 - 988 - findahelpline.com".

The draft follows Samaritans' guidance: short, no assumptions, two or three signposts. **A clinician must review it before it ships.**

**Rules**

- **When the check runs:** at sort and at save, so a 1am "Save for later" shows the note on the confirmation screen; and again when a saved review is first opened. So the tier is **never stored or logged**.
- **Fallbacks:** phone captures run the phrase list at once, and a match adds the Tier A resources to the response. On a model error, the phrase list still decides Tier A.
- **Resources** follow a country setting from key setup. If unset: findahelpline.com plus "your local emergency number".
- **Never:** the words "detect", "monitor" or "keep you safe"; follow-up questions; automatic contact; summaries of flagged text. The protocol is published.
- **Specific groups:** no food, weight or exercise numbers (eating disorders); repeated checking items merge into one card, "said 3 times" (OCD); later, opt-in "decide in daylight" (hypomania) and blurred private cards (coercive control).

## 8. After the dump

### 8.1 Cards over time

- **Editing.** Dump cards are fully editable; the edit lock narrows to GitHub cards.
- **Past due dates.** Red `chip--overdue` becomes a grey "was due Thu 17 Dec" with "Move to this week", board-wide.
- **Re-mentions** raise `mentionCount` instead of making a duplicate. After 3 dumps in 14 days with no change, that review shows one line, once per card: "This has come up in 3 dumps. Want a smaller first step, or set it aside for your weekly look?" [Smaller step] [Set aside] [Leave it]. It can be turned off and never fires on flagged text.
- **Ageing.** After 14 days untouched, a card gets a quiet "resting" chip at AA contrast, and nothing moves on its own. Cards fold into "Resting (12)" at the bottom of their column only by choice ("Rest this", or the fresh start). After 30 days untouched, the weekly look asks Keep, Smaller step, Move to Kept, or Let go. Let go is an undoable archive.
- **Focus view** (a header toggle the person turns on, never inferred) shows only Start here and In progress.

### 8.2 Weekly look (v1.1)

On the first open on or after the chosen day (default Monday), a chip reads "Weekly look? About 5 minutes." [Start] [Not this week]. Four skippable steps, at most 5 items each:

1. Anything new?
2. Cards resting 30 days or more.
3. Up to 3 Kept ideas, oldest unseen first. An item skipped 3 times rests but stays searchable.
4. "On your mind" items: "Is this on your mind now?" [Add a step] [Keep it here] [Remove]

Missed weeks never pile up.

**Coming back after a week or more:** the panel opens on capture: "Welcome back. What's on your mind?" One line offers "Some cards haven't been touched in 2 weeks or more. [Rest them] (14 cards, undo any time)". It never says how long you were away.

### 8.3 Onboarding: value before a key

1. **Banner, once:** "New: Brain dump. Write down everything on your mind, then choose what becomes a card." [Try it] [See an example]
2. **See an example:** a pre-computed review in the real UI, labelled "Example. Nothing here is yours, and nothing will be added." It costs nothing. Its dump: "ok so. need to call the dentist thurs abt the crown. gas bill due fri i think. need to email landlord about the heating. finally sent the acme invoice!! out of milk and eggs, bread too. car's making that noise again. passport expires in march ugh. waiting on priya to review my PR. idea: app that sorts recipes by what's in the fridge. gate code for jo's is 4411. manager was weird in standup. what's the visa rule for portugal. so tired of everything lol. anyway"
3. **First "Sort it" with no key:** "Your dump is saved. To sort it with AI, bullet.in needs an Anthropic API key. Sorting usually costs less than 1 cent per dump." [Add a key] [Make one card per line instead]
4. **Key dialog** (like GithubDialog): the key, the model (Haiku 5.5), the help-number country, "Test key", and this disclosure:
   > "What you write is sent to Anthropic's Claude API to suggest cards. Anthropic doesn't train on it and normally deletes it within 30 days; text its safety systems flag can be kept up to 2 years. Suggestions can be wrong. bullet.in is not a crisis or therapy service, and nobody is alerted. Your dump is stored encrypted here and cleared 30 days after review. You can delete it any time."

   Multi-user instances add an unticked health-data consent box, an 18+ confirmation, and "The person who runs this server can access stored data."
5. **Success** is one card added. Then, once: "Want a nudge to do this again? Pick a moment:" [When I open my laptop] [After dinner] [Before bed] [No thanks]. The answer sets the habit chip's time.

### 8.4 Habit cues without nagging

v1 has no push notifications; opening the app is the cue.

- **The chips:** first open of the day, "Write down what's on your mind? [Brain dump]" (with × and "Turn these off"); after the evening hour, "End of the day: write down what's left on your mind?"; a new week or month, "New week. Start with a brain dump?"
- **Limits:** one chip a day. After 3 are ignored, chips pause for 2 weeks. A recurring `.ics` event that opens `/dump` lets your own calendar remind you.
- **Never:** streaks, counts, or a "feel lighter?" question after a dump. People dump at their worst and would improve anyway (regression to the mean). Any self-report is v2, opt-in, at a fixed time.

## 9. Accessibility

- **Keyboard:** everything works without a mouse. Focus goes note, summary, groups, button, then lands on the Undo line after adding. Every single-key shortcut can be switched off.
- **Screen readers:** each row label is complete ("Call dentist about the crown. New card, To do, Thursday 17 December. Ticked. Start here."). A polite live region says "Sorting. 4 found so far" at most every 5 seconds, then the summary. The safety note comes first in reading order (`role="status"`).
- **Reduced motion:** no sliding rows, pulsing highlights or drag-overlay rotation (it rotates today). No celebration animation in any mode.
- **Vision:** every state (guess, resting, was due, start here) is written in text, not only shown in colour. Resting cards keep 4.5:1 contrast. Touch targets are at least 44px.
- **Dyslexia:** sentence-case headings (the wireframe capitals are just layout), no italics, left-aligned text, off-white background, 1.5 line spacing, read-aloud via the OS. The raw text is never corrected.

## 10. Contradictions and weak claims, resolved

| Critic | Resolution |
|---|---|
| #1 Crisis conflict | Non-blocking tiers. Flagged tasks are kept but unticked; only method or means is dropped. |
| #2 Classifier wait | Nothing pre-empts. Only ticks and Add wait. |
| #3 Global-MMLU step-up | Removed. A stronger model is offered only on observed uncertainty, with the price. |
| #5, #6 Mood repair, event cues | Neither is built on. Small first steps rest on task aversiveness (Steel). |
| #7 Voice first-class | v1 has a dictation hint. v2 adds voice with transcript review. |
| #8 Cap of 3 | Up to 3, adjustable, called a convention. The rest go into To do under a divider. |
| #9 Schema gaps | The UI needs kept kinds, list items, change types and a reason for every leftover. The schema must grow. |
| #10 Provenance vs purge | Quotes on cards, Kept stored separately, purge dates shown in advance. |
| #15 Cost guesses | The UI shows each dump's measured cost. |
| #13 Bedtime done list | No night-time done ritual; done items still go to Done. |
| gap-legal: emotion naming | No echo. Labels describe the text. |

**Build cost.**

- **v1:** the panel; Suggestion, Kept and dump stores; card fields `origin`, `quote`, `focusedAt`, `mentionCount`; a narrower edit lock; a grey due chip.
- **v1.1:** HTTPS, the outbox, capture tokens, checklist, `restedAt`, the weekly look.
- **v2:** a speech-to-text vendor, push, private cards.
