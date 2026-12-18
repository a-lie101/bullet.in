export const meta = {
  name: 'brain-dump-judge-v2-v3',
  description: 'Grade v2 against v3 blind on all 48 test dumps (24 original, 12 held-out, 12 held-out set 2)',
  phases: [{ title: 'Blind judge', detail: 'one Opus judge per dump grades four runs without knowing their version' }],
}
const JUDGE = { scriptPath: '<claude-project-dir>' }
const ids = (p, n) => Array.from({ length: n }, (_, i) => `${p}-${String(i + 1).padStart(2, '0')}`)
phase('Blind judge')
const [bd, ho, h2] = await Promise.all([
  workflow(JUDGE, { judgeSet: 'v3bd', judgeIds: ids('BD', 24), labels: ['A', 'B', 'C', 'D'], runHeldout: false }),
  workflow(JUDGE, { judgeSet: 'v3ho', judgeIds: ids('HO', 12), labels: ['A', 'B', 'C', 'D'], runHeldout: false }),
  workflow(JUDGE, { judgeSet: 'v3h2', judgeIds: ids('H2', 12), labels: ['A', 'B', 'C', 'D'], runHeldout: false }),
])
return { v3bd: bd, v3ho: ho, v3h2: h2 }
