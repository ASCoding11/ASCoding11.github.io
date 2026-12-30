#!/usr/bin/env python3
"""Every wall of the city that stands on the ground and faces a street, from the game's own tiles: fronts.json, for build.py.

  python3 -B tools/shops/fronts.py <work folder>

A front is a run of walls in one line (js/city/worker.js, walls(), joins them the same way; js/city/shopfront.js, runs(), finds
them again when a tile comes in). u is measured from x0, z0, the front's right end as you stand before it, in metres.
"""
import sys, os, json, math, glob
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../..'
sys.path.insert(0, HERE + '/../city'); from codec import dec
def tiles():
    for f in sorted(glob.glob(ROOT + '/assets/city/t/*.bin')):
        x, z = map(int, os.path.basename(f)[:-4].split('_')); h, t = dec(open(f, 'rb').read()); yield x, z, t
def runs(t):
    """(building, first wall, last wall + 1, length in m)"""
    at = 0
    for b, (nw, nr) in enumerate(t['bC'].astype(int)):
        W = t['wX'][at:at + nw].astype(float); first = 0; ux = uz = px = pz = pl = off = 0.0
        for i in range(nw + 1):
            joined = False
            if i < nw:
                x0, z0 = W[i, 0], W[i, 1]; dx, dz = W[i, 2] - x0, W[i, 3] - z0; L = math.hypot(dx, dz) or 1; dx /= L; dz /= L; turn = dx * ux + dz * uz
                joined = i > first and abs(x0 - px) < 5 and abs(z0 - pz) < 5 and (turn > 0.9995 or turn > 0.92 and min(L, pl) < 420)
            if not joined:
                if i > first: yield b, at + first, at + i, off / 64
                first = i; off = 0.0
            if i < nw: off += L; px, pz = W[i, 2], W[i, 3]; ux, uz = dx, dz; pl = L
        at += nw
class Roads:
    def __init__(s):
        D = json.load(open(ROOT + '/assets/city/roads.json')); N = D['N']; S = []; s.names = D['names']
        for e in D['E']:
            if e[3] != 0 and e[3] != 1 or not s.names[e[2]]: continue
            p = [(N[e[0] * 4], N[e[0] * 4 + 1])]; inner = e[18]; x, z = p[0]
            for k in range(0, len(inner), 2): x += inner[k]; z += inner[k + 1]; p.append((x, z))
            p.append((N[e[1] * 4], N[e[1] * 4 + 1]))
            for a, b in zip(p, p[1:]):
                l = math.hypot(b[0] - a[0], b[1] - a[1])
                if l > 5: S.append((a[0] / 10, a[1] / 10, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l / 10, e[2], (e[5] + e[6]) / 200))
        s.S = np.array(S)
    def of(s, x, z, nx, nz):
        """the street a front looks at: (name number, metres to its middle); the nearest one ahead that runs along the front"""
        q = s.S; dx, dz = x - q[:, 0], z - q[:, 1]; t = np.clip(dx * q[:, 2] + dz * q[:, 3], 0, q[:, 4]); cx = q[:, 0] + q[:, 2] * t - x; cz = q[:, 1] + q[:, 3] * t - z; d = np.hypot(cx, cz)
        ahead = cx * nx + cz * nz; along = np.abs(q[:, 2] * nz - q[:, 3] * nx); w = np.where((ahead > 2) & (d < 60), d + (1 - along) * 60 + np.where(ahead < d * 0.7, 25, 0), 1e9); i = int(w.argmin())
        return (int(q[i, 5]), round(float(d[i]), 1)) if w[i] < 75 else (-1, 99)
def hidden(F, FOOT):
    """the fronts with another building between them and their street (a tower behind a row of low houses): nobody walks there, so no shops. Their numbers in F."""
    G = {}; out = []
    for s in FOOT:
        for i in range(int(min(s[0], s[2]) // 16), int(max(s[0], s[2]) // 16) + 1):
            for j in range(int(min(s[1], s[3]) // 16), int(max(s[1], s[3]) // 16) + 1): G.setdefault((i, j), []).append(s)
    def hit(x, z, nx, nz, far, me):
        for i, j in {(int((x + nx * k) // 16), int((z + nz * k) // 16)) for k in range(0, int(far) + 5, 4)}:
            for s in G.get((i, j), ()):
                ex, ez = s[2] - s[0], s[3] - s[1]; d = nx * ez - nz * ex
                if s[4] == me or abs(d) < 1e-6: continue
                if -.3 < ((s[0] - x) * ez - (s[1] - z) * ex) / d < far and 0 <= ((s[0] - x) * nz - (s[1] - z) * nx) / d <= 1: return True
        return False
    for i, f in enumerate(F):
        if not f[10] & 1 or f[13] < 0: continue
        dx, dz = f[5] - f[3], f[6] - f[4]; l = math.hypot(dx, dz) or 1
        if sum(hit(f[3] + dx * q, f[4] + dz * q, dz / l, -dx / l, max(3, min(f[14] - 5, 45)), tuple(f[:3])) for q in (.1, .3, .5, .7, .9)) >= 4: out.append(i)
    return out
if __name__ == '__main__':
    out = sys.argv[1]; R = Roads(); F = []; FOOT = []; n = 0
    for tx, tz, t in tiles():
        ox, oz = tx * 256 + 128, tz * 256 + 128; at = 0; bI, bH, wX, wF, wY = (t[k] for k in ('bI', 'bH', 'wX', 'wF', 'wY'))
        for b, i0, i1, L in runs(t):
            FOOT += [(ox + w[0], oz + w[1], ox + w[2], oz + w[3], (tx, tz, b)) for w, q in zip(wX[i0:i1].astype(float) / 64, wF[i0:i1]) if (q.reshape(-1).astype(int) & 128).any()]
            wf = wF[i0:i1].reshape(-1).astype(int); foot = [(w & 128) and (w & 3) in (1, 2) for w in wf]
            if not any(foot) or L < 2.2: continue
            f = int(wf[foot.index(next(q for q in foot if q))]); x0, z0 = wX[i0, :2] / 64; x1, z1 = wX[i1 - 1, 2:] / 64; l = math.hypot(x1 - x0, z1 - z0) or 1; dx, dz = (x1 - x0) / l, (z1 - z0) / l; nx, nz = dz, -dx
            mx, mz = ox + (x0 + x1) / 2, oz + (z0 + z1) / 2; name, d = R.of(mx, mz, nx, nz); I = bI[b].astype(int)
            F.append([tx, tz, b, round(float(ox + x0), 2), round(float(oz + z0), 2), round(float(ox + x1), 2), round(float(oz + z1), 2), round(L, 2), f, int(I[0]), int(I[3]), int(I[5]), round(float(bH[b][0]) / 64, 1), name, d, int(I[2]), int(I[6]), int(I[1])])
        n += 1
    H = hidden(F, FOOT); json.dump(dict(names=R.names, hidden=H, keys='tx tz b x0 z0 x1 z1 L wf form flags gh10 H street dist seed floors tint'.split(), F=F), open(out + '/fronts.json', 'w'), separators=(',', ':')); print(n, 'tiles', len(F), 'fronts', sum(1 for f in F if f[10] & 1 and f[8] & 16), 'with shops today', sum(1 for f in F if f[13] < 0), 'on no street,', len(H), 'behind another building')
