#!/usr/bin/env python3
"""What the other lists of the West Side left ordinary, 34th to 59th Street west of Eighth Avenue: garages, depots, car dealers, corner shops, single lofts, and some towers whose tax lot
lies elsewhere -> js/city/landmarks/midwest-rest.js. Towers (over 24 m) join V.WTOWERS and are drawn by midwest10.js, the rest (V.WREST) by midwest14.js.
Outline and steps: our tiles; heights: the laser scan of 2017 where it saw the roof; wall: the material measured in the aerial photos; class and year: the City's tax lots. The kind of
front is worked out from those (KIND: by hand, from the aerial photos).
LAST OF THE WEST SIDE'S LISTS: run it after westpublic.py.   python3 -B westrest.py <folder with pluto.json> <cuts.json, taken WITHOUT midwest-rest in js/list.js> <top.npy>"""
import collections, contextlib, io, json, os, re, sys, numpy as np, shapely, shapely.geometry as sg
from shapely.ops import unary_union
from shapely import STRtree
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here, os.path.join(here, '..', 'city')]; from common import wll; import plans, tile
D, CUTS, TOPF = sys.argv[1:4]; LM = os.path.join(here, '..', '..', 'js', 'city', 'landmarks')
g = {'__file__': os.path.join(here, 'plain.py'), '__name__': 'plain'}; sys.argv = ['plain', CUTS]
exec(compile(open(g['__file__']).read().split('if len(sys.argv) < 3:')[0], 'plain.py', 'exec'), g)      # rows: which fronts are ordinary
LOT = [(wll(float(q['longitude']), float(q['latitude'])), q) for q in json.load(open(os.path.join(D, 'pluto.json'))) if 'longitude' in q]; LX = np.array([l[0] for l in LOT])
MAT = [[f.strip() for f in l.split('|')] for l in re.findall(r"^    '([a-z]+: .*?)',?$", open(os.path.join(LM, '..', 'walls.js')).read(), re.M)]
GLASS = 'bronze bronzelight blackglass blackmetal greyglass aluminium steel whitemetal champagne greenglass seagreen blueglass deepblue paleglass clearglass silvermirror bluemirror goldglass copperglass'.split()
# kind: g garage or depot (doors for trucks), s shops with something over them, o offices and lofts, r flats, c school, u works without windows, m a hall of glass; then what stands on the roof
KIND = {(-1250, 454): 'm farm', (-409, -686): 'u barrel', (-986, -451): 'c', (-1206, -208): 'g trucks', (-1060, -357): 'o solar', (-1253, -357): 'g', (-710, 298): 'u', (-888, -1016): 'o', (-1304, -920): 'g', (-1280, -858): 'g', (-471, 756): 'o'}
SKIP = [(-1121.9, 295.8), (-411.4, 538.1),      # inside a building made by hand that goes by another point
        (-1180.5, 194.2)]      # 605 West 42nd: two buildings in the City's model, base and slabs, and right as they are (tools/city/fixes/towers.json)
R = g['R']; N = g['N']; RT = STRtree([sg.LineString([N[q[0]][:2], N[q[1]][:2]]) for q in R['E'] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) and q[15] < 0 and -1500 < N[q[0]][0] < 150 and -1300 < N[q[0]][1] < 1000])
TOP = np.load(TOPF, mmap_mode='r')
def vals(p):
    p = p.buffer(-.7)
    if p.is_empty or p.area < 4: return np.array([])
    x0, z0, x1, z1 = p.bounds; X, Z = np.meshgrid(np.arange(np.floor(x0 * 2) / 2 + .25, x1, .5), np.arange(np.floor(z0 * 2) / 2 + .25, z1, .5)); m = shapely.contains_xy(p, X, Z); v = TOP[((Z[m] + 1300) * 2).astype(int), ((X[m] + 1500) * 2).astype(int)]; return v[v > -32000] / 50.
ring = lambda r: np.array(sg.polygon.orient(sg.Polygon(r), 1).exterior.coords)[:-1]
C = collections.OrderedDict()
for n, s, x, z, l, h, form, made in g['rows']:
    if not made and -1400 < x < -262 and z < 900: C.setdefault((round(x, 1), round(z, 1)), [0, form])[0] += l
tall, rest, no = [], [], []; whole = lambda x, z: next((v for (a, b), v in KIND.items() if abs(a - x) < 2 and abs(b - z) < 2), None)
for (x, z), (front, form) in sorted(C.items(), key=lambda q: -q[1][0]):
    if min(np.hypot(x - a, z - b) for a, b in SKIP) < 2: continue
    n = [t for t in plans.near(x, z, 60) if np.hypot(*(np.array(t[2]['c']) - (x, z))) < .7]; bi = [t[5] for t in tile.bld(x, z, 9) if np.hypot(*(t[1] - (x, z))) < .7]
    if not n or not bi: no.append((x, z, 'not found')); continue
    q = n[0][2]; bi = bi[0]; near = [o['g'] for _, _, o in plans.near(x, z, 80) if o is not q]; d = np.hypot(*(LX - (x, z)).T); lot = LOT[int(d.argmin())][1]
    a = re.sub(' STREET| AVENUE', '', lot.get('address', '')) or '%d %d' % (x, z); cl = lot.get('bldgclass', '??'); y = int(float(lot.get('yearbuilt') or 0)); t = int(bi[1]) - 8; m = MAT[t] if 0 <= t < len(MAT) else MAT[10]
    T, S, P = [], [], []
    for y0, y1, L in plans.plan(q, 1.3, 4, 24):
        for r in L:
            r = ring(r); T.append([round(y0, 1), round(y1, 1), [round(float(v), 1) for p in r for v in p]]); P.append(sg.Polygon(r).buffer(0))
            for j in range(len(r)):
                p, e = r[j], r[(j + 1) % len(r)] - r[j]; l = np.hypot(*e); w = np.array([e[1], -e[0]]) / max(l, .01)
                if y0 > 0 or l < 3.2 or max(abs(w)) < .985: continue
                for s in (3, 6, 9, 12, 15, 18, 21, 24):
                    pt = sg.Point(p + e / 2 + w * s)
                    if s < 15 and any(o.contains(pt) for o in near) or q['g'].contains(pt): break
                    if len(RT.query(pt.buffer(2.2), predicate='intersects')): c = p + e / 2; S.append(['ew'[int(w[0] < 0)] if abs(w[0]) > .9 else 'sn'[int(w[1] < 0)], round(float(c[0]), 2), round(float(c[1]), 2), round(float(l), 1)]); break
    if not T or not S: no.append((x, z, a, cl, 'no street')); continue
    was = [t[:2] for t in T]
    for i, u in enumerate(T):      # (as in westpublic.py: a step whose roof the scan saw clearly elsewhere)
        on = [P[j] for j, k in enumerate(was) if k[0] >= was[i][1] - .01]; v = vals(P[i].difference(unary_union(on)) if on else P[i])
        if len(v) < 100 or y > 2014: continue
        lo, mid, hi = np.percentile(v, [15, 50, 85])
        if hi - lo < 3 and 1.2 < abs(mid - was[i][1]) < 8 and mid > was[i][0] + 2:
            u[1] = round(float(mid), 1); print('step', a, was[i][1], '->', u[1])
            for j, k in enumerate(T):
                if abs(was[j][0] - was[i][1]) < .01 and P[j].intersection(P[i]).area > 1: k[0] = u[1]; k[1] = max(k[1], k[0] + 1)
    top = max(t[1] for t in T); name = m[0].split(':')[0]; k = whole(x, z)
    line = [a, x, z, cl, y, name, int(name in GLASS), re.sub('mix$|buff$', '', m[0].split(': ')[1]), m[1], m[2].split()[0], round(float(bi[4] / 50 + 2), 2), T, S]
    if top >= 24 and not k: line[10] = min(4.2, max(2.8, line[10])); tall.append(line + [[]]); continue
    if not k: k = 's' if cl[0] in 'K' or cl in ('O5', 'RA') or form in (18, 32) and top < 16 else 'g' if cl[0] in 'GUEZVQ' or form in (15, 40) else 'r' if cl[0] in 'CDSAB' else 'c' if cl[0] == 'W' else 'o'
    rest.append(line + [k])
J = lambda L: ',\n    '.join(json.dumps(o, separators=(',', ':')) for o in L)
open(os.path.join(LM, 'midwest-rest.js'), 'w').write("/* Made by tools/landmarks/westrest.py from the City's 3D model and tax lots, the aerial photos and the laser scan. Don't edit. */\n(function () {\n  'use strict';\n  // a line: see midwest-towers.js; the last thing in WREST is the kind and what stands on the roof (westrest.py)\n  var V = RP.Villages; V.WTOWERS = V.WTOWERS.concat([\n    " + J(tall) + "\n  ]);\n  V.WREST = [\n    " + J(rest) + "\n  ];\n})();\n")
print(len(tall), 'towers,', len(rest), 'others', collections.Counter(o[-1] for o in rest)); print('left out:', no)
for o in tall: print('tower', o[0], o[3], o[4], o[5], o[10], max(t[1] for t in o[11]), len(o[11]))
