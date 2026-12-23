"""The MakeHuman base mesh and its shapes (CC0), and a small software renderer. Everything in metres, Y up, facing +Z, +X the person's left.

  base()                      V (n,3), quads F, their texture corners FT, UV, group name per quad
  target(path)                one shape: (vertex numbers, offsets)
  macro(gender, age, race..)  the average head and body for those
  raster(P, tris, W, H)       z-buffer: triangle number and barycentric weights per pixel"""
import gzip, os, json, glob
import numpy as np
from numba import njit
MH = os.environ.get('MH_DIR', os.path.expanduser('~/mh')); D = MH + '/mpfb/data'

def base():
    V, UV, F, FT, G = [], [], [], [], []; g = ''
    for l in open(D + '/3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l[2:].strip()
        elif l.startswith('f '):
            q = [c.split('/') for c in l.split()[1:]]; q = q if len(q) == 4 else q + [q[-1]]
            F.append([int(c[0]) - 1 for c in q]); FT.append([int(c[1]) - 1 for c in q]); G.append(g)
    return np.array(V) * 0.1, np.array(F), np.array(FT), np.array(UV), np.array(G)

def read_target(f):
    o = gzip.open(f, 'rt') if f.endswith('.gz') else open(f); ix, d = [], []
    for l in o:
        if l.startswith('#') or not l.strip(): continue
        a = l.split(); ix.append(int(a[0])); d.append([float(x) for x in a[1:4]])
    return np.array(ix, int), np.array(d).reshape(-1, 3) * 0.1
def target(name, n=19158):
    ix, d = read_target(D + '/targets/' + name + '.target.gz'); o = np.zeros((n, 3)); o[ix] = d; return o

def macro(gender=0.0, age=35, race=(0, 0, 1), weight=0.5, muscle=0.5):
    """gender 0 woman to 1 man; age in years (18 to 90); race: shares of (african, asian, caucasian)"""
    a = np.clip((age - 25) / 65, 0, 1); ages = [('young', 1 - a), ('old', a)]; out = 0; r = np.array(race, float); r /= r.sum()
    for g, gw in (('female', 1 - gender), ('male', gender)):
        for an, aw in ages:
            if gw * aw <= 0: continue
            for rn, rw in zip(('african', 'asian', 'caucasian'), r):
                if rw > 0: out = out + gw * aw * rw * target('macrodetails/%s-%s-%s' % (rn, g, an))
            for mn, mw in (('minmuscle', max(0, 1 - 2 * muscle)), ('averagemuscle', 1 - abs(2 * muscle - 1)), ('maxmuscle', max(0, 2 * muscle - 1))):
                for wn, ww in (('minweight', max(0, 1 - 2 * weight)), ('averageweight', 1 - abs(2 * weight - 1)), ('maxweight', max(0, 2 * weight - 1))):
                    if mw * ww > 0: out = out + gw * aw * mw * ww * target('macrodetails/universal-%s-%s-%s-%s' % (g, an, mn, wn))
    return out

def tri(F): 
    t = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return t
def normals(V, T):
    n = np.zeros_like(V); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; f = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))

@njit(cache=True)
def _ras(P, T, W, H, cull):
    zb = np.full((H, W), 1e9); idb = np.full((H, W), -1, np.int64); bc = np.zeros((H, W, 3))
    for t in range(len(T)):
        a = P[T[t, 0]]; b = P[T[t, 1]]; c = P[T[t, 2]]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-12 or (cull and d > 0): continue
        x0 = max(0, int(np.floor(min(a[0], b[0], c[0]) - 0.5))); x1 = min(W - 1, int(np.ceil(max(a[0], b[0], c[0]) - 0.5)))
        y0 = max(0, int(np.floor(min(a[1], b[1], c[1]) - 0.5))); y1 = min(H - 1, int(np.ceil(max(a[1], b[1], c[1]) - 0.5)))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px = x + 0.5; py = y + 0.5
                w1 = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / d; w2 = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / d; w0 = 1 - w1 - w2
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                z = w0 * a[2] + w1 * b[2] + w2 * c[2]
                if z < zb[y, x]: zb[y, x] = z; idb[y, x] = t; bc[y, x, 0] = w0; bc[y, x, 1] = w1; bc[y, x, 2] = w2
    return idb, bc, zb
def raster(P, T, W, H, cull=False): return _ras(np.ascontiguousarray(P, float), np.ascontiguousarray(T, np.int64), W, H, cull)

def bilinear(img, x, y):
    """img (H,W,C) at pixel positions (centres at .5)"""
    H, W = img.shape[:2]; x = np.clip(x - .5, 0, W - 1.001); y = np.clip(y - .5, 0, H - 1.001); i, j = x.astype(int), y.astype(int); u, v = (x - i)[..., None], (y - j)[..., None]
    return (img[j, i] * (1 - u) + img[j, i + 1] * u) * (1 - v) + (img[j + 1, i] * (1 - u) + img[j + 1, i + 1] * u) * v
