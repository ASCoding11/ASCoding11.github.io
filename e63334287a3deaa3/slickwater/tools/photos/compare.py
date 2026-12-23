#!/usr/bin/env python3
"""
Our New York laid over the laser scan of 2017 (scan.py), seen from straight above: which houses are too high, too low, or lack a wing, a setback, a penthouse.

  OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js                    how high everything hand-made is (needs a server on the repo's root: PORT=8971)
  python3 -B tools/photos/compare.py <folder with top.npy, n.npy> /tmp/heights <all.pkl or -> <out.json>
                                                                                        makes the list: every one of the City's footprints south of 60th Street, ours against the scan
  python3 -B tools/photos/compare.py list <out.json> [x0 z0 x1 z1] [name ...] [--low | --high] [--worse] [--all]
                                                                                        reads it out: worst first; only hand-made ones (their name first), or --all. --low: something is
                                                                                        missing in ours, --high: ours is too high, --worse: the City's own model, which ours replaces, was closer

What it says: "roof 12.4 m, scan 18.9 over 80 %" = most of the roof is that much off; "part (x, z) 34 m2: 9.0, scan 14.5" = only there (its middle in metres of the game).
The scan is of 2017: what was built, pulled down or raised since is right to differ (those with a building year from 2015 on are left out, others look like it: check before you change anything).
top.npy: highest point above the street on a grid of 0.5 m from x -1500, z -1300 (int16, 1/50 m, -32768: nothing seen); tools/photos/trees/grid.py makes it from the points.
"""
import sys, os, glob, gzip, json, pickle
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; X0, Z0, W, H = -1500, -1300, 4400, 8500


def read(f, area, names, every, low, high, worse):
    L = json.load(open(f)); n = 0
    for o in L:
        if area and not (area[0] <= o['x'] < area[2] and area[1] <= o['z'] < area[3]): continue
        if names and not any(o['id'].startswith(k) for k in names): continue
        if not every and not o['id'] or low and o['low'] < o['high'] or high and o['high'] < o['low'] or worse and o['city'] > o['share'] - .2: continue
        n += 1; print('%-22s %6.0f,%-6.0f %s  %s%s' % (o['id'] or '(the City\'s)', o['x'], o['z'], 'LOW ' if o['low'] > o['high'] else 'HIGH', o['say'], '  [the City\'s own model: %d %% off]' % round(100 * o['city']) if o['id'] else ''))
    print(n, 'houses')


if __name__ == '__main__' and sys.argv[1] == 'list':
    a = [v for v in sys.argv[3:] if v[:2] != '--']; num = [float(v) for v in a if v.lstrip('-').replace('.', '', 1).isdigit()]; read(sys.argv[2], num[:4] if len(num) > 3 else None, [v for v in a if not v.lstrip('-').replace('.', '', 1).isdigit()], *('--' + k in sys.argv for k in ('all', 'low', 'high', 'worse'))); sys.exit()
if __name__ == '__main__':
    from numba import njit
    from scipy.ndimage import label, binary_opening, binary_erosion, find_objects
    from scipy.spatial import cKDTree
    sys.path[:0] = [ROOT + 'tools/landmarks']; import tile

    @njit(cache=True)
    def lay(top, who, P, I, y, n):
        for t in range(len(I)):
            ax, az = P[I[t, 0]]; bx, bz = P[I[t, 1]]; dx, dz = P[I[t, 2]]; A = (bx - ax) * (dz - az) - (dx - ax) * (bz - az)
            if abs(A) < 1e-3: continue
            for z in range(max(0, int(np.ceil(min(az, bz, dz)))), min(top.shape[0] - 1, int(np.floor(max(az, bz, dz)))) + 1):
                for x in range(max(0, int(np.ceil(min(ax, bx, dx)))), min(top.shape[1] - 1, int(np.floor(max(ax, bx, dx)))) + 1):
                    u = ((bx - x) * (dz - z) - (dx - x) * (bz - z)) / A; v = ((dx - x) * (az - z) - (ax - x) * (dz - z)) / A
                    if u < -1e-4 or v < -1e-4 or u + v > 1 + 1e-4: continue
                    if y > top[z, x]: top[z, x] = y; who[z, x] = n

    scan = sys.argv[1].rstrip('/') + '/'; a = np.load(scan + 'top.npy', mmap_mode='r'); S = np.zeros((H, W), np.float32)
    for j in range(0, H, 500):                                       # four cells of the scan make one: the middle of what was seen
        q = np.asarray(a[j * 2:(j + 500) * 2]).astype(np.float32); q[q == -32768] = np.nan; q = q.reshape(q.shape[0] // 2, 2, W, 2).transpose(0, 2, 1, 3).reshape(-1, W, 4); import warnings; warnings.simplefilter('ignore'); S[j:j + 500] = np.nanmedian(q, 2) / 50
    raw = np.frombuffer(gzip.open(sys.argv[2] + '.bin').read(), np.uint16); LT = raw[:W * H].reshape(H, W).astype(np.float32) / 50; LW = raw[W * H:].reshape(H, W); LN = json.load(open(sys.argv[2] + '.json')); cuts = [(c[0], c[1], c[2] if len(c) > 2 else 2, i) for i, o in enumerate(LN) for c in o[3]]; CT = cKDTree([c[:2] for c in cuts])
    T = np.zeros((H, W), np.float32); TW = np.full((H, W), -1, np.int32); B = []       # the City's: height, which house
    for f in sorted(glob.glob(ROOT + 'assets/city/t/*.bin')):
        tx, tz = map(int, os.path.basename(f)[:-4].split('_'))
        if tz * 256 + 256 < Z0 or tz * 256 > Z0 + H or tx * 256 > X0 + W or tx * 256 + 256 < X0: continue
        t = tile.load(tx, tz, bare=True); o = np.array([tx * 256 + 128., tz * 256 + 128.]); v = i = r = 0
        for b in range(len(t['bI'])):
            c = t['bX'][b] / 64. + o; hit = [cuts[k][3] for k in CT.query_ball_point(c, 60) if np.hypot(cuts[k][0] - c[0], cuts[k][1] - c[1]) < cuts[k][2]]; n = len(B); B.append((float(c[0]), float(c[1]), float(t['bH'][b][0]) / 64., hit[0] if hit else -1, tx, tz, b))
            for q in range(r, r + int(t['bC'][b][1])):
                nv, ni = (int(w) for w in t['rC'][q]); P = t['rX'][v:v + nv] / 64. + o - [X0 + .5, Z0 + .5]; I = t['rI'].reshape(-1)[i:i + ni].reshape(-1, 3).astype(np.int64); v += nv; i += ni
                if ni: lay(T, TW, P, I, float(t['rY'].reshape(-1)[q]) / 64., n)
            r += int(t['bC'][b][1])
    cut = np.array([q[3] >= 0 for q in B] + [False]); G = np.where(cut[TW], LT, np.maximum(T, LT)); print(len(B), 'houses of the City,', int(cut.sum()), 'of them built by hand')
    yb = {}
    if sys.argv[3] != '-': A = pickle.load(open(sys.argv[3], 'rb')); K = cKDTree([(o['cx'], o['cz']) for o in A]); yb = {n: int(A[i].get('yr') or 0) for n, (d, i) in enumerate(zip(*K.query([q[:2] for q in B]))) if d < 6}
    # (under a bridge the laser met the deck, not the roof)
    UN = np.zeros((H, W), bool); sys.path[:0] = [HERE + '/shape']; import shapely; from under import decks
    for P, y, name in decks():
        i0, j0, i1, j1 = (int(v) for v in np.clip([P.bounds[0] - X0, P.bounds[1] - Z0, P.bounds[2] - X0 + 1, P.bounds[3] - Z0 + 1], 0, [W, H, W, H]))
        if i1 > i0 and j1 > j0: xx, zz = np.meshgrid(X0 + np.arange(i0, i1) + .5, Z0 + np.arange(j0, j1) + .5); UN[j0:j1, i0:i1] |= shapely.contains_xy(P, xx, zz)
    out = []; at = find_objects(TW + 1)
    for n, s in enumerate(at):
        if s is None: continue
        x, z, h, lm = B[n][:4]; m = TW[s] == n
        if z < -1130 or m.sum() < 14 or yb.get(n, 0) >= 2015 or UN[s][m].mean() > .4: continue
        e = binary_erosion(m, np.ones((3, 3))) if m.sum() > 60 else m; e &= np.isfinite(S[s])
        if e.sum() < 8: continue
        g, l = G[s], S[s]; d = np.where(e, l - g, 0.); tol = max(2.2, .04 * h); med = float(np.median(d[e])); off = e & (np.abs(d) > tol); share = off.sum() / e.sum(); say = []
        if abs(med) > tol and share > .5: say.append('roof %.1f m, scan %.1f over %d %%' % (np.median(g[e]), np.median(l[e]), round(100 * share)))
        off = binary_opening(e & (np.abs(d - (med if say else 0)) > tol), np.ones((3, 3))); L, k = label(off); P = []
        for q in range(1, k + 1):
            w = L == q; a_ = int(w.sum())
            if a_ < max(16, .05 * e.sum()): continue
            j, i = np.nonzero(w); P.append((a_ * abs(float(np.median(d[w]))), 'part (%d, %d) %d m2: %.1f, scan %.1f' % (X0 + s[1].start + i.mean() + .5, Z0 + s[0].start + j.mean() + .5, a_, np.median(g[w]), np.median(l[w]))))
        P.sort(reverse=True); say += [p[1] for p in P[:4]]
        c = T[s]; own = float((e & (np.abs(l - c) > tol)).sum() / e.sum()); low = float(np.maximum(0, d)[e & (np.abs(d) > tol)].sum()); high = float(np.maximum(0, -d)[e & (np.abs(d) > tol)].sum())
        if say: out.append(dict(id=LN[lm][0] if lm >= 0 else '', x=round(x, 1), z=round(z, 1), h=round(h, 1), med=round(med, 2), share=round(float(share), 2), m2=int(e.sum()), low=round(low), high=round(high), city=round(own, 2), say='; '.join(say), tile=B[n][4:], yb=yb.get(n, 0)))
    out.sort(key=lambda o: -max(o['low'], o['high'])); json.dump(out, open(sys.argv[4], 'w'), indent=0); k = [o for o in out if o['id']]; print(len(out), 'differ,', len(k), 'of them built by hand; whole roof off:', sum(o['say'].startswith('roof') for o in out), 'by hand', sum(o['say'].startswith('roof') for o in k))
