"""Gives the houses in our lists the shape the laser scan of 2017 measured (it is in the tiles now): the body on the street, what stands higher on it, and the lower wings and yards' ends that
stand on the ground beside or behind it. It rewrites the lines of villagerows.js, villageblocksdata.js, villageplain.js, villageplainwest.js and villagedata.js where they are: outline,
height, storeys, street sides, higher parts, and as a new last field the lower ones (js/city/landmarks/villageshapes.js builds them). Style, colour, address and shops stay. RUN IT AFTER rows.py, blocks.py, plain.py or build.py, or when the
tiles have changed; again and again does no harm:   python3 -B tools/landmarks/villages/shapes.py [--dry]
A line changes only if the new shape is clearly nearer to the measured roofs than the old: the share of the ground on which we are off by more than 1.6 m and 5.5 %."""
import json, os, re, sys, collections, numpy as np, shapely, shapely.geometry as sg
from shapely import affinity
H0 = os.path.dirname(os.path.abspath(__file__)); G0 = os.path.join(H0, '..', '..', '..'); sys.path[:0] = [os.path.join(H0, '..')]; from tile import bld
DRY = '--dry' in sys.argv; J = os.path.join(G0, 'js', 'city', 'landmarks', '')
ROWS, BLOCKS, LOFTS = 'fed greek ital neo queen ren ten'.split(), 'flat pre post new stab gar shop'.split(), 'iron gothic plain round beaux'.split()
B = bld(900, 3450, 2400); AT = {(round(float(q[1][0]), 1), round(float(q[1][1]), 1)): q for q in B}; PT = np.array([q[1] for q in B], float)
geoms = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]
grow = lambda g, d: g.buffer(d, join_style=2, mitre_limit=2)
def ring(g, s=.5, most=24):
    for d in (s, .8, 1.2, 1.8, 2.5):
        p = max(geoms(grow(grow(sg.Polygon(g.exterior).simplify(d), -.25), .25)) or [sg.Polygon(g.exterior)], key=lambda v: v.area)   # (without needles)
        p = sg.polygon.orient(sg.Polygon([(round(x, 1), round(z, 1)) for x, z in p.exterior.coords]).simplify(.12), 1); c = list(p.exterior.coords)[:-1]
        if len(c) <= most and p.is_valid: break
    return [round(float(v), 1) for q in c for v in q]
poly = lambda P: sg.Polygon(list(zip(P[::2], P[1::2]))).buffer(0)
def edge(P, i): n = len(P) // 2; j = (i + 1) % n; return np.array([P[i * 2], P[i * 2 + 1]]), np.array([P[j * 2], P[j * 2 + 1]])
def solid(g):   # no holes: a court is opened by cutting the body in two through its middle
    out = []
    for p in geoms(g):
        h = [sg.Polygon(r) for r in p.interiors if sg.Polygon(r).area > 14]
        if not h: out.append(sg.Polygon(p.exterior)); continue
        c = max(h, key=lambda a: a.area); m = p.minimum_rotated_rectangle.exterior.coords; a, b = np.array(m[0]), np.array(m[1]); d = np.array(m[2]) - b
        if np.hypot(*(b - a)) < np.hypot(*d): d = b - a
        d = d / np.hypot(*d) * 400; e = np.array([-d[1], d[0]]); o = np.array(c.centroid.coords[0]); q = sg.Polygon(p.exterior, [r.exterior.coords for r in h])
        for s in (1, -1): out += solid(q.intersection(sg.Polygon([o - d, o + d, o + d + e * s, o - d + e * s])))
    return out
def whole(p):   # (tile.py gives a roof with holes its rings: p.outer, p.holes; a hole that turns like the outside is a piece by itself)
    A = lambda r: float((r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1]).sum()); o = p.outer; g = shapely.make_valid(sg.Polygon(o))
    for h in getattr(p, 'holes', ()):
        if len(h) > 2: v = shapely.make_valid(sg.Polygon(h)); g = g.union(v) if A(h) * A(o) > 0 else g.difference(v)
    return shapely.union_all(geoms(g)) if geoms(g) else sg.Polygon()
def levels(q):
    L = [(float(y), whole(p)) for y, p in q[4] if len(p) > 2]; return [(y, g) for y, g in L if g.area > .5]
def field(parts, X, Z):   # height over each of the points
    h = np.zeros(len(X))
    for y, g in parts: m = shapely.contains_xy(g, X, Z); h[m] = np.maximum(h[m], y)
    return h
def shape(q, F, turn=0):   # turn: which of the levels makes the house on the street, the likeliest first
    L = levels(q); foot = shapely.union_all([grow(g, .05) for y, g in L]); tot = foot.area
    C = []
    for y, g in sorted(L, key=lambda a: a[0]):
        if C and y - C[-1][0][-1] < 1.3 and y - C[-1][0][0] < 2.6: C[-1][0].append(y); C[-1][1].append(g)
        else: C.append([[y], [g]])
    mean = sum(y * g.area for y, g in L) / max(1, sum(g.area for y, g in L)); best = []
    for ys, gs in C:
        a = sum(g.area for g in gs); y = sum(y * g.area for y, g in zip(ys, gs)) / a; u = grow(shapely.union_all(gs), 1.3); f = sum(sg.LineString([p, r]).intersection(u).length * (1 if not i else .5) for i, (p, r) in enumerate(F))
        s = (f / max(1, sum(np.hypot(*(r - p)) * (1 if not i else .5) for i, (p, r) in enumerate(F))) + .6 * a / tot) * (.35 if y < .45 * mean else 1) * (.2 if y < 3 else 1)
        if a > .06 * tot: best.append((s, y))
    if len(best) <= turn: return None
    h = sorted(best, reverse=True)[turn][1]; tol = max(1.6, .07 * h); W = grow(grow(shapely.union_all([grow(g, .05) for y, g in L if y > h - tol]), .7), -.7); W = grow(grow(W, -.9), .9).intersection(grow(foot, .1))
    body = sorted((p for p in solid(W) if p.area > 12), key=lambda p: -p.area)
    if not body: return None
    # the piece that has the main front goes first
    m = sg.LineString(F[0]); body.sort(key=lambda p: -(grow(p, 1.3).intersection(m).length + .01 * p.area ** .5)); main, rest = body[0], body[1:]; low = [[h, p] for p in rest]; taken = shapely.union_all(body); D = collections.defaultdict(list)
    for y, g in L:
        if 2.2 < y <= h - tol: D[next((k for k in D if abs(k - y) < 1.4), y)].append(g)
    for y, gs in sorted(D.items(), key=lambda a: -sum(g.area for g in a[1])):
        g = grow(shapely.union_all([grow(p, .05) for p in gs]), .7).intersection(grow(foot, .1)).difference(taken); g = grow(grow(g, -.7), .7)
        for p in solid(g):
            if p.area > 9: low.append([sum(yy * gg.area for yy, gg in L if gg in gs) / sum(gg.area for gg in gs), p]); taken = taken.union(p)
    up = []
    U = collections.defaultdict(list)
    for y, g in L:
        if y > h + max(1.6, .05 * h): U[next((k for k in U if abs(k - y) < 1.5), y)].append((y, g))
    for k, ys in U.items():
        a = sum(g.area for y, g in ys); y = sum(y * g.area for y, g in ys) / a; g = shapely.union_all([grow(g, .05) for yy, g in ys]); g = grow(grow(grow(g, .7), -1.4), .7)
        for p in geoms(g):
            p = sg.Polygon(p.exterior); on = p.intersection(grow(main, .4)).area
            if p.area > 9 and on > .6 * p.area: up.append([y, p.intersection(main) if p.intersection(main).geom_type == 'Polygon' else p])
            elif p.area > 9:   # (partly on one of the pieces that stand on the ground, or on open ground: that part from the ground up, the rest on the roof)
                a, b = p.intersection(main), p.difference(grow(main, .05)); up += [[y, v] for v in geoms(a) if v.area > 9]; low += [[y, sg.Polygon(v.exterior)] for v in geoms(grow(grow(b, -.4), .4)) if v.area > 9]
    full, have = [], sg.Polygon()   # of two on the same ground the higher one stands
    for y, p in sorted(low, key=lambda a: -a[0]):
        full += [[y, sg.Polygon(v.exterior)] for v in geoms(grow(grow(p.difference(have), -.4), .4)) if v.area > 9]; have = have.union(p)
    low = full; low.sort(key=lambda a: -a[1].area); up.sort(key=lambda a: -a[1].area); return h, main, low[:9], up[:8]
def fronts(P, F, reach=1.6):   # which sides of the new outline are the old street sides (or stand up to so far behind them)
    n = len(P) // 2; out = {}
    for i in range(n):
        a, b = edge(P, i); l = np.hypot(*(b - a))
        if l < 1.6: continue
        for j, (p, r) in enumerate(F):
            m = np.hypot(*(r - p)); d = (r - p) / m; e = (b - a) / l
            if abs(d @ e) < .97 or reach > 2 and d @ e < 0: continue
            o = abs(d[0] * ((a + b) / 2 - p)[1] - d[1] * ((a + b) / 2 - p)[0]); s = sorted(((a - p) @ d, (b - p) @ d)); lap = min(s[1], m) - max(s[0], 0)
            if o < reach and lap > .6 * l: out[i] = (j, l); break
    return out
def wing(y, P, F, kind, main):   # [height, outline] of a lower part; with a wall on the street also [its sides there], [windows of each], storeys, 1 if it stands back: it is drawn like a house of its own then
    E = {i: v for i, v in fronts(P, F).items() if v[1] > 2.6}; r = [round(y, 1), P]
    if E and y > 3.2:
        S = sorted(E, key=lambda i: (E[i][0], -E[i][1])); fh = {'row': 3.1, 'block': 3.1, 'loft': 4, 'iron': 4.2}[kind]; r += [S, [max(1, round(E[i][1] / 2.3)) for i in S], max(1, round((y - 1) / fh))]
    elif kind == 'block' and y > max(12, main + 4) and poly(P).area > 90:   # a tower standing back behind a low front: windows all round
        S = [i for i in range(len(P) // 2) if np.hypot(*(edge(P, i)[1] - edge(P, i)[0])) > 3]; r += [S, [2] * len(S), max(1, round((y - 1) / 3.1)), 1]
    return r
st = collections.Counter(); before, after, area = 0., 0., 0.
FILES = 'villagerows', 'villageblocksdata', 'villageplain', 'villageplainwest', 'villagedata'
TWICE = collections.Counter((float(a), float(b)) for f in FILES for a, b in re.findall(r'^\s*\[?\["(?:[^"\\]|\\.)*",(-?[\d.]+),(-?[\d.]+),\[', open(J + f + '.js').read(), re.M))
def half(r, q, kind):   # two or more row houses of ours in one of the City's: each keeps its height and its front; where the measured roofs lie far below it (the yard, a kitchen wing), its outline is cut back to them
    if kind != 'row' or len(r) > 13: st[kind + ": half of one of the City's"] += 1; return r
    P = poly(r[3]); F = [edge(r[3], i) for i in r[12][:1] + r[12][1::2]]; L = levels(q); high = shapely.union_all([grow(g, .3) for y, g in L if y > .72 * r[4]]) if L else sg.Polygon(); foot = shapely.union_all([grow(g, .3) for y, g in L])
    g = grow(grow(P.intersection(high), -.8), .8).intersection(P); g = max(geoms(g), key=lambda v: v.area, default=None)
    if g is None or not .3 * P.area < g.area < .9 * P.area: st["row: half of one of the City's"] += 1; return r
    R = ring(sg.Polygon(g.exterior), .4, 16); E = fronts(R, F); had = np.hypot(*(F[0][1] - F[0][0])); own = [i for i in E if E[i][0] == 0 and E[i][1] > .85 * had]
    if not own: st["row: half of one of the City's"] += 1; return r
    low = []
    for y, p in sorted(((y, p) for y, p in L if 2.2 < y <= .72 * r[4]), key=lambda a: -a[1].area):
        for v in geoms(grow(grow(p.intersection(P).difference(poly(R)), -.5), .5)):
            if v.area > 9: low.append(wing(y, ring(sg.Polygon(v.exterior), .4, 14), F, kind, r[4]))
    r = json.loads(json.dumps(r)); r[3] = R; w = {j: r[12][2 * j] for j in range(1, len(F))}; r[12] = [own[0]]
    for i in E:
        if i != own[0] and E[i][0]: r[12] += [i, max(1, round(w[E[i][0]] * E[i][1] / max(1., float(np.hypot(*(F[E[i][0]][1] - F[E[i][0]][0]))))))]
    r[13:] = [low[:4], []]; st['row: half, cut back to its roof'] += 1; return r
def redo(r):
    global before, after, area
    k = r[6] if len(r) > 6 else None; kind = 'row' if k in ROWS and len(r) > 12 else 'block' if k in BLOCKS and len(r) > 11 else 'loft' if k in LOFTS else 'iron' if isinstance(r[5], int) else None
    if not kind: return r
    q = AT.get((round(r[1], 1), round(r[2], 1)))
    if q is None:
        d = np.hypot(PT[:, 0] - r[1], PT[:, 1] - r[2]); i = int(d.argmin()); q = B[i] if d[i] < .4 else None
    if q is None: st[kind + ': not in the tiles'] += 1; return r
    if TWICE[round(r[1], 1), round(r[2], 1)] > 1: return half(r, q, kind)
    S = r[12][:1] + r[12][1::2] if kind == 'row' else r[8][::2] if kind == 'iron' else r[8]; P = r[3]; F = [edge(P, i) for i in S]
    if kind in ('block', 'loft'): F.sort(key=lambda e: -np.hypot(*(e[1] - e[0])))   # (the longest is the main one)
    ix = {'row': 13, 'block': 12, 'loft': 11, 'iron': 10}[kind]; lows = r[ix] if len(r) > ix else []; ups = (r[14] if len(r) > 14 else []) if kind == 'row' else r[9] if kind in ('block', 'loft') else (r[11] if len(r) > 11 else [])
    L = levels(q)
    if not L: return r
    foot = shapely.union_all([grow(g, .05) for y, g in L] + [poly(P)]); x0, z0, x1, z1 = foot.bounds; X, Z = map(np.ravel, np.meshgrid(np.arange(x0 + .4, x1, .8), np.arange(z0 + .4, z1, .8))); m = shapely.contains_xy(foot, X, Z); X, Z = X[m], Z[m]
    T = field(L, X, Z); T[T < 2.2] = 0; off = lambda A: float((np.abs(field(A, X, Z) - T) > np.maximum(1.6, .055 * T)).mean()) if len(X) else 0
    o = off([(r[4], poly(P))] + [(w[0], poly(w[1])) for w in lows] + [(y, poly(p)) for y, p in ups]); before += o * foot.area; area += foot.area; had = float(np.hypot(*(F[0][1] - F[0][0]))); best = None; lost = False
    for turn, reach in ((0, 1.6), (1, 1.6), (2, 1.6), (3, 1.6), (0, 7), (1, 7)):
        N = shape(q, F, turn)
        if N is None: continue
        h, main, low, up = N; R = ring(main, .5, 24); E = fronts(R, F, reach); own = max((E[i][1] for i in E if E[i][0] == 0), default=0)
        if own < .55 * had and own < 8 or own < 3 or h < 3: lost = True; continue
        low = [wing(y, ring(p, .5, 14), F, kind, h) for y, p in low]; up = [[round(y, 1), ring(p, .5, 14)] for y, p in up]; n = off([(h, poly(R))] + [(w[0], poly(w[1])) for w in low] + [(y, poly(p)) for y, p in up])
        if h < .55 * r[4] and any(y > .75 * r[4] and poly(p).area > .3 * foot.area for y, p in up + [w[:2] for w in low]): n += .5   # (a porch or a shop before the house is not the house)
        if best is None or n < best[0] - .1: best = n, h, R, E, own, low, up
    if best is None: after += o * foot.area; st[kind + (': its front would go' if lost else ': no shape')] += 1; print('  left:', r[0], r[1], r[2], 'off %.2f' % o) if o > .3 else None; return r
    n, h, R, E, own, low, up = best; n -= .5 * (n > .5)
    if n > o - .04: after += o * foot.area; st[kind + ': good as it is'] += 1; return r
    after += n * foot.area; st[kind + ': new shape'] += 1; r = json.loads(json.dumps(r)); r[3] = R; H = r[4]; sides = sorted(E, key=lambda i: (E[i][0], -E[i][1])); n0 = r[8] if kind == 'row' else r[5] if kind == 'iron' else r[7]
    keep = abs(h - H) < .7 or kind == 'row' and r[11] & 34 and abs(h - H) < 3
    if not keep:
        r[4] = round(h, 1); g = 4.2 if n0 > 1 else 0; f = (H - g - 1) / max(1, n0 - 1); f = min(4.6 if kind in ('loft', 'iron') else 3.6, max(2.8, f)); s = n0 if abs((h - H) / f) < .5 else max(1 if h < 5.6 else 2, 1 + round((h - g - 1) / f)) if h >= 5.6 else 1
        if kind == 'row': r[8] = max(s, 2 if r[11] & 1 else 1); r[11] &= ~4 if r[8] < 3 else 63
        elif kind == 'iron': r[5] = max(2, s)
        else: r[7] = s
    if kind == 'row':
        w = {0: r[7]}; w.update({j: r[12][2 * j] for j in range(1, len(S))}); r[7] = max(1, round(w[0] * own / had)) if abs(own / had - 1) > .12 else w[0]; r[10] = min(r[10], r[7] - 1) if isinstance(r[10], int) else r[10]; r[12] = [sides[0]]
        for i in sides[1:6]: j, l = E[i]; r[12] += [i, max(1, round(w[j] * l / max(1., float(np.hypot(*(F[j][1] - F[j][0]))))))]
        r[13:] = [low, up]
    elif kind == 'iron': w = r[8][1::2]; r[8] = [v for i in sides if E[i][1] > 2.4 for v in (i, max(1, round(w[E[i][0]] * E[i][1] / max(1., float(np.hypot(*(F[E[i][0]][1] - F[E[i][0]][0])))))))]; r[9] = []; r[10:] = [low, up]
    else: r[8] = sides; r[9] = up; r[ix:] = [low] if kind == 'block' else []; r += [0, low] if kind == 'loft' and len(r) == 10 else [low] if kind == 'loft' else []
    return r
for f in FILES:
    out, live = [], f != 'villagedata'
    for l in open(J + f + '.js').read().split('\n'):
        if f == 'villagedata': live = True if 'V.IRON = [' in l else live
        m = re.match(r'^(\s*)(\[?)(\["(?:[^"\\]|\\.)*",-?[\d.]+,-?[\d.]+,\[.*)$', l) if live else None
        if m:
            t = m[3]; d = 0; i = 0; ins = False
            while i < len(t):   # the end of this line's own list
                c = t[i]
                if c == '\\' and ins: i += 2; continue
                if c == '"': ins = not ins
                elif not ins: d += (c == '[') - (c == ']')
                i += 1
                if d == 0: break
            r = json.loads(t[:i]); s = redo(r)
            if s is not r: l = m[1] + m[2] + json.dumps(s, separators=(',', ':'), ensure_ascii=False) + t[i:]
        out.append(l)
    if not DRY: open(J + f + '.js', 'w').write('\n'.join(out))
print(dict(st)); print('off by more than 1.6 m and 5.5 %%: %.1f %% of their ground before, %.1f %% after' % (100 * before / area, 100 * after / area))
