# Stress-test raw data

Every model output and judge verdict behind the tables in [`../README.md`](../README.md), saved so the numbers can be rechecked or the judging redone without rerunning Haiku. Local paths are replaced with `<work>` (the working folder with `design/` and `runs/`), `<repo>`, `<home>` and `<claude-project-dir>`.

| Folder or file | What it holds |
|---|---|
| `workflow-results/` | Each Claude Code workflow's agent results, as `{label, result}` pairs. Labels: `v1:BD-03:2` is version 1 on BD-03, run 2; `judge:<set>:<case>` is a judge verdict; `revise:vN` is the prompt engineer's next version and notes. |
| `workflow-results/r1-v1-haiku-runs.json` | Round 1: version 1 on all 24 original dumps (48 runs) |
| `workflow-results/r1-open-judges-and-v2-revision.json` | Round 1: open (not blind) judging of version 1, and the version 2 revision |
| `workflow-results/r1-v2-haiku-runs-and-heldout-1.json` | Round 1: version 2 on the original dumps, and the writing of held-out set 1 |
| `workflow-results/r1-heldout-1-runs-and-blind-judges-original.json` | Round 1: versions 1 and 2 on held-out set 1, and blind v1-vs-v2 judging of the original set |
| `workflow-results/r1-blind-judges-heldout-1.json` | Round 1: blind v1-vs-v2 judging of held-out set 1 |
| `workflow-results/r2-v3-revision-and-heldout-2.json` | Round 2: the version 3 revision, its overfitting review, and the writing and checking of held-out set 2 |
| `workflow-results/r2-v3-and-v2-haiku-runs.json` | Round 2: version 3 on all 48 dumps, and version 2 on held-out set 2 |
| `workflow-results/r2-blind-judges-all-sets.json` | Round 2: blind v2-vs-v3 judging of all 48 dumps |
| `outputs/` | Haiku outputs in the harness's input format (`{"runs":[{"id","rep","output"}]}`), for `check-runs.mjs` |
| `judged/` | Round 2 judge results per set, as `unblind.py` reads them |
| `blind-keys/` | Which hidden label (A to D) was which version and run, per case |
| `r1-open-verdicts/`, `blind-v3h2/` | Judge verdicts rendered as Markdown (only these two sets survived; the rest are in `workflow-results/`) |
| `expect/` | Per-case expectations that `write-requests.mjs` derives from the case files |
| `workflows/` | The Claude Code Workflow scripts that ran each step, including the research and design runs that wrote `../../research/` and `../../design/`. They need Claude Code's Workflow tool and a `<work>` folder; `wf-haiku-runs.js` is the reusable runner. |

The rendered per-run review files and request files aren't kept: `write-requests.mjs` and `check-runs.mjs` in [`../harness/`](../harness/) rebuild them from the case files and `outputs/`.
