# Brain dump

Write or dictate everything on your mind, in any order and any state. bullet.in saves it first; when you press **Sort it**, Claude proposes new cards, changes to cards you already have, and things to keep off the board. You tick what you want, add it in one step, and one Undo reverses the batch. Nothing reaches the board without your say.

Status: designed and stress-tested, and being built in the PRs listed in the spec's §10. [`docs/HANDOFF.md`](../HANDOFF.md) says which are in. It's Phase 3 of the roadmap, ahead of the email and GitHub-mention sources, because it builds the AI client, review panel, accept and undo, and spend cap they need. The owner confirmed that order, and accepted every recommended default in the spec's §11, on 2026-12-18.

## Read in this order

1. **[`spec.md`](spec.md)**: the product and engineering spec. §1 (summary and principles) and §11 (the owner's decisions) are the parts to read first; §2 covers what the research supports and what it doesn't; §10 is the delivery plan in 12 pull requests.
2. **[`prompt/`](prompt/README.md)**: the extraction prompt to ship (version 3), its output schema, the full request, and why each rule is there.
3. **[`eval/`](eval/README.md)**: how three prompt versions were tested on 48 messy dumps, blind-graded, with results per dump and what version 3 still gets wrong.

## Background

The research and design files predate the roadmap decision. Where they call the email and GitHub-mention sidebar "Phase 3", it's now Phase 4.

| File | What it covers |
|---|---|
| [`research/psychology.md`](research/psychology.md) | Cognitive offloading, implementation intentions, worry, expressive writing, procrastination; what holds up and what didn't replicate |
| [`research/neurodivergence.md`](research/neurodivergence.md) | ADHD, autism, anxiety, depression, dyslexia, OCD, trauma and eating disorders; accessibility |
| [`research/products.md`](research/products.md) | Todoist Ramble, Mem, Goblin Tools, Saner and others; patterns worth copying and avoiding |
| [`research/ai.md`](research/ai.md) | The extraction pipeline, model choice, dates, duplicates, failure handling |
| [`research/codebase.md`](research/codebase.md) | How the feature fits today's code, with file and line references |
| [`research/gap-real-dump-corpus.md`](research/gap-real-dump-corpus.md) | What real dumps contain and how people phrase them |
| [`research/gap-capture-and-voice-stack.md`](research/gap-capture-and-voice-stack.md) | Capture surfaces, dictation and speech-to-text for a self-hosted app |
| [`research/gap-lifecycle-habit-measurement.md`](research/gap-lifecycle-habit-measurement.md) | Onboarding, habit, decay, return and how to measure whether it helps |
| [`research/gap-legal-policy-safety-governance.md`](research/gap-legal-policy-safety-governance.md) | Privacy law, Anthropic's policies, crisis handling |
| [`research/critic-weak-claims.md`](research/critic-weak-claims.md) | Claims a critic found weak or conflicting, and how the spec resolved them |
| [`design/lens-experience.md`](design/lens-experience.md), [`design/lens-ai.md`](design/lens-ai.md), [`design/lens-platform.md`](design/lens-platform.md) | Three independent designs (experience, AI pipeline, platform) that the spec merges |

The research and designs were written by Claude agents in December 2026 and cite their sources. The spec records where they conflicted and which way each conflict went. It's an organizing tool, not therapy or treatment; §2.4 and §7.5 say what it can't promise.
