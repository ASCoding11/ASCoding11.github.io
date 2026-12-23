"""The houses of the historic districts (Greenwich Village, South Village, East Village, NoHo, St Mark's ...) -> js/city/landmarks/villagerows.js.
For every row house and tenement in the landmark commission's open data (dataset gpmc-yuvp: date, style, material, kind of house) that stands alone in our tiles:
outline, height, front side, and what V.house needs. Windows across and storeys are worked out from width and height, brick shades by chance (the data only says "brick").
Run it again after a V.cut takes one of its houses.   python3 -B rows.py <folder with lpc*.json>"""
import json, re, sys, os, glob, collections, hashlib, subprocess, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..'), os.path.join(H, '..', '..', 'city')]; from tile import bld; from common import polys
OUT = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks', 'villagerows.js')
BUSY = re.compile(r"Avenue|Blee|MacDougal|Christopher|Hudson|8th Street|Mark'?s|Orchard|Ludlow|Carmine|Bowery|Houston", re.I)
KIND = re.compile(r'Row House|Tenement|Town House|Dwelling|Residential Struct|Apartments and Comm|Apartment House|House|Multiple'); SHOP = re.compile(r'Commerc|Store')
D = [x for f in sorted(glob.glob(sys.argv[1] + '/lpc*.json')) for x in json.load(open(f)) if KIND.search(x['build_type']) and x['hist_dist'] and not re.search('Tribeca|Ladies|Gramercy|SoHo|African', x['hist_dist'])]
R = json.load(open(os.path.join(H, '..', '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
def weight(o):  # windows of all its fronts, about: what its detail costs
    r = o['r']; return (r[7] + sum(r[12][2::2])) * r[8] + (12 if r[11] & 4 else 0) + 10
def parts(g):  # at most six houses in one piece, fewer when they are big
    Q = [[]]; w = 0
    for o in g:
        q = weight(o)
        if Q[-1] and (len(Q[-1]) == 6 or w + q > 170): Q.append([]); w = 0
        Q[-1].append(o); w += q
    return Q
ORD = dict(first='1', second='2', third='3', fourth='4', fifth='5', sixth='6', seventh='7', eighth='8', ninth='9', tenth='10')
def key(s): k = key0(s); return ORD.get(k, k)
def key0(s): m = re.search(r'(\d+)(?:st|nd|rd|th)?\b(?! ?-)', s) if re.search(r'^(?:[EW]|East|West)\b\.? \d', s) else None; return m.group(1) if m else re.sub(r'^(West|East|W|E) ', '', s + ' ?').split()[0].lower()
L = []; LK = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1200 < a[0] < 2600 and 2300 < a[1] < 4700 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']):
        L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]]))   # (with its bends)
        LK.append(key(R['names'][q[2]]))
RT = shapely.STRtree(L)
B = bld(700, 3400, 2000); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21, 24, 27):
        p = sg.Point(m + n * d)
        if d < 15 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
own = set()
for x, z in json.loads(subprocess.check_output(['node', os.path.join(H, 'cuts.js')])):
    c = [i for i in T.query(sg.Point(x, z)) if U[i].buffer(.1).contains(sg.Point(x, z))]
    if c: own.add(min(c, key=lambda i: np.hypot(B[i][1][0] - x, B[i][1][1] - z)))
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); out = []; why = collections.Counter(); seen = set()
def height(i, g):   # of the part of building i that a house takes
    h = [(sg.Polygon(p).buffer(0).intersection(g).area, float(y)) for y, p in B[i][4] if len(p) > 2]; h = [q for q in h if q[0] > .12 * g.area]; return max(q[1] for q in h) if h else float(B[i][6][0])
def fronts(P, sk):
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l < 3: continue
        s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
        if s: F.append((s != sk, j, l))
    F.sort(key=lambda f: (f[0], -f[2])); return F
good = lambda F: F and not (F[0][0] and len(F) > 1)
ring = lambda p: np.array(sg.polygon.orient(p, 1).exterior.coords)[:-1]
# one outline of ours that holds several of the commission's houses is cut up along theirs, when together they fill it
SHARE = collections.defaultdict(list)
for x in D:
    g = shapely.union_all(polys(x['the_geom'])); c = max([(U[i].intersection(g).area, i) for i in T.query(g)], default=(0, 0))
    if c[0] > .6 * g.area and g.area < .55 * U[c[1]].area and not any(q.intersection(g).area > .5 * g.area for q in SHARE[c[1]]): SHARE[c[1]].append(g)
SPLIT = {i for i, q in SHARE.items() if len(q) > 1 and shapely.union_all(q).buffer(.3).intersection(U[i]).area > .95 * U[i].area}; done = []; FAIL = set()
for x in D:
    g = shapely.union_all(polys(x['the_geom'])); c = max([(U[i].intersection(g).area, i) for i in T.query(g)], default=(0, 0)); i = c[1]
    if c[0] < .6 * g.area: why['not found'] += 1; continue
    cut = i in SPLIT and any(q.equals(g) for q in SHARE[i])
    if i in own or i in seen or cut and any(q.equals(g) for q in done): why['taken'] += 1; continue
    if not cut and not .55 < g.area / U[i].area < 1.7: why['several houses in one'] += 1; continue
    full = big(U[i].intersection(g.buffer(.15))) if cut else big(U[i]); p = full.simplify(.5); P = ring(p); hm = height(i, g) if cut else float(B[i][6][0]); addr = re.sub(r'\s*\(.*', '', x['des_addres']); sk = key(re.sub(r'^[\d½/ ,-]+(?:Rear )?', '', addr)); F = fronts(P, sk)
    if not good(F) or len(P) > 24:   # a front in small steps: the box round it will do, if it is nearly one
        q = full.minimum_rotated_rectangle
        if full.area > .8 * q.area: p = q; P = ring(q); F = fronts(P, sk)
    if not 6 < hm < 31 or len(P) > 24: why['height or shape'] += 1; continue
    if not good(F): why['no front'] += 1; continue
    if F[0][2] > 31: why['wide'] += 1; continue
    done.append(g) if cut else seen.add(i); h = hsh(addr); st, bt, m = x['style_prim'], x['build_type'], x['mat_prim'] + ' ' + x['mat_sec']; y = int(re.search(r'1[789]\d\d|20\d\d', x['date_combo'] + ' 1860').group(0)); ten = bool(re.search('Tenement|Apart', bt)); shop = bool(SHOP.search(bt)) or bool((ten or hm > 15.5) and hm > 9 and (BUSY.search(addr) or any(f[0] for f in F[1:])))   # (the record often leaves the shops out: tenements on shopping streets and at corners have them)
    t = 'fed' if 'Federal' in st else 'greek' if 'Greek' in st and 'neo' not in st else 'neo' if 'neo-Grec' in st else 'ital' if re.search('Italianate|Second Emp', st) else 'queen' if re.search('Queen|Romanesque', st) else 'ren' if re.search('Renaiss|Beaux|Colonial|Neoclass', st) else 'fed' if y < 1833 else 'greek' if y < 1851 else 'ital' if y < 1872 else 'neo' if y < 1884 else 'queen' if y < 1893 else 'ren'
    if ten and t in ('ital', 'greek'): t = 'ten'
    if t == 'fed' and hm > 15.5: t = 'ten' if y < 1890 else 'ren'
    c = 'brown' if 'Brownstone' in x['mat_prim'] else ['grey', 'cream', 'white', 'pink', 'dark', 'cream', 'grey', 'red'][h % 8] if re.search('Stucco|Masonry|Permast', x['mat_prim']) else 'buff' if re.search('Buff|Light|Beige|White Br', m) else 'tan' if re.search('Tan|Yellow|Roman', m) else 'orange' if 'Orange' in m else None
    if not c: c = {'fed': ['red', 'orange', 'red', 'deep', 'white', 'red', 'orange', 'grey'], 'greek': ['red', 'red', 'orange', 'deep', 'red', 'cream', 'red', 'orange', 'grey', 'red'], 'ital': ['red', 'deep', 'orange', 'red', 'cream', 'red', 'white', 'deep'], 'ten': ['red', 'deep', 'orange', 'red', 'cream', 'deep', 'white'], 'neo': ['deep', 'red', 'orange', 'red', 'deep'], 'queen': ['red', 'deep', 'orange', 'tan'], 'ren': ['buff', 'tan', 'red', 'orange', 'buff', 'red']}[t][h // 8 % {'fed': 8, 'greek': 10, 'ital': 8, 'ten': 7, 'neo': 5, 'queen': 4, 'ren': 6}[t]]
    w = F[0][2]; n = max(2, round((w - .5) / (1.85 if ten and t != 'ren' else 2.0 if ten else 2.45)) if w > 5 else 2); n = min(n, 14); mans = 1 if 'Empire' in st and hm > 11 else 0; top = hm - (2.9 if mans else 0)
    bh = 0 if shop else {'fed': .9, 'greek': 1.45, 'ital': 1.8, 'neo': 1.9, 'queen': 1.7, 'ren': .7, 'ten': .7}[t]; bh = .7 if ten and bh else bh; bh = .6 if hm < 8.5 and bh else bh; g0 = 3.7 if shop else bh; hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[t]; s = max(1, round((top - hc - g0) / 3.15)) + (1 if shop else 0)
    if shop and s < 2: why['too low for a shop'] += 1; seen.discard(i); FAIL.add(i); continue
    dorm = 2 if t == 'fed' and hm < 10.8 and w < 9 else 0
    if dorm: s = max(1 + shop, round((hm - hc - g0) / 2.95) + (1 if shop else 0))
    di = n // 2 if ten or n > 4 else 0 if hsh(sk + str(int(x['block']))) % 2 else n - 1; esc = 1 if ten and s >= 4 and h % 4 else 0; vine = 1 if not ten and not shop and h % 19 == 0 else 0; shut = 1 if t in ('fed', 'greek') and not shop and not ten and hm < 15 and h % 3 == 0 else 0
    sd = []
    for f in F[1:6]:
        if f[2] < 48: sd += [f[1], max(1, round((f[2] - .5) / 3.0))]
    out.append(dict(i=i, cut=cut, k=(int(B[i][7][0]), int(B[i][7][1])), s=sk, blk=x['block'], c=(float(p.centroid.x), float(p.centroid.y)), r=[addr.replace(' Street', '').replace(' Avenue', ' Av'), round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), c, t, n, s, bh, di, shop * 1 + dorm // 2 * 2 + esc * 4 + vine * 8 + shut * 16 + mans * 32, [F[0][1], *sd]]))
# The Bowery from Houston to Grand Street: lamp shops and kitchen suppliers in low old houses, which the commission never listed. Every old house of ours
# up to eight floors with its front on it that nobody has made yet; kind, material and floors are the City's records, as our tiles have them (style.py).
FORMS = 'tenement,brownstone,cast iron,loft,prewar,limestone,deco,postwar,project,intl,punched,glass,condo,civic,church,industrial,school,theatre,taxpayer,ribbon,concrete,hotel,rowhouse,grid,esb,chrysler,wtc,new law,arched,stores,round arch,three-part,garment,daylight,stripe,slabs,bands,panels,firehouse,decks,deco brick,grand,new loft,bay fronts'.split(',')
MATS = re.findall(r"^    '([a-z]+):", open(os.path.join(H, '..', '..', '..', 'js', 'city', 'walls.js')).read(), re.M)
OLD = {'tenement': 'ten', 'brownstone': 'ital', 'cast iron': 'ital', 'loft': 'ren', 'prewar': 'ren', 'limestone': 'ren', 'industrial': 'neo', 'taxpayer': 'greek', 'rowhouse': 'fed', 'new law': 'ren', 'arched': 'queen', 'stores': 'neo', 'round arch': 'queen', 'three-part': 'ren', 'daylight': 'ren', 'grand': 'ren'}
def colour(m):
    for k, c in (('paintwhite|whitebrick|terrawhite|stuccowhite|ironwhite', 'white'), ('paintgrey|grey|zinc|concrete', 'grey'), ('dark$|black', 'dark'), ('pink', 'pink'), ('cream|limestone|beige|travertine|marble', 'cream'), ('orange|salmon', 'orange'), ('darkred|brownred|maroon', 'deep'), ('red', 'red'), ('brownstone|^brown|darkbrown', 'brown'), ('tan|lightbrown|ochre|sand', 'tan'), ('buff', 'buff')):
        if re.search(k, m): return c
    return 'red'
for i in range(len(B)):
    c = U[i].centroid if not U[i].is_empty else None
    if c is None or i in own or i in seen or i in SPLIT or not (1200 < c.x < 1500 and 3500 < c.y < 4225): continue
    full = big(U[i]); p = full.simplify(.5); P = ring(p); hm = float(B[i][6][0])
    if not 8 < hm < 25 or len(P) > 24: continue
    F = fronts(P, 'bowery')
    if not F or F[0][0] or not 3.5 < F[0][2] < 24 or any(d.intersection(full).area > 4 for d in done): continue
    I = B[i][5]; form = FORMS[int(I[0])]; mat = MATS[int(I[1]) - 8] if I[1] >= 8 else 'red'
    if form not in OLD or re.search('glass|metal', mat): continue
    seen.add(i); h = hsh('bowery%d' % round(c.y)); w = F[0][2]; t = OLD[form]; hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[t]; n = min(14, max(2, round((w - .5) / (2.7 if form in ('loft', 'industrial', 'three-part', 'daylight') else 2.1)))); s = max(2, round((hm - hc - 3.7) / 3.2) + 1); s = int(I[6]) if I[6] > 1 and 2.5 < (hm - hc - 3.7) / (int(I[6]) - 1) < 5 else s; sd = []
    for f in F[1:6]:
        if f[2] < 48: sd += [f[1], max(1, round((f[2] - .5) / 3.0))]
    out.append(dict(i=i, cut=False, k=(int(B[i][7][0]), int(B[i][7][1])), s='bowery', blk=str(int(c.y // 80)), c=(float(c.x), float(c.y)), r=['Bowery %s%d' % ('lamps ' if c.y > 3985 else 'kitchens ', round(c.y)), round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1), [round(float(v), 1) for q in P for v in q], round(hm, 1), colour(mat), t, n, s, 0, n // 2, 1 + (4 if form in ('tenement', 'new law', 'arched', 'loft') and s > 3 else 0), [F[0][1], *sd]]))
# (a building that is cut up is left out of the tiles whole: every house of it must be there, or none)
got = collections.Counter(o['i'] for o in out if o['cut']); bad = {i for i in got if got[i] < len(SHARE[i])}; why['part of a cut-up one'] = sum(got[i] for i in bad); print(len(got) - len(bad), 'outlines cut up into', sum(got.values()) - why['part of a cut-up one'], 'houses'); out = [o for o in out if not (o['cut'] and o['i'] in bad)]
G = collections.defaultdict(list)
for o in out: a = o['c']; G[(o['k'], o['s'], o['blk'], int(a[0] // 64), int(a[1] // 64))].append(o)
Q = []
for g in G.values():
    v = np.array([o['c'] for o in g]); d = np.ptp(v, axis=0); g = sorted(g, key=lambda o: o['c'][0 if d[0] > d[1] else 1]); Q += parts(g)
f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/villages/rows.py from the landmark commission's open data and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  // [address, middle x, z, outline, height, wall, kind, windows, storeys, stoop, door, flags (1 shop, 2 dormers, 4 fire stairs, 8 ivy, 16 shutters, 32 mansard), [front side, another side, its windows ..]]\n  RP.Villages.ROWS = [\n" + ',\n'.join('    [' + ',\n    '.join(json.dumps(o['r'], separators=(',', ':')) for o in g) + ']' for g in Q) + '\n  ];\n})();\n'); f.close()
print(len(D), 'in the data,', len(out), 'houses in', len(Q), 'groups;', os.path.getsize(OUT), 'bytes; left out:', dict(why)); print(collections.Counter(o['r'][6] for o in out), collections.Counter(o['r'][5] for o in out), sum(o['r'][11] & 1 for o in out), 'shops')
