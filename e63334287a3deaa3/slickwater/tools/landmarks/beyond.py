"""What lies beyond the map: New Jersey, Harlem and the Bronx, Queens, Brooklyn, Staten Island -> assets/landmarks/beyond.bin (js/city/beyond.js)
python3 -B beyond.py <folder>, with in it
  c.zip      https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip      (US Census: county outlines cut at the shore)
  boro.json  https://data.cityofnewyork.us/resource/gthc-hcne.json                          (borough outlines cut at the shore)
  tall.json  building footprints over 95 ft: https://data.cityofnewyork.us/resource/5zhs-2jue.json?$select=the_geom,height_roof&$where=height_roof>95
New Jersey's towers stand where the real ones do, from the table JC; the low streets are made up block by block, as dense as the real ones about are.
File: u32 vertices, u32 indices, u32 boxes; land: i16 x, z (m), u8 height (m), u8 kind; u32 indices; boxes: i16 x, z (m), u8 half width, half depth (m), yaw (256 to a half turn), colour, u16 foot, height (quarter m)"""
import sys, os, json, struct, zipfile, math, numpy as np, shapely, shapely.geometry as sg
from mapbox_earcut import triangulate_float64
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'city'))
from common import wll, ring
from codec import dec
IN = sys.argv[1]; R = np.random.default_rng(5); FAR = 15000; MID = (1500, 1000)
def polys(g): return [] if g is None or g.is_empty else [g] if g.geom_type == 'Polygon' else [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def poly(rs):
    q = sg.Polygon(ring(rs[0]), [ring(h) for h in rs[1:] if len(h) > 3]); return q if q.is_valid else q.buffer(0)

# ---------------------------------------------------------------- the land
def counties(want):
    z = zipfile.ZipFile(IN + '/c.zip'); n = [f for f in z.namelist() if f.endswith('.shp')][0]; s = z.read(n); d = z.read(n[:-3] + 'dbf')
    nr, hl, rl = struct.unpack('<IHH', d[4:12]); F = []; o = 32; at = 1
    while d[o] != 13: F.append((d[o:o + 11].split(b'\0')[0].decode(), at, d[o + 16])); at += d[o + 16]; o += 32
    f = {k: (a, l) for k, a, l in F}; G = []; o = 100
    for i in range(nr):
        L = struct.unpack('>I', s[o + 4:o + 8])[0] * 2; rec = d[hl + i * rl:hl + (i + 1) * rl]; g = lambda k: rec[f[k][0]:f[k][0] + f[k][1]].decode('latin1').strip()
        if g('STATEFP') + g('COUNTYFP') in want:
            b = s[o + 8:o + 8 + L]; np_, nt = struct.unpack('<II', b[36:44]); pa = list(struct.unpack('<%dI' % np_, b[44:44 + 4 * np_])) + [nt]; P = np.frombuffer(b, '<f8', nt * 2, 44 + 4 * np_).reshape(-1, 2)
            G += [poly([P[pa[k]:pa[k + 1]]]) for k in range(np_)]
        o += 8 + L
    return shapely.union_all(G)
NJ = counties({'34017', '34003', '34013', '34039', '34031', '36119', '34023'})        # Hudson, Bergen, Essex, Union, Passaic, Westchester, Middlesex
NY = shapely.union_all([poly(p) for b in json.load(open(IN + '/boro.json')) for p in b['the_geom']['coordinates']] + [counties({'36059'})])
box = sg.Point(MID).buffer(FAR); NJ = NJ.intersection(box); NY = NY.intersection(box)
from PIL import Image
m = np.asarray(Image.open(os.path.join(H, '..', '..', 'assets', 'city', 'map.png')).convert('RGB').resize((832, 1568), 0)); m = ~((m[:, :, 0] == 0x14) & (m[:, :, 1] == 0x30)); X0, Z0 = -1792, -5376
MAP = shapely.union_all([sg.box(X0 + a * 8, Z0 + j * 8, X0 + b * 8, Z0 + j * 8 + 8) for j in range(1568) for a, b in (lambda e: zip(e[::2], e[1::2]))(np.flatnonzero(np.diff(np.concatenate([[0], m[j].astype(int), [0]]))))]).buffer(6).buffer(-14).simplify(6)
LAND = {0: NJ.simplify(12).difference(MAP), 1: NY.simplify(10).difference(MAP).buffer(-28, join_style=2).buffer(28, join_style=2)}      # (without slivers along the map's own shore)

# the Palisades: the ridge that runs up the Hudson's far bank (latitude, longitude, metres)
RIDGE = np.array([[*wll(lo, la), h] for la, lo, h in ((40.722, -74.056, 6), (40.736, -74.050, 32), (40.750, -74.041, 48), (40.766, -74.027, 52), (40.779, -74.015, 52), (40.793, -74.004, 62), (40.806, -73.993, 72), (40.822, -73.981, 78), (40.840, -73.971, 88), (40.853, -73.962, 92), (40.880, -73.947, 112), (40.915, -73.932, 135), (40.95, -73.915, 150))], float); LINE = sg.LineString(RIDGE[:, :2]); RL = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(RIDGE[:, :2], axis=0).T))])
def rise(x, z):
    p = sg.Point(x, z); s = LINE.project(p); q = LINE.interpolate(s); d = p.distance(LINE); h = np.interp(s, RL, RIDGE[:, 2])
    if s <= 1 or s >= RL[-1] - 1: d += 0
    a = LINE.interpolate(min(s + 20, LINE.length)); b = LINE.interpolate(max(s - 20, 0)); side = (a.x - b.x) * (z - q.y) - (a.y - b.y) * (x - q.x)     # which bank of it
    west = side < 0; t = min(1, d / 2600) if west else min(1, d / 70); t = t * t * (3 - 2 * t); return 3 + (h - 3) * (1 - t) * (1 if s > 1 else max(0, 1 - d / 900))
# the heights of upper Manhattan, which carry the George Washington Bridge
UP = np.array([[*wll(lo, la), h] for la, lo, h in ((40.803, -73.962, 4), (40.812, -73.960, 34), (40.824, -73.952, 38), (40.836, -73.946, 46), (40.8495, -73.938, 62), (40.860, -73.933, 66), (40.868, -73.925, 20), (40.872, -73.920, 3))], float); LUP = sg.LineString(UP[:, :2]); SU = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(UP[:, :2], axis=0).T))])
def rise2(x, z):
    p = sg.Point(x, z); t = min(1, p.distance(LUP) / 620); return 2.5 + (np.interp(LUP.project(p), SU, UP[:, 2]) - 2.5) * (1 - t * t * (3 - 2 * t))
V, K, I = [], {}, []
def vert(x, z, h, k):
    c = (int(round(x)), int(round(z)), int(round(min(255, h))), k)
    if c not in K: K[c] = len(V); V.append(c)
    return K[c]
for kind, g in LAND.items():
    for p in polys(g):
        if p.area < 4000: continue
        x0, z0, x1, z1 = p.bounds; todo = [(sg.box(a, b, a + 2048, b + 2048), 2048) for a in np.arange(x0 // 2048 * 2048, x1, 2048) for b in np.arange(z0 // 2048 * 2048, z1, 2048)]
        while todo:
            c, w = todo.pop(); q = p.intersection(c)
            if q.is_empty: continue
            near = kind == 0 and c.distance(LINE) < 60; small = 64 if near else 512 if kind == 0 and c.distance(LINE) < 2700 else 128 if kind == 1 and c.distance(LUP) < 620 else 2048
            if w > small: a, b, _, _ = c.bounds; w //= 2; todo += [(sg.box(a + i * w, b + j * w, a + i * w + w, b + j * w + w), w) for i in (0, 1) for j in (0, 1)]; continue
            for t in polys(q):
                rs = [np.array(r.coords)[:-1] for r in [t.exterior, *t.interiors]]; P = np.vstack(rs); e = np.cumsum([len(r) for r in rs]).astype(np.uint32); T = triangulate_float64(P, e).reshape(-1, 3)
                k = [vert(x, z, rise(x, z) if kind == 0 else rise2(x, z), kind) for x, z in P]
                for a, b, c_ in T:
                    if len({k[a], k[b], k[c_]}) < 3: continue
                    A, B, C = P[a], P[b], P[c_]; I.append((k[a], k[b], k[c_]) if (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0 else (k[a], k[c_], k[b]))

# ---------------------------------------------------------------- the buildings
O = []                                                  # x, z, half width, half depth, yaw, colour, foot, height
def put(x, z, w, d, yaw, h, c, y=None): y = rise(x, z) if y is None else y; O.append((x, z, max(3, min(255, w / 2)), max(3, min(255, d / 2)), yaw, c, y, h))
# what the skyline (assets/city/far.bin) has already
b = open(os.path.join(H, '..', '..', 'assets', 'city', 'far.bin'), 'rb').read(); o = 0; have = set()
while o < len(b):
    sx, sz, _, n = struct.unpack('<bbHI', b[o:o + 8]); h, A = dec(b[o + 8:o + 8 + n]); o += 8 + n; X = A['bX'] / 32. + [sx * 1024 + 512, sz * 1024 + 512]
    for x, z in X: have.add((int(x // 96), int(z // 96)))
taken = lambda x, z: any((int(x // 96) + i, int(z // 96) + j) in have for i in (-1, 0, 1) for j in (-1, 0, 1))
tall = []
for q in json.load(open(IN + '/tall.json')):
    h = float(q.get('height_roof') or 0) * .3048
    for p in q['the_geom']['coordinates'][:1]:
        g = poly(p); c = g.centroid
        if g.area < 120 or taken(c.x, c.y) or not box.contains(c): continue
        d = c.distance(sg.box(X0, Z0, 4864, 7168))
        if h < 24 + d / 260: continue
        r = np.array(g.minimum_rotated_rectangle.exterior.coords)[:4]; u, v = r[1] - r[0], r[2] - r[1]; k = (g.area / g.minimum_rotated_rectangle.area) ** .5; m = r.mean(0); put(m[0], m[1], np.hypot(*u) * k, np.hypot(*v) * k, math.atan2(-u[1], u[0]), h, int(R.integers(0, 6)), rise2(*m)); tall.append(m)
print('real tall ones', len(O))
# New Jersey's own: latitude, longitude, width, depth, height, colour (6: blue glass, 7: grey glass)
JC = ((40.7152, -74.0344, 34, 34, 271, 6), (40.7131, -74.0340, 46, 38, 238, 7), (40.7180, -74.0345, 28, 30, 213, 7), (40.7213, -74.0375, 34, 38, 176, 6), (40.7162, -74.0357, 50, 42, 167, 7), (40.7267, -74.0342, 44, 38, 162, 7), (40.7168, -74.0333, 36, 34, 149, 5), (40.7335, -74.0632, 30, 30, 213, 6), (40.7341, -74.0622, 30, 30, 183, 6), (40.7331, -74.0641, 32, 28, 150, 7), (40.7300, -74.0327, 40, 30, 137, 6), (40.7283, -74.0349, 30, 44, 128, 5), (40.7277, -74.0372, 28, 44, 122, 5), (40.7291, -74.0360, 30, 40, 120, 6), (40.7255, -74.0365, 30, 40, 118, 5), (40.7243, -74.0350, 44, 60, 78, 7), (40.7226, -74.0340, 50, 60, 64, 7), (40.7205, -74.0345, 60, 90, 58, 7), (40.7192, -74.0360, 50, 40, 92, 7), (40.7173, -74.0372, 34, 40, 110, 5), (40.7158, -74.0376, 32, 40, 122, 6), (40.7145, -74.0365, 40, 40, 100, 7), (40.7141, -74.0350, 34, 40, 84, 5), (40.7120, -74.0360, 32, 40, 76, 5), (40.7190, -74.0425, 30, 34, 116, 6), (40.7196, -74.0439, 28, 34, 128, 6), (40.7180, -74.0470, 30, 30, 96, 5), (40.7225, -74.0385, 30, 34, 132, 6), (40.7237, -74.0372, 30, 40, 104, 5),
      (40.7368, -74.0290, 40, 60, 48, 2), (40.7375, -74.0279, 40, 26, 82, 6), (40.7387, -74.0278, 60, 40, 52, 1), (40.7530, -74.0240, 80, 60, 42, 1), (40.7560, -74.0245, 60, 60, 40, 2), (40.7665, -74.0210, 60, 26, 72, 3), (40.7672, -74.0225, 60, 26, 70, 3), (40.7800, -74.0085, 80, 50, 34, 1), (40.7830, -74.0060, 80, 50, 36, 1), (40.7852, -74.0120, 46, 24, 66, 3), (40.7885, -74.0085, 40, 26, 78, 4),
      (40.7920, -74.0040, 44, 44, 127, 4), (40.7930, -74.0033, 44, 44, 127, 4), (40.7939, -74.0024, 44, 44, 127, 4), (40.8020, -73.9962, 60, 24, 88, 3), (40.8060, -73.9930, 60, 24, 76, 4), (40.8190, -73.9845, 70, 26, 92, 3), (40.8205, -73.9850, 70, 26, 92, 3), (40.8260, -73.9790, 60, 26, 86, 4), (40.8300, -73.9775, 60, 26, 88, 3), (40.8345, -73.9750, 60, 26, 84, 4), (40.8400, -73.9730, 60, 24, 78, 3), (40.8440, -73.9715, 60, 24, 82, 4), (40.8505, -73.9695, 60, 26, 84, 3), (40.8527, -73.9680, 26, 60, 151, 6), (40.8535, -73.9688, 26, 60, 151, 6), (40.8560, -73.9685, 60, 26, 76, 4), (40.8583, -73.9700, 60, 26, 70, 3))
for la, lo, w, d, h, c in JC:
    x, z = [float(v) for v in wll(lo, la)]; p = sg.Point(x, z)
    if not LAND[0].contains(p): q = LAND[0].buffer(-30).boundary; p = q.interpolate(q.project(p)); print('moved %.4f %.4f by %.0f m' % (la, lo, math.hypot(p.x - x, p.y - z)))
    yaw = math.radians(29 + 29.009) if la < 40.75 else 0.05; tall.append(np.array([p.x, p.y]))
    if h > 115: put(p.x, p.y, w, d, yaw, h * .86, c); put(p.x, p.y, w * .78, d * .78, yaw, h * .955, c); put(p.x, p.y, w * .5, d * .5, yaw, h, c)     # steps back towards its top
    else: put(p.x, p.y, w, d, yaw, h, c)
T = shapely.STRtree([sg.Point(p) for p in tall])
# the streets between: rows of houses, blocks and sheds; closer ones smaller
def fabric(g, kind):
    L = g.buffer(-25); prep = shapely.prepared.prep(L); n = 0; edge = sg.box(-2048, Z0, 4864, 7168); x0, z0, x1, z1 = L.bounds; a = 0.0 if kind else math.radians(12); ca, sa = math.cos(a), math.sin(a)
    for i in range(-240, 240):
        for j in range(-240, 240):
            for lv, (sw, sd) in enumerate(((92, 210), (184, 210), (368, 420))):
                if lv == 1 and i % 2 or lv == 2 and (i % 4 or j % 2): continue
                u, v = i * 92 + 46 * (1, 2, 4)[lv], j * 210 + 105 * (1, 1, 2)[lv]; x, z = MID[0] + u * ca + v * sa, MID[1] - u * sa + v * ca; p = sg.Point(x, z); d = p.distance(edge)
                if (0 if d < 1900 else 1 if d < 4500 else 2) != lv or d > 11000 or not prep.contains(p) or kind and taken(x, z): continue
                m = R.random(); near = len(T.query(p.buffer(420), predicate='contains')); city = min(1, near / 9)
                if m < (.12 if d < 5000 else .25): continue                       # a park, a yard, a rail line
                h = R.choice([7, 8, 10, 12, 15]) * (1 + .5 * city) * R.uniform(.85, 1.2); w, dd = sw - 24, sd - 26
                if kind == 0 and rise(x, z) < 5 and x < RIDGE[2][0]: h = R.uniform(7, 12); w *= R.uniform(.4, .9); dd *= R.uniform(.4, .9)            # the meadows and the port: sheds
                put(x, z, w * R.uniform(.8, 1), dd * R.uniform(.75, 1), a, h, int(R.integers(0, 6)), None if kind == 0 else rise2(x, z)); n += 1
                for _ in range(1 + (R.random() < .5)):
                    if R.random() < .35 + .5 * city: put(x + R.uniform(-.3, .3) * w, z + R.uniform(-.35, .35) * dd, R.uniform(16, 34), R.uniform(18, 60), a, h * R.uniform(1.3, 2.4) + 4, int(R.integers(0, 6)), None if kind == 0 else rise2(x, z))
    return n
print('blocks', fabric(LAND[0], 0), fabric(LAND[1], 1))
# (by eighths of the compass, the tall ones first: Low draws only the beginning of each)
O.sort(key=lambda b: (math.floor((math.atan2(b[1] - MID[1], b[0] - MID[0]) + math.pi) / (math.pi / 4)), -b[7] - 6 * R.random()))
v = np.array(V); i = np.array(I, np.uint32); o = np.array(O)
out = struct.pack('<III', len(v), i.size, len(o)) + v[:, :2].astype('<i2').tobytes() + v[:, 2:].astype(np.uint8).tobytes() + i.astype('<u4').tobytes()
out += np.round(o[:, :2]).astype('<i2').tobytes() + np.column_stack([o[:, 2], o[:, 3], np.round(o[:, 4] / math.pi * 256) % 256, o[:, 5]]).astype(np.uint8).tobytes() + np.round(o[:, 6:] * 4).astype('<u2').tobytes()
p = os.path.join(H, '..', '..', 'assets', 'landmarks', 'beyond.bin'); open(p, 'wb').write(out); print('land', len(v), 'corners', i.size // 3, 'triangles; boxes', len(o), '; %.0f KB' % (len(out) / 1024))
if len(sys.argv) > 2:
    from PIL import ImageDraw
    s = 1200 / 30000; im = Image.new('RGB', (1200, 1200), '#234'); d = ImageDraw.Draw(im); f = lambda x, z: ((x - MID[0]) * s + 600, (z - MID[1]) * s + 600)
    for a, b_, c in I: d.polygon([f(*V[k][:2]) for k in (a, b_, c)], fill=(90 + V[a][2], 110, 80))
    for b_ in O: x, y = f(b_[0], b_[1]); c = int(min(255, 90 + b_[7] * 1.2)); d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=(c, c, c))
    im.save(sys.argv[2])
