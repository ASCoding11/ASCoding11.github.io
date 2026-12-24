#!/usr/bin/env python3
"""Hell's Kitchen's churches, schools, firehouses, stages and clubs, 34th to 59th Street west of Eighth Avenue -> js/city/landmarks/midwest-public.js, drawn by midwest11.js.
Which: the City's tax lots of class I J M N P W Y that nobody has made yet (cuts.json from tests/cuts.js); what kind of front each gets stands in KIND (else by its class). Outlines and
heights: our tiles; wall: the material measured in the aerial photos.   python3 -B westpublic.py <folder with pluto.json> <cuts.json, taken without midwest-public> <top.npy>"""
import json, os, re, sys, collections, numpy as np, shapely.geometry as sg
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, '..', 'city')]; from common import wll; import plans, tile
from shapely import STRtree
LM = os.path.join(here, '..', '..', 'js', 'city', 'landmarks'); C = json.load(open(sys.argv[2])); XY = np.array([c[:2] for c in C if not str(c[3]).startswith('wpub')])
MAT = [[f.strip() for f in l.split('|')] for l in re.findall(r"^    '([a-z]+: .*?)',?$", open(os.path.join(LM, '..', 'walls.js')).read(), re.M)]
# kind: g pointed church, r round-arched church, s school, f firehouse, p precinct, t theatre, o studio, c club or house, h hall; then a name (public and historic ones keep theirs, the others are ours)
KIND = {'423 WEST 46': ('g', "ST. CLEMENT'S"), '308 WEST 46': ('g', "ST. LUKE'S"), '451 WEST 51': ('r', 'SACRED HEART OF JESUS'), '503 WEST 40': ('g2', 'STS. CYRIL AND METHODIUS'), '342 WEST 53': ('r', 'ST. BENEDICT THE MOOR'), '525 WEST 44': ('s', 'P.S. 51'), '770 10': ('s', 'P.S. 111'),
        '357 WEST 35': ('p', ''), '306 WEST 54': ('p', ''), '413 WEST 46': ('c', 'HARTLEY HOUSE'), '315 WEST 34': ('h', 'MANHATTAN OPERA HOUSE'), '786 JOE': None, '800 JOE': None, '608 WEST 40': None, '549 WEST 52': None, '408 WEST 40': ('r', ''), '406 WEST 40': ('c', ''), '441 WEST 53': ('o', ''), '407 WEST 43': ('t', 'THE LAST ROW'),
        '420 WEST 41': ('t', 'SMALL HOUSE, BIG FEELINGS'), '422 WEST 44': ('t', 'THE METHOD'), '511 WEST 54': ('t', 'THE UNDERSTUDY'), '681 8': ('t', 'THE STUB'), '446 WEST 36': ('t', 'THE HOLDOVER')}
R = json.load(open(os.path.join(here, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
RT = STRtree([sg.LineString([N[q[0]][:2], N[q[1]][:2]]) for q in R['E'] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) and q[15] < 0 and -1500 < N[q[0]][0] < 150 and -1300 < N[q[0]][1] < 1000])
ring = lambda r: np.array(sg.polygon.orient(sg.Polygon(r), 1).exterior.coords)[:-1]; out = []; seen = set()
for x in sorted((x for x in json.load(open(os.path.join(sys.argv[1], 'pluto.json'))) if 'longitude' in x), key=lambda x: x.get('address', '')):
    cl, a = x.get('bldgclass', ' '), re.sub(' STREET| AVENUE', '', x.get('address', '')); X, Z = wll(float(x['longitude']), float(x['latitude']))
    if cl[0] not in 'IJMNPWY' or not (-1330 < X < -285 and -1100 < Z < 880) or a in KIND and KIND[a] is None or a.startswith(('786 JOE', '800 JOE')): continue
    X, Z = {'306 WEST 54': (-345.4, -705.4)}.get(a, (X, Z))   # (three houses in one: the street front's)
    n = plans.near(X, Z, 30)
    if not n: continue
    q = n[0][2]; c = np.array(q['c'])
    if np.hypot(*(XY - c).T).min() < 2.5 or tuple(c) in seen: continue
    bi = [t[5] for t in tile.bld(c[0], c[1], 1) if np.hypot(*(t[1] - c)) < .6]; near = [o['g'] for _, _, o in plans.near(c[0], c[1], 80) if o is not q]; T = []; S = []
    for y0, y1, P in plans.plan(q, 1, 3, 12):
        for r in P:
            r = ring(r); T.append([round(y0, 1), round(y1, 1), [round(float(v), 1) for p in r for v in p]])
            for j in range(len(r)):
                p, e = r[j], r[(j + 1) % len(r)] - r[j]; l = np.hypot(*e); m = np.array([e[1], -e[0]]) / max(l, .01)
                if y0 > 0 or l < 4.5 or max(abs(m)) < .97: continue
                for d in (3, 6, 9, 12, 15, 18, 21, 24):
                    pt = sg.Point(p + e / 2 + m * d)
                    if d < 15 and any(g.contains(pt) for g in near) or q['g'].contains(pt): break
                    if len(RT.query(pt.buffer(2.2), predicate='intersects')): S.append([round(float(v), 2) for v in (*(p + e), *p)] + [round(float(l), 1)]); break
    if not S or not bi: print('no street', a, cl); continue
    seen.add(tuple(c)); t = int(bi[0][1]) - 8; m = MAT[t] if 0 <= t < len(MAT) else MAT[7]; k = KIND.get(a, ({'I': 'c', 'J': 'o' if cl == 'J6' else 't', 'M': 'g' if len(out) % 3 else 'r', 'N': 'c', 'P': 'c', 'W': 's', 'Y': 'f'}[cl[0]], ''))
    if a not in KIND and cl in ('M3', 'M9', 'M4', 'W4', 'W6', 'W9'): k = ('c', '')
    S.sort(key=lambda s: -s[4] * (3 if abs(s[0] - s[2]) > abs(s[1] - s[3]) else 1)); out.append([a, round(float(c[0]), 1), round(float(c[1]), 1), k[0], k[1], int(x.get('yearbuilt') or 0), m[0].split(':')[0], (re.search('brick|stone|stucco', m[0].split(': ')[1]) or ['stone'])[0], m[1], T, S])
# How high things really are (a third argument: top.npy of tools/photos/compare.py, the laser scan of 2017): a church's eaves, ridge and tower, and any step whose roof lies clearly elsewhere
if len(sys.argv) > 3:
    import shapely; from shapely.ops import unary_union
    TOP = np.load(sys.argv[3], mmap_mode='r')
    def vals(p):
        p = p.buffer(-.7)
        if p.is_empty or p.area < 4: return np.array([])
        x0, z0, x1, z1 = p.bounds; X, Z = np.meshgrid(np.arange(np.floor(x0 * 2) / 2 + .25, x1, .5), np.arange(np.floor(z0 * 2) / 2 + .25, z1, .5)); m = shapely.contains_xy(p, X, Z); v = TOP[((Z[m] + 1300) * 2).astype(int), ((X[m] + 1500) * 2).astype(int)]; return v[v > -32000] / 50.
    for o in out:
        P = [sg.Polygon(np.array(q).reshape(-1, 2)).buffer(0) for _, _, q in o[9]]; most = max(q[1] for q in o[9])
        if o[5] >= 2014: continue
        if o[3] in 'g2 r':
            v = vals(P[0]); e, r, h = np.percentile(v, [15, 88, 98.5]); h = min(h, most * 1.25); o.append([round(float(e), 1), round(float(min(max(r, e + 1.5), h)), 1), round(float(max(h, most if o[10][0][4] > 14 else 0)), 1)]); continue
        was = [list(q[:2]) for q in o[9]]
        for i, q in enumerate(o[9]):
            on = [P[j] for j, u in enumerate(was) if u[0] >= was[i][1] - .01]; v = vals(P[i].difference(unary_union(on)) if on else P[i])
            if len(v) < 100: continue
            a, b, c = np.percentile(v, [15, 50, 85])
            if c - a < 4 and 1.2 < abs(b - was[i][1]) < 8 and b > was[i][0] + 2:
                q[1] = round(float(b), 1); print('step', o[0], was[i][1], '->', q[1])
                for j, u in enumerate(o[9]):
                    if abs(was[j][0] - was[i][1]) < .01 and P[j].intersection(P[i]).area > 1: u[0] = q[1]; u[1] = max(u[1], u[0] + 1)
open(os.path.join(LM, 'midwest-public.js'), 'w').write("/* Made by tools/landmarks/westpublic.py from the City's 3D model and tax lots and the aerial photos. Don't edit. */\n(function () {\n  'use strict';\n  // [address, x, z, kind, name, year, wall, its scan, its colour, [[from, to, outline] ...], street sides, the main one first [[left x, z, right x, z, length] ...]]\n  RP.Villages.WPUBLIC = [\n" + ',\n'.join('    ' + json.dumps(o, separators=(',', ':')) for o in out) + "\n  ];\n})();\n")
print(len(out), collections.Counter(o[3] for o in out))
for o in out: print(o[0], o[3], o[4], o[5], o[6], 'h', max(t[1] for t in o[9]), 'front', o[10][0][4], len(o[10]))
