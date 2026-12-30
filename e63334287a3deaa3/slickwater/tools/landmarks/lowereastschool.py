"""The yard of the school on Essex Street (track, turf, courts): divides the one lawn the tile 7_16 has there, without a gap.
   python3 -B tools/landmarks/lowereastschool.py [file]       puts GROUND and LANES into js/city/landmarks/lowereastschool.js (metres x 100 from (1900, 4100))
   The lines were read off New York State's aerial photo of 2024 (aerial.py), to about 0.2 m. Needs numpy, shapely."""
import sys, os, re; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from tile import load
import numpy as np
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
def smooth(P, n=3):
    P = np.array(P, float)
    for _ in range(n):
        o = []
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]; l = np.hypot(*(b - a)); k = min(.25, 1.6 / l); o += [a + (b - a) * k, b - (b - a) * k]
        P = np.array(o)
    return Polygon(P)
INNER = smooth([(1985.2, 4218), (1986, 4225), (1990, 4259), (1992.3, 4263.8), (1995.4, 4265.6), (2015.7, 4263.3), (2020.3, 4262), (2022.7, 4258.8), (2022, 4251.7), (2019, 4228.3), (2017.6, 4215), (2015, 4211), (2010.5, 4210.6), (1990, 4213), (1986.6, 4214.8)])
W, N = .78, 4; OUTER = INNER.buffer(W * N, quad_segs=16)
t = load(7, 16); o = [7 * 256 + 128, 16 * 256 + 128]; v = 0; L = None
for i in range(len(t['gK'])):
    n = int(t['gC'][i][0]); p = t['gX'][v:v + n] / 64. + o; v += n
    if n > 2 and t['gK'][i][0] == 4 and Polygon(p).buffer(0).contains(box(2000, 4230, 2002, 4232)): L = Polygon(p).buffer(0)
def num(p): return [round(p[0] * 100) - 190000, round(p[1] * 100) - 410000]
rest = L.difference(OUTER); east = Polygon([(2003, 4190), (2040, 4190), (2040, 4262), (2018, 4240)]); blue = east.intersection(OUTER.buffer(5)); out = []
for k, g in [(21, L.intersection(OUTER).difference(INNER)), (12, L.intersection(INNER)), (21, rest.intersection(blue)), (11, rest.intersection(east).difference(blue)), (13, rest.difference(east))]:
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'Polygon' and q.area > .02: out.append([7, k] + [[c for p in list(r.coords)[:-1] for c in num(p)] for r in [q.exterior] + list(q.interiors)])
line = lambda g: [c for p in g.simplify(.03).coords for c in num(p)]
lanes = [line(LineString((INNER.buffer(W * i, quad_segs=16) if i else INNER).exterior)) for i in range(N + 1)]
f = H + '/../../js/city/landmarks/lowereastschool.js'; s = open(f).read()
s = re.sub(r'  var GROUND = .*;\n', lambda m: '  var GROUND = ' + str(out).replace(' ', '') + ';\n', s); s = re.sub(r'  var LANES = .*;\n', lambda m: '  var LANES = ' + str(lanes).replace(' ', '') + ';\n', s); open(f, 'w').write(s); print(L.area, len(out))
