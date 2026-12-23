# The other surfaces of trees and street things (assets/streets/surf.*.webp, read by js/city/pool.js): barks, painted metal,
# plastic, wood, all tiling squares.
#
#   python3 -I surf.py <folder> <out folder>
#
# The folder holds b_<name>/{color,normal,ao}.jpg at 1K from Poly Haven (CC0; credits/streets.md). Written: a picture of
# 512 px squares, a column a surface; rows: colour (its average is brought to 0.5 grey-ish, see MEAN printed), normal.
# surf.low.webp: 256 px squares, the colour alone.
import sys, os, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; N = 512
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - 0.055)
def rd(n, k):
    p = f'{SRC}/b_{n}/{k}.jpg'; im = Image.open(p).convert('RGB'); w = min(im.size); return np.asarray(im.crop((0, 0, w, w)).resize((N, N), Image.LANCZOS), np.float32) / 255
def wide(a, s):
    f = np.fft.fftfreq(a.shape[0]); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2)); return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[..., c]) * g)) for c in range(a.shape[2])], -1)
def noise(cells, seed, oct=4):
    # tiling smooth noise, 0 to 1
    R = np.random.RandomState(seed); o = np.zeros((N, N)); amp = 1; tot = 0
    for k in range(oct):
        c = cells * 2 ** k; g = R.rand(c, c); x = np.arange(N) / N * c; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); j = (i + 1) % c; a = g[np.ix_(i, i)] * (1 - f)[None] + g[np.ix_(i, j)] * f[None]; b = g[np.ix_(j, i)] * (1 - f)[None] + g[np.ix_(j, j)] * f[None]; o += amp * (a * (1 - f)[:, None] + b * f[:, None]); tot += amp; amp *= 0.5
    return o / tot
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, -dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def scan(n, flat=0.7, sat=1.0, ao=0.7):
    c = lin(rd(n, 'color')); c *= 1 - ao * (1 - rd(n, 'ao')[..., :1]) if os.path.exists(f'{SRC}/b_{n}/ao.jpg') else 1; w = np.maximum(wide(c, N / 10), 1e-3); c = c * (w.mean((0, 1)) / w) ** flat; l = c.mean(-1, keepdims=True); return l + (c - l) * sat, rd(n, 'normal') * 2 - 1
def plane():
    # London plane: thin plates fall off and leave islands of cream, olive and grey-brown with sharp edges
    c, n = scan('bark_platanus', 0.9, 0.5); d = c.mean(-1); d = d / d.mean(); warp = [(noise(8, s, 4) - 0.5) * 34 for s in (3, 4)]; R = np.random.RandomState(5); Y, X = np.mgrid[0:N, 0:N].astype(float); X += warp[0]; Y = Y * 0.72 + warp[1] * 0.8
    best = np.full((N, N), 1e9); sec = best.copy(); idx = np.zeros((N, N), int); H = N * 0.72; P = R.rand(110, 2) * [N, H]
    for i, p in enumerate(P):
        for ox in (-N, 0, N):
            for oy in (-H, 0, H): q = np.hypot(X - p[0] - ox, Y - p[1] - oy); k = q < best; sec = np.where(k, best, np.minimum(sec, q)); idx = np.where(k, i, idx); best = np.minimum(best, q)
    pal = np.array([[0.43, 0.41, 0.32], [0.37, 0.36, 0.26], [0.30, 0.29, 0.21], [0.29, 0.27, 0.2], [0.255, 0.235, 0.175]]); lev = R.choice(5, 110, p=[0.24, 0.24, 0.2, 0.18, 0.14]); col = pal[lev[idx]] * (0.85 + 0.3 * R.rand(110))[idx][..., None]
    hgt = lev[idx] / 5.0; hs = wide(hgt[..., None], 1.2)[..., 0]; e = np.clip((sec - best) / 3.5, 0, 1); col = col * (0.88 + 0.12 * e)[..., None] * (0.45 + 0.55 * d[..., None]) * (0.86 + 0.28 * noise(6, 9))[..., None]; nn = normal(hs, 3.0) + n * [0.5, 0.5, 0]; return col, nn / np.linalg.norm(nn, axis=-1, keepdims=True)
def paint():
    # old paint on cast iron: runs, chips, a film of street dirt; nearly even
    a, b = noise(4, 21, 6), noise(40, 22, 3); c = 0.5 * (0.86 + 0.28 * a) * (0.95 + 0.1 * b); chips = np.clip((noise(26, 23, 3) - 0.74) * 30, 0, 1); c = c * (1 - 0.45 * chips); return np.stack([c * (1 + 0.1 * chips), c, c * (1 - 0.1 * chips)], -1), normal(noise(18, 24, 4) * 1.4 - chips * 0.35, 1.6)
def film():
    # a full rubbish bag: folds pulled toward the knot
    h = np.abs(noise(5, 31, 5) - 0.5) * 2; h2 = np.abs(noise(11, 32, 4) - 0.5) * 2; q = h ** 0.6 * 0.7 + h2 ** 0.7 * 0.3; return np.repeat((0.5 * (0.7 + 0.5 * q))[..., None], 3, -1), normal(q, 9.0)
def boards():
    # upright boards 10 cm wide on a 1 m square, silvered by the weather
    X = np.arange(N) / N * 10; i = X.astype(int); f = X - i; R = np.random.RandomState(8); t = (0.72 + 0.5 * R.rand(10))[i][None] * (0.8 + 0.4 * np.repeat(noise(60, 41, 3)[:1], N, 0) * 0 + 0.0 + 0.2) ; gr = np.stack([noise(64, 42, 2)[(np.arange(N) // 14) % N][:, x] for x in range(N)], 1); g = np.clip(np.minimum(f, 1 - f) / 0.045, 0, 1)[None]
    c = 0.5 * t * (0.75 + 0.5 * gr) * (0.25 + 0.75 * g); return np.stack([c * 1.04, c, c * 0.95], -1) * np.ones((N, N, 1)), normal(np.repeat(g, N, 0) * 1.6 + gr * 0.5, 2.0)
L = [('plane', *plane()), ('furrow', *scan('bark_brown_02', 0.95, 0.45)), ('smooth', *scan('sakura_bark', 0.7, 0.6)), ('grey', *scan('trident_maple_bark', 0.8, 0.5)), ('paint', *paint()), ('film', *film()), ('boards', *boards())]
sheet = Image.new('RGB', (N * len(L), N * 2)); u8 = lambda t: (np.clip(t, 0, 1) * 255 + 0.5).astype(np.uint8)
for i, (name, c, n) in enumerate(L):
    m = c.mean((0, 1)); k = min(0.42 / m.max(), 0.97 / np.percentile(c, 99.7)); c = c * k; sheet.paste(Image.fromarray(u8(srgb(c))), (i * N, 0)); n = n / np.linalg.norm(n, axis=-1, keepdims=True); sheet.paste(Image.fromarray(u8(n * 0.5 + 0.5)), (i * N, N)); print("['%s', %.4f, %.4f, %.4f]," % (name, *c.mean((0, 1))))
sheet.save(f'{OUT}/surf.512.webp', quality=82, method=6); sheet.crop((0, 0, N * len(L), N)).resize((N // 2 * len(L), N // 2), Image.LANCZOS).save(f'{OUT}/surf.low.webp', quality=78, method=6); print(os.path.getsize(f'{OUT}/surf.512.webp'), os.path.getsize(f'{OUT}/surf.low.webp'))
