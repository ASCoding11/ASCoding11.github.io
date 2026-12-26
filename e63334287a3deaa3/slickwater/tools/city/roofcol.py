# the colour of every roof, from the State's 2024 aerial photo -> rk/<cell>.pkl {id: [(r, g, b, share in the sun, pixels) per roof of st3]}, linear light.   python3 -B roofcol.py [cell ...]
import sys, os, collections, time
from multiprocessing import Pool
from common import *
from PIL import Image, ImageDraw
RES = 0.4; A = math.radians(29.009); SA, CA = math.sin(A), math.cos(A); LIN = (np.arange(256) / 255.0) ** 2.2
def plane(x, z): return 988250 + (x * CA - z * SA) / .3048, 215400 + (-x * SA - z * CA) / .3048
def run(cell):
    B = pickle.load(open('st3/' + cell + '.pkl', 'rb')); X0, Z0, X1, Z1 = pickle.load(open('cells/' + cell + '.pkl', 'rb'))[:4]; M = 80.0
    W, H = int((X1 - X0 + 2 * M) / RES), int((Z1 - Z0 + 2 * M) / RES); im = Image.new('I', (W, H), 0); d = ImageDraw.Draw(im); L = []
    for b in B:
        for j, (y, rs) in enumerate(b['roofs']): L.append((y, b['id'], j, rs))
    L.sort(key=lambda r: r[0]); px = lambda a: [((x - X0 + M) / RES - .5, (z - Z0 + M) / RES - .5) for x, z in a]
    for n, (y, i, j, rs) in enumerate(L):
        if len(rs[0]) < 3: continue
        p = sg.Polygon(rs[0], [r for r in rs[1:] if len(r) > 2]); p = p if p.is_valid else p.buffer(0); q = p.buffer(-.7)
        if q.is_empty or q.area < 2: q = p.buffer(-.2)
        for t in ([q] if q.geom_type == 'Polygon' else [g for g in getattr(q, 'geoms', []) if g.geom_type == 'Polygon' and not g.is_empty]):
            if t.is_empty: continue
            d.polygon(px(t.exterior.coords), fill=n + 1)
            # (holes: what is in them is drawn by the roof that is there, if it is higher; a yard is not)
            for h in t.interiors: d.polygon(px(h.coords), fill=0)
    m = np.asarray(im); zi, xi = np.nonzero(m); k = m[zi, xi]; X, Y = plane(X0 - M + (xi + .5) * RES, Z0 - M + (zi + .5) * RES)
    c = np.zeros((len(k), 3), np.uint8); ok = np.zeros(len(k), bool); I, J = (X // 2000).astype(int), (Y // 2000).astype(int)
    for u in set(zip(I.tolist(), J.tolist())):
        try: a = np.asarray(Image.open('../nyc2/aer/%d_%d.jpg' % u).convert('RGB'))
        except FileNotFoundError: continue
        s = (I == u[0]) & (J == u[1]); c[s] = a[np.clip((2000 - (Y[s] - u[1] * 2000)).astype(int), 0, a.shape[0] - 1), np.clip((X[s] - u[0] * 2000).astype(int), 0, a.shape[1] - 1)]; ok[s] = True
    v = LIN[c]; lum = v @ [.2126, .7152, .0722]
    k, v, lum = k[ok], v[ok], lum[ok]; ratio = (v[:, 2] + .002) / (v[:, 0] + .002); dark = (ratio > 1.45) & (lum < .09) | (ratio > 1.2) & (lum < .034)
    o = np.lexsort((lum, dark, k)); k, v, dark = k[o], v[o], dark[o]; s0 = np.searchsorted(k, np.arange(1, len(L) + 2)); out = collections.defaultdict(dict); n_ = collections.Counter()
    for n, (y, i, j, rs) in enumerate(L):
        a, e = s0[n], s0[n + 1]; N = e - a
        if N < 6: n_['too small'] += 1; continue
        m = a + int((~dark[a:e]).sum()); sun = m - a
        if sun >= max(8, .12 * N): q = v[a + int(sun * .2):a + max(int(sun * .2) + 1, int(sun * .85))].mean(0); n_['sun'] += 1
        else: q = v[m + int((e - m) * .2):m + max(int((e - m) * .2) + 1, int((e - m) * .8))].mean(0) * [23., 13., 7.5]; n_['shade'] += 1       # (in the shade everything is 13 times darker and blue)
        out[i][j] = (*map(float, q), sun / N, int(N))
    pickle.dump(dict(out), open('rk/' + cell + '.pkl', 'wb'), protocol=5); return cell, n_
if __name__ == '__main__':
    t = time.time(); S = collections.Counter()
    with Pool(4) as p:
        for c, n in p.imap_unordered(run, sorted(sys.argv[1:] or open('cells.txt').read().split(), key=lambda c: -os.path.getsize('st3/' + c + '.pkl')), chunksize=1): S += n
    print(dict(S), '%.0fs' % (time.time() - t))
