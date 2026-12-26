"""The ordinary buildings which the landmarks commission never listed, tenements, old houses, shops, flats and lofts: "east" = the East Village (Third Avenue to Avenue D, Houston to
14th Street) -> js/city/landmarks/villageplain.js; "west" = the West Village, Hudson Square, NoHo and round the university -> villageplainwest.js. In the forms V.ROWS (villagehouse.js),
V.MOREBLOCKS (villageblocks.js) and V.CHLOFTS (chelsea-lofts.js) take. Kind, brick, colour and floors are the City's records as our tiles
have them; cornice, stoop and windows are worked out from the kind or left to chance from the place. What someone has already made comes from the game:
    OUT=/tmp/cuts.json Q=low node tests/play.js tests/cuts.js     then     python3 -B tools/landmarks/villages/plain.py /tmp/cuts.json east|west
It may be run again at any time: the buildings of its own last output don't count as made. Left plain: schools, churches, the project towers, theatres and what has no clear front."""
import json, re, sys, os, collections, hashlib, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); G0 = os.path.join(H, '..', '..', '..'); sys.path[:0] = [os.path.join(H, '..')]; from tile import bld, load, over
WEST = sys.argv[2] == 'west'; OUT = os.path.join(G0, 'js', 'city', 'landmarks', 'villageplain%s.js' % ('west' if WEST else ''))
# (west: without the Meatpacking blocks, which are Chelsea's, SoHo's middle, which is Downtown's, and what is south of Canal Street)
AREA = sg.MultiPolygon([sg.Polygon([(-340, 2470), (600, 2470), (605, 3590), (560, 4322), (484, 4300), (-145, 4146), (-420, 4050), (-900, 2830), (-340, 2700)]), sg.Polygon([(601, 2470), (1150, 2470), (1230, 3480), (925, 3560), (606, 3590)])]) if WEST else sg.box(1150, 2456, 2650, 3510)
X0, Z0, X1, Z1 = AREA.bounds
FORMS = 'tenement,brownstone,cast iron,loft,prewar,limestone,deco,postwar,project,intl,punched,glass,condo,civic,church,industrial,school,theatre,taxpayer,ribbon,concrete,hotel,rowhouse,grid,esb,chrysler,wtc,new law,arched,stores,round arch,three-part,garment,daylight,stripe,slabs,bands,panels,firehouse,decks,deco brick,grand,new loft,bay fronts'.split(',')
MATS = re.findall(r"^    '([a-z]+):", open(os.path.join(G0, 'js', 'city', 'walls.js')).read(), re.M)
ROW = {'tenement': 'ten ten neo ital ren', 'new law': 'ren ren ten queen', 'arched': 'queen neo queen ren', 'brownstone': 'ital greek neo ital', 'rowhouse': 'greek fed ital greek', 'round arch': 'queen', 'three-part': 'ren', 'grand': 'ren', 'limestone': 'ren', 'bay fronts': 'ren queen', 'industrial': 'neo ten', 'loft': 'ren', 'daylight': 'ren', 'stores': 'neo', 'hotel': 'ren', 'cast iron': 'ital'}
BLOCK = {'prewar': 'pre', 'limestone': 'pre', 'deco': 'pre', 'deco brick': 'pre', 'grand': 'pre', 'hotel': 'pre', 'new law': 'flat', 'tenement': 'flat', 'arched': 'flat', 'postwar': 'post', 'condo': 'new', 'glass': 'new', 'new loft': 'new', 'grid': 'new', 'panels': 'new', 'concrete': 'new', 'taxpayer': 'shop', 'industrial': 'gar', 'garment': 'gar', 'bay fronts': 'flat'}
LOFT = {'three-part': 'plain beaux round', 'loft': 'plain round', 'garment': 'plain gothic', 'daylight': 'plain', 'round arch': 'round', 'stores': 'round', 'industrial': 'plain', 'cast iron': 'iron', 'grand': 'beaux'}
def colour(m):
    for k, c in (('paintwhite|whitebrick|terrawhite|stuccowhite|ironwhite', 'white'), ('paintgrey|grey|zinc|concrete', 'grey'), ('dark$|black', 'dark'), ('pink', 'pink'), ('cream|limestone|beige|travertine|marble', 'cream'), ('orange|salmon', 'orange'), ('darkred|brownred|maroon', 'deep'), ('red', 'red'), ('brownstone|^brown|darkbrown', 'brown'), ('tan|lightbrown|ochre|sand', 'tan'), ('buff', 'buff')):
        if re.search(k, m): return c
    return 'red'
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area); ring = lambda g: np.array(sg.polygon.orient(g, 1).exterior.coords)[:-1]; flat = lambda P: [round(float(v), 1) for p in P for v in p]
R = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L = []; LK = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if X0 - 200 < a[0] < X1 + 200 and Z0 - 200 < a[1] < Z1 + 200 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]])); LK.append(R['names'][q[2]])
RT = shapely.STRtree(L); B = bld((X0 + X1) / 2, (Z0 + Z1) / 2, max(X1 - X0, Z1 - Z0) * .72); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 15 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
BARE = {}
def record(tx, tz, b):
    if (tx, tz) not in BARE: BARE[tx, tz] = load(tx, tz, True)['bI']
    m = int(BARE[tx, tz][b][1]); return MATS[m - 8] if 8 <= m < 8 + len(MATS) else 'red'
def higher(q, h):   # what stands above the main roof
    lv = collections.defaultdict(list)
    for yy, p in q[4]:
        if len(p) > 2 and yy > h + 1.8 and sg.Polygon(p).area > 12: lv[round(float(yy))].append(sg.Polygon(p).buffer(.06))
    up = sorted(((big(shapely.union_all(v)).area, y0, big(shapely.union_all(v)).simplify(.4)) for y0, v in lv.items()), key=lambda t: -t[0])[:4]; return [[y0, flat(ring(g0))] for ar, y0, g0 in up if len(g0.exterior.coords) < 24]
AV = re.compile(r'(^| )Av( |$)|Bowery|Houston|14 St|Marks|Astor|Cooper' + ('|Broadway|Hudson St|Varick|Lafayette|Bleecker|Canal|W 8 St|Macdougal|MacDougal|Christopher' if WEST else ''))
old = set()
if os.path.exists(OUT): old = {(float(a), float(b)) for a, b in re.findall(r'\["[^"]*",(-?[\d.]+),(-?[\d.]+),\[', open(OUT).read())}
C = [c for c in json.load(open(sys.argv[1])) if (round(c[0], 1), round(c[1], 1)) not in old]; A = np.array([c[:3] for c in C], float)
SEEN = json.load(open(os.path.join(H, 'aircolours.json')))   # aircolours.py: red in the aerial photos; only where tile.over(), measured in eight flights, says nothing
AS = {(1457.8, 2872.1): 'new law'}   # a kind given by hand: the corner of the diner on Second Avenue, with a shop of its own in villagesknown.js
rows, blocks, lofts, why, kinds = [], [], [], collections.Counter(), collections.Counter()
for i, q in enumerate(B):
    x, z = map(float, q[1][:2])
    if not AREA.contains(sg.Point(x, z)): continue
    if (np.hypot(A[:, 0] - x, A[:, 1] - z) < A[:, 2] + .3).any(): why['made'] += 1; continue
    I = q[5]; form = FORMS[int(I[0])]; mat = MATS[int(I[1]) - 8] if 8 <= I[1] < 8 + len(MATS) else 'red'
    form = AS.get((round(x, 1), round(z, 1)), form)
    if form not in ROW and form not in BLOCK: why[form] += 1; continue
    if U[i].is_empty: continue
    full = big(U[i]); hm = float(q[6][0])
    if full.area < .85 * U[i].area: why['in several pieces'] += 1; continue
    low = min((float(y) for y, p in q[4] if len(p) > 2 and sg.Polygon(p).area > .28 * U[i].area), default=hm)
    if full.area < .8 * full.minimum_rotated_rectangle.area and not full.buffer(-1).contains(full.centroid): why['bent'] += 1; continue
    def front(P):
        F = []
        for j in range(len(P)):
            a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
            if l > 2.8:
                s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
                if s: F.append((not AV.search(s), -l, j, l, s))
        return sorted(F)
    P = ring(full.simplify(.5)); F = front(P)
    if len(P) > 24 or not F or max(f[3] for f in F) < 3.6:
        m = full.minimum_rotated_rectangle
        if full.area > .82 * m.area: P = ring(m); F = front(P)
    if not F or max(f[3] for f in F) < 3.6 or len(P) > 30: why['no front or shape'] += 1; continue
    if F[0][3] < 3.6: F.sort(key=lambda f: -f[3])
    w, st, av = F[0][3], F[0][4], bool(AV.search(F[0][4])); h = hsh('%.0f %.0f' % (x, z)); name = '%s %d' % (st, round(z if av and '14 St' not in st and 'Houston' not in st else x)); fl = int(I[6]); key = (int(q[7][0]), int(q[7][1]), st, int(x // 64), int(z // 64)); head = [name, round(x, 1), round(z, 1), flat(P)]
    if q[7][2] in over().get(tuple(q[7][:2]), {}) and not re.search('red|orange|maroon|salmon|brown|white', mat): mat = record(*q[7])   # (measured as tan, grey or pale: not to be trusted, see colours.py; what the City's record says)
    pretty = colour(mat) if q[7][2] in over().get(tuple(q[7][:2]), {}) else SEEN.get('%s,%s' % (round(x, 1), round(z, 1)), colour(mat))
    if form in ROW and not re.search('glass|metal', mat) and 6.2 < hm < 27 and (w < 24 or (round(x, 1), round(z, 1)) in AS) and len(P) <= 24 and not (form in ('industrial', 'limestone', 'hotel') and w > 13):
        t = ROW[form].split(); t = t[h % len(t)]; ten = form in ('tenement', 'new law', 'arched', 'bay fronts')
        if t in ('fed', 'greek') and hm > 15.5: t = 'ten'
        if t == 'fed' and hm > 12.5: t = 'greek'
        shop = 1 if av and hm > 7.5 or form == 'stores' else 0; hc = {'fed': .4, 'greek': .75, 'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[t]; bh = 0 if shop else .7 if ten or hm < 9 else {'fed': .9, 'greek': 1.45, 'ital': 1.7, 'neo': 1.7, 'queen': 1.4}.get(t, .7); g = 3.7 if shop else bh
        s = max(1, round((hm - hc - g) / 3.1)) + shop; f = fl if fl > shop and 2.55 < (hm - hc - g) / max(1, fl - shop) < 4.6 else s
        if shop and f < 2: f = 2
        n = min(12, max(2, round((w - .5) / (1.95 if ten else 2.35)))); esc = 1 if ten and f >= 4 and h % 5 else 0; dorm = 1 if t == 'fed' and hm < 10.8 and w < 9 else 0; ivy = 1 if not shop and not ten and h % 17 == 0 else 0
        sd = []
        for v in F[1:6]:
            if v[3] < 48: sd += [v[2], max(1, round((v[3] - .5) / 3.0))]
        rows.append((key, head + [round(hm, 1), pretty, t, n, f, bh, n // 2 if ten or n > 4 else 0 if hsh(st + str(int(z // 80))) % 2 else n - 1, shop + dorm * 2 + esc * 4 + ivy * 8, [F[0][2], *sd]])); kinds['row ' + t] += 1; continue
    if form in LOFT and hm > 11.5 and len(P) <= 30:
        k = LOFT[form].split(); k = k[h % len(k)]; c = {'red': 'red', 'deep': 'deep', 'orange': 'red', 'tan': 'tan', 'buff': 'buff', 'brown': 'brown', 'white': 'marble', 'grey': 'grey', 'cream': 'lime', 'dark': 'grey', 'pink': 'red'}[pretty]
        lofts.append((key, head + [round(low if low > 9 else hm, 1), c, k, fl if fl > 2 and 3 < (hm - 1.6) / fl < 5.2 else max(3, round((hm - 1.6) / 3.95)), [f[2] for f in F], higher(q, low if low > 9 else hm)[:3]])); kinds['loft ' + k] += 1; continue
    k = BLOCK.get(form)
    if not k: why['too big: ' + form] += 1; continue
    hm = low if low > 9 else hm
    if hm < 7.5: k = 'shop' if k != 'gar' else k
    elif k == 'shop': k = 'shop' if hm < 11 else 'flat'
    if k == 'gar' and hm > 13: k = 'flat'
    if k == 'flat' and hm > 29: k = 'pre'
    if k in ('new', 'post') and hm > 34: why['tall'] += 1; continue
    if hm < 3.4 or full.area < 28: why['too low'] += 1; continue
    c = pretty if pretty in ('red', 'deep', 'orange', 'tan', 'buff', 'brown', 'white', 'grey', 'cream') else 'grey' if pretty == 'dark' else 'red'
    st0 = {'gar': max(1, round((hm - .8) / 3.8)), 'shop': max(1, round((hm - 1.2) / 3.8))}.get(k) or (fl if fl > 1 and 2.6 < (hm - 4.8) / (fl - 1) < 4.2 else max(2, 1 + round((hm - 1 - (4.1 if hm > 18 else 3.6)) / 3.1)))
    up = higher(q, hm)
    blocks.append((key, head + [round(hm, 1), c, k, st0, [f[2] for f in F], up, 1900 if k == 'flat' else 1930 if k == 'pre' else 1960 if k == 'post' else 2005, (1 if av and k in ('flat', 'pre', 'post', 'new') else 0) | (2 if k == 'flat' and hm > 11 and h % 3 else 0) | (4 if 'deco' in form else 0)])); kinds['block ' + k] += 1
def cost(r): return 50 if len(r) == 10 else r[7] * r[8] * (1.5 if r[11] & 4 else 1) + 8 if isinstance(r[8], int) else 60 if r[6] in ('flat', 'pre') and r[4] > 17 else 25
def parts(g, n):   # so many in one landmark that its close pieces stay under the limit
    Q = [[]]
    for r in g:
        if Q[-1] and (len(Q[-1]) == n or sum(map(cost, Q[-1])) + cost(r) > 100): Q.append([])
        Q[-1].append(r)
    return Q
def group(S, n):
    G = collections.defaultdict(list); [G[a].append(b) for a, b in S]; Q = []
    for g in G.values(): g.sort(key=lambda r: r[1] + r[2]); Q += parts(g, n)
    return Q
js = lambda Q: ',\n'.join('    [' + ',\n    '.join(json.dumps(o, separators=(',', ':')) for o in g) + ']' for g in Q); a, b, c = group(rows, 5), group(blocks, 3), group(lofts, 3)
with open(OUT, 'w') as f: f.write("/* Made by tools/landmarks/villages/plain.py from the City's records and 3D model as our tiles have them. Don't edit. */\n(function () {\n  'use strict';\n  var V = RP.Villages;\n  // as in villagerows.js\n  V.ROWS = V.ROWS.concat([\n" + js(a) + "\n  ]);\n  // as in villageblocksdata.js\n  V.MOREBLOCKS = (V.MOREBLOCKS || []).concat([\n" + js(b) + "\n  ]);\n  V.PLAINLOFTS = (V.PLAINLOFTS || []).concat([\n" + js(c) + "\n  ]);\n})();\n")
print(len(lofts), 'lofts,', len(rows), 'houses in', len(a), 'groups,', len(blocks), 'blocks in', len(b), ';', os.path.getsize(OUT), 'bytes'); print(dict(kinds)); print(dict(why))
