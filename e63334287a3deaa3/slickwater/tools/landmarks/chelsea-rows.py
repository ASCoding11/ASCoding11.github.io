"""The old rows of Chelsea, Gramercy Park and Stuyvesant Square -> js/city/landmarks/chelsearows.js. The method, and most of the code, is the Villages' (villages/rows.py);
what differs: the districts, the streets around them, the houses' kinds (nearly all are private houses with high stoops), and what is left out.
The data: the landmark commission's building records on NYC Open Data (gpmc-yuvp), one or more files lpc*.json in a folder outside the repo.
chelsea-register.py adds lpc_z.json to that folder from register.json. RUN IT AGAIN WHENEVER THE TILES CHANGE, and after a landmark's cut takes one of its houses.   python3 -B chelsea-rows.py <folder>"""
import json, re, sys, os, glob, collections, hashlib, subprocess, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; from tile import bld; from common import polys
OUT = os.path.join(H, '..', '..', 'js', 'city', 'landmarks', 'chelsearows.js')
# the stoops as the laser scan of 2017 shows them (lowereaststoops.py): name -> [height, middle as a share of the front from the left, reach]; height 0: surely none. Houses it can't tell are not in it
STOOPS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chelsea-stoops.json')))
def stoop(name, bh, di, n, shop):
    q = STOOPS.get(name)
    if shop or not q: return bh, di
    return (round(min(q[0], 2.6), 2), min(n - 1, int(q[1] * n)) if n % 2 == 0 or .4 < q[1] < .6 else n - 1 if q[1] > .5 else 0) if q[0] else (0, di)
def reaches(): return "  // how far the measured stoops come out\n  RP.Villages.CHREACH = " + json.dumps({a: q[2] for a, q in STOOPS.items() if q[0]}, separators=(',', ':')) + ";\n"
KIND = re.compile(r'Row House|Stable|Mixed|Mansion|Not deter|Store and|Flats|Apartment B|Tenement|Town House|Dwelling|Residential Struct|Apartments and Comm|Apartment House|House|Multiple'); SHOP = re.compile(r'Commerc|Store')
D = [x for f in sorted(glob.glob(sys.argv[1] + '/lpc*.json')) for x in json.load(open(f)) if KIND.search(x['build_type'])]
R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
def weight(o):  # windows of all its fronts, about: what its detail costs
    r = o['r']; return (r[7] + sum(r[12][2::2])) * r[8] + (12 if r[11] & 4 else 0) + 10
def parts(g):  # at most six houses in one piece, fewer when they are big
    Q = [[]]; w = 0
    for o in g:
        q = weight(o)
        if Q[-1] and (len(Q[-1]) == 6 or w + q > 118): Q.append([]); w = 0
        Q[-1].append(o); w += q
    return Q
def key(s): m = re.search(r'(\d+)(?:st|nd|rd|th)?\b(?! ?-)', s) if re.search(r'^(?:[EW]|East|West)\b\.? \d', s) else None; return m.group(1) if m else re.sub(r'^(West|East|W|E) ', '', s + ' ?').split()[0].lower()
L = []; LK = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1300 < a[0] < 2000 and 700 < a[1] < 2950 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], b[:2]])); LK.append(key(R['names'][q[2]]))
RT = shapely.STRtree(L)
B = bld(400, 1750, 1500); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
from chelsea_body import front, steps   # noqa: the measured body: the house on the street, what stands higher on it and lower behind it
geo = lambda x: [sg.shape(x['the_geom'])] if x.get('ours') else polys(x['the_geom'])   # register.json's are in metres already
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n, near=3):   # near: what stands closer than this is a step or a sliver, not a neighbour
    for d in (3, 6, 9, 12, 15, 18, 21, 24, 27, 30):
        p = sg.Point(m + n * d)
        if near <= d < 15 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
own = set()
for x, z in json.loads(subprocess.check_output(['node', os.path.join(H, 'chelsea-cuts.js')])) + [o[1:3] for o in json.load(open(os.path.join(H, 'chelsea-others.json')))]:   # and what other parts made by hand (tests/chelsea-doubles.js)
    c = [i for i in T.query(sg.Point(x, z)) if U[i].buffer(.1).contains(sg.Point(x, z))]
    own |= {i for i in range(len(B)) if abs(B[i][1][0] - x) < .06 and abs(B[i][1][1] - z) < .06}   # the middle of a bent building can lie outside it
    if c: own.add(min(c, key=lambda i: np.hypot(B[i][1][0] - x, B[i][1][1] - z)))
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set()
for x in D:
    g = shapely.union_all(geo(x)); c = max([(U[i].intersection(g).area, i) for i in T.query(g)], default=(0, 0)); i = c[1]
    if c[0] < .6 * g.area: why['not found'] += 1; continue
    if i in own or i in seen: why['taken'] += 1; continue
    if not .55 < g.area / U[i].area < 1.7: why['several houses in one'] += 1; continue
    p = big(U[i]).simplify(.5); hm = float(B[i][6][0]); wings = []; y, g = front(B[i], U[i], lambda m, n: street(m, n), 3)
    if g.area > .3 * p.area and 6 < y < 27 and len(g.exterior.coords) < 25: wings = steps(B[i], y, g, 9); p, hm = g, float(y)
    P = np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]; addr = re.sub(r'\s*\(.*', '', x['des_addres']); sk = key(re.sub(r'^[\d½/ ,-]+(?:Rear )?', '', addr)); F = []
    if not 6 < hm < 27 or len(P) > 24: why['height or shape'] += 1; continue
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, j, l))
    if not F and x.get('ours'):
        for j in range(len(P)):
            a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a))); s = l > 3 and street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l, 7)
            if s: F.append((s != sk, j, l))
    F.sort(key=lambda f: (f[0], -f[2]))
    if not F or F[0][0] and len(F) > 1 and not x.get('ours'): why['no front'] += 1; continue
    if F[0][2] > 17: why['wide'] += 1; continue
    seen.add(i); h = hsh(addr); st, bt, m = x['style_prim'], x['build_type'], x['mat_prim'] + ' ' + x['mat_sec']; y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1860').group(0)); ten = bool(re.search('Tenement|Apart', bt)); shop = bool(SHOP.search(bt))
    t = 'fed' if 'Federal' in st else 'greek' if 'Greek' in st and 'neo' not in st else 'neo' if 'neo-Grec' in st else 'ital' if re.search('Italianate|Second Emp', st) else 'queen' if re.search('Queen|Romanesque', st) else 'ren' if re.search('Renaiss|Beaux|Colonial|Neoclass', st) else 'fed' if y < 1833 else 'greek' if y < 1851 else 'ital' if y < 1872 else 'neo' if y < 1884 else 'queen' if y < 1893 else 'ren'
    if ten and t in ('ital', 'greek'): t = 'ten'
    c = 'brown' if 'Brownstone' in x['mat_prim'] else ['grey', 'cream', 'white', 'pink', 'dark', 'cream', 'grey', 'red'][h % 8] if re.search('Stucco|Masonry|Permast', x['mat_prim']) else 'buff' if re.search('Buff|Light|Beige|White Br', m) else 'tan' if re.search('Tan|Yellow|Roman', m) else 'orange' if 'Orange' in m else None
    if not c: c = {'fed': ['red', 'orange', 'red', 'deep', 'white', 'red', 'orange', 'grey'], 'greek': ['red', 'red', 'orange', 'deep', 'red', 'cream', 'red', 'orange', 'grey', 'red'], 'ital': ['red', 'deep', 'orange', 'red', 'cream', 'red', 'white', 'deep'], 'ten': ['red', 'deep', 'orange', 'red', 'cream', 'deep', 'white'], 'neo': ['deep', 'red', 'orange', 'red', 'deep'], 'queen': ['red', 'deep', 'orange', 'tan'], 'ren': ['buff', 'tan', 'red', 'orange', 'buff', 'red']}[t][h // 8 % {'fed': 8, 'greek': 10, 'ital': 8, 'ten': 7, 'neo': 5, 'queen': 4, 'ren': 6}[t]]
    w = F[0][2]; n = max(2, round((w - .5) / (1.85 if ten and t != 'ren' else 2.0 if ten else 2.45)) if w > 5 else 2); n = min(n, 9); mans = 1 if 'Empire' in st and hm > 11 else 0; top = hm - (2.9 if mans else 0)
    bh = 0 if shop else {'fed': .9, 'greek': 1.45, 'ital': 1.8, 'neo': 1.9, 'queen': 1.7, 'ren': .7, 'ten': .7}[t]; bh = .7 if ten and bh else bh; bh = .6 if hm < 8.5 and bh else bh; g0 = 3.7 if shop else bh; hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[t]; s = max(1, round((top - hc - g0) / 3.15)) + (1 if shop else 0)
    if shop and s < 2: why['too low for a shop'] += 1; seen.discard(i); continue
    dorm = 2 if t == 'fed' and hm < 10.8 and w < 9 else 0
    if dorm: s = max(1 + shop, round((hm - hc - g0) / 2.95) + (1 if shop else 0))
    di = n // 2 if ten or n > 4 else 0 if hsh(sk + str(int(x['block']))) % 2 else n - 1; esc = 1 if ten and s >= 4 and h % 4 else 0; vine = 1 if not ten and not shop and h % 19 == 0 else 0; shut = 1 if t in ('fed', 'greek') and not shop and h % 3 == 0 else 0
    sd = []
    bh, di = stoop(addr.replace(' Street', '').replace(' Avenue', ' Av'), bh, di, n, shop)
    for f in F[1:3]:
        if f[2] < 26: sd += [f[1], max(1, round((f[2] - .5) / 3.0))]
    out.append(dict(k=(int(B[i][7][0]), int(B[i][7][1])), s=sk, blk=x['block'], c=(float(p.centroid.x), float(p.centroid.y)), r=[addr.replace(' Street', '').replace(' Avenue', ' Av'), round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), c, t, n, s, bh, di, shop * 1 + dorm // 2 * 2 + esc * 4 + vine * 8 + shut * 16 + mans * 32, [F[0][1], *sd]] + ([wings] if wings else [])))
G = collections.defaultdict(list)
for o in out: a = o['c']; G[(o['k'], o['s'], o['blk'], int(a[0] // 64), int(a[1] // 64))].append(o)
Q = []
for g in G.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); g = sorted(g, key=lambda o: o['c'][0 if d[0] > d[1] else 1]); Q += parts(g)
f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/chelsea-rows.py from the landmark commission's open data and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, wall, kind, windows, storeys, stoop, door, flags (1 shop, 2 dormers, 4 fire stairs, 8 ivy, 16 shutters, 32 mansard), [front side, another side, its windows ..], wings and setbacks: [top, outline, foot]]\n  RP.Villages.CHELSEA = [\n" + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ];\n' + reaches() + '})();\n'); f.close()
print(len(D), 'in the data,', len(out), 'houses in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter(o['r'][6] for o in out), collections.Counter(o['r'][5] for o in out), sum(o['r'][11] & 1 for o in out), 'shops')
