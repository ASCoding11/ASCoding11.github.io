"""iron.json (iron.py) + our tiles -> js/city/landmarks/villagedata.js: the outline, height, storeys, bays and paint of every cast-iron front in SoHo,
and for every V.cut(x, z, ...) in the villages' files the middle of the building that stands there (what RP.City.cut asks for).
RUN IT AGAIN WHENEVER THE TILES CHANGE: a building's middle moves with its walls.   python3 -B build.py <iron.json>"""
import json, re, sys, os, glob, math, collections, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..')); from tile import bld
J = os.path.join(H, '..', '..', '..', 'js', 'city', 'landmarks', ''); OUT = J + 'villagedata.js'
R = json.load(open(os.path.join(H, '..', '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; ST = collections.defaultdict(list)
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if 0 < a[0] < 1400 and 3400 < a[1] < 4700: ST[R['names'][q[2]] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) else '?'].append(sg.LineString([a[:2], b[:2]]))
ST = {k: shapely.union_all(v) for k, v in ST.items() if k != '?'}
B = {tuple(map(int, q[7])): q for q in bld(860, 4000, 900)}; U = {k: shapely.union_all([sg.Polygon(p).buffer(.06) for y, p in q[4] if len(p) > 2]).buffer(-.05) for k, q in B.items()}; keys = list(U); T = shapely.STRtree([U[k] for k in keys])
def big(g): return max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
def street(m, n):   # the street this side looks onto
    for d in (3, 6, 9, 12, 15, 18):
        p = m + n * d
        if d < 12 and any(U[keys[i]].contains(sg.Point(p)) for i in T.query(sg.Point(p))): return None
        for k, g in ST.items():
            if g.distance(sg.Point(p)) < 2: return k
    return None
COL = {'488': 'cream'}
def main():
    D = [o for o in json.load(open(sys.argv[1])) if o['tile'] and (o['mat'][:1] in (['Cast Iron'], ['Iron']))]; seen = {}; own = set()
    src = '\n'.join(open(f).read() for f in glob.glob(J + 'village*.js') if 'data' not in f); MID = {}
    for m in re.finditer(r'V\.cut\(([-\d., ]+)\)', src):
        v = [float(x) for x in m.group(1).split(',')]
        for x, z in zip(v[::2], v[1::2]):
            q = [q for q in bld(x, z, 90) if any(len(p) > 2 and sg.Polygon(p).buffer(.05).contains(sg.Point(x, z)) for y, p in q[4])]
            if not q: print('NOTHING STANDS AT', x, z); continue
            q = q[0]; own.add(tuple(map(int, q[7]))); MID['%g,%g' % (x, z)] = [round(float(q[1][0]), 1), round(float(q[1][1]), 1)]
    out = []
    for o in D:
        k = tuple(o['tile'])
        if k in seen or k in own: continue
        seen[k] = 1; g = big(U[k]).simplify(.45); P = np.array(sg.polygon.orient(g, 1).exterior.coords)[:-1]; hm = o['h']; n = len(P); F = []
        for i in range(n):
            a, b = P[i], P[(i + 1) % n]; l = float(np.hypot(*(b - a)))
            if l < 3.6: continue
            nn = np.array([(b - a)[1], -(b - a)[0]]) / l; s = street((a + b) / 2, nn)
            if s: F.append((i, l, s))
        if not F or hm < 9: print('left out', o['addr'], hm, F); continue
        no = re.search(r'\d[\d-]*,?[\d, -]* ([A-Z][a-z]+(?: [A-Z][a-z]+)?)', o['addr']); main_ = no.group(1).split()[0] if no else ''; same = sum(1 for d in D if d['addr'] == o['addr']); year = int(re.search(r'\d{4}', o['date'] + ' 1875').group(0)); L = [f[1] for f in F if f[2].startswith(main_)]
        fr = []
        for i, l, s in F:
            nb = None
            if o['bays'] and s.startswith(main_) and same == 1: nb = o['bays']
            if o['side'] and s.startswith(o['side'][1]): nb = o['side'][0]
            if not nb or not 1.6 < (l - .8) / nb < 3.6: nb = max(2, round((l - .8) / 2.45))
            fr.append((i, nb))
        st = o['st']; fh = lambda s: (hm - 1.2 - 4.9) / (s - 1)
        if not st or st < 2 or not 3.1 < fh(st) < 5.3: st = max(2, round((hm - 6.1) / 4.1) + 1)
        t = 's' if year < 1864 else 'v' if year < 1868 else 'c' if year < 1878 else 'p' if year < 1890 else 'w'; h = int.from_bytes(__import__('hashlib').md5(o['addr'].encode()).digest()[:4], 'big')
        c = ['cream', 'white', 'white', 'grey', 'cream', 'sand', 'blue', 'white', 'tan', 'grey', 'dark', 'cream', 'olive', 'white', 'red', 'black'][h % 16]
        # what stands on the roof
        tops = []
        for y, p in B[k][4]:
            if y > hm + 1.4 and len(p) > 2 and sg.Polygon(p).area > 5: r = sg.Polygon(p).minimum_rotated_rectangle; tops.append((round(y - hm, 1), r))
        tp = []
        for y, r in tops[:3]:
            q = np.array(r.exterior.coords); w, d = np.hypot(*(q[1] - q[0])), np.hypot(*(q[2] - q[1])); m = r.centroid; e = (q[1] - q[0]) / max(w, .1); tp.append([round(m.x, 1), round(m.y, 1), round(float(w), 1), round(float(d), 1), y, round(float(math.atan2(-e[1], e[0])), 3)])
        out.append(dict(s=re.sub(r'\s*\(.*', '', o['addr']), k=k, m=[round(float(v), 1) for v in B[k][1]], P=[round(float(v), 1) for q in P for v in q], H=round(hm, 1), st=st, t=t, c=c, f=fr, tp=tp, x=round(g.centroid.x, 1), z=round(g.centroid.y, 1), y=year))
    # block by block: the same square of the city, the same street
    G = collections.defaultdict(list)
    for o in out: G[(int(o['m'][0] // 256), int(o['m'][1] // 256), int(o['x'] // 90), int(o['z'] // 90))].append(o)
    Q = []                                                         # no more than about 34 bays in a group, so none is a heavy piece
    for g in G.values():
        cur, w = [], 0
        for o in sorted(g, key=lambda o: (o['f'][0][0] % 2, o['z'])):
            c = sum(nb for _, nb in o['f']) * (o['st'] - 1) / 4
            if cur and w + c > 34: Q.append(cur); cur, w = [], 0
            cur.append(o); w += c
        Q.append(cur)
    f = open(OUT, 'w'); f.write("/* Made by tools/landmarks/villages/build.py from the landmark commission's report on SoHo (LP-0768), its open data and the City's 3D model. Don't edit. */\n(function () {\n  'use strict';\n  var V = RP.Villages;\n  V.MID = " + json.dumps(MID, separators=(',', ':')) + ";\n  // a list for each part of a block: [address, middle x, z, outline, height, storeys, kind, paint, [side, bays ...], what stands on the roof]\n  V.IRON = [\n")
    f.write(',\n'.join('    [' + ',\n     '.join(json.dumps([o['s'], *o['m'], o['P'], o['H'], o['st'], o['t'], o['c'], [v for q in o['f'] for v in q], o['tp']], separators=(',', ':')) for o in g) + ']' for g in Q)); f.write('\n  ];\n})();\n'); f.close()
    print(len(out), 'iron buildings in', len(Q), 'groups;', len(MID), 'cuts;', os.path.getsize(OUT), 'bytes'); print(collections.Counter(o['t'] for o in out), collections.Counter(len(o['f']) for o in out))
main()
