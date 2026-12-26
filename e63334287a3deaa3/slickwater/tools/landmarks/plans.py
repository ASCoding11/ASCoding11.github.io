#!/usr/bin/env python3
"""True massing for the landmarks: a building's outline at every height, small enough to paste into a file of js/city/landmarks/.
   python3 -B plans.py who x z                  which building stands at a place (and its neighbours within 40 m)
   python3 -B plans.py id x z [id x z ...] [-t tolerance] [-s least step]     a line for each:  id: { c: [x, z], l: [[y0, y1, [outline], [court]...]...] }
   Points are decimetres from c, the building's middle as RP.City.cut wants it. js/city/landmarks/fidi.js (mass) builds walls and roofs from it."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tile import load, ring
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
T = {}
def all_in(tx, tz):
    if (tx, tz) in T: return T[tx, tz]
    try: t = load(tx, tz)
    except FileNotFoundError: T[tx, tz] = []; return []
    ox, oz = tx * 256 + 128, tz * 256 + 128; at = ry = rv = ri = 0; R = []; I = t['rI'].reshape(-1)
    for b in range(len(t['bI'])):
        nw, nr = t['bC'][b][0], t['bC'][b][1]; W = t['wX'][at:at + nw] / 64. + [ox, oz, ox, oz]; at += nw; ys = t['rY'].reshape(-1)[ry:ry + nr] / 64.; roofs = []
        for k in range(nr): n, m = t['rC'][ry + k]; roofs.append((float(ys[k]), ring(t['rX'][rv:rv + n] / 64. + [ox, oz], I[ri:ri + m]))); rv += n; ri += m
        ry += nr
        if nw: R.append(dict(k=(tx, tz, b), c=t['bX'][b] / 64. + [ox, oz], top=t['bH'][b][1] / 64., style=int(t['bI'][b][0]), roofs=roofs))
    for q in R:
        P = [Polygon(p).buffer(0) for y, p in q['roofs'] if len(p) > 2]; q['g'] = unary_union([p.buffer(.12) for p in P]).buffer(-.12) if P else Point(0, 0)
    T[tx, tz] = R; return R
def near(x, z, r):
    R = [q for tx in range(int((x - r) // 256), int((x + r) // 256) + 1) for tz in range(int((z - r) // 256), int((z + r) // 256) + 1) for q in all_in(tx, tz)]
    p = Point(x, z); return sorted([(q['g'].distance(p), i, q) for i, q in enumerate(R) if q['g'].distance(p) <= r], key=lambda a: (a[0], a[1]))
def rings(g): return [q for q in ([g] if g.geom_type == 'Polygon' else getattr(g, 'geoms', [])) if q.geom_type == 'Polygon']
def plan(q, tol, step, least=14):
    P = [(y, Polygon(p).buffer(0)) for y, p in q['roofs'] if len(p) > 2]; lv = sorted({round(y, 1) for y, _ in P}); out = []; last = 0
    for i, y in enumerate(lv):
        if y - last < step and i < len(lv) - 1: continue
        u = unary_union([p.buffer(.15) for h, p in P if h > last + min(step, y - last) * .5]).buffer(-.15)
        if out and u.symmetric_difference(out[-1][2]).area < .04 * out[-1][2].area: out[-1][1] = y
        else: out.append([last, y, u])
        last = y
    return [(a, b, [r for r in rings(u.simplify(tol)) if r.area > least]) for a, b, u in out]
if __name__ == '__main__':
    a = sys.argv[1:]; tol, step = 0.6, 3.0
    if '-t' in a: i = a.index('-t'); tol = float(a[i + 1]); del a[i:i + 2]
    if '-s' in a: i = a.index('-s'); step = float(a[i + 1]); del a[i:i + 2]
    if a[0] == 'who':
        for d, _, q in near(float(a[1]), float(a[2]), 40)[:10]: b = q['g'].bounds; print('%5.1f m  c %.1f, %.1f  top %.1f  %d m2  style %d  box %.0f %.0f .. %.0f %.0f  %s' % (d, *q['c'], q['top'], q['g'].area, q['style'], *b, q['k']))
    else:
        for i in range(0, len(a), 3):
            q = near(float(a[i + 1]), float(a[i + 2]), 40)[0][2]; c = q['c']; f = lambda r: '[' + ','.join('%d,%d' % (round((x - c[0]) * 10), round((z - c[1]) * 10)) for x, z in list(r.coords)[:-1]) + ']'
            L = [[y0, y1, f(r.exterior)] + [f(h) for h in r.interiors if Polygon(h).area > 12] for y0, y1, R in plan(q, tol, step) for r in R]
            print('%s: { c: [%.1f, %.1f], l: [%s] },' % (a[i], c[0], c[1], ', '.join('[%.1f, %.1f, %s]' % (l[0], l[1], ', '.join(l[2:])) for l in L)))
