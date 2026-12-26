"""fronts for theatres on the side streets off Times Square (44th to 48th Street, west of Broadway and east of 7th Avenue).  python3 theatres.py"""
import numpy as np
from fronts import ST, B, roof, sg, R, N, shapely
S = {}
for q in R['E']:
    nm = R['names'][q[2]] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) else ''
    a, b = N[q[0]], N[q[1]]
    if nm in ('W 44 St', 'W 45 St', 'W 46 St', 'W 47 St', 'W 48 St') and -330 < a[0] < 200 and -330 < b[0] < 200: S.setdefault(nm, []).append(sg.LineString([a[:2], b[:2]]))
from tile import bld
Q = bld(-60, -120, 420)
for nm, L in sorted(S.items()):
    u = shapely.union_all(L); z0 = L[0].coords[0][1]; F = []
    for q in Q:
        for w, y in zip(q[2], q[3]):
            a, b = np.array(w[:2]), np.array(w[2:]); l = np.hypot(*(b - a)); m = (a + b) / 2
            if l < 13 or l > 46 or y.max() < 11 or y.max() > 34 or y.min() > 2 or abs((b - a)[1]) > 1: continue
            d = u.distance(sg.Point(m))
            if d > 14: continue
            n = 1 if z0 > m[1] else -1
            if abs(m[0]) < 45: continue
            F.append((round(m[0], 1), round(m[1], 1), n, round(l, 1), round(float(y.max()), 1), round(d, 1)))
    print(nm, round(z0), sorted(F))
