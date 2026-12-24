"""The body of one of the City's houses (assets/city, measured by the laser scan of 2017) for our lists of plain houses: how high the wall on the street is, and the setbacks and wings behind it.
Used by chelsea-lofts.py and chelsea-soho.py."""
import numpy as np, shapely, shapely.geometry as sg
big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
tidy = lambda g, e=.7: g.buffer(.06, join_style=2).buffer(-e - .06, join_style=2).buffer(e, join_style=2).simplify(.45)   # without slivers, nor the seams between two roofs
def plainer(q, n):   # an outline with too many corners: fewer, rather than none
    for e in (0, .8, 1.3, 2):
        g = big(q.simplify(e).buffer(0)) if e else q
        if len(g.exterior.coords) <= n: return g
    return q
def roofs(b): return [(float(y), sg.Polygon(p).buffer(0)) for y, p in b[4] if len(p) > 2]   # b: a house as tile.bld gives it
def front(house, U, street, least=4.5):   # how high the wall on the street is, and the outline of the house as high as that: the roof 2 m behind each street side, the longest say wins. What is lower behind it are the wings of steps()
    Q = np.array(sg.polygon.orient(big(U).simplify(.5), 1).exterior.coords)[:-1]; R = roofs(house); say = []
    for j in range(len(Q)):
        a, b = Q[j], Q[(j + 1) % len(Q)]; l = float(np.hypot(*(b - a))); n = np.array([(b - a)[1], -(b - a)[0]]) / max(l, .1)
        if l > least and street((a + b) / 2, n):
            for t in np.arange(1.5, l - 1, 2.):
                p = sg.Point(a + (b - a) / l * t - n * 2); y = max((y for y, q in R if q.contains(p)), default=None)
                if y: say.append(y)
    whole = big(U).simplify(.5); low = min((y for y, q in R if q.area > .25 * U.area), default=float(house[6][0]))
    if not say: return low, whole
    c = max(say, key=lambda y: (sum(abs(v - y) < 1.6 for v in say), y)); h = float(np.median([v for v in say if abs(v - c) < 1.6])); g = big(tidy(shapely.union_all([q for y, q in R if y > h - 1.8])))
    return (h, g) if g.area > max(45, .25 * U.area) else (low, whole)
def steps(house, h, body, least=18):   # [top, outline, foot]: the setbacks one on the other, then the lower wings and yards from the ground up
    R = roofs(house); out = []; lv = []; ring = lambda g: [round(float(v), 1) for p in list(sg.polygon.orient(g, 1).exterior.coords)[:-1] for v in p]; at = h
    for y in sorted({round(y, 1) for y, q in R if y > h + 1.8 and q.area > 9}):
        if lv and y - lv[-1][-1] < 1.8: lv[-1].append(y)
        else: lv.append([y])
    for c in lv:
        g = tidy(shapely.union_all([q for y, q in R if y > c[0] - .06]), .5)
        w = [(y, q.area) for y, q in R if c[0] - .06 <= y <= c[-1] + .06]; y = sum(a * b for a, b in w) / sum(b for a, b in w); some = False
        for q in getattr(g, 'geoms', [g]):
            q = plainer(q, 25)
            if q.area > 11 and len(q.exterior.coords) < 26: out.append([round(y, 1), ring(q), round(at, 1)]); some = True
        if some: at = y
    out = sorted(out, key=lambda t: -sg.Polygon(np.array(t[1]).reshape(-1, 2)).area)[:7]; rest = shapely.union_all([q for y, q in R]).difference(body.buffer(.3, join_style=2)); low = []
    for q in getattr(tidy(rest, .9), 'geoms', [tidy(rest, .9)]):
        q = plainer(q, 26)
        if q.area < least or len(q.exterior.coords) > 26: continue
        w = [(y, q.intersection(p).area) for y, p in R]; w = [(y, a) for y, a in w if a > .5]; c = max(w, key=lambda t: t[1])[0]; m = [(y, a) for y, a in w if abs(y - c) < 2.5]; y = sum(y * a for y, a in m) / sum(a for y, a in m)
        if y > 2: low.append([round(y, 1), ring(q), 0])
    return out + sorted(low, key=lambda t: -t[0])[:4]
