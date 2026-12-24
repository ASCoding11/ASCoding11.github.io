"""Governors Island -> assets/landmarks/governors.png (what the ground is, 2 m a pixel) and js/city/landmarks/governors-data.js (ground, houses, trees)
SCAN=<folder> python3 -B tools/landmarks/governors.py <bld.json>
  bld.json   https://data.cityofnewyork.us/resource/5zhs-2jue.json?$where=within_box(the_geom, 40.6960, -74.0275, 40.6835, -74.0085)&$limit=400   (the City's footprints)
Heights of the ground, of eaves and ridges and of every tree: the laser scan of 2017 (tools/photos/scan.py). Lawn, path, paving and the colours of roofs: sorted
out of the government's flight of 2024 (NAIP, public domain); no picture is kept, only which of eight kinds each spot is."""
import sys, os, json, math, base64, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'city'), os.path.join(H, '..', 'photos')]
import scan, air, shapely.geometry as sg, shapely
from shapely.ops import unary_union
from scipy import ndimage as nd
from scipy.spatial import Delaunay
from PIL import Image
from common import wll
X0, Z0, X1, Z1 = 840, 7400, 1800, 8820; W, D = X1 - X0, Z1 - Z0; OFF = 2.45                                         # (the scan's sea stands 2.45 m lower than the game's)
P = scan.points(X0, Z0, X1, Z1); x, y, z, c = (P[:, i] for i in range(4)); k = (z - Z0).astype(int).clip(0, D - 1) * W + (x - X0).astype(int).clip(0, W - 1); m = (c != 7) & (c != 18); g = c == 2
def mean(q): n = np.bincount(k[q], minlength=W * D); return np.where(n > 0, np.bincount(k[q], weights=y[q], minlength=W * D) / np.maximum(n, 1), np.nan).reshape(D, W), n.reshape(D, W)
G, ng = mean(g); wet = mean(c == 9)[1] > ng; o = np.argsort(y[m]); T = np.full(W * D, np.nan); T[k[m][o]] = y[m][o]; T = T.reshape(D, W) + OFF
G = G[tuple(nd.distance_transform_edt(np.isnan(G), return_distances=False, return_indices=True))] + OFF
HOUSES = []; TALL = []
for q in json.load(open(sys.argv[1])):
    for p in sg.shape(q['the_geom']).geoms: HOUSES.append(sg.Polygon([wll(*t[:2]) for t in p.exterior.coords], [[wll(*t[:2]) for t in r.coords] for r in p.interiors]).buffer(0)); TALL.append(float(q.get('height_roof') or 0) * .3048)
def raster(p, grow=0):
    from PIL import ImageDraw
    im = Image.new('L', (W, D)); d = ImageDraw.Draw(im)
    for q in getattr(p.buffer(grow), 'geoms', [p.buffer(grow)]):
        if not q.is_empty: d.polygon([(a - X0, b - Z0) for a, b in q.exterior.coords], fill=1)
    return np.array(im) > 0
# ---- the shore: land that hangs together with the island's middle, piers left out
wet = nd.binary_closing(wet, iterations=2); land = nd.binary_opening(~wet & (np.where(np.isnan(T), G, T) > .3), iterations=9); L, n = nd.label(land); land = nd.binary_fill_holes(L == L[8000 - Z0, 1300 - X0])
def outline(M, tol):
    from rasterio import features
    return max((sg.shape(s) for s, v in features.shapes(M.astype(np.uint8), mask=M)), key=lambda p: p.area).simplify(tol)
SHORE = sg.Polygon([(a + X0, b + Z0) for a, b in outline(land, 2.5).exterior.coords]); print('island', round(SHORE.area / 1e4, 1), 'ha', len(SHORE.exterior.coords))
# ---- the ground: as few triangles as keep within 1.1 m
S = nd.gaussian_filter(np.where(land, G, 1.2), 4); fort = sg.Point(1346, 7707).buffer(105); E = SHORE.exterior; pts = [E.interpolate(d) for d in np.arange(0, E.length, 24)] + [sg.Point(p) for p in E.coords[:-1]]
at = lambda a, b: float(S[min(D - 1, max(0, int(b - Z0))), min(W - 1, max(0, int(a - X0)))]); V = {(round(p.x, 1), round(p.y, 1)) for p in pts}; V = [(a, b, 1.3) for a, b in V]
gz, gx = np.mgrid[4:D:7, 4:W:7]; ok = shapely.contains_xy(SHORE.buffer(-8), gx.ravel() + X0, gz.ravel() + Z0); C = np.column_stack([gx.ravel()[ok] + X0, gz.ravel()[ok] + Z0]); CH = np.array([at(*q) for q in C])
for step in range(60):
    A = np.array(V); d = Delaunay(A[:, :2]); s = d.find_simplex(C); t = d.transform[s]; b = np.einsum('ijk,ik->ij', t[:, :2], C - t[:, 2]); b = np.column_stack([b, 1 - b.sum(1)]); e = np.abs((A[d.simplices[s], 2] * b).sum(1) - CH); e[s < 0] = 0
    used = set(); add = 0
    for i in np.argsort(-e):
        if e[i] < 1.1 or add > 14: break
        if s[i] in used: continue
        used.add(s[i]); V.append((float(C[i][0]), float(C[i][1]), float(CH[i]))); add += 1
    if not add: break
A = np.array(V); d = Delaunay(A[:, :2]); I = [t for t in d.simplices if SHORE.buffer(1).contains(sg.Point(A[t, :2].mean(0)))]; print('ground', len(A), 'corners', len(I), 'triangles; worst', round(float(e.max()), 2))
I = [t if (A[t[1], 0] - A[t[0], 0]) * (A[t[2], 1] - A[t[0], 1]) - (A[t[1], 1] - A[t[0], 1]) * (A[t[2], 0] - A[t[0], 0]) < 0 else t[::-1] for t in I]
# ---- what covers it
f = dict(air.AIR['ny_2024']); u = [q for q in f['files'] if '4007424_ne' in q][0]; f['files'] = [u, u.replace('_ne_', '_se_').replace('20240913', '20240702')]; f['res'] = .6
ph = air.bright(air.picture(f, X0, Z0, X1, Z1).astype(np.float32)); ph = np.array(Image.fromarray(ph).resize((W, D), Image.BOX)).astype(np.float32); r, gg, b = ph[..., 0], ph[..., 1], ph[..., 2]; lum = ph.mean(-1); green = gg - (r + b) / 2; tree = T - G
KIND = ['lawn', 'dry grass', 'meadow', 'asphalt', 'light paving', 'earth', 'under trees', 'sand']; cls = np.where(green > 7, np.where(lum > 152, 1, np.where(lum > 112, 0, 2)), np.where(r - b > 34, 5, np.where(lum > 168, 4, 3)))
under = (tree > 3) & ~np.isnan(tree); cls[under] = 0; built = raster(unary_union(HOUSES), 2.5); cls = nd.median_filter(cls, 5); q = nd.distance_transform_edt(built | under, return_distances=False, return_indices=True); cls = np.where(built, cls[tuple(q)], cls)
# (six metres of open grass keep their shade only as patches: what a lawn is, a photo's noise decides otherwise)
cls = nd.median_filter(cls, 3); cls[~shapely.contains_xy(SHORE.buffer(6), *[q + o_ for q, o_ in zip(np.meshgrid(np.arange(W), np.arange(D)), (X0, Z0))])] = 3; cls = cls[::2, ::2]; COL = [(74, 92, 46), (118, 118, 66), (62, 80, 40), (98, 98, 98), (168, 163, 152), (138, 120, 92), (58, 72, 40), (186, 174, 146)]
im = Image.fromarray(cls.astype(np.uint8), 'P'); im.putpalette([v for t in COL for v in t]); im.save(os.path.join(H, '..', '..', 'assets', 'landmarks', 'governors.png'), optimize=True, bits=3)
# ---- the houses: outline without small jogs, foot, eaves, ridge, colour of the roof
O = []
for p, tall in zip(HOUSES, TALL):
    if p.area < 60: continue
    s = p.buffer(1.4, join_style=2).buffer(-2.8, join_style=2).buffer(1.4, join_style=2); s = max(getattr(s, 'geoms', [s]), key=lambda t: t.area) if not s.is_empty else p; s = s.simplify(1.0)
    M = raster(p, -1.2); M = M if M.sum() > 20 else raster(p); h = T[M]; h = h[~np.isnan(h)]
    if len(h) < 20: continue
    ring = raster(p, 5) & ~raster(p, 1); y0 = float(np.percentile(G[ring], 30)); rim = raster(p, -.6) & ~raster(p, -2.2); eave = float(np.nanpercentile(T[rim], 35)) if rim.sum() > 8 else float(np.median(h)); top = float(np.percentile(h, 93)); core = ph[raster(p, -2) if p.area > 150 else M]; rc = np.median(core, 0) if len(core) else [120, 120, 120]
    if tall > 2: top = min(top, y0 + tall + .8); eave = min(eave, top)                                              # (a crown hangs over the roof)
    if top - y0 < 2.2: continue
    O.append([[round(v - o_, 1) for q in s.exterior.coords[:-1] for v, o_ in zip(q, (X0, Z0))], round(y0, 1), round(eave, 1), round(top, 1), '%02x%02x%02x' % tuple(int(min(255, v)) for v in rc)])
print('houses', len(O))
# ---- the trees: every top that nothing within its crown rises above
free = land & ~raster(unary_union(HOUSES), 1.5); t = np.where(free & ~np.isnan(tree), tree, 0); t = nd.grey_closing(t, 3) * free; s = nd.gaussian_filter(t, 1.2); TR = []; cand = np.argwhere((s == nd.maximum_filter(s, 5)) & (t > 2.2)); cand = cand[np.argsort(-s[cand[:, 0], cand[:, 1]])]; have = np.zeros((D, W), bool)
yy, xx = np.mgrid[-9:10, -9:10]
for j, i in cand:
    h = float(np.nanmax(t[max(0, j - 1):j + 2, max(0, i - 1):i + 2]))
    if have[j, i] or h > 34: continue
    R = min(8.5, 1.6 + h * .27); a = max(0, j - 9), min(D, j + 10), max(0, i - 9), min(W, i + 10); disc = np.hypot(yy, xx) < R; disc = disc[a[0] - j + 9:a[1] - j + 9, a[2] - i + 9:a[3] - i + 9]
    fill = (t[a[0]:a[1], a[2]:a[3]][disc] > h * .35).mean()
    if fill < .3: continue                                                                                          # (a lamp, a mast)
    have[a[0]:a[1], a[2]:a[3]] |= disc; young = h < 7 and j + Z0 > 8020                                              # the park of 2014 to 2016 was planted young: seven summers more
    TR.append((i * 2, j * 2, round(float(G[j, i]) * 4) + 8, min(255, round((h * 1.55 + .8 if young else h) * 6)), 1 if young else 0))
print('trees', len(TR))
b64 = lambda a, t: base64.b64encode(np.asarray(a, t).tobytes()).decode()
out = '/* Governors Island: made by tools/landmarks/governors.py. pos: corners (x, z, height * 100), tri; houses: [outline, foot, eaves, ridge, roof]; trees: x * 2, z * 2, foot * 4 + 8, height * 6, young */\nRP.GovernorsData = ' + json.dumps({'x': X0, 'z': Z0, 'w': W, 'd': D, 'shore': [round(v) for q in SHORE.exterior.coords[:-1] for v in (q[0] - X0, q[1] - Z0)], 'pos': b64(np.column_stack([(A[:, 0] - X0) * 10, (A[:, 1] - Z0) * 10, A[:, 2] * 100]).round(), '<i2'), 'tri': b64(np.array(I).ravel(), '<u2'), 'houses': O, 'trees': b64(np.array(TR).ravel(), '<i2')}, separators=(',', ':')) + ';\n'
p = os.path.join(H, '..', '..', 'js', 'city', 'landmarks', 'governors-data.js'); open(p, 'w').write(out); print('%.0f KB, picture %.0f KB' % (len(out) / 1024, os.path.getsize(os.path.join(H, '..', '..', 'assets', 'landmarks', 'governors.png')) / 1024))
