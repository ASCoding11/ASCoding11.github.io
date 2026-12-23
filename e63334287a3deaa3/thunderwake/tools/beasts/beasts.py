"""The animals, from Microsoft Rocketbox's (MIT licence): read, set on a plain skeleton (no joint turned at rest), given other proportions
bone by bone, then horns, beards, shaggy hair (cut-out cards), wreaths and harness built on. One picture each: the coat above, a strip of
locks, horn, leather, straw and metal along the bottom.      python -I beasts.py <Rocketbox Assets/Animals> <raw dir> [name ...]"""
import glob, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from out import Raw; import fbx
import numpy as np
from PIL import Image, ImageFilter
from geo import Rays, openness, smooth, unit, noise3
V = lambda *a: np.array(a, float)
SRC, RAW = sys.argv[1], sys.argv[2]

# ---------------------------------------------------------------- reading
class Beast:
    def __init__(s, folder, pre, names):
        S = fbx.Scene(glob.glob(f'{SRC}/{folder}/Export/*.fbx')[0]); m = [i for i in S.models() if S.kids(i, 'Geometry')][0]; g = S.mesh(m); s.P = g['V'][:, [0, 2, 1]] * [1, 1, -1]; s.vt = g['vert'][g['tris']]; s.uv = g['UV'][g['tris']].copy()
        at, par = {}, {}
        def walk(i, M, p):
            M = M @ S.local(i); n = S.name(i).replace(pre + ' ', ''); at[n] = M[:3, 3]; par[n] = p
            for k in S.kids(i, 'Model'): walk(k, M, n)
        for i in S.models():
            if S.parent(i) == 0: walk(i, np.eye(4), None)
        s.names = list(names.values()); s.j = {b: at[a] for a, b in names.items()}; s.W = np.zeros((len(s.P), len(s.names)))
        for b, w in g['W'].items():
            b = b.replace(pre + ' ', '')
            while b and b not in names: b = par.get(b)
            s.W[w['ix'], s.names.index(names[b]) if b else 0] += w['w']
        s.W /= np.maximum(1e-9, s.W.sum(1, keepdims=True)); s.par = {}
        for a, b in names.items():
            q = par[a]
            while q and q not in names: q = par.get(q)
            s.par[b] = names[q] if q else None
        s.extra = []; s.meta = {}
    def w(s, *n): return s.W[:, [s.names.index(k) for k in n]].sum(1)
    def add_joint(s, name, parent, p, w):
        """a new joint that takes the share w (0..1 per corner) from everything else"""
        s.names.append(name); s.j[name] = V(*p); s.par[name] = parent; s.W = np.column_stack([s.W * (1 - w)[:, None], w])
    def islands(s):
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        key = np.round(np.c_[s.vt.reshape(-1, 1), s.uv.reshape(-1, 2) * 4096]).astype(int); u, inv = np.unique(key, axis=0, return_inverse=True); t = inv.reshape(-1, 3); k, l = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(len(u),) * 2), False); return l[t[:, 0]]
    def drop(s, tri): s.vt = s.vt[~tri]; s.uv = s.uv[~tri]
    def tile(s, u0, v0, u1, v1):
        """triangles whose corners all lie in this part of the picture (v up)"""
        q = s.uv; return ((q[:, :, 0] >= u0) & (q[:, :, 0] <= u1) & (q[:, :, 1] >= v0) & (q[:, :, 1] <= v1)).all(1)
    def repose(s, to, fat, tails):
        """joints go to new places and every bone's flesh follows: turned with it, stretched along it, and k times as thick (across, up)"""
        out = np.zeros_like(s.P); new = dict(s.j); new.update({k: V(*v) for k, v in to.items()})
        for i, b in enumerate(s.names):
            a0, a1 = s.j[b], new[b]; t = tails.get(b); b0, b1 = (s.j[t], new[t]) if isinstance(t, str) else (a0 + V(*t[0]), a1 + V(*t[1])) if t else (a0 + V(0, 0, 1), a1 + V(0, 0, 1)); d0, d1 = b0 - a0, b1 - a1; k = fat.get(b, 1.); k = (k, k) if np.isscalar(k) else k
            def fr(d): d = unit(d); x = V(1, 0, 0); x = unit(x - d * (x @ d)); return np.column_stack([x, np.cross(d, x), d])
            A = fr(d1) @ np.diag([k[0], k[1], np.linalg.norm(d1) / np.linalg.norm(d0)]) @ fr(d0).T; out += s.W[:, i:i + 1] * ((s.P - a0) @ A.T + a1)
        s.P = out; s.j = new
    def scale(s, k): s.P = s.P * k; s.j = {a: p * k for a, p in s.j.items()}
    def normals(s):
        fn = np.cross(s.P[s.vt[:, 1]] - s.P[s.vt[:, 0]], s.P[s.vt[:, 2]] - s.P[s.vt[:, 0]]); n = np.zeros_like(s.P); [np.add.at(n, s.vt[:, i], fn) for i in range(3)]; return unit(n)
    def bind(s, *w):
        """weights for a built piece: {joint: share}"""
        o = np.zeros(len(s.names)); [o.__setitem__(s.names.index(k), v) for k, v in w[0].items()]; return o / o.sum()
    def add(s, v, n, uv, t, W, col=(1, 1, 1), hair=0): k = len(v); s.extra.append((np.asarray(v, float), unit(n), np.asarray(uv, float), np.asarray(t, int), np.broadcast_to(W, (k, len(s.names))), np.broadcast_to(np.asarray(col, float), (k, 3)), hair))

# ---------------------------------------------------------------- the strip at the bottom of the picture: tile name -> (u0, v0, u1, v1), v down, 0..1
SW = 1024; TOP = 768; TI = dict(lock0=(0, 96), lock1=(96, 96), lock2=(192, 96), lock3=(288, 96), horn=(384, 128), leather=(512, 128), straw=(640, 160), metal=(800, 96), fluff=(896, 128)); TI = {k: ((a + 3) / SW, (TOP + 3) / SW, (a + b - 3) / SW, 1 - 3 / SW) for k, (a, b) in TI.items()}
def tuv(name, u, v): a = TI[name]; return np.stack([a[0] + (a[2] - a[0]) * np.asarray(u), a[1] + (a[3] - a[1]) * np.asarray(v)], -1)      # v: 0 root, 1 tip
def srgb(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)
def strands(w, h, seed, root, tip, n=70, spread=.9, thick=2.6, curl=5., dense=1.):
    """a lock of hair, root at the top: many tapering hairs, darker underneath"""
    r = np.random.default_rng(seed); im = np.zeros((h, w, 4)); y = np.arange(h)[:, None]; x = np.arange(w)[None, :] + .5
    for i in range(n):
        u = i / n; x0 = w * (.5 + (r.random() - .5) * spread * .86); ln = h * (.55 + .43 * r.random()) * (1 - .35 * abs(x0 / w - .5) * 2); a = r.uniform(-1, 1) * curl; ph = r.uniform(0, 6.28); q = y / ln; cx = x0 + (w * .5 - x0) * .34 * q ** 1.6 + a * np.sin(q * 3 + ph) * q; th = thick * (1 - .8 * np.clip(q, 0, 1)) * r.uniform(.7, 1.3); m = np.clip(th - np.abs(x - cx), 0, 1) * (q < 1); sh = (.66 + .34 * u) * r.uniform(.86, 1.12); c = (np.array(root) * (1 - np.clip(q, 0, 1)[..., None]) + np.array(tip) * np.clip(q, 0, 1)[..., None]) * sh * (1 - .28 * np.abs(x - cx) / th)[..., None]
        im[..., :3] = im[..., :3] * (1 - m[..., None]) + c * m[..., None]; im[..., 3] = np.maximum(im[..., 3], m)
    return im
def bleed(im):
    """colour runs out under the clear parts, so small copies of the picture have no dark edges"""
    a = im[..., 3:]; c = im[..., :3] * a; w = a.copy(); out = im[..., :3].copy(); done = a[..., 0] > .5
    for k in (2, 4, 8, 16, 32):
        f = lambda z: np.asarray(Image.fromarray(z.astype('f4')).filter(ImageFilter.GaussianBlur(k))) if 0 else z
        from scipy.ndimage import gaussian_filter
        W = gaussian_filter(a[..., 0], k); C = np.stack([gaussian_filter(c[..., i], k) for i in range(3)], -1); g = (~done) & (W > 1e-3); out[g] = C[g] / W[g][:, None]; done |= g
    return np.concatenate([out, a], -1)
def picture(folder, tex, grade, hair, horn=0x6d6454, seed=1, metal=0xb58a34):
    """the coat, graded, over the strip"""
    im = np.asarray(Image.open(glob.glob(f'{SRC}/{folder}/Textures/{tex}_color.tga')[0]).convert('RGB').resize((SW, TOP), Image.LANCZOS), float); im = grade(im); r = np.random.default_rng(seed); out = np.zeros((SW, SW, 4)); out[:TOP, :, :3] = im; out[:TOP, :, 3] = 1; H = SW - TOP
    for i in range(4): out[TOP:, i * 96:i * 96 + 96] = bleed(strands(96, H, seed + i, *hair[:2], n=hair[2] if len(hair) > 2 else 70, curl=4 + 3 * i))
    y, x = np.mgrid[0:H, 0:128] / np.array([H, 128.])[:, None, None]; nz = np.array(Image.fromarray((r.random((64, 32)) * 255).astype('u1')).resize((128, H), Image.BICUBIC), float) / 255; fine = r.random((H, 128))
    rg = .5 + .5 * np.sin((y * 21 + .16 * np.sin(x * 6.28)) * 6.283 * (1.25 - .25 * y)); g = (.42 + .58 * rg ** .7) * (.75 + .3 * nz) * (.92 + .12 * fine) * (1.05 - .35 * y); out[TOP:, 384:512, :3] = srgb(horn) * g[..., None]; out[TOP:, 384:512, 3] = 1
    g = (.7 + .4 * nz) * (.9 + .15 * fine) * np.where(np.abs(np.abs(x - .5) - .40) < .018, np.where((y * 26) % 1 < .62, 1.7, .55), 1) * (1 - .55 * (np.abs(x - .5) > .47)); out[TOP:, 512:640, :3] = srgb(0x5b3c26) * g[..., None]; out[TOP:, 512:640, 3] = 1
    st = strands(160, H, seed + 9, srgb(0xb9954a) * .8, srgb(0xd8bb6c), n=90, spread=1.1, thick=3.2, curl=3); out[TOP:, 640:800] = bleed(st)
    g = (.62 + .5 * np.array(Image.fromarray((r.random((24, 12)) * 255).astype('u1')).resize((96, H), Image.BICUBIC), float) / 255); out[TOP:, 800:896, :3] = srgb(metal) * g[..., None]; out[TOP:, 800:896, 3] = 1
    out[TOP:, 896:1024] = bleed(strands(128, H, seed + 20, *hair[:2], n=120, spread=1.05, thick=2.2, curl=9)); return np.clip(out, 0, 255 * np.ones(4)) * [1, 1, 1, 255]
def eye(im, x, y, a, b, iris, slit):
    """paints an eye over the photographed one (and over its mirror image): a dark rim, a lit iris, the pupil, a glint"""
    Y, X = np.mgrid[0:TOP, 0:SW]
    for yy, m in ((y, 1), (TOP - y, -1)):
        q = np.hypot((X - x) / a, (Y - yy) / b)[..., None]; k = np.clip((1.45 - q) / .25, 0, 1); im = im * (1 - k) + 14 * k; k = np.clip((1 - q) / .12, 0, 1); im = im * (1 - k) + np.array(iris, float) * (1.12 - .5 * q) * k; w = np.hypot((X - x) / (a * slit[0]), (Y - yy) / (b * slit[1]))[..., None]; k = np.clip((1 - w) / .3, 0, 1); im = im * (1 - k) + 6 * k; k = np.clip(1.7 - np.hypot(X - x + a * .3, Y - yy + m * b * .4), 0, 1)[..., None]; im = im * (1 - k) + 250 * k
    return im
def lum(im): return (im @ [.3, .59, .11])[..., None]
def curve(im, lo, hi, a, b, g=1.): return np.clip((lum(im) - lo) / (hi - lo), 0, 1.25) ** g * (np.array(b) - a) + a

# ---------------------------------------------------------------- pieces
def tubeat(B, pts, rad, seg, tile, W, col=(1, 1, 1), ridge=None, vs=1., flat=1., cap=None, ref=(0, 0, 1)):
    """a tapering tube through pts; W: weights (one row, or one a ring); ridge(i, angle) -> how much the ring swells"""
    P = np.asarray(pts, float); k = len(P); d = unit(np.gradient(P, axis=0)); x = np.cross(V(*ref), d[0]); x = unit(x if np.linalg.norm(x) > .1 else np.cross(V(1, 0, 0), d[0])); v, n, uv, t, w = [], [], [], [], []; a = np.linspace(0, 2 * math.pi, seg + 1); rad = np.broadcast_to(rad, k); W = np.asarray(W); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L /= L[-1]
    for i in range(k):
        x = unit(x - d[i] * (x @ d[i])); y = np.cross(d[i], x); N = np.outer(np.cos(a), x) + np.outer(np.sin(a), y); q = np.outer(np.cos(a), x) + np.outer(np.sin(a) * flat, y); r = rad[i] * (np.array([ridge(i, z) for z in a]) if ridge else 1.); v.append(P[i] + q * np.reshape(r, (-1, 1))); n.append(N); uv.append(tuv(tile, np.abs(np.linspace(-1, 1, seg + 1)) * .96 + .02, np.full(seg + 1, (L[i] * vs) % 1.0001))); w.append(np.broadcast_to(W if W.ndim == 1 else W[i], (seg + 1, W.shape[-1])))
        if i: b = (i - 1) * (seg + 1); t += [q_ for j in range(seg) for q_ in ((b + j, b + j + 1, b + seg + 2 + j), (b + j, b + seg + 2 + j, b + seg + 1 + j))]
    v, n, uv, w = (np.concatenate(z) for z in (v, n, uv, w))
    if cap is not None: b = len(v); e = (k - 1) * (seg + 1); v = np.vstack([v, v[e:e + seg + 1], P[-1:] + d[-1] * rad[-1] * .3]); n = np.vstack([n, np.tile(d[-1], (seg + 2, 1))]); uv = np.vstack([uv, np.tile(tuv(tile, .5, .02), (seg + 2, 1))]); w = np.vstack([w, np.tile(w[-1], (seg + 2, 1))]); t += [(b + j, b + j + 1, b + seg + 1) for j in range(seg)]; col = np.vstack([np.tile(col, (b, 1)), np.tile(cap, (seg + 2, 1))])
    B.add(v, n, uv, t, w, col)
def hair(B, mask, n, ln, wd, lift=.25, back=.3, seed=0, tile=('lock0', 'lock1', 'lock2', 'lock3'), tint=(1, 1, 1), var=.14, sink=.02, gap=None, down=1., rows=2, side=None, droop=.5):
    """locks of hair over part of the body. mask(p, n, W) -> 0..1 how thick it grows; ln, wd: metres (or a function of the place)"""
    r = np.random.default_rng(seed); N = B.normals(); A, b, c = (B.P[B.vt[:, i]] for i in range(3)); ar = np.linalg.norm(np.cross(b - A, c - A), axis=1); m = mask(B.P, N, B); k = m[B.vt].mean(1); pr = ar * k; pr /= pr.sum(); ti = r.choice(len(pr), n * 6, p=pr); q = np.sort(r.random((len(ti), 2)), 1); bw = np.column_stack([q[:, 0], q[:, 1] - q[:, 0], 1 - q[:, 1]]); f = B.vt[ti]; p = (B.P[f] * bw[..., None]).sum(1); nn = unit((N[f] * bw[..., None]).sum(1)); W = (B.W[f] * bw[..., None]).sum(1); keep = []; g = gap or wd * .55 if np.isscalar(wd) else gap
    for i in range(len(p)):
        if len(keep) >= n: break
        if not keep or np.min(np.linalg.norm(p[keep] - p[i], axis=1)) > g: keep.append(i)
    keep.sort(key=lambda i: p[i][1])
    for i in keep:
        L = (ln(p[i]) if callable(ln) else ln) * r.uniform(.78, 1.2); w = (wd if np.isscalar(wd) else wd(p[i])) * r.uniform(.85, 1.2); nrm = nn[i]; fall = V(r.normal() * .12, -down, -back + r.normal() * .1); tg = fall - nrm * (fall @ nrm); tg = unit(tg + nrm * .001) if np.linalg.norm(tg) > .15 else unit(V(0, -.4, -1)); d = unit(tg + nrm * lift); x = unit(np.cross(d, nrm)); P0 = p[i] - nrm * sink; vs, ns, us = [], [], []; tl = tile[int(r.integers(len(tile)))]; fl = r.random() < .5
        for j in range(rows + 1):
            u = j / rows; c0 = P0 + d * L * u + V(0, -1, 0) * droop * L * .45 * u * u; ww = w * (.5 + .12 * u)
            for sd in (-1, 1): vs.append(c0 + x * ww * sd * (1 if j else .9) - nrm * abs(sd) * w * .10); ns.append(nrm * 1. + x * sd * .35 + V(0, .1, 0)); us.append(tuv(tl, (sd * (-1 if fl else 1) + 1) / 2, .01 + .98 * u))
        t = [q_ for j in range(rows) for q_ in ((2 * j, 2 * j + 2, 2 * j + 1), (2 * j + 1, 2 * j + 2, 2 * j + 3))]; s = 1 + r.normal() * var; col = np.array([np.array(tint) * s * (.66 + .34 * (j // 2) / rows) for j in range(2 * rows + 2)]); B.add(vs, ns, us, t, W[i], col, 1)
    return len(keep)
class Skin:
    """rays against the body as it now stands, to lay straps on it"""
    def __init__(s, B, *no):
        m = B.w(*no) if no else np.zeros(len(B.P)); s.B = B; s.vt = B.vt[m[B.vt].mean(1) < .35]; s.R = Rays(B.P, s.vt); s.own = np.unique(s.vt)
    def loop(s, c, u, v, wide, off, seg, tile='leather', far=3., a0=0, a1=2 * math.pi, col=(1, 1, 1), thick=.02, back=0):
        """a strap round the body: seen from c, in the plane of u and v, from angle a0 to a1"""
        c, u, v = V(*c), unit(V(*u)), unit(V(*v)); n = np.cross(u, v); a = np.linspace(a0, a1, seg + 1); D = np.outer(np.cos(a), u) + np.outer(np.sin(a), v); P = [];
        for e in (-.5, 0, .5): o = c + n * e * wide + D * far; h = s.R.dist(o, -D, far); h = np.where(h < far * .98, far - h, np.nan); h = np.where(np.isnan(h), np.nanmean(h), h); P.append(h)
        h = np.maximum(np.maximum(P[0], P[1]), P[2]); h = np.maximum(h, .5 * h + .25 * (np.roll(h, 1) + np.roll(h, -1))) + off if a1 - a0 > 6.2 else h + off; vv, nn, uv, t = [], [], [], []; mid = c + D * h[:, None]; ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]
        for e, hh in ((-.5, -thick), (-.5, 0), (.5, 0), (.5, -thick)): vv.append(c + n * e * wide + D * (h + hh)[:, None]); nn.append(D * (1. if hh == 0 else .3) + n * (.0 if hh == 0 else np.sign(e))); q = ln / (wide * 2.4); uv.append(tuv(tile, np.full(seg + 1, .5 + e * .94), np.abs((q % 2) - 1) * .98 + .01))
        vv, nn, uv = np.concatenate(vv), np.concatenate(nn), np.concatenate(uv); k = seg + 1; t = [q for r in range(3) for j in range(seg) for q in ((r * k + j, r * k + j + 1, (r + 1) * k + j + 1), (r * k + j, (r + 1) * k + j + 1, (r + 1) * k + j))]; fn = np.cross(vv[t[0][1]] - vv[t[0][0]], vv[t[0][2]] - vv[t[0][0]]); t = [x[::-1] for x in t] if fn @ nn[t[0][0]] < 0 else t
        from scipy.spatial import cKDTree
        I = s.own[cKDTree(s.B.P[s.own]).query(vv, k=3)[1]]; W = s.B.W[I].mean(1); s.B.add(vv, nn, uv, t, W, col); return mid

# ---------------------------------------------------------------- putting it together
LEGS = {'L UpperArm': 'fl1', 'L Forearm': 'fl2', 'L Hand': 'fl3', 'L Finger0': 'fl4', 'R UpperArm': 'fr1', 'R Forearm': 'fr2', 'R Hand': 'fr3', 'R Finger0': 'fr4', 'L Thigh': 'hl1', 'L Calf': 'hl2', 'L Foot': 'hl3', 'L Toe0': 'hl4', 'R Thigh': 'hr1', 'R Calf': 'hr2', 'R Foot': 'hr3', 'R Toe0': 'hr4', 'L Clavicle': 'fl0', 'R Clavicle': 'fr0'}
def quad(folder, pre, neck=3, tail=1, extra=None):
    n = {'Pelvis': 'body', 'Spine1': 'loin', 'Spine2': 'chest', 'Neck': 'neck', 'Neck1': 'neck1'}
    if neck == 3: n['Neck2'] = 'neck2'
    n.update({'Head': 'head', 'Ear L': 'earL', 'Ear R': 'earR', 'Tail': 'tail'}); n.update({f'Tail{i}': f'tail{i}' for i in range(1, tail)}); n.update(LEGS); return Beast(folder, pre, n)
def tails(B, nose, toe):
    t = {'body': 'loin', 'loin': 'chest', 'chest': 'neck', 'neck': 'neck1', 'neck1': 'neck2' if 'neck2' in B.names else 'head', 'neck2': 'head', 'head': nose}
    for l in ('fl', 'fr', 'hl', 'hr'):
        if l[0] == 'f': t[l + '0'] = l + '1'
        t.update({l + '1': l + '2', l + '2': l + '3', l + '3': l + '4', l + '4': toe[l[0]]})
    return t
def finish(B, name, pic, meta, simp=None, tex=1024, q=80, tintf=None):
    P, N = B.P, B.normals(); key = np.round(np.c_[B.vt.reshape(-1, 1), B.uv.reshape(-1, 2) * 8192]).astype(int); u, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = B.vt.reshape(-1)[ix]; uv = B.uv.reshape(-1, 2)[ix]; uv = np.column_stack([uv[:, 0], (1 - uv[:, 1]) * TOP / SW]); v, n, W, t = P[vi], N[vi], B.W[vi], inv.reshape(-1, 3); c = np.ones((len(v), 3)) if tintf is None else tintf(v, n, W); hr = np.zeros(len(v)); o = len(v)
    body = len(t); vs, ns, us, ts, ws, cs, hs = [v], [n], [uv], [t], [W], [c], [hr]
    for e in B.extra: vs.append(e[0]); ns.append(e[1]); us.append(e[2]); ts.append(e[3] + o); ws.append(e[4]); cs.append(e[5]); hs.append(np.full(len(e[0]), e[6])); o += len(e[0])
    v, n, uv, t, W, c, hr = (np.concatenate(z) for z in (vs, ns, us, ts, ws, cs, hs)); solid = np.concatenate([np.ones(body, bool)] + [np.full(len(e[3]), not e[6]) for e in B.extra]); fl = np.array([[-9, 0, -9], [9, 0, -9], [9, 0, 9], [-9, 0, 9]], float); R = Rays(np.vstack([v, fl]), np.vstack([t[solid], np.array([[0, 2, 1], [0, 3, 2]]) + len(v)])); ao = np.zeros(len(v)); g = hr < .5; ao[g] = openness(R, v[g], n[g], 40, .9 * meta['h'], .012); from scipy.spatial import cKDTree; ao[~g] = np.clip(ao[:len(vi)][cKDTree(v[:len(vi)]).query(v[~g], k=4)[1]].mean(1) + .12, 0, 1) if (~g).any() else 0; ao = .38 + .62 * np.clip(ao * 1.25, 0, 1)
    if (~g).any(): # a lock takes the colour of the coat it grows out of
        lin_ = (np.clip(pic[..., :3], 0, 255) / 255.) ** 2.2; Kt = cKDTree(v[:len(vi)]); sm = lambda e: lin_[np.clip((e[:, 1] * SW).astype(int), 0, SW - 1), np.clip((e[:, 0] * SW).astype(int), 0, SW - 1)]; und = sm(uv[:len(vi)])[Kt.query(v[~g], k=6)[1]].mean(1); hu = uv[~g]; own = np.zeros((len(hu), 3))
        for nm, b in TI.items(): z = (hu[:, 0] >= b[0] - .002) & (hu[:, 0] <= b[2] + .002) & (hu[:, 1] > TOP / SW); T_ = lin_[TOP + 20:TOP + 200, int(b[0] * SW):int(b[2] * SW)]; al = pic[TOP + 20:TOP + 200, int(b[0] * SW):int(b[2] * SW), 3] > .5; own[z] = T_[al].mean(0) if al.any() else 1
        K_ = np.clip(und / np.maximum(own, .004), .35, 2.2); c[~g] *= .25 + .75 * K_
    o4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o4, 1); w4 /= w4.sum(1, keepdims=True); o4 = np.where(w4 > 0, o4, 0); R_ = Raw(name, image=1, copyright='From Microsoft Rocketbox (c) 2020 Microsoft, MIT License')
    k = dict(lods=simp) if simp else {}; R_.mesh('Body', v, n, uv, np.column_stack([np.clip(c * ao[:, None] * .5, 0, 1), hr]), t, None, o4, w4, **k); R_.man['joints'] = [dict(n=b, p=B.names.index(B.par[b]) if B.par[b] else -1, t=[round(float(x), 4) for x in B.j[b]]) for b in B.names]; R_.man['extra'] = dict(meta, ears=1); R_.write(RAW); im = Image.fromarray(np.clip(pic, 0, 255).astype('u1'), 'RGBA'); im = im if tex == SW else im.resize((tex, tex), Image.LANCZOS); im.save(f'{RAW}/{name}.webp', quality=q, method=6, exact=True, alpha_quality=70)
def lin(a, b, x): return np.clip((x - a) / (b - a), 0, 1)
def jaw(B, line, hinge, k=1.):
    """the under-jaw: head corners below the mouth line (z -> y), in front of the hinge"""
    p = B.P; h = B.w('head'); y = line(p[:, 2]); w = h * np.clip((y - p[:, 1]) / 1.2 + .5, 0, 1) * lin(hinge[2] - 1, hinge[2] + 4, p[:, 2]); B.add_joint('jaw', 'head', hinge, w * k)

def goat(name, folder, tex, black):
    B = quad(folder, 'goat'); isl = B.islands(); horn = np.zeros(len(B.vt), bool); beard = horn.copy(); teat = horn.copy(); ud = horn.copy()
    for i in np.unique(isl):
        m = isl == i; c = B.uv[m].reshape(-1, 2).mean(0); cv = min(c[1], 1 - c[1])
        if c[0] < .2 and .15 < cv < .28: horn |= m
        elif .2 < c[0] < .35 and cv < .22 and cv > .13: beard |= m
        elif c[0] > .82 and cv > .37 and m.sum() < 60: teat |= m
        elif c[0] > .82 and cv > .4: ud |= m
    u = np.unique(B.vt[ud]); belly = 46.; B.P[u, 1] = np.maximum(B.P[u, 1], belly + (B.P[u, 1] - 46) * .12); B.drop(horn | beard | teat)
    jaw(B, lambda z: 55.9 + (z - 75) * -.12, (0, 58.5, 66)); s = 2.32; TO = {'neck': (0, 50, 25), 'neck1': (0, 64.5, 38), 'neck2': (0, 78, 46.5), 'head': (0, 88, 56), 'jaw': (0, 76.5, 58.6), 'tail': (0, 69, -45)}
    d0 = unit(V(0, -12, 17)); q = lambda p: V(*p)  # the head keeps its slant but tips down a little: nose from (0, 57, 80)
    hd = q(TO['head']) - B.j['head']; ea = {e: B.j[e] + hd + V(0, .3, 0) for e in ('earL', 'earR')}; TO.update(ea); T = tails(B, ((0, -10, 17), (0, -12.2, 16.6)), dict(f=((0, -7.8, 3), (0, -7.8, 3)), h=((0, -9, 3), (0, -9, 3)))); T['jaw'] = ((0, -3, 14), (0, -4.9, 13.6)); T['earL'] = ((1, .6, 0), (1, .35, -.25)); T['earR'] = ((-1, .6, 0), (-1, .35, -.25)); T['tail'] = ((0, .1, -1), (0, .8, -1))
    leg = 1.55; F = dict(body=(1.16, 1.12), loin=(1.24, 1.20), chest=(1.30, 1.24), neck=(1.55, 1.42), neck1=(1.52, 1.36), neck2=(1.36, 1.24), head=(1.14, 1.10), jaw=(1.14, 1.1), tail=1.5); F.update({l + str(i): leg for l in ('fl', 'fr', 'hl', 'hr') for i in range(1, 5)}); F.update({'fl0': 1.25, 'fr0': 1.25, 'hl1': 1.2, 'hr1': 1.2, 'fl1': 1.25, 'fr1': 1.25}); B.repose(TO, F, T); B.scale(s / 100); H = B.j['head']
    hw = B.bind({'head': 1}); R = np.random.default_rng(3)
    for sd in (1, -1):           # horns: up, back, out and round, ridged like a ram's; Snarl's right one stops short
        n = 27; u = np.linspace(0, 1, n); base = H + V(sd * .088, .175, .075); ang = .55 + 3.05 * u ** .92; rr = .40 + .10 * u; cx = base + V(0, 0, 0); path = np.stack([sd * (.0 + .13 * u + .30 * u ** 2.2), .36 * np.sin(u * 2.35 + .25) - .36 * math.sin(.25), -.05 - .86 * (u ** 1.12) + .10 * np.sin(u * 3.0)], 1) + base; r0 = .098 * (1 - u ** 1.35 * .88)
        if black and sd < 0: k = 9; path = path[:k]; r0 = r0[:k]; n = k
        path[0] -= V(0, .06, -.02); ridge = lambda i, a: (1 + (.10 if i % 2 else -.035) * (.55 + .45 * math.cos(a - 1.57)) * (1 - i / 34)); c = (1.0, .98, .95) if not black else (.62, .58, .54); tubeat(B, path, r0, 7, 'horn', hw, c, ridge, vs=n / 27, flat=1.22, cap=(3.0, 2.6, 2.1) if black and sd < 0 else (.8, .75, .7))
    base = (.96, .95, .92) if not black else (1, 1, 1); Wt = lambda *n: (lambda p, N, b: b.w(*n))
    # beard, then the coat: long under the neck and chest, along the flanks and behind the thighs, short on the back
    cnt = 0; chin = lambda p, N, b: b.w('jaw', 'head') * (p[:, 1] < H[1] - .20) * (N[:, 1] < .1) * lin(H[2] + .16, H[2] + .22, p[:, 2]) * (p[:, 2] < H[2] + .33)
    cnt += hair(B, chin, 14, .52, .13, lift=-.04, back=.30, seed=5, tint=base, sink=.02, gap=.035, rows=3, droop=.7)
    th = lambda p, N, b: b.w('neck', 'neck1', 'chest', 'fl0', 'fr0') * lin(.25, -.35, N[:, 1]) * lin(-.1, .25, p[:, 2]) * (p[:, 1] > .75) + b.w('neck1', 'neck2') * lin(.0, -.5, N[:, 1]) * .8
    cnt += hair(B, th, 92, .50, .20, lift=.16, back=.15, seed=6, tint=base, gap=.088)
    fl = lambda p, N, b: b.w('body', 'loin', 'chest') * np.exp(-((N[:, 1] + .30) / .38) ** 2) * (np.abs(N[:, 0]) > .35) * (p[:, 2] < .55); cnt += hair(B, fl, 84, .46, .21, lift=.10, back=.35, seed=7, tint=base, gap=.105)
    bl = lambda p, N, b: b.w('body', 'loin', 'chest') * (N[:, 1] < -.72) * (np.abs(p[:, 0]) < .34); cnt += hair(B, bl, 26, .30, .24, lift=.3, back=.4, seed=8, tint=base, gap=.13)
    hq = lambda p, N, b: b.w('hl1', 'hr1', 'hl2', 'hr2') * lin(.35, -.3, N[:, 2]) * (p[:, 1] > .62); cnt += hair(B, hq, 46, .33, .18, lift=.12, back=.1, seed=9, tint=base, gap=.09)
    fa = lambda p, N, b: b.w('fl1', 'fr1', 'fl2', 'fr2') * (p[:, 1] > .62) * lin(.7, .0, N[:, 1]); cnt += hair(B, fa, 34, .28, .15, lift=.12, back=.2, seed=10, tint=base, gap=.09)
    ma = lambda p, N, b: b.w('neck', 'neck1', 'neck2', 'chest') * lin(.45, .85, N[:, 1]) * (np.abs(p[:, 0]) < .13); cnt += hair(B, ma, 26, .26, .16, lift=.30, back=1.6, seed=11, tint=base, gap=.075, down=.4)
    fk = lambda p, N, b: b.w('head') * lin(.5, .9, N[:, 1]) * (p[:, 2] < H[2] + .13); cnt += hair(B, fk, 7, .20, .11, lift=.35, back=-1.4, seed=12, tint=base, gap=.045, down=.6); cnt += hair(B, lambda p, N, b: b.w('tail') + .0, 9, .24, .13, lift=.3, back=.8, seed=13, tint=base, gap=.03)
    LOW = [l + i for l in ('fl', 'fr', 'hl', 'hr') for i in '234']; S = Skin(B, *LOW, 'fl1', 'fr1'); col = (1.15, 1.1, 1.05) # a breast band, a girth, a strap over the withers: what a cart goat wears
    S.loop((0, 1.30, .30), (1, 0, 0), (0, 1, -.12), .10, .045, 26, col=col); S = Skin(B, *LOW); S.loop((0, 1.18, .40), (0, 0, 1), (1, 0, 0), .12, .055, 13, a0=-1.75, a1=1.75, col=col)
    for sd in (1, -1): a = np.linspace(0, 6.283, 9); q = S.R.dist(np.array([[sd * 3, 1.20, .28]]), np.array([[-sd * 1., 0, 0]])); x = sd * (3 - q[0] + .075); tubeat(B, np.column_stack([np.full(9, x), 1.20 + .062 * np.sin(a), .28 + .062 * np.cos(a)]), .014, 5, 'metal', B.bind({'chest': .8, 'fl0' if sd > 0 else 'fr0': .2}), (.42, .42, .45)); B.meta['trace' + 'LR'[sd < 0]] = [round(x, 3), 1.20, .28]
    if black:
        def grade(im):
            y, x = np.mgrid[0:TOP, 0:SW]; o = curve(im, 25, 210, (16, 12, 10), (104, 78, 58), 1.35); r = np.random.default_rng(8); from PIL import ImageDraw; M = Image.new('L', (SW, TOP)); D = ImageDraw.Draw(M)   # old scars, where hair never grew back
            for (cx, cy, l, a) in ((92, 252, 34, .5), (104, 268, 30, .62), (420, 262, 84, -.35), (438, 286, 70, -.30), (456, 306, 44, -.33), (640, 250, 60, 1.0), (250, 312, 52, .2), (300, 470, 70, .5), (560, 492, 60, -.6), (585, 505, 48, -.55), (88, 520, 26, -.4)): D.line([(cx + l * t * math.cos(a) + r.normal() * 1.2, cy + l * t * math.sin(a) + 5 * math.sin(t * 3)) for t in np.linspace(-.5, .5, 9)], fill=230, width=4)
            m = np.asarray(M.filter(ImageFilter.GaussianBlur(1.3)), float)[..., None] / 255; return o * (1 - m * .85) + np.array([134, 96, 84]) * m * .85
        pic = picture(folder, tex, lambda im: eye(grade(im), 92, 325, 8.5, 4.6, (176, 112, 34), (.6, .42)), (srgb(0x1b1411), srgb(0x5a4433)), 0x6a5c4a, 4)
    else: pic = picture(folder, tex, lambda im: eye(np.clip(im * .30 + .70 * curve(im, 20, 215, (58, 50, 44), (238, 232, 220), .85), 0, 255), 92, 325, 8.5, 4.6, (168, 122, 52), (.6, .42)), (srgb(0xcfc7b8), srgb(0xf2ece0)), 0x8c7f68, 3)
    B.meta.update(h=1.7, name=name, mouth=[0, round(H[1] - .24, 3), round(H[2] + .38, 3)], hoof=.0); finish(B, name, pic, B.meta)

def ox():
    B = quad('Bull_Brown_01', 'bull', tail=5); isl = B.islands(); d = np.zeros(len(B.vt), bool)
    for i in np.unique(isl): m = isl == i; c = B.uv[m].reshape(-1, 2).mean(0); cv = min(c[1], 1 - c[1]); d |= m if .09 < c[0] < .16 and .19 < cv < .29 else False
    B.drop(d); jaw(B, lambda z: 101. + (z - 172) * -.05, (0, 112, 140)); T = tails(B, ((0, -20, 46), (0, -22, 46)), dict(f=((0, -11, 5), (0, -11, 5)), h=((0, -12, 5), (0, -12, 5)))); T.update({'tail': 'tail1', 'tail1': 'tail2', 'tail2': 'tail3', 'tail3': 'tail4', 'tail4': ((0, -15, 0), (0, -15, 0)), 'jaw': ((0, -6, 30), (0, -7, 30))}); B.repose({}, dict(neck=1.06, chest=(1.05, 1.0)), T); B.scale(1.08 / 100); H = B.j['head']; hw = B.bind({'head': 1})
    for sd in (1, -1): # horns: out, forward and up, gilded for the feast, with a dark tip
        u = np.linspace(0, 1, 13); p = H + V(sd * .10, .175, .17) + np.stack([sd * (.40 * np.sin(u * 2.0) ** 1.), .02 + .36 * u ** 2.0 - .04 * np.sin(u * 3), .13 * np.sin(u * 2.2)], 1); tubeat(B, p, .058 * (1 - .82 * u ** 1.4), 7, 'metal', hw, (.95, .82, .62))
    S = Skin(B, 'fl2', 'fr2', 'head'); c = (B.j['neck1'] * .85 + B.j['neck'] * .15) + V(0, .03, .0); d = unit(B.j['head'] - B.j['neck']); up = unit(np.cross(V(1, 0, 0), d)); r = np.random.default_rng(2); ring = S.loop(c, (1, 0, 0), up, .16, .075, 20, 'straw', thick=.08)
    W = B.bind({'neck1': .6, 'neck': .4})                      # the wreath: straw twisted round, with ears of barley sticking out
    a = np.linspace(0, 2 * math.pi, 27); cen = c; q = np.array([ring[int(round(k / 26 * 20)) % 20] for k in range(27)]); q[-1] = q[0]; q = (q + np.roll(q, 1, 0) + np.roll(q, -1, 0)) / 3; q[-1] = q[0]; tubeat(B, q, .075 * (1 + .12 * np.sin(np.arange(27) * 2.1)), 6, 'straw', W, (1.1, 1.05, .9), vs=6)
    for i in range(26): k = r.integers(26); o = unit(q[k] - cen); dd = unit(o * r.uniform(.3, 1) + d * r.normal() * .9 + r.normal(size=3) * .2); x = unit(np.cross(dd, o)) * .05; L = r.uniform(.12, .24); P = [q[k] - x * .6, q[k] + x * .6, q[k] + dd * L + x, q[k] + dd * L - x]; B.add(P, [o] * 4, tuv('straw', [0, .4, .4, 0], [0, 0, 1, 1]), [(0, 1, 2), (0, 2, 3)], W, (1.2, 1.1, .9), 1)
    hair(B, lambda p, N, b: b.w('head') * lin(.2, .7, N[:, 1]) * (p[:, 2] < H[2] + .26) * (np.abs(p[:, 0]) < .1), 12, .20, .13, lift=.3, back=-1.2, seed=3, gap=.05, tint=(.9, .8, .75)); hair(B, lambda p, N, b: b.w('tail4'), 6, .30, .10, lift=.1, back=0, seed=4, gap=.02, tint=(.6, .5, .5))
    hair(B, lambda p, N, b: b.w('neck', 'neck1', 'chest') * lin(-.2, -.7, N[:, 1]) * (p[:, 2] > .6), 24, .24, .20, lift=.15, back=.2, seed=5, gap=.10, tint=(.8, .75, .7))
    B.meta.update(h=1.55, mouth=[0, 1.08, 1.86]); pic = picture('Bull_Brown_01', 'bull_brown', lambda im: im * [1.12, 1.02, .92], (srgb(0x4a2c1c), srgb(0x8a5a38)), metal=0xb98a3c, seed=5); finish(B, 'ox', pic, B.meta, [dict(k=.80, e=.02)])

def hound():
    B = quad('Dog_GermanShepard_01', 'dog', tail=4); jaw(B, lambda z: 60.4 + (z - 64) * -.02, (0, 65.5, 54)); T = tails(B, ((0, -9, 18), (0, -10, 18)), dict(f=((0, -4.7, 4), (0, -4.7, 4)), h=((0, -5.8, 4), (0, -5.8, 4)))); T.update({'tail': 'tail1', 'tail1': 'tail2', 'tail2': 'tail3', 'tail3': ((0, -8, -6), (0, -2, -9)), 'earL': ((.35, 1, 0), (.9, .30, -.35)), 'earR': ((-.35, 1, 0), (-.9, .30, -.35)), 'jaw': ((0, -4, 12), (0, -4.6, 12))})
    leg = {l + str(i): 1.10 for l in ('fl', 'fr', 'hl', 'hr') for i in range(1, 5)}; B.repose({'tail1': (0, 46, -43), 'tail2': (0, 40, -53), 'tail3': (0, 38, -64)}, dict(chest=(1.10, 1.06), neck=1.15, neck1=1.12, earL=.8, earR=.8, tail=1.3, tail1=1.3, tail2=1.2, **leg), T); B.scale(.95 / 62.); H = B.j['head']; k = 1.53; g = (1, 1, 1)
    hair(B, lambda p, N, b: b.w('neck', 'neck1', 'neck2', 'chest') * lin(.8, .2, N[:, 1]), 80, .30, .14, lift=.18, back=.7, seed=1, gap=.07, tint=g); hair(B, lambda p, N, b: b.w('body', 'loin', 'chest') * np.exp(-((N[:, 1] + .25) / .4) ** 2), 66, .27, .14, lift=.12, back=.6, seed=2, gap=.075, tint=g); hair(B, lambda p, N, b: b.w('body', 'loin', 'chest', 'neck') * lin(.7, .95, N[:, 1]), 46, .22, .12, lift=.24, back=1.6, seed=3, gap=.07, down=.3, tint=(.85, .85, .85))
    hair(B, lambda p, N, b: b.w('hl1', 'hr1', 'hl2', 'hr2', 'fl1', 'fr1', 'fl2', 'fr2') * lin(.4, -.4, N[:, 2]) * (p[:, 1] > .3), 60, .20, .10, lift=.16, back=.4, seed=4, gap=.05, tint=g); hair(B, lambda p, N, b: b.w('tail', 'tail1', 'tail2', 'tail3') * (N[:, 1] < .5), 30, .24, .11, lift=.05, back=.9, seed=5, gap=.045, tint=g)
    hair(B, lambda p, N, b: b.w('head', 'jaw') * (p[:, 1] < H[1] - .03) * lin(.4, -.2, N[:, 1]), 26, .15, .08, lift=.12, back=.3, seed=6, gap=.035, tint=(1.05, 1.05, 1.05)); hair(B, lambda p, N, b: b.w('head') * lin(.55, .9, N[:, 1]) * (p[:, 2] < H[2] + .12), 9, .09, .07, lift=.4, back=.2, seed=7, gap=.03, tint=g)
    def grade(im): l = curve(im, 8, 205, (26, 27, 29), (150, 146, 138), .62); keep = np.clip((im[..., 0:1] - im[..., 2:3]) / 90 - .55, 0, 1) * (np.mgrid[0:TOP, 0:SW][1][..., None] < 380) * 0; return l * (1 - keep) + im * keep
    B.meta.update(h=.95, mouth=[0, .98, 1.05]); finish(B, 'hound', picture('Dog_GermanShepard_01', 'shepherd_dog', lambda im: eye(grade(im), 108, 292, 8, 5.6, (170, 126, 56), (.42, .5)), (srgb(0x34353a), srgb(0xa19e96)), seed=7), B.meta, [dict(k=.86, e=.02)])

def sheep():
    B = quad('Sheep_White_01', 'sheep', neck=2); jaw(B, lambda z: 81. + (z - 68) * -.1, (0, 84, 58)); T = tails(B, ((0, -10, 18), (0, -10, 18)), dict(f=((0, -10, 3), (0, -10, 3)), h=((0, -10, 3), (0, -10, 3)))); T['jaw'] = ((0, -2, 10), (0, -2, 10)); T['earL'] = ((1, 0, .2), (1, -.2, 0)); T['earR'] = ((-1, 0, .2), (-1, -.2, 0)); B.repose({}, dict(chest=(1.12, 1.05), loin=(1.12, 1.05), body=(1.08, 1.02), neck=1.1), T); B.scale(.80 / 100)
    hair(B, lambda p, N, b: b.w('body', 'loin', 'chest', 'neck') * lin(.1, -.6, N[:, 1]), 40, .14, .15, lift=.12, back=.1, seed=1, gap=.075, tile=('fluff',)); hair(B, lambda p, N, b: b.w('hl1', 'hr1', 'neck', 'neck1') * lin(.5, -.3, N[:, 1]), 26, .12, .12, lift=.15, back=.1, seed=2, gap=.06, tile=('fluff',))
    B.meta.update(h=.72, mouth=[0, .63, .58]); finish(B, 'sheep', picture('Sheep_White_01', 'sheep_white', lambda im: im * [1.04, 1.02, .98], (srgb(0x8f8468), srgb(0xd8cfb4)), seed=9), B.meta, [dict(k=.92, e=.02)], 512)

def bird(name, folder, pre, tex, grade, k, neck):
    n = {'Pelvis': 'body', 'Neck': 'neck', 'Neck1': 'neck1', 'Neck2': 'neck2', 'Head': 'head', 'Tail': 'tail', 'L UpperArm': 'wl', 'R UpperArm': 'wr', 'L Thigh': 'hl1', 'L Calf': 'hl2', 'L Foot': 'hl3', 'L Toe0': 'hl4', 'R Thigh': 'hr1', 'R Calf': 'hr2', 'R Foot': 'hr3', 'R Toe0': 'hr4'}; B = Beast(folder, pre, n)
    if name == 'goose': # (its wings are painted on: give them a joint each, so they can lift)
        for s_, w in ((1, 'wl'), (-1, 'wr')): B.j[w] = V(s_ * 9, 40, 6); d = lin(6, 12, s_ * B.P[:, 0]) * lin(26, 34, B.P[:, 1]) * lin(12, 4, B.P[:, 2]) * (B.P[:, 1] < 50) * B.w('body'); i = B.names.index(w); print('wing', name, B.P.min(0).round(1), B.P.max(0).round(1), d.sum().round(2)); B.W *= (1 - d)[:, None]; B.W[:, i] += d
    B.scale(k / 100); B.meta.update(h=neck, bird=1, mouth=[0, neck, .2]); finish(B, name, picture(folder, tex, grade, (srgb(0x555555), srgb(0x999999))), B.meta, [dict(k=.98, e=.01)], 512)

JOBS = dict(gnash=lambda: goat('gnash', 'Goat_White_01', 'goat_white', False), snarl=lambda: goat('snarl', 'Goat_Brown_01', 'goat_brown', True), ox=ox, hound=hound, sheep=sheep, hen=lambda: bird('hen', 'Bird_Chicken_Brown_01', 'chicken', 'chicken_brown', lambda im: im, .95, .36), goose=lambda: bird('goose', 'Bird_Goose_Grey_01', 'goose', 'goose_gray', lambda im: im * 1.08, 1.05, .66))
if __name__ == '__main__':
    for j in sys.argv[3:] or JOBS: JOBS[j]()
