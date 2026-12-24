#!/usr/bin/env python3
"""Blades: where a tower's balconies or cornice hang over the house next door, the laser scan gives that house a thin strip as high as the tower
(behind 56 Leonard Street: 5 m wide, 242 m high). clean(B) takes them down to the roof they stand on; B is what tile.bld() gives.
   python3 -B tools/landmarks/downtown/spikes.py x z radius            lists the houses that have one: their point, how high the strips are, whose tower it is
   python3 -B tools/landmarks/downtown/spikes.py x z radius fixes <heights.json> <least>    lines for tools/city/fixes/, of those houses that no landmark replaces (heights.js writes the .json)"""
import sys, os, json, math; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/..', H + '/../../city']
import shapely, shapely.geometry as g
from shapely.strtree import STRtree
NEW = [(761, 5607), (922, 6308)]   # 185 Broadway (33 floors, 405 ft) and 11 Stone Street (283 ft): narrow towers of their own, not strips of a neighbour (heights: the City's footprints)
def clean(B, rise=9):
    G = [[(float(y), g.Polygon(p).buffer(0), k) for k, (y, p) in enumerate(q[4]) if len(p) > 2] for q in B]; T = STRtree([shapely.union_all([p for _, p, _ in l]) if l else g.Polygon() for l in G]); out = {}
    parts = lambda u: [u] if u.geom_type == 'Polygon' else [q for q in getattr(u, 'geoms', []) if q.geom_type == 'Polygon']
    for n, l in enumerate(G):
        if any(abs(B[n][1][0] - x) < 2 and abs(B[n][1][1] - z) < 2 for x, z in NEW): continue
        H = sorted({y for y, _, _ in l}); done = set()
        for y0 in H:                                  # everything that rises well above this roof, piece by piece: is a whole piece only a thin strip?
            up = [(y, p, k) for y, p, k in l if y > y0 + rise and k not in done]
            if not up or not any(y == y0 and p.area > 40 for y, p, _ in l): continue
            for c in parts(shapely.union_all([p.buffer(.3) for _, p, _ in up]).buffer(-.3)):
                if c.area > 130 or not c.buffer(-2.6).is_empty: continue
                mine = [(y, p, k) for y, p, k in up if p.distance(c) < .1 and p.intersection(c).area > .5 * p.area]; under = [(b.area, a) for a, b, k in l if a <= y0 and b.distance(c) < .7 and b.area > 40]
                if not mine or not under or any(a > y0 + rise and b.distance(c) < .7 and k not in {q[2] for q in mine} for a, b, k in l): continue
                top = max(y for y, _, _ in mine); m = next((int(m) for m in T.query(c.buffer(4)) if m != n and any(b > top - 9 and q.area > 60 and not q.buffer(-2.5).is_empty and q.distance(c) < 4 for b, q, _ in G[m])), None)
                if m is None: continue
                for y, p, k in mine: done.add(k); out.setdefault(n, []).append((y, max(under)[1], k, m))
    for n, l in out.items():
        for y, a, k, m in l: B[n][4][k] = (a, B[n][4][k][1])
    return out
if __name__ == '__main__':
    from tile import bld
    x, z, r = map(float, sys.argv[1:4]); B = bld(x, z, r); out = clean(B); fix = sys.argv[4:5] == ['fixes']
    if fix:
        import fixes; cut = [c for o in json.load(open(sys.argv[5])) for c in o[3]]; least = float(sys.argv[6])
    for n, l in out.items():
        c = [round(float(v), 2) for v in B[n][1]]
        if not fix: print(c, [(round(y, 1), 'on', round(a, 1)) for y, a, k, m in l], '<-', [round(float(v), 1) for v in B[l[0][3]][1]]); continue
        if max(y - a for y, a, k, m in l) < least or any(math.hypot(q[0] - c[0], q[1] - c[1]) < (q[2] if len(q) > 2 else 2) for q in cut): continue
        I = B[n][5]; P = [(float(y), g.Polygon(p).buffer(.06)) for y, p in B[n][4] if len(p) > 2]; Y = []
        for y in sorted(y for y, p in P): Y.append(y) if not Y or y - Y[-1] > 2.4 else None
        ti = []; lo = 0; one = lambda q: q if q.geom_type == 'Polygon' else max(q.geoms, key=lambda s: s.area)
        for j, y in enumerate(Y):      # each step: what stands at least that high
            u = shapely.union_all([p for h, p in P if h > y - .01]).buffer(-.7, join_style='mitre').buffer(.64, join_style='mitre'); s = [q for q in ([u] if u.geom_type == 'Polygon' else u.geoms) if q.area > 9]; top = max(h for h, p in P if h < (Y[j + 1] if j + 1 < len(Y) else 9e9) - .01)
            for q in s: ti.append([round(lo, 1), round(top, 1), [[round(a, 1), round(b, 1)] for a, b in list(q.simplify(.3).exterior.coords)[:-1]]])
            if s: lo = top
        e = dict(name='%.0f, %.0f: a thin strip of the tower next door came down (laser scan: tools/landmarks/downtown/spikes.py)' % tuple(c), at=c, form=fixes.FORMS[int(I[0])], mat=fixes.MATS[int(I[1]) - 8] if I[1] >= 8 else 'MAT%d' % I[1], trim=int(I[2]) & 3, dark=int(I[2]) >> 2 & 3, floors=int(I[6]), ground=round(int(I[5]) / 10, 1), storey=round(int(I[4]) / 50 + 2, 2), shop='as' if I[3] & 1 else '', tiers=ti)
        if I[3] & 4: e['bal'] = 1
        if I[3] & 8: e['keep'] = 1
        w = [m for m in fixes.solid([(a, b, g.Polygon(p).buffer(0).simplify(1.2)) for a, b, p in ti if g.Polygon(p).area > 60 or b - a > 20])[0] if math.hypot(m[2] - m[0], m[3] - m[1]) >= 2.5 and m[5] - m[4] > 2] if any(g.Polygon(p).area > 60 for _, _, p in ti) else []
        if not w: continue      # (nothing left for the skyline: fixes.py would stop)
        print(' ' + json.dumps(e, separators=(',', ':')) + ',')
