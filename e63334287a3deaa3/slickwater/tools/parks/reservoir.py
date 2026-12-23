"""The Reservoir's edge: stone down to the water, a railing, the cinder track the runners go round on (assets/parks/res0 to res7.json and their rows in index.json).
Its shore is the City's own, from its ground map:
    node tools/parks/kinds.js -280 -4200 620 -3150 res.bin        (about five minutes)
    python3 -B -I tools/parks/reservoir.py res.bin                (from the game's folder; needs numpy, scipy, shapely)"""
import json, math, sys
import numpy as np
import scipy.ndimage as nd
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
from shapely.geometry import box
X0, Z0, W, WATER, HOUSE = -280, -4200, 900, 15, 254
K = np.frombuffer(open(sys.argv[1], 'rb').read(), np.uint8).reshape(-1, W); lab, n = nd.label(K == WATER); big = int(np.argmax(nd.sum(K == WATER, lab, range(1, n + 1)))) + 1
def shape(M):   # the cells of a mask as one shape
    rows = []
    for j in range(M.shape[0]):
        r = np.flatnonzero(np.diff(np.concatenate([[0], M[j].astype(np.int8), [0]])))
        rows += [box(X0 + a, Z0 + j, X0 + b, Z0 + j + 1) for a, b in zip(r[::2], r[1::2])]
    return unary_union(rows)
lake = Polygon(shape(nd.binary_fill_holes(lab == big)).exterior).buffer(3).buffer(-6).buffer(3).simplify(0.7)   # (a metre's steps rubbed out)
houses = shape((K == HOUSE) & (nd.distance_transform_edt(lab != big) < 40)).buffer(0.6)
def ring(d): return Polygon(lake.buffer(d).exterior)
bands = [('dark', 0, ring(2.55).difference(ring(-0.6))), ('cinder', 1, ring(6.95).difference(ring(3.05)))]
rail = LineString(ring(2.8).exterior.simplify(0.12).coords); c = lake.centroid; N = 8; A = 'assets/parks/'; I = {k: v for k, v in json.load(open(A + 'index.json')).items() if not (k[:3] == 'res' and k[3:].isdigit())}; tot = 0
def parts(g): return [] if g.is_empty else [q for q in (g.geoms if hasattr(g, 'geoms') else [g])]
for s in range(N):
    a, b = s * 2 * math.pi / N, (s + 1) * 2 * math.pi / N; cut = Polygon([(c.x, c.y)] + [(c.x + 2000 * math.sin(a + (b - a) * t / 4), c.y + 2000 * math.cos(a + (b - a) * t / 4)) for t in range(5)])
    G = [(m, h, q) for m, h, r in bands for q in parts(r.intersection(cut).difference(houses)) if q.geom_type == 'Polygon' and q.area > 2]; L = [q for q in parts(rail.intersection(cut).difference(houses)) if q.length > 1]
    u = unary_union([q for _, _, q in G]); x0, z0, x1, z1 = [int(f(v)) for f, v in zip((math.floor, math.floor, math.ceil, math.ceil), u.bounds)]
    cm = lambda P: [v for x, z in P for v in (round((x - x0) * 100), round((z - z0) * 100))]
    J = dict(b=[x0, z0, x1, z1], g=[[m, h] + [cm(r.coords[:-1]) for r in [q.exterior] + list(q.interiors)] for m, h, q in G], l=[['fence', 112, 0, 0, cm(q.simplify(0.15).coords)] for q in L], t=[], e=[], p={}, s=[], n=[], r=[], f=[], h=[], off=[])
    json.dump(J, open(A + 'res%d.json' % s, 'w'), separators=(',', ':')); I['res%d' % s] = [x0, z0, x1, z1, [], []]; tot += sum(q.length for q in L)
json.dump(I, open(A + 'index.json', 'w'), separators=(',', ':')); print('lake', round(lake.area), 'm2,', round(tot), 'm of railing')
# ... and where nothing wild may grow: the line half way between water and grass, for js/city/parks/reservoir.js
q = ring(3).exterior.simplify(1.2).coords[:-1]; f = 'js/city/parks/reservoir.js'; t = open(f).read(); a = t.index('LINE = [') + 8; open(f, 'w').write(t[:a] + ', '.join('%d, %d' % (round(x), round(z)) for x, z in q) + t[t.index(']', a):])
