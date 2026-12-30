#!/usr/bin/env python3
"""
How much of every open lot (assets/yards/lots.json, class 3) really is green, from the federal farm flights (NAIP, public domain): plants are bright in
the near infrared. Writes assets/yards/green.json: { "tx_tz": [per cent, one a lot of that tile, in lots.json's order; -1: not seen or not class 3],
"seen": [[x, z, kind]] }, the second from tools/yards/seen.json: big lots looked at one by one in the same flights ("none": nothing of ours there).
    python3 -B tools/yards/green.py [cache folder]        (rasterio, numpy; asks for about 60 MB; run it again after find.js)
"""
import importlib.util, json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.warp import Resampling, reproject
from affine import Affine
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sp = importlib.util.spec_from_file_location('air', os.path.join(R, 'tools/photos/air.py')); A = importlib.util.module_from_spec(sp); sp.loader.exec_module(A)
LOTS = json.load(open(os.path.join(R, 'assets/yards/lots.json'))); CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/green'; os.makedirs(CACHE, exist_ok=True); FL = ['ny_2022', 'ny_2024', 'ny_2019', 'nj_2022']; PX = 0.6
def bands(n, x0, z0, side):
    p = '%s/%s_%d_%d.npy' % (CACHE, n, x0, z0)
    if os.path.exists(p): return np.load(p)
    f = A.AIR[n]; W = int(side / PX); a, b, c = A.plane(x0, z0), A.plane(x0 + PX, z0), A.plane(x0, z0 + PX); T = Affine(b[0] - a[0], c[0] - a[0], a[0], b[1] - a[1], c[1] - a[1], a[1]); out = np.zeros((2, W, W), np.uint8)
    for u in f['files']:
        try:
            with rasterio.open('/vsicurl/' + u + '?' + A.token()) as d:
                if d.count < 4: continue
                t = np.zeros_like(out); reproject(rasterio.band(d, [1, 4]), t, dst_transform=T, dst_crs='EPSG:2263', resampling=Resampling.bilinear); m = ~out.any(0) & t.any(0); out[:, m] = t[:, m]
        except rasterio.errors.RasterioError as e: print(n, x0, z0, str(e)[:60], file=sys.stderr)
        if out.any(0).mean() > .99: break
    np.save(p, out); return out
def tile(k):
    L = LOTS[k]; tx, tz = map(int, k.split('_')); x0, z0 = tx * 256 - 20, tz * 256 - 20; V = [[] for _ in range(0, len(L), 7)]
    if tz * 256 > 6700 or tz * 256 < -1700 or 3 not in L[::7]: return k, None
    for n in FL:
        q = A.lean(A.AIR[n], tx * 256 + 128, tz * 256 + 128)
        if q is None: q = next((l for l in (A.lean(A.AIR[n], tx * 256 + a, tz * 256 + b) for a in (40, 128, 216) for b in (40, 128, 216)) if l is not None), None)
        if q is None: continue
        P = bands(n, x0, z0, 296).astype(np.float32); s = P.sum(0); G = np.where(s > 0, (P[1] - P[0]) / np.maximum(s, 1), np.nan)
        for i in range(0, len(L), 7):
            if L[i] != 3: continue
            x, z, yaw, w, d = tx * 256 + L[i + 1] / 4 + q[0], tz * 256 + L[i + 2] / 4 + q[1], L[i + 3] / 500, L[i + 4] / 4, L[i + 5] / 4; c, sn = math.cos(yaw), math.sin(yaw); nu, nv = max(3, int(w / .8)), max(3, int(d / .8))
            u, v = np.meshgrid((np.arange(nu) + .5) / nu * w - w / 2, (np.arange(nv) + .5) / nv * d - d / 2); X = ((x + u * c + v * sn - x0) / PX).astype(int); Z = ((z - u * sn + v * c - z0) / PX).astype(int); m = (X >= 0) & (Z >= 0) & (X < G.shape[1]) & (Z < G.shape[0]); g = G[Z[m], X[m]]; g = g[~np.isnan(g)]
            if len(g) > 4: V[i // 7].append(float((g > .12).mean()))
    return k, [int(round(100 * float(np.median(v)))) if v else -1 for v in V]
if __name__ == '__main__':
    A.token(); out = {}
    with ThreadPoolExecutor(12) as ex:
        for n, (k, v) in enumerate(ex.map(tile, [k for k in LOTS if '_' in k])):
            if v and max(v) >= 0: out[k] = v
            if n % 50 == 0: print(n, k, file=sys.stderr, flush=True)
    n = len(out); a = [x for v in out.values() for x in v if x >= 0]; out['seen'] = json.load(open(os.path.join(R, 'tools/yards/seen.json'))); json.dump(out, open(os.path.join(R, 'assets/yards/green.json'), 'w'), separators=(',', ':')); print(n, 'tiles', len(a), 'lots, green over half:', sum(x > 50 for x in a))
