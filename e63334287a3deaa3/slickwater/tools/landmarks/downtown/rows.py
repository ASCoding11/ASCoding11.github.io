"""The old commercial blocks of downtown (Tribeca's four historic districts, the Seaport, Stone Street, the Fraunces Tavern block) -> js/city/landmarks/downtownrows.js.
For every building in the landmark commission's open data (dataset gpmc-yuvp: address, date, style, material, kind) that stands alone in our tiles: its outline, height,
the sides that look onto a street, and what loft() in downtownlofts.js or V.house needs. Windows across and storeys are worked out from width and height.
RUN IT AGAIN WHENEVER THE TILES CHANGE.   python3 -I rows.py <folder with lpc_*.json> <cuts.json: [[x, z] ...] of every other landmark, printed by cuts.js>
SOHO=1 before it: the two SoHo districts -> sohorows.js (a folder of its own with lpc_SoHo.json).
SIDE=1 before it: what stands in no district -> downtownside.js (side.py makes the folder; cuts.json from tests/cuts.js, with every landmark there is)."""
import json, re, sys, os, glob, collections, hashlib, math
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..'), os.path.join(H, '..', '..', 'city')]
import numpy as np, shapely, shapely.geometry as sg
import spikes; from tile import bld; from common import polys
SOHO = bool(os.environ.get('SOHO')); SIDE = bool(os.environ.get('SIDE'))
OUT = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks', 'sohorows.js' if SOHO else 'downtownside.js' if SIDE else 'downtownrows.js')
D = [dict(x, d=os.path.basename(f)[4:-5]) for f in sorted(glob.glob(sys.argv[1] + '/lpc_*.json')) for x in json.load(open(f))]
R = json.load(open(os.path.join(H, '..', '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
key = lambda s: re.sub(r'^(New South|West|East|North|South|W|E|N|S) ', '', s.strip()).split()[0].lower() if s.strip() else '?'
L, LK = [], []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if 0 < a[0] < 2000 and (3300 if SOHO else 4300) < a[1] < (4700 if SOHO else 6700) and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], b[:2]])); LK.append(key(R['names'][q[2]]))
RT = shapely.STRtree(L)
B = bld(*((850, 3980, 720) if SOHO else (850, 5400, 1500))); spikes.clean(B); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):
    if 1360 < m[0] < 1480 and 5600 < m[1] < 5770 and not any(U[i].contains(sg.Point(m + n * d)) for d in (1, 3, 5, 6) for i in T.query(sg.Point(m + n * d))): return 'fulton' if n[1] > .7 or n[1] < -.7 else 'front'   # the Seaport's streets for walking are in no list of roads
    for d in (2, 4, 6, 8, 10, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 13 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.4)) if L[i].distance(p) < 2.4]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
own = set(); MY = {(round(float(a), 1), round(float(b), 1)) for a, b in re.findall(r'\["[^"]*",([-\d.]+),([-\d.]+),', open(OUT).read())} if SIDE and os.path.exists(OUT) else set()
for x, z in [q[:2] for q in json.load(open(sys.argv[2]))]:
    if (x, z) in MY: continue   # (this list's own houses)
    c = [i for i in T.query(sg.Point(x, z).buffer(1.6))]
    if c:
        j = min(c, key=lambda i: np.hypot(B[i][1][0] - x, B[i][1][1] - z))
        if np.hypot(B[j][1][0] - x, B[j][1][1] - z) < 2: own.add(j)
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set(); lost = []
# which record is which building of ours: one to one, several records in one building (each gets its piece of the outline), or one record over several buildings
J = []; part = collections.defaultdict(list)
for x in D:
    if re.search('Parking|Vacant|Pier|Footbridge|Garage|Gas St|Substation|Ventil', x['build_type']): why['no house'] += 1; continue
    if SOHO and re.search(r'^\D*(19[3-9]\d|20\d\d)', x['date_combo']): why['of our own time'] += 1; continue   # (they stay the City's plain buildings: not one of them is a loft)
    g = shapely.union_all(polys(x['the_geom'])); a = [(U[i].intersection(g).area, i) for i in T.query(g)]; c = max(a, default=(0, 0)); addr = re.sub(r'\s*\(.*', '', x['des_addres'])
    if sum(q[0] for q in a) < .55 * g.area: why['not found'] += 1; continue
    m = [i for q, i in a if q > .75 * U[i].area and U[i].area > 25]
    if len(m) > 1: J += [(x, i, U[i], addr) for i in m]
    elif g.area / U[c[1]].area > .55: J.append((x, c[1], U[c[1]], addr))
    else: part[c[1]].append((x, g, addr))
for i, l in part.items():
    if sum(U[i].intersection(g).area for x, g, a in l) < .8 * U[i].area: why['a piece of something'] += len(l); lost += [a for x, g, a in l]; continue
    J += [(x, i, U[i].intersection(g.buffer(.05)), a) for x, g, a in l]
done = set(); SAW = collections.Counter()
# The body the laser scan measured (tiles since December 2026): wings, yards and penthouses of their own height. A row keeps one outline and one height, that of the part its main
# front stands on; what is higher goes on its roof (tops), what is lower and wide enough becomes a part of its own: [height, outline, storeys, [side, windows ...]] in r[13].
def levels(i, geo):
    R = sorted([(float(y), sg.Polygon(p).buffer(0).intersection(geo)) for y, p in B[i][4] if len(p) > 2 and y > 2.2], key=lambda q: q[0]); G = []
    for y, g in R:
        if g.area < 1: continue
        if G and y - G[-1][0] / G[-1][1] < 2.2 and y - G[-1][3] < 3.4: G[-1][0] += y * g.area; G[-1][1] += g.area; G[-1][2].append(g)
        else: G.append([y * g.area, g.area, [g], y])
    return [(a / n, shapely.union_all([g.buffer(.06) for g in l]).buffer(-.05)) for a, n, l, _ in G]
ring = lambda g: np.array(sg.polygon.orient(g, 1).exterior.coords)[:-1]
def neat(g): q = g.buffer(-.6, join_style='mitre').buffer(.6, join_style='mitre'); q = big(q if not q.is_empty else g).buffer(.25, join_style='mitre').buffer(-.25, join_style='mitre'); return big(q).simplify(.5)
def sides(P, sk, aka):
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3.4: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, s not in aka, j, l))
    return sorted(F, key=lambda f: (f[0], f[1], -f[3]))
for x, i, geo, addr in J:
    if SIDE and (B[i][1][0] > 1172 and B[i][1][1] < 4900 or B[i][1][0] > 1380 and B[i][1][1] < 5050 or B[i][1][1] < 4445 or addr == '17 Battery Place'): why['another part of town'] += 1; continue   # (east of Baxter Street and north of Canal: lowereast*.js, villages*.js; 17 Battery Place is part of whitehall in downtownmarks.js)
    k = (i, addr if geo is not U[i] else '')
    if i in own or k in done or (i, '') in done: why['taken'] += 1; continue
    p = big(geo).buffer(-.25, join_style='mitre').buffer(.25, join_style='mitre'); p = big(p if not p.is_empty else geo).simplify(.5); P = np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]; hm = float(B[i][6][0]); sk = key(re.sub(r'^[\d½.&/ ,-]+(?:Rear )?', '', addr)); F = []; aka = x['des_addres'].lower()
    if not 6.5 < hm < (66 if SOHO else 74 if x['d'] != 'Individual' and ('Front' not in addr or SIDE) and not re.search(r'19[4-9]\d|20\d\d', x['date_combo']) else 48) or len(P) > 26 or p.area < 25: why['height or shape'] += 1; lost.append(addr); continue
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3.4: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, s not in aka, j, l))
    F.sort(key=lambda f: (f[0], f[1], -f[3]))
    if not F: why['no front'] += 1; lost.append(addr); continue
    LV = levels(i, geo); low, high = [], []
    if LV:   # how high is it where the main front stands? 1.5 to 6 m behind that wall
        a, b = P[F[0][2]], P[(F[0][2] + 1) % len(P)]; v = np.array([(b - a)[1], -(b - a)[0]]) / F[0][3]; W = sg.Polygon([a - v * 1.2, b - v * 1.2, b - v * 5, a - v * 5]); y0 = max(LV, key=lambda q: q[1].intersection(W).area)[0]
        FS = sg.Polygon([a + v, b + v, b - v * 2.2, a - v * 2.2])   # (a strip along the front itself, a little lower than what is behind it, is part of the body: its cornice or a step)
        tall = shapely.union_all([g.buffer(.06) for y, g in LV if y > y0 - 2.2 or y > y0 - 7 and g.intersection(FS).area > .25 * g.area]).buffer(-.05); T1 = neat(tall)
        if 6.5 < y0 and T1.area > 24 and len(T1.exterior.coords) < 28:
            hm = y0 + .3
            if T1.area < .93 * geo.area:
                Q = ring(T1); F2 = sides(Q, sk, aka)
                if F2 and F2[0][3] > .4 * F[0][3]:
                    P, F, p = Q, F2, T1
                    for y, g in LV:   # (also a second part as high as the first, that lower ones cut off from it)
                        for c in getattr(g.difference(T1), 'geoms', [g.difference(T1)]):
                            if c.geom_type != 'Polygon' or c.area < 14 or c.buffer(-.9).is_empty: continue
                            c = neat(c)
                            for t in (.5, 1, 1.8, 3):
                                q = big(c.simplify(t).buffer(0))
                                if len(q.exterior.coords) < 26: break
                            if q.area > 14: low.append((y + (.3 if y > y0 - 2.2 else 0), ring(q)))
            high = [(y, c) for y, g in LV if y > hm + 1.4 for c in getattr(g, 'geoms', [g]) if c.area > 5 and p.buffer(.5).contains(c.centroid)]
    I = B[i][5]; fh = I[4] / 50 + 2; done.add(k); h = hsh(addr); st, bt, m1, m = x['style_prim'], x['build_type'], x['mat_prim'], ' '.join(x[k] for k in ('mat_prim', 'mat_sec', 'mat_third', 'mat_four', 'mat_other')); y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1865').group(0))
    w = F[0][3]; old = x['d'] not in ('Tribeca', 'Individual', 'SoHo') and not (SIDE and y > 1861); pick = lambda a, n=1: a[(h // n) % len(a)]
    if (old or re.search('Federal|Dwelling', st + bt) and hm < (17 if x['d'] == 'Individual' else 14)) and hm < 22:                                                                      # a house or a counting house: V.house
        k = 'ten' if y > 1862 and 'Tene' in bt else 'ital' if y > 1845 and 'Greek' not in st else 'fed' if y < 1830 and 'Greek' not in st else 'greek'; c = 'brown' if m1 == 'Brownstone' else 'tan' if 'Yellow' in m1 else pick(['red', 'red', 'orange', 'deep', 'red', 'deep', 'orange', 'red', 'white' if old else 'grey'])
        g0 = 3.6; hc = .7; s = max(2, round((hm - hc - g0) / (fh if 2.6 < fh < 3.7 else 2.95)) + 1); roof = 1 if y < 1842 and w < 11 and hm < 18 else 0; nb = [max(2, min(12, round((f[3] - .5) / 2.2))) for f in F]
        kind = 'h'; look = k; fl = roof * 1 + (4 if re.search('Granite', m) or k == 'greek' else 0)
        if 1395 < B[i][1][0] < 1475 and 5700 < B[i][1][1] < 5760 and 1811 <= y <= 1812: fl = 5   # Schermerhorn Row: one slate roof, posts and lintels of granite
    else:
        iron = m1 in ('Cast Iron', 'Iron') and (SOHO or not re.search('Brick|Stone|Marble|stone', m.split(' ', 2)[-1][:20])) and 1855 < y < (1899 if SOHO else 1895)
        ware = bool(re.search('Warehouse|Cold|Factory|Workshop|Stable', bt)) or 'Utilitarian' in st and 'Brick' in m or 'Rundbogen' in st; brick = ware or 'Brick' in m1 or re.search('^(Cast Iron|Iron|Steel Frame|Steel|Reinforced Concrete|Not determined) .*Brick', m) or y > 1885 and 'Stone' not in m1
        g0 = 4.6; hc = 1.3; s = max(2, round((hm - hc - g0) / (fh if 3.1 < fh < 4.8 else 3.75 if y < 1900 else 3.95)) + 1); arch = 1 if re.search('Romanesque|Rundbogen', st) else 0
        if iron: kind, look, c = 'i', 's' if y < 1864 else 'v' if y < 1868 else 'c' if y < 1878 else 'p', pick(['cream', 'white', 'grey', 'sand', 'blue', 'tan', 'white', 'dark', 'cream'])
        elif brick: kind, look, c = 'b', 'ware' if ware else 'loft', 'buff' if re.search('Buff|Yellow|Tan|Light', m) else pick(['red', 'deep', 'red', 'rust', 'red', 'umber', 'buff' if y > 1895 else 'red'])
        else: kind, look, c = 's', 'emp' if 'Empire' in st else 'neo' if 'Grec' in st or y > 1876 else 'ital', 'marble' if 'Marble' in m else 'brown' if re.search('Brownstone', m) else 'sand' if 'Sandstone' in m else pick(['marble', 'white', 'sand', 'lime', 'marble', 'grey', 'sand', 'white', 'brown'])
        bay = 2.3 if iron else 2.0 if kind == 's' else 2.55 if y < 1895 else 3.0; nb = [max(2, min(24, round((f[3] - .9) / bay))) for f in F]; fl = arch * 2 + (8 if h % 3 == 0 and hm < 30 or SOHO and h % 2 and hm < 34 else 0)
        if (SOHO or SIDE or hm >= 48) and not iron:   # iron and glass at the street all round; the big stores of 1885 to 1915 in three parts with tall arches; brick of every shade, some of it painted long ago
            big1 = 1885 <= y <= 1916 and (w > 13 or hm > 29) and hm > 21; fl += 16
            if kind == 'b':
                if ware and not ('Utilitarian' in st or h % 5 == 0): look = 'loft'
                c = pick(['buff', 'lime', 'sand', 'deep', 'buff', 'white', 'red', 'pale', 'umber'], 3) if big1 else pick(['red', 'deep', 'umber', 'pale', 'rust', 'deep', 'ash', 'umber', 'red', 'white', 'buff'], 3)
            if re.search('Limestone', m1): kind, c = 's', 'lime'
            elif m1 == 'Granite': kind, c = 's', 'grey'
            if big1: look = 'grand'; nb = [max(1, min(16, round((f[3] - .9) / 4.3))) for f in F]
    if SIDE:   # the colour a flight saw; our guess only where none did
        import side; q = side.colour(float(B[i][1][0]), float(B[i][1][1]), hm > 30)
        if q and kind == 'h': c = {'deep': 'deep', 'rust': 'orange', 'umber': 'brown', 'buff': 'tan', 'sand': 'tan', 'red': 'red', 'ash': 'grey', 'grey': 'grey'}.get(q[0], 'white')
        elif q: c = q[0]; kind = 's' if c in ('sand', 'lime', 'grey') and look == 'grand' else 'b'
        SAW[(q[1] if q else 'none')] += 1
    tops = []
    for yy, pp in sorted(high, key=lambda q: -q[1].area)[:4]:   # (a box of the same area where the piece is no rectangle)
        q = np.array(pp.minimum_rotated_rectangle.exterior.coords); r = np.array(pp.centroid.coords[0]); a, d = np.hypot(*(q[1] - q[0])), np.hypot(*(q[2] - q[1])); e = (q[1] - q[0]) / max(a, .1); z = math.sqrt(min(1, pp.area / max(a * d, .1))); tops.append([round(float(v), 1) for v in (*r, a * z, d * z, yy - hm)] + [round(math.atan2(-e[1], e[0]), 3)])
    sub = []; bw = 2.2 if kind == 'h' else 4.3 if look == 'grand' else bay; tall0 = (hm - hc - (3.6 if kind == 'h' else 4.6)) / max(1, s - 1)
    for y, Q in low:
        F2 = sides(Q, sk, aka) if y > 5 else []; sub.append([round(y, 1), [round(float(v), 1) for q in Q for v in q], max(1, round((y - hc - 4) / max(2.6, tall0)) + 1), [v for f in F2 for v in (f[2], max(1, min(24, round((f[3] - .9) / bw))))]])
    ghost = []   # a bare side wall that stands clear of its neighbour and can be seen from a street: room for a painted advertisement
    if SOHO and kind != 'h':
        for j in range(len(P)):
            a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
            if l < 8 or any(f[2] == j for f in F): continue
            v = np.array([(b - a)[1], -(b - a)[0]]) / l; near = max([float(B[q][6][0]) for t in (.25, .5, .75) for e in (1.2, 4) for q in T.query(sg.Point(a + (b - a) * t + v * e)) if q != i and U[q].contains(sg.Point(a + (b - a) * t + v * e))], default=0)
            if near > 5 and not U[i].contains(sg.Point((a + b) / 2 + v * 1.2)) and hm - near > 8.5 and min((g.distance(sg.Point((a + b) / 2 + v * 3)) for g in L), default=99) < 40: ghost.append((min(l, 16) * min(hm - near, 14), j, near))
        ghost = [max(ghost)[1], round(max(ghost)[2] + 1, 1)] if ghost and h % 5 < 2 else []
    if SIDE and sum(nb) * s > 330: why['too many windows for a row'] += 1; lost.append(addr); continue
    out.append(dict(k=(int(B[i][7][0]), int(B[i][7][1])), c=(float(B[i][1][0]), float(B[i][1][1])), s=sk, w=sum(nb) * s, r=[addr.replace(' Street', '').replace(' Avenue', ' Av'), round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), kind, look, c, s, fl, [v for f, n in zip(F, nb) for v in (f[2], n)], tops] + ([ghost] if ghost or sub else []) + ([sub] if sub else [])))
G = collections.defaultdict(list)
for o in out: G[(o['k'], int(o['c'][0] // 64), int(o['c'][1] // 64))].append(o)
Q = []
for g in G.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); cur, w = [], 0
    for o in sorted(g, key=lambda o: (o['s'], o['c'][0 if d[0] > d[1] else 1])):
        if cur and (w + o['w'] > (150 if SIDE else 170) or len(cur) == 6): Q.append(cur); cur, w = [], 0
        cur.append(o); w += o['w']
    Q.append(cur)
# colours the aerial photos of 2019 to 2025 show in the sun, where the record's word (or our guess from it) was another; and 116 Hudson Street, which the join leaves out
SEEN = {'94-100 Lafayette': 'buff', '1-19 Peck Slip': 'ash', '170-176 John': 'lime', '454-456 Greenwich': 'red', '111-113 Hudson': 'buff', '381-383 Broadway': 'sand', '19 Hudson': 'red', '78-80 Walker': 'ash', '407-409 Broadway': 'white', '236 Front': 'white', '222 Front': 'tan', '240 Front': 'tan', '165-167 Hudson': 'pale', '159-163 Hudson': 'pale', '129-133 Hudson': 'pale', '194-206 Church': 'buff',
        '24 Laight': 'pale', '26 Laight': 'pale', '28 Laight': 'pale', '81 Hudson': 'pale', '300 Canal': 'white', '391 Broadway': 'lime', '400 Broadway': 'white', '84-85 South': 'white'}
for o in out:
    if not SIDE and SEEN.get(o['r'][0]) == 'ash': o['r'][5:7] = ['b', 'loft']   # (the houses' kit has no ash brick)
    o['r'][7] = o['r'][7] if SIDE else SEEN.get(o['r'][0], o['r'][7])
for g in Q:
    if not SIDE and any(o['r'][0] == '118 Hudson' for o in g) and not any(o['r'][0] == '116 Hudson' for o in out): g.append(dict(r=['116 Hudson', 375.4, 4647.3, [364.0, 4645.1, 385.5, 4636.6, 390.4, 4648.8, 368.9, 4657.3], 19.6, 'b', 'loft', 'red', 5, 0, [3, 4], [[373.9, 4648.2, 11.0, 14.0, 6.5, 0.376]]]))
f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/downtown/rows.py from " + ("the City's tax lots" if SIDE else "the landmark commission's open data") + " and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, kind (h house, i iron, b brick, s stone), look, colour, storeys, flags (1 pitched roof, 2 round arches, 4 granite shop, 8 fire stairs), [side, bays ...], what stands on the roof, SoHo: [side with a painted advertisement, from what height]]\n  RP.Villages.LOFTS = " + ('RP.Villages.LOFTS.concat(' if SOHO or SIDE else '') + "[\n")
f.write(',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ]' + (')' if SOHO or SIDE else '') + ';\n})();\n'); f.close()
if len(sys.argv) > 3: print([(o['r'][0], o['r'][4:10]) for o in out if o['r'][4] >= 48])
print(sum(len(o['r']) > 12 and len(o['r'][12]) > 0 for o in out), 'painted walls;', sum(len(o['r']) > 13 for o in out), 'with lower wings'); print('seen in the sun / only in the shade / not at all:', dict(SAW)) if SIDE else None; print(len(D), 'in the data,', len(out), 'in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter((o['r'][5], o['r'][6]) for o in out), max(o['w'] for o in out)); print('\n'.join(sorted(lost)) if len(sys.argv) > 3 else '')
