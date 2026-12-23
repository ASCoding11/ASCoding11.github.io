#!/usr/bin/env python3
"""The ordinary buildings of the West Side, 34th to 59th Street, Seventh Avenue to the river: Hell's Kitchen's tenements, its flats, garages and low shops, the garment
district's lofts -> js/city/landmarks/midwest-rows.js (V.ROWS, drawn by villagehouse.js) and midwest-blocks.js (V.BLOCKS, villageblocks.js; V.CHLOFTS, chelsea-lofts.js).
Two sources in a folder outside the repo, joined to our own outlines and heights:
  pluto.json  the City's tax lots (NYC Open Data 64uk-42ks): class, year, floors, address
  cuts.json   OUT=<folder>/cuts.json Q=low node tests/play.js tests/cuts.js, made WITHOUT these two files in js/list.js: what stands by hand already
Kind, year and floors are the City's (its 1900, 1901, 1910 and 1920 are guesses for old houses: there the style is chance too); colour is our tile's (tools/city); trim, fire stairs and shops are chance from the address, inside what is usual for that kind and year.
RUN IT AGAIN WHENEVER THE TILES CHANGE.   python3 -B westrows.py <folder> [avenues]     avenues: only what has a front on an avenue or a wide street"""
import json, re, sys, os, collections, hashlib, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'city')]; from tile import bld, load; from common import wll
G0 = os.path.join(H, '..', '..'); OUT = os.path.join(G0, 'js', 'city', 'landmarks'); J = lambda n: json.load(open(os.path.join(sys.argv[1], n))); ONLY = 'avenues' in sys.argv[2:]
R = json.load(open(os.path.join(G0, 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
hsh = lambda s: int.from_bytes(hashlib.md5(s.encode()).digest()[:4], 'big'); X0, X1, Z0, Z1 = -1330, -5, -1115, 875; WIDE = re.compile(r'\bAv|Broadway|W (?:34|42|57) St')
L, LK = [], []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if X0 - 150 < a[0] < X1 + 150 and Z0 - 150 < a[1] < Z1 + 150 and isinstance(q[2], int) and 0 <= q[2] < len(R['names']) and q[15] < 0: L.append(sg.LineString([a[:2], *(a[:2] + np.cumsum(np.array(q[18]).reshape(-1, 2) / 10, axis=0) if q[18] and q[3] != 3 else []), b[:2]])); LK.append(R['names'][q[2]])
RT = shapely.STRtree(L); B = [q for q in bld((X0 + X1) / 2, (Z0 + Z1) / 2, 1250) if len(q[4]) and X0 < q[1][0] < X1 and Z0 < q[1][1] < Z1]; U = [shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for q in B]
T = shapely.STRtree(U); BT = shapely.STRtree([sg.Point(q[1]) for q in B]); big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area); ring = lambda g: np.array(sg.polygon.orient(g, 1).exterior.coords)[:-1]; flat = lambda P: [round(float(v), 1) for p in P for v in p]
def street(m, n):
    for d in (3, 6, 9, 12, 15, 18, 21):
        p = sg.Point(m + n * d)
        if d < 15 and any(U[i].contains(p) for i in T.query(p)): return None
        c = [i for i in RT.query(p.buffer(2.2)) if L[i].distance(p) < 2.2]
        if c: return LK[min(c, key=lambda i: L[i].distance(p))]
def fronts(P, least):
    F = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = float(np.hypot(*(b - a)))
        if l > least:
            s = street((a + b) / 2, np.array([(b - a)[1], -(b - a)[0]]) / l)
            if s: F.append((j, l, s))
    return F
MATS = re.findall(r"^    '([a-z]+):", open(os.path.join(G0, 'js', 'city', 'walls.js')).read(), re.M); TONE = [('deep', 'darkred brownred maroon'), ('red', 'red salmon paintred'), ('orange', 'orangered redsandstone corten'), ('brown', 'brown darkbrown brownstone brownlight blackbrick paintdark ironbrown irontan'), ('buff', 'buff ochre lightbrown pinkbeige paintyellow'), ('tan', 'tan sandstone terratan stuccobeige'), ('cream', 'cream paintcream terracream ironcream paintpink'), ('white', 'whitebrick paintwhite terrawhite ironwhite stuccowhite panelwhite whitemetal marble'), ('lime', 'limestone limegrey limedark granite granitelight travertine precast')]
TONE = {m: c for c, l in TONE for m in l.split()}
def tone(i):   # the colour our tile has for it, as one of the row systems' own
    t = int(B[i][5][1]) - 8; return TONE.get(MATS[t], 'grey') if 0 <= t < len(MATS) else None
own = set(); why = collections.Counter(); kinds = collections.Counter(); rows, blocks, lofts = [], [], []; left = []
for x, z, r, _ in J('cuts.json'): own |= {int(i) for i in BT.query(sg.Point(x, z).buffer(r)) if np.hypot(*(B[i][1] - [x, z])) < r}
TAKEN = [(-305, 18)]   # inside a building made by hand whose own point is another one (tests/landmarks-twice.js finds them)
for x, z in TAKEN: own |= {int(i) for i in T.query(sg.Point(x, z), predicate='intersects')}
short = lambda a: re.sub(r'(?<=\d)(St|Nd|Rd|Th)\b', lambda m: m.group(1).lower(), a.title()).replace(' Street', '').replace(' Avenue', ' Av')
seen = set(); P0 = sorted((x for x in J('pluto.json') if 'longitude' in x), key=lambda x: (x['block'], int(x['lot'])))
Q = [sg.Point(*wll(float(x['longitude']), float(x['latitude']))) for x in P0]; near = []
for n, (x, q) in enumerate(zip(P0, Q)):
    for i in T.query(q.buffer(7)):
        d = U[i].distance(q)
        if d < 7: near.append((d, n, int(i)))
near.sort(); done = set(); pair = {}
for d, n, i in near:   # the nearest lot to a building gets it
    if n in done or i in pair: continue
    done.add(n); pair[i] = n
for i, n in sorted(pair.items(), key=lambda t: t[1]):
    x = P0[n]
    if i in own: why['by hand'] += 1; continue
    cl = x.get('bldgclass', '?'); y = int(float(x.get('yearbuilt') or 0)) or 1905; a = short(x.get('address', '')); h = hsh(a + str(x['lot'])); hm = float(B[i][6][0]); g = big(U[i])
    if a in ('509 West 38',): why['inside its neighbour'] += 1; continue
    if g.area < .85 * U[i].area: why['in several pieces'] += 1; continue
    P = ring(g.simplify(.5)); P = ring(g.simplify(1.2)) if len(P) > 24 else P; F = fronts(P, 2.6)
    if not F or max(f[1] for f in F) < 3.5 or hm < 3.4 or g.area < 28 or len(P) > 34: why['no front, or its shape'] += 1; continue
    wide = [f for f in F if WIDE.search(f[2])]; av = bool(wide)
    if ONLY and not av: why['side street'] += 1; continue
    low = min((float(yy) for yy, p in B[i][4] if len(p) > 2 and sg.Polygon(p).area > .28 * U[i].area), default=hm); low = low if low > 9 else hm
    main = max(wide or F, key=lambda f: f[1]); cell = (int(B[i][7][0]), int(B[i][7][1]), int(x['block']), main[2]); c0 = [round(float(B[i][1][0]), 1), round(float(B[i][1][1]), 1)]
    live = cl[0] in 'CABSR' or cl in ('K4', 'K9') or cl[0] == 'O' and cl in ('O8', 'O9')
    if live and hm < 24.5 and y < 1932 and main[1] < 17 and hm > 8 and len(P) <= 24:   # a tenement or a row house
        w = main[1]; old = int(B[i][5][0]) in (1, 22) and hm < 19 and not av; ten = not old and (hm > 13.2 or cl[0] in 'CSK');   # (1, 22: our tile has a brownstone or a row house)
        k = (['ten', 'ital', 'ren', 'queen', 'ten', 'ital', 'ten'][h // 5 % 7] if y in (1899, 1900, 1901, 1905, 1910, 1920) else 'ital' if y < 1880 else 'queen' if y < 1892 and h % 2 else 'ten' if h % 3 else 'ren') if ten else 'ital' if y < 1885 else 'neo'
        c = {'ren': ['buff', 'cream', 'tan', 'red', 'buff', 'orange']}.get(k, ['red', 'deep', 'red', 'orange', 'red', 'buff', 'deep', 'brown', 'cream'] if ten else ['brown', 'red', 'brown', 'deep', 'cream', 'grey']); c = tone(i) or c[h // 97 % len(c)]
        n1 = min(9, max(2, round((w - .5) / 1.85) if w > 5 else 2)); hc = {'ital': 1, 'neo': 1, 'queen': 1.1, 'ren': 1.35, 'ten': 1.1}[k]; st = max(1, round((hm - hc) / 3.2)); f = int(float(x.get('numfloors') or 0)); st = f if f >= 2 and 2.7 < (hm - hc) / f < 4.1 else st
        shop = 1 if av or cl[0] in 'SK' or cl == 'C7' else 0; bh = 1.8 if not shop and not ten and (old and h % 5 or h % 3 == 0) else 0; esc = 1 if ten and st >= 4 and h % 6 else 0; sd = []
        for q in sorted((q for q in F if q[0] != main[0]), key=lambda q: -q[1])[:2]:
            if q[1] < 34: sd += [q[0], max(1, round((q[1] - .5) / 2.9))]
        rows.append((cell, c0, [a, *c0, flat(P), round(hm, 1), c, k, n1, st, bh, n1 // 2 if ten else 0, shop + esc * 4, [main[0], *sd]])); kinds['house ' + k] += 1; continue
    lv = collections.defaultdict(list)
    for yy, p in B[i][4]:
        if len(p) > 2 and yy > low + 1.8 and sg.Polygon(p).area > 12: lv[round(float(yy))].append(sg.Polygon(p).buffer(.06))
    up = sorted(((big(shapely.union_all(v)).area, y0, big(shapely.union_all(v)).simplify(.4)) for y0, v in lv.items()), key=lambda t: -t[0])[:4]; up = [[y0, flat(ring(g0))] for ar, y0, g0 in up if len(g0.exterior.coords) < 24]
    if hm > 78 or low > 62: why['a tower'] += 1; left.append((round(main[1]), a, cl, y, round(hm), c0)); continue
    head = [a[:40], *c0, flat(P), round(low, 1)]; s = [f[0] for f in F]
    if (cl[0] in 'LFE' or cl[0] in 'OK' and y < 1946) and low > 11.5:
        k = 'beaux' if y < 1912 and h % 3 else 'round' if y < 1900 else 'gothic' if y > 1922 and h % 2 else 'plain'; c = ['buff', 'tan', 'lime', 'buff', 'red', 'grey', 'terra', 'buff', 'deep'][h // 7 % 9]; c = {'orange': 'terra', 'cream': 'lime', 'white': 'marble', None: c}.get(tone(i), tone(i))
        lofts.append((cell, c0, head + [c, k, max(3, round((low - 1.6) / (4.2 if y < 1900 else 3.85))), s, up[:3]])); kinds['loft ' + k] += 1; continue
    if cl[0] == 'G' and hm < 32 and cl not in ('G6', 'G7'): k = 'gar'
    elif cl[0] in 'KGO' and low < 7.8: k = 'shop'
    elif cl[0] in 'CDRSH' or live: k = 'flat' if y < 1914 and low < 29 else 'pre' if y < 1946 else 'new' if y > 1988 else 'post'
    else: why['kind ' + cl[0]] += 1; left.append((round(main[1]), a, cl, y, round(hm), c0)); continue
    if k == 'post' and low < 15: k = 'flat'
    c = {'pre': ['red', 'tan', 'deep', 'buff', 'red', 'brown', 'tan'], 'post': ['red', 'white', 'buff', 'red', 'grey', 'tan', 'white'], 'new': ['grey', 'red', 'buff', 'tan', 'grey', 'brown', 'white'], 'gar': ['red', 'buff', 'grey', 'tan', 'deep', 'white', 'red']}.get(k, ['red', 'deep', 'red', 'buff', 'orange', 'red', 'cream'])[h % 7]; c = tone(i) or c
    st = {'gar': max(1, round((low - .8) / 3.8)), 'shop': max(1, round((low - 1.2) / 3.8))}.get(k) or max(2, 1 + round((low - (1.2 if k == 'flat' else .9) - (4.1 if low > 18 else 3.6)) / (3.25 if k == 'flat' else 3.0)))
    fl = (1 if cl[0] in 'SK' or cl == 'C7' or av and k != 'gar' and float(x.get('comarea') or 0) > 0 or k == 'flat' and av else 0) | (2 if k == 'flat' and low > 11 and h % 3 else 0) | (4 if 1925 < y < 1946 else 0)
    blocks.append((cell, c0, head + [c, k, st, s, up, y, fl])); kinds[k] += 1
def group(S, n):   # houses side by side in one landmark: at most n, from one street of one block
    G = collections.defaultdict(list); out = []
    for cell, c, r in S: G[cell].append((c, r))
    for g in G.values():
        v = np.array([c for c, r in g]); ax = 0 if np.ptp(v[:, 0]) > np.ptp(v[:, 1]) else 1; P = [[]]
        for c, r in sorted(g, key=lambda o: o[0][ax]):
            if P[-1] and (len(P[-1]) == n or np.hypot(c[0] - P[-1][0][1], c[1] - P[-1][0][2]) > 55): P.append([])
            P[-1].append(r)
        out += P
    return out
# the roofs: kind and colour of each building's largest one, as our tiles have them (tools/city; against the 2023 flight of tools/photos the lightness agrees at 0.77, 1 being perfect)
def tops(want):
    got = {}
    for tx in range(int(X0 // 256), int(X1 // 256) + 1):
        for tz in range(int(Z0 // 256), int(Z1 // 256) + 1):
            t = load(tx, tz); ry = rv = 0
            for b in range(len(t['bI'])):
                best = (0,); c = (round(float(t['bX'][b][0] / 64 + tx * 256 + 128), 1), round(float(t['bX'][b][1] / 64 + tz * 256 + 128), 1))
                for k in range(t['bC'][b][1]):
                    n = t['rC'][ry + k][0]; p = t['rX'][rv:rv + n] / 64.; rv += n
                    if n > 2: best = max(best, (sg.Polygon(p).buffer(0).area, *(int(v) for v in t['rK'][ry + k])))
                ry += t['bC'][b][1]
                if c in want and best[0]: got[c] = best[1:]
    K = sorted(got); V = np.array([[v / 255 for v in got[c][1:]] for c in K]); q = np.argsort(V.mean(1)); M = np.array([V[g].mean(0) for g in np.array_split(q, 9)])   # nine colours are enough
    for _ in range(20): w = np.argmin(((V[:, None] - M[None]) ** 2).sum(-1), 1); M = np.array([V[w == i].mean(0) if (w == i).any() else M[i] for i in range(9)])
    lin = .5 * M ** 2; rgb = np.where(lin < .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055); return ['#' + ''.join('%02x' % round(255 * v) for v in c) for c in rgb], [[*c, int(i)] for c, i in zip(K, w)]
COL, TOP = tops({tuple(c) for S in (rows, blocks, lofts) for _, c, r in S})
TOPS = """  // their roofs in the City's colours, felt to silver paint: a cap of the row builders' tar over one of these houses takes the house's own
  var L = RP.Landmarks, C = %s, T = {}, F = [%s], i;
  C.forEach(function (c, i) { L.style('wrTop' + i, { kind: 0, tex: 'tar', wall: c, rough: 0.9 }); }); for (i = 0; i < F.length; i += 3) T[F[i] + ',' + F[i + 1]] = 'wrTop' + F[i + 2];
  (L.before = L.before || []).push(function () {
    L.list.forEach(function (o) {
      var G = o.rows; if (!G || !G.length || !G[0][3] || !T[G[0][1] + ',' + G[0][2]]) return; var f = o.shell;
      o.shell = function (k) {
        var cap = k.cap; k.cap = function (P, y, s, q) { if (s === 'vTar') { var x = 0, z = 0, n = P.length / 2, i, r; for (i = 0; i < n; i++) { x += P[i * 2] / n; z += P[i * 2 + 1] / n; } r = G.filter(function (r) { return V.inside(r[3], x, z); })[0] || G.filter(function (r) { return V.inside(r[3], P[0] * 0.9 + x * 0.1, P[1] * 0.9 + z * 0.1); })[0]; s = r && T[r[1] + ',' + r[2]] || s; } return cap.call(this, P, y, s, q); };
        try { return f(k); } finally { k.cap = cap; }
      };
    });
  });
"""
js = lambda Q: ',\n'.join('    [' + ',\n    '.join(json.dumps(o, separators=(',', ':')) for o in g) + ']' for g in Q)
top = "/* Made by tools/landmarks/westrows.py from the City's tax lots and its 3D model. Don't edit. */\n(function () {\n  'use strict';\n"; A, C, D = group(rows, 5), group(blocks, 3), group(lofts, 4)
open(os.path.join(OUT, 'midwest-rows.js'), 'w').write(top + '  // the lines are as in villagerows.js\n  RP.Villages.ROWS.push(\n' + js(A) + '\n  );\n})();\n')
open(os.path.join(OUT, 'midwest-blocks.js'), 'w').write(top + '  // the lines are as in villageblocksdata.js: V.BLOCKS, V.CHLOFTS\n  var V = RP.Villages;\n  V.BLOCKS.push(\n' + js(C) + '\n  );\n  V.CHLOFTS.push(\n' + js(D) + '\n  );\n' + TOPS % (json.dumps(COL), ', '.join('%g,%g,%d' % tuple(t) for t in TOP)) + '})();\n')
print(len(TOP), 'roofs', COL); print(len(rows), 'houses,', len(blocks), 'blocks,', len(lofts), 'lofts;', dict(kinds)); print(dict(why)); json.dump(sorted(left, reverse=True), open(os.path.join(sys.argv[1], 'left.json'), 'w'))
