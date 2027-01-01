"""Grass the City has on the sidewalk round a small square: python3 -I tools/parks/rings.py list.txt dir  ->  tools/parks/rings.json {park: [[x, z ...] ...]}
list.txt: a line a park, 'name x0 z0 x1 z1'; dir/name.bin: its ground from kinds.js. A patch counts when it touches the park and no part of it is further than 11 m
from it (more than that is somebody's lawn). bake.py lays sidewalk there."""
import json, os, sys, numpy as np, shapely.geometry as sg, shapely.ops as so
D = json.load(open('assets/parks/index.json')); out = {}
for l in open(sys.argv[1]):
    k, x0, z0, x1, z1 = l.split(); x0, z0, x1, z1 = map(int, (x0, z0, x1, z1)); f = os.path.join(sys.argv[2], k + '.bin')
    if not os.path.exists(f): continue
    A = np.frombuffer(open(f, 'rb').read(), np.uint8).reshape(z1 - z0, x1 - x0); J = json.load(open(f'assets/parks/{k}.json')); b = J['b']
    O = so.unary_union([sg.Polygon([(r[i] / 100 + b[0], r[i + 1] / 100 + b[1]) for i in range(0, len(r), 2)]).buffer(0) for g in J['g'][J.get('ring', 0):] for r in [g[2]] if len(r) > 5]).buffer(0.2)
    c = [sg.box(x0 + i, z0 + j, x0 + i + 1, z0 + j + 1) for j, i in zip(*np.nonzero(A == 4))]; g = so.unary_union(c).difference(O) if c else sg.Polygon(); r = []
    for p in (getattr(g, 'geoms', [g]) if not g.is_empty else []):
        if p.area < 3 or p.distance(O) > 0.8: continue
        q = p.difference(O.buffer(11)); 
        if q.area > 4: p = p.intersection(O.buffer(5.5)) if q.area < 60 else None
        if p is None: continue
        p = p.buffer(1.5).buffer(-1.4).simplify(0.85).difference(O.buffer(-0.2))   # (closes the gap to the park, takes the steps out of a slanting curb)
        for s in getattr(p, 'geoms', [p]):
            if s.area > 3: r.append([[round(v, 1) for c in h.coords[:-1] for v in c] for h in [s.exterior, *s.interiors]])
    if r: out[k] = r; print(k, len(r), 'patches', round(sum(sg.Polygon(list(zip(q[0][::2], q[0][1::2]))).area for q in r)), 'm2')
for k in ('tudorn', 'tudors', 'bellevue'): out.pop(k, None)       # there the grass belongs to the houses
json.dump(out, open('tools/parks/rings.json', 'w'), separators=(',', ':'))
