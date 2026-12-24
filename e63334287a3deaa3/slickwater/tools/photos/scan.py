#!/usr/bin/env python3
"""
How high things really are: the laser scan of New York of 2017 (NOAA data set 9306 "2017 NYC Topobathy Lidar", public domain; about
40 points on every square metre), looked up in the game's own metres. Everything that stood in May 2017 is in it: roofs, setbacks,
parapets, water tanks, bulkheads, stacks, billboards, trees. What was built since is not (compare air.py).

  python3 -m pip install laspy lazrs numpy pillow          (once)
  python3 -B tools/photos/scan.py tiers <x0> <z0> <x1> <z1>             the flat levels in that box: height, how many m2, where. A house's floors of setback, its tank
  python3 -B tools/photos/scan.py floors <x> <z>                          the storeys of the house there, measured: the laser goes in at the windows and meets every floor.
                                                                       Heights of the single floors, then "ground floor g, storey s, n storeys" and how sure (above .6 is good)
  python3 -B tools/photos/scan.py top <x> <z> <half> <out.png>          from straight above, coloured by height, with the heights written on it
  python3 -B tools/photos/scan.py cut <x0> <z0> <x1> <z1> <deep> <out.png>   what you see from the line (x0,z0)-(x1,z1), looking to its left, <deep> metres deep:
                                                                       cornices, setbacks, tanks against the sky; a line every 10 m
Heights are metres above the ground at that house. Pieces are kept in $SCAN (or /tmp/scan). A block is about 40 MB.
"""
import json, math, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
B = 'https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/9306/'; D = os.environ.get('SCAN', '/tmp/scan') + '/'; ROOT = (562538.0, 4482568.0, 47488.0)
CX = [1051.68728, 8802.78937, -4751.01858, -0.0999011711, 0.0698226765, 0.0999014909, -0.00362658839, 0.0057160437, 0.0108797511, -0.00190534655]
CZ = [3271.03344, -4751.01858, -8802.78937, 0.0349117679, 0.199802684, -0.0349109688, 0.00190534596, 0.0108797565, -0.0057160419, -0.00362658212]
BE = [585627.900245, 8797.45152589, -4748.05927632, 0.0472398719465, -0.189709724125, -0.047238924511, 0.000305209569801, -0.0122504346332, -0.000915625065581, 0.00408347900782]
BN = [4512377.01717, -4748.05927624, -8797.45152595, -0.094855079784, -0.0944785673972, 0.0948547251461, -0.00408348782503, -0.000915636311511, 0.0122504341232, 0.000305205054358]


def poly(a, b): return np.stack([np.ones_like(a), a, b, a * a, a * b, b * b, a ** 3, a * a * b, a * b * b, b ** 3], -1)
def game(E, N): M = poly((E - 585000) / 1e4, (N - 4509000) / 1e4); return M @ CX, M @ CZ          # UTM 18N -> the game's metres
def utm(x, z): M = poly(np.asarray(x, float) / 1e4, np.asarray(z, float) / 1e4); return M @ BE, M @ BN


def fetch(path):
    f = D + path.replace('/', '_')
    if not os.path.exists(f):
        os.makedirs(D, exist_ok=True)
        for a in range(4):
            try: b = urllib.request.urlopen(urllib.request.Request(B + path, headers={'User-Agent': 'map-tools/1.0'}), timeout=60).read(); break
            except Exception:
                if a == 3: raise
                time.sleep(1 + a)
        open(f + '.part%d' % os.getpid(), 'wb').write(b); os.replace(f + '.part%d' % os.getpid(), f)
    return f


def nodes(x0, z0, x1, z1):
    """the pieces of the scan's tree that reach into the box"""
    e, n = utm([x0, x1, x1, x0], [z0, z0, z1, z1]); e0, e1, n0, n1 = e.min(), e.max(), n.min(), n.max(); out, todo = [], ['0-0-0-0']
    def hit(k): d, x, y, _ = map(int, k.split('-')); s = ROOT[2] / 2 ** d; a, b = ROOT[0] + x * s, ROOT[1] + y * s; return a < e1 and a + s > e0 and b < n1 and b + s > n0
    while todo:
        more = []
        for k in todo:
            for q, v in json.load(open(fetch('ept-hierarchy/' + k + '.json'))).items():
                if hit(q): (more if v == -1 else out).append(q)
        todo = more
    return out


def points(x0, z0, x1, z1):
    """[x, y, z, class, how many returns the pulse had] of every point in the box; y above the ground there"""
    import laspy
    K = nodes(x0 - 25, z0 - 25, x1 + 25, z1 + 25)
    with ThreadPoolExecutor(12) as ex: F = list(ex.map(lambda k: fetch('ept-data/' + k + '.laz'), K))
    P = []
    for f in F:
        l = laspy.read(f); x, z = game(np.asarray(l.x), np.asarray(l.y)); m = (x > x0 - 25) & (x < x1 + 25) & (z > z0 - 25) & (z < z1 + 25); c = np.asarray(l.classification); m &= (c != 7) & (c != 18)
        P.append(np.stack([x[m], np.asarray(l.z)[m], z[m], c[m], np.asarray(l.number_of_returns)[m]], 1))
    P = np.concatenate(P); g = P[P[:, 3] == 2]; P[:, 1] -= np.median(g[:, 1]) if len(g) else np.percentile(P[:, 1], 1)
    return P[(P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 2] > z0) & (P[:, 2] < z1)]



def sea(x0, z0, x1, z1):
    """[x, height over the sea, z] of every point in the box, birds and noise left out. For places by the water, where points() finds no ground"""
    import laspy
    with ThreadPoolExecutor(12) as ex: F = list(ex.map(lambda k: fetch('ept-data/' + k + '.laz'), nodes(x0, z0, x1, z1)))
    P = []
    for f in F:
        l = laspy.read(f); x, z = game(np.asarray(l.x), np.asarray(l.y)); c = np.asarray(l.classification); m = (x > x0) & (x < x1) & (z > z0) & (z < z1) & (c != 7) & (c != 18)
        P.append(np.stack([x[m], np.asarray(l.z)[m], z[m]], 1))
    return np.concatenate(P) if P else np.zeros((0, 3))

def heights(P, x0, z0, x1, z1, r):
    w, h = int(math.ceil((x1 - x0) / r)), int(math.ceil((z1 - z0) / r)); T = np.full((h, w), np.nan); o = np.argsort(P[:, 1]); i, j = ((P[o, 0] - x0) / r).astype(int), ((P[o, 2] - z0) / r).astype(int); T[j.clip(0, h - 1), i.clip(0, w - 1)] = P[o, 1]
    for _ in range(3):   # (a cell no pulse met takes its neighbours' middle)
        e = np.isnan(T); q = np.pad(T, 1, constant_values=np.nan); s = np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
        with np.errstate(all='ignore'):
            import warnings; warnings.simplefilter('ignore'); T = np.where(e, np.nanmedian(s, 0), T)
    return T


def tiers(x0, z0, x1, z1, r=.4, least=5.):
    """flat pieces of the same height that hang together, biggest first: [height, m2, x0, z0, x1, z1, middle x, z]"""
    T = heights(points(x0, z0, x1, z1), x0, z0, x1, z1, r); h, w = T.shape; own = np.full((h, w), -1); out = []; flat = np.zeros((h, w), bool)
    for d in ((0, 1), (1, 0)): a = np.abs(T - np.roll(T, d, (0, 1))) < .22; flat |= a
    for sj in range(h):
        for si in range(w):
            if own[sj, si] >= 0 or not flat[sj, si] or np.isnan(T[sj, si]): continue
            n = len(out); st = [(sj, si)]; own[sj, si] = n; C = []
            while st:
                j, i = st.pop(); C.append((j, i))
                for y, x in ((j - 1, i), (j + 1, i), (j, i - 1), (j, i + 1)):
                    if 0 <= y < h and 0 <= x < w and own[y, x] < 0 and abs(T[y, x] - T[j, i]) < .22: own[y, x] = n; st.append((y, x))
            C = np.array(C); out.append([float(np.median(T[C[:, 0], C[:, 1]])), len(C) * r * r, x0 + C[:, 1].min() * r, z0 + C[:, 0].min() * r, x0 + (C[:, 1].max() + 1) * r, z0 + (C[:, 0].max() + 1) * r, x0 + (C[:, 1].mean() + .5) * r, z0 + (C[:, 0].mean() + .5) * r])
    return sorted([o for o in out if o[1] >= least], key=lambda o: -o[1])


def profile(P, W, street=None, inside=4., outside=.4):
    """how many points lie at which height (5 cm steps) just behind the walls W [[x0, z0, x1, z1] ...], and how much wall that is"""
    n = np.zeros(11000); m0 = 0.
    for w in W:
        L = math.hypot(w[2] - w[0], w[3] - w[1])
        if L < 1.5: continue
        ux, uz = (w[2] - w[0]) / L, (w[3] - w[1]) / L; nx, nz = uz, -ux; u = (P[:, 0] - w[0]) * ux + (P[:, 2] - w[1]) * uz; v = (P[:, 0] - w[0]) * nx + (P[:, 2] - w[1]) * nz
        m = (u > .3) & (u < L - .3) & (v > -inside) & (v < outside) & (P[:, 1] > 0) & (P[:, 1] < 549); n += np.bincount((P[m, 1] * 20).astype(int), minlength=11000)[:11000]; m0 += L
    return n, m0


def storeys(n, roof):
    """the even floors that explain the profile best: [ground floor, storey, how many, how sure, [height of every floor seen]]"""
    k = int((roof - 1.4) * 20)
    if k < 100: return None
    a = n[:k].astype(float); a[:48] = 0; q = np.convolve(a, [.25, .5, .75, 1, .75, .5, .25], 'same'); w = 25; pad = np.pad(q, w, mode='edge'); base = np.array([np.median(pad[i:i + 2 * w + 1]) for i in range(k)]); c = np.maximum(q - base * 1.6 - .8, 0)
    pk = [i for i in range(3, k - 3) if c[i] > 0 and c[i] == c[max(0, i - 14):i + 15].max()]
    if len(pk) < 1: return None
    top = np.median(sorted([c[i] for i in pk])[-max(3, len(pk) // 2):]); pk = [i for i in pk if c[i] > .16 * top]; v = np.zeros(k)
    for i in pk:
        h = min(1., c[i] / (.7 * top))
        for d in range(-5, 6):
            if 0 <= i + d < k: v[i + d] = max(v[i + d], h * math.exp(-(d / 2.6) ** 2))
    E = sum(min(1., c[i] / (.7 * top)) for i in pk); best = (0, 0, 0, 0)
    for s in np.arange(2.5, 6.2, .01):
        for g in np.arange(2.8, min(13., roof - 2.) + .01, .05):
            m = int((roof - 1.9 - g) / s) + 1; p = np.round((g + np.arange(m) * s) * 20).astype(int); p = p[p < k]
            if not len(p) or roof - p[-1] / 20 > s * 1.9 + .8 or roof - p[-1] / 20 < s * .62: continue
            z = v[p].sum() / math.sqrt(len(p) * max(E, 1e-6))
            if z > best[0]: best = (z, g, s, len(p) + 1)
    z, g, s, m = best; return [g, s, m, z * min(1., len(pk) / 3), [i / 20 for i in pk]]


def floors(x, z):
    sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'landmarks')); import tile
    d, c, W, Y, roofs, bi, bh, k = tile.bld(x, z)[0]; t = tile.load(k[0], k[1]); at = int(t['bC'][:k[2], 0].sum()); f = t['wF'].reshape(-1)[at:at + len(W)]; X = np.r_[W[:, 0], W[:, 2]]; Z = np.r_[W[:, 1], W[:, 3]]; P = points(X.min() - 6, Z.min() - 6, X.max() + 6, Z.max() + 6)
    s = [w for w, q in zip(W, f) if (q & 3) in (1, 2)] or list(W); n, L = profile(P, s); print('house %d of tile %d,%d, %.0f m from there: %.1f m high in the tiles, there with a ground floor of %.1f, a storey of %.2f, %d storeys; %.0f m of street front' % (k[2], k[0], k[1], d, bh[0], bi[5] / 10, bi[4] / 50 + 2, bi[6], L)); r = storeys(n, float(bh[0]))
    if not r: print('too few points'); return
    print('floors seen at', ' '.join('%.2f' % v for v in r[4])); print('best even: ground floor %.2f, storey %.2f, %d storeys, sure %.2f' % (r[0], r[1], r[2], r[3]))


def colour(v):   # height -> colour: 0 grey, then green, yellow, red, violet, white
    S = np.array([[70, 70, 74], [60, 120, 70], [150, 180, 60], [235, 200, 60], [230, 120, 50], [190, 50, 70], [140, 70, 180], [120, 160, 240], [255, 255, 255]], float); t = np.clip(np.nan_to_num(v), 0, .9999) * (len(S) - 1); i = t.astype(int); f = (t - i)[..., None]; return S[i] * (1 - f) + S[i + 1] * f


def top(x, z, half, out, r=.25):
    from PIL import Image, ImageDraw
    x0, z0, x1, z1 = x - half, z - half, x + half, z + half; T = heights(points(x0, z0, x1, z1), x0, z0, x1, z1, r); hi = max(12, np.nanpercentile(T, 99.5)); F = np.nan_to_num(T); gz, gx = np.gradient(F, r); shade = np.clip(1 - .22 * np.clip(gx - gz, -2, 3), .45, 1.5)
    k = max(1, int(1000 / T.shape[0])); I = Image.fromarray(np.clip(colour(T / hi) * shade[..., None], 0, 255).astype(np.uint8)).resize((T.shape[1] * k, T.shape[0] * k), 0); d = ImageDraw.Draw(I); s = k / r
    for a in range(int(math.ceil(x0 / 10) * 10), int(x1) + 1, 10): d.line([(a - x0) * s, 0, (a - x0) * s, 7], fill=(255, 255, 255)); d.text(((a - x0) * s + 2, 6), str(a), fill=(255, 255, 255))
    for a in range(int(math.ceil(z0 / 10) * 10), int(z1) + 1, 10): d.line([0, (a - z0) * s, 7, (a - z0) * s], fill=(255, 255, 255)); d.text((9, (a - z0) * s - 5), str(a), fill=(255, 255, 255))
    step = max(2., half / 14); n = int(2 * half / step)
    for j in range(n):
        for i in range(n):
            q = T[int((j + .5) * step / r) - 1:int((j + .5) * step / r) + 2, int((i + .5) * step / r) - 1:int((i + .5) * step / r) + 2]
            if q.size and np.nanmedian(q) > 2: X, Y = (i + .5) * step * s, (j + .5) * step * s; t = '%.0f' % np.nanmedian(q); d.text((X - 6, Y - 5), t, fill=(0, 0, 0)); d.text((X - 7, Y - 6), t, fill=(255, 255, 255))
    I.save(out); print(out, I.size, 'highest %.1f m' % np.nanmax(T))


def cut(x0, z0, x1, z1, deep, out):
    from PIL import Image, ImageDraw
    L = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / L, (z1 - z0) / L; nx, nz = uz, -ux; q = [(x0, z0), (x1, z1), (x1 + nx * deep, z1 + nz * deep), (x0 + nx * deep, z0 + nz * deep)]
    P = points(min(a[0] for a in q), min(a[1] for a in q), max(a[0] for a in q), max(a[1] for a in q)); u = (P[:, 0] - x0) * ux + (P[:, 2] - z0) * uz; v = (P[:, 0] - x0) * nx + (P[:, 2] - z0) * nz; m = (u > 0) & (u < L) & (v > 0) & (v < deep); u, v, y = u[m], v[m], P[m, 1]
    s = min(16., 1800 / L); hi = np.percentile(y, 99.98) + 4; W, H = int(L * s), int((hi + 2) * s); A = np.full((H, W), 1e9); i, j = (u * s).astype(int).clip(0, W - 1), ((hi - y) * s).astype(int).clip(0, H - 1); o = np.argsort(-v); A[j[o], i[o]] = v[o]
    for d in ((0, 1), (1, 0), (0, -1), (-1, 0)): A = np.minimum(A, np.roll(A, d, (0, 1)))     # (near points hide far ones, a little fatter)
    c = colour(1 - A / deep); c[A > 1e8] = (16, 18, 24); I = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(I)
    for a in range(0, int(hi) + 1, 10): Y = (hi - a) * s; d.line([0, Y, W, Y], fill=(90, 90, 100)); d.text((3, Y - 11), '%d m' % a, fill=(255, 255, 255))
    for a in range(0, int(L) + 1, 10): d.line([a * s, H - 8, a * s, H], fill=(255, 255, 255)); d.text((a * s + 2, H - 20), '%.0f,%.0f' % (x0 + ux * a, z0 + uz * a), fill=(255, 255, 255)) if a % 20 == 0 else None
    I.save(out); print(out, I.size, 'bright is near, grey is far; highest %.1f m' % y.max())


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] not in ('tiers', 'floors', 'top', 'cut'): print(__doc__); sys.exit()
    if a[0] == 'tiers':
        for t in tiers(*map(float, a[1:5]))[:40]: print('%6.1f m  %6.0f m2   x %.1f..%.1f  z %.1f..%.1f   middle %.1f, %.1f' % (t[0], t[1], t[2], t[4], t[3], t[5], t[6], t[7]))
    elif a[0] == 'floors': floors(*map(float, a[1:3]))
    elif a[0] == 'top': top(*map(float, a[1:4]), a[4])
    else: cut(*map(float, a[1:6]), a[6])
