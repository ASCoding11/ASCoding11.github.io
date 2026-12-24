"""What plain.py leaves: the big new houses, project houses, schools, small churches, garages and odd shapes between Canal and 14th Street -> js/city/landmarks/villagebigdata.js, for
villagebig.js (V.BIG) and, where it is only an old house of an odd shape, villageblocks.js (V.MOREBLOCKS). The masses are the City's own roofs, laid on one another level by level; colour and
kind are its records as our tiles have them; NAMED says what we know better. Give it a fresh list of what stands already:
    OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js     then     python3 -B tools/landmarks/villages/big.py /tmp/heights.json
It may be run again at any time: the houses of its own last output don't count as made."""
import json, re, sys, os, math, collections, hashlib, numpy as np, shapely, shapely.geometry as sg
H0 = os.path.dirname(os.path.abspath(__file__)); G0 = os.path.join(H0, '..', '..', '..'); sys.path[:0] = [os.path.join(H0, '..')]; from tile import bld
OUT = os.path.join(G0, 'js', 'city', 'landmarks', 'villagebigdata.js')
src = open(os.path.join(H0, 'plain.py')).read(); exec(re.search(r"^FORMS = .*$", src, re.M)[0]); W = open(os.path.join(G0, 'js', 'city', 'walls.js')).read(); MATS = re.findall(r"^    '([a-z]+):", W, re.M)
HEX = {m: (t.strip(), c) for m, t, c in re.findall(r"^    '([a-z]+): *([a-z]+) *\| *(#[0-9a-f]{6})", W, re.M)}
HEX['clubbrick'] = ('brick', '#c4bba6')   # the Boys' Club after photographs: pale brick (credits/lowereast.md)
HOU = [(1010, 3480), (1230, 3512), (1420, 3552), (1700, 3532), (2030, 3480), (2300, 3437), (2700, 3385)]   # Houston Street east of Broadway: south of it is the Lower East Side's
AREA = shapely.union_all([sg.Polygon([(600, 3540), (930, 3555), (1040, 3535), (1040, 4090), (1090, 4240), (1090, 4322), (560, 4326)]), sg.Polygon([(-340, 2470), (600, 2470), (605, 3590), (560, 4322), (484, 4300), (-145, 4146), (-420, 4050), (-900, 2830), (-340, 2700)]), sg.Polygon([(601, 2470), (1150, 2470), (1230, 3480), (925, 3560), (606, 3590)]), sg.Polygon([(1140, 2456), (2700, 2456)] + HOU[::-1][:-1] + [(1150, 3490)])])
# x, z: kind, wall ('' the City's), words over the door, floors
NAMED = {(1776.3, 2660.3): ('schl', 'buff', 'EAST SIDE COMMUNITY HIGH SCHOOL'), (2158.6, 2652.7): ('schl', '', 'PUBLIC SCHOOL 61'), (2492.4, 2649.9): ('schn', '', 'PUBLIC SCHOOL 34'), (2443.9, 3216.4): ('schl', '', 'PUBLIC SCHOOL 15'), (1754.3, 3281.1): ('schl', '', 'PUBLIC SCHOOL 63'),
    (1475.3, 2490.3): ('schl', 'red', 'EYE AND EAR INFIRMARY'), (1463.0, 2518.5): ('schl', 'red', 'EYE AND EAR INFIRMARY'), (1570.7, 3217.9): ('schl', '', 'PUBLIC SCHOOL'), (2004.2, 3267.9): ('schl', '', 'HOLY REDEEMER SCHOOL'), (1333.2, 2835.5): ('schl', 'buff', 'THE BARNEY BUILDING'),
    (2125.7, 3152.9): ('schn', 'red', 'THE EARTH SCHOOL'), (347.9, 4028.6): ('schl', 'cream', 'VOCATIONAL HIGH SCHOOL'), (25.7, 3645.9): ('schl', '', 'CITY AS SCHOOL'), (1298.9, 3059.5): ('schn', '', "SAINT GEORGE ACADEMY"), (1475.6, 3374.9): ('schl', '', 'LA SALLE ACADEMY'), (2119.7, 2988.1): ('schn', 'buff', "SAINT BRIGID SCHOOL"),
    (1720.6, 2523.1): ('schl', 'buff', 'IMMACULATE CONCEPTION'), (1835.0, 2760.1): ('schn', 'clubbrick', "THE BOYS CLUB"), (2229.5, 3110.0): ('civ', 'red', 'SIXTH STREET COMMUNITY CENTER'), (1747.0, 2808.3): ('civ', '', 'TENTH STREET BATHS'), (1581.9, 2484.3): ('fire', '', 'ENGINE 5'),
    (-145.9, 4048.3): ('fins', '', ''), (-96.6, 3697.3): ('loft', '', ''), (-65.1, 3771.5): ('grid', '', ''), (-273.0, 3680.9): ('park', '', ''), (2467.4, 2564.8): ('chap', 'buff', "SAINT EMERIC"), (401.1, 4092.5): ('post', '', ''), (978.6, 3571.5): ('grid', '', ''), (1230.1, 3103.1): ('curt', 'terrawhite', 'COOPER HOTEL'), (1549.5, 2956.8): ('chap', '', "SAINT CYRIL"), (2481.3, 3210.2): ('chap', 'tan', 'SAN ISIDORO')}
HAND = [(2114.3, 2957.6), (1951.2, 3275.0), (166.3, 4016.6), (1690.1, 2838.5), (1462.0, 2964.0), (2053.1, 3294.5)]   # villagesfinish.js
THEIRS = [(1347.4, 3510.2), (1094.5, 3506.8), (953.3, 2519.1), (-16.0, 3993.0), (1124.9, 2497.8), (1475.3, 2490.3), (1066.0, 2488.6), (1029.7, 2501.5), (1240.3, 2481.2), (747.8, 2487.4)]   # the Lower East Side's (lowereastnew.js); inside One Union Square South (chelsea-union.js); on the lot of a loft in chelsea-lofts.js; the north side of E 14th Street (eastsidefifth.js)
KIND = {'glass': 'curt', 'slabs': 'curt', 'stripe': 'pier', 'bands': 'pier', 'intl': 'curt', 'esb': 'loft', 'new loft': 'grid', 'condo': 'grid', 'bay fronts': 'grid', 'grid': 'grid', 'panels': 'grid', 'concrete': 'grid', 'punched': 'grid', 'ribbon': 'schn', 'postwar': 'post', 'project': 'proj', 'school': 'schl', 'civic': 'civ',
        'firehouse': 'fire', 'limestone': 'civ', 'grand': 'loft', 'three-part': 'loft', 'deco brick': 'loft', 'deco': 'loft', 'garment': 'loft', 'loft': 'loft', 'stores': 'loft', 'daylight': 'loft', 'industrial': 'loft', 'round arch': 'loft', 'hotel': 'civ', 'prewar': 'loft', 'church': 'chap', 'theatre': 'civ', 'decks': 'park', 'cast iron': 'loft'}
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); polys = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]; grow = lambda g, d: g.buffer(d, join_style=2, mitre_limit=2)
R = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L, LK = [], []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1100 < a[0] < 2900 and 2250 < a[1] < 4600 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]])); LK.append(R['names'][q[2]])
RT = shapely.STRtree(L)
def whole(p):
    A = lambda r: float((r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1]).sum()); o = getattr(p, 'outer', np.asarray(p)); g = shapely.make_valid(sg.Polygon(o))
    for h in getattr(p, 'holes', ()):
        if len(h) > 2: v = shapely.make_valid(sg.Polygon(h)); g = g.union(v) if A(h) * A(o) > 0 else g.difference(v)
    return g
B = bld(850, 3400, 2300); U = [grow(shapely.union_all([grow(whole(p), .06) for y, p in q[4] if len(p) > 2]), -.05) for q in B]; T = shapely.STRtree(U)
def open_(p, me=-1): return not any(U[i].contains(p) for i in T.query(p))
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 15 and not open_(p): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
def solid(g):   # no holes: a court is opened by cutting the body in two through its middle
    out = []
    for p in polys(g):
        h = [r for r in p.interiors if sg.Polygon(r).area > 14]
        if not h: out.append(sg.Polygon(p.exterior)); continue
        c = sg.Polygon(max(h, key=lambda a: sg.Polygon(a).area)).centroid.x; x0, z0, x1, z1 = p.bounds; q = sg.Polygon(p.exterior, h); out += solid(q.intersection(sg.box(x0 - 1, z0 - 1, c, z1 + 1))) + solid(q.intersection(sg.box(c, z0 - 1, x1 + 1, z1 + 1)))
    return out
def ring(g):
    for d in (.35, .7, 1.2, 2):
        p = max(polys(grow(grow(sg.Polygon(g.exterior).simplify(d), -.25), .25)) or [sg.Polygon(g.exterior)], key=lambda v: v.area); c = np.array(sg.polygon.orient(p.simplify(.12), 1).exterior.coords)[:-1]
        if len(c) <= 26: break
    return c.round(1)
def layers(q):
    P = sorted(((float(y), whole(p)) for y, p in q[4] if len(p) > 2), key=lambda a: a[0]); P = [(y, g) for y, g in P if g.area > .5]; C = []
    for y, g in P:
        if C and y - C[-1][0][-1] < 2.4 and y - C[-1][0][0] < 3.8: C[-1][0].append(y); C[-1][1].append(g)
        else: C.append(([y], [g]))
    lv = [(sum(y * g.area for y, g in zip(*c)) / sum(g.area for g in c[1]), shapely.union_all([grow(g, .05) for g in c[1]])) for c in C]; tot = sum(g.area for y, g in lv)
    # the small steps join the level below them, until six are left
    while len(lv) > 6:
        i = min(range(1, len(lv)), key=lambda i: lv[i][1].area * (lv[i][0] - lv[i - 1][0])); lv[i - 1] = (lv[i - 1][0], lv[i - 1][1].union(lv[i][1])); del lv[i]
    if len(lv) > 1 and lv[0][0] < 2.4: del lv[0]   # (a terrace, not a storey)
    out, y0 = [], 0
    for i, (y, g) in enumerate(lv):
        up = grow(grow(shapely.union_all([h for v, h in lv[i:]]), .5), -.55); up = grow(grow(up, -.7), .7)
        for p in solid(up):
            if p.area > 9: out.append((y0, y, p))
        y0 = y
    return out, tot
old = set()
if os.path.exists(OUT): old = {(float(a), float(b)) for a, b in re.findall(r'\["[^"]*",(-?[\d.]+),(-?[\d.]+),', open(OUT).read())}
C = np.array([(c[0], c[1], c[2] if len(c) > 2 else 2) for o in json.load(open(sys.argv[1])) for c in o[3] if not str(o[0]).startswith('vbig') and not (o[0] == 'stBrigid' and c[1] > 2980) and (round(c[0], 1), round(c[1], 1)) not in old], float)
AV = re.compile(r'(^| )Av( |$)|Bowery|Houston|14 St|Marks|Astor|Cooper|Broadway|Hudson St|Varick|Lafayette|Bleecker|Canal|W 8 St|Spring|Christopher')
big, small, seen = [], [], collections.Counter()
for i, q in enumerate(B):
    x, z = map(float, q[1][:2])
    if not AREA.contains(sg.Point(x, z)) or (np.hypot(C[:, 0] - x, C[:, 1] - z) < C[:, 2] + .3).any(): continue
    if any(math.hypot(a - x, b - z) < 1 for a, b in HAND + THEIRS): seen['by hand'] += 1; continue
    know = next((v for (a, b), v in NAMED.items() if math.hypot(a - x, b - z) < 1), ('', '', '')); I = q[5]; form = FORMS[int(I[0])]; mat = know[1] or (MATS[int(I[1]) - 8] if 8 <= I[1] < 8 + len(MATS) else 'red')
    S, area = layers(q)
    if not S: continue
    top = max(s[1] for s in S); H = max((s[1] for s in S if s[2].area > .3 * area), default=S[0][1])
    if H < 3 or area < 40: seen['a shed'] += 1; continue
    rows, F, SF = [], [], []
    for li, (y0, y1, p) in enumerate(S):
        P = ring(p); code = ''
        for j in range(len(P)):
            a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a))); c = 'b'
            if l > 1.2:
                n = np.array([(b - a)[1], -(b - a)[0]]) / l; m = (a + b) / 2
                s = street(m, n) if y0 < 1 and l > 2.4 else None
                if s: c = 's' if AV.search(s) else 'f'; F.append((l, s, c)); SF.append(sg.LineString([a, b]).buffer(1.2))
                elif y0 < 1: c = 'w' if all(open_(sg.Point(m + n * d)) for d in (1.2, 4)) else 'b'
                else:   # higher up: free where nothing as high as itself stands close by
                    c = 'w'
                    for d in (1.2, 4):
                        t = sg.Point(m + n * d)
                        if any(U[k].contains(t) and k != i and float(B[k][6][0]) > y1 - 2 for k in T.query(t)) or any(o is not p and o[0] <= y0 + .1 and o[1] >= y1 - .1 and o[2].contains(t) for o in S): c = 'b'; break
                    if any(v.contains(sg.Point(m)) for v in SF): c = 'u'
            code += c
        rows.append([round(y0, 1), round(y1, 1), [round(float(v), 1) for r in P for v in r], code])
    if not F and area > 260:   # a tower in its own garden: its longest open side is the front
        w = [(math.hypot((r[2] + r[2][:2])[2 * j + 2] - r[2][2 * j], (r[2] + r[2][:2])[2 * j + 3] - r[2][2 * j + 1]), k, j) for k, r in enumerate(rows) if r[0] < 1 for j, c in enumerate(r[3]) if c == 'w']
        if w: l, k, j = max(w); rows[k][3] = rows[k][3][:j] + 'f' + rows[k][3][j + 1:]; F.append((l, LK[RT.nearest(sg.Point(x, z))], 'f'))
    if not F: seen['on no street'] += 1; continue
    st = max(F)[1]; kind = know[0] or KIND.get(form); fl = int(I[6]); name = '%s %d' % (st, round(z if re.search('Av|Bowery|Hudson|Varick|Greenwich|Washington|West St', st) else x))
    if kind == 'schl' and not know[0] and (H < 14 or fl < 4): kind = 'schn'
    if kind == 'chap' and not know[0] and area > 700: kind = 'schn'
    if kind in ('grid', 'curt', 'pier') and H < 8: kind = 'schn'
    if not kind and H > 29: kind = 'loft'
    if kind:
        t, c = HEX.get(mat, ('stucco', '#8d9092')); big.append([name, round(x, 1), round(z, 1), kind, t, c, fl if fl > 0 else max(1, round(H / 3.4)), hsh('%.0f %.0f' % (x, z)) % 9973, know[2], round(H, 1), rows]); seen[kind] += 1
    else:   # an old house, a shop
        g = max((r for r in rows if r[0] < 1), key=lambda r: ('s' in r[3], 'f' in r[3], len(r[2]))); P = g[2]; hi = max([r[1] for r in rows if r[0] < 1 and r[2] == P]); fr = [j for j, c in enumerate(g[3]) if c in 'fs']
        if not fr: seen['on no street'] += 1; continue
        full = [r for r in rows if r[1] <= H + .2]; base = max(full, key=lambda r: r[1]) if H - hi > 2 else g; P = base[2]
        if base is not g: fr = [j for j in range(len(P) // 2) if street((np.array(P[2 * j:2 * j + 2]) + np.array((P + P[:2])[2 * j + 2:2 * j + 4])) / 2, (lambda e: np.array([e[1], -e[0]]) / max(.1, np.hypot(*e)))(np.array((P + P[:2])[2 * j + 2:2 * j + 4]) - np.array(P[2 * j:2 * j + 2])))]
        steps = sum(v.area for y0, y1, v in S if y0 < 1 and abs(y1 - H) > 2.2) + sum(v.area for y0, y1, v in S if y0 >= 1 and abs(y1 - H) > 2.2 and y1 > H)
        if not fr or area < 45 or steps > .15 * area:   # an old house in steps: as a pile of layers
            t, c = HEX.get(mat, ('brick', '#87503f')); big.append([name, round(x, 1), round(z, 1), 'ten', t, c, max(1, fl), hsh('%.0f %.0f' % (x, z)) % 9973, '', round(H, 1), rows]); seen['ten'] += 1; continue
        w = lambda j: math.hypot((P + P[:2])[2 * j + 2] - P[2 * j], (P + P[:2])[2 * j + 3] - P[2 * j + 1]); fr = sorted((j for j in fr if w(j) > 2.6), key=lambda j: -w(j))
        if not fr: seen['too narrow'] += 1; continue
        c = next((v for k, v in (('white', 'white'), ('grey|concrete|zinc', 'grey'), ('cream|lime|beige', 'cream'), ('orange|salmon|ochre', 'orange'), ('dark|maroon', 'deep'), ('red', 'red'), ('brown', 'brown'), ('tan', 'tan'), ('buff', 'buff')) if re.search(k, mat)), 'red'); h = round(min(H, base[1]) if base is not g else H, 1); t = 'shop' if h < 8 else 'flat'
        small.append([name, round(x, 1), round(z, 1), P, h, c, t, max(1, round((h - 1.2) / 3.8)) if t == 'shop' else fl if fl > 1 and 2.6 < (h - 4.8) / (fl - 1) < 4.2 else max(2, 1 + round((h - 4.6) / 3.1)), fr[:4], [], 1900, (1 if 's' in g[3] else 0) | (2 if h > 11 else 0)]); seen['small ' + t] += 1
G = collections.defaultdict(list); [G[int(r[1] // 64), int(r[2] // 64)].append(r) for r in small]; js = lambda o: json.dumps(o, separators=(',', ':')); Q = [g[i:i + 3] for g in G.values() for i in range(0, len(g), 3)]
with open(OUT, 'w') as f: f.write("/* Made by tools/landmarks/villages/big.py from the City's records and 3D model as our tiles have them. Don't edit. */\n(function () {\n  'use strict';\n  var V = RP.Villages;\n  // [where, x, z, kind, wall's surface, colour, floors, number, words, height, [[from, to, outline, sides: s a shopping street, f a street, u above a street, w open, b blind], ...]]\n  V.BIG = [\n" + ',\n'.join('    ' + js(r) for r in big) + "\n  ];\n  // as in villageblocksdata.js\n  V.MOREBLOCKS = (V.MOREBLOCKS || []).concat([\n" + ',\n'.join('    ' + js(g) for g in Q) + "\n  ]);\n})();\n")
print(len(big), 'big,', len(small), 'small;', os.path.getsize(OUT), 'bytes', dict(seen))
