"""Streets of two lanes and more with no lane line at all: the tiles have none for them. Adds records to R in assets/streets/paint.json, from the lanes in roads.json.

    node kinds.js <folder>;  python3 -B lines.py <folder> [write]          (needs numpy; after buses.py; a second run finds nothing new)

Dashes between lanes of one direction, a double yellow line between the two directions; parked cars stay where the street has them.
"""
import collections, json, os, sys
import numpy as np
D = sys.argv[1]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/'); F = A + 'streets/paint.json'
R = json.load(open(A + 'city/roads.json')); P = json.load(open(F)); N = np.array(R['N']).reshape(-1, 4) / 10; rec = {r[0] for r in P['R']}
KI = json.load(open(D + '/kinds.json')); KM = np.memmap(D + '/kinds.bin', np.uint8, 'r').reshape(-1, 512, 512)
def ground(x, z): t = KI.get('%d_%d' % (x // 256, z // 256)); return 255 if t is None else int(KM[t, int(z % 256 * 2), int(x % 256 * 2)])
G = collections.defaultdict(list); n = collections.Counter(); left = []
for q in json.load(open(D + '/lines.json')): G[int(q[0] // 32), int(q[1] // 32)].append(q)
for i, e in enumerate(R['E']):
    name = R['names'][e[2]]; f, r = e[16], e[17]
    if e[3] != 0 or not e[4] or i in rec or len(e[18]) % 2 or len(f) + len(r) < 2 or any(w in name for w in ('Drive', 'Transverse', 'Loop', 'Alley', ' Rd', ' Ln')): continue
    p = [N[e[0]][:2]]; c = np.round(p[0] * 10)
    for k in range(0, len(e[18]), 2): c = c + e[18][k:k + 2]; p.append(c / 10)
    p.append(N[e[1]][:2]); S = [np.hypot(*(b - a)) for a, b in zip(p, p[1:])]; L = sum(S)
    if L < 45 or not (-1700 < p[0][0] < 3000 and -5300 < p[0][1] < 6900) or p[0][0] > 2450 and p[0][1] < 3300: continue
    def at(s):
        for a, b, l in zip(p, p[1:], S):
            if s <= l: u = (b - a) / l; return a + u * s, np.array([-u[1], u[0]])
            s -= l
    def lined():
        for s in np.arange(12, L - 12, 4):
            m, v = at(s)
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    for q in G[int(m[0] // 32) + a, int(m[1] // 32) + b]:
                        d = np.array(q[:2]) - m
                        if abs(d @ v) < 8 and abs(d @ np.array([v[1], -v[0]])) < 2.5: return True
    if lined(): continue
    # every lane on flat road, or it is left alone
    ok = np.mean([ground(*(at(s)[0] + at(s)[1] * (o / 100 + w))) == 0 for s in np.arange(12, L - 12, 4) for o in f + r for w in (-1.2, 1.2)])
    if ok < .97: left.append((i, name, round(float(ok), 2))); continue
    B = [[17, o, 210, 0] for o in f + r]
    for l in (sorted(f), sorted(r)): B += [[1, round((a + b) / 2), 13, 0] for a, b in zip(l, l[1:])]
    if f and r: B.insert(0, [2, round((min(f) + max(r)) / 2), 42, 0])
    m, _ = at(L / 2); P['R'].append([i, round(m[0] * 10), round(m[1] * 10), f, r, -(e[5] - 118) if e[7] & 1 else 0, e[6] - 118 if e[7] & 2 else 0, B]); n[name] += 1
print(sum(n.values()), 'streets given lines:', dict(n)); print('left alone, lanes not on flat road:', left)
if 'write' in sys.argv: json.dump(P, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)
