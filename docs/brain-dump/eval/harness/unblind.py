# Usage: python3 -I unblind.py <workflow-output> <set>
import json, sys, collections
out, st = sys.argv[1], sys.argv[2]
d = json.load(open(out)); r = d.get('result', d)
key = json.load(open(f'runs/blind-{st}-key.json'))
per = collections.defaultdict(lambda: collections.Counter())
cases = {}
for v in r['verdicts']:
    cid = v['caseId']; gold = len(v['goldItems'])
    cases[cid] = {}
    for run in v['runs']:
        ver = key[cid][run['label']].split('.')[0]
        c = per[ver]
        c['runs'] += 1; c['pass'] += run['pass']; c['score'] += run['score']
        c['majors'] += len(run['majors']); c['gold'] += gold
        c['found'] += run['goldFound']; c['foundTicked'] += run['goldFoundTicked']
        c['ticked'] += run['tickedTotal']; c['tickedWrong'] += len(run['tickedWrong'])
        cases[cid].setdefault(ver, []).append(run)
    best = v['best'][0] if v['best'] else None
    if best: per[key[cid][best].split('.')[0]]['bestOf4'] += 1
print(f'set {st}: {len(cases)} cases')
for ver in sorted(per):
    c = per[ver]
    print(f"{ver}: pass {c['pass']}/{c['runs']}, mean score {c['score']/c['runs']:.2f}, majors {c['majors']}, "
          f"recall {c['found']}/{c['gold']} = {c['found']/c['gold']:.1%}, ticked recall {c['foundTicked']/c['gold']:.1%}, "
          f"precision of ticked {1-c['tickedWrong']/max(c['ticked'],1):.1%} ({c['tickedWrong']} wrong of {c['ticked']}), best-of-4 in {c['bestOf4']} cases")
wins = collections.Counter()
for cid, vs in sorted(cases.items()):
    s = {ver: sum(x['score'] for x in runs)/len(runs) for ver, runs in vs.items()}
    p = {ver: sum(x['pass'] for x in runs) for ver, runs in vs.items()}
    a, b = sorted(vs)
    diff = s[b] - s[a]
    wins[b if diff > 0 else a if diff < 0 else 'tie'] += 1
    flag = '' if abs(diff) < 1 else (f'  <- {b} better' if diff > 0 else f'  <- {a} better')
    print(f"  {cid}: {a} {s[a]:.1f} ({p[a]}/{len(vs[a])} pass)  {b} {s[b]:.1f} ({p[b]}/{len(vs[b])} pass){flag}")
print('per-case mean score:', dict(wins))
for cid, vs in sorted(cases.items()):
    for ver, runs in sorted(vs.items()):
        for x in runs:
            for m in x['majors']: print(f'MAJOR {cid} {ver}: {m[:300]}')
