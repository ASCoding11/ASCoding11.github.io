"""How the coast's rock is made. A mass starts as a smooth field (metres inside the rock, > 0), and is then broken along three sets of
joints into blocks, big ones cut again into small ones, each standing a little in or out: so there are ledges, corners, clefts and
overhangs where real granite has them. A soil field lies over the top and spills at the edge. Boulders and fallen blocks lie at the foot."""
import math, os, hashlib, pickle
import numpy as np
from scipy import ndimage as nd
from geo import noise3, fbm3, nets, unit, V, euler, rotY
f4 = np.float32
CACHE = os.environ.get('COAST_CACHE', '')


def h1(k, seed=0):
    n = (np.asarray(k).astype(np.int64) * 374761393 + seed * 668265263 + 1013904223) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff; return (((n ^ (n >> 15)) & 0xffff) / 65535.).astype(f4)
def h3(i, j, k, seed=0): return h1(i * 73856093 + j * 19349663 + k * 83492791, seed)
def n3(p, s, seed): return noise3(np.asarray(p, float) / s, seed).astype(f4)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- flat shapes: how far inside an outline
def sdpoly(px, pz, pts):
    """Metres inside (+) or outside (-) the closed outline pts."""
    P = np.asarray(pts, float); d = np.full(px.shape, 1e18); ins = np.zeros(px.shape, bool)
    for (ax, az), (bx, bz) in zip(P, np.roll(P, -1, 0)):
        ex, ez = bx - ax, bz - az; wx, wz = px - ax, pz - az; t = np.clip((wx * ex + wz * ez) / max(1e-9, ex * ex + ez * ez), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2); c = (az <= pz) != (bz <= pz)
        if az != bz: ins ^= c & (px < ax + (pz - az) / (bz - az) * ex)
    return np.where(ins, 1, -1) * np.sqrt(d)
def curve(pts, n=5, closed=True):
    P = np.asarray(pts, float); k = len(P); out = []
    for i in range(k if closed else k - 1):
        a, b, c, d = (P[(i + j) % k] if closed else P[min(max(i + j, 0), k - 1)] for j in (-1, 0, 1, 2))
        for u in np.arange(n) / n: out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out + ([] if closed else [P[-1]]))
class Grid2:
    """Numbers on a flat grid, read anywhere."""
    def __init__(s, x0, z0, cell, a): s.x0, s.z0, s.cell, s.a = x0, z0, cell, np.asarray(a, f4)
    def __call__(s, x, z, order=1): return nd.map_coordinates(s.a, [(np.asarray(x) - s.x0) / s.cell, (np.asarray(z) - s.z0) / s.cell], order=order, mode='nearest').astype(f4)
    @staticmethod
    def of(fn, x0, x1, z0, z1, cell): x = np.arange(x0, x1 + cell, cell); z = np.arange(z0, z1 + cell, cell); X, Z = np.meshgrid(x, z, indexing='ij'); return Grid2(x0, z0, cell, fn(X, Z))
def outline(pts, pad=30, cell=1., rough=(0, 1), seed=0):
    """An outline as a Grid2 of distances, its edge roughened by noise (metres, size)."""
    P = np.asarray(pts, float); lo, hi = P.min(0) - pad, P.max(0) + pad
    def fn(x, z):
        if rough[0]: q = np.stack([x, np.zeros_like(x), z], -1); a, s = rough; x = x + a * (fbm3(q / s, seed + 1, 3)); z = z + a * (fbm3(q / s, seed + 2, 3))
        return sdpoly(x, z, P)
    return Grid2.of(fn, lo[0], hi[0], lo[1], hi[1], cell)


# ---------------------------------------------------------------- joints
def part(c, s, seed, jit=.34):
    """Cut a line into uneven lengths of about s: which piece, and its two ends."""
    b = lambda k: (k + (h1(k, seed) - .5) * 2 * jit) * s; i = np.floor(c / s).astype(np.int64); i -= c < b(i); i += c >= b(i + 1); return i, b(i).astype(f4), b(i + 1).astype(f4)
def split(c, i, a, b, n, seed, jit=.30):
    """Cut each piece again, into n uneven parts."""
    t = (c - a) / (b - a) * n
    def q(m): return np.where((m <= 0) | (m >= n), m, m + (h1(i * 131 + m, seed) - .5) * 2 * jit)
    j = np.clip(np.floor(t), 0, n - 1).astype(np.int64); j -= (t < q(j)) & (j > 0); j += (t >= q(j + 1)) & (j < n - 1); return i * 16 + j, (a + (b - a) * q(j) / n).astype(f4), (a + (b - a) * q(j + 1) / n).astype(f4)


class Mass:
    """The carved mass in a box of the world: field D, turf mask G, tone T."""
    def __init__(s, lo, hi, cell): s.lo = V(lo); s.cell = cell; s.n = np.ceil((V(hi) - s.lo) / cell).astype(int) + 1; s.ax = [s.lo[i] + np.arange(s.n[i]) * cell for i in range(3)]
    def pts(s): return np.stack(np.meshgrid(*s.ax, indexing='ij'), -1).astype(f4)
    def sample(s, a, p, order=1): return nd.map_coordinates(a, ((np.asarray(p) - s.lo) / s.cell).T, order=order, mode='nearest')


def carve(lo, hi, cell, base, soil=None, seed=1, yaw=.4, pitch=.05, roll=.03, size=(13, 9, 11), cut=(3, 3, 3), amp=(2.6, 1.1), sheet=1.1, mix=.22, warp=(3.2, .7), groove=(.45, .8, 5.), loose=None, blur=.42, rough=.30, towers=(5., 1.6), blocky=None, keep=None):
    """base(x, y, z), soil(x, y, z) -> metres inside. size: big blocks across, up, along; cut: small ones in each. amp: how far blocks stand in
    or out. towers: how much their tops differ in height. groove: share of the big upright joints that are open, half their width, how deep. loose: [(x, y, z, r, kind)] boulders."""
    M = Mass(lo, hi, cell); P = M.pts(); sh = P.shape[:3]; p = P.reshape(-1, 3); J = euler(yaw, pitch, roll).T.astype(f4)
    b0 = base(p[:, 0], p[:, 1], p[:, 2]).astype(f4); D = np.where(b0 > 0, 9., -9.).astype(f4) * np.minimum(1, np.abs(b0) / 9); T = np.full(len(p), .5, f4); near = np.abs(b0) < max(9., size[0] * .8)
    q = p[near]; Wp = np.stack([n3(q, 46, seed + 3 + i) * warp[0] + n3(q, 13, seed + 6 + i) * warp[1] for i in range(3)], -1); uvw = (q + Wp) @ J.T; A = []; ids = []; ends = []
    iv, va, vb = part(uvw[:, 1], size[1], seed + 21); big = [None, (iv, va, vb), None]
    for ax, k in ((0, 0), (2, 2)): big[ax] = part(uvw[:, ax], size[ax], seed + 22 + k)
    sm = [None] * 3; sm[1] = split(uvw[:, 1], iv, va, vb, cut[1], seed + 31)
    for ax in (0, 2): i, a, b = big[ax]; c = split(uvw[:, ax], i * 7919 + sm[1][0] * 3, a, b, cut[ax], seed + 32 + ax); sm[ax] = (i * 16 + (c[0] & 15), c[1], c[2])
    C1 = np.stack([(b[1] + b[2]) / 2 for b in big], -1); C2 = np.stack([(b[1] + b[2]) / 2 for b in sm], -1); back = lambda c: c @ J - Wp   # joint space back to the world
    e1 = back(C2 * .25 + C1 * .75); e2 = back(uvw * mix + C2 * (1 - mix)); e1[:, 1] += 2 * towers[0] * (h3(big[0][0], 0 * iv, big[2][0], seed + 44) - .5); e2[:, 1] += 2 * towers[0] * .7 * (h3(big[0][0], 0 * iv, big[2][0], seed + 44) - .5) + 2 * towers[1] * (h3(sm[0][0], 0 * iv, sm[2][0], seed + 45) - .5); hb = h3(big[0][0], big[1][0], big[2][0], seed + 41) - .5; hs = h3(sm[0][0], sm[1][0], sm[2][0], seed + 42) - .5; hv = h1(iv, seed + 43) - .5
    zone = np.clip(.75 + .9 * n3(q, 38, seed + 51), .15, 1.5); o1 = base(e1[:, 0], e1[:, 1], e1[:, 2]) + 2 * amp[0] * hb * zone + 2 * sheet * hv; o2 = base(e2[:, 0], e2[:, 1], e2[:, 2]) + 2 * amp[1] * hs; o = .5 * o1 + .5 * o2
    if blocky is not None: k = blocky(q[:, 0], q[:, 1], q[:, 2]); o = o * k + (b0[near] + .8 * n3(q, 6, seed + 61)) * (1 - k)
    face = np.full(len(q), 1e3, f4)
    for ax in range(3): _, a, b = sm[ax]; face = np.minimum(face, np.minimum(uvw[:, ax] - a, b - uvw[:, ax]))
    d = np.sign(o) * np.minimum(np.abs(o), np.maximum(face, 0) + .06)
    if groove and groove[0]:   # some of the big upright joints have been washed open
        for ax in (0, 2):
            i, a, b = big[ax]; gw = groove[1] * (1 + .5 * n3(q, 9, seed + 71)); lo_ = np.where(h1(i, seed + 72 + ax) < groove[0], uvw[:, ax] - a, 1e3); hi_ = np.where(h1(i + 1, seed + 72 + ax) < groove[0], b - uvw[:, ax], 1e3); g = np.minimum(lo_, hi_) - gw; d = np.where(b0[near] < groove[2] * (.5 + h1(i, seed + 75)), np.minimum(d, g), d)
    Rk = b0.copy(); Rk[near] = o; Rk = Rk.reshape(sh); D[near] = d; T[near] = np.clip(.5 + .16 * hs + .13 * hb + .12 * hv, 0, 1); D = D.reshape(sh); T = T.reshape(sh)
    if keep is not None: D = np.minimum(D, keep(p[:, 0], p[:, 1], p[:, 2]).reshape(sh).astype(f4))
    G = np.full(sh, .5, f4)
    D0 = D.copy() if loose else D
    for k in loose or []: stone(M, D, T, *k)
    if loose: Rk = np.where(D > D0, np.maximum(D, 1), Rk)
    if soil is not None: s_ = soil(p[:, 0], p[:, 1], p[:, 2]).reshape(sh).astype(f4); G = np.clip(.5 + (s_ - Rk) * .6, .5, 1).astype(f4); G[(s_ < -3)] = .5; D = np.maximum(D, s_)
    D = tidy(D, lo[1], cell)
    if blur: D = nd.gaussian_filter(D, blur)
    if rough: D = D + (rough * cell * .5 * (n3(p, cell * 2.6, seed + 81) + .6 * n3(p, cell * 5.7, seed + 82)) * (1 if blocky is None else .22 + .78 * blocky(p[:, 0], p[:, 1], p[:, 2]))).reshape(sh).astype(f4)
    M.D, M.G, M.T = tidy(D.astype(f4), lo[1], cell), G, T; return M


def tidy(D, y0, cell):
    """Nothing hangs in the air: keep what stands on the bottom, or is big."""
    S = D > 0; thin = S & ~nd.binary_opening(S, np.ones((2, 2, 2), bool)); D[thin] = -cell * .4; lab, nl = nd.label(D > 0)
    if nl > 1: lowk = np.unique(lab[:, :max(2, int((1.5 - y0) / cell)), :]); cnt = np.bincount(lab.ravel()); bad = np.ones(nl + 1, bool); bad[lowk] = False; bad[cnt > .2 * cnt[1:].max()] = False; bad[cnt < 9] = True; bad[0] = False; D[bad[lab]] = -cell * .5
    return D


def stone(M, D, T, x, y, z, r, seed, flat=.75, kind=0):
    """A boulder (kind 0) or a fallen block (kind 1) added to a field."""
    g = np.random.default_rng(seed); c = V(x, y, z); a = np.maximum(0, np.floor((c - r * 1.8 - M.lo) / M.cell)).astype(int); b = np.minimum(M.n, np.ceil((c + r * 1.8 - M.lo) / M.cell) + 1).astype(int)
    if (b <= a).any(): return
    s = tuple(slice(i, j) for i, j in zip(a, b)); P = np.stack(np.meshgrid(*[M.ax[i][s[i]] for i in range(3)], indexing='ij'), -1) - c; R = euler(g.uniform(0, 6.3), g.normal() * .4, g.normal() * .4); q = P @ R
    if kind: h = r * V(g.uniform(.6, 1.1), g.uniform(.45, .8), g.uniform(.6, 1.)); e = np.abs(q) - h * .82; d = -(np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - h.min() * .18)
    else:
        q = q / V(1, flat, 1); d = r - np.linalg.norm(q, axis=-1)
        for _ in range(9): n = unit(g.normal(size=3)); d = np.minimum(d, r * g.uniform(.62, .9) - q @ n)
    n = D[s]; w = d > n; n[w] = d[w]; T[s][w & (d > -M.cell)] = g.uniform(.38, .62)
def scree(plan, n, seed, y=(-1.5, 1.2), out=(-1, 9), r=(1.3, 4.2), xr=None, blocks=.5):
    """Boulders and fallen blocks round the foot of an outline."""
    g = np.random.default_rng(seed); A = plan.a; X, Z = np.meshgrid(plan.x0 + np.arange(A.shape[0]) * plan.cell, plan.z0 + np.arange(A.shape[1]) * plan.cell, indexing='ij'); m = (A < -out[0]) & (A > -out[1])
    if xr: m &= (X > xr[0]) & (X < xr[1])
    I = np.argwhere(m); o = []
    if not len(I): return o
    clump = noise3(np.stack([X, 0 * X, Z], -1) / 21., seed)[m]; w = np.clip(clump + .25, .02, 1) ** 1.5; w /= w.sum()
    for k in g.choice(len(I), min(n, len(I)), replace=False, p=w): i, j = I[k]; e = -A[i, j]; q = r[0] + (r[1] - r[0]) * g.random() ** 2.2 * (1 - .5 * max(0, e) / out[1]); o.append((X[i, j], g.uniform(*y) - max(0, e) * .16, Z[i, j], q, int(g.integers(1 << 30)), g.uniform(.6, .9), int(g.random() < blocks)))
    return o


def skin(M, tris=True):
    v, n, t = nets(M.D, M.lo, M.cell); ins = v - n * M.cell * .7; tone = M.sample(M.T, ins, 0); turf = M.sample(M.G, v - n * .3, 1); return v, n, t, tone, turf


def cached(name, src, fn):
    """Keep a slow result until the code that made it changes."""
    if not CACHE: return fn()
    os.makedirs(CACHE, exist_ok=True); h = hashlib.sha1((name + src).encode()).hexdigest()[:16]; f = f'{CACHE}/{name}-{h}.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    r = fn(); [os.remove(f'{CACHE}/{x}') for x in os.listdir(CACHE) if x.startswith(name + '-')]; pickle.dump(r, open(f, 'wb'), protocol=4); return r
