"""Which of the map's 'grass' is asphalt or concrete in reality: assets/yards/paved.json, for js/city/yards.js.

    node tools/yards/paved.js <folder>/grass.json; python3 -B tools/yards/paved.py <folder>        (numpy, shapely, rasterio, pillow; two minutes)

The map gives playgrounds and school yards the class of the park they belong to: grass. New York State's and New Jersey's flights (tools/photos/air.py, looked at only) show what is there. The big ones
were judged by eye (schools.json, "paved": x, z, a asphalt / c concrete / n no, leave it), the small ones by how much sunlit ground in them is not green.
    { "tx_tz": [[kind, x z x z ... in quarter metres from the tile's corner] ...] }   kind: 7 asphalt, 6 paving
"""
import json, math, os, sys, glob; H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../..'); sys.path.insert(0, os.path.join(R, 'tools/photos'))
import numpy as np, air
from shapely.geometry import Polygon, box, Point; from shapely.ops import unary_union; from shapely import contains_xy; from concurrent.futures import ThreadPoolExecutor
D = sys.argv[1]; T = json.load(open(D + '/grass.json')); EYE = json.load(open(H + '/schools.json'))['paved']
parks = unary_union([box(*d['b']) for d in (json.load(open(f)) for f in glob.glob(R + '/assets/parks/*.json')) if isinstance(d, dict) and 'b' in d])
cross = lambda a: abs((a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (a[1][1] - a[0][1]))
U = unary_union([Polygon(a).buffer(.02) for k, t, r, tr in T for a in tr if cross(a) > .02]); L = [g for g in U.geoms if g.area > 60 and g.difference(parks).area > .5 * g.area]
def here(g): c = g.centroid; return -1500 < c.x < 3000 and -950 < c.y < 5250 and not (c.x < -700 and c.y > 4200) and not (c.x > 2050 and c.y < 1900)
def look(g):
    b = g.bounds; V = []
    for f in ('ny_2024', 'nj_2023', 'ny_2022'):
        try: p = np.asarray(air.picture(air.AIR[f], b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4))[..., :3] / 255.
        except Exception: continue
        h, w = p.shape[:2]; j, i = np.mgrid[:h, :w]; q = p[contains_xy(g.buffer(-.8), b[0] - 4 + (i + .5) / w * (b[2] - b[0] + 8), b[1] - 4 + (j + .5) / h * (b[3] - b[1] + 8))]
        if len(q) < 20: continue
        mx = q.max(1); s = (mx - q.min(1)) / np.maximum(mx, 1e-6); veg = (q[:, 1] > q[:, 0] * 1.02) & (q[:, 1] > q[:, 2] * 1.12) & (s > .1); sun = mx > .42
        V.append(((sun & ~veg).mean(), (sun & veg).mean(), (sun & ~veg & (mx > .84)).mean(), np.median(mx[sun]) if sun.any() else 0))
    return np.median(V, 0) if V else None
L = [g for g in L if here(g)]; out = {}; n = [0, 0, 0]
with ThreadPoolExecutor(6) as ex: V = list(ex.map(look, L))
for g, v in zip(L, V):
    e = [q[2] for q in EYE if g.buffer(1).contains(Point(q[0], q[1])) or math.hypot(g.centroid.x - q[0], g.centroid.y - q[1]) < 1.5]
    if e: k = {'a': 7, 'c': 6}.get(e[0]); n[0] += 1
    elif g.area > 520 or v is None: continue          # (a big one nobody has judged stays what it is)
    else: k = None if v[0] < .5 or v[0] < 2.5 * v[1] or v[2] > .3 else 6 if v[3] > .64 else 7; n[1] += k is not None
    if not k: continue
    q = [p for p in g.simplify(.12).exterior.coords][:-1]; b = g.bounds
    for i in range(int(b[0] // 256), int(b[2] // 256) + 1):
        for j in range(int(b[1] // 256), int(b[3] // 256) + 1): out.setdefault('%d_%d' % (i, j), []).append([k] + [round((c - o) * 4) for p in q for c, o in zip(p, (i * 256, j * 256))])
    n[2] += g.area
json.dump(out, open(R + '/assets/yards/paved.json', 'w'), separators=(',', ':')); print('by eye %d, small ones %d, %d m2 in all' % tuple(n))
