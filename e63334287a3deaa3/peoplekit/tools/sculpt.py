"""Sculpts the avatars' heads and takes the light out of their skin. The avatars' heads are smooth, soft shapes that lean on a photograph for
every feature, and a photograph brings its own light with it, so in a game they look like a face pasted on a ball. Here the two are parted:

  relief()   the avatars' fine surface (sockets, lids, nostrils, lips, folds, ear) is turned from a tilt into real height, in metres
  shape()    the mesh is cut finer where that height needs it and moved there, so features catch the light and show in outline
  ao()       how much of the sky each point of the shaped head can see: the only shading that is kept in a picture, and on its own
  delight()  the avatar's real skin with the light and shade of its photograph taken out: pores, freckles, brows, lashes, stubble and lips stay
  warp()     where a point of the avatar's picture goes in ours: the face gets about 2.5 times the room, the scalp and neck less

people.py calls these for a head whose cast entry has `sculpt` (see cast.py). Everything is worked out on a square picture N texels wide."""
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.fft import dctn, idctn
G = ndimage.gaussian_filter
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lum = lambda a: a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
N = 1024

def fit(a, n=N):
    k = n / a.shape[0]
    return ndimage.zoom(a, (k, k) + (1,) * (a.ndim - 2), order=1) if k > 1 else np.asarray(a).reshape(n, a.shape[0] // n, n, a.shape[1] // n, *a.shape[2:]).mean((1, 3)) if k < 1 else np.asarray(a)

class Head:
    """what is known about one head: P where each texel is, Q which way it faces, skin which texels are its skin, and where its features are"""
    def __init__(s, P, Q, used, eyes, seed, woman, hair=None):
        s.P = fit(P).astype(np.float32); q = fit(Q); s.Q = (q / np.maximum(1e-6, np.linalg.norm(q, axis=-1, keepdims=True))).astype(np.float32)
        s.v, s.u = np.meshgrid((np.arange(N) + .5) / N, (np.arange(N) + .5) / N, indexing='ij'); s.used = fit(used.astype(np.float32)) > 0.5
        s.skin = s.used & ((s.v < 0.6) | (s.u > 0.36)) & ~((s.v > 0.66) & (s.u > 0.64)); s.R = np.random.default_rng(seed); s.woman = woman
        s.ex = abs(eyes[0][0]); s.ey = (eyes[0][1] + eyes[1][1]) / 2; s.ez = (eyes[0][2] + eyes[1][2]) / 2
        s.seam = ((1 - ss(0.012, 0.030, np.abs(s.u - 0.5))) * (1 - ss(0.185, 0.215, s.v))).astype(np.float32)      # where the picture is sewn up, at the top of the forehead: a groove in the tilt picture
        x, y, z = s.P[..., 0], s.P[..., 1], s.P[..., 2]; mid = s.skin & (np.abs(x) < 0.006) & (s.v < 0.6)
        n = mid & (np.abs(y - s.ey + 0.04) < 0.02); i = np.argmax(np.where(n, z, -9)); s.nose = s.P.reshape(-1, 3)[i].copy(); s.hair = fit(hair.astype(np.float32)) if hair is not None else np.zeros((N, N), np.float32)      # hair: a sheet of it that is one piece with the skin (a pony tail), kept as it is

def relief(H, nm):
    """nm: the surface's tilt (r across, g up, 0-255). Height in metres: the tilt added up over the whole head, less its broadest swells (the mesh has those)"""
    n = fit(nm[..., :3].astype(np.float32)) / 127.5 - 1; nz = np.sqrt(np.clip(1 - n[..., 0] ** 2 - n[..., 1] ** 2, 0.05, 1)); w = G(ndimage.binary_erosion(H.skin, iterations=3).astype(np.float32), 2) * (1 - H.seam)
    du = np.linalg.norm(np.gradient(H.P, axis=1), axis=-1); dv = np.linalg.norm(np.gradient(H.P, axis=0), axis=-1); lim = 0.0012
    gx = -n[..., 0] / nz * np.minimum(du, lim) * w; gy = n[..., 1] / nz * np.minimum(dv, lim) * w
    f = np.zeros((N, N)); f[:, :-1] += gx[:, :-1]; f[:, 1:] -= gx[:, :-1]; f[:-1] += gy[:-1]; f[1:] -= gy[:-1]
    k = np.cos(np.pi * np.arange(N) / N); d = 2 * (k[None] + k[:, None]) - 4; d[0, 0] = 1; F = dctn(f, norm='ortho') / d; F[0, 0] = 0; h = idctn(F, norm='ortho')
    m = H.skin.astype(np.float32); s = 70; h = h - G(h * m, s) / (G(m, s) + 1e-3); b = G(h, 14); h = b + 0.0015 * np.tanh((h - b) / 0.0015); return (h * w * 0.8).astype(np.float32)      # (no single groove deeper than a face has)

def ao(H, h):
    """how open each point is to the sky (0 shut in, 1 open), looked for along the skin in 12 directions out to about 3 cm"""
    M = 512; Q = fit(H.Q, M); w = fit(H.skin.astype(np.float32), M)[..., None]; P = G(fit(H.P, M) * w, (3.5, 3.5, 0)) / (G(w, (3.5, 3.5, 0)) + 1e-3) + Q * fit(h, M)[..., None]      # (rounded, or the mesh's flat pieces show in the shade)
    a = np.gradient(P, axis=1); b = np.gradient(P, axis=0); n = np.cross(a, b); n /= np.maximum(1e-9, np.linalg.norm(n, axis=-1, keepdims=True)); n *= np.sign((n * Q).sum(-1, keepdims=True)); ok = fit(H.skin.astype(np.float32), M) > 0.5
    tot = np.zeros((M, M), np.float32); D = 12
    for i in range(D):
        t = 2 * np.pi * (i + 0.5) / D; top = np.zeros((M, M), np.float32)
        for r in (1, 2, 3, 5, 8, 12, 18, 26, 36, 48):
            dx, dy = int(round(np.cos(t) * r)), int(round(np.sin(t) * r)); q = np.roll(P, (-dy, -dx), (0, 1)) - P; L = np.linalg.norm(q, axis=-1) + 1e-6; s = (q * n).sum(-1) / L
            s = np.where(np.roll(ok, (-dy, -dx), (0, 1)), s, 0) * np.clip(1.35 - L / 0.032, 0, 1); top = np.maximum(top, s)
        tot += np.clip(top - 0.06, 0, 1)
    o = 1 - np.clip(tot / D * 1.35, 0, 0.8); o = fit(G(np.where(ok, o, 1), 1.0), N); fine = G(h, 1.0) - G(h, 4)
    return (o * np.where(H.skin, np.clip(1.04 + fine / 0.0008, 0.6, 1.0), 1)).astype(np.float32)      # (and the narrow creases, which are too small to be looked for)

# the face is a quarter of the avatars' picture and the back of the head most of it: before the picture is made small, both ways of it are stretched so the face gets the room
WARP = {}
def _warp(knots, dens):
    t = np.linspace(0, 1, 4097); d = np.interp(t, knots, dens); d = ndimage.gaussian_filter1d(d, 60, mode='nearest'); c = np.r_[0, np.cumsum((d[1:] + d[:-1]) / 2)]; return t, c / c[-1]
WARP['u'] = _warp([0, 0.15, 0.20, 0.31, 0.35, 0.65, 0.69, 0.80, 0.85, 1], [0.5, 0.5, 0.95, 0.95, 1.6, 1.6, 0.95, 0.95, 0.5, 0.5]); WARP['v'] = _warp([0, 0.13, 0.19, 0.47, 0.52, 1], [0.7, 0.7, 1.7, 1.7, 0.72, 0.72])
def warp(uv):
    """where a place in the avatar's picture (u across, v down) is in the one that is saved"""
    return np.stack([np.interp(uv[..., 0], *WARP['u']), np.interp(uv[..., 1], *WARP['v'])], -1)
def stretch(a, n):
    """the picture a, n texels wide, with the face given its room"""
    A = a.shape[0]; q = (np.arange(4 * n) + .5) / (4 * n); u, v = np.interp(q, WARP['u'][1], WARP['u'][0]), np.interp(q, WARP['v'][1], WARP['v'][0]); a = np.asarray(a, np.float32); three = a.ndim == 3
    if not three: a = a[..., None]
    y = np.clip(v * A - .5, 0, A - 1.001); i = y.astype(int); f = (y - i)[:, None, None]; r = (a[i] * (1 - f) + a[i + 1] * f).reshape(n, 4, A, -1).mean(1); x = np.clip(u * A - .5, 0, A - 1.001); i = x.astype(int); f = (x - i)[None, :, None]; r = (r[:, i] * (1 - f) + r[:, i + 1] * f).reshape(n, n, 4, -1).mean(2)
    return r if three else r[..., 0]

def look(a, uv):
    """a picture's value at places in it (u across, v down, 0-1)"""
    return ndimage.map_coordinates(np.asarray(a, np.float32), [uv[:, 1] * a.shape[0] - .5, uv[:, 0] * a.shape[1] - .5], order=1, mode='nearest')

def surface(H, nm, Z, o):
    """the tilt picture (r across, g up, b gloss, 0-255): the relief a little stronger than it was, with pores, lip creases and hair laid in, and a shine that goes by place"""
    A = nm.shape[0]; k = A // N; big = lambda a: ndimage.zoom(a, k, order=1) if k > 1 else a; w = big((H.skin * (1 - Z['scalp'])).astype(np.float32)); au = np.abs(H.u - 0.5); v = H.v
    e = (nm[..., :2] - 128) * (1 - big(H.seam))[..., None] * (1 - 0.85 * big(np.clip(G(Z['scalp'].astype(np.float32), 5) * 2.5, 0, 1) * (1 - Z['scalp']) * ss(0.115, 0.135, H.v) * (1 - ss(0.24, 0.27, H.v))))[..., None]; q = np.linalg.norm(e, axis=-1) * 1.2 + 1e-3; e = e * (1 - w + w * 1.2 * 62 * np.tanh(q / 62) / q)[..., None]; pit = noise(H.R, A, 5) * 0.4      # (the finest pores are the game's own: rpPores() in people.js)
    crease = noise(H.R, A, 2.4); lp = big(Z['lips']); por = big(0.4 + 0.6 * np.exp(-(au / 0.06) ** 2 - ((v - 0.33) / 0.05) ** 2)); hair = big(np.clip(Z['brow'] + Z['beard'], 0, 1))
    hh = pit * por * w * (1 - lp) * (1 + 1.6 * hair) * 0.9 + lp * ndimage.gaussian_filter(crease, (3.5, 0)) * 2.2; e = e - np.stack([np.gradient(hh, axis=1), -np.gradient(hh, axis=0)], -1) * 5
    sp = lambda cu, cv, ru, rv: np.exp(-((au - cu) / ru) ** 2 - ((v - cv) / rv) ** 2); g = 44 + 34 * sp(0, 0.325, 0.022, 0.05) + 20 * sp(0, 0.19, 0.09, 0.05) + 14 * sp(0, 0.455, 0.03, 0.02) + 12 * sp(0.095, 0.32, 0.03, 0.02) + 10 * sp(0.069, 0.262, 0.03, 0.01) + noise(H.R, N, 7) * 4
    g = (g * (1 - Z['lips']) + 88 * Z['lips']) * (0.4 + 0.6 * o) * (1 - 0.55 * np.clip(Z['beard'] + Z['brow'], 0, 1)); b = nm[..., 2] * (1 - w) + big(g.astype(np.float32)) * w; return np.dstack([np.clip(e + 128, 0, 255), np.clip(b, 0, 255)]).astype(np.float32)

def shape(H, h, m, balls, neck, weld=2e4, more=5200, scalp=None):
    """m: a head's mesh as people.py has it (pos, nrm, uv in the square picture, mat, jnt, wgt, idx, mv). Edges are halved where the height between their ends is not a
    straight line, or where they show as corners in outline; then every point moves out or in by the height at it. `nrm` stays the smooth shape's, which the tilt picture is drawn on."""
    J = m['jnt'].max() + 1; D = np.zeros((len(m['pos']), J), np.float32); np.add.at(D, (np.arange(len(D))[:, None], m['jnt']), m['wgt']); mv = m['mv']; keys = list(mv) if mv else []
    A = np.concatenate([m['pos'], m['nrm'], m['uv'], m['mat'], D] + [mv[k] for k in keys], 1).astype(np.float64); T = m['idx'].reshape(-1, 3).copy(); f0 = len(T)
    at = lambda uv: ndimage.map_coordinates(hs, [uv[:, 1] * N - .5, uv[:, 0] * N - .5], order=1, mode='nearest'); hs = G(h, 0.8) * (1 - 0.6 * G((np.hypot((np.abs(H.u - 0.5) - 0.250) / 0.055, (H.v - 0.355) / 0.085) < 1).astype(np.float32), 8));      # (an ear is thin: all of that would turn it inside out)
    hs = hs * ss(0.95, 1.9, np.hypot((np.abs(H.u - 0.5) - 0.0715) / 0.0290, (H.v - 0.2835) / 0.0125));      # (nor may the edge of a lid move, or the eye closes)
    if scalp is not None: scalp = G(scalp.astype(np.float32), 4); hs = hs * (1 - scalp)      # (hair is its own picture and shells: no use for more triangles under it, and each one is drawn again for every shell)
    hairy = (lambda A: ndimage.map_coordinates(scalp, [A[:, 7] * N - .5, A[:, 6] * N - .5], order=1) > 0.5) if scalp is not None else (lambda A: np.zeros(len(A), bool))
    ok = G(ndimage.binary_erosion(H.skin, iterations=2).astype(np.float32), 1)
    face = lambda A: (A[:, 10] < 0.5) & (ndimage.map_coordinates(ok, [A[:, 7] * N - .5, A[:, 6] * N - .5], order=1) > 0.3)
    for turn in range(3):
        w = np.unique(np.round(A[:, :3] * weld).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); on = face(A); bare = hairy(A)
        E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a, b = A[E[:, 0]], A[E[:, 1]]; L = np.linalg.norm(a[:, :3] - b[:, :3], axis=1)
        bend = np.zeros(len(E))
        for q in (0.25, 0.5, 0.75): bend = np.maximum(bend, np.abs(at(a[:, 6:8] * (1 - q) + b[:, 6:8] * q) - at(a[:, 6:8]) * (1 - q) - at(b[:, 6:8]) * q))
        turnby = np.arccos(np.clip((a[:, 3:6] * b[:, 3:6]).sum(1), -1, 1)); front = (a[:, 2] > H.ez - 0.055) & (a[:, 1] > H.ey - 0.12)
        cost = (bend / 0.00016 + turnby * L * front / 0.0016) * (L > 0.0022) * on[E[:, 0]] * on[E[:, 1]] * ~(bare[E[:, 0]] & bare[E[:, 1]])
        k = np.sort(w[E], 1); k = k[:, 0] * (w.max() + 1) + k[:, 1]; uk, inv = np.unique(k, return_inverse=True); c = np.zeros(len(uk)); np.maximum.at(c, inv, cost); room = max(0, more - (len(T) - f0)) // 3 + 1
        lim = max(1.0, np.sort(c)[-min(room, len(c))]); cut = (c >= lim)[inv].reshape(3, -1).T; mid = {}; new = []; n0 = len(A)
        def half(i, j):
            q = (min(i, j), max(i, j))
            if q not in mid:
                r = (A[i] + A[j]) / 2; nn = r[3:6] / max(1e-9, np.linalg.norm(r[3:6])); p = r[:3]
                r[:3] = p + 0.5 * ((((A[i, :3] - p) @ A[i, 3:6]) * A[i, 3:6] + ((A[j, :3] - p) @ A[j, 3:6]) * A[j, 3:6]) / 2) * (1 if on[i] and on[j] else 0)      # (a rounder middle than the straight edge has)
                r[3:6] = nn; mid[q] = n0 + len(new); new.append(r)
            return mid[q]
        out = []
        for (i, j, l), (e, f, g) in zip(T.tolist(), cut.tolist()):
            s = e + f + g
            if s == 0: out.append((i, j, l)); continue
            while not (e and (s == 1 or (s == 2 and f) or s == 3)): i, j, l, e, f, g = j, l, i, f, g, e
            x = half(i, j)
            if s == 1: out += [(i, x, l), (x, j, l)]; continue
            y = half(j, l)
            if s == 2: out += [(x, j, y), (i, x, y), (i, y, l)]; continue
            z = half(l, i); out += [(i, x, z), (x, j, y), (z, y, l), (x, y, z)]
        T = np.array(out); A = np.concatenate([A, np.array(new).reshape(-1, A.shape[1])]) if new else A
    # moved, the copies of a point along a seam together
    w = np.unique(np.round(A[:, :3] * weld).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); on = face(A).astype(np.float64); c = np.bincount(w) * 1.0
    d = np.bincount(w, at(A[:, 6:8]) * on * ss(neck + 0.012, neck + 0.06, A[:, 1])) / c;      # (not at the edge of the neck, which has to meet every body's)
    nn = np.stack([np.bincount(w, A[:, 3 + i]) for i in range(3)], 1); nn /= np.maximum(1e-9, np.linalg.norm(nn, axis=1, keepdims=True)); p0 = A[:, :3].copy(); A[:, :3] += nn[w] * d[w, None]
    ey = A[:, 10] > 0.5
    for q in balls:      # a lid lies on the ball of the eye, not in it
        q = np.asarray(q); r = np.linalg.norm(A[ey][:, :3] - q, axis=1); r = np.median(r[r < 0.03]) if (r < 0.03).any() else 0.012; v = A[:, :3] - q; L = np.linalg.norm(v, axis=1); was = np.linalg.norm(p0 - q, axis=1); lo = np.minimum(was, r + 0.0006); bad = ~ey & (L < lo) & (on > 0)
        A[bad, :3] = q + v[bad] / L[bad, None] * lo[bad, None]
    Dn = A[:, 12:12 + J]; top = np.argsort(-Dn, 1)[:, :4]; wg = np.take_along_axis(Dn, top, 1); wg[wg < 0.004] = 0; wg /= wg.sum(1, keepdims=True); o = 12 + J
    r = dict(m, pos=A[:, :3], nrm=A[:, 3:6] / np.maximum(1e-9, np.linalg.norm(A[:, 3:6], axis=1, keepdims=True)), uv=A[:, 6:8], mat=A[:, 8:12].astype(np.float32), jnt=np.where(wg > 0, top, 0), wgt=wg, idx=T.reshape(-1))
    r['mv'] = {k: A[:, o + 3 * i:o + 3 * i + 3] for i, k in enumerate(keys)} if mv else None; return r

def noise(R, n, cell):
    k = max(2, int(np.ceil(n / cell)) + 3); g = R.standard_normal((k, k)); y = np.arange(n) / cell + 1; return ndimage.map_coordinates(g, np.meshgrid(y, y, indexing='ij'), order=3, mode='wrap').astype(np.float32)

def zones(H, pic, tone):
    """what the photograph is still asked: how much hair is at each point (scalp, brow, beard, lashes, each on its own) and where the lips are; all 0-1.
    Every avatar's head is laid out the same way in its picture (u across, v down), so a feature is looked for where it is on all of them"""
    x, y, z = H.P[..., 0], H.P[..., 1], H.P[..., 2]; ax = np.abs(x); u, v, f = H.u, H.v, H.skin; au = np.abs(u - 0.5); Lp = lum(pic); Lt = float(tone @ [0.299, 0.587, 0.114])
    fair = (f & (np.abs(Lp / Lt - 1) < 0.35)).astype(np.float32); near = G(Lp * fair, 22) / (G(fair, 22) + 0.02); near = np.maximum(np.where(near > Lt * 0.5, near, Lt), Lt * 0.62); r = Lp / near
    ch = pic / np.maximum(1, pic.sum(-1, keepdims=True)); ct = tone / tone.sum(); dark = 1 - ss(0.46, 0.86, r); soft = lambda m, k=2.0: G(m.astype(np.float32), k)
    ear = soft(np.hypot((au - 0.250) / 0.047, (v - 0.355) / 0.070) < 1, 7); eye = np.hypot((au - 0.0715) / 0.0290, (v - 0.2835 + 0.0012 * ((au - 0.0715) / 0.029)) / np.where(v < 0.2835, 0.0128, 0.0112)); face = soft((au < 0.185) & (v > 0.13) & (v < 0.5), 6)
    band = f & (v > 0.215) & (v < 0.25) & (au > 0.03) & (au < 0.10); ink = float(np.clip(np.percentile(r[band], 6), 0.3, 0.88)); brow = 1 - ss(ink + (1 - ink) * 0.10, ink + (1 - ink) * 0.72, G(r, 0.9))      # (measured against his own darkest brow, for pale ones)
    w = brow * ss(0.222, 0.230, v) * (1 - ss(0.258, 0.266, v)) + 1e-4 * np.exp(-((v - 0.247) / 0.006) ** 2); d1 = lambda a: ndimage.gaussian_filter1d(a, 9); cv = d1((w * v).sum(0)) / d1(w.sum(0)); half = np.interp(au, [0.014, 0.034, 0.06, 0.09, 0.122], [0.0055, 0.0100, 0.0095, 0.0068, 0.0030]) * (0.56 if H.woman else 0.80)      # one tapering line, along the middle of what is dark
    brow = (1 - ss(0.35, 1.30, np.abs(v - cv[None]) / half)) * (0.18 + 0.82 * np.clip(G(brow, 1.5) * 1.3, 0, 1)) * ss(0.008, 0.040, au) * (1 - ss(0.100, 0.122, au)) * f
    lash = (1 - ss(0.35, 0.62, r)) * ss(0.8, 0.95, eye) * (1 - ss(1.3, 1.6, eye)) * (1 - ss(0.284, 0.290, v))
    # lips: a bow above and a fuller curve below, and inside that wherever the skin is redder than round it
    t = np.clip(au / 0.0485, 0, 1); bow = 0.4030 - 0.0172 * (1 - t ** 1.7) ** 0.85 + 0.0032 * np.exp(-(au / 0.009) ** 2); low = 0.4035 + 0.0182 * (1 - t ** 2.2) ** 0.75; form = lambda k: soft((v > bow - k) & (v < low + k) & (au < 0.0485 + k), 1.3)
    red = G(ch[..., 0] - ch[..., 1], 1.5); ring = (form(0.014) > 0.5) & (form(0.006) < 0.5); core = form(-0.004) > 0.6; rr, rc = float(np.median(red[ring])), float(np.median(red[core]))
    k = np.clip((rc - rr - 0.006) / 0.012, 0, 1); lips = form(0.0) * (1 - k) + k * np.maximum(form(-0.001) * 0.75, form(0.004) * ss(rr + (rc - rr) * 0.2, rr + (rc - rr) * 0.7, red))
    line = np.interp(au, [0, 0.02, 0.05, 0.085, 0.12, 0.16, 0.19, 0.3], [0.362, 0.360, 0.366, 0.378, 0.372, 0.345, 0.29, 0.27]).astype(np.float32)
    oval = 1 - ss(0.80, 1.06, (au / 0.205) ** 2.4 + (np.maximum(v - 0.40, 0) / 0.165) ** 2.4); jaw = G(ss(-0.012, 0.016, v - line), 5) * oval * (1 - ear)      # where a beard can grow
    nostril = soft(np.hypot((au - 0.0160) / 0.0088, (v - 0.3540 + (au - 0.016) * 0.12) / 0.0042) < 1, 1.6); under = soft(np.hypot(au / 0.045, (v - 0.350) / 0.012) < 1, 1.5)
    beard = np.where(H.woman, 0, dark * jaw * (1 - under) * (1 - ss(0.15, 0.5, lips)) * 1.0)
    # scalp: outside the face, what is darker than skin or, for pale hair, of another hue or grain
    # (told apart by colour and grain, learned on this very head: its crown is hair, its forehead and cheeks are skin)
    lg = np.log(np.maximum(G(pic, (2.5, 2.5, 0)), 4) / 255); grain = np.log(G(np.abs(Lp - G(Lp, 3)), 5) / np.maximum(G(Lp, 5), 8) + 0.01); X = np.dstack([lg, grain * 0.5]); cr = f & (v < 0.12) & (v > 0.03) & (au < 0.4); sk = f & (((au < 0.06) & (v > 0.16) & (v < 0.20)) | (np.hypot((au - 0.085) / 0.035, (v - 0.36) / 0.03) < 1))
    ma, mb = X[cr].mean(0), X[sk].mean(0); C = np.cov(X[cr].T) * 0.35 + np.cov(X[sk].T) + np.eye(4) * 0.0008; wv = np.linalg.solve(C, ma - mb); pr = (X @ wv - wv @ (ma + mb) / 2) / max(1e-6, wv @ (ma - mb)); odd = np.maximum(dark, ss(-0.22, 0.08, pr)) if wv @ (ma - mb) > 3 else dark; odd = np.maximum(odd, ss(0.36, 0.56, G(odd, 6)))
    inner = np.maximum(soft((au < 0.075) & (v > 0.15) & (v < 0.6), 5), soft((au < 0.128) & (v > 0.20) & (v < 0.6), 4))
    scalp = odd * (1 - inner) * (1 - ear) * (1 - ss(0.34, 0.37, v) * (1 - ss(0.27, 0.30, au))) * (1 - ss(0.44, 0.50, v)); crown = ss(0.085, 0.105, y - H.ey) * ss(0.01, 0.03, H.ez - z) * (wv @ (ma - mb) > 3) * (np.mean(dark[cr]) > 0.5)
    scalp = np.maximum(scalp, np.maximum(G(H.hair, 2), crown) * (1 - ear)); beard = beard * (1 - ss(0.3, 0.7, scalp))
    return {k: G(np.asarray(q, np.float32), 0.6) * f for k, q in dict(scalp=scalp, brow=brow, beard=beard, lash=lash, lips=lips, ear=ear, jaw=jaw, nostril=nostril, eye=1 - ss(0.70, 0.92, eye), rim=np.exp(-((eye - 0.98) / np.where(eye < 0.98, 0.20, 0.09)) ** 2) * (0.22 + 0.78 * (1 - ss(0.277, 0.287, v))) * (1 - 0.85 * ss(0.017, 0.026, au - 0.0715) - 0.6 * ss(0.022, 0.029, 0.0715 - au)), face=face).items()} | {'near': near, 'r': r}

def delight(H, h, o, pic, tone, Z, beard=0.5):
    """the avatar's own skin (2N square) with the light taken out of it. A photograph has its lamps in it: every socket, nostril and jaw is already
    shaded, and shaded again in a game that is what looks pasted on. What of its brightness follows from the way the shaped surface faces, and from how shut in it is,
    is worked out on clean skin and divided out; what is left of slow light and dark is halved. Pores, hairs, freckles, brows and lips are too fine for either, and stay"""
    p = fit(pic); v, au = H.v, np.abs(H.u - 0.5); Lg = np.log(lum(p) + 4); P = G(H.P, (3, 3, 0)) + H.Q * G(h, 1.5)[..., None]; n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); n /= np.maximum(1e-9, np.linalg.norm(n, axis=-1, keepdims=True)); n *= np.where((n * H.Q).sum(-1, keepdims=True) < 0, -1, 1)
    odd = Z['brow'] + Z['beard'] + Z['lips'] + Z['scalp'] + Z['lash'] + Z['eye'] + Z['nostril']; clean = (H.skin & (odd < 0.12) & (v < 0.56) & (Lg > np.log(float(lum(tone)) * 0.42))).astype(np.float32); clean = ndimage.binary_erosion(clean > 0.5, iterations=2).astype(np.float32)
    x, y, z = np.moveaxis(n, -1, 0); B = np.stack([np.ones_like(x), x, y, z, x * x, y * y, x * y, y * z, np.log(np.clip(o, 0.15, 1)), np.log(np.clip(o, 0.15, 1)) ** 2], -1); q = clean > 0.5; w = (0.35 + Z['face'][q])[:, None]
    c = np.linalg.lstsq(B[q] * w, Lg[q] * w[:, 0], rcond=None)[0]; S = B @ c; mid = q & (Z['face'] > 0.8); S = np.clip(S - np.median(S[mid]), -0.8, 0.3); R = Lg - S
    broad = lambda a, k: G(a * clean, k) / (G(clean, k) + 0.02); one = float(np.median(R[mid])); low = np.clip((broad(R - one, 20)) * 0.74, -0.5, 0.4); S = (G(S, 1.5) + low) * (1 - H.seam)
    near = broad(Lg, 5) - float(np.median(Lg[mid])); S = np.where(S < 0, -np.minimum(-S, np.clip(0.04 - near, 0, 1)), np.minimum(S, np.clip(near + 0.06, 0, 1))); S = G(S, 1.2)      # (never past the skin round it: what is a crease on the shape need not have been dark in the photograph)
    S = S + G(np.clip(broad(Lg - S, 4) - float(np.median((Lg - S)[mid])) - 0.05, 0, 1), 1)
    S = np.where(S < 0, S * (1 - 0.92 * ss(0.55, 0.8, beard) * np.clip(G(np.maximum(Z['beard'], Z['jaw'] * np.clip((one - 0.08 - Lg) * 4, 0, 1)), 9) * 2.6, 0, 1)), S)      # (a beard is dark because it is hair)
    ch = np.log(p + 4) - Lg[..., None]; cm = np.median(ch[mid], 0); hue = np.stack([broad(ch[..., i] - cm[i], 34) for i in range(3)], -1) * 0.45; hue = hue + (G(ch - cm, (2, 2, 0)) - hue) * np.clip(-S * 1.6, 0, 0.85)[..., None] * (1 - np.clip(Z['lips'] + Z['brow'] + Z['beard'], 0, 1))[..., None]      # (skin in shade is redder: lifted out of it, it would glow)
    k = np.exp(-S[..., None] - hue) * np.exp(float(np.log(lum(tone) + 4)) - one); k = 1 + (np.clip(k, 0.6, 2.4) - 1) * (H.skin * (1 - Z['scalp']) * (1 - H.hair) * (1 - Z['eye']))[..., None]; k = ndimage.zoom(G(k.astype(np.float32), (0.7, 0.7, 0)), (2, 2, 1), order=1)
    big = fit(pic, 2 * N) if pic.shape[0] != 2 * N else pic; return np.clip(big * k, 0, 255).astype(np.float32)
