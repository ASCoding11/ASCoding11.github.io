# The outlines of the buildings villagesleft.js makes by hand (left.json: name, building point) as js/city/landmarks/villagesleftdata.js:
# name: [x, z, outline, points in the street before each front, height, what stands higher [y, outline], what stands lower [y, outline]]. python3 -B tools/landmarks/villages/left.py
import json, math, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); sys.path[:0] = ['tools/landmarks']
import numpy as np, shapely, shapely.geometry as sg
from tile import bld
W = json.load(open('tools/landmarks/villages/left.json')); B = bld(900, 3450, 2300)
R = json.load(open('assets/city/roads.json')); N = np.array(R['N']).reshape(-1, 4) / 10; L = []
for q in R['E']:
    a, b = N[q[0]], N[q[1]]
    if isinstance(q[2], int) and 0 <= q[2] < len(R['names']): L.append((R['names'][q[2]], sg.LineString([a[:2], b[:2]])))
T = shapely.STRtree([l[1] for l in L]); big = lambda g: max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
F = [shapely.union_all([sg.Polygon(p).buffer(0) for y, p in q[4] if len(p) > 2]) for q in B]; TB = shapely.STRtree(F)
def ring(g, t=.5): return [float(round(v, 1)) for p in list(sg.polygon.orient(big(g).simplify(t), 1).exterior.coords)[:-1] for v in p]
def join(l): return shapely.union_all([p.buffer(.06) for y, p in l]).buffer(-.05)
def fronts(P, i):
    P = np.array(P).reshape(-1, 2); S = []
    for j in range(len(P)):
        a, b = P[j], P[(j + 1) % len(P)]; l = math.dist(a, b)
        if l < 3: continue
        n = np.array([(b - a)[1], -(b - a)[0]]) / l; m = (a + b) / 2
        for d in range(3, 25, 2):
            pt = sg.Point(m + n * d)
            if any(F[k].contains(pt) for k in TB.query(pt) if k != i): break
            h = [k for k in T.query(pt.buffer(2.5)) if L[k][1].distance(pt) < 2.5]
            if h: S.append((l, *[float(round(v, 1)) for v in m + n * 1.2], L[h[0]][0])); break
    return S
O = []
J = 'js/city/landmarks/villagesleft'; KEEP = set(re.findall(r"church\('(\w+)'", open(J + '.js').read())) | {'jones16', 'fifth2', 'carmineBaths'}; OLD = {m[0]: json.loads(m[1]) for m in re.findall(r'^\s*"?(\w+)"?: ?(\[.*\]),?$', open(J + 'data.js').read(), re.M)}
shapes = {'__file__': os.path.abspath('tools/landmarks/villages/shapes.py'), '__name__': 'shapes'}; argv, sys.argv = sys.argv, ['shapes', '--dry']; exec(compile(open('tools/landmarks/villages/shapes.py').read().split('for f in FILES:\n')[0], 'shapes.py', 'exec'), shapes); sys.argv = argv
for k, (x, z, *own) in W.items():   # (two more numbers: a point before its front, where the road data has no street, as in the bend of Commerce Street)
    i = min(range(len(B)), key=lambda j: abs(B[j][1][0] - x) + abs(B[j][1][1] - z)); Q = [(float(y), sg.Polygon(p).buffer(0)) for y, p in B[i][4] if len(p) > 2]
    lv = {}
    for y, p in Q: lv[round(y)] = lv.get(round(y), 0) + p.area
    H = max(lv, key=lv.get); hi = [q for q in Q if q[0] >= H - 2.5]; P = ring(join(hi)); A = ring(join(Q)); f, g = fronts(P, i), fronts(A, i); low = [q for q in Q if q[0] < H - 2.5 and q[1].area > 25]
    # a lower part that stands in front of the higher one on a street: then the whole outline is the building, or that part would hide the front
    if any(t[0] > 4 and not any(math.dist(t[1:3], s[1:3]) < 3 for s in f) for t in g): P, f, low = A, g, []
    if own: f = [(9, own[0], own[1], 'by hand')]
    if k not in KEEP and not own and f and shapes['levels'](B[i]):   # the shape shapes.py finds, where it is clearly nearer to the measured roofs than one outline with things on it
        G = shapes; pts = sorted(f, key=lambda s: -s[0]); F1 = [G['edge'](P, min(range(len(P) // 2), key=lambda j: math.dist(sum(G['edge'](P, j)) / 2, s[1:3]))) for s in pts]; best = None
        X, Z = map(np.ravel, np.meshgrid(np.arange(*F[i].bounds[::2], .8), np.arange(*F[i].bounds[1::2], .8))); m = shapely.contains_xy(F[i], X, Z); X, Z = X[m], Z[m]; T1 = G['field'](G['levels'](B[i]), X, Z)
        off = lambda A: float((np.abs(G['field'](A, X, Z) - T1) > np.maximum(2, .12 * T1)).mean()); was = off([(H, G['poly'](P))] + [(y, p) for y, p in Q if y > H + 2.5 and p.area > 25] + [(y, p) for y, p in low])
        for turn in range(4):
            N = G['shape'](B[i], F1, turn)
            if not N: continue
            h1, main, lo, hi1 = N; R1 = ring(main); f1 = fronts(R1, i)
            if h1 > .5 * H and f1 and max(s[0] for s in f1) > .6 * pts[0][0] and (best is None or off([(h1, main)] + lo + hi1) < best[0] - .08): best = off([(h1, main)] + lo + hi1), h1, R1, f1, lo, hi1
        if best and best[0] < was - .1:
            print('  measured shape: %.2f -> %.2f' % (was, best[0]), end=' '); f1 = sorted(best[3], key=lambda s: -s[0]); O.append([k, [x, z, best[2], [[s[1], s[2]] for s in f1], round(best[1], 1), [[round(y, 1), ring(p)] for y, p in best[5]], [[round(y, 1), ring(p)] for y, p in best[4]]]]); print(k, H, '->', best[1], len(best[4]), len(best[5])); continue
    f.sort(key=lambda s: -s[0]); up = [[round(y, 1), ring(p)] for y, p in Q if y > H + 2.5 and p.area > 25]
    O.append([k, [x, z, P, [[s[1], s[2]] for s in f], H, up, [[round(y, 1), ring(p)] for y, p in low]]]); print(k, H, ' '.join(f'{s[3]} {s[0]:.0f}' for s in f), 'up', [u[0] for u in up], 'low', [round(q[0]) for q in low])
# (the churches keep the outlines and heights their fronts, gables and towers were drawn to: the measured shape cuts a pitched roof into steps; one house comes out wrong)
O = [[k, OLD[k] if k in KEEP and k in OLD else v] for k, v in O]
# the fronts stay the ones (and in the order) the drawings of villagesleft.js count on; new ones follow after them
def side(P, x, z):
    A = 0 if sum(P[i] * P[(i + 3) % len(P)] - P[(i + 2) % len(P)] * P[i + 1] for i in range(0, len(P), 2)) > 0 else 1; best = None
    for i in range(0, len(P), 2):
        ax, az, bx, bz = P[i], P[i + 1], P[(i + 2) % len(P)], P[(i + 3) % len(P)]; l = math.hypot(bx - ax, bz - az)
        if l < 2.5: continue
        t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l)); d = math.hypot(ax + t * (bx - ax) - x, az + t * (bz - az) - z)
        if best is None or d < best[0]: best = (d, i)
    return best
for k, v in O:
    if k not in OLD or k in KEEP: continue
    seen, f = set(), []
    for x, z in OLD[k][3] + v[3]:
        b = side(v[2], x, z)
        if b and b[1] not in seen and (b[0] < 3 or [x, z] in v[3]):
            i = b[1]; P = v[2]; ax, az, bx, bz = P[i], P[i + 1], P[(i + 2) % len(P)], P[(i + 3) % len(P)]; seen.add(i); f.append([x, z])
    v[3] = f
open('js/city/landmarks/villagesleftdata.js', 'w').write("// made by tools/landmarks/villages/left.py from left.json and the City's building outlines: name: [x, z, outline, a point before each front, height, higher parts, lower parts]\n(function () {\n  'use strict';\n  RP.Villages.LEFT = {\n" + ',\n'.join('    ' + k + ': ' + json.dumps(v, separators=(',', ':')) for k, v in O) + '\n  };\n})();\n')
