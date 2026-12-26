"""The protected buildings of the Villages, NoHo and the Lower East Side that rows.py leaves: apartment houses, flats, stables, garages, rows of shops, and the
stores and lofts -> js/city/landmarks/villageblocksdata.js. Each from its line in tools/landmarks/register.json (address, date, style, material, kind) and our own outline and
height. Storeys and windows are worked out; where the record names no colour it is by chance. V.BLOCKS is drawn by villageblocks.js; V.BLOFTS by chelsea-lofts.js.
Which are still to do comes from the game:   Q=low OUT=<file.json> node tests/play.js tools/landmarks/villages/missing.js   then   python3 -B blocks.py <file.json>
Run both again after a V.cut takes one of its buildings, and when the tiles change."""
import json, re, sys, os, collections, hashlib, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); G0 = os.path.join(H, '..', '..', '..'); sys.path[:0] = [os.path.join(H, '..')]; from tile import bld
M = json.load(open(sys.argv[1])); SKIP = re.compile('Church|School|Theater|Bank|Synagogue|Rectory|Library|Fire St|Gas St|Addition|Park Str|Substation|Freight|College|Housing Complex|Museum|Convent|Parish|Town House|Mansion|Clinic|Orphan|Bath')
LOFT = re.compile('Loft|Warehouse|Factory|Office|Department|Commercial Build|Industrial|^Store$|Store and (?:Ware|Fact)|Market|Printing'); FLAT = re.compile('Apart|Flats|Residential|Hotel|Dormit|Tenement|Row House|Dwelling|Store and Res|^$|House'); LOW = re.compile('Stable|Garage|Taxpayer|Restaurant|Carriage')
BUSY = re.compile(r"Avenue|Broadway|Bleecker|MacDougal|Christopher|Hudson|8th|Mark'?s|Carmine|Bowery|Houston|Sixth|Thompson|Sullivan", re.I)
HAND = set(tuple(p) for p in json.load(open(os.path.join(H, 'byhand.json'))))   # landmarks of their own: made by hand, or still to be
R = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; L = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if -1200 < a[0] < 2900 and 2300 < a[1] < 4700 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]]))
RT = shapely.STRtree(L); B = bld(900, 3450, 2300); U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]; T = shapely.STRtree(U)
at = {(round(float(q[1][0]), 1), round(float(q[1][1]), 1)): i for i, q in enumerate(B)}; big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 15 and any(U[i].contains(p) for i in T.query(p)): return False
        if any(L[i].distance(p) < 2.2 for i in RT.query(p.buffer(2.2))): return True
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); flat = lambda P: [round(float(v), 1) for p in P for v in p]; ring = lambda g: np.array(sg.polygon.orient(g, 1).exterior.coords)[:-1]
lofts, blocks, why, seen, kinds = [], [], collections.Counter(), set(), collections.Counter()
for r in M:
    x, z, dist, name, addr, built, style, mat, kind = r[:9]
    if re.search('SoHo|Tribeca|Gansevoort', dist): continue
    if (x, z) in HAND or SKIP.search(kind) or not dist and not (LOFT.search(kind) or FLAT.search(kind)): why['by hand: ' + (kind or '?')] += 1; continue
    i = at.get((x, z)); 
    if i is None: i = min(range(len(B)), key=lambda j: abs(B[j][1][0] - x) + abs(B[j][1][1] - z))
    if i in seen or abs(B[i][1][0] - x) + abs(B[i][1][1] - z) > .3: why['twice or not found'] += 1; continue
    g = big(U[i]); h = float(B[i][6][0]); low = min((float(y) for y, p in B[i][4] if len(p) > 2 and sg.Polygon(p).area > .28 * U[i].area), default=h); h = low if low > 9 else h; P = ring(g.simplify(.5))
    if len(P) > 34: P = ring(g.simplify(1.2))
    if g.area < .85 * U[i].area: why['in several pieces'] += 1; continue
    if h < 3.4 or g.area < 28 or len(P) > 40: why['height or shape'] += 1; continue
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l > 2.6 and street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l): F.append((j, l))
    if not F or max(f[1] for f in F) < 3.5: why['no front'] += 1; continue
    seen.add(i); addr = re.sub(r'\s*\(.*', '', addr); q = hsh(addr + str(x)); y = int((re.search(r'1[789]\d\d|20\d\d', built) or [1895])[0]); F = [f[0] for f in F]
    lv = collections.defaultdict(list)
    for yy, p in B[i][4]:
        if len(p) > 2 and yy > h + 1.8 and sg.Polygon(p).area > 12: lv[round(float(yy))].append(sg.Polygon(p).buffer(.06))
    up = sorted(((big(shapely.union_all(v)).area, y0, big(shapely.union_all(v)).simplify(.4)) for y0, v in lv.items()), key=lambda t: -t[0])[:4]; up = [[y0, flat(ring(g0))] for ar, y0, g0 in up if len(g0.exterior.coords) < 24]
    head = [re.sub(' Street', '', addr)[:40], x, z, flat(P), round(h, 1)]; key = (int(B[i][7][0]), int(B[i][7][1]), int(x // 64), int(z // 64))
    if (LOFT.search(kind) and h > 11.5 or kind == 'Apartments and Commercial' and h > 31 and 1880 < y < 1914) and len(P) <= 30:
        k = 'iron' if 'Cast Iron' in mat or 'Commercial Palace' in style else 'gothic' if re.search('Goth|Mediev|Deco|Modern', style) else 'plain' if re.search('Industr|20th|None|apply', style) else 'round' if re.search('Roman|Round|Rund|neo-Grec|Neo-Grec|Arcade|19th|Queen', style) else 'beaux'
        c = 'marble' if re.search('Marble|White', mat) else 'lime' if re.search('Limestone|Granite', mat) else 'terra' if 'Terra' in mat else 'buff' if re.search('Buff|Tan|Roman|Beige', mat) else 'brown' if 'Brownstone' in mat else 'grey' if 'Concrete' in mat else 'red' if 'Red' in mat else ['red', 'buff', 'deep', 'lime', 'red', 'red', 'tan'][q % 7] if 'Brick' in mat or 'Iron' in mat else ['lime', 'buff', 'terra', 'lime', 'tan', 'grey'][q % 6]
        lofts.append((key, head + [c, k, max(3, round((h - 1.6) / (4.2 if y < 1900 else 3.95))), F, up[:3]])); kinds['loft ' + k] += 1; continue
    if LOW.search(kind) or h < 7.5 or LOFT.search(kind) and h <= 11.5: k = 'gar' if 'Garage' in kind else 'stab' if re.search('Stable|Carriage', kind) else 'shop' if h < 7.5 or 'Taxpayer' in kind or 'Restaurant' in kind else 'flat'
    elif FLAT.search(kind): k = 'flat' if y < 1914 else 'pre' if y < 1943 else 'new' if y > 1990 else 'post'
    else: why['kind: ' + kind] += 1; continue
    if k == 'post' and h < 15: k = 'flat'
    if y < 1880 and h > 24: k = 'post'   # (the old house is gone, or a part of something bigger)
    if k == 'flat' and h > 29 or k == 'stab' and h > 13: k = 'pre' if k == 'flat' else 'flat'
    c = 'white' if re.search('White|Glazed|Marble', mat) else 'lime' if re.search('Limestone|Stone|Granite', mat) else 'tan' if re.search('Tan|Beige', mat) else 'buff' if re.search('Buff|Roman|Yellow', mat) else 'brown' if 'Brown' in mat else 'grey' if re.search('Stucco|Concrete', mat) else 'red' if 'Red' in mat else \
        {'pre': ['red', 'tan', 'deep', 'buff', 'red', 'brown', 'tan'], 'post': ['red', 'white', 'buff', 'red', 'grey', 'tan', 'white'], 'new': ['grey', 'red', 'buff', 'tan', 'grey', 'red', 'white']}.get(k, ['red', 'deep', 'red', 'buff', 'orange', 'red', 'cream'])[q % 7]
    st = {'stab': max(1, round((h - .8) / 3.7)), 'gar': max(1, round((h - .8) / 3.8)), 'shop': max(1, round((h - 1.2) / 3.8))}.get(k) or max(2, 1 + round((h - (1.2 if k == 'flat' else .9) - (4.1 if h > 18 else 3.6)) / (3.25 if k == 'flat' else 3.0)))
    fl = (1 if re.search('Commerc|Store|Taxpayer|Restaurant', kind) or k == 'flat' and BUSY.search(addr) or k in ('pre', 'post') and re.search('Avenue|Broadway', addr) and q % 3 else 0) | (2 if k == 'flat' and h > 11 and q % 3 else 0) | (4 if 'Deco' in style or 'Modern' in style else 0)
    blocks.append((key, head + [c, k, st, F, up, y, fl])); kinds[k] += 1
def group(S, n):
    G = collections.defaultdict(list); [G[a].append(b) for a, b in S]; return [g[i:i + n] for g in G.values() for i in range(0, len(g), n)]
OUT = os.path.join(G0, 'js', 'city', 'landmarks', 'villageblocksdata.js'); js = lambda Q: ',\n'.join('    [' + ',\n    '.join(json.dumps(o, separators=(',', ':'), ensure_ascii=False) for o in g) + ']' for g in Q)
A, C = group(lofts, 4), group(blocks, 3)
with open(OUT, 'w') as f: f.write("/* Made by tools/landmarks/villages/blocks.py from the City's register of protected buildings and its 3D model. Don't edit. */\n(function () {\n  'use strict';\n  var V = RP.Villages;\n  // stores and lofts, in the form chelsea-lofts.js draws (it must load after this file)\n  V.BLOFTS = [\n" + js(A) + "\n  ];\n  V.CHLOFTS = (V.CHLOFTS || []).concat(V.BLOFTS, V.PLAINLOFTS || []);\n"
    "  // [address, x, z, outline, height, wall, kind, storeys, sides on a street, what stands higher, year, 1 shops + 2 fire stairs + 4 modern]\n  V.BLOCKS = [\n" + js(C) + "\n  ];\n})();\n")
print(len(lofts), 'lofts in', len(A), 'groups,', len(blocks), 'blocks in', len(C), ';', os.path.getsize(OUT), 'bytes'); print(dict(kinds)); print(dict(why))
