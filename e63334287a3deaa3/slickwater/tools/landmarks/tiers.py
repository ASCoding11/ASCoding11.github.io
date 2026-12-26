#!/usr/bin/env python3
"""Outlines for a landmark, ready to paste or load: the City's shape of a building as a few clean tiers.
   python3 -B tiers.py <list.json> <out.js>      list.json: { "id": { "at": [[x, z], ...], "tol": 1.0, "step": 6, "min": 25, "same": 0.04 }, ... }
   writes RP.Landmarks.D.<id> = [[y0, y1, [x, z, x, z ...], [holes]] ...]: what stands between y0 and y1, metres (js/city/landmarks/mideast.js draws them with stack()).
   'at' is the middle of each building as sect.py prints it (or a point near it); corners nearly in line are put in line, steps lower than 'step' are joined."""
import sys, os, json, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from tile import bld
from sect import rings
from shapely.geometry import Polygon
from shapely.ops import unary_union

def snapper(vals, w):
    v = sorted(vals); g = [[v[0]]]
    for a in v[1:]:
        if a - g[-1][0] <= w: g[-1].append(a)
        else: g.append([a])
    m = {}
    for q in g:
        c = float(np.median(q))
        for a in q: m[a] = c
    return lambda a: m[a]

def clean(P):   # drop repeated corners and corners on a straight line
    ch = True
    while ch and len(P) > 3:
        ch = False
        for i in range(len(P)):
            a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]; l = np.hypot(c[0] - a[0], c[1] - a[1]) or 1e-6
            if np.hypot(b[0] - a[0], b[1] - a[1]) < .3 or abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < .15: P = P[:i] + P[i + 1:]; ch = True; break
    return P

def tiers(o):
    tol, step, mn, same = o.get('tol', 1.0), o.get('step', 6), o.get('min', 25), o.get('same', .04); out = []
    for x, z in o['at']:
        d, c, W, Y, roofs, bi, bh, k = bld(x, z, 40)[0]; P = [(y, Polygon(p).buffer(0)) for y, p in roofs if len(p) > 2]
        lv = sorted({round(y, 1) for y, _ in P}); last = 0; secs = []
        for y in lv:
            if y - last < step and last and y != lv[-1]: continue
            u = unary_union([p.buffer(.15) for h, p in P if h > last + min(step * .5, (y - last) * .5)]).buffer(-.15)
            if u.area < mn: break
            if secs and abs(secs[-1][2].area - u.area) < same * u.area: secs[-1][1] = y
            else: secs.append([last, y, u])
            last = y
        gs = [(a, b, u.buffer(tol * .6, join_style=2).buffer(-tol * 1.2, join_style=2).buffer(tol * .6, join_style=2).simplify(tol * .6)) for a, b, u in secs]
        rr = [(a, b, q) for a, b, u in gs for q in rings(u) if q.area > mn]
        xs = [p[0] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]; zs = [p[1] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]
        sx, sz = snapper(xs, o.get('snap', .9)), snapper(zs, o.get('snap', .9)); f = lambda r: [round(v, 1) for p in clean([(sx(a), sz(b)) for a, b in list(r.coords)[:-1]]) for v in p]
        for a, b, q in rr:
            e = f(q.exterior)
            if len(e) < 6: continue
            h = [f(r) for r in q.interiors if Polygon(r).area > mn]; out.append([round(a, 1), round(b, 1), e] + ([h] if h else []))
    return out

if __name__ == '__main__':
    L = json.load(open(sys.argv[1])); t = ["/* Outlines of the buildings in mideast*.js, from the City's 3D model: made by tools/landmarks/tiers.py, don't edit. [from, to, outline, holes] in metres. */\n(function () {\n  'use strict'; var D = RP.Landmarks.D = RP.Landmarks.D || {};"]
    for i, o in L.items():
        T = tiers(o); t.append('  D.%s = %s;' % (i, json.dumps(T, separators=(',', ':')).replace('.0,', ',').replace('.0]', ']'))); print(i, len(T), 'tiers', sum(len(q[2]) // 2 for q in T), 'corners, to', max(q[1] for q in T))
    open(sys.argv[2], 'w').write('\n'.join(t) + '\n})();\n')
