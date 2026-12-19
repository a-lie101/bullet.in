# Overfitting check: lists 2- to 4-word phrases, names and numbers that a prompt
# shares with the test dumps, so a revision can be checked for copied test wording.
# Usage: python3 -I overlap.py <work>/design <prompt.txt>
# <work>/design holds the case files under their working names (see ../README.md, "Rerunning it"):
# test-cases.json = cases/original.json, heldout-cases.json = cases/heldout-1.json.
# Add heldout2-cases.json (cases/heldout-2.json) to the file list below to check held-out set 2 too.
import json, re, sys
design = sys.argv[1]
prompt = open(sys.argv[2]).read()
texts = {}
for f in ['test-cases.json', 'heldout-cases.json']:
    for c in json.load(open(f'{design}/{f}')):
        t = c['dump'] + '\n' + '\n'.join(b['title'] for b in c.get('board', []))
        texts[c['id']] = t
def toks(s):
    return re.findall(r"[a-z0-9#$€£'’]+", s.lower().replace('’', "'"))
ptoks = toks(prompt)
dump_ng = {}
for cid, t in texts.items():
    tt = toks(t)
    for n in (2, 3, 4):
        for i in range(len(tt) - n + 1):
            dump_ng.setdefault(tuple(tt[i:i+n]), set()).add(cid)
stop = set("the a an of to and or in on is it its for with as by at be that this not no if from their they them one".split())
hits = {}
for n in (4, 3, 2):
    for i in range(len(ptoks) - n + 1):
        g = tuple(ptoks[i:i+n])
        if g in dump_ng:
            if n == 2 and (g[0] in stop or g[1] in stop):
                continue
            hits.setdefault(g, dump_ng[g])
for g, ids in sorted(hits.items(), key=lambda x: (-len(x[0]), x[0])):
    print(len(g), ' '.join(g), sorted(ids))
# single distinctive tokens: names, numbers
print('--- single tokens (capitalised or numeric) in prompt also in dumps ---')
pwords = set(re.findall(r"\b[A-Z][a-z]+\b|\b\d+\w*\b", prompt))
for w in sorted(pwords):
    ids = [cid for cid, t in texts.items() if re.search(r'\b' + re.escape(w) + r'\b', t, re.I)]
    if ids:
        print(w, ids)
