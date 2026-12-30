"""The body of a building in a few steps: tiers() picks the heights that miss the measured roofs least and gives [[from, to, outline, holes], ...]. For build.py and stuy.py."""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')]
from shapely.geometry import Polygon
from shapely.ops import unary_union
from tiers import snapper, clean
from sect import rings
def tiers(P, tol, mn, most=7, dear=90, snap=.9):   # the few heights that miss the measured roofs least (each one more has to save its worth in cubic metres), and what stands at each
    Q = sorted(((round(y, 1), p) for y, p in P), key=lambda q: -q[0]); up = None; lv = {}
    for y, p in Q:   # what is seen of each roof from above
        v = p if up is None else p.difference(up); up = p if up is None else up.union(p)
        if v.area > .5: lv[y] = lv.get(y, 0) + v.area
    if not lv: return []
    H = sorted(lv); A = [lv[h] for h in H]; n = len(H); dear += .09 * sum(A)
    def one(i, j):   # one height for the roofs i..j-1: their middle by area
        w = sum(A[i:j]); at = 0; m = i
        for m in range(i, j):
            at += A[m]
            if at >= w / 2: break
        return sum(a * abs(h - H[m]) for a, h in zip(A[i:j], H[i:j])), H[m]
    W = {(i, j): one(i, j) for i in range(n) for j in range(i + 1, n + 1)}; best = {(0, 0): (0, [])}
    for j in range(1, n + 1):
        for k in range(1, min(j, most) + 1):
            c = [(best[i, k - 1][0] + W[i, j][0], best[i, k - 1][1] + [(i, W[i, j][1])]) for i in range(k - 1, j) if (i, k - 1) in best]
            if c: best[j, k] = min(c, key=lambda q: q[0])
    cut = min((best[n, k][0] + dear * k, best[n, k][1]) for k in range(1, most + 1) if (n, k) in best)[1]; secs = []; last = 0
    for i, y in cut:
        u = unary_union([p.buffer(.15) for h, p in Q if h >= H[i]]).buffer(-.15)
        if u.area < mn: break
        secs.append([last, y, u]); last = y
    gs = [(a, b, u.buffer(tol * .6, join_style=2).buffer(-tol * 1.2, join_style=2).buffer(tol * .6, join_style=2).simplify(tol * .6)) for a, b, u in secs]
    rr = [(a, b, q) for a, b, u in gs for q in sorted(rings(u), key=lambda q: -q.area) if q.area > mn]
    if not rr: return []
    xs = [p[0] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]; zs = [p[1] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]
    sx, sz = (snapper(xs, snap), snapper(zs, snap)) if snap else (lambda v: v, lambda v: v); f = lambda r: [round(v, 1) for p in clean([(sx(a), sz(b)) for a, b in list(r.coords)[:-1]]) for v in p]; out = []
    for a, b, q in rr:
        e = f(q.exterior); h = [w for w in (f(i) for i in q.interiors if Polygon(i).area > 12) if len(w) >= 6]
        if len(e) >= 6: out.append([a, b, e] + ([h] if h else []))
    return out
