"""Which of the Yards' open lots (assets/yards/lots.json) lie in a park of ours: python3 tools/parks/lots.py  ->  assets/parks/lots.json, [x, z ...] in quarter metres.
The parks bring their own railings, benches and lamps, so the Yards leave these alone (parks.js). Run it again when either side has changed. Our own files only."""
import json, os
from collections import Counter
D = json.load(open('assets/yards/lots.json')); I = json.load(open('assets/parks/index.json')); TILE = 256
def inside(q, x, z):
    on = False; n = len(q)
    for i in range(0, n, 2):
        j = (i + 2) % n
        if (q[i + 1] > z) != (q[j + 1] > z) and x < q[i] + (z - q[i + 1]) / (q[j + 1] - q[i + 1]) * (q[j] - q[i]): on = not on
    return on
P = []
for k in I:
    J = json.load(open(f'assets/parks/{k}.json')); b = J['b']
    P.append((k, b, [[[v / 100 + b[i & 1] for i, v in enumerate(r)] for r in g[2:]] for g in J['g']]))
def park(x, z):
    for k, b, g in P:
        if b[0] <= x < b[2] and b[1] <= z < b[3] and any(inside(r[0], x, z) and not any(inside(h, x, z) for h in r[1:]) for r in g): return k
out = []; C = Counter()
for t, A in D.items():
    if '_' not in t: continue
    tx, tz = (int(v) * TILE for v in t.split('_'))
    for i in range(0, len(A), 7):
        x, z = tx + A[i + 1] / 4, tz + A[i + 2] / 4; k = park(x, z)
        if k: out += [round(x * 4), round(z * 4)]; C[k] += 1
json.dump(out, open('assets/parks/lots.json', 'w'), separators=(',', ':')); print(len(out) // 2, 'lots', dict(C))
