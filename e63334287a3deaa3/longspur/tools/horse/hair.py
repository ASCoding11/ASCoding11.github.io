"""Longspur's horse, step three: the long hair. The source model's mane and tail are 177,000 triangles of loose strands,
far too many for a game, so they are left out and made again here as a few hundred flat cards that carry a picture of
strands: a mane lying down one side of the neck, a forelock between the ears, and a tail hung from the dock.

A card's `mat` is [how freely it swings (0 at the root, 1 at the tip), a random number, 0 mane / 1 tail, a shade]."""
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree


def zbuf(pos, idx, ax, lo, hi, res, depth):
    """The furthest the surface reaches along axis `depth` over a grid of the other two axes `ax` (-1e9 where there is none)."""
    n0 = int(round((hi[0] - lo[0]) / res)); n1 = int(round((hi[1] - lo[1]) / res)); out = np.full((n1, n0), -1e9, np.float32); p = (pos[:, ax] - lo) / res; d = pos[:, depth]
    keep = (p[idx].max(1) >= 0).all(1) & (p[idx][:, :, 0].min(1) <= n0) & (p[idx][:, :, 1].min(1) <= n1)
    for a, b, c in idx[keep]:
        A, B, C = p[a], p[b], p[c]; x0 = max(int(np.floor(min(A[0], B[0], C[0]))), 0); x1 = min(int(np.ceil(max(A[0], B[0], C[0]))), n0 - 1); y0 = max(int(np.floor(min(A[1], B[1], C[1]))), 0); y1 = min(int(np.ceil(max(A[1], B[1], C[1]))), n1 - 1)
        den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if x1 < x0 or y1 < y0 or abs(den) < 1e-12: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); l0 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / den; l1 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / den; l2 = 1 - l0 - l1
        m = (l0 >= -0.05) & (l1 >= -0.05) & (l2 >= -0.05); v = l0 * d[a] + l1 * d[b] + l2 * d[c]; sub = out[y0:y1 + 1, x0:x1 + 1]; sub[m] = np.maximum(sub[m], v[m])
    return out


class Grid:
    def __init__(s, g, lo, res): s.g, s.lo, s.res = g, np.asarray(lo, float), res
    def __call__(s, a, b, miss=0.0):
        i = int((a - s.lo[0]) / s.res); j = int((b - s.lo[1]) / s.res)
        if i < 0 or j < 0 or j >= s.g.shape[0] or i >= s.g.shape[1]: return miss
        v = s.g[j, i]; return miss if v < -1e8 else float(v)


def strands(n=512, cols=4):
    """The picture every card carries: `cols` different locks side by side, roots at the top. RGB how light, A where there is
    hair. The first half of the locks are a mane's (thick most of the way down); the rest are a tail's, which thin from a
    third of the way down, so a tail seen from behind frays instead of ending like a board."""
    rng = np.random.default_rng(11); cw = n // cols; A = np.zeros((n, n), np.float32); V = np.zeros((n, n), np.float32); ys = np.arange(n)
    for c in range(cols):
        tail = c >= cols // 2
        for k in range(64 if tail else 46):
            x0 = c * cw + rng.uniform(0.05, 0.95) * cw; ln = rng.uniform(0.3, 1.0) if tail else rng.uniform(0.55, 1.0) ** 0.7; w = rng.uniform(1.3, 2.6); sh = rng.uniform(0.55, 1.0); ph = rng.uniform(0, 6.28); amp = rng.uniform(1, 5); fr = rng.uniform(1.5, 4)
            xs = x0 + amp * np.sin(ys / n * fr * 3 + ph) * (ys / n); xs = np.clip(xs, c * cw + 2, (c + 1) * cw - 3); t = ys / (n * ln); wid = w * np.clip(1.15 - t, 0, 1) ** 0.6
            for y in range(int(n * ln)):
                xa = int(xs[y] - wid[y] - 1); xb = int(xs[y] + wid[y] + 2); px = np.arange(xa, xb); cov = np.clip(wid[y] + 0.5 - abs(px - xs[y]), 0, 1); m = cov > A[y, xa:xb]; A[y, xa:xb][m] = cov[m]; V[y, xa:xb][m] = sh
        # the lock is thick at the root: close its top
        top = int(n * (0.1 if tail else 0.22)); f = np.clip(1 - ys[:top] / top, 0, 1)[:, None] ** 0.8; band = A[:top, c * cw:(c + 1) * cw]; edge = np.clip(np.minimum(np.arange(cw), cw - 1 - np.arange(cw)) / 5.0, 0, 1)[None, :]
        A[:top, c * cw:(c + 1) * cw] = np.maximum(band, f * edge); grain = 0.62 + 0.3 * ndi.gaussian_filter(rng.random((top, cw)), (6, 0.8)); Vb = V[:top, c * cw:(c + 1) * cw]; Vb[band < 0.3] = grain[band < 0.3]
    V = np.where(A > 0.02, V, 0.75); u8 = lambda a: np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    return np.dstack([u8(V), u8(V), u8(V), u8(A)])


def build(body, seed=5):
    pos, idx, names, J = body['pos'], body['idx'], body['names'], body['joints']; rng = np.random.default_rng(seed); tree = cKDTree(pos); wt = body['wt']
    side = Grid(zbuf(pos, idx, [2, 1], (-0.3, 0.9), (1.2, 2.1), 0.01, 0), (-0.3, 0.9), 0.01)          # how far out the left side is, by (z, y)
    topm = Grid(zbuf(pos, idx, [0, 2], (-0.2, -0.3), (0.2, 1.3), 0.005, 1), (-0.2, -0.3), 0.005)         # how high the top is, by (x, z)
    # the same for the skull alone. The ears lean in over the forelock, and locks laid on `topm` climbed them: leave the
    # ear flaps out, and close the hole each leaves in the top of the head
    ears = wt[:, names.index('earL')] + wt[:, names.index('earR')]; skull = zbuf(pos, idx[(ears[idx] < 0.5).all(1)], [0, 2], (-0.2, -0.3), (0.2, 1.3), 0.005, 1)
    tops = Grid(ndi.grey_closing(skull, size=(19, 19)), (-0.2, -0.3), 0.005)
    P, N, U, M, Wi = [], [], [], [], []; T = []
    def card(pts, nrm, sway, kind, col=None, flip=None, shade=None, w_at=None, v0=0.0, lash=None):
        """pts: rows of (left point, right point) from root to tip. w_at: per row, the body point whose bones the row follows.
        v0: how far down the picture the card starts (the top of each lock is painted solid, for a root that shows).
        lash: for an eyelash, how far its lid turns when the eye shuts, as a share of 1.5 radians, for its left and
        right edge: it is stored where a lock keeps its own random number, with kind 0.5 to mark it."""
        base = len(P); col = (2 if kind else 0) + rng.integers(0, 2) if col is None else col; fl = rng.random() < 0.5 if flip is None else flip; sh = rng.uniform(0.75, 1.0) if shade is None else shade; r = rng.random(); n = len(pts)
        for j, (a, b) in enumerate(pts):
            v = j / (n - 1)
            for k, q in enumerate((a, b)):
                u = (col + (k if not fl else 1 - k)) / 4.0; u = u + (0.004 if (k == 0) != fl else -0.004); P.append(q); N.append(nrm[j] if np.ndim(nrm[0]) else nrm); U.append([u, (v0 + (1 - v0) * v) * 0.985 + 0.008]); M.append([sway[j], r, kind, sh] if lash is None else [0.0, lash[k], 0.5, sh]); Wi.append(w_at[j])
            if j: p = base + j * 2; T.extend([[p - 2, p - 1, p + 1], [p - 2, p + 1, p]])
    # ---- the crest: the top of the neck from between the ears to the withers
    ih, ic = names.index('head'), names.index('scapL'); z0, z1 = J[ic][2] - 0.02, J[ih][2] + 0.035; zs = np.arange(z1, z0, -0.004); crest = np.array([[0, topm(0.0, z), z] for z in zs]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(crest, axis=0), axis=1))]; total = d[-1]
    at = lambda s: np.array([np.interp(s, d, crest[:, k]) for k in range(3)])
    def mane(s, L, w, off, sgn, rows=6, lean=0.0):
        c = at(s); t = at(min(s + 0.01, total)) - at(max(s - 0.01, 0)); t /= np.linalg.norm(t); pts = []; wa = []; nr = []; jit = rng.uniform(0.0, 0.012)      # where the lock is rooted: a little past the middle of the crest
        for j in range(rows):
            f = j / (rows - 1); dd = L * f; row = []
            for e in (-0.5, 0.5):
                r = c + t * w * e; y = r[1] - dd + 0.006; z = r[2] - lean * dd; x = side(z, y) + off * (0.5 + f) if j else 0.0; x = max(x, 0.0) if j else 0.0
                if j == 1: x = min(x, 0.035)                                   # over the top of the crest before it falls
                row.append(np.array([sgn * x if j else -sgn * jit, y + (0.003 if j == 0 else 0), z]))
            pts.append(row); mid = (row[0] + row[1]) / 2; wa.append(np.array([sgn * max(side(mid[2], mid[1]), 0.0), mid[1], mid[2]])); nr.append(np.array([sgn * 0.85, 0.5, 0.0]))
        card(pts, nr, [min(1.0, (j / (rows - 1)) ** 1.5) for j in range(rows)], 0, w_at=wa)
    # long layer down the off (right) side, a shorter one over it, and a thin short fall on the near side
    for k, s in enumerate(np.arange(0.035, total - 0.02, 0.042)):
        f = s / total; L = (0.19 + 0.09 * np.sin(np.pi * min(f * 1.15, 1.0))) * rng.uniform(0.9, 1.08) * (1 - 0.35 * max(0, f - 0.8) / 0.2)
        mane(s, L, 0.105, 0.012, -1, lean=rng.uniform(-0.08, 0.1)); mane(min(s + 0.021, total - 0.01), L * 0.7, 0.10, 0.022, -1, lean=rng.uniform(-0.1, 0.12))
        if k % 2 == 0: mane(s + 0.01, L * 0.36, 0.11, 0.012, 1, rows=4, lean=rng.uniform(-0.1, 0.1))
    # ---- the forelock: a tuft rooted in a short strip down the middle of the poll, between the ears, lying forward down
    # the forehead to about the eyes and swept a little to the off side. Three layers of narrow locks: the ones rooted
    # furthest back are the longest and lie over the others, and every lock leans in toward the same tip, so the tuft
    # narrows to a point instead of spreading like a fringe. The upper two layers are tilted, their inner edge raised off
    # the skin, so the tuft has a side to it: laid flat, it could not be seen from beside the horse at all
    a, b = body['bones'][ih]; fwd = (b - a) / np.linalg.norm(b - a); p0 = at(0.0); zr = J[names.index('earL')][2] - 0.035; rows = 9; tipx = -0.014
    for k in range(22):
        layer = k % 3; f = ((k * 0.618034 + 0.31) % 1.0) * 2 - 1; x0 = f * 0.023 + rng.uniform(-0.003, 0.003); z0 = zr + (0.030, 0.014, -0.002)[layer] + rng.uniform(-0.006, 0.006)
        L = rng.uniform(*((0.13, 0.17), (0.19, 0.23), (0.24, 0.285))[layer]) * (1 - 0.25 * abs(f)); w = rng.uniform(0.030, 0.040); xt = tipx * L / 0.26 + f * 0.018 + rng.uniform(-0.007, 0.007); high = rng.uniform(0.7, 1.25)
        ang = np.arctan2(xt - x0, L * fwd[2]); bend = rng.uniform(-0.12, 0.12); tilt = np.radians(rng.uniform(28, 48)) if layer else 0.0; sgn = 1.0 if f >= 0 else -1.0; pts = []; wa = []; sway = []; c = np.array([x0, 0, z0])
        for j in range(rows):
            t = j / (rows - 1); th = ang + bend * (t * t - 0.33); dirn = np.array([np.sin(th), 0, np.cos(th)]); acr = np.array([np.cos(th), 0, -np.sin(th)])
            if j: c = c + dirn * (L / (rows - 1) * fwd[2])
            # lifted where it leaves the poll, close to the skin lower down; the root itself is under the skin
            ww = w * (1 - 0.68 * t ** 1.4); lift = (0.002, 0.0045, 0.007)[layer] + (0.004 + 0.002 * layer) * high * (1 - 0.5 * f * f) * np.exp(-((t - 0.16) / 0.12) ** 2) + 0.003 * np.sin(np.pi * t) - 0.010 * (j == 0); row = []
            for e in (-0.5, 0.5):
                q = c + acr * ww * e * np.cos(tilt); q[1] = tops(q[0], q[2], p0[1]) + lift + ww * np.sin(tilt) * (0.5 - e * sgn) * min(1.0, j / 1.5); row.append(q)
            pts.append(row); wa.append((row[0] + row[1]) / 2); sway.append(0.5 * t ** 1.5)
        card(pts, np.array([0, 0.8, 0.6]), sway, 0, shade=rng.uniform(0.7, 0.8) if layer == 0 else rng.uniform(0.82, 0.95), w_at=wa, v0=0.15)
    # ---- eyelashes: a short thick fringe along each upper lid, pointing out and down over the eye
    for e in body['balls']:
        rim, c, n, ea, eb = e['rim'], e['c'], e['n'], e['a'], e['b']; cm = rim.mean(0); ph = np.arctan2((rim - cm) @ eb, (rim - cm) @ ea); o = np.argsort(ph); ph, rim = ph[o], rim[o]
        edge = lambda t: np.array([np.interp(t, ph, rim[:, k]) for k in range(3)]); ts = np.linspace(np.radians(14), np.radians(168), 9); turn = lambda t: float(np.interp(t, ph, e['rim_up'][o])) / 1.5
        for k in range(len(ts) - 1):
            pts = []
            for j, (out, drop) in enumerate(((0.0, 0.0), (0.55, 0.12), (1.0, 0.42))):
                row = []
                for t in (ts[k], ts[k + 1]):
                    r0 = edge(t); mid = np.sin(np.pi * (t - ts[0]) / (ts[-1] - ts[0])); ln = 0.004 + 0.009 * mid ** 0.7; rad = r0 - cm; rad /= np.linalg.norm(rad)
                    row.append(r0 + (n * 0.62 + rad * 0.12) * ln * out - eb * ln * (0.55 * out + drop) + n * 0.0006)
                pts.append(row)
            card(pts, n * 0.9 + eb * 0.3, [0.0, 0.0, 0.0], 0, shade=0.5, w_at=[(r[0] + r[1]) / 2 for r in pts], lash=(turn(ts[k]), turn(ts[k + 1])))
    n_mane = len(P)
    # ---- the tail: locks hung round the dock
    chain = np.array([J[names.index(n)] for n in ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')] + [body['bones'][names.index('tail5')][1]]); dk = chain[:3]
    def dock_at(t):
        t = t * 2; i = min(int(t), 1); f = t - i; return dk[i] + (dk[i + 1] - dk[i]) * f, (dk[i + 1] - dk[i]) / np.linalg.norm(dk[i + 1] - dk[i])
    rings = [(0.1, 5, 0.046, 0.9), (0.32, 6, 0.043, 1.0), (0.55, 6, 0.038, 1.0), (0.78, 5, 0.032, 1.0), (0.97, 4, 0.02, 1.0), (1.0, 2, 0.004, 1.0)]
    for t, n, r0, lf in rings:
        c, tang = dock_at(t)
        for k in range(n):
            ph = (k + 0.5) / n * 2 - 1; ph = ph * np.radians(125) + rng.uniform(-0.12, 0.12); rad = np.array([np.sin(ph), 0, -np.cos(ph)]); root = c + rad * r0; tipy = rng.uniform(0.36, 0.56) + 0.12 * (1 - t); L = (root[1] - tipy) * lf; rows = 9; w = rng.uniform(0.085, 0.11)
            acr = np.array([np.cos(ph), 0, np.sin(ph)]); pts = []; nr = []
            for j in range(rows):
                s = j / (rows - 1); fl = 0.07 * (1 - np.exp(-5 * s)) * (1 - 0.45 * s * s) * (0.5 + 0.5 * abs(np.cos(ph))); q = root + rad * fl + tang * 0.05 * np.exp(-4 * s) * s * 4 + np.array([0, -L * s, 0]); q[2] -= 0.03 * s * (1 - s) * 4
                ww = w * (0.55 + 0.45 * np.sin(np.pi * min(s * 1.6 + 0.2, 1.0))) * (1 - 0.35 * s); pts.append([q - acr * ww / 2, q + acr * ww / 2]); nr.append(rad * 0.9 + np.array([0, 0.25, 0]))
            card(pts, nr, [min(1.0, s ** 1.2) for s in np.linspace(0, 1, rows)], 1, w_at=[None] * rows)
        # a few locks inside the others, turned every way, so the tail has a middle from any side
        for k in range(3 if t < 0.9 else 0):
            ph = rng.uniform(-np.pi, np.pi); rad = np.array([np.sin(ph), 0, -np.cos(ph)]); acr = np.array([np.cos(ph), 0, np.sin(ph)]); root = c + rad * r0 * 0.3; L = root[1] - rng.uniform(0.4, 0.62); rows = 7; w = rng.uniform(0.07, 0.09); pts = []; nr = []
            for j in range(rows):
                sj = j / (rows - 1); q = root + tang * 0.05 * np.exp(-4 * sj) * sj * 4 + np.array([0, -L * sj, 0]); q[2] -= 0.03 * sj * (1 - sj) * 4; ww = w * (1 - 0.3 * sj); pts.append([q - acr * ww / 2, q + acr * ww / 2]); nr.append(np.array([0, 0.3, -0.95]))
            card(pts, nr, [min(1.0, sj ** 1.2) for sj in np.linspace(0, 1, rows)], 1, shade=rng.uniform(0.6, 0.8), w_at=[None] * rows)
    P = np.array(P); N = np.array(N); N /= np.linalg.norm(N, axis=1, keepdims=True); U = np.array(U); M = np.array(M); T = np.array(T); nb = len(names); W = np.zeros((len(P), nb))
    # bones: mane and forelock follow the skin under them; the tail follows its chain by height
    q = np.array([Wi[i] for i in range(n_mane)]); _, near = tree.query(q); W[:n_mane] = wt[near]; ti = [names.index(n) for n in ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')]
    for i in range(n_mane, len(P)):
        y = P[i, 1]; k = int(np.searchsorted(-chain[:5, 1], -y)) - 1
        if k < 0: W[i, ti[0]] = 1
        elif k >= 4: W[i, ti[4]] = 1
        else: f = (chain[k, 1] - y) / (chain[k, 1] - chain[k + 1, 1]); W[i, ti[k]] = 1 - f; W[i, ti[k + 1]] = f
    return dict(pos=P, nrm=N, uv=U, mat=M, idx=T, wt=W, mane=n_mane)
