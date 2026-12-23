"""The loft, store and office buildings of Ladies' Mile, Madison Square North and West Chelsea -> js/city/landmarks/chelsealofts.js, for chelsea-lofts.js to draw.
Each from its record in the landmark commission's data (NYC Open Data gpmc-yuvp: date, style, material), joined to our outlines and heights. Storeys and bays are
worked out from height and width. Left out: what a landmark of ours already takes, dwellings, garages, lots, and buildings it cannot place for certain.
RUN IT AGAIN WHENEVER THE TILES CHANGE, and after a landmark's cut takes one of its buildings.   python3 -B chelsea-lofts.py <big.json> <big_z.json> (outside the repo; chelsea-register.py makes the second)"""
import json, re, sys, os, collections, hashlib, subprocess, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; from tile import bld; from common import polys
G0 = os.path.join(H, '..', '..'); OUT = os.path.join(G0, 'js', 'city', 'landmarks', 'chelsealofts.js'); NOT = re.compile('Dwelling|Row House|Garage|Parking|Vacant|Taxpayer|Stable|Residence|Museum|Church|Dock|Addition|Hotel and')
D = [x for p in sys.argv[1:] for x in json.load(open(p)) if not NOT.search(x['build_type'])]
R = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1400 < a[0] < 1200 and 900 < a[1] < 2950 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], b[:2]]))
RT = shapely.STRtree(L); B = bld(100, 1750, 1500); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
geo = lambda x: [sg.shape(x['the_geom'])] if x.get('ours') else polys(x['the_geom'])   # register.json's are in metres already
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n, near=3):   # near: what stands closer than this is a step or a sliver, not a neighbour
    for d in (3, 6, 9, 12, 15, 18, 21, 24, 27, 30):
        p = sg.Point(m + n * d)
        if near <= d < 15 and any(U[i].contains(p) for i in T.query(p)): return False
        if any(L[i].distance(p) < 2.2 for i in RT.query(p.buffer(2.2))): return True
own = set()
for x, z in json.loads(subprocess.check_output(['node', os.path.join(H, 'chelsea-cuts.js')])) + [o[1:3] for o in json.load(open(os.path.join(H, 'chelsea-others.json')))]:   # and what other parts made by hand (tests/chelsea-doubles.js)
    c = [i for i in T.query(sg.Point(x, z)) if U[i].buffer(.1).contains(sg.Point(x, z))]
    own |= {i for i in range(len(B)) if abs(B[i][1][0] - x) < .06 and abs(B[i][1][1] - z) < .06}   # the middle of a bent building can lie outside it
    if c: own.add(min(c, key=lambda i: np.hypot(B[i][1][0] - x, B[i][1][1] - z)))
rows = {tuple(map(float, m)) for m in re.findall(r'\["[^"]+",([-\d.]+),([-\d.]+),\[', open(os.path.join(G0, 'js', 'city', 'landmarks', 'chelsearows.js')).read())}
own |= {i for i in range(len(B)) if (round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1)) in rows}
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set()
for x in sorted(D, key=lambda x: (x.get('ours', 0), -shapely.union_all(geo(x)).area)):
    g = shapely.union_all(geo(x)); c = max([(U[i].intersection(g).area, i) for i in T.query(g)], default=(0, 0)); i = c[1]
    if c[0] < .6 * g.area: why['not found'] += 1; continue
    if i in own or i in seen: why['taken'] += 1; continue
    if not .6 < g.area / U[i].area < 1.6: why['several in one'] += 1; continue
    P = np.array(sg.polygon.orient(big(U[i]).simplify(.5), 1).exterior.coords)[:-1]; h = float(B[i][6][0]); low = min((float(y) for y, p in B[i][4] if len(p) > 2 and sg.Polygon(p).area > .25 * U[i].area), default=h); h = low if low > 14 else h
    if x['des_addres'].startswith('507-509 West 25'): h = 7.3   # (stands under the High Line: the City measured the walkway above it)
    if h < (3.4 if x.get('ours') else 12) or len(P) > (48 if x.get('ours') else 30): print('shape:', x['des_addres'][:50], h, len(P)); why['height or shape'] += 1; continue
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l > 4.5 and street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l): F.append(j)
    if not F and x.get('ours'): F = [j for j in range(len(P)) for a, b in [(P[j], P[(j + 1) % len(P)])] for l in [float(np.hypot(*(b - a)))] if l > 4.5 and street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l, 7)]
    if not F: print('no front:', x['des_addres'][:50]); why['no front'] += 1; continue
    seen.add(i); addr = re.sub(r'\s*\(.*', '', x['des_addres']); q = hsh(addr); st = x['style_prim']; m = x['mat_prim'] + ' ' + x['mat_sec']; y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1905').group(0))
    k = 'iron' if 'Cast Iron' in x['mat_prim'] or 'Commercial Palace' in st else 'gothic' if re.search('Goth|Mediev|Deco|Modern', st) else 'plain' if re.search('Industr|20th|None|Not|apply', st) else 'round' if re.search('Roman|Round|neo-Grec|Arcade|19th|Queen', st) else 'beaux'
    c = 'marble' if re.search('Marble|White', m) else 'lime' if re.search('Limestone|Granite', x['mat_prim']) else 'terra' if 'Terra' in x['mat_prim'] else 'buff' if re.search('Buff|Tan|Roman|Beige', m) else 'brown' if 'Brownstone' in x['mat_prim'] else 'grey' if 'Concrete' in m else 'red' if 'Red' in m else ['red', 'buff', 'deep', 'lime', 'buff', 'red', 'tan'][q % 7] if 'Brick' in m else ['lime', 'buff', 'terra', 'lime', 'tan', 'grey'][q % 6]
    lv = collections.defaultdict(list)
    for yy, p in B[i][4]:
        if len(p) > 2 and yy > h + 1.8 and sg.Polygon(p).area > 14: lv[round(float(yy))].append(sg.Polygon(p).buffer(.06))
    up = sorted(((round(float(big(shapely.union_all(v)).area)), y0, big(shapely.union_all(v)).simplify(.4)) for y0, v in lv.items()), key=lambda t: -t[0])[:3]
    up = [[y0, [round(float(v), 1) for p in list(sg.polygon.orient(g0, 1).exterior.coords)[:-1] for v in p]] for ar, y0, g0 in up if len(g0.exterior.coords) < 20]
    n = max(3, round((h - 1.6) / (4.2 if y < 1900 else 3.95))) if h >= 12 else 1 if h < 6.6 else 2 if h < 9.6 else 3
    out.append(dict(c=(float(P[:, 0].mean()), float(P[:, 1].mean())), k=(int(B[i][7][0]), int(B[i][7][1])), r=[re.sub(' Street', '', addr)[:40], round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for p in P for v in p], round(h, 1), c, k, n, F, up] + ([1] if x.get('market') else [])))
G = collections.defaultdict(list)
for o in out: G[(o['k'], int(o['c'][0] // 64), int(o['c'][1] // 64))].append(o)
Q = [g[i:i + 4] for g in G.values() for i in range(0, len(g), 4)]
with open(OUT, 'w') as f:
    f.write("/* Made by tools/landmarks/chelsea-lofts.py from the landmark commission's open data and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, wall, kind of front, storeys, sides on a street, what stands higher: [height, outline], 1 for the meatpackers' iron awning]\n  RP.Villages.CHLOFTS = [\n" + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ];\n})();\n')
print(len(D), 'in the data,', len(out), 'built in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter(o['r'][6] for o in out), collections.Counter(o['r'][5] for o in out))
