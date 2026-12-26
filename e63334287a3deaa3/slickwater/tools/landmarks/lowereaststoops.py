"""Which old houses have a stoop, how high and where, whether they stand back behind a yard, and whether there is an area below the sidewalk:
from the laser scan of 2017 (tools/photos/scan.py), in front of the houses' street walls.

    python3 -B tools/landmarks/lowereaststoops.py <in.json> <out.json>        in: [[name, ax, az, bx, bz] ...], the wall from left to right as seen from the street

For every wall the LOWEST point in each 25 cm square before it is what one could stand on (trees, awnings and people are above it). A stoop is a strip 1.25 m wide or
wider that comes down steadily from 0.5 to 3 m at the wall to the sidewalk. Checked by eye on the numbers themselves (--show) for a dozen houses of West 20th and 21st Street.
out: name -> [height of its top, its middle as a share of the wall, width,
how far out it reaches, metres of area (over 0.5 m below the sidewalk), points per square, sure]
sure: 1 a clean flight of steps, .5 something of that size only (a hedge can look like it), 0 none seen but part of the wall's foot is hidden, -1 surely none of 0.9 m or
more (the ground is seen in the first 1.25 m before the wall along its whole length). null: too few points to say.
hard: share of the laser's points there that lie on one surface: steps have much, a hedge little.
"""
import json, os, sys, collections, warnings, numpy as np
warnings.simplefilter('ignore')
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'photos')); import scan
C = .25; DEEP = 6.
def hard(u, v, y, l, r):       # how much of what the laser met on the steps lies on ONE surface (a hedge is met at every height) - and whether they come down
    c, w = r[1] * l, max(1.2, min(2., r[2])); m = (abs(u - c) < w / 2 - .1) & (v > .2) & (v < r[3]) & (y < 3.3) & (y > -.4)
    if m.sum() < 25: return 0
    V, Y = v[m], y[m]; k = (V / .25).astype(int); med = {i: np.percentile(Y[k == i], 35) for i in set(k.tolist())}; return float(round((abs(Y - np.array([med[i] for i in k.tolist()])) < .24).mean(), 2))
def look(P, a, b, show=False):
    a, b = np.array(a), np.array(b); l = np.hypot(*(b - a)); d = (b - a) / l; n = np.array([-d[1], d[0]])       # n: out, toward the street
    r = _look(P, a, b, l, d, n, show)
    if not r: return None
    q = P[:, [0, 2]] - a; u, v, y = q @ d, q @ n, P[:, 1] - r.pop(); h = hard(u, v, y, l, r) if r[0] else 0
    if r[0] and (h < .8 or r[0] < 1.1): r[0] = 0; r[6] = min(r[6], 0)      # 24 looked at in pictures: from .8 on 17 of 18 were steps, under it mostly bushes
    return r + [h]
def _look(P, a, b, l, d, n, show):
    q = P[:, [0, 2]] - a; u, v, y = q @ d, q @ n, P[:, 1]; w = (v > 4) & (v < 9) & (u > 0) & (u < l) & (P[:, 3] == 2)
    if w.sum() < 12: w = (v > 2.5) & (v < 9) & (u > -4) & (u < l + 4) & (P[:, 3] == 2)
    if w.sum() < 12: return None
    g = np.median(y[w]); y = y - g; m = (u > 0) & (u < l) & (v > .2) & (v < DEEP) & (y > -3.5) & (y < 9); nu, nv = max(1, int(l / C)), int(DEEP / C)
    M = np.full((nv, nu), np.nan); i, j = np.minimum((u[m] / l * nu).astype(int), nu - 1), np.minimum((v[m] / C).astype(int), nv - 1); o = np.argsort(-y[m]); M[j[o], i[o]] = y[m][o]
    if show:
        for r in M[::-1]: print(' '.join('  . ' if np.isnan(k) else '%4.1f' % k for k in r))
    full = np.isfinite(M).mean(); den = m.sum() / (l * DEEP)
    if full < .55: return None
    if show: print()
    A = M[1:5]; F = np.isfinite(A); bare = all(F[:, i:i + 5].mean() > .4 and (A[:, i:i + 5] > .5).sum() < .5 * F[:, i:i + 5].sum() for i in range(0, max(1, nu - 4)))      # a stoop of 0.9 m or more lifts the ground there, as wide as a door
    for _ in range(3):      # a square no point fell in takes its neighbours' middle
        q = np.pad(M, 1, constant_values=np.nan); k = np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]]); M = np.where(np.isnan(M) & (np.isfinite(k).sum(0) > 1), np.nanmedian(k, 0), M)
    area = float((np.isfinite(M) & (M < -.5)).sum() * C * l / nu); W = 5; hit = []
    for i0 in range(0, nu - W + 1):      # a strip as wide as a door, moved along the wall: does it come down from the wall like stairs?
        w = M[:, i0:i0 + W]; p = np.nanmedian(w, 1); sp = np.nanmedian(np.abs(w - p[:, None]), 1); h = np.nanmedian(p[:3])
        if not .5 < h < 3.1: continue
        low = np.nonzero(p[2:] < max(.3, .22 * h))[0]; r = low[0] + 2 if len(low) else nv
        if r < 4: continue
        q = p[:r]; mid = (q > .2 * h) & (q < .85 * h); f = np.polyfit(np.arange(r)[1:], q[1:], 1) if np.isfinite(q[1:]).all() and r > 3 else (0, 0)
        up = np.diff(q[1:]); steady = (up < .22).mean() if len(up) else 0
        if mid.sum() >= 2 and f[0] * r < -.45 * h and steady > .8 and np.nanmedian(sp[:r]) < .16: hit.append((i0, h, r * C, np.nanmedian(sp[:r])))
    if not hit:      # no clean flight of steps: at least something of that size that starts at the wall and is lower farther out (half hidden by a rail or a bush)
        S = np.isfinite(M) & (M > .45) & (M < 3.05); seen = np.zeros_like(S); best = None
        for i0 in range(nu):
            for j0 in range(3):
                if not S[j0, i0] or seen[j0, i0]: continue
                st = [(j0, i0)]; seen[j0, i0] = True; K = []
                while st:
                    y0, x0 = st.pop(); K.append((y0, x0))
                    for y1, x1 in ((y0 + 1, x0), (y0 - 1, x0), (y0, x0 + 1), (y0, x0 - 1)):
                        if 0 <= y1 < nv and 0 <= x1 < nu and S[y1, x1] and not seen[y1, x1] and abs(M[y1, x1] - M[y0, x0]) < .75: seen[y1, x1] = True; st.append((y1, x1))
                K = np.array(K); h = M[K[:, 0], K[:, 1]]; col = np.bincount(K[:, 1], minlength=nu); wide = col >= max(2, .5 * col.max()); wd = wide.sum() * l / nu; near = h[K[:, 0] < 4]; far = h[K[:, 0] >= K[:, 0].max() - 2]
                if len(K) < 10 or not .85 <= wd <= 3.7 or len(near) < 3 or np.median(near) < .9 or np.median(near) - np.median(far) < .25: continue
                if best is None or len(K) > best[0]: best = (len(K), float(round(np.percentile(near, 75), 2)), float(round((np.nonzero(wide)[0].mean() + .5) / nu, 2)), float(round(wd, 1)), float((K[:, 0].max() + 1) * C))
        return [*(best[1:] if best else (0, .5, 0, 0)), round(area, 1), round(float(den), 1), -1 if bare else .5 if best else 0, float(g)]
    runs = []
    for q in hit:
        if runs and q[0] - runs[-1][-1][0] <= 2: runs[-1].append(q)
        else: runs.append([q])
    R = max(runs, key=lambda r: len(r) * np.median([q[1] for q in r])); c = l / nu; a0, a1 = R[0][0] + 1, R[-1][0] + W - 1
    best = (float(round(np.median([q[1] for q in R]) * 1.06, 2)), float(round((a0 + a1) / 2 / nu, 2)), float(round((a1 - a0) * c, 1)), float(round(np.median([q[2] for q in R]), 1)))
    return [*best, round(area, 1), round(float(den), 1), -1 if bare else 1, float(g)]
if __name__ == '__main__':
    R = json.load(open(sys.argv[1])); G = collections.defaultdict(list); O = {}; show = '--show' in sys.argv
    for r in R: G[(int((r[1] + r[3]) / 2 // 64), int((r[2] + r[4]) / 2 // 64))].append(r)
    for n, (k, g) in enumerate(sorted(G.items())):
        X = [v for r in g for v in (r[1], r[3])]; Z = [v for r in g for v in (r[2], r[4])]; P = scan.points(min(X) - 9, min(Z) - 9, max(X) + 9, max(Z) + 9)
        for r in g:
            if show: print(r[0])
            O[r[0]] = look(P, r[1:3], r[3:5], show)
        if n % 10 == 0: print(n, 'of', len(G), flush=True)
    json.dump(O, open(sys.argv[2], 'w'))
