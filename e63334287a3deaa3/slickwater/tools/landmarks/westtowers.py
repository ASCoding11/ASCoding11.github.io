#!/usr/bin/env python3
"""The West Side's newer towers, 34th to 59th Street (built since 1946) -> js/city/landmarks/midwest-towers.js, drawn by midwest10.js.
Which: what westrows.py left over (left.json), over 24 m, that nobody has made by hand. Outlines and heights of every level, storey height: our tiles (plans.py, tile.py). Wall: the
material measured in the aerial photos (js/city/walls.js). Balconies: balcony.json (westbalcony.py). Class and year: the City's tax lots (PLUTO).
RUN IT AGAIN WHENEVER THE TILES CHANGE, after westrows.py.   python3 -B westtowers.py <folder> [addresses to skip]"""
import json, os, re, sys, collections, numpy as np, shapely.geometry as sg
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); import plans, tile
from shapely import STRtree
J = lambda n: json.load(open(os.path.join(sys.argv[1], n))); LM = os.path.join(here, '..', '..', 'js', 'city', 'landmarks'); OUT = os.path.join(LM, 'midwest-towers.js'); SKIP = {'677 11 Av'} | set(sys.argv[2:])   # (a dealer's house in midwest9.js)
MAT = [[f.strip() for f in l.split('|')] for l in re.findall(r"^    '([a-z]+: .*?)',?$", open(os.path.join(LM, '..', 'walls.js')).read(), re.M)]
BAL = J('balcony.json') if os.path.exists(os.path.join(sys.argv[1], 'balcony.json')) else {}
hand = np.array([[float(a), float(b)] for f in os.listdir(LM) if f.startswith(('midwest', 'timessquare', 'towers', 'midtown', 'plaza')) and f not in ('midwest-towers.js', 'midwest-rows.js', 'midwest-blocks.js') for m in re.findall(r'cut: \[(\[.*?\])\]', open(os.path.join(LM, f)).read()) for a, b in re.findall(r'\[(-?[\d.]+), (-?[\d.]+),', m)])
cakes = open(os.path.join(LM, 'midwest-cakes.js')).read()
R = json.load(open(os.path.join(here, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1500 < a[0] < 150 and -1300 < a[1] < 1000 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']) and q[15] < 0: L.append(sg.LineString([a[:2], b[:2]]))
RT = STRtree(L); ring = lambda r: np.array(sg.polygon.orient(sg.Polygon(r), 1).exterior.coords)[:-1]; flat = lambda P: [round(float(v), 1) for p in P for v in p]; out = []
for w, a, cl, y, h, c in sorted(J('left.json'), key=lambda t: t[1]):
    if y < 1946 or h < 24 or a in SKIP or 'Broadway' in a and a not in ('1407 Broadway', '1652 Broadway') or '"%s"' % a in cakes or np.hypot(*(hand - c).T).min() < 2: continue
    bi = [t[5] for t in tile.bld(c[0], c[1], 1) if np.hypot(*(t[1] - c)) < .6]; q = min((o for _, _, o in plans.near(c[0], c[1], 60)), key=lambda o: np.hypot(*(np.array(o['c']) - c)))
    if not bi or np.hypot(*(q['c'] - c)) > .6: print('not found', a); continue
    bi = bi[0]; fh = bi[4] / 50 + 2; t = int(bi[1]) - 8; m = MAT[t] if 0 <= t < len(MAT) else MAT[10]; near = [o['g'] for _, _, o in plans.near(c[0], c[1], 70) if o is not q]
    lv = [(y0, y1, [ring(r) for r in P]) for y0, y1, P in plans.plan(q, 1.3, 4.5, 26)]; S = []; B = []; T = []; ids = {}
    for li, (y0, y1, P) in enumerate(lv):
        for ri, C in enumerate(P):
            ids[li, ri] = len(T); T.append([round(y0, 1), round(y1, 1), flat(C)])
            for j in range(len(C)):
                p, e = C[j], C[(j + 1) % len(C)] - C[j]; l = np.hypot(*e); n = np.array([e[1], -e[0]]) / l
                if y0 > 0 or l < 6 or max(abs(n)) < .985: continue
                for d in (3, 6, 9, 12, 15, 18, 21):
                    pt = sg.Point(p + e / 2 + n * d)
                    if d < 15 and any(g.contains(pt) for g in near) or q['g'].contains(pt): break
                    if len(RT.query(pt.buffer(2.2), predicate='intersects')): x, z = p + e / 2; S.append(['ew'[int(n[0] < 0)] if abs(n[0]) > .9 else 'sn'[int(n[1] < 0)], round(float(x), 2), round(float(z), 2), round(float(l), 1)]); break
    if cl[0] in 'RD':
        for li, ri, i, u0, u1, d, l in BAL.get(a, []):
            C = lv[li][2][ri] if li < len(lv) and ri < len(lv[li][2]) else []
            if i >= len(C): continue
            p, e = C[i], C[(i + 1) % len(C)] - C[i]; L1 = np.hypot(*e); n = np.array([e[1], -e[0]]) / L1; mid = sg.Point(p + e / L1 * (u0 + u1) / 2 + n * 3)
            if abs(L1 - l) > .5 or not 1.9 < u1 - u0 < 9 or d < 1.1 or lv[li][1] - lv[li][0] < 8 * fh or any(g.contains(mid) for g in near) or q['g'].contains(mid): continue
            B.append([ids[li, ri], i, u0, u1, min(d, 1.9)])
    if a == '461 West 34': m = next(q for q in MAT if q[0].split(':')[0] == 'deepblue')   # blue glass on its photographs
    glass = '%' if m[0].split(':')[0] in ('bronze', 'bronzelight', 'blackglass', 'blackmetal', 'greyglass', 'aluminium', 'steel', 'whitemetal', 'champagne', 'greenglass', 'seagreen', 'blueglass', 'deepblue', 'paleglass', 'clearglass', 'silvermirror', 'bluemirror', 'goldglass', 'copperglass') else ''
    out.append([a, round(float(c[0]), 1), round(float(c[1]), 1), cl, y, m[0].split(':')[0], glass and 1 or 0, re.sub('mix$|buff$', '', m[0].split(': ')[1]), m[1], m[2].split()[0], round(float(fh), 2), T, S, B])
open(OUT, 'w').write("/* Made by tools/landmarks/westtowers.py from the City's 3D model and tax lots, the aerial photos and the laser scan. Don't edit. */\n(function () {\n  'use strict';\n  // [address, x, z, the City's class, year, wall, 1 glass, its scan, its colour, the frames' or panels' colour, storey, [[from, to, outline] ...], street sides [[side, x, z, length] ...], balconies [[level, side, from, to, depth] ...]]\n  RP.Villages.WTOWERS = [\n" + ',\n'.join('    ' + json.dumps(o, separators=(',', ':')) for o in out) + "\n  ];\n})();\n")
print(len(out), 'towers', sum(len(o[11]) for o in out), 'levels', sum(len(o[13]) for o in out), 'stacks of balconies on', sum(1 for o in out if o[13]), os.path.getsize(OUT), 'bytes', collections.Counter(o[5] for o in out), 'no street:', [o[0] for o in out if not o[12]])
