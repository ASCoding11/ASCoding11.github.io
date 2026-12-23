# buildings: footprints + the 3D model + land-use records -> per-building walls, roofs, style.  python3 -B stage2.py x0 z0 x1 z1 out  (one strip)
import sys, time, collections, os
from common import *
from PIL import Image, ImageDraw
CELL = sys.argv[1]; OUT = 'st2/' + CELL + '.pkl'; M = 60.0
t0 = time.time()
X0, Z0, X1, Z1, F, G, PL = pickle.load(open('cells/' + CELL + '.pkl', 'rb'))
RES = 0.5; W, H = int((X1 - X0 + 2 * M) / RES), int((Z1 - Z0 + 2 * M) / RES)
px = lambda a: [((x - X0 + M) / RES - .5, (z - Z0 + M) / RES - .5) for x, z in a]
hm = Image.new('F', (W, H), 0); hd = ImageDraw.Draw(hm)               # roof height
sm = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(sm)               # 1 sidewalk, 2 road, 3 park or plaza
def clip(L): return [r for r in pickle.load(open(L + '.w.pkl', 'rb')) if r[0].bounds[2] > X0 - M and r[0].bounds[0] < X1 + M and r[0].bounds[3] > Z0 - M and r[0].bounds[1] < Z1 + M]
for p, *r in clip('parks'): sd.polygon(px(p.exterior.coords), fill=3)
for p, *r in clip('sidewalk'):
    sd.polygon(px(p.exterior.coords), fill=1)
    for h in p.interiors: sd.polygon(px(h.coords), fill=0)
for p, *r in clip('roadbed'):
    sd.polygon(px(p.exterior.coords), fill=2)
    for h in p.interiors: sd.polygon(px(h.coords), fill=0)
SKIP = {'1003', '1005', '1000', '1002'}
def w3(a): x, z = w2263(a[:, 0] / FT, a[:, 1] / FT); return np.column_stack([x, z])
bl = []
for p, did, bin_, h, ge, yr, fc, bbl in F:
    if fc in SKIP: continue
    g = G.get(did); src = 'x'
    if g and g['g']:
        base = min(r[0][:, 2].min() for r in g['g']); top = max((r[0][:, 2].max() for r in g['r']), default=base) - base
        ga = sum(sg.Polygon(w3(r[0])).area for r in g['g'] if len(r[0]) >= 3)
        if .6 < ga / max(1, p.area) < 1.7 and (h < 3 or .7 < top / h < 1.6 or abs(top - h) < 8 or top > 150): src = 'm'
    if src == 'm':
        roofs = []
        for r in g['r']:
            y = float(r[0][:, 2].mean() - base)
            roofs.append((y, [w3(q) for q in r]))
        walls = []
        for q in g['w']:
            a = q[0]; xz = w3(a); ys = a[:, 2] - base; o = np.argsort(ys, kind='stable'); lo, hi = o[:2], o[2:]
            if ys[lo].max() - ys[lo].min() > .3 or ys[hi].max() - ys[hi].min() > .3: continue
            i, j = sorted(lo); 
            if i == 0 and j == len(a) - 1: i, j = j, i                     # keep ring order along the bottom
            walls.append([*xz[i], *xz[j], float(ys[lo].mean()), float(ys[hi].mean())])
    else:
        if h < 2.2: 
            if p.area < 30: continue
            h = 4.0
        e = sg.polygon.orient(p.simplify(.12), 1.0); roofs = [(h, [np.array(r.coords)[:-1] for r in [e.exterior, *e.interiors]])]; walls = []
        for r in roofs[0][1]:
            for i in range(len(r)): walls.append([*r[i], *r[(i + 1) % len(r)], 0.0, h])
    roofs.sort(key=lambda r: r[0])
    bl.append(dict(id=did, bin=bin_, poly=p, h=max(r[0] for r in roofs), roofs=roofs, walls=walls, yr=yr, fc=fc, bbl=bbl, src=src))
for r in sorted(((y, rs) for b in bl for y, rs in b['roofs']), key=lambda r: r[0]): hd.polygon(px(r[1][0]), fill=r[0])
hm = np.asarray(hm); sm = np.asarray(sm)
def samp(A, x, z): 
    i = np.clip(((z - Z0 + M) / RES).astype(int), 0, H - 1); j = np.clip(((x - X0 + M) / RES).astype(int), 0, W - 1); return A[i, j]
def merge(ws):
    """join walls that carry on in the same plane: stacked ones first, then side by side"""
    k = lambda v: round(v * 20)
    d = {}
    for w in ws: d.setdefault((k(w[0]), k(w[1]), k(w[2]), k(w[3])), []).append(w)
    out = []
    for l in d.values():
        l.sort(key=lambda w: w[4]); c = l[0]
        for w in l[1:]:
            if w[4] <= c[5] + .12: c[5] = max(c[5], w[5])
            else: out.append(c); c = w
        out.append(c)
    again = True
    while again:
        again = False; st = {}
        for i, w in enumerate(out):
            if w: st.setdefault((k(w[0]), k(w[1])), []).append(i)
        for i, w in enumerate(out):
            if not w: continue
            for j in st.get((k(w[2]), k(w[3])), []):
                v = out[j]
                if j == i or not v or abs(v[4] - w[4]) > .1 or abs(v[5] - w[5]) > .1: continue
                a, b = np.array([w[2] - w[0], w[3] - w[1]]), np.array([v[2] - v[0], v[3] - v[1]]); la, lb = np.hypot(*a), np.hypot(*b)
                if la < 1e-6 or lb < 1e-6 or (a @ b) / (la * lb) < .9998: continue
                w[2], w[3] = v[2], v[3]; out[j] = None; again = True; break
        out = [w for w in out if w]
    return out
nw0 = nw1 = 0; keep = []
for b in bl:
    c = b['poly'].centroid
    if not (X0 <= c.x < X1 and Z0 <= c.y < Z1): continue
    W0 = [w for w in b['walls'] if w[5] - w[4] > .25 and np.hypot(w[2] - w[0], w[3] - w[1]) > .05]; nw0 += len(W0); W1 = merge(W0); res = []
    if W1:
        a = np.array(W1); d = a[:, 2:4] - a[:, :2]; L = np.hypot(d[:, 0], d[:, 1]); n = np.column_stack([d[:, 1], -d[:, 0]]) / L[:, None]
        # which side is out: the side whose roof is lower than this wall's top (or simply lower)
        mid = (a[:, :2] + a[:, 2:4]) / 2; hp = samp(hm, mid[:, 0] + n[:, 0] * .7, mid[:, 1] + n[:, 1] * .7); hn = samp(hm, mid[:, 0] - n[:, 0] * .7, mid[:, 1] - n[:, 1] * .7)
        flip = hp > hn + .05; n[flip] *= -1
        for i in np.nonzero(flip)[0]: W1[i][0:4] = [W1[i][2], W1[i][3], W1[i][0], W1[i][1]]
        a = np.array(W1); d = a[:, 2:4] - a[:, :2]
        cov = np.min([samp(hm, a[:, 0] + d[:, 0] * t + n[:, 0] * .9, a[:, 1] + d[:, 1] * t + n[:, 1] * .9) for t in (.06, .25, .5, .75, .94)], axis=0)
        face = np.zeros(len(a), int); face[:] = 0
        for dist in (1, 2, 3, 4.5, 6, 8, 10, 13, 16, 20):
            q = samp(sm, mid[:, 0] + n[:, 0] * dist, mid[:, 1] + n[:, 1] * dist); hh = samp(hm, mid[:, 0] + n[:, 0] * dist, mid[:, 1] + n[:, 1] * dist)
            hit = (face == 0) & (hh > 3); face[hit] = 9 
            hit = (face == 0) & (q > 0); face[hit] = 1 if dist <= 6 else 2
        for i, w in enumerate(W1):
            y0 = w[4]
            if cov[i] > y0 + .4: y0 = min(cov[i], w[5])
            if w[5] - y0 < .3: continue
            res.append((w[0], w[1], w[2], w[3], y0, w[5], int(face[i]) if face[i] != 9 else 0, w[4] < .5))
    b['walls'] = res; nw1 += len(res); r = PL.get(str(b['bbl']).split('.')[0]) or {}
    b['pl'] = {k: r.get(k) for k in ('bldgclass', 'landuse', 'numfloors', 'yearbuilt', 'histdist', 'zonedist1', 'overlay1', 'retailarea', 'ownername', 'unitsres', 'address', 'officearea', 'resarea')}
    b['poly'] = b['poly'].simplify(.1); keep.append(b)
pickle.dump(keep, open(OUT, 'wb'), protocol=5)
print(OUT, len(keep), 'buildings', collections.Counter(b['src'] for b in keep), 'walls', nw0, '->', nw1, 'roofs', sum(len(b['roofs']) for b in keep), '%.0fs' % (time.time() - t0), flush=True)
