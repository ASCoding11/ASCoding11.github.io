#!/usr/bin/env python3
"""
How high the ground of a park really lies above the sidewalks round it, every half metre, into assets/parks/<id>.json as "H".

  SCAN=<folder> python3 -B tools/parks/heights.py <id> [picture.png] [dry]        (needs what tools/photos/scan.py needs; run it again after bake.py)

From the public laser scan of 2017 (tools/photos/scan.py), its points on bare ground only. Along the park's retaining walls ("wall" lines of the json) the
ground on one side knows nothing of the other, so terraces keep their edge. The city of the game is level: what counts is the height above the streets
round the park (a surface joined to all four edges of its box); under 6 cm is nothing. H: { w: cells a row, s: metres a step, d: one letter a cell, '#' for 0, the next for one step more }
RP.Parks reads it with K.scanned(p) (js/city/parks.js).
"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; sys.path[:0] = [ROOT + 'tools/photos']
import scan
STEP = .025
# retaining walls the scan shows and the map lacks: x, z, x, z ...
MORE = {'union': [[877.9, 2322.8, 878.1, 2335.6], [853.2, 2281.6, 854, 2279.2, 863.6, 2279, 866, 2276.2, 870, 2275.2]]}

# ground the scan's makers did not call ground (a field on a roof): there every pulse of its last kind counts, the lower ones; metres a step of the letters
SOFT = {'hunger': ([-9.5, 5407, 43.5, 5437], .085)}


def lines(J, kinds): return [np.array(l[4], float).reshape(-1, 2) / 50 for l in J['l'] if l[0] in kinds] + [np.array(l[4][-2:] + l[4][:2], float).reshape(-1, 2) / 50 for l in J['l'] if l[0] in kinds and l[3]]


def heights(k, J):
    b = J['b']; w, h = int((b[2] - b[0]) * 2), int((b[3] - b[1]) * 2); P = scan.points(b[0], b[1], b[2], b[3]); g = P[P[:, 3] == 2]
    if k in SOFT: q = SOFT[k][0]; g = np.concatenate([g, P[(P[:, 3] == 1) & (P[:, 0] > q[0]) & (P[:, 2] > q[1]) & (P[:, 0] < q[2]) & (P[:, 2] < q[3])]])
    inside = np.zeros((h, w), bool); from PIL import Image, ImageDraw
    for q in J['g']:     # (each piece with its own holes: what lies in one's hole is another's)
        m = Image.new('1', (w, h)); d = ImageDraw.Draw(m)
        for n, r in enumerate(q[2:]): d.polygon([(r[i] / 50, r[i + 1] / 50) for i in range(0, len(r), 2)], fill=1 if not n else 0)
        inside |= np.array(m)
    bar = Image.new('1', (w, h)); d = ImageDraw.Draw(bar)
    for l in lines(J, ('wall',)): d.line([tuple(p) for p in l], fill=1, width=1)
    bar = np.array(bar); i = ((g[:, 0] - b[0]) * 2).astype(int).clip(0, w - 1); j = ((g[:, 2] - b[1]) * 2).astype(int).clip(0, h - 1)
    # the streets round it: how the ground runs along the four edges of the box (the middle of every 12 m), and between them a surface that joins all four
    u, v = (g[:, 0] - b[0]) / (b[2] - b[0]), (g[:, 2] - b[1]) / (b[3] - b[1]); X, Z = b[2] - b[0], b[3] - b[1]
    def edge(m, t, l): n = max(3, int(l / 12)); c = (np.arange(n) + .5) / n; e = np.array([np.median(g[m & (np.abs(t - a) < .75 / n), 1]) if (m & (np.abs(t - a) < .75 / n)).sum() > 4 else np.nan for a in c]); ok = ~np.isnan(e); return lambda t: np.interp(t, c[ok], e[ok])
    N, So, Wst, Ea = edge(v * Z < 3, u, X), edge((1 - v) * Z < 3, u, X), edge(u * X < 3, v, Z), edge((1 - u) * X < 3, v, Z)
    c00, c10, c01, c11 = (N(0) + Wst(0)) / 2, (N(1) + Ea(0)) / 2, (So(0) + Wst(1)) / 2, (So(1) + Ea(1)) / 2
    base = (1 - v) * N(u) + v * So(u) + (1 - u) * Wst(v) + u * Ea(v) - ((1 - u) * (1 - v) * c00 + u * (1 - v) * c10 + (1 - u) * v * c01 + u * v * c11); y = g[:, 1] - base; o = np.argsort(j * w + i, kind='stable'); q = (j * w + i)[o]; y = y[o]; T = np.full(h * w, np.nan)
    for a in np.split(np.arange(len(q)), np.flatnonzero(np.diff(q)) + 1): T[q[a[0]]] = np.percentile(y[a], 30 if k in SOFT else 50)
    T = T.reshape(h, w); T[bar] = np.nan
    # the map's walls may be a metre off: what lies within 1.5 m of one is forgotten and takes the ground further in on its own side
    B = np.pad(bar, 3); band = np.zeros_like(bar)
    for a in range(-3, 4):
        for c in range(-3, 4):
            if a * a + c * c < 10: band |= B[3 + a:3 + a + h, 3 + c:3 + c + w]
    KEPT = T.copy(); T[band] = np.nan; print(k, 'cells with ground of their own %.2f' % np.mean(~np.isnan(T[inside])))
    def near(V): q = np.pad(V, 1, constant_values=np.nan); return np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
    import warnings; warnings.simplefilter('ignore')
    for _ in range(60):     # what no pulse met takes the middle of its neighbours, never through a wall
        e = np.isnan(T) & ~bar
        if not e.any(): break
        T = np.where(e, np.nanmedian(near(T), 0), T)
    T = np.where(np.isnan(T), KEPT, T)
    for _ in range(3): V = np.concatenate([near(T), T[None], T[None]]); T = np.where(bar, np.nan, np.nanmean(V, 0))
    T = np.where(bar, np.nanmin(near(T), 0), T)      # (under the wall: the lower side)
    T = np.nan_to_num(np.where(bar & np.isnan(T), np.nanmin(near(T), 0), T)); T[~inside] = 0; T[T < .06] = 0
    return T


if __name__ == '__main__':
    k = sys.argv[1]; f = ROOT + 'assets/parks/%s.json' % k; J = json.load(open(f))
    for l in MORE.get(k, []):
        q = ['wall', 150, 0, 0, [round((v - J['b'][i & 1]) * 100) for i, v in enumerate(l)]]
        if q not in J['l']: J['l'].append(q)
    if k in SOFT: STEP = SOFT[k][1]
    T = heights(k, J); v = np.round(T / STEP).astype(int).clip(0, 91); h, w = T.shape
    print('most %.2f, over 0.5 m: %.0f m2, over 1.2 m: %.0f m2' % (T.max(), (T > .5).sum() / 4, (T > 1.2).sum() / 4))
    if len(sys.argv) > 2 and sys.argv[2].endswith('.png'):
        from PIL import Image, ImageDraw
        im = Image.fromarray((T / max(.5, np.percentile(T, 99.5)) * 255).clip(0, 255).astype('uint8')).resize((w * 3, h * 3), 0).convert('RGB'); d = ImageDraw.Draw(im)
        for l in lines(J, ('wall',)): d.line([(a * 3, c * 3) for a, c in l], fill=(0, 160, 255), width=1)
        for a in range(10, h, 20):
            for c in range(10, w, 20): d.text((c * 3 - 8, a * 3 - 5), '%.1f' % T[a, c], fill=(255, 60, 0))
        im.save(sys.argv[2])
    if 'dry' not in sys.argv: J['H'] = {'w': w, 's': STEP, 'd': ''.join(chr(35 + a) for a in v.ravel())}; open(f, 'w').write(json.dumps(J, separators=(',', ':'))); print(os.path.getsize(f), 'bytes')
