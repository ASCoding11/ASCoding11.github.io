"""The blocks of an estate and the towers on them, from what the City has there (kinds.js), into blocks.json for bake.py (blocks='name').
python3 -I tools/parks/blocks.py name x0 z0 x1 z1 kinds.bin   (needs numpy, shapely)"""
import sys, os, json, numpy as np, shapely, shapely.geometry as sg, shapely.ops as so
n = sys.argv[1]; x0, z0, x1, z1 = map(int, sys.argv[2:6]); A = np.frombuffer(open(sys.argv[6], 'rb').read(), np.uint8).reshape(z1 - z0, x1 - x0)
def area(M):
    r = []
    for j, row in enumerate(M):
        e = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        r += [sg.box(x0 + a, z0 + j, x0 + b, z0 + j + 1) for a, b in zip(e[::2], e[1::2])]
    return so.unary_union(r)
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.area > 60]
f = lambda p: [[round(float(v), 1) for q in list(r.coords)[:-1] for v in q] for r in [p.exterior] + [h for h in p.interiors if sg.Polygon(h).area > 30]]
B = area(np.isin(A, (3, 4, 5, 10, 13, 254))).buffer(-1.5).buffer(1.5); T = area(A == 254)
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blocks.json'); J = json.load(open(F)) if os.path.exists(F) else {}
J[n] = {'blocks': [f(shapely.simplify(p, 0.8)) for p in polys(B) if p.area > 1500], 'towers': [f(shapely.simplify(p, 0.8)) for p in polys(T)]}
json.dump(J, open(F, 'w'), separators=(',', ':')); print(n, [(int(sg.Polygon(np.array(b[0]).reshape(-1, 2)).area), b[0][:2]) for b in J[n]['blocks']], len(J[n]['towers']))
