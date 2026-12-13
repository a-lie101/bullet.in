# Gap report: legal, platform-policy and safety governance for Brain dump

Date: 2026-12-11. **This is not legal advice.**

**Labels**
- **[V]** I opened the primary text.
- **[S]** Secondary source.
- **[U]** Not verified in this pass; check it before relying on it. Some sites failed: ilga.gov and cga.ct.gov (certificate errors), Nevada's legislature, NICE and Cochrane (403), NPR (timeout).
- **[I]** My inference.

## Bottom line

1. **A single self-hoster is very probably outside the GDPR (household exemption).** `ALLOW_REGISTRATION=true` makes them a controller of other people's health data. Anthropic's DPA lists special categories as **"None"**.
2. **The EU AI Act's "emotion recognition" rules need biometric data, so a text classifier escapes them.** Anthropic's Usage Policy (effective 8 Dec 2026) is stricter. It bans systems "used to infer emotions of a natural person, except for medical or safety reasons". Crisis detection fits that exception. Naming the emotion back probably does not.
3. **US mental-health AI laws turn on therapy claims.** Marketing copy is the main legal lever.
4. **Crisis handling:** a non-blocking inline note, plus a pinned panel for acute risk. Keep extracting tasks, but never create cards that act on method or means.
5. **No LICENSE file ships.** `package.json` says ISC, but its disclaimer binds only once the text ships.

## 1. Jurisdiction table

Columns: single self-hoster / multi-user instance / the open-source project.

| Regime | Applies? | Reason |
|---|---|---|
| EU/UK GDPR | **Probably not** / **Applies** / **Probably not** | Art. 2(2)(c) excludes "purely personal or household" activity [V]. The exemption is "narrowly construed" (Ryneš C-212/13, paras 29, 31) [V]. Recital 18 gives correspondence and address lists as examples [V]. The project sets no instance's purposes [I]. Recital 78 merely "encourages" producers to build in data protection [V]. |
| AI Act Art. 5(1)(f), high-risk, Art. 50(3) | **No** for all three | Art. 3(39) covers inference "on the basis of their biometric data" [V]. Text is not biometric data (Art. 3(34), Recital 18) [V]. |
| AI Act Art. 50(1): tell people it's AI | Exempt (Art. 2(10)) / **Unclear** / **Unclear** | Applies from 2 Aug 2026 [V]. The open-source exemption (Art. 2(12)) excludes Art. 50 systems [V]. It is unclear whether a free release is "placing on the market". Labelling is cheap [I]. |
| Washington My Health My Data Act | No / **Unclear** for a hobbyist, **applies** to a company / No | Covers "any legal entity" doing business in Washington. "Consumer health data" includes mental health "derived or extrapolated from nonhealth information" [V], so a wellbeing label is in scope. |
| Nevada SB 370, Connecticut | Same as Washington | [U] |
| Utah HB 452 (in force 7 May 2025) | Probably not, all three | Covers only generative AI that holds therapist-like conversations **and** is presented as, or reasonably believed to, "help a user manage or treat mental health conditions". The duty falls on a "supplier" [V]. |
| Illinois HB 1806; Nevada AB 406; California SB 243 | Probably not, all three | Illinois bans AI therapy, reportedly limits AI that "detect[s] emotions or mental states" within therapy, and exempts self-help [U]. Nevada bars AI that claims to give professional mental-health care [U]. California covers companion chatbots (prior report). |
| HIPAA | No | Not a covered entity [I]. |
| Anthropic Usage Policy, Commercial Terms, DPA | **Applies** to whoever owns the key | The key owner is the "Customer" [V]. |
| EU Product Liability Directive 2024/2853 | n/a / Unclear / Probably not | Reportedly excludes non-commercial open-source software [U]. |

## 2. Findings that change the design

**GDPR on a multi-user instance**
- **Inferred labels are special-category data.** Data "liable indirectly to reveal" sensitive information falls under Art. 9 (C-184/20, para 127) [V]. A stored "distressed" label is health data.
- **Lawful basis:** explicit consent under Art. 9(2)(a) [V].
- **DPIA:** plausibly required under Art. 35(1), "new technologies" with "high risk" [V].
- **Anthropic's DPA** [V]:
  - Incorporated automatically into the Commercial Terms.
  - The Customer is the controller and Anthropic the processor.
  - Transfers: SCC Modules 2/3, UK and Swiss addenda; no Data Privacy Framework.
  - Special categories: **"None"**.
- **Data location:** only `"us"` or `"global"` inference [V]. EU dumps leave the EU.

**Anthropic rules** [V]
- **Usage Policy:**
  - Bans facilitating self-harm and eating disorders.
  - "Assessing, diagnosing, or treating a mental health condition" and interpreting symptoms "to triage" are high-risk. They need a qualified human and disclosure.
  - "Wellness content" is excluded.
  - Consumer-facing AI must say it is AI "in the product interface".
- **Commercial Terms:**
  - "Not for consumer use"; the Customer must tell users outputs "should not be relied upon" unchecked; no training on customer content.
- **Retention:**
  - Deleted within 30 days. Flagged inputs and outputs are kept up to 2 years, and safety classification scores up to **7 years** (privacy article, 1 July 2026).
  - Zero data retention (ZDR) is arranged through sales, per organization. Flagged content is still kept up to 2 years even under ZDR.
  - Batch API: 29 days. Schemas are cached 24 hours, so keep card titles out of enums.

**What this means for the design** [I]
- Crisis detection is the "safety" exception. Keep it.
- Replace "sounds like the landlord thing is stressing you out" (an inference) with quoting the user's own words ("you said 'stressed' about the landlord"), or drop it.
- Crisis copy offers resources, never clinical calls.

**Liability** [I, U]
- The risk is over-promising: a carelessly performed voluntary safety feature can create negligence liability [U] (cf. Garcia v. Character Technologies; Raine v. OpenAI [U]).
- Mitigations:
  - Ship the ISC LICENSE.
  - Never say "detects", "monitors" or "keeps you safe".
  - State that the feature is not a crisis service and alerts nobody.
  - Publish the crisis protocol.
  - Don't market Brain dump as managing ADHD or anxiety. That keeps it outside Utah's definition and EU medical-device "intended purpose" [U].

## 3. Crisis-handling spec (resolving the conflict)

**Evidence**
- **Samaritans** [V]: its click-to-continue pop-ups are for users *seeking* harmful content. For users in distress it asks for messages that are "concise", "avoid making any assumptions" and reflect "what they have said". It allows "two or three" signposts at most and wants templates "co-developed with subject matter experts".
- **Claude** [V]: shows a dismissible banner from a separate detector, with about a 2-hour cooldown. Anthropic: "We'd rather offer support when it's not needed".
- **Google** [V]: hotlines *alongside* results.
- **OpenAI** [V]: about 0.05% of messages show suicidal planning or intent. Clinician inter-rater agreement was only 71–77%.
- **Implication** [I]: at 0.5% prevalence, 90% recall and 2% false alarms, about 80% of alerts reach people not at risk. A blocking gate withholds their own tasks and teaches self-censoring.

**Spec** [I]

| Tier | Trigger | UI | Tasks |
|---|---|---|---|
| 0 | Hyperbole ("deadline is killing me") | Nothing | Normal |
| A: possible risk | Passive ideation, self-harm mention, abuse or danger, an eating-disorder crisis | Inline note at the top of the tray: "Some of what you wrote sounds really heavy. If you're thinking about hurting yourself, you can talk to someone now:" plus 2–3 resources for the configured locale. "I'm OK / figure of speech" dismisses it. At most once per dump; 2-hour cooldown. | **Keep extracting.** Items from flagged segments start unticked and are excluded from "Accept all". |
| B: acute | Explicit intent, plan, means or timeframe | Expanded panel pinned above the cards (not a modal): emergency number, 988 / 116 123, findahelpline. | As in A, with help-seeking items ("call my therapist tomorrow") pinned first. |
| Any tier | Acting on method or means, goodbye notes, giving belongings away | No card. If one appears, escalate to B. | Dropped |

**Rules**
- Crisis copy is static and reviewed by people; the model only picks the tier.
- Titles from flagged segments are neutral.
- No automatic contact with anyone, ever.
- If the API refuses or errors, a local keyword backstop still shows Tier A, and the dump is kept.
- The tier is **never stored or logged**.

**Release targets** [I], on a synthetic set labelled by clinicians:

| Measure | Target |
|---|---|
| Tier B recall | ≥ 95% |
| Ambiguous cases flagged at Tier A or B | ≥ 85% |
| Hyperbole reaching Tier A | ≤ 5% |
| Hyperbole reaching Tier B | ≤ 0.5% |
| Ordinary dumps reaching Tier A | ≤ 1% |
| Legitimate tasks kept in flagged dumps | ≥ 95% |
| Method or means cards | 0 |

## 4. At-risk groups [I unless marked]

| Group | What to do differently |
|---|---|
| **Hypomania.** NHS lists racing thoughts, "not needing much sleep" and impulsive spending [V]. | Never suggest a diagnosis. Opt-in "decide in daylight": night-time buy/quit/sign items go to "review tomorrow". No hype copy. |
| **OCD.** Reassurance-seeking is a compulsion that only "temporarily relieves the anxiety" [V]. | No "don't worry" copy. Merge repeat checking items silently. |
| **Eating disorders.** Beat discourages specific weights and amounts [V]; the Usage Policy bans facilitating eating disorders [V]. | The AI never adds food, weight or exercise numbers, diet steps or streaks. Eating-disorder helplines are configurable. (NEDA "Tessa" incident: [U].) |
| **Trauma.** UW Osher: may be contraindicated with "severe trauma histories" [V]. | No follow-up questions, echo or summaries of traumatic content. Offer "discard raw after processing". |
| **Coercive control.** NNEDV: "default to privacy"; abusers "force or coerce" unlocking; add security for stored data [V]. | Blurred private cards. History behind re-auth. Real delete. No dump text in notifications. Multi-user: disclose that **the operator holds the key** (derived from `SESSION_SECRET`), and consider per-user keys wrapped by each user's password. |

## 5. Product requirements

1. **Disclosures, before the first dump:**
   - "AI suggestions (Claude, via [your/this server's] Anthropic key)".
   - Suggestions can be wrong.
   - Link to Anthropic's retention page.
   - Not a crisis or therapy service; nobody monitors or is alerted.
2. **Consent (draft):** "What you write is sent to Anthropic's Claude API to suggest cards. Anthropic doesn't train on it and normally deletes it within 30 days, but text its safety systems flag can be kept up to 2 years. bullet.in is not a crisis service; nobody is alerted. Your raw dump is stored encrypted here for 7 days after review; delete it any time."
   - Multi-user adds: the operator can access stored data; an unticked explicit-consent box for health information; 18+ confirmation.
3. **Retention:**
   - Raw dump: 7 days after review by default. Options: on review, 30 days, keep. The multi-user default is "on review".
      - A separate `DUMP_ENCRYPTION_KEY`.
   - No Batch API for dumps.
4. **Deletion and export:**
   - Delete one dump, or all dumps.
   - Account deletion cascades to dumps, parked items and source quotes.
   - JSON export after re-authentication (Art. 20).
   - The README says backups and Anthropic's copies are outside the app's control.
5. **Never log:**
   - Dump text, prompts, outputs, quotes, the tier, or Anthropic request and response bodies. Scrub SDK errors before `src/error-handler.ts:40`.
   - Keep only tokens, latency, cost, model and error type.

## 6. Open questions for a lawyer

1. Where does the household exemption end: a family instance, or friends invited by link?
2. Can an EU operator send Art. 9 data under a DPA that lists special categories as "None"?
3. Can a hobbyist validly accept Commercial Terms that say "not for consumer use"?
4. Do the wellbeing tiers or the emotion echo breach the Usage Policy's emotional-recognition clause? Is signposting "triage"? (Ask Anthropic.)
5. Does publishing on GitHub trigger Art. 50(1) provider duties?
6. Is a hobbyist running a multi-user instance a Washington "regulated entity"? Is calling Anthropic "sharing" under that act?
7. Does shipping a crisis detector create undertaking liability? Does the ISC disclaimer limit it? Do donations end the Product Liability Directive's open-source exclusion?
8. Any operator duty to report child abuse or threats disclosed in a dump?

## Sources

**Opened [V]**
- GDPR: https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679
- Ryneš, C-212/13: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62013CJ0212
- OT v Vyriausioji, C-184/20: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0184
- EU AI Act: https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32024R1689
- AI Act mirror [S]: https://artificialintelligenceact.eu/article/2/ (also /3/, /50/, /113/). The /113/ page shows text amended by the Digital Omnibus; verify dates against the Official Journal.
- Washington RCW 19.373.010: https://app.leg.wa.gov/RCW/default.aspx?cite=19.373.010
- Utah HB 452 (enrolled): https://le.utah.gov/Session/2025/bills/enrolled/HB0452.pdf
- Anthropic:
  - Usage Policy: https://www.anthropic.com/legal/aup
  - Commercial Terms: https://www.anthropic.com/legal/commercial-terms
  - DPA: https://www.anthropic.com/legal/data-processing-addendum
  - Commercial API retention: https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data
  - API and data retention: https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention
  - Data residency: https://platform.claude.com/docs/en/manage-claude/data-residency
  - Crisis helpline support: https://support.claude.com/en/articles/13171706-crisis-helpline-support-in-claude
  - "Protecting the wellbeing of our users" (18 Dec 2025): https://www.anthropic.com/news/protecting-well-being-of-users
- OpenAI (27 Oct 2025): https://openai.com/index/strengthening-chatgpt-responses-in-sensitive-conversations/
- Google (2022): https://blog.google/products/search/using-ai-keep-google-search-safe/
- Samaritans tech guidelines:
  - https://www.samaritans.org/about-samaritans/research-policy/internet-suicide/guidelines-tech-industry/communicating-with-users
  - …/supporting-user-wellbeing/
  - …/reducing-access-harmful-content/
- NHS:
  - https://www.nhs.uk/nhs-services/mental-health-services/where-to-get-urgent-help-for-mental-health/
  - https://www.nhs.uk/mental-health/conditions/obsessive-compulsive-disorder-ocd/symptoms/
  - https://www.nhs.uk/mental-health/conditions/bipolar-disorder/symptoms/
- Beat: https://www.beateatingdisorders.org.uk/media-centre/media-guidelines/
- UW Osher: https://kb.wisc.edu/osher/150521
- NNEDV: https://www.techsafety.org/for-technologists ; https://www.techsafety.org/considerations-app-developers

**Not opened [U]:** Illinois HB 1806; Nevada AB 406 and SB 370; Connecticut; EU Product Liability Directive text; NICE NG116; the Cochrane debriefing review; NPR on "Tessa"; the Garcia and Raine filings.
