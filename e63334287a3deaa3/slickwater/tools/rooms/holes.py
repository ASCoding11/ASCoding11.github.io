"""Where one can stand in a room and there is no floor to see: a gap at the foot of a flight, a doorway between two floors, a corner left out.
  python tools/rooms/holes.py [id…]      (no id: all of them)    prints  id  floor height  middle of the gap (room x, z)  its size in m
Walks out from each point of the room over a grid, round the solid things (doors count as open), and asks whether any face looks up there. A gap by the street door is mostly the
sill, which the city draws: look before mending."""
import sys, os, math, glob, importlib
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely import contains_xy, make_valid
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); G = .05
def up(R, y):   # everything that looks up from 0.95 m above this floor down to 9 m below it (what is lower or higher there is a step, a pit or a stage, not a gap)
    L = []; low, high = y - 9, y + .96
    for f in R.F:
        if f.part: continue
        if f.poly is not None:
            if f.poly[2] and low < float(f.P[0, 0, 1]) < high: L.append((f, None))
            continue
        a = f.P; q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], 2).reshape(-1, 4, 3); n = f.N[:-1, :-1].reshape(-1, 3); q = q[(n[:, 1] > .9) & (q[:, :, 1].max(1) < high) & (q[:, :, 1].min(1) > low)]
        L += [(None, Polygon(v[:, [0, 2]])) for v in q]
    P = []
    for f, p in L:
        if f is not None:   # (a polygon in the frame it was made in: its picture's four corners say where that is)
            pg, (x0, z0, x1, z1), u = f.poly; o, s, t = f.P[1, 0][[0, 2]], f.P[1, 1][[0, 2]], f.P[0, 0][[0, 2]]; m = lambda c: [tuple(o + (s - o) * (x - x0) / (x1 - x0) + (t - o) * (z - z0) / (z1 - z0)) for x, z in c]
            for g in (pg.geoms if hasattr(pg, 'geoms') else [pg]): P.append(Polygon(m(g.exterior.coords), [m(r.coords) for r in g.interiors]))
        else: P.append(p)
    return unary_union([make_valid(p).buffer(.004) for p in P if p.area > 1e-5]) if P else Polygon()
def look(R):
    out = []
    for y in sorted({round(p['y'], 2) for p in R.points}):
        fl = up(R, y)
        if fl.area < .3: continue
        x0, z0, x1, z1 = fl.bounds; x0 -= .5; z0 = max(z0 - .5, .06); x1 += .5; z1 += .5; X, Z = np.meshgrid(np.arange(x0, x1, G), np.arange(z0, z1, G)); no, wide = np.zeros(X.shape, bool), np.zeros(X.shape, bool)   # (wide: with room for somebody's shoulders)
        for b in R.solids:
            if b.get('part') or b['y0'] > y + 1.6 or b['y1'] < y + .12: continue
            c, s = math.cos(b['yaw']), math.sin(b['yaw']); dx, dz = X - b['x'], Z - b['z']; u, v = np.abs(dx * c - dz * s), np.abs(dx * s + dz * c); no |= (u < b['hx'] + .02) & (v < b['hz'] + .02); wide |= (u < b['hx'] + .2) & (v < b['hz'] + .2)
        seen = np.zeros(X.shape, bool); Q = []
        for p in R.points:
            i, j = int(round((p['z'] - z0) / G)), int(round((p['x'] - x0) / G))
            if abs(p['y'] - y) < .02 and 0 <= i < X.shape[0] and 0 <= j < X.shape[1] and not wide[i, j]: seen[i, j] = True; Q.append((i, j))
        while Q:
            i, j = Q.pop()
            for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= a < X.shape[0] and 0 <= b < X.shape[1] and not seen[a, b] and not wide[a, b]: seen[a, b] = True; Q.append((a, b))
        for _ in range(4): seen[1:-1, 1:-1] |= seen[:-2, 1:-1] | seen[2:, 1:-1] | seen[1:-1, :-2] | seen[1:-1, 2:]
        seen &= ~no; gap = seen & ~contains_xy(fl, X, Z) & contains_xy(fl.convex_hull.buffer(-.02), X, Z); done = np.zeros(X.shape, bool)
        for i, j in zip(*np.nonzero(gap)):
            if done[i, j]: continue
            done[i, j] = True; Q = [(i, j)]; C = []
            while Q:
                a, b = Q.pop(); C.append((a, b))
                for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if 0 <= c < X.shape[0] and 0 <= d < X.shape[1] and gap[c, d] and not done[c, d]: done[c, d] = True; Q.append((c, d))
            C = np.array(C); a, b = C.min(0), C.max(0); w, h = (b[1] - a[1] + 1) * G, (b[0] - a[0] + 1) * G; edge = a[0] == 0 or a[1] == 0 or b[0] == X.shape[0] - 1 or b[1] == X.shape[1] - 1
            if len(C) >= 12 and min(w, h) > .06: out.append((y, x0 + (a[1] + b[1]) / 2 * G, z0 + (a[0] + b[0]) / 2 * G, w, h, len(C) * G * G, edge))
    return out
if __name__ == '__main__':
    ids = sys.argv[1:] or sorted(os.path.basename(p)[:-3] for p in glob.glob(HERE + '/rooms/*.py'))
    for n in ids:
        try: L = look(importlib.import_module('rooms.' + n).make())
        except Exception as e: print(n, 'NOT LOOKED AT:', type(e).__name__, str(e)[:120], flush=True); continue
        print(n, 'fine' if not L else '', flush=True)
        for y, x, z, w, h, a, e in L: print(f'   floor {y:.2f}: at x {x:.2f}, z {z:.2f}: {w:.2f} x {h:.2f} m, {a:.2f} m2' + (' (open to the outside)' if e else ''), flush=True)
