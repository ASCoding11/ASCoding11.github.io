"""The athletic field beside the Manhattan Bridge: divides the lawn the tiles have there (7_19, 8_19) into running track, turf, clay, sand and paving, tile by tile and without a gap.
   python3 -B tools/landmarks/lowereastfield.py        prints the lists GROUND and LANES of js/city/landmarks/lowereastfield.js (metres x 100 from (1900, 4880))
   The lines below were read off New York State's aerial photo of 2024 (aerial.py), to about 0.3 m. Needs numpy, shapely."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import load
import numpy as np
from shapely.geometry import Polygon, box, LineString
from shapely.ops import unary_union
def smooth(P, n=3):   # rounds a closed line that was read off point by point (Chaikin), but leaves long straights straight
    P = np.array(P, float)
    for _ in range(n):
        o = []
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]; l = np.hypot(*(b - a)); k = min(.25, 1.6 / l); o += [a + (b - a) * k, b - (b - a) * k]
        P = np.array(o)
    return Polygon(P)
INNER = smooth([(1971, 4940), (1961, 4949.4), (1957, 4954), (1955.5, 4959), (1956.2, 4964), (1959, 4970), (1974, 4994), (1980, 5003), (1984.5, 5007.2), (1990, 5008.8), (1996, 5008), (2002, 5005), (2005, 5003), (2032.4, 4980), (2042, 4970.6), (2050, 4962), (2054.3, 4953), (2055.5, 4944.5), (2054, 4936.5),
                (2050, 4928), (2044, 4920), (2036, 4913.6), (2027, 4910.4), (2018, 4910.2), (2010, 4912.5), (2004, 4916), (1991, 4926)])
W, N = 1.1, 6
OUTER = INNER.buffer(W * N, quad_segs=16); SPRINT = Polygon([(2016, 4895), (2020.2, 4900), (1943.5, 4964.5), (1939.3, 4959.6)])
TIP = Polygon([(1966, 4995), (1960, 5010), (1986, 5032), (2016, 5010), (2010, 4998), (1985, 5000)])
TURF = INNER.difference(Polygon([(1950, 4959.5), (1956, 4960.5), (1987, 5002.5), (2004, 5003.8), (2004, 5015), (1960, 5015)]))
CLAY = smooth([(1992, 4988.6), (2004, 4983), (2011, 4974), (2014.6, 4963), (2014.7, 4954), (2012, 4946), (2005.5, 4938), (1996, 4932.8), (1990, 4935.6), (1971.5, 4953.3), (1966, 4954.2), (1963.4, 4956.8), (1963.2, 4960), (1965, 4962.8), (1969, 4963.7), (1972.5, 4966.4)], 2)
SAND = Polygon([(1984.4, 4997.4), (1987.2, 5001.7), (1985, 5003.9), (1981, 4998.9)])
def num(p): return [round(p[0] * 100) - 190000, round(p[1] * 100) - 488000]
out = []
for tx in (7, 8):
    t = load(tx, 19); o = [tx * 256 + 128, 19 * 256 + 128]; v = 0; L = None
    for i in range(len(t['gK'])):
        n = int(t['gC'][i][0]); p = t['gX'][v:v + n] / 64. + o; v += n
        if n > 2 and t['gK'][i][0] == 4 and Polygon(p).buffer(0).area > 700 and Polygon(p).distance(box(2040, 4930, 2055, 4950)) < 1: L = Polygon(p).buffer(0)
    red = unary_union([OUTER, SPRINT, TIP]); parts = [(3, L.difference(red)), (16, L.intersection(red).difference(unary_union([TURF, SAND]))), (12, L.intersection(TURF).difference(unary_union([CLAY, SAND]))), (11, L.intersection(CLAY)), (18, L.intersection(SAND))]
    for k, g in parts:
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'Polygon' or q.area < .02: continue
            if k == 3 and q.area < 4: k2 = 16
            else: k2 = k
            out.append([tx, k2] + [[c for p in list(r.exterior.coords if j == 0 else r.coords)[:-1] for c in num(p)] for j, r in enumerate([q] + list(q.interiors))])
print('  var GROUND = [' + ',\n    '.join(str(e).replace(' ', '') for e in out) + '];')
def line(g): return [c for p in g.simplify(.03).coords for c in num(p)]
lanes = [line(LineString(INNER.buffer(W * i, quad_segs=16).exterior)) if i else line(LineString(INNER.exterior)) for i in range(N + 1)]
a, b, c, d = [np.array(p) for p in list(SPRINT.exterior.coords)[:4]]; lanes += [line(LineString([a + (b - a) * i / N, d + (c - d) * i / N])) for i in range(N + 1)]
print('  var LANES = ' + str(lanes).replace(' ', '') + ';')
