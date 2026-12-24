"""How far our own houses in the Villages and SoHo are from the City's model of the same house (which has the shape the laser scan measured), worst first. Quicker than tools/photos/compare.py: no scan needed.
    OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js   then   python3 -B tools/landmarks/villages/off.py /tmp/heights [x0 z0 x1 z1] [how many]
Off: the share of the ground on which the roofs differ by more than 2.2 m and 6 %. A thing built after 2017, a pitched roof or a spire is right to differ."""
import sys, os, gzip, json, collections, numpy as np, shapely, shapely.geometry as sg
from scipy.spatial import cKDTree
H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H0, '..')]; from tile import bld
def whole(p): g = sg.Polygon(p); return g if g.is_valid else min((g.buffer(0), shapely.make_valid(g).buffer(0)), key=lambda v: abs(v.area - g.area))   # (roofs round a court)
a = [float(v) for v in sys.argv[2:]]; x0, z0, x1, z1 = a[:4] if len(a) > 3 else (-900, 2456, 2650, 4480); many = int(a[-1]) if len(a) in (1, 5) else 60
W, H = 4400, 8500; raw = np.frombuffer(gzip.open(sys.argv[1] + '.bin').read(), np.uint16); LT = raw[:W * H].reshape(H, W) / 50.; LN = json.load(open(sys.argv[1] + '.json'))
C = [(c[0], c[1], c[2] if len(c) > 2 else 2, o[0]) for o in LN for c in o[3]]; K = cKDTree([c[:2] for c in C]); out = []; n = collections.Counter(); bad = collections.Counter()
for q in bld((x0 + x1) / 2, (z0 + z1) / 2, max(x1 - x0, z1 - z0) * .75):
    x, z = map(float, q[1])
    if not (x0 <= x < x1 and z0 <= z < z1): continue
    hit = [C[k] for k in K.query_ball_point((x, z), 60) if np.hypot(C[k][0] - x, C[k][1] - z) < C[k][2]]
    if not hit: continue
    L = [(float(y), whole(p)) for y, p in q[4] if len(p) > 2]; U = shapely.union_all([g for y, g in L]).buffer(-.7)
    if U.area < 8: continue
    b = U.bounds; X, Z = map(np.ravel, np.meshgrid(np.arange(np.floor(b[0]), b[2]) + .5, np.arange(np.floor(b[1]), b[3]) + .5)); m = shapely.contains_xy(U, X, Z); X, Z = X[m], Z[m]
    if len(X) < 8: continue
    T = np.zeros(len(X))
    for y, g in L: i = shapely.contains_xy(g, X, Z); T[i] = np.maximum(T[i], y)
    O = LT[(Z + 1300).astype(int), (X + 1500).astype(int)]; d = O - T; w = np.abs(d) > np.maximum(2.2, .06 * T); k = hit[0][3].rstrip('0123456789'); n[k] += len(X); bad[k] += int(w.sum())
    if w.mean() > .2: out.append((float(np.abs(d[w]).sum()), hit[0][3], x, z, w.mean(), len(X), float(np.median(O)), float(np.median(T)), float(np.median(d[w]))))
out.sort(reverse=True)
for o in out[:many]: print('%-18s %7.1f,%-7.1f %3d %% of %5d m2   ours %5.1f, theirs %5.1f; where off: %+.1f' % (o[1], o[2], o[3], 100 * o[4], o[5], o[6], o[7], o[8]))
print(len(out), 'houses off on more than a fifth of their ground; all of it %.1f %%' % (100 * sum(bad.values()) / sum(n.values()))); print(', '.join('%s %d %%' % (k, 100 * bad[k] / v) for k, v in n.most_common(14)))
