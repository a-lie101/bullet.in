export const meta = {
  name: 'brain-dump-v3-runs',
  description: 'Run prompt v3 on Haiku for all 48 test dumps, and v2 on the second held-out set, twice each',
  phases: [{ title: 'Runs', detail: 'Haiku stands in for the API call on each request file' }],
}
const RUNS = { scriptPath: '<work>/wf-haiku-runs.js' }
const BD = Array.from({ length: 24 }, (_, i) => `BD-${String(i + 1).padStart(2, '0')}`)
const HO = Array.from({ length: 12 }, (_, i) => `HO-${String(i + 1).padStart(2, '0')}`)
const H2 = Array.from({ length: 12 }, (_, i) => `H2-${String(i + 1).padStart(2, '0')}`)
phase('Runs')
const [v3, v2h2] = await Promise.all([
  workflow(RUNS, { version: 'v3', reps: 2, ids: [...BD, ...HO, ...H2], extraFlags: ['date_hedged'] }),
  workflow(RUNS, { version: 'v2', reps: 2, ids: H2 }),
])
return { v3: v3 ? v3.runs : [], v2h2: v2h2 ? v2h2.runs : [] }
