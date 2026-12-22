# The leaf atlas (assets/tex/leaves.*.webp, read by js/flora.js): sixteen pictures of twigs, made from photographs of
# single leaves. Every leaf is cut out of its photograph, placed in space along a twig (turned, tilted, rolled, some
# showing their paler underside) and laid over the ones behind it, on which it throws a soft shadow; so a card in the
# game carries dozens of real leaves with their veins and blemishes, and the normals of each one.
#
#   python3 -I sprays.py <folder of ambientCG sets> <out folder>
#
# The folder holds <Id>/<Id>_1K-JPG_{Color,Opacity,NormalGL}.jpg for the ids in SRC (ambientCG, CC0; credited in
# CREDITS.md). Written: leaves.2048.webp (three 2048 squares, one above the other: cut-out, normals, colour) and
# leaves.low.webp (two 1024 squares: cut-out, colour).
import sys, os, math, numpy as np
from PIL import Image, ImageFilter, ImageDraw
SRCDIR, OUT = sys.argv[1], sys.argv[2]
N, SS = 512, 2          # pixels of a cell, and how much finer it is drawn
S = N * SS
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)

# ---------------------------------------------------------------- the photographs, cut into single leaves
# id: quarter turns (counter-clockwise) that bring the tip to the top
SRC = {'LeafSet002': 0, 'LeafSet003': 0, 'LeafSet013': 0, 'LeafSet017': 0, 'LeafSet018': 0, 'LeafSet019': 3, 'LeafSet022': 0, 'LeafSet024': 0, 'LeafSet025': 0,
       'Foliage001': 0, 'Foliage002': 0, 'Foliage003': 0, 'Foliage004': 0, 'Foliage006': 0, 'Foliage008': 1}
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
@cell(0)
def lemon(c): spray(c, dyed(pieces('LeafSet022', [1, 2, 3, 5, 1, 2, 5, 0]), (0.088, 0.142, 0.042), 0.7), layers=3, twigs=6, n=9, L=0.225, reach=0.37, splay=0.95, col=(0.11, 0.12, 0.05), under=(1.7, 1.5, 2.2), dark=0.36, jit=0.22, shade=0.6, out=True)
@cell(1)
def olive(c):
    # long narrow leaves in pairs: grey-green above, silver underneath, and many turned over
    top, sil = dyed(pieces('LeafSet013', [1, 2, 3, 4]), (0.110, 0.145, 0.062), 0.3, 0.7), dyed(pieces('LeafSet013', [3, 4]), (0.30, 0.335, 0.235), 0.2, 0.5)
    spray(c, top + top[:2] + sil[:1] + sil[1:], layers=3, twigs=9, n=13, L=0.14, reach=0.41, splay=0.75, pairs=True, col=(0.16, 0.14, 0.10), tw=4, bend=0.7, dark=0.42, under=(2.3, 2.0, 3.0), width=1.2)
@cell(2)
def pine(c):
    R = c.R; mid = c.w / 2
    def tuft(x, y, a, r, v):
        # a brush of long needles round the end of a shoot: hundreds of strokes from dark to light
        d = int(r * 1.35); im = [Image.new('L', (2 * d, 2 * d)) for _ in range(4)]; dr = [ImageDraw.Draw(q) for q in im]
        for i in range(130):
            g = min(3, int(i / 130 * 4)); aa = a + (R.rand() ** 0.8) * 2.0 * (1 if R.rand() < 0.5 else -1); l = r * U(R, 0.7, 1.12) * (1 - 0.18 * abs(aa - a) / 2.0); b = U(R, -0.25, 0.25); s0 = R.rand() * 0.22 * r; x0, y0 = d - math.sin(a) * s0, d - math.cos(a) * s0; pts = []
            for q in range(5): t = q / 4; an = aa + b * t; pts.append((x0 - math.sin(an) * l * t, y0 - math.cos(an) * l * t))
            dr[g].line(pts, fill=255, width=3 if g < 3 else 2, joint='curve')
        for g, q in enumerate(im):
            A = np.asarray(q, np.float32) / 255; Y, X = np.mgrid[0:2 * d, 0:2 * d]; nx, ny = (X - d) / r * 0.7, -(Y - d) / r * 0.7; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0.2, 1)); nn = np.stack([nx, ny, nz], -1).astype(np.float32); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
            k = v * (0.30, 0.60, 1.05, 1.75)[g]; h = U(R, -0.1, 0.1); C = np.zeros((2 * d, 2 * d, 3), np.float32) + np.array([0.082 * (1 + h), 0.128, 0.040 * (1 - h)], np.float32) * k; C *= (0.85 + 0.3 * R.rand(2 * d, 2 * d, 1)).astype(np.float32)
            c.comp(int(x) - d, int(c.h - y) - d, C, A, nn, shade=0.35 if g == 0 else 0.12, blur=7, off=(5, 9))
    for lay in range(3):
        v = (0.40, 0.72, 1.05)[lay]; m = (9, 8, 6)[lay]
        for k in range(m):
            a0 = (k + R.rand() * 0.7) / m * 6.2832 + lay * 1.1; cv = curve(mid, mid, a0, c.w * U(R, 0.62, 1.0) * (0.36, 0.33, 0.24)[lay], U(R, -0.6, 0.6)); c.stem([p[:2] for p in cv], 7, 4, np.array([0.13, 0.085, 0.05]) * v)
            x, y, a = at(cv, 1.0); tuft(x, y, a, c.w * U(R, 0.105, 0.125), v * U(R, 0.85, 1.15))
            if lay == 1: x, y, a = at(cv, 0.45); tuft(x, y, a + U(R, 0.5, 1.0) * (1 if R.rand() < 0.5 else -1), c.w * U(R, 0.09, 0.11), v * U(R, 0.7, 0.95))
    for k in range(2): tuft(mid + U(R, -0.05, 0.05) * c.w, mid + U(R, -0.05, 0.05) * c.w, k * 3.1 + R.rand(), c.w * U(R, 0.11, 0.125), 1.05)
@cell(3)
def cypress(c):
    # flat sprays of scale leaves, all reaching upward
    R = c.R; P = dyed(pieces('LeafSet019'), (0.050, 0.092, 0.032), 0.35)
    for lay in range(5):
        v = (0.36, 0.52, 0.74, 0.95, 1.2)[lay]
        for k in range(11):
            x = c.w * (0.5 + 0.38 * ((k + R.rand()) / 11 * 2 - 1)); y = c.h * (0.03 + 0.62 * ((k * 0.382 + lay * 0.27 + R.rand() * 0.25) % 1)); a = -(x / c.w - 0.5) * 1.2 + U(R, -0.32, 0.32); f = v * U(R, 0.85, 1.15)
            c.leaf(P[R.randint(3)], x, y, a, c.w * U(R, 0.24, 0.36), pitch=U(R, -0.5, 0.3), roll=U(R, -0.6, 0.6), tint=(f, f, f), width=1.25, shade=0.4)
@cell(4)
def lentisk(c):
    # sprigs of small leathery leaves set all through a round head
    R = c.R; P = dyed(pieces('LeafSet002'), (0.080, 0.118, 0.040), 0.55); mid = c.w / 2
    for lay in range(5):
        v = (0.32, 0.48, 0.68, 0.9, 1.15)[lay]
        for k in range(15):
            a = R.rand() * 6.2832; r = c.w * 0.27 * math.sqrt(R.rand()) * (1.1, 1.05, 1.0, 0.85, 0.7)[lay]; f = v * U(R, 0.84, 1.16); w = U(R, -0.1, 0.1)
            h = a + U(R, -0.7, 0.7); l = c.w * U(R, 0.17, 0.235)
            c.leaf(P[R.randint(6)], mid - math.sin(a) * r * 1.3 + math.sin(h) * l * 0.5, mid + math.cos(a) * r * 1.3 - math.cos(h) * l * 0.5, h, l, pitch=U(R, -0.8, 0.35), roll=U(R, -0.6, 0.6), tint=(f * (1 + w), f, f * (1 - w)), under=(1.5, 1.4, 1.7), shade=0.45)
@cell(5)
def ivy(c):
    # ivy on a wall: a mat of leaves, tips down, that lets go in runners all round. The shaded leaves lie only under the
    # middle, or every card would be a pale ball with a dark rim
    R = c.R; P = dyed(pieces('LeafSet017'), (0.070, 0.118, 0.040), 0.7, 0.85); mid = c.w / 2
    def lf(x, y, h, l, v): f = v * U(R, 0.86, 1.14); w = U(R, -1, 1) * 0.07; c.leaf(P[R.randint(6)], x + math.sin(h) * l * 0.45, y - math.cos(h) * l * 0.45, h, l, pitch=U(R, -0.7, 0.1), roll=U(R, -0.45, 0.45), tint=(f * (1 + w), f, f * (1 - w)), shade=0.5)
    for v, r1, n in ((0.34, 0.24, 22), (0.55, 0.29, 24)):
        for k in range(n): a, r = R.rand() * 6.2832, c.w * r1 * math.sqrt(R.rand()); lf(mid + math.cos(a) * r, mid + math.sin(a) * r, math.pi + U(R, -0.8, 0.8), c.w * U(R, 0.11, 0.16), v)
    for lay, v in ((0, 0.8), (1, 1.02)):
        for k in range(9):
            a0 = (k + 0.2 + 0.6 * R.rand()) / 9 * 6.2832 + lay * 0.35; ln = c.w * (0.44 if R.rand() < 0.55 else 0.33) * U(R, 0.85, 1.0) * (1 - 0.18 * lay); cv = curve(mid + U(R, -0.06, 0.06) * c.w, mid + U(R, -0.06, 0.06) * c.w, a0, ln, U(R, -0.9, 0.9))
            c.stem([p[:2] for p in cv], 3.2 * SS / 2, 1.6 * SS / 2, np.asarray((0.13, 0.095, 0.05)) * v)
            for i in range(8):
                t = 0.2 + 0.8 * (i + R.rand() * 0.4) / 7.4; x, y, a = at(cv, min(1, t)); side = 1 if i % 2 else -1
                h = a + side * U(R, 0.7, 1.25); h += 0.45 * math.atan2(math.sin(math.pi - h), math.cos(math.pi - h)); lf(x, y, h, c.w * U(R, 0.115, 0.16) * (1 - 0.42 * t * t), v * (1 + 0.22 * t * t))
    for k in range(12): a, r = R.rand() * 6.2832, c.w * 0.27 * math.sqrt(R.rand()); lf(mid + math.cos(a) * r, mid + math.sin(a) * r, math.pi + U(R, -0.7, 0.7), c.w * U(R, 0.12, 0.165), 1.12)
def bracts(c, x, y, r, v, tn):
    # three papery bracts round tiny pale flowers
    R = c.R; P = pieces('LeafSet018'); a0 = R.rand() * 6.28
    for j in range(3): f = v * U(R, 0.85, 1.15); c.leaf(P[R.randint(3)], x, y, a0 + j * 2.094 + U(R, -0.25, 0.25), r * U(R, 0.9, 1.12), pitch=U(R, -0.75, -0.1), roll=U(R, -0.5, 0.5), tint=(tn[0] * f, tn[1] * f, tn[2] * f), under=(1.15, 1.1, 1.12), width=1.75, shade=0.34)
@cell(6)
def bougainvillea(c):
    R = c.R; G = dyed(pieces('LeafSet024'), (0.080, 0.135, 0.040))
    m = pieces('LeafSet018')[0].mean; mag = np.array([0.50, 0.042, 0.225]) / m
    for k in range(30): a = R.rand() * 6.2832; r = c.w * 0.36 * math.sqrt(R.rand()); f = U(R, 0.4, 0.8); c.leaf(G[R.randint(6)], c.w / 2 + math.cos(a) * r, c.h / 2 + math.sin(a) * r, a + math.pi / 2 + U(R, -0.8, 0.8), c.w * U(R, 0.11, 0.16), pitch=U(R, -0.8, 0.3), roll=U(R, -0.6, 0.6), tint=(f, f, f))
    for lay in range(3):
        v = (0.38, 0.7, 1.1)[lay]
        for k in range((26, 24, 20)[lay]): a = R.rand() * 6.2832; r = c.w * 0.4 * math.sqrt(R.rand()); w = U(R, -0.2, 0.2); bracts(c, c.w / 2 + math.cos(a) * r, c.h / 2 + math.sin(a) * r, c.w * U(R, 0.062, 0.085), v * U(R, 0.85, 1.15), mag * np.array([1 + w, 1, 1 - w]))
@cell(7)
def broad(c): spray(c, dyed(pieces('LeafSet024', [0, 1, 2, 3, 4, 5]), (0.098, 0.150, 0.042), 0.7), layers=3, twigs=6, n=8, L=0.20, reach=0.39, splay=1.0, col=(0.12, 0.10, 0.05), tw=4, dark=0.34, jit=0.24, shade=0.6, out=True)
@cell(8)
def geranium(c):
    R = c.R; P = dyed(pieces('LeafSet025'), (0.088, 0.148, 0.044), 0.6)
    for lay in range(4):
        v = (0.27, 0.5, 0.82, 1.2)[lay]
        for k in range(16): a = R.rand() * 6.2832; r = c.w * 0.36 * math.sqrt(R.rand()); f = v * U(R, 0.85, 1.15); b = R.rand() * 6.2832; l = c.w * U(R, 0.155, 0.225); c.leaf(P[R.randint(9)], c.w / 2 + math.cos(a) * r + math.sin(b) * l / 2, c.h / 2 + math.sin(a) * r - math.cos(b) * l / 2, b, l, pitch=U(R, -0.7, 0.7), roll=U(R, -0.7, 0.7), tint=(f, f, f), shade=0.6)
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
@cell(12, 2)
def frond(c):
    # a palm leaf two cells long, base at the left: a midrib with some ninety leaflets a side
    R = c.R; P = dyed(slim(pieces('Foliage008') + pieces('Foliage001'), 0.16), (0.074, 0.116, 0.036), 0.5); y0 = c.h / 2; L = c.w * 0.90
    for lay in range(2):
        for i in range(46):
            t = 0.02 + 0.97 * (i + lay * 0.5) / 46; x = t * L
            for sd in (-1, 1):
                ln = c.h * 0.48 * min(1.0, 0.32 + t * 3.2) * (1 - 0.72 * max(0, (t - 0.35) / 0.65) ** 1.5) * U(R, 0.86, 1.03); a = -math.pi / 2 + sd * (1.05 - 0.6 * t) * U(R, 0.92, 1.08) + (0.05 if lay else -0.04); f = (0.72, 1.0)[lay] * U(R, 0.82, 1.18)
                c.leaf(P[R.randint(len(P))], x, y0, a, ln, pitch=U(R, -0.35, 0.1), roll=sd * U(R, 0.2, 0.8), tint=(f, f, f), under=(1.1, 1.1, 1.1), width=0.66 * c.h * 0.5 / ln, shade=0.25)
    c.stem([(0, y0), (L * 0.5, y0), (L * 0.99, y0)], 13, 3, (0.30, 0.30, 0.12))
@cell(14)
def broom(c):
    # rush-like green rods with pea flowers near their ends
    R = c.R; P = pieces('LeafSet018'); m = P[0].mean; yel = np.array([0.70, 0.47, 0.03]) / m
    for lay in range(3):
        v = (0.5, 0.75, 1.0)[lay]
        for k in range(20):
            a0 = U(R, -0.75, 0.75); cv = curve(c.w * (0.5 + U(R, -0.13, 0.13)), c.h * U(R, 0.0, 0.12), a0, c.h * U(R, 0.6, 0.88), U(R, -0.35, 0.35)); g = v * U(R, 0.85, 1.15); c.stem([p[:2] for p in cv], 4.2, 2.0, np.array([0.085, 0.13, 0.035]) * g, shade=0.25)
            if R.rand() < 0.5:
                for i in range(10):
                    x, y, a = at(cv, 0.45 + 0.55 * (i + R.rand() * 0.6) / 10)
                    for q in range(2): f = v * U(R, 0.8, 1.15); c.leaf(P[R.randint(3)], x, y, a + (1 if (i + q) % 2 else -1) * U(R, 0.5, 1.2), c.w * U(R, 0.022, 0.034), pitch=U(R, -0.6, 0.3), roll=U(R, -0.7, 0.7), tint=tuple(yel * f), width=2.2, shade=0.4)
@cell(15)
def rosemary(c):
    # upright shoots set all round with short narrow leaves, a few pale blue flowers
    R = c.R; P = dyed(pieces('LeafSet013', [1, 2, 3, 4]), (0.080, 0.112, 0.056), 0.3, 0.8); W = dyed(pieces('LeafSet013', [3, 4]), (0.19, 0.225, 0.145), 0.2, 0.6); F = pieces('LeafSet018'); m = F[0].mean; blue = np.array([0.30, 0.33, 0.68]) / m
    for lay in range(4):
        v = (0.36, 0.56, 0.8, 1.1)[lay]
        for k in range(12):
            a0 = (k + R.rand()) / 12 * 6.2832 + lay; cv = curve(c.w / 2, c.h / 2, a0, c.w * U(R, 0.28, 0.42) * (1 - 0.1 * lay), U(R, -0.8, 0.8)); c.stem([p[:2] for p in cv], 4, 2, np.array([0.16, 0.12, 0.08]) * v)
            for i in range(30):
                x, y, a = at(cv, 0.08 + 0.92 * i / 30); f = v * U(R, 0.8, 1.2); Q = P if R.rand() < 0.75 else W
                c.leaf(Q[R.randint(len(Q))], x, y, a + (1 if i % 2 else -1) * U(R, 0.45, 0.95), c.w * U(R, 0.05, 0.075), pitch=U(R, -0.5, 0.4), roll=U(R, -0.5, 0.5), tint=(f, f, f), under=(1.4, 1.4, 1.6), width=1.3, shade=0.28)
                if R.rand() < 0.07 and i > 12: c.leaf(F[R.randint(3)], x, y, a + U(R, -1.4, 1.4), c.w * 0.028, pitch=U(R, -0.4, 0.4), tint=tuple(blue * f), width=2.2, shade=0.2)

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
        m = 6 * SS; c.a[:m] = 0; c.a[-m:] *= 0 if i not in (10, 11, 14) else 1; c.a[:, -m:] = 0   # an empty border, so a card never picks up its neighbour
        if i != 12: c.a[:, :m] = 0
        a = down(c.a, SS)[..., 0]; rgb = down(c.c * c.a[..., None], SS) / np.maximum(a[..., None], 1e-4); nn = down(c.n * c.a[..., None], SS); nn[..., 2] += 1e-3 + (1 - a); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        y, x = (i // 4) * N, (i % 4) * N; col[y:y + N, x:x + N * w] = dilate(rgb, a); al[y:y + N, x:x + N * w] = a; nr[y:y + N, x:x + N * w] = nn
    u8 = lambda t: (np.clip(t, 0, 1) * 255 + 0.5).astype(np.uint8)
    C = Image.fromarray(u8(srgb(col))); Al = Image.fromarray(u8(al)); Nm = Image.fromarray(u8(np.concatenate([nr[..., :2] * 0.5 + 0.5, np.full((A, A, 1), 0.5)], -1)))
    s = Image.new('RGB', (A, A * 3)); s.paste(Al.convert('RGB'), (0, 0)); s.paste(Nm, (0, A)); s.paste(C, (0, A * 2)); s.save(f'{OUT}/leaves.2048.webp', quality=84, method=6)
    h = A // 2; s = Image.new('RGB', (h, h * 2)); s.paste(Al.resize((h, h), Image.BOX).convert('RGB'), (0, 0)); s.paste(C.resize((h, h), Image.LANCZOS), (0, h)); s.save(f'{OUT}/leaves.low.webp', quality=80, method=6)
    prev = Image.new('RGB', (A, A), (96, 110, 128)); prev.paste(C, (0, 0), Al); prev.save(f'{OUT}/_preview.png')
    print({f: os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.startswith('leaves')})
