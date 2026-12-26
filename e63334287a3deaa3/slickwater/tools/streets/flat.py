"""Which islands in the road are only paint. The City's map of medians holds both, raised ones and "painted areas that separate traffic"
(sub_code 360010); the tiles took every one of them for a raised island with a curb. Checked against the laser scan of 2017 at 50 places:
those with that code lie level with the road, the others stand 10 to 30 cm above it.

    curl -G 'https://data.cityofnewyork.us/resource/ees7-4ufv.geojson' --data-urlencode '$where=intersects(the_geom,"MULTIPOLYGON(((-74.03 40.69,-73.90 40.69,-73.90 40.885,-74.03 40.885,-74.03 40.69)))")' --data-urlencode '$limit=30000' -o med.geojson
    python3 -B tools/streets/flat.py med.geojson          writes js/city/flat.js      (needs numpy, shapely, pyproj)

For each: a point in it (metres in its tile x 10), the way its stripes run (degrees), and how it is painted: 0 not at all (a strip of
paint.json is there already) 1 white 2 yellow (between two directions) 3 narrow white, as beside a bike lane 4 beige all over: walking space, on Broadway from 36th to 18th Street (seen on
aerial photos of 2018 to 2023) wherever it is a metre wide.
"""
import collections, json, math, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, '../../'); sys.path[:0] = [os.path.join(H, '../city'), os.path.join(H, '../landmarks')]
from common import wll
import shapely, shapely.geometry as sg, tile
L = collections.defaultdict(list)
for f in json.load(open(sys.argv[1]))['features']:
    g = shapely.transform(sg.shape(f['geometry']), lambda a: np.column_stack(wll(a[:, 0], a[:, 1]))); L[f['properties']['sub_code'] == '360010'].append(shapely.make_valid(g))
P, Q = L[True], L[False]; TP, TQ = shapely.STRtree(P), shapely.STRtree(Q)
# the streets, and the strips paint.json lays along them
R = json.load(open(B + 'assets/city/roads.json')); N = np.array(R['N']).reshape(-1, 4) / 10; E = {}; ED = []
for i, e in enumerate(R['E']):
    if e[3] != 0 or len(e[18]) % 2: continue
    p = [N[e[0]][:2]]; c = np.round(p[0] * 10)
    for k in range(0, len(e[18]), 2): c = c + e[18][k:k + 2]; p.append(c / 10)
    p.append(N[e[1]][:2]); g = sg.LineString(p)
    if g.length > 1: E[i] = len(ED); ED.append((g, e))
TE = shapely.STRtree([g for g, e in ED]); BANDS = {r[0]: r[7] for r in json.load(open(B + 'assets/streets/paint.json'))['R']}
def side(g, q):          # metres along, and to the right of the street's direction
    s = g.project(q); a, b = g.interpolate(max(0, s - .5)), g.interpolate(min(g.length, s + .5)); dx, dz = b.x - a.x, b.y - a.y; l = math.hypot(dx, dz) or 1; m = g.interpolate(s); return s, (-(q.x - m.x) * dz + (q.y - m.y) * dx) / l
def style(g, q, wide):
    best = None
    for i in TE.query(q.buffer(20)):
        l, e = ED[i]; s, o = side(l, q)
        if s < 1 or s > l.length - 1: continue
        for b in BANDS.get(next(k for k, v in E.items() if v == i), []):
            if b[0] in (22, 35) and abs(o - b[1] / 100) < b[2] / 200 + .3: return 0
        if best is None or abs(o) < abs(best[0]): best = (o, e)
    if best and best[1][16] and best[1][17]:
        o, f, r = best[0], [v / 100 for v in best[1][16]], [v / 100 for v in best[1][17]]
        if min(max(f), max(r)) - .5 < o < max(min(f), min(r)) + .5: return 2
    return 3 if wide < 1.7 else 1
out = collections.defaultdict(list); n = collections.Counter()
for f in sorted(os.listdir(B + 'assets/city/t')):
    tx, tz = map(int, f[:-4].split('_')); a = tile.load(tx, tz, True); C, K, X, I = a['gC'], a['gK'], a['gX'] / 64, a['gI'].ravel(); at = np.array([tx * 256 + 128, tz * 256 + 128]); rv = ri = 0
    for r in range(len(C)):
        nv, m = map(int, C[r][:2])
        if K[r][0] == 8:
            T = (X[rv:rv + nv] + at)[I[ri:ri + m].reshape(-1, 3)]; g = shapely.union_all([sg.Polygon(t).buffer(0) for t in T]); A = g.area; p = [P[i] for i in TP.query(g)]; q = sum(g.intersection(Q[i]).area for i in TQ.query(g))
            if A > .3 and p and q < .1 * A and sum(g.intersection(o).area for o in p) > .9 * A:
                w = max(p, key=lambda o: g.intersection(o).area); c = T[np.argmax([sg.Polygon(t).area for t in T])].mean(0)
                if not (-45 < c[0] < -5 and -158 < c[1] < -20):
                    k = np.array(w.minimum_rotated_rectangle.exterior.coords) if w.minimum_rotated_rectangle.geom_type == 'Polygon' else np.array([[0, 0], [1, 0], [1, 0]]); u, v = k[1] - k[0], k[2] - k[1]; u = u if np.hypot(*u) > np.hypot(*v) else v
                    s = style(g, sg.Point(*c), 2 * w.area / max(1, w.length)); x0, z0, x1, z1 = g.bounds
                    if s and A > 6 and 470 < z0 < 2140 and A / math.hypot(x1 - x0, z1 - z0) >= .95 and any(R['names'][ED[i][1][2]] == 'Broadway' for i in TE.query(sg.Point(*c), 'dwithin', 16)): s = 4
                    n[s] += 1; o = c - at + 128; out['%d_%d' % (tx, tz)] += [round(o[0] * 10), round(o[1] * 10), round(math.degrees(math.atan2(u[1], u[0])) + 45) % 180, s]
        rv += nv; ri += m
open(B + 'js/city/flat.js', 'w').write("/* Written by tools/streets/flat.py: the islands in the road that are only paint, by tile: a point in each (metres x 10 from the tile's corner), which way its stripes run (degrees),\n * how it is painted (0 by paint.js already, 1 white, 2 yellow, 3 narrow white). city/worker.js lays them flat, city/paint.js paints them. Source: NYC Planimetric Database, medians (public domain) */\nRP.Flat = {\n" + ',\n'.join("'%s': [%s]" % (k, ', '.join(map(str, v))) for k, v in out.items()) + '\n};\n')
print(sum(n.values()), 'islands of paint in', len(out), 'tiles', dict(n))
