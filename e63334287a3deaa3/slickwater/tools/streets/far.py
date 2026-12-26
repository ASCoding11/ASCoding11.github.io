"""Second half of far.js: makes assets/streets/far.webp of what it left in the temporary folder."""
import os, tempfile
import numpy as np
from PIL import Image
D = os.path.join(tempfile.gettempdir(), 'gb-far'); C, X, n = map(int, open(os.path.join(D, 'size')).read().split())
W, H = C * 16, C * n
def load(k): return np.fromfile(os.path.join(D, f'{k}.rgba'), np.uint8).reshape(H * X, W * X, 4).astype(np.float32)
def small(a): return a.reshape(H, X, W, X, -1).mean((1, 3))
col, nor = load(0), load(1); a = (col[..., 3:] > 0).astype(np.float32); cov = small(a)[..., 0]
def mean(v): return small(v * a) / np.maximum(small(a), 1e-6)
c = np.sqrt(mean((col[..., :3] / 255) ** 2)) * 255          # (the pictures hold the root of the colour)
v = mean(nor[..., :3] / 127.5 - 1); v /= np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6); v = (v * .5 + .5) * 255
full = cov > 0
w = full[..., None].astype(np.float32)                      # the averaging took the leaves' contrast: put it back
def blur(q):
    for ax in (0, 1): q = (np.roll(q, 1, ax) + 2 * q + np.roll(q, -1, ax)) / 4
    return q
c += (c - blur(c * w) / np.maximum(blur(w), 1e-3)) * w
c = c.clip(0, 255); cov = ((cov - .4) * 1.7 + .4).clip(0, 1)
for _ in range(10):                                         # let both run out into the empty pixels round the tree
    s = np.zeros((H, W, 6), np.float32); k = np.zeros((H, W, 1), np.float32); q = np.concatenate([c, v], -1) * full[..., None]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s += np.roll(q, (dy, dx), (0, 1)); k += np.roll(full, (dy, dx), (0, 1))[..., None]
    new = ~full & (k[..., 0] > 0); m = s / np.maximum(k, 1); c[new] = m[new][:, :3]; v[new] = m[new][:, 3:]; full |= new
c[~full] = (45, 55, 30); v[~full] = (128, 255, 128)
out = np.concatenate([c, v, np.repeat(cov[..., None] * 255, 3, -1)], 0).round().clip(0, 255).astype(np.uint8)
to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/streets/far.webp'); Image.fromarray(out).save(to, quality=80, method=6); print(out.shape, os.path.getsize(to) // 1024, 'KB', 'leaf', round(float(cov.mean()), 3))
