"""Which fronts south of 59th Street are still ordinary buildings (the City's outline, height and material, but a facade from the common set)?

    OUT=/tmp/cuts.json Q=low node tests/play.js tests/cuts.js            once, after every merge
    python3 -B tools/landmarks/plain.py /tmp/cuts.json                   the streets with the most of them, in metres of front
    python3 -B tools/landmarks/plain.py /tmp/cuts.json "2 Av"            that street from uptown to downtown (or west to east), block by block, side by side:
                                                                         where, metres of front, height, form (js/city/facade.js) of each one
    python3 -B tools/landmarks/plain.py /tmp/cuts.json "2 Av" 900 1800   only between those z (or, for a cross street, those x)

Start with the avenues and the wide cross streets: that's where people drive, and what they know.
"""
import collections, glob, json, math, os, re, sys
import numpy as np
import tile

HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, '..', '..', '')
cell = collections.defaultdict(list)
for c in json.load(open(sys.argv[1])):
    for a in range(int((c[0] - c[2]) // 64), int((c[0] + c[2]) // 64) + 1):
        for b in range(int((c[1] - c[2]) // 64), int((c[1] + c[2]) // 64) + 1): cell[a, b].append(c)


def made(x, z): return any(math.hypot(c[0] - x, c[1] - z) < c[2] for c in cell.get((int(x // 64), int(z // 64)), ()))
def away(x, z): return z < -1125 or x > 2750 or x > 2050 and (z > 5300 or z < 0) or x > 1500 and z > 5750      # Brooklyn, Queens, the island in the river


R = json.load(open(G + 'assets/city/roads.json')); names = R['names']; N = np.array(R['N']).reshape(-1, 4) / 10; E = R['E']
seg = collections.defaultdict(list)
for i, e in enumerate(E):
    if e[3] not in (0, 4) or e[15] >= 0: continue
    p = N[e[0]][:2]; pts = [p]; inn = e[-1]
    for k in range(0, len(inn) - 1, 2): p = p + np.array(inn[k:k + 2]) / 10; pts.append(p)
    pts.append(N[e[1]][:2])
    for p, q in zip(pts, pts[1:]):
        l = float(np.hypot(*(q - p)))
        if l < 0.5: continue
        for t in np.linspace(0, 1, max(2, int(l / 24) + 2)):
            c = p + (q - p) * t; seg[int(c[0] // 64), int(c[1] // 64)].append((i, p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l, e[5] / 100, e[6] / 100))

rows = []      # street, side, x, z, metres, height, form, by hand
for f in glob.glob(tile.D + '*.bin'):
    tx, tz = map(int, re.findall(r'(-?\d+)_(-?\d+)\.bin', f)[0])
    if tz * 256 + 256 < -1130 or tz > 27 or tx < -8 or tx > 11: continue
    t = tile.load(tx, tz); ox, oz = tx * 256 + 128, tz * 256 + 128; at = 0
    if 'wX' not in t: continue
    for b in range(len(t['bI'])):
        nw = t['bC'][b][0]; W = t['wX'][at:at + nw] / 64. + [ox, oz, ox, oz]; Y = t['wY'][at:at + nw] / 64.; at += nw
        if nw == 0: continue
        c = t['bX'][b] / 64. + [ox, oz]
        if away(*c): continue
        front = collections.Counter()
        for w, y in zip(W, Y):
            l = math.hypot(w[2] - w[0], w[3] - w[1])
            if l < 2 or min(y) > 4.5: continue
            mx, mz, ux, uz, best = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2, (w[2] - w[0]) / l, (w[3] - w[1]) / l, None
            for a in (-1, 0, 1):
                for d in (-1, 0, 1):
                    for i, px, pz, vx, vz, L, wl, wr in seg.get((int(mx // 64) + a, int(mz // 64) + d), ()):
                        if abs(vx * ux + vz * uz) < 0.94: continue
                        k = (mx - px) * vx + (mz - pz) * vz
                        if k < -3 or k > L + 3: continue
                        off = -(mx - px) * vz + (mz - pz) * vx; far = abs(off) - (wr if off > 0 else wl)
                        if 0 < far < 14 and (best is None or far < best[0]): best = (far, names[E[i][2]], ('w' if off * vz > 0 else 'e') if abs(vz) > abs(vx) else ('s' if off * vx > 0 else 'n'))
            if best: front[best[1:]] += l
        for (n, side), l in front.items(): rows.append((n, side, float(c[0]), float(c[1]), l, float(t['bH'][b][0] / 64.), int(t['bI'][b][0]), made(*c)))

if len(sys.argv) < 3:
    by = collections.defaultdict(lambda: [0, 0])
    for r in rows: by[r[0]][0] += r[4]; by[r[0]][1] += 0 if r[7] else r[4]
    A = sum(v[0] for v in by.values()); P = sum(v[1] for v in by.values())
    print('all fronts south of 59th Street: %.0f km, still ordinary: %.0f km (%.0f%%)' % (A / 1000, P / 1000, 100 * P / A))
    for n, (a, p) in sorted(by.items(), key=lambda q: -q[1][1])[:90]: print('%-26s %5.0f m of %5.0f m   %3.0f%%' % (n, p, a, 100 * p / a))
else:
    L = [r for r in rows if r[0] == sys.argv[2]]; ax = 3 if L and L[0][1] in 'we' else 2; lo, hi = (float(v) for v in sys.argv[3:5]) if len(sys.argv) > 4 else (-1e9, 1e9)
    for side in ('we' if ax == 3 else 'ns'):
        l = sorted((r for r in L if r[1] == side and lo <= r[ax] <= hi), key=lambda r: r[ax]); print('--- %s, %s side: %.0f m of %.0f m still ordinary' % (sys.argv[2], {'w': 'west', 'e': 'east', 'n': 'north', 's': 'south'}[side], sum(r[4] for r in l if not r[7]), sum(r[4] for r in l)))
        for r in l:
            if not r[7]: print('%7.1f,%7.1f  %3.0f m of front  %3.0f m high  form %d' % (r[2], r[3], r[4], r[5], r[6]))
