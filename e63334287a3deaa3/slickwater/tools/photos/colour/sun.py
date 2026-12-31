# where the sun stood: sun.py <picture> <res> -> <picture>_sun.npz : for parts of the town, the way to the sun that puts the shadows on the streets where the picture has them
import sys, os, numpy as np, numba as nb, time
import draw as D
S = D.S; X0, Z0, DR = -1700., -1500., 1.0; NX, NZ = 4800, 8900
@nb.njit(cache=True)
def raster(R, G, X0, Z0, DR):
    H, W = G.shape
    for i in range(len(R)):
        ax, az, bx, bz, cx, cz, y = R[i]; ax = (ax - X0) / DR; bx = (bx - X0) / DR; cx = (cx - X0) / DR; az = (az - Z0) / DR; bz = (bz - Z0) / DR; cz = (cz - Z0) / DR; det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
        if abs(det) < 1e-6: continue
        for v in range(max(0, int(min(az, bz, cz))), min(H - 1, int(max(az, bz, cz)) + 1) + 1):
            for u in range(max(0, int(min(ax, bx, cx))), min(W - 1, int(max(ax, bx, cx)) + 1) + 1):
                x = u + .5; z = v + .5; a = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det; b = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det
                if a >= -.02 and b >= -.02 and a + b <= 1.02 and y > G[v, u]: G[v, u] = y
def dsm():
    f = S + 'dsm.npy'
    if not os.path.exists(f): G = np.zeros((NZ, NX), np.float32); raster(D.RT.astype(np.float64), G, X0, Z0, DR); np.save(f, G)
    return np.load(f, mmap_mode='r')
@nb.njit(parallel=True, fastmath=True, cache=True)
def lit(P, G, sx, sy, sz, top):          # P: x y z; the way to the sun (sx, sy, sz); 1 in the sun
    H, W = G.shape; out = np.zeros(len(P), np.uint8); h = np.sqrt(sx * sx + sz * sz); sx /= h; sz /= h; t = sy / h
    for i in nb.prange(len(P)):
        x, y, z = P[i]; d = 1.0; ok = 1
        while True:
            yy = y + d * t
            if yy > top: break
            u = int(x + sx * d + 1700.); v = int(z + sz * d + 1500.)
            if u < 0 or v < 0 or u >= W or v >= H: break
            g = G[v, u]
            if g > yy: ok = 0; break
            d += 1.0 if d < 60 else 1.5
        out[i] = ok
    return out
def way(az, el): return np.sin(az) * np.cos(el), np.sin(el), -np.cos(az) * np.cos(el)      # az: from the game's uptown (-z) clockwise to its east (+x)
if __name__ == '__main__':
    name, res = sys.argv[1], float(sys.argv[2]); I = np.load(S + name + '.npy', mmap_mode='r'); G = np.ascontiguousarray(dsm()); BK = np.load(S + name + '_lean.npz')['blocks']; t0 = time.time(); rng = np.random.default_rng(1); K = {}
    for b in BK[::2]:       # ground points nothing leans over
        ID, Y = D.draw(b[0], b[1], 50, 1.0, *b[2:6]); p = np.asarray(D.piece(I, b[0], b[1], 50, res)).astype(np.float32); n = ID.shape[0]; q = np.nonzero((ID == -1))
        if len(q[0]) < 300: continue
        j = rng.permutation(len(q[0]))[:500]; r, c = q[0][j], q[1][j]; m = p.shape[0] / n; a = p[np.minimum((r + .5) * m, p.shape[0] - 1).astype(int), np.minimum((c + .5) * m, p.shape[1] - 1).astype(int)]; nd = (a[:, 3] - a[:, 0]) / (a[:, 3] + a[:, 0] + 1); g = (a[:, :3].min(1) > 0) & (nd < .25); X = b[0] - 50 + c + .5 - b[2]; Z = b[1] - 50 + r + .5 - b[3]
        k = (int((b[0] + 1500) // 1100), int((b[1] + 1300) // 1400)); K.setdefault(k, []).append(np.column_stack([X, np.full(len(X), .3), Z, np.log(a[:, :3].mean(1) + 1)])[g])
    A = np.vstack([np.vstack(v) for v in K.values()]); top = float(G.max()); print(name, len(A), 'points')
    def fit(Q, az0, el0, sp, st):
        best = (-9,); base = Q[:, 3]
        for az in np.arange(az0 - sp, az0 + sp + 1e-6, st):
            for el in np.arange(max(np.radians(20), el0 - sp), min(np.radians(75), el0 + sp) + 1e-6, st):
                l = lit(Q[:, :3], G, *way(az, el), top); f = l.mean()
                if .025 < f < .97:
                    s = np.corrcoef(l, base)[0, 1]
                    if s > best[0]: best = (s, az, el)
        return best
    Q = A[rng.permutation(len(A))[:12000]]; b = fit(Q, np.radians(150), np.radians(48), np.radians(80), np.radians(8)); b = fit(Q, b[1], b[2], np.radians(9), np.radians(3)); Q = A[rng.permutation(len(A))[:40000]]; b = fit(Q, b[1], b[2], np.radians(3), np.radians(1)); print('all: match %.2f  azimuth %.0f  height %.0f' % (b[0], np.degrees(b[1]), np.degrees(b[2])), '%.0f s' % (time.time() - t0), flush=True); out = []
    for k, v in sorted(K.items(), key=lambda q: q[0][::-1]):
        v = np.vstack(v)
        if len(v) < 2500: continue
        c = fit(v[:15000], b[1], b[2], np.radians(12), np.radians(3))
        if len(c) < 3: continue
        c = fit(v[:15000], c[1], c[2], np.radians(2), np.radians(1)); out.append((k[0] * 1100 - 1500 + 550, k[1] * 1400 - 1300 + 700, *c, len(v))); print('  at %5.0f %5.0f: match %.2f  azimuth %.0f  height %.0f  (%d)' % (*out[-1][:3], np.degrees(c[1]), np.degrees(c[2]), len(v)), flush=True)
    np.savez(S + name + '_sun.npz', sun=np.array(out), all=np.array(b))
