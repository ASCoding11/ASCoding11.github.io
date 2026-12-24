#!/usr/bin/env python3
"""The tall old lofts and houses of the West Side with their steps (the zoning law of 1916 made them stand back floor by floor) -> js/city/landmarks/midwest-cakes.js, drawn by midwest8.js.
Which: what westrows.py left over as too tall for the row builders (left.json in its folder), built before 1946 and over 60 m; outlines and heights of every step from our tiles (plans.py).
RUN IT AGAIN WHENEVER THE TILES CHANGE, after westrows.py.   python3 -B westcakes.py <folder>"""
import json, os, re, sys, numpy as np, shapely.geometry as sg
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); import plans
J = lambda n: json.load(open(os.path.join(sys.argv[1], n))); OUT = os.path.join(here, '..', '..', 'js', 'city', 'landmarks', 'midwest-cakes.js')
SKIP = set(sys.argv[2:]); T = {}
src = open(os.path.join(here, 'westrows.py')).read(); walls = open(os.path.join(here, '..', '..', 'js', 'city', 'walls.js')).read()
MATS = re.findall(r"^    '([a-z]+):", walls, re.M); TONE = eval(re.search(r'TONE = (\[\(.*?\)\])\n', src).group(1)); TONE = {m: c for c, l in TONE for m in l.split()}
import tile
R = json.load(open(os.path.join(here, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1500 < a[0] < 150 and -1300 < a[1] < 1000 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']) and q[15] < 0: L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]]))
from shapely import STRtree; RT = STRtree(L)
def ring(r): return np.array(sg.polygon.orient(sg.Polygon(r), 1).exterior.coords)[:-1]
def open_(r, y):   # a court over 60 m2 stays open: the ring is cut in two through its middle, across its long way (the lowest part keeps one outline: its own court is roofed over at the street floors)
    c = [sg.Polygon(h) for h in r.interiors if sg.Polygon(h).area > 60]
    if not c or y < 12: return [r]
    c = max(c, key=lambda q: q.area); o = c.centroid; x0, z0, x1, z1 = r.bounds; g = sg.Polygon(r.exterior, [h for h in r.interiors if sg.Polygon(h).area > 60])
    H = [sg.box(x0 - 1, z0 - 1, o.x, z1 + 1), sg.box(o.x, z0 - 1, x1 + 1, z1 + 1)] if x1 - x0 > z1 - z0 else [sg.box(x0 - 1, z0 - 1, x1 + 1, o.y), sg.box(x0 - 1, o.y, x1 + 1, z1 + 1)]
    return [sg.Polygon(q.exterior) for b in H for q in plans.rings(g.intersection(b)) if q.area > 20]
out = []
for w, a, cl, y, h, c in sorted(J('left.json'), key=lambda t: t[1]):
    if y >= 1946 or h < 60 and a not in ('171 West 57', '200 West 58', '636 11 Av', '335 West 38', '325 West 37') or a in SKIP: continue
    q = plans.near(c[0], c[1], 40)[0][2]; lv = [(y0, y1, ring(r)) for y0, y1, P in plans.plan(q, 1.3, 4.5, 26) for p in P for r in open_(p, y0)]
    if np.hypot(*(q['c'] - c)) > .6 or not lv: print('not found', a); continue
    B = lv[0][2]; base = [l for l in lv if l[0] == 0]
    if len(base) > 1: print('in pieces', a); continue
    near = [o['g'] for _, _, o in plans.near(c[0], c[1], 45) if o is not q]; S = []
    for j in range(len(B)):
        p, r = B[j], B[(j + 1) % len(B)]; l = np.hypot(*(r - p))
        if l < 4: continue
        n = np.array([(r - p)[1], -(r - p)[0]]) / l; m = (p + r) / 2
        for d in (3, 6, 9, 12, 15, 18, 21):
            e = sg.Point(m + n * d)
            if d < 15 and any(g.contains(e) for g in near) or q['g'].contains(e): break
            if len(RT.query(e.buffer(2.2), predicate='intersects')): S.append(j); break
    if not S: print('no street', a); continue
    ln = [sg.LineString([B[j], B[(j + 1) % len(B)]]) for j in S]; k = 0   # as high as the street front goes straight up; what is lower stands behind
    while k + 1 < len(lv) and sum(1 for l in lv if l[0] == lv[k + 1][0]) == 1 and all(sg.LinearRing(lv[k + 1][2]).buffer(.9).intersection(l).length > .8 * l.length for l in ln): k += 1
    low = [[round(l[1], 1), [round(float(v), 1) for p in l[2] for v in p], [j for j in range(len(l[2])) if not any(m.distance(sg.Point(l[2][j])) < 1.2 and m.distance(sg.Point(l[2][(j + 1) % len(l[2])])) < 1.2 for m in ln)]] for l in lv[:k]]; dirs = [((B[(j + 1) % len(B)] - B[j])[1], -(B[(j + 1) % len(B)] - B[j])[0]) for j in S]; dirs = [np.array(d) / np.hypot(*d) for d in dirs]; tiers = []; B0 = B; B = lv[k][2]
    S = [j for j in range(len(B)) if (l := np.hypot(*(B[(j + 1) % len(B)] - B[j]))) > 3 and any(m.distance(sg.Point((B[j] + B[(j + 1) % len(B)]) / 2)) < 1 for m in ln) and any(np.dot(d, [(B[(j + 1) % len(B)] - B[j])[1] / l, -(B[(j + 1) % len(B)] - B[j])[0] / l]) > .94 for d in dirs)]
    for y0, y1, P in lv[k + 1:]:
        F = []
        for j in range(len(P)):
            e = P[(j + 1) % len(P)] - P[j]; l = np.hypot(*e)
            if l > 2.5 and any(np.dot(d, [e[1] / l, -e[0] / l]) > .94 for d in dirs): F.append(j)
        tiers.append([round(y0, 1), round(y1, 1), [round(float(v), 1) for p in P for v in p], F])
    bi = [t for t in tile.bld(c[0], c[1], 1) if np.hypot(*(t[1] - c)) < .6][0][5]; t = int(bi[1]) - 8; col = TONE.get(MATS[t], 'buff') if 0 <= t < len(MATS) else 'buff'; col = {'orange': 'terra', 'cream': 'lime', 'white': 'marble'}.get(col, col)
    out.append([a, *c, [round(float(v), 1) for p in B for v in p], round(lv[k][1], 1), col, cl, y, S, tiers, low])
open(OUT, 'w').write("/* Made by tools/landmarks/westcakes.py from the City's tax lots and its 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, x, z, outline, height of the lowest part, colour, the City's class, year, [its sides on a street], [[from, to, outline, [sides that look at a street]] ..], [[height, outline, [its sides at the back]] of what is lower behind ..]]\n  RP.Villages.CAKES = [\n" + ',\n'.join('    ' + json.dumps(o, separators=(',', ':')) for o in out) + '\n  ];\n})();\n')
import collections; print(len(out), 'buildings', sum(len(o[9]) for o in out), 'steps', os.path.getsize(OUT), 'bytes', collections.Counter(o[5] for o in out))
