# The leaves of New York's trees and plants (assets/streets/leaves.*.webp, read by js/city/trees.js): sixteen pictures of
# twigs made from photographs of single leaves. The toolkit is Agent 00X's (../../../blacktie/tools/flora/sprays.py); the
# cells are ours. Every leaf is cut out of its photograph, placed in space along a twig and laid over the ones behind it.
#
#   python3 -I leaves.py <folder of ambientCG sets> <out folder> [only these cells, with commas]
#
# The folder holds <Id>/<Id>_1K-JPG_{Color,Opacity,NormalGL}.jpg for the ids in SRC (ambientCG, CC0; credits/streets.md).
# Written: leaves.2048.webp (three 2048 squares, one above the other: cut-out, normals, colour), leaves.low.webp (two
# 1024 squares: cut-out, colour) and _preview.png to look at.
import sys, os, math, numpy as np
from PIL import Image, ImageFilter, ImageDraw
SRCDIR, OUT = sys.argv[1], sys.argv[2]
N, SS = 512, 2          # pixels of a cell, and how much finer it is drawn
S = N * SS
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)

# ---------------------------------------------------------------- the photographs, cut into single leaves
# id: quarter turns (counter-clockwise) that bring the tip to the top
SRC = {'LeafSet%03d' % k: q for k, q in {1: 0, 2: 0, 4: 0, 10: 0, 13: 0, 14: 0, 16: 0, 17: 0, 18: 0, 19: 3, 20: 0, 24: 0, 29: 1}.items()}
SRC.update({'Foliage%03d' % k: 0 for k in (1, 2, 4, 6)}); SRC['Foliage008'] = 1
def components(m, minpx):
    h, w = m.shape; lab = np.zeros((h, w), np.int32); n = 0; out = []
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; y0 = y1 = y; x0 = x1 = x; c = 0
        while st:
            j, i = st.pop(); c += 1; y0 = min(y0, j); y1 = max(y1, j); x0 = min(x0, i); x1 = max(x1, i)
            for dj in (-1, 0, 1):
                for di in (-1, 0, 1):
                    q, p = j + dj, i + di
                    if 0 <= q < h and 0 <= p < w and m[q, p] and not lab[q, p]: lab[q, p] = n; st.append((q, p))
        if c >= minpx: out.append((n, x0, y0, x1, y1, c))
    return lab, out
class Piece:
    """One leaf: a pyramid of (linear rgb, alpha, normal) arrays, tip at the top; aspect = width / length."""
    def __init__(s, rgb, a, nm):
        s.aspect = a.shape[1] / a.shape[0]; s.lv = []
        k = a[..., None] > 0.5; mean = (rgb * a[..., None]).sum((0, 1)) / max(a.sum(), 1e-6)
        rgb = np.where(a[..., None] > 0.35, rgb, mean); s.mean = mean
        while True:
            s.lv.append((rgb, a, nm))
            h, w = a.shape
            if h < 24 or w < 8: break
            f = lambda q: (q[0:h // 2 * 2:2, 0:w // 2 * 2:2] + q[1:h // 2 * 2:2, 0:w // 2 * 2:2] + q[0:h // 2 * 2:2, 1:w // 2 * 2:2] + q[1:h // 2 * 2:2, 1:w // 2 * 2:2]) / 4
            wa = f(a) + 1e-4; rgb = f(rgb * a[..., None] + rgb * 1e-4) / wa[..., None]; nm = f(nm); a = f(a)
PIECES = {}
def pieces(i, only=None):
    if i not in PIECES:
        rd = lambda k, m: np.asarray(Image.open(f'{SRCDIR}/{i}/{i}_1K-JPG_{k}.jpg').convert(m), np.float32) / 255
        c, a, nm = lin(rd('Color', 'RGB')), rd('Opacity', 'L'), rd('NormalGL', 'RGB') * 2 - 1
        H, W = a.shape
        small = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BOX)) > 100
        lab, comps = components(small, 120); out = []
        big = np.asarray(Image.fromarray(lab.astype(np.int32)).resize((W, H), Image.NEAREST))
        for n, x0, y0, x1, y1, _ in comps:
            sl = (slice(max(0, y0 * 2 - 4), y1 * 2 + 6), slice(max(0, x0 * 2 - 4), x1 * 2 + 6)); own = big[sl]
            other = (own != n) & (own != 0); aa = np.where(other, 0, a[sl]); q = SRC[i]
            nn = np.rot90(nm[sl], q).copy()
            for _ in range(q): nn[..., 0], nn[..., 1] = -nn[..., 1].copy(), nn[..., 0].copy()
            out.append(Piece(np.rot90(c[sl], q), np.rot90(aa, q), nn))
        PIECES[i] = out
    return PIECES[i] if only is None else [PIECES[i][k] for k in only]

def dyed(ps, target, keep=0.55, contrast=1.0):
    """the same leaves with their average colour set to target (linear); keep: how much of their own hue differences stay"""
    out = []
    for p in ps:
        q = Piece.__new__(Piece); q.aspect = p.aspect; q.mean = np.asarray(target, np.float32); q.lv = []; lm = float(p.mean @ [0.3, 0.6, 0.1])
        for rgb, a, nm in p.lv:
            own = rgb / np.maximum(p.mean, 1e-4); l = (rgb @ np.array([0.3, 0.6, 0.1], np.float32) / lm)[..., None]
            q.lv.append((np.clip(own * keep + l * (1 - keep), 0.02, 4) ** contrast * q.mean, a, nm))
        out.append(q)
    return out
def slim(ps, k): return [q for q in ps if q.aspect < k]

# ---------------------------------------------------------------- a cell to draw on
def rot(ang, pitch, roll):
    ca, sa, cp, sp, cr, sr = math.cos(ang), math.sin(ang), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    Rz = np.array([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]); Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]); Ry = np.array([[cr, 0, sr], [0, 1, 0], [-sr, 0, cr]])
    return Rz @ Rx @ Ry
class Cell:
    def __init__(s, w=S, h=S, seed=1):
        s.w, s.h = w, h; s.c = np.zeros((h, w, 3), np.float32); s.a = np.zeros((h, w), np.float32); s.n = np.zeros((h, w, 3), np.float32); s.n[..., 2] = 1; s.R = np.random.RandomState(seed)
    def comp(s, x0, y0, rgb, a, n, shade=0.42, off=(5, 8), blur=6):
        """lay a picture (rgb, a, n; its top left corner at x0, y0 in image pixels) over the cell, its shadow first"""
        h, w = a.shape; m = blur * 2 + max(off)
        X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(s.w, x0 + w + m), min(s.h, y0 + h + m)
        if X1 <= X0 or Y1 <= Y0: return
        full = np.zeros((h + 2 * m, w + 2 * m), np.float32); full[m:m + h, m:m + w] = a
        ix, iy = X0 - (x0 - m), Y0 - (y0 - m)
        if shade:
            sh = np.asarray(Image.fromarray((np.roll(full, (off[1], off[0]), (0, 1)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255
            s.c[Y0:Y1, X0:X1] *= 1 - shade * sh[iy:iy + Y1 - Y0, ix:ix + X1 - X0][..., None]
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.w, x0 + w), min(s.h, y0 + h)
        if X1 <= X0 or Y1 <= Y0: return
        sl = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0)); A = a[sl]; k = A[..., None]; ds = (slice(Y0, Y1), slice(X0, X1))
        s.c[ds] = s.c[ds] * (1 - k) + rgb[sl] * k; s.n[ds] = s.n[ds] * (1 - k) + n[sl] * k; s.a[ds] = s.a[ds] + A * (1 - s.a[ds])
    def leaf(s, p, x, y, ang, L, pitch=0.0, roll=0.0, tint=(1, 1, 1), under=(1.25, 1.2, 1.35), shade=0.42, width=1.0, nk=1.0):
        """a leaf with its stalk at x, y (pixels, y up), pointing along ang (0 = up, counter-clockwise), L pixels long"""
        M = rot(ang, pitch, roll); W = L * p.aspect * width
        ux, uy = M[0, 0] * W, M[1, 0] * W; vx, vy = M[0, 1] * L, M[1, 1] * L; det = ux * vy - uy * vx
        if abs(det) < 0.12 * W * L: return
        back = M[2, 2] < 0; Mn = M.copy()
        q = [(x - ux / 2, y - uy / 2), (x + ux / 2, y + uy / 2), (x - ux / 2 + vx, y - uy / 2 + vy), (x + ux / 2 + vx, y + uy / 2 + vy)]
        xa, xb = int(min(t[0] for t in q)) - 1, int(max(t[0] for t in q)) + 2; ya, yb = int(min(t[1] for t in q)) - 1, int(max(t[1] for t in q)) + 2
        lv = max(0, min(len(p.lv) - 1, int(math.log2(max(1.0, p.lv[0][1].shape[0] / L)) + 0.35))); rgb, a, nm = p.lv[lv]; H, Wd = a.shape
        xs = np.arange(xa, xb) + 0.5 - x; ys = np.arange(yb - 1, ya - 1, -1) + 0.5 - y; X, Y = np.meshgrid(xs, ys)
        u = (X * vy - Y * vx) / det + 0.5; v = (Y * ux - X * uy) / det
        fx, fy = u * Wd - 0.5, (1 - v) * H - 0.5; ok = (u > 0) & (u < 1) & (v > 0) & (v < 1)
        x0 = np.clip(np.floor(fx).astype(int), 0, Wd - 2); y0 = np.clip(np.floor(fy).astype(int), 0, H - 2); tx = np.clip(fx - x0, 0, 1)[..., None]; ty = np.clip(fy - y0, 0, 1)[..., None]
        def smp(t):
            t3 = t if t.ndim == 3 else t[..., None]
            return (t3[y0, x0] * (1 - tx) + t3[y0, x0 + 1] * tx) * (1 - ty) + (t3[y0 + 1, x0] * (1 - tx) + t3[y0 + 1, x0 + 1] * tx) * ty
        A = smp(a)[..., 0] * ok; C = smp(rgb) * np.asarray(tint, np.float32); nn = smp(nm).copy(); nn[..., :2] *= nk
        if back: C = C * np.asarray(under, np.float32); nn[..., 2] *= -1
        n = nn @ M.T.astype(np.float32); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-4); n[..., 2] = np.abs(n[..., 2])
        s.comp(xa, s.h - yb, C.astype(np.float32), A.astype(np.float32), n.astype(np.float32), shade, blur=max(3, int(L * 0.05)), off=(max(2, int(L * 0.03)), max(3, int(L * 0.05))))
    def stem(s, pts, r0, r1, col, shade=0.3):
        """a round twig through pts (pixels, y up), its radius going from r0 to r1"""
        P = np.asarray(pts, float); n = len(P) - 1; m = max(r0, r1) + 3
        xa, xb, ya, yb = int(P[:, 0].min() - m), int(P[:, 0].max() + m) + 1, int(P[:, 1].min() - m), int(P[:, 1].max() + m) + 1
        X, Y = np.meshgrid(np.arange(xa, xb) + 0.5, np.arange(yb - 1, ya - 1, -1) + 0.5); best = np.full(X.shape, 1e9); nx = np.zeros(X.shape); ny = np.zeros(X.shape); rr = np.full(X.shape, 1.0)
        for i in range(n):
            a, b = P[i], P[i + 1]; d = b - a; L2 = max(1e-6, d @ d); t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / L2, 0, 1); ex, ey = X - a[0] - d[0] * t, Y - a[1] - d[1] * t; r = r0 + (r1 - r0) * (i + t) / n; q = np.hypot(ex, ey) - r; k = q < best
            best = np.where(k, q, best); nx = np.where(k, ex / r, nx); ny = np.where(k, ey / r, ny); rr = np.where(k, r, rr)
        A = np.clip(0.5 - best, 0, 1).astype(np.float32); nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.05, 1)); nn = np.stack([nx, ny, nz], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        g = (0.75 + 0.35 * nn[..., 1:2] * 0.5 + 0.25 * nn[..., 2:3]) * (0.9 + 0.2 * s.R.rand(*X.shape)[..., None]); s.comp(xa, s.h - yb, (np.asarray(col) * g).astype(np.float32), A, nn.astype(np.float32), shade, blur=4, off=(3, 4))
U = lambda R, a, b: a + (b - a) * R.rand()
def curve(x, y, ang, L, bend, n=10):
    """a bent line from x, y heading ang (0 = up): points and headings"""
    out = [(x, y, ang)]
    for i in range(n): ang += bend / n; x -= math.sin(ang) * L / n; y += math.cos(ang) * L / n; out.append((x, y, ang))
    return out
def at(cv, t):
    f = t * (len(cv) - 1); i = min(int(f), len(cv) - 2); k = f - i; a, b = cv[i], cv[i + 1]; return tuple(a[j] + (b[j] - a[j]) * k for j in range(3))

# a spray: twigs out from the middle of the cell with leaves along them, in layers from the shaded back to the front
def spray(c, leaves, layers=3, twigs=7, reach=0.40, n=12, L=0.2, splay=0.9, pitch=(-0.9, 0.5), roll=0.7, dark=0.5, pairs=False, col=(0.10, 0.075, 0.045), tw=5, tint=None, under=(1.25, 1.2, 1.35), bend=0.9, start=0.12, jit=0.16, width=1.0, shade=0.42, out=False):   # out: the shaded layer is the shortest (or a card reads as a pale ball with a dark rim)
    R = c.R; mid = c.w / 2
    for lay in range(layers):
        v = dark + (1 - dark) * (lay / max(1, layers - 1))
        for k in range(twigs):
            a0 = (k + R.rand()) / twigs * 6.2832 + lay * 1.3; ln = reach * c.w * U(R, 0.72, 1.04) * (1 - 0.12 * (layers - 1 - lay if out else lay)); cv = curve(mid + U(R, -0.05, 0.05) * c.w, mid + U(R, -0.05, 0.05) * c.w, a0, ln, U(R, -bend, bend))
            c.stem([p[:2] for p in cv], tw * SS / 2, tw * SS / 5, np.asarray(col) * v)
            for i in range(n):
                t = start + (1 - start) * (i + R.rand() * 0.5) / n; x, y, a = at(cv, min(1, t)); tip = i == n - 1
                for sd in ((-1, 1) if pairs and not tip else ((1 if i % 2 else -1),)):
                    p = leaves[R.randint(len(leaves))]; l = L * c.w * U(R, 0.72, 1.18) * (1 - 0.25 * t); aa = a + (0 if tip else sd * (splay + U(R, -0.35, 0.35)))
                    f = v * U(R, 1 - jit, 1 + jit); w = U(R, -1, 1) * 0.08; tn = tint(R) if tint else (1, 1, 1)
                    c.leaf(p, x, y, aa, l, pitch=U(R, *pitch), roll=U(R, -roll, roll), tint=(tn[0] * f * (1 + w), tn[1] * f, tn[2] * f * (1 - w)), under=under, width=width, shade=shade)

# ---------------------------------------------------------------- the sixteen cells
CELLS = {}
def cell(i, w=1):
    def deco(fn): CELLS[i] = (fn, w); return fn
    return deco
def cut(p, shape):
    """the leaf cut to another outline: shape(u, v) -> 0..1, u across (-1..1), v up (0..1)"""
    q = Piece.__new__(Piece); q.aspect = p.aspect; q.mean = p.mean; q.lv = []
    for rgb, a, nm in p.lv:
        h, w = a.shape; V, X = np.mgrid[0:h, 0:w]; m = shape((X + 0.5) / w * 2 - 1, 1 - (V + 0.5) / h, h).astype(np.float32); q.lv.append((rgb, m, nm))
    return q
@cell(0)
def plane(c): spray(c, dyed(pieces('LeafSet010'), (0.098, 0.150, 0.040), 0.6), layers=4, twigs=7, n=6, L=0.20, reach=0.36, splay=1.0, col=(0.13, 0.11, 0.06), tw=4, dark=0.30, jit=0.24, shade=0.6, out=True, under=(1.5, 1.4, 1.8))
@cell(1)
def locust(c):
    # honey locust: long leaves of many small leaflets in pairs, airy, light coming through everywhere
    R = c.R; P = dyed(pieces('LeafSet002') + pieces('LeafSet024', [0, 1, 2]), (0.125, 0.180, 0.040), 0.4); P = P[-3:]; mid = c.w / 2
    for lay in range(4):
        v = (0.42, 0.62, 0.82, 1.05)[lay]
        for k in range(11):
            a0 = (k + R.rand()) / 11 * 6.2832 + lay * 0.7; r0 = c.w * U(R, 0.0, 0.15); cv = curve(mid - math.sin(a0) * r0, mid + math.cos(a0) * r0, a0 + U(R, -0.5, 0.5), c.w * U(R, 0.24, 0.34), U(R, -0.9, 0.9)); c.stem([p[:2] for p in cv], 3.4, 1.6, np.array([0.12, 0.13, 0.04]) * v, shade=0.15); f0 = v * U(R, 0.85, 1.15)
            for i in range(13):
                x, y, a = at(cv, 0.1 + 0.9 * i / 13)
                for sd in (-1, 1): f = f0 * U(R, 0.85, 1.15); c.leaf(P[R.randint(3)], x, y, a + sd * U(R, 0.95, 1.3), c.w * U(R, 0.058, 0.074) * (1 - 0.35 * i / 13), pitch=U(R, -0.5, 0.4), roll=U(R, -0.5, 0.5), tint=(f, f, f), width=0.52, shade=0.28)
@cell(2)
def pear(c): spray(c, dyed(pieces('LeafSet004'), (0.066, 0.112, 0.030), 0.6), layers=4, twigs=8, n=9, L=0.125, reach=0.40, splay=0.95, col=(0.09, 0.065, 0.045), tw=4, dark=0.32, jit=0.24, shade=0.6, out=True, under=(1.7, 1.5, 2.0))
def lobes(u, v, h):
    # pin oak: deep square-cut lobes with points, on a narrow middle
    e = 0.13; s = np.abs(u); r = e + 0.02 + 0 * v
    for y0, l in ((0.30, 0.72), (0.52, 1.0), (0.74, 0.74)): r = np.maximum(r, l * np.clip(1 - np.abs(v - y0 - s * 0.16) / 0.085, 0, 1) ** 0.45)
    r = np.maximum(r, 0.5 * np.clip((1.0 - v) / 0.2, 0, 1) * (v > 0.78)); r = np.where(v < 0.17, 0.035, r); return np.clip((r - s) * h * 0.25 + 0.5, 0, 1)
@cell(3)
def oak(c): spray(c, dyed([cut(p, lobes) for p in pieces('LeafSet010')], (0.070, 0.112, 0.030), 0.6), layers=4, twigs=8, n=7, L=0.18, reach=0.37, splay=0.95, col=(0.10, 0.08, 0.05), tw=4, dark=0.32, jit=0.24, shade=0.55, out=True)
def fan(u, v, h):
    # ginkgo: a fan on a stalk, a notch in the middle, a wavy rim
    x, y = u * 0.62, v - 0.30; r = np.hypot(x, y); t = np.abs(np.arctan2(x, y)); rim = 0.62 * (1 + 0.04 * np.sin(t * 19)) * (1 - 0.35 * np.exp(-(t / 0.07) ** 2)); f = np.minimum(rim - r, (1.02 - t) * r * 1.0); st = np.minimum(0.022 - np.abs(x), 0.34 - v); return np.clip(np.maximum(f, st) * h * 0.5 + 0.5, 0, 1)
@cell(4)
def ginkgo(c): spray(c, dyed([cut(p, fan) for p in pieces('LeafSet024', [0, 1, 2, 3])], (0.120, 0.182, 0.046), 0.5), layers=4, twigs=8, n=8, L=0.145, reach=0.39, splay=1.0, col=(0.15, 0.13, 0.09), tw=5, dark=0.36, jit=0.2, shade=0.55, out=True, under=(1.35, 1.3, 1.5))
@cell(5)
def cherry(c): spray(c, dyed(pieces('LeafSet001', [0, 2, 3, 4, 5]), (0.072, 0.115, 0.034), 0.6), layers=4, twigs=8, n=9, L=0.15, reach=0.39, splay=0.8, col=(0.11, 0.05, 0.035), tw=4, dark=0.34, jit=0.24, shade=0.58, out=True)
@cell(6)
def elm(c): spray(c, dyed(pieces('LeafSet024', [0, 1, 2, 3, 4, 5]), (0.082, 0.132, 0.036), 0.6), layers=4, twigs=8, n=9, L=0.125, reach=0.40, splay=0.95, col=(0.11, 0.09, 0.06), tw=4, dark=0.33, jit=0.24, shade=0.58, out=True)
@cell(7)
def box(c):
    # clipped evergreens: sprigs of small leaves set all through a round head
    R = c.R; P = dyed(pieces('LeafSet002'), (0.060, 0.100, 0.030), 0.55); mid = c.w / 2
    for lay in range(5):
        v = (0.32, 0.48, 0.68, 0.9, 1.15)[lay]
        for k in range(18):
            a = R.rand() * 6.2832; r = c.w * 0.27 * math.sqrt(R.rand()) * (1.1, 1.05, 1.0, 0.85, 0.7)[lay]; f = v * U(R, 0.84, 1.16); w = U(R, -0.1, 0.1); h = a + U(R, -0.7, 0.7); l = c.w * U(R, 0.15, 0.21)
            c.leaf(P[R.randint(6)], mid - math.sin(a) * r * 1.35 + math.sin(h) * l * 0.5, mid + math.cos(a) * r * 1.35 - math.cos(h) * l * 0.5, h, l, pitch=U(R, -0.8, 0.35), roll=U(R, -0.6, 0.6), tint=(f * (1 + w), f, f * (1 - w)), under=(1.5, 1.4, 1.7), shade=0.45)
@cell(8)
def ivy(c):
    R = c.R; P = dyed(pieces('LeafSet017')[:4] + pieces('LeafSet029')[:4], (0.062, 0.108, 0.034), 0.6, 0.85); mid = c.w / 2
    for lay in range(5):
        v = (0.34, 0.5, 0.7, 0.92, 1.12)[lay]
        for k in range(24):
            a, r = R.rand() * 6.2832, c.w * (0.27, 0.36, 0.38, 0.34, 0.27)[lay] * math.sqrt(R.rand()); h = math.pi + U(R, -0.9, 0.9); l = c.w * U(R, 0.10, 0.16); f = v * U(R, 0.86, 1.14); w = U(R, -1, 1) * 0.07
            c.leaf(P[R.randint(len(P))], mid + math.cos(a) * r + math.sin(h) * l * 0.45, mid + math.sin(a) * r - math.cos(h) * l * 0.45, h, l, pitch=U(R, -0.7, 0.1), roll=U(R, -0.45, 0.45), tint=(f * (1 + w), f, f * (1 - w)), shade=0.5)
@cell(9)
def umbel(c):
    # heads of five-petalled florets, white (the plant colours them)
    R = c.R
    def floret(x, y, r, v):
        a0 = R.rand() * 6.28; d = int(r * 1.25); Y, X = np.mgrid[0:2 * d, 0:2 * d]; X = X - d + 0.5; Y = d - Y - 0.5
        A = np.zeros((2 * d, 2 * d), np.float32); C = np.zeros((2 * d, 2 * d, 3), np.float32); tilt = U(R, 0.7, 1.0); ta = R.rand() * 6.28; X2 = X * math.cos(ta) + Y * math.sin(ta); Y2 = (-X * math.sin(ta) + Y * math.cos(ta)) / tilt
        for j in range(5):
            a = a0 + j * 1.2566; px, py = X2 * math.cos(a) + Y2 * math.sin(a), -X2 * math.sin(a) + Y2 * math.cos(a); e = ((px - r * 0.52) / (r * 0.5)) ** 2 + (py / (r * 0.38)) ** 2; k = np.clip((1 - e) * r * 0.25, 0, 1).astype(np.float32); g = v * (0.62 + 0.4 * np.clip(px / r, 0, 1) - 0.12 * (np.abs(py) < r * 0.03)); C = C * (1 - k[..., None]) + (g * k)[..., None] * np.array([0.92, 0.9, 0.9]); A = np.maximum(A, k)
        ctr = np.clip((r * 0.13 - np.hypot(X2, Y2)) * 0.6, 0, 1)[..., None]; C = C * (1 - ctr) + ctr * np.array([0.55, 0.5, 0.2]); nn = np.stack([X / r * 0.35, Y / r * 0.35, np.ones_like(X)], -1).astype(np.float32); nn /= np.linalg.norm(nn, axis=-1, keepdims=True); c.comp(int(x) - d, int(c.h - y) - d, C.astype(np.float32), A, nn, shade=0.4, blur=5, off=(3, 5))
    # loose heads of five to nine florets, scattered over the cell
    for k in range(34):
        a = k * 2.39996 + U(R, -0.3, 0.3); q = 0.41 * math.sqrt((k + 0.5) / 34); hx, hy = 0.5 + math.cos(a) * q, 0.5 + math.sin(a) * q; n = R.randint(5, 10)
        for i in range(n): b = i * 2.39996 + k; w = 0.036 * math.sqrt(i); floret(hx * c.w + math.cos(b) * w * c.w, hy * c.h + math.sin(b) * w * c.w, c.w * 0.029 * U(R, 0.85, 1.15), 0.66 + 0.4 * (1 - i / n))
def blades(c, P, n, hgt, spread, tint, lean=0.55, base=0.5, width=1.0, shade=0.3):
    R = c.R
    for k in range(n):
        t = k / n; v = 0.42 + 0.62 * t; x = c.w * (base + U(R, -1, 1) * spread * (0.35 + 0.65 * R.rand())); a = -(x / c.w - base) / max(spread, 1e-3) * lean * U(R, 0.4, 1.2) + U(R, -0.18, 0.18); f = v * U(R, 0.8, 1.2); tn = tint(R)
        c.leaf(P[R.randint(len(P))], x, -c.h * 0.01, a, c.h * U(R, *hgt), pitch=U(R, -0.55, 0.35), roll=U(R, -0.8, 0.8), tint=(tn[0] * f, tn[1] * f, tn[2] * f), under=(1.1, 1.1, 1.1), width=width, shade=shade)
GRASS = lambda: slim(pieces('Foliage001') + pieces('Foliage006'), 0.11)
@cell(10)
def grass(c):
    # fresh grass with the odd dry blade
    P = dyed(GRASS(), (0.100, 0.150, 0.034), 0.6); D = dyed(GRASS(), (0.36, 0.29, 0.13), 0.3); R = c.R
    blades(c, P * 5 + D, 130, (0.4, 0.96), 0.33, lambda R: (1, 1, 1), width=0.75)
@cell(11)
def straw(c):
    # dry summer grass gone to seed
    D = dyed(GRASS(), (0.36, 0.300, 0.170), 0.25, 0.8); P = dyed(GRASS(), (0.17, 0.185, 0.060), 0.5); blades(c, D * 4 + P, 90, (0.32, 0.72), 0.33, lambda R: (1, 1, 1), width=0.55)
    H = dyed(slim(pieces('Foliage002'), 0.2) + slim(pieces('Foliage004'), 0.3), (0.37, 0.300, 0.180), 0.5); blades(c, H, 40, (0.55, 0.97), 0.33, lambda R: (1, 1, 1), lean=0.6, width=0.95, shade=0.2)
@cell(12)
def fern(c):
    # fronds arching out of one crown at the foot of the cell
    R = c.R; P = dyed(pieces('LeafSet013', [1, 2, 3, 4]), (0.088, 0.150, 0.034), 0.3, 0.8)
    for lay in range(3):
        v = (0.45, 0.72, 1.05)[lay]
        for k in range(6):
            a0 = ((k + 0.5) / 6 * 2 - 1) * 1.05 + U(R, -0.12, 0.12); ln = c.h * U(R, 0.68, 0.9) * (1 - 0.2 * abs(a0)); cv = curve(c.w / 2 + U(R, -0.03, 0.03) * c.w, 0, a0 * 0.55, ln, a0 * 0.9, 14); c.stem([p[:2] for p in cv], 5, 2, np.array([0.13, 0.12, 0.04]) * v, shade=0.2)
            for i in range(24):
                t = 0.12 + 0.88 * i / 24; x, y, a = at(cv, t); l = c.w * 0.15 * min(1, (t - 0.04) * 5) * (1.02 - t) ** 0.7
                for sd in (-1, 1): f = v * U(R, 0.85, 1.15); c.leaf(P[R.randint(4)], x, y, a + sd * 1.2, max(6, l), pitch=U(R, -0.4, 0.2), roll=sd * U(R, 0, 0.6), tint=(f, f, f), width=1.35, shade=0.25)
@cell(13)
def yew(c):
    R = c.R; P = dyed(pieces('LeafSet019'), (0.040, 0.078, 0.026), 0.35)
    for lay in range(4):
        v = (0.4, 0.62, 0.88, 1.2)[lay]
        for k in range(16): a = (k + R.rand()) / 16 * 6.2832; r = c.w * U(R, 0.0, 0.2); f = v * U(R, 0.85, 1.15); c.leaf(P[R.randint(3)], c.w / 2 - math.sin(a) * r, c.h / 2 + math.cos(a) * r, a + U(R, -0.4, 0.4), c.w * U(R, 0.2, 0.28), pitch=U(R, -0.6, 0.3), roll=U(R, -0.6, 0.6), tint=(f, f, f), width=1.2, shade=0.42)
@cell(14)
def herb(c):
    # broad leaves standing up from the ground: hostas, plantain, saplings
    R = c.R; P = dyed(pieces('LeafSet018') + pieces('LeafSet004', [0, 1, 2]), (0.080, 0.135, 0.036), 0.6)
    for lay in range(4):
        v = (0.38, 0.58, 0.82, 1.08)[lay]
        for k in range(11):
            a = ((k + R.rand()) / 11 * 2 - 1) * 1.25; r = c.h * (0.42, 0.34, 0.22, 0.1)[lay] * U(R, 0.7, 1.1); x = c.w / 2 - math.sin(a) * r * 0.8; y = c.h * 0.03 + math.cos(a) * r; f = v * U(R, 0.85, 1.15); c.stem([(c.w / 2, 0), (x, y)], 4, 3, np.array([0.1, 0.13, 0.04]) * v, shade=0.2)
            c.leaf(P[R.randint(len(P))], x, y, a * 1.2 + U(R, -0.3, 0.3), c.h * U(R, 0.24, 0.36), pitch=U(R, -0.9, 0.1), roll=U(R, -0.6, 0.6), tint=(f, f, f), shade=0.45)
@cell(15)
def blossom(c):
    # summer flowers for tree pits and planters: heads on stems over small leaves (white: the plant colours them)
    R = c.R; P = pieces('LeafSet018'); m = P[0].mean
    for lay in range(3):
        for k in range(17):
            a = k * 2.39996 + lay; r = c.w * 0.40 * math.sqrt((k + 0.5) / 17); x, y = c.w / 2 + math.cos(a) * r, c.h / 2 + math.sin(a) * r; l = c.w * U(R, 0.040, 0.058); f = (0.6, 0.8, 1.0)[lay] * U(R, 0.9, 1.1); n = R.randint(8, 12)
            for ring, s in ((0, 1.0), (1, 0.66)):
                for i in range(n): c.leaf(P[R.randint(3)], x, y, (i + ring * 0.5) / n * 6.2832, l * s, pitch=U(R, -0.5, 0.1), roll=U(R, -0.3, 0.3), tint=tuple(np.array([0.85, 0.83, 0.82]) / m * f * (1 - 0.12 * ring)), width=1.1, shade=0.25)

# ---------------------------------------------------------------- draw, shrink, pack
def dilate(rgb, a, it=48):
    """give the empty pixels the colour of the leaves next to them, so edges stay leaf-coloured as the picture shrinks"""
    w = a[..., None].copy(); acc = rgb * w; m = acc.sum((0, 1)) / max(w.sum(), 1e-6)
    out, k, p = acc.copy(), w.copy(), 1
    while p < it:
        im = lambda t: (np.pad(t, ((p, p), (p, p), (0, 0)))); A, K = im(out), im(k); out2 = np.zeros_like(out); k2 = np.zeros_like(k)
        for dy, dx in ((0, 0), (p, 0), (-p, 0), (0, p), (0, -p), (p, p), (-p, -p), (p, -p), (-p, p)): sl = (slice(p + dy, p + dy + a.shape[0]), slice(p + dx, p + dx + a.shape[1])); out2 += A[sl]; k2 += K[sl]
        out, k, p = out2 / 9, k2 / 9, p * 2
        done = w[..., 0] > 0.02
    fill = np.where(k > 1e-5, out / np.maximum(k, 1e-5), m); u = np.clip(a[..., None] * 4, 0, 1); own = rgb
    return own * u + fill * (1 - u)
def down(t, k): h, w = t.shape[0] // k, t.shape[1] // k; return t[:h * k, :w * k].reshape(h, k, w, k, -1).mean((1, 3))
if __name__ == '__main__':
    only = [int(q) for q in sys.argv[3].split(',')] if len(sys.argv) > 3 else sorted(CELLS)
    A = 4 * N; col = np.zeros((A, A, 3), np.float32); al = np.zeros((A, A), np.float32); nr = np.zeros((A, A, 3), np.float32); nr[..., 2] = 1
    for i in only:
        fn, w = CELLS[i]; c = Cell(S * w, S, seed=100 + i); fn(c); print(i, fn.__name__, 'cover %.2f' % c.a.mean(), 'mean', [round(float(q), 3) for q in (c.c * c.a[..., None]).sum((0, 1)) / c.a.sum()], flush=True)
        m = 6 * SS; c.a[:m] = 0; c.a[-m:] *= 0 if i not in (10, 11, 12, 14) else 1; c.a[:, -m:] = 0   # an empty border, so a card never picks up its neighbour
        c.a[:, :m] = 0
        a = down(c.a, SS)[..., 0]; rgb = down(c.c * c.a[..., None], SS) / np.maximum(a[..., None], 1e-4); nn = down(c.n * c.a[..., None], SS); nn[..., 2] += 1e-3 + (1 - a); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        y, x = (i // 4) * N, (i % 4) * N; col[y:y + N, x:x + N * w] = dilate(rgb, a); al[y:y + N, x:x + N * w] = a; nr[y:y + N, x:x + N * w] = nn
    u8 = lambda t: (np.clip(t, 0, 1) * 255 + 0.5).astype(np.uint8)
    C = Image.fromarray(u8(srgb(col))); Al = Image.fromarray(u8(al)); Nm = Image.fromarray(u8(np.concatenate([nr[..., :2] * 0.5 + 0.5, np.full((A, A, 1), 0.5)], -1)))
    s = Image.new('RGB', (A, A * 3)); s.paste(Al.convert('RGB'), (0, 0)); s.paste(Nm, (0, A)); s.paste(C, (0, A * 2)); s.save(f'{OUT}/leaves.2048.webp', quality=84, method=6)
    h = A // 2; s = Image.new('RGB', (h, h * 2)); s.paste(Al.resize((h, h), Image.BOX).convert('RGB'), (0, 0)); s.paste(C.resize((h, h), Image.LANCZOS), (0, h)); s.save(f'{OUT}/leaves.low.webp', quality=80, method=6)
    prev = Image.new('RGB', (A, A), (96, 110, 128)); prev.paste(C, (0, 0), Al); prev.save(f'{OUT}/_preview.png')
    print({f: os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.startswith('leaves')})
