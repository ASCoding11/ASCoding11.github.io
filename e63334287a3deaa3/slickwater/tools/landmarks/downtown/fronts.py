#!/usr/bin/env python3
"""The outline of a building at every height (as ../plans.py) and which of its walls look at a street: a wall with nothing in front of it for 7 m.
   python3 -B fronts.py id x z [id x z ...]     a line for each:  id: { c, l, f: [numbers of the walls of the lowest outline that are fronts] }   (js/city/landmarks/downtownmarks.js)"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import plans as P
from shapely.geometry import Polygon, LineString
a = sys.argv[1:]
for i in range(0, len(a), 3):
    N = P.near(float(a[i + 1]), float(a[i + 2]), 90); q = N[0][2]; c = q['c']; lv = P.plan(q, 0.9, 5)
    ring = lambda r: [round((v - c[j]) * 10) for p in list(r.coords)[:-1] for j, v in enumerate(p)]
    L = [[round(y0, 1), round(y1, 1), ring(r.exterior)] + [ring(h) for h in r.interiors if Polygon(h).area > 12] for y0, y1, R in lv for r in R]; O = [n[2]['g'] for n in N if n[2] is not q and n[2]['g'].area > 12]
    R = list(lv[0][2][0].exterior.coords)[:-1]; s = 1 if Polygon(R).exterior.is_ccw else -1; F = []
    for j, p in enumerate(R):
        r = R[(j + 1) % len(R)]; dx, dz = r[0] - p[0], r[1] - p[1]; l = (dx * dx + dz * dz) ** .5
        if l < 2: continue
        n = (dz / l * s, -dx / l * s); free = 0
        for t in (.2, .5, .8):
            m = (p[0] + dx * t, p[1] + dz * t); g = LineString([(m[0] + n[0] * .3, m[1] + n[1] * .3), (m[0] + n[0] * 7, m[1] + n[1] * 7)])
            free += not any(o.intersects(g) for o in O) and not lv[0][2][0].buffer(-.3).intersects(g)
        if free >= 2: F.append(j)
    print('%s: { c: [%.1f, %.1f], l: %s, f: %s },' % (a[i], c[0], c[1], str(L).replace(' ', '').replace('.0,', ','), str(F).replace(' ', '')))
