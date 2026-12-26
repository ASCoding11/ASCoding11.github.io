"""assets/fx/cloud.webp: a square of storm cloud that tiles. It is grown as a real cloud, 512 x 512 x 176, and then lit from one side after another, so
the game can light it from wherever the light is (js/render.js, R.cloud). Six grey squares, 3 x 2:
    lit from the right | from the left | from above      from below | from behind | how much of it hangs in front of the rest (for rags)
python3 tools/fx/cloud.py [out.webp] [preview.png]      (about two minutes, 4 GB)"""
import os, sys, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, zoom

N = int(os.environ.get('N', 512)); D = N * 11 // 32; Q = 512 / N; F = np.float32      # (N=256 for a quick look)


def soft(f, seed, sx=1.0):
    """smooth noise that tiles across, waves about 1/f of the square long, spread about 1"""
    m, d = 128, 64; r = np.random.default_rng(seed); a = np.fft.fftn(r.standard_normal((m, m, d))); q = np.fft.fftfreq(m) * m; z = np.fft.fftfreq(d) * d * (N / D) * (d / m) * 2
    ky, kx, kz = np.meshgrid(q, q * sx, z, indexing='ij'); k = np.sqrt(kx * kx + ky * ky + kz * kz); a *= np.exp(-((k - f) / (f * .5)) ** 2); v = np.real(np.fft.ifftn(a)); v /= v.std()
    p = np.pad(v, ((2, 2), (2, 2), (0, 0)), mode='wrap'); o = zoom(p, (N / m, N / m, D / d), order=1, grid_mode=True, mode='nearest')[2 * N // m:2 * N // m + N, 2 * N // m:2 * N // m + N, :D]; return o.astype(F)


Y, X, Z = [a.astype(F) for a in np.meshgrid(np.arange(N) / N, np.arange(N) / N, np.arange(D) / N, indexing='ij')]


def lumps(fx, fy, seed, w):
    """round lumps, one to a cell, fx across and fy down: 1 in the middle of one, 0 between them. w: how far they are pushed about"""
    r = np.random.default_rng(seed); fz = int(np.ceil(fy * D / N)) + 2; g = np.stack(np.meshgrid(np.arange(fx), np.arange(fy), np.arange(fz), indexing='ij'), -1).reshape(-1, 3)
    p = (g + .5 + r.uniform(-.42, .42, g.shape)); p[:, 2] -= 1; t = cKDTree(np.stack([p[:, 0] % fx, p[:, 1] % fy, p[:, 2] + 50], -1), boxsize=[fx, fy, 1000]); o = np.empty((N, N, D), F)
    for i in range(0, N, 32):
        s = slice(i, i + 32); q = np.stack([((X[s] + w[0][s]) * fx) % fx, ((Y[s] + w[1][s]) * fy) % fy, (Z[s] + w[2][s]) * fy + 50], -1).reshape(-1, 3); d, _ = t.query(q, workers=-1); o[s] = np.clip(1 - d * d * 1.25, 0, 1).reshape(o[s].shape)
    return o


w1 = [soft(3, 1 + i, 1.5) * k for i, k in enumerate((.034, .020, .018))]; w2 = [w1[i] + soft(9, 5 + i, 1.5) * k for i, k in enumerate((.0095, .0065, .0065))]; w3 = [w2[i] + soft(26, 9 + i, 1.4) * .0026 for i in range(3)]
f = .20 * soft(2.2, 20, 1.5) + .10 * soft(5, 21, 1.5); f += .46 * lumps(3, 5, 30, w1); b = np.clip(f * 1.4, 0, 1); f += .37 * lumps(7, 11, 31, w2) * (.35 + .65 * b); f += .245 * lumps(15, 23, 32, w2) * (.45 + .55 * b); f += .15 * lumps(31, 46, 33, w3) * (.5 + .5 * b); f += .085 * lumps(63, 90, 34, w3); f += .018 * soft(30, 40)
z = Z / Z.max(); a = np.sort(f[::8, ::8, ::4].ravel()); hi, lo = a[int(len(a) * .972)], a[int(len(a) * .004)]; f -= hi + (lo - hi) * np.minimum(1, z * 1.12) ** .85          # in front only the biggest heaps stick out, at the back there is nothing but cloud
s = np.clip(f / .13, 0, 1); s = s * s * (3 - 2 * s); s *= (.07 + .11 * z) * Q; del f, b, w1, w2, w3


def glow(t): return .52 * np.exp(-t) + .30 * np.exp(-t * .33) + .18 * np.exp(-t * .10)       # what gets through directly, and what finds its way round


def ahead(ax, sign, n=N * 7 // 16):
    """how much cloud lies between here and the light, along one axis, going round the edge of the square"""
    v = s if sign > 0 else np.flip(s, ax); p = np.concatenate([v, np.take(v, range(n), ax)], ax); c = np.cumsum(p, ax, dtype=np.float64); o = (np.take(c, range(n, n + N), ax) - np.take(c, range(N), ax)).astype(F); return o if sign > 0 else np.flip(o, ax)


near = np.cumsum(s, 2) - s * .5; T = np.exp(-near) * (1 - np.exp(-s)); T /= np.maximum(T.sum(2, keepdims=True), 1e-4); out = []
for ax, sg in ((1, 1), (1, -1), (0, -1), (0, 1)):      # (row 0 is the top of the picture)
    l = glow(ahead(ax, sg) * .62); l = .72 * l + .28 * gaussian_filter(l, (2.4 / Q, 2.4 / Q, 2 / Q), mode=('wrap', 'wrap', 'nearest')); l *= .62 + .38 * (1 - np.exp(-s * 26 / Q)); out.append((T * l).sum(2))
back = glow((s.sum(2, keepdims=True) - near) * .24); out.append((T * back).sum(2)); front = 1 - np.exp(-.30 * s[:, :, :int(D * .44)].sum(2)); out.append(front)


def level(v, a, b): lo, hi = np.percentile(v, [a, b]); print('%.3f %.3f' % (lo, hi)); return np.clip((v - lo) / (hi - lo), 0, 1)


four = np.stack(out[:4]); lo, hi = np.percentile(four, [.2, 99.8]); print('sides %.3f %.3f' % (lo, hi)); six = [np.clip((v - lo) / (hi - lo), 0, 1) for v in out[:4]] + [level(out[4], .3, 99.7), out[5]]
pic = np.vstack([np.hstack(six[:3]), np.hstack(six[3:])]); out_ = sys.argv[1] if len(sys.argv) > 1 else 'assets/fx/cloud.webp'; Image.fromarray((pic * 255 + .5).astype('u1')).convert('RGB').save(out_, quality=82, method=6)
if len(sys.argv) > 2:
    q = np.asarray(Image.open(out_).convert('L')) / 255.; q = [q[j * N:j * N + N, i * N:i * N + N] for j in (0, 1) for i in (0, 1, 2)]
    def lit(r, l, u, d, b): v = q[0] * r + q[1] * l + q[2] * u + q[3] * d + q[4] * b; return np.array([.012, .018, .028]) + np.array([.34, .40, .47]) * v[..., None]
    A = np.vstack([np.hstack([lit(.25, 0, .75, 0, 0), lit(.9, 0, .1, 0, 0)]), np.hstack([lit(0, .2, .25, 0, .55), np.repeat(q[5][..., None], 3, 2) * .6])]); Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255).astype('u1')).save(sys.argv[2])
