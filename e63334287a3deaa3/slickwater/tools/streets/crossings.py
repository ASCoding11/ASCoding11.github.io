"""Crossings still missing at Manhattan's lights: where an island lies in the way, or the lanes' middle is on one, paint.py found no flat road from curb to curb. Adds to X in assets/streets/paint.json.

    node kinds.js <folder>;  python3 -B crossings.py <folder> [write]          (needs numpy; after paint.py and buses.py; a second run finds nothing new)

At every street that meets a junction with lights and has no crossing within 9 m of where one belongs: one strip from the outer curb to the outer curb. The raised islands stand on top of it and leave the parts between.
"""
import collections, json, math, os, sys
import numpy as np
D = sys.argv[1]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/'); F = A + 'streets/paint.json'
R = json.load(open(A + 'city/roads.json')); P = json.load(open(F)); N = np.array(R['N']).reshape(-1, 4) / 10; rec = {r[0]: r for r in P['R']}
KI = json.load(open(D + '/kinds.json')); KM = np.memmap(D + '/kinds.bin', np.uint8, 'r').reshape(-1, 512, 512)
def ground(x, z): t = KI.get('%d_%d' % (x // 256, z // 256)); return 255 if t is None else int(KM[t, int(z % 256 * 2), int(x % 256 * 2)])
C = [q[:3] for q in json.load(open(D + '/cross.json'))] + [[(q[0] + q[2]) / 20, (q[1] + q[3]) / 20, math.hypot(q[2] - q[0], q[3] - q[1]) / 10] for q in P['X']]; S = json.load(open(D + '/stops.json'))
def cells(L):
    g = collections.defaultdict(list)
    for q in L: g[int(q[0] // 32), int(q[1] // 32)].append(q)
    return lambda x, z: [q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in g[int(x // 32) + i, int(z // 32) + j]]
near, stop = cells(C), cells(S); deg = collections.Counter(n for e in R['E'] for n in e[:2]); out = []; names = collections.Counter(); why = collections.Counter()
def cr(a, b): return a[0] * b[1] - a[1] * b[0]
def manhattan(x, z): return -1700 < x < 3000 and -5300 < z < 6900 and not (x > 2450 and z < 3300)
for i, e in enumerate(R['E']):
    name = R['names'][e[2]]
    if e[3] > 1 or not e[4] or any(w in name for w in ('Drive', 'Dr ', 'Connector', 'Transverse', 'Loop', 'Entrance', 'Exit', 'Unnamed', 'Alley', 'Bridge', 'Tunnel', 'Approach', 'Expy', 'Ramp', 'Pkwy')) or not (e[16] or e[17]) or len(e[18]) % 2: continue
    if e[3] == 1 and name not in ('West St', '12 Av', '11 Av'): continue
    p = [np.array(N[e[0]][:2])]; c = np.round(p[0] * 10)
    for k in range(0, len(e[18]), 2): c = c + e[18][k:k + 2]; p.append(c / 10)
    p.append(np.array(N[e[1]][:2])); L = sum(np.hypot(*(b - a)) for a, b in zip(p, p[1:]))
    if L < 30 or not manhattan(*p[0]): continue
    f, r = (rec[i][3], rec[i][4]) if i in rec else (e[16], e[17]); lanes = [v / 100 for v in f + r]
    for end in (0, 1):
        n = e[end]
        if N[n][3] <= 0 or deg[n] < 3: continue
        q = p if end == 0 else p[::-1]; sg = 1 if end == 0 else -1; d0 = max(e[11 + end] / 100, 3); found = None
        def at(s):
            for a, b in zip(q, q[1:]):
                l = np.hypot(*(b - a))
                if s <= l: u = (b - a) / l; return a + u * s, u
                s -= l
            return q[-1], u
        rows = []
        for s in np.arange(d0 + 1, min(d0 + 15, L * .45), .5):
            m, u = at(s); v = np.array([-u[1], u[0]]) * sg; g = lambda o: ground(*(m + v * o)); o = lanes[len(lanes) // 2]
            if g(o) != 0: rows.append(None); continue
            ends = []
            for d in (-1, 1):
                x = o; far = None
                while abs(x - o) < 26:
                    x += .25 * d
                    if g(x) != 0:
                        if far is None: far = x
                        # an island only if there is road again within 6 m, still on this street
                        j = next((y for y in np.arange(.5, 6, .25) if g(x + y * d) == 0), None); w = max((abs(t) for t in lanes), default=0) + 4
                        if j is None or abs(x + j * d) > w: far = x; break
                        x += j * d; far = None
                ends.append(far)
            rows.append((s, ends[0], ends[1], m, v) if None not in ends else None)
        for a, b in zip(rows, rows[4:]):
            if a and b and abs((a[2] - a[1]) - (b[2] - b[1])) < .8 and 5 < a[2] - a[1] < 34: found = b; break
        if not found: why['no clear curbs'] += 1; continue
        s, o0, o1, m, v = found; mid = m + v * (o0 + o1) / 2; a, b = m + v * o0, m + v * o1; w = o1 - o0
        if any(abs(np.dot(np.array(c[:2]) - mid, v)) < w / 2 + c[2] / 2 and abs(cr(v, np.array(c[:2]) - mid)) < 9 for c in near(*mid)): why['has one'] += 1; continue
        if any(np.hypot((x[0] + x[2]) / 20 - mid[0], (x[1] + x[3]) / 20 - mid[1]) < 9 for x in out): continue
        comes = (f and not r) if end else (r and not f); has = any(abs(np.dot(np.array(c[:2]) - mid, v)) < w / 2 and abs(cr(v, np.array(c[:2]) - mid)) < 10 for c in stop(*mid))
        if N[n][2] < 1.5: out.append([int(round(k * 10)) for k in (*a, *b)] + ([1] if comes and not has else [])); names[name] += 1
print(len(out), 'more;', dict(why)); print(names.most_common(60)); print(out[:12])
if 'write' in sys.argv: P['X'] += out; json.dump(P, open(F, 'w'), separators=(',', ':'), ensure_ascii=False)
