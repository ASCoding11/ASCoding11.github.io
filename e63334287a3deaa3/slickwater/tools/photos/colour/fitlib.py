import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import numpy as np, numba as nb
S = WORK + ''; d = np.load(S + 'geom.npz'); W = d['W'].astype(np.float64); WB = d['WB']; B = d['B']
top = np.abs(W[:, 5] - B[WB, 5]) < 2.0; L = np.hypot(W[:, 2] - W[:, 0], W[:, 3] - W[:, 1]); use = top & (L > 3) & (B[WB, 5] > 7); W = W[use]; WB = WB[use]; L = L[use]
def edges(I, res, STEP=.6):
    H, Wd = I.shape[:2]; k = max(1, int(round(STEP / res))); g = np.zeros((H // k, Wd // k), np.float32)
    for c in (0, 1): g += I[:H // k * k, :Wd // k * k, c].reshape(H // k, k, Wd // k, k).astype(np.float32).mean((1, 3))
    g = np.sqrt(g / 2); gx = np.zeros_like(g); gz = np.zeros_like(g); gx[:, 1:-1] = np.abs(g[:, 2:] - g[:, :-2]); gz[1:-1] = np.abs(g[2:] - g[:-2]); return g, np.minimum(gx, 4), np.minimum(gz, 4), res * k
@nb.njit(parallel=True, fastmath=True, cache=True)
def score(P, gx, gz, st, X0, Z0, par):
    out = np.zeros(len(par), np.float32); H, W = gx.shape
    for i in nb.prange(len(par)):
        ox, oz, lx, lz = par[i]; s = 0.0
        for j in range(len(P)):
            u = int((P[j, 0] + ox + lx * P[j, 2] - X0) / st); v = int((P[j, 1] + oz + lz * P[j, 2] - Z0) / st)
            if 0 <= u < W and 0 <= v < H: s += P[j, 3] * gz[v, u] + (1 - P[j, 3]) * gx[v, u]
        out[i] = s / len(P)
    return out
def tops(x, z, r):
    m = (np.abs(B[WB, 3] - x) < r) & (np.abs(B[WB, 4] - z) < r); w = W[m]; l = L[m]; p = []
    for a, q in zip(w, l):
        n = max(2, int(q / 0.8)); t = (np.arange(n) + .5) / n; ax = abs(a[2] - a[0]) / q; p.append(np.column_stack([a[0] + (a[2] - a[0]) * t, a[1] + (a[3] - a[1]) * t, np.full(n, a[5]), np.full(n, ax * ax)]))
    return np.vstack(p) if p else np.zeros((0, 4))
def grid(*a): return np.stack(np.meshgrid(*a, indexing='ij'), -1).reshape(-1, 4)
