"""Outlines of the City's land by the rivers from land.js's bits:  python3 -I tools/parks/land.py bits-dir tools/parks/land.json"""
import sys, os, json, shapely, shapely.geometry as sg, shapely.ops as so
src, out = sys.argv[1:3]; A = []
for f in sorted(os.listdir(src)):
    s = open(os.path.join(src, f)).read()
    if len(s) != 256 * 64: continue
    X, Z = [int(v) * 256 for v in f[:-4].split('_')]
    for j in range(256):
        r = s[j * 64:j * 64 + 64]
        if r == 'f' * 64: A.append(sg.box(X, Z + j, X + 256, Z + j + 1)); continue
        b = [int(c, 16) >> k & 1 for c in r for k in range(4)]; i = 0
        while i < 256:
            if b[i]:
                k = i
                while k < 256 and b[k]: k += 1
                A.append(sg.box(X + i, Z + j, X + k, Z + j + 1)); i = k
            else: i += 1
L = so.unary_union(A).buffer(0.8, join_style='mitre').buffer(-0.8, join_style='mitre'); L = shapely.simplify(L, 0.9); P = [p for p in getattr(L, 'geoms', [L]) if p.area > 60]
json.dump([[[round(v, 1) for c in r.coords for v in c] for r in [p.exterior] + [h for h in p.interiors if sg.Polygon(h).area > 40]] for p in P], open(out, 'w'), separators=(',', ':')); print(len(P), 'pieces', os.path.getsize(out) // 1024, 'kB')
