# The wall colour of every hand-made building on the sides that face a street, from the list tools/landmarks/near.js writes: for tools/city/seenbin.py (the City's plain
# building that stands in for it from afar takes its colour) and tools/looks/check.py (which hand-made fronts look unlike the photographs from the air).
import json, math, numpy as np
from scipy.spatial import cKDTree
def lab(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92); q = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]) @ c / np.array([.9505, 1, 1.089]); f = np.where(q > .008856, np.cbrt(q), 7.787 * q + 16 / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])
def unlab(L):
    fy = (L[0] + 16) / 116; f = np.array([fy + L[1] / 500, fy, fy - L[2] / 200]); q = np.where(f > .206893, f ** 3, (f - 16 / 116) / 7.787) * np.array([.9505, 1, 1.089]); c = np.clip(np.linalg.inv(np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])) @ q, 0, 1)
    return '#' + ''.join('%02x' % round(255 * v) for v in np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, 12.92 * c))
class Fronts:
    def __init__(self, file): self.N = json.load(open(file)); self.T = cKDTree([(n[0], n[1]) for n in self.N])
    def at(self, c, W, Y, wF):   # the building in the tiles that goes by the point c, its walls: -> None (not hand-made) or (its entry, main colour toward the streets, how much of that front is glass, {colour: share})
        d, i = self.T.query(c); n = self.N[i]
        if d > n[2]: return None
        w = np.full(8, .02)
        for (x0, z0, x1, z1), (y0, y1), f in zip(W, Y, wF):
            l = math.hypot(x1 - x0, z1 - z0)
            if l < .5: continue
            k = (round(math.atan2(-(x1 - x0), z1 - z0) / math.pi * 4) + 8) % 8; w[k] += l * (y1 - y0) * (3 if f & 4 else 1.5 if f & 8 else 1 if f & 3 == 1 else .4 if f & 3 == 2 else .02)
        S = {}; g = 0; al = 0; w /= w.sum()
        for f, by in n[5].items():
            t = sum(e[0] for e in by.values())
            for h, (a, o) in by.items(): v = a * w[int(f)]; S[h] = S.get(h, 0) + v * (1 - min(.85, o)); g += v * o; al += v
        if not S or al <= 0: return None
        # colours an eye takes for one: the share of everything within 9 of it
        q = sum(S.values()); P = [(h, lab(h), v / q) for h, v in S.items()]; best = max(P, key=lambda p: sum(v * max(0, 1 - np.linalg.norm(p[1] - l) / 18) for _, l, v in P)); near = [(l, v) for _, l, v in P if np.linalg.norm(l - best[1]) < 9]; m = sum(l * v for l, v in near) / sum(v for _, v in near)
        return n, unlab(m), g / al, {h: v / q for h, v in S.items()}
