"""The old commercial blocks of downtown (Tribeca's four historic districts, the Seaport, Stone Street, the Fraunces Tavern block) -> js/city/landmarks/downtownrows.js.
For every building in the landmark commission's open data (dataset gpmc-yuvp: address, date, style, material, kind) that stands alone in our tiles: its outline, height,
the sides that look onto a street, and what loft() in downtownlofts.js or V.house needs. Windows across and storeys are worked out from width and height.
RUN IT AGAIN WHENEVER THE TILES CHANGE.   python3 -I rows.py <folder with lpc_*.json> <cuts.json: [[x, z] ...] of every other landmark, printed by cuts.js>"""
import json, re, sys, os, glob, collections, hashlib, math
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..'), os.path.join(H, '..', '..', 'city')]
import numpy as np, shapely, shapely.geometry as sg
from tile import bld; from common import polys
OUT = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks', 'downtownrows.js')
D = [dict(x, d=os.path.basename(f)[4:-5]) for f in sorted(glob.glob(sys.argv[1] + '/lpc_*.json')) for x in json.load(open(f))]
R = json.load(open(os.path.join(H, '..', '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
key = lambda s: re.sub(r'^(New South|West|East|North|South|W|E|N|S) ', '', s.strip()).split()[0].lower() if s.strip() else '?'
L, LK = [], []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if 0 < a[0] < 2000 and 4300 < a[1] < 6700 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], b[:2]])); LK.append(key(R['names'][q[2]]))
RT = shapely.STRtree(L)
B = bld(850, 5400, 1500); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):
    for d in (2, 4, 6, 8, 10, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 13 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.4)) if L[i].distance(p) < 2.4]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
own = set()
for x, z in json.load(open(sys.argv[2])):
    c = [i for i in T.query(sg.Point(x, z).buffer(1.6))]
    if c:
        j = min(c, key=lambda i: np.hypot(B[i][1][0] - x, B[i][1][1] - z))
        if np.hypot(B[j][1][0] - x, B[j][1][1] - z) < 2: own.add(j)
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set(); lost = []
# which record is which building of ours: one to one, several records in one building (each gets its piece of the outline), or one record over several buildings
J = []; part = collections.defaultdict(list)
for x in D:
    if re.search('Parking|Vacant|Pier|Footbridge|Garage|Gas St|Substation|Ventil', x['build_type']): why['no house'] += 1; continue
    g = shapely.union_all(polys(x['the_geom'])); a = [(U[i].intersection(g).area, i) for i in T.query(g)]; c = max(a, default=(0, 0)); addr = re.sub(r'\s*\(.*', '', x['des_addres'])
    if sum(q[0] for q in a) < .55 * g.area: why['not found'] += 1; continue
    m = [i for q, i in a if q > .75 * U[i].area and U[i].area > 25]
    if len(m) > 1: J += [(x, i, U[i], addr) for i in m]
    elif g.area / U[c[1]].area > .55: J.append((x, c[1], U[c[1]], addr))
    else: part[c[1]].append((x, g, addr))
for i, l in part.items():
    if sum(U[i].intersection(g).area for x, g, a in l) < .8 * U[i].area: why['a piece of something'] += len(l); lost += [a for x, g, a in l]; continue
    J += [(x, i, U[i].intersection(g.buffer(.05)), a) for x, g, a in l]
done = set()
for x, i, geo, addr in J:
    k = (i, addr if geo is not U[i] else '')
    if i in own or k in done or (i, '') in done: why['taken'] += 1; continue
    p = big(geo).buffer(-.25, join_style='mitre').buffer(.25, join_style='mitre'); p = big(p if not p.is_empty else geo).simplify(.5); P = np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]; hm = float(B[i][6][0]); sk = key(re.sub(r'^[\d½.&/ ,-]+(?:Rear )?', '', addr)); F = []; aka = x['des_addres'].lower()
    if not 6.5 < hm < 48 or len(P) > 26 or p.area < 25: why['height or shape'] += 1; lost.append(addr); continue
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3.4: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, s not in aka, j, l))
    F.sort(key=lambda f: (f[0], f[1], -f[3]))
    if not F: why['no front'] += 1; lost.append(addr); continue
    done.add(k); h = hsh(addr); st, bt, m1, m = x['style_prim'], x['build_type'], x['mat_prim'], ' '.join(x[k] for k in ('mat_prim', 'mat_sec', 'mat_third', 'mat_four', 'mat_other')); y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1865').group(0))
    w = F[0][3]; old = x['d'] not in ('Tribeca', 'Individual'); pick = lambda a, n=1: a[(h // n) % len(a)]
    if (old or re.search('Federal|Dwelling', st + bt) and hm < (17 if x['d'] == 'Individual' else 14)) and hm < 22:                                                                      # a house or a counting house: V.house
        k = 'ten' if y > 1862 and 'Tene' in bt else 'ital' if y > 1845 and 'Greek' not in st else 'fed' if y < 1830 and 'Greek' not in st else 'greek'; c = 'brown' if m1 == 'Brownstone' else 'tan' if 'Yellow' in m1 else pick(['red', 'red', 'orange', 'deep', 'red', 'deep', 'orange', 'red', 'white' if old else 'grey'])
        g0 = 3.6; hc = .7; s = max(2, round((hm - hc - g0) / 2.95) + 1); roof = 1 if y < 1842 and w < 11 and hm < 18 else 0; nb = [max(2, min(12, round((f[3] - .5) / 2.2))) for f in F]
        kind = 'h'; look = k; fl = roof * 1 + (4 if re.search('Granite', m) or k == 'greek' else 0)
    else:
        iron = m1 in ('Cast Iron', 'Iron') and not re.search('Brick|Stone|Marble|stone', m.split(' ', 2)[-1][:20]) and 1855 < y < 1895
        ware = bool(re.search('Warehouse|Cold|Factory|Workshop|Stable', bt)) or 'Utilitarian' in st and 'Brick' in m or 'Rundbogen' in st; brick = ware or 'Brick' in m1 or re.search('^(Cast Iron|Iron|Steel Frame|Steel|Reinforced Concrete|Not determined) .*Brick', m) or y > 1885 and 'Stone' not in m1
        g0 = 4.6; hc = 1.3; s = max(2, round((hm - hc - g0) / (3.75 if y < 1900 else 3.95)) + 1); arch = 1 if re.search('Romanesque|Rundbogen', st) else 0
        if iron: kind, look, c = 'i', 's' if y < 1864 else 'v' if y < 1868 else 'c' if y < 1878 else 'p', pick(['cream', 'white', 'grey', 'sand', 'blue', 'tan', 'white', 'dark', 'cream'])
        elif brick: kind, look, c = 'b', 'ware' if ware else 'loft', 'buff' if re.search('Buff|Yellow|Tan|Light', m) else pick(['red', 'deep', 'red', 'rust', 'red', 'umber', 'buff' if y > 1895 else 'red'])
        else: kind, look, c = 's', 'emp' if 'Empire' in st else 'neo' if 'Grec' in st or y > 1876 else 'ital', 'marble' if 'Marble' in m else 'brown' if re.search('Brownstone', m) else 'sand' if 'Sandstone' in m else pick(['marble', 'white', 'sand', 'lime', 'marble', 'grey', 'sand', 'white', 'brown'])
        bay = 2.3 if iron else 2.0 if kind == 's' else 2.55 if y < 1895 else 3.0; nb = [max(2, min(24, round((f[3] - .9) / bay))) for f in F]; fl = arch * 2 + (8 if h % 3 == 0 and hm < 30 else 0)
    tops = []
    for yy, pp in B[i][4]:
        if yy > hm + 1.4 and len(pp) > 2 and sg.Polygon(pp).area > 5 and geo.contains(sg.Polygon(pp).centroid):
            q = np.array(sg.Polygon(pp).minimum_rotated_rectangle.exterior.coords); r = q[:-1].mean(0); a, d = np.hypot(*(q[1] - q[0])), np.hypot(*(q[2] - q[1])); e = (q[1] - q[0]) / max(a, .1); tops.append([round(float(v), 1) for v in (*r, a, d, yy - hm)] + [round(math.atan2(-e[1], e[0]), 3)])
    out.append(dict(k=(int(B[i][7][0]), int(B[i][7][1])), c=(float(B[i][1][0]), float(B[i][1][1])), s=sk, w=sum(nb) * s, r=[addr.replace(' Street', '').replace(' Avenue', ' Av'), round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), kind, look, c, s, fl, [v for f, n in zip(F, nb) for v in (f[2], n)], tops[:3]]))
G = collections.defaultdict(list)
for o in out: G[(o['k'], int(o['c'][0] // 64), int(o['c'][1] // 64))].append(o)
Q = []
for g in G.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); cur, w = [], 0
    for o in sorted(g, key=lambda o: (o['s'], o['c'][0 if d[0] > d[1] else 1])):
        if cur and (w + o['w'] > 170 or len(cur) == 6): Q.append(cur); cur, w = [], 0
        cur.append(o); w += o['w']
    Q.append(cur)
f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/downtown/rows.py from the landmark commission's open data and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, kind (h house, i iron, b brick, s stone), look, colour, storeys, flags (1 pitched roof, 2 round arches, 4 granite shop, 8 fire stairs), [side, bays ...], what stands on the roof]\n  RP.Villages.LOFTS = [\n")
f.write(',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ];\n})();\n'); f.close()
print(len(D), 'in the data,', len(out), 'in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter((o['r'][5], o['r'][6]) for o in out), max(o['w'] for o in out)); print('\n'.join(sorted(lost)) if len(sys.argv) > 3 else '')
