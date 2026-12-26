# the city drawn as one leaning picture sees it: draw(cx, cz, half, res, ox, oz, lx, lz) -> id (wall number, or -2 - roof triangle, or -1 ground), y
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import numpy as np, numba as nb
S = WORK + ''; d = np.load(S + 'geom.npz'); W = d['W'].astype(np.float32); WB = d['WB']; WF = d['WF']; B = d['B']; RT = d['RT'].astype(np.float32); RB = d['RB']
wm = (W[:, :2] + W[:, 2:4]) / 2; rm = (RT[:, 0:2] + RT[:, 2:4] + RT[:, 4:6]) / 3
@nb.njit(fastmath=True, cache=True)
def walls(W, idx, X, Z, res, n, ox, oz, lx, lz, ID, Y):
    for q in range(len(idx)):
        i = idx[q]; x0, z0, x1, z1, y0, y1 = W[i, 0], W[i, 1], W[i, 2], W[i, 3], W[i, 4], W[i, 5]; ex = x1 - x0; ez = z1 - z0; hx = lx * (y1 - y0); hz = lz * (y1 - y0); det = ex * hz - ez * hx
        if abs(det) < 0.02: continue
        px = x0 + ox + lx * y0 - X; pz = z0 + oz + lz * y0 - Z
        u0 = max(0, int(np.floor((px + min(0., ex, hx, ex + hx)) / res))); u1 = min(n - 1, int(np.ceil((px + max(0., ex, hx, ex + hx)) / res))); v0 = max(0, int(np.floor((pz + min(0., ez, hz, ez + hz)) / res))); v1 = min(n - 1, int(np.ceil((pz + max(0., ez, hz, ez + hz)) / res)))
        for v in range(v0, v1 + 1):
            for u in range(u0, u1 + 1):
                a = (u + .5) * res - px; b = (v + .5) * res - pz; t = (a * hz - b * hx) / det; s = (ex * b - ez * a) / det
                if t < 0 or t > 1 or s < 0 or s > 1: continue
                y = y0 + s * (y1 - y0)
                if y > Y[v, u]: Y[v, u] = y; ID[v, u] = i
@nb.njit(fastmath=True, cache=True)
def roofs(R, idx, X, Z, res, n, ox, oz, lx, lz, ID, Y):
    for q in range(len(idx)):
        i = idx[q]; y = R[i, 6]; sx = ox + lx * y - X; sz = oz + lz * y - Z; ax = R[i, 0] + sx; az = R[i, 1] + sz; bx = R[i, 2] + sx; bz = R[i, 3] + sz; cx = R[i, 4] + sx; cz = R[i, 5] + sz
        det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
        if abs(det) < 1e-4: continue
        u0 = max(0, int(np.floor(min(ax, bx, cx) / res))); u1 = min(n - 1, int(np.ceil(max(ax, bx, cx) / res))); v0 = max(0, int(np.floor(min(az, bz, cz) / res))); v1 = min(n - 1, int(np.ceil(max(az, bz, cz) / res)))
        for v in range(v0, v1 + 1):
            for u in range(u0, u1 + 1):
                x = (u + .5) * res; z = (v + .5) * res; a = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det; b = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det
                if a < -1e-3 or b < -1e-3 or a + b > 1.002: continue
                if y > Y[v, u]: Y[v, u] = y; ID[v, u] = -2 - i
def draw(cx, cz, half, res, ox, oz, lx, lz, reach=None):
    n = int(round(2 * half / res)); X, Z = cx - half, cz - half; ID = np.full((n, n), -1, np.int32); Y = np.full((n, n), -5., np.float32); r = half + (reach or 160)
    wi = np.nonzero((np.abs(wm[:, 0] - cx) < r) & (np.abs(wm[:, 1] - cz) < r))[0]; ri = np.nonzero((np.abs(rm[:, 0] - cx) < r) & (np.abs(rm[:, 1] - cz) < r))[0]
    roofs(RT, ri, X, Z, res, n, ox, oz, lx, lz, ID, Y); walls(W, wi, X, Z, res, n, ox, oz, lx, lz, ID, Y); return ID, Y
def piece(I, cx, cz, half, res):
    n = int(round(2 * half / res)); u = int(round((cx - half + 1500) / res)); v = int(round((cz - half + 1300) / res)); out = np.zeros((n, n, 4), np.uint8); a = max(0, u); b = max(0, v); p = np.asarray(I[b:max(b, v + n), a:max(a, u + n)]); out[b - v:b - v + p.shape[0], a - u:a - u + p.shape[1]] = p; return out
