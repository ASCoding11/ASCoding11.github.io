#!/usr/bin/env python3
"""The town houses of the East Side, 34th to 62nd Street (Murray Hill, Sutton Place, Beekman, Turtle Bay, Treadwell Farm) -> js/city/landmarks/mideast-rows.js.
Drawn by the Villages' house system (villagehouse.js); this only says what each house is, like villages/rows.py. Two sources, both NYC Open Data:
  lpc.json    the landmark commission's records of the historic districts here (dataset gpmc-yuvp): date, style, material
  pluto.json  the City's tax lots (64uk-42ks), classes A, B, C0 to C5, for the streets outside a district: address, floors. What it does not say
              (style, colour, stoop) is chance from the address; most stoops here were taken off in the 1920s, so few have one
  cuts.json   [[id, x, z, r] ...] of every landmark made by hand (RP.Landmarks.list, all but rows*), so that none gets a second front
RUN IT AGAIN WHENEVER THE TILES CHANGE.   python3 -B mideastrows.py <folder with the three>"""
import json, re, sys, os, collections, hashlib, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; from tile import bld; from common import polys, wll
OUT = os.path.join(H, '..', '..', 'js', 'city', 'landmarks', 'mideast-rows.js'); J = lambda n: json.load(open(os.path.join(sys.argv[1], n)))
R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); X0, X1, Z0, Z1 = 560, 2050, -1420, 960
def key(s): m = re.search(r'^(?:[EW]|East|West)\b\.? (\d+)', s, re.I); return m.group(1) if m else re.sub(r'^(West|East|W|E) ', '', s + ' ?', flags=re.I).split()[0].lower()
L = []; LK = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if X0 - 150 < a[0] < X1 + 150 and Z0 - 150 < a[1] < Z1 + 150 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], b[:2]])); LK.append(key(R['names'][q[2]]))
RT = shapely.STRtree(L); B = [q for q in bld((X0 + X1) / 2, (Z0 + Z1) / 2, 1450) if len(q[4])]; U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U); BT = shapely.STRtree([sg.Point(q[1]) for q in B])
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 15 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
own = set()
for _, x, z, r in J('cuts.json'): own |= {int(i) for i in BT.query(sg.Point(x, z).buffer(r)) if np.hypot(*(B[i][1] - [x, z])) < r}
out = []; why = collections.Counter(); seen = set()
def house(i, addr, blk, t, c, ten, floors, stoop):
    p = big(U[i]).simplify(.5); P = np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]; hm = float(B[i][6][0]); sk = key(re.sub(r'^[\d½/ ,-]+(?:Rear )?', '', addr)); F = []; h = hsh(addr)
    if not 6 < hm < 27 or len(P) > 24: why['height or shape'] += 1; return
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, j, l))
    F.sort(key=lambda f: (f[0], -f[2]))
    if not F or F[0][0] and len(F) > 1: why['no front'] += 1; return
    if F[0][2] > 17: why['wide'] += 1; return
    seen.add(i); w = F[0][2]; n = min(9, max(2, round((w - .5) / (1.85 if ten else 2.3)) if w > 5 else 2)); mans = 1 if t == 'mans' and hm > 11 else 0; t = 'ital' if t == 'mans' else t; top = hm - (2.9 if mans else 0)
    bh = {'fed': .9, 'greek': 1.45, 'ital': 1.8, 'neo': 1.9, 'queen': 1.7, 'ren': .7, 'ten': .7}[t] if stoop else 0; hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[t]; s = max(1, round((top - hc - bh) / 3.2)); f = floors - mans
    if not bh and f >= 2 and 2.7 < (top - hc) / f < 4.1: s = int(f)
    di = n // 2 if ten or n > 4 else 0 if hsh(sk + blk) % 2 else n - 1; esc = 1 if ten and s >= 4 and h % 4 else 0; vine = 1 if not ten and h % 11 == 0 else 0; shut = 1 if t == 'fed' and h % 3 == 0 else 0; sd = []
    for q in F[1:3]:
        if q[2] < 26: sd += [q[1], max(1, round((q[2] - .5) / 3.0))]
    out.append(dict(k=B[i][7][:2], s=sk, blk=blk, c=(float(p.centroid.x), float(p.centroid.y)), r=[addr, round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), c, t, n, s, bh, di, esc * 4 + vine * 8 + shut * 16 + mans * 32, [F[0][1], *sd]]))
short = lambda a: re.sub(r'(?<=\d)(St|Nd|Rd|Th)\b', lambda m: m.group(1).lower(), re.sub(r'\s*\(.*', '', a).title()).replace(' Street', '').replace(' Avenue', ' Av')
for x in J('lpc.json'):
    if 'Sniffen' in x['hist_dist'] or re.search('Church|Addition|Stable', x['build_type']): continue
    g = shapely.union_all(polys(x['the_geom'])); c = max([(U[i].intersection(g).area, int(i)) for i in T.query(g)], default=(0, 0)); i = c[1]; a = short(x['des_addres']); h = hsh(a)
    if c[0] < .6 * g.area: why['not found'] += 1; continue
    if i in own or i in seen: why['taken'] += 1; continue
    if not .55 < g.area / U[i].area < 1.7: why['several houses in one'] += 1; continue
    st, m = x['style_prim'], x['mat_prim']; y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1870').group(0)); tb = 'Turtle' in x['hist_dist']; ten = bool(re.search('Tenement|Apart', x['build_type']))
    t = 'fed' if tb or re.search('Federal|Georgian', st) else 'mans' if 'Second Emp' in st else 'ren' if re.search('Renaiss|Beaux|Neoclass', st) else 'ital' if y < 1874 else 'neo' if y < 1886 else 'ren'
    c = ['cream', 'grey', 'white', 'pink', 'tan', 'cream'][h % 6] if tb or re.search('Stucco|Masonry', m) else 'brown' if 'Brownstone' in m else ['brown', 'grey', 'cream', 'brown'][h % 4] if 'Stone' in m or 'mestone' in m else 'grey' if 'Gray' in m else ['red', 'deep', 'orange', 'red'][h % 4]
    house(i, a, x['block'], 'ten' if ten else t, c, ten, 0, not tb and h % 5 < (3 if 'Murray' in x['hist_dist'] else 1))
n0 = len(out)
for x in J('pluto.json'):
    if not re.match('A|B|C[0-5]$', x['bldgclass']) or 'longitude' not in x: continue
    q = sg.Point(*wll(float(x['longitude']), float(x['latitude']))); w = float(x['bldgfront'] or 0) * .3048; a = short(x['address']); h = hsh(a)
    c = sorted((U[i].distance(q), int(i)) for i in T.query(q.buffer(6))); c = [v for v in c if v[0] < 6]
    if not c: why['not found'] += 1; continue
    i = c[0][1]
    if i in own or i in seen: why['taken'] += 1; continue
    ten = x['bldgclass'][0] == 'C' and x['bldgclass'][1] in '1245' and h % 3 > 0; murray = q.y > 330 and q.x < 1200
    t = 'ten' if ten else ['ital', 'fed', 'neo', 'ital', 'ren', 'mans'][h // 7 % 6]; c = {'ten': ['red', 'deep', 'orange', 'buff', 'red', 'cream'], 'fed': ['red', 'white', 'red', 'cream', 'orange', 'grey'], 'ren': ['cream', 'grey', 'tan', 'buff', 'cream', 'grey']}.get(t, ['brown', 'brown', 'grey', 'red', 'cream', 'brown'])[h // 97 % 6]
    house(i, a, x['block'], t, c, ten, round(float(x['numfloors'] or 0)), h // 11 % 10 < (4 if murray else 2))
G = collections.defaultdict(list)
for o in out: a = o['c']; G[(tuple(map(int, o['k'])), o['s'], o['blk'], int(a[0] // 64), int(a[1] // 64))].append(o)
def weight(o): r = o['r']; return (r[7] + sum(r[12][2::2])) * r[8] + (12 if r[11] & 4 else 0) + 10
Q = []
for g in G.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); P = [[]]; w = 0
    for o in sorted(g, key=lambda o: o['c'][0 if d[0] > d[1] else 1]):
        e = weight(o)
        if P[-1] and (len(P[-1]) == 6 or w + e > 170): P.append([]); w = 0
        P[-1].append(o); w += e
    Q += P
f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/mideastrows.py from the City's records and 3D model. Don't edit. The lines are as in villagerows.js. */\n(function () {\n  'use strict';\n  RP.Villages.ROWS.push(\n" + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  );\n})();\n'); f.close()
print(n0, 'from the landmark records,', len(out) - n0, 'from the tax lots, in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter(o['r'][6] for o in out), collections.Counter(o['r'][5] for o in out), sum(o['r'][9] > 0 for o in out), 'stoops')
