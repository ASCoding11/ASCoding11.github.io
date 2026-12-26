"""buildings of the City's data that stand through a bridge's or viaduct's deck (their roof is higher than the road there).  python3 onroad.py"""
import json, numpy as np, os, re, shapely.geometry as sg, shapely.ops as so
from tile import bld
H = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(H, '..', '..', 'js', 'city', 'roads.js')).read(); R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json')))
N = np.array(R['N']).reshape(-1, 4) / 10; seen = {}
for q in R['E']:
    if q[15] < 0: continue
    d = R['decks'][q[15]]; I = q[18]; x, y, z = N[q[0]][0], N[q[0]][2], N[q[0]][1]; P = [(x, z, y)]
    ix, iz, iy = round(x * 10), round(z * 10), round(y * 10)
    for j in range(0, len(I), 3): ix += I[j]; iz += I[j + 1]; iy += I[j + 2]; P.append((ix / 10, iz / 10, iy / 10))
    b = N[q[1]]; P.append((b[0], b[1], b[2]))
    for a, c in zip(P, P[1:]):
        l = np.hypot(c[0] - a[0], c[1] - a[1]); s = sg.LineString([a[:2], c[:2]]).buffer(d['hw'] - .4, cap_style=2); y = min(a[2], c[2])
        for q2 in bld((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, l / 2 + 90):
            for ry, p in q2[4]:
                if ry < y + .6 or len(p) < 3: continue
                g = sg.Polygon(p).buffer(0).intersection(s)
                if g.area > 2: k = q2[7]; e = seen.setdefault(k, [d['name'], q2[1], q2[6][1], 0, ry, y]); e[3] += g.area; e[4] = max(e[4], ry)
for k, e in sorted(seen.items(), key=lambda a: a[1][0]): print('%-22s tile %-14s c %.1f,%.1f  top %.1f  on the deck %.0f m2, roof %.1f, road %.1f' % (e[0], k, e[1][0], e[1][1], e[2], e[3], e[4], e[5]))
