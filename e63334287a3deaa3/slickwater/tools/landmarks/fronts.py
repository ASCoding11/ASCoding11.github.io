"""the building fronts that look onto Times Square: walls within reach of Broadway or 7th Avenue between 41st and 54th Street that face the street,
joined where they run on, with their foot, top and the height of the roof behind.  python3 fronts.py [out.json]"""
import json, os, sys, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from tile import bld
R = json.load(open(os.path.join(H, '..', '..', 'assets', 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10
Z0, Z1 = -680, 262; ST = []
for q in R['E']:
    nm = R['names'][q[2]] if isinstance(q[2], int) and 0 <= q[2] < len(R['names']) else ''
    a, b = N[q[0]], N[q[1]]
    if abs(a[0]) < 140 and Z0 < a[1] < Z1 and Z0 < b[1] < Z1 and abs(b[0]) < 140: ST.append((nm, sg.LineString([a[:2], b[:2]]), q))
B = bld(0, (Z0 + Z1) / 2, 460); T = []; polys = []
for q in B:
    for y, p in q[4]:
        if len(p) > 2 and y > 4: polys.append((sg.Polygon(p).buffer(0), y))
tree = shapely.STRtree([p for p, _ in polys])
def roof(x, z): return max([polys[i][1] for i in tree.query(sg.Point(x, z), predicate='within')] or [0])
if __name__ == '__main__':
    print(sorted({(s[0]) for s in ST}))
    av = shapely.union_all([s[1] for s in ST if s[0] in ('Broadway', '7 Av')] + [sg.LineString([(-42, -160), (-20, -8)]), sg.LineString([(-12, -8), (24, 175)])]); F = []   # (Broadway is for walking from 47th Street down); F = []
    for q in B:
        for w, y in zip(q[2], q[3]):
            a, b = np.array(w[:2]), np.array(w[2:]); l = np.hypot(*(b - a)); top = float(y.max()); lo = float(y.min())
            if l < 3 or top < 6 or lo > 12: continue
            m = (a + b) / 2; n = np.array([-(b - a)[1], (b - a)[0]]) / l
            if roof(*(m + n * 1.5)) > roof(*(m - n * 1.5)): n = -n
            if roof(*(m + n * 3)) > 5: continue
            d = av.distance(sg.Point(m))
            if d > 34 or av.distance(sg.Point(m + n * 4)) > d - 2.6: continue
            F.append([a, b, n, lo, top, roof(*(m - n * 12)), q[7]])
    F.sort(key=lambda f: ((f[0] + f[1]) / 2)[1])
    J = []
    for a, b, n, lo, top, r, k in F:
        if n[0] * (b - a)[1] - n[1] * (b - a)[0] > 0: a, b = b, a     # seen from the street: from left to right
        J.append([round(float(v), 1) for v in (*a, *b, *n, lo, top, r)] + [list(map(int, k))]); print('%-34s n %.2f,%.2f  %4.1f m  y %.1f..%.1f behind %.1f' % ('%.1f,%.1f %.1f,%.1f' % (*a, *b), *n, np.hypot(*(b - a)), lo, top, r), k)
    print(len(J), 'fronts', round(sum(np.hypot(j[2] - j[0], j[3] - j[1]) for j in J)), 'm')
    if len(sys.argv) > 1: json.dump(J, open(sys.argv[1], 'w'), separators=(',', ':'))
