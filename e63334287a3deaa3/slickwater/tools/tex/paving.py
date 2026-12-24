"""assets/tex/paving.png: what the streets of Manhattan south of 59th Street are paved with, 4 m a dot, x -1536 to 2560, z -1400 to 6792.
   R  Belgian block: how far inside the edge of such a street (128 = on the edge, 8 a metre)
   G  the asphalt's condition, 0 to 250: the City's last rating of that block, 1 to 10, times 25 (NYC Open Data 6yyb-pb25, Street Pavement Ratings); the FDR Drive by eye
   B  the sidewalk, times 64, plus which way the nearest street runs (0 to 63 for half a turn from +x towards +z): 0 concrete flags, 1 bluestone here and there (the Villages, Chelsea's and Gramercy's old rows), 2 granite slabs (SoHo, Tribeca), 3 dark tinted concrete (Midtown, the Financial District)
Fetch first: curl -G https://data.cityofnewyork.us/resource/6yyb-pb25.json --data-urlencode "$select=systemrating,inspection,the_geom"
  --data-urlencode "$where=boroughname='Manhattan' and inspection>'2023-01-01'" --data-urlencode '$order=inspection' --data-urlencode '$limit=50000' -o pave.json
Then: python3 paving.py pave.json      (numpy, pillow, pyproj, shapely)      Without pave.json G and the direction in B stay as they are."""
import json, math, os, sys
import numpy as np, pyproj, shapely, shapely.ops, shapely.geometry as sg
from PIL import Image, ImageDraw
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', '..', 'assets')
X0, Z0, W, D, S = -1536, -1400, 1024, 2048, 4
A = math.radians(29.009); SA, CA = math.sin(A), math.cos(A); T = pyproj.Transformer.from_crs(4326, 2263, always_xy=True)   # (as tools/city/common.py)
def wll(p):
    x, y = T.transform(*np.asarray(p, float).T); dx, dy = (x - 988250) * .3048, (y - 215400) * .3048; return np.column_stack([dx * CA - dy * SA, -(dx * SA + dy * CA)])
R = json.load(open(os.path.join(G, 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10

# Belgian block, block by block: name: (x from, x to, z from, z to) of the middles that count
BLOCK = {'Mercer St': (0, 9e9, 3603, 4400), 'Greene St': (0, 9e9, 3598, 4400), 'Wooster St': (0, 9e9, 3592, 4400), 'Crosby St': (0, 9e9, 3590, 4400), 'Bond St': (1040, 1300, 3000, 3500),
  'Gansevoort St': (-800, -470, 0, 9e9), 'Little W 12 St': (-900, 0, 0, 9e9), '9 Av': (-600, 0, 2540, 2660), 'W 13 St': (-900, -495, 0, 9e9), 'Jane St': (-800, -600, 0, 9e9), 'Bank St': (-800, -500, 0, 9e9),
  'Bethune St': (-800, -545, 0, 9e9), 'Weehawken St': (-600, 0, 0, 9e9), 'Charles Ln': (-900, 900, 0, 9e9), 'Harrison St': (265, 400, 0, 9e9), 'Jay St': (250, 450, 4700, 5000), 'Staple St': (0, 900, 0, 9e9), 'Collister St': (0, 900, 0, 9e9),
  'Hubert St': (90, 400, 0, 9e9), 'Laight St': (-10, 370, 0, 9e9), 'Vestry St': (-40, 345, 0, 9e9), 'Desbrosses St': (0, 90, 0, 9e9), 'N Moore St': (215, 345, 0, 9e9), 'Franklin St': (243, 370, 4600, 4800),
  'Front St': (1455, 1600, 5400, 5640), 'Water St': (1400, 1520, 5390, 5600), 'Peck Slip': (0, 9e9, 0, 9e9), 'Beekman St': (1360, 1600, 0, 9e9), 'Fulton St': (1305, 1500, 5600, 5800), 'Stone St': (1030, 1080, 0, 9e9), 'Mill Ln': (0, 1100, 0, 9e9),
  'Ericsson Pl': (300, 460, 0, 9e9), 'Wall St': (800, 880, 0, 9e9)}
# and what the City's own street permits say, piece by piece, goes before that table (tools/streets/setts.py)
SAID = json.load(open(os.path.join(H, 'setts.json'))); ST = shapely.STRtree([sg.Point(a / 10, b / 10) for a, b, _ in SAID])
WALK = [(3, [(-277, 877), (1204, 876), (1203, -1500), (-277, -1500)]), (3, [(560, 5530), (800, 5380), (1100, 5440), (1350, 5657), (1420, 5900), (1290, 6230), (1040, 6580), (750, 6400), (640, 6200)]),
  (1, [(-880, 2456), (860, 2451), (964, 2931), (919, 3603), (305, 3575), (-313, 3826), (-700, 3030), (-830, 2800)]), (1, [(-850, 1780), (-277, 1780), (-277, 2030), (-850, 2030)]), (1, [(860, 1890), (1205, 1890), (1205, 2230), (860, 2230)]),
  (2, [(600, 3590), (1003, 3602), (952, 4430), (550, 4330)]), (2, [(255, 4300), (483, 4311), (867, 4406), (822, 4960), (285, 4960)])]

rate = {}
for r in json.load(open(sys.argv[1])) if len(sys.argv) > 1 else []:                                     # oldest first: the last one stays
    v = float(r.get('systemrating', 0))
    if v > 0 and r.get('the_geom'):
        for c in r['the_geom']['coordinates']: rate[json.dumps(c)] = v
lines = [sg.LineString(wll(json.loads(k))) for k in rate]; vals = list(rate.values()); tree = shapely.STRtree(lines)
px = lambda p: [((x - X0) / S - .5, (z - Z0) / S - .5) for x, z in p]
good = Image.new('L', (W, D), 0); dg = ImageDraw.Draw(good); way = Image.new('L', (W, D), 0); dy = ImageDraw.Draw(way); setts = np.full((D, W), -99.0); used = set(); hit = 0; tried = 0
for e in R['E']:
    if e[3] == 3: continue
    a, b, name = N[e[0]], N[e[1]], R['names'][e[2]]; q = [(a[0], a[1])]; x, z = q[0]
    for i in range(0, len(e[18]), 2): x += e[18][i] / 10; z += e[18][i + 1] / 10; q.append((x, z))
    q.append((b[0], b[1])); l = sg.LineString(q); m = l.interpolate(.5, normalized=True)
    if not (X0 < m.x < X0 + W * S and Z0 < m.y < Z0 + D * S) or l.length < 1: continue
    wl, wr = e[5] / 100, e[6] / 100; tried += 1; p, r_ = l.interpolate(.45, normalized=True), l.interpolate(.55, normalized=True); u = np.array([r_.x - p.x, r_.y - p.y]); u /= np.hypot(*u) or 1; best = None
    for k in tree.query(m.buffer(14)):
        L = lines[k]; d = L.distance(m); s = L.project(m); f, g = L.interpolate(max(0, s - 3)), L.interpolate(min(L.length, s + 3)); w = np.array([g.x - f.x, g.y - f.y]); w /= np.hypot(*w) or 1
        if d < 14 and abs(u @ w) > .94 and (best is None or d < best[0]): best = (d, vals[k])
    hit += best is not None; dg.line(px(q), fill=int(round((best[1] if best else 7.5) * 25)), width=int(math.ceil((wl + wr + 6) / S))); dy.line(px(q), fill=1 + int(round((math.atan2(u[1], u[0]) % math.pi) / math.pi * 64)) % 64, width=2)
    c = BLOCK.get(name)
    k = ST.nearest(m); said = SAID[k][2] if m.distance(ST.geometries[k]) < 2 else None
    if said or said is None and c and c[0] <= m.x <= c[1] and c[2] <= m.y <= c[3]:
        used.add(name); t = shapely.ops.substring(l, e[11] / 100, max(e[11] / 100 + 1, l.length - e[12] / 100)); hw = max(wl, wr) + 1.0; x0, z0, x1, z1 = t.bounds
        for j in range(int((z0 - 30 - Z0) / S), int((z1 + 30 - Z0) / S) + 1):
            for i in range(int((x0 - 30 - X0) / S), int((x1 + 30 - X0) / S) + 1):
                if 0 <= i < W and 0 <= j < D: setts[j, i] = max(setts[j, i], hw - t.distance(sg.Point(X0 + (i + .5) * S, Z0 + (j + .5) * S)))
g = np.array(good).astype(int); y = np.array(way).astype(int)
for _ in range(14):
    n = np.max([np.roll(y, s, a) for s, a in ((1, 0), (-1, 0), (1, 1), (-1, 1))], 0); y = np.where(y == 0, n, y)
for _ in range(12):                                                         # what lies between takes after its neighbours
    n = np.max([np.roll(g, s, a) for s, a in ((1, 0), (-1, 0), (1, 1), (-1, 1))], 0); g = np.where(g == 0, n, g)
g[g == 0] = 188
walk = Image.new('L', (W, D), 0); dw = ImageDraw.Draw(walk)
for k, p in WALK: dw.polygon(px(p), fill=k * 64)
out = np.dstack([np.clip(128 + setts * 8, 0, 255), g, np.array(walk) + np.maximum(y - 1, 0)]).astype(np.uint8)
if len(sys.argv) < 2: old = np.array(Image.open(os.path.join(G, 'tex', 'paving.png')).convert('RGB')); print('dots of granite block before', int((old[..., 0] > 112).sum()), 'now', int((out[..., 0] > 112).sum())); out[..., 1] = old[..., 1]; out[..., 2] = np.array(walk) + (old[..., 2] & 63)
# the FDR Drive isn't in the City's table (it is the State's): dark, well kept asphalt on every photograph of 2024
drive = Image.fromarray(out[..., 1]); dd = ImageDraw.Draw(drive)
for e in R['E']:
    if R['names'][e[2]] != 'FDR Drive' or e[3] == 3: continue
    x, z = N[e[0]][:2]; q = [(x, z)]
    for i in range(0, len(e[18]), 2): x += e[18][i] / 10; z += e[18][i + 1] / 10; q.append((x, z))
    dd.line(px(q + [tuple(N[e[1]][:2])]), fill=245, width=int(math.ceil((e[5] + e[6]) / 100 + 6) / S))
out[..., 1] = np.array(drive)
# the road out of the Holland Tunnel is asphalt between two streets of granite block, whose edge would reach over it (its line and width: STRIP in js/city/worker.js)
rot = sg.LineString([(338, 4292), (351, 4299.3), (361.5, 4307), (368.5, 4314.6), (374, 4323.3), (380.2, 4336), (383.3, 4350), (384, 4361), (383, 4369), (380.6, 4378), (375.8, 4387.7), (369, 4396.7), (358, 4406)])
for j in range(int((4270 - Z0) / S), int((4430 - Z0) / S)):
    for i in range(int((320 - X0) / S), int((410 - X0) / S)): out[j, i, 0] = min(out[j, i, 0], np.clip(128 + (rot.distance(sg.Point(X0 + (i + .5) * S, Z0 + (j + .5) * S)) - 8.6) * 8, 0, 255))
Image.fromarray(out).save(os.path.join(G, 'tex', 'paving.png'), optimize=True)
print('blocks', tried, 'with a rating of their own', hit, '| Belgian block, not found:', sorted(set(BLOCK) - used), '|', os.path.getsize(os.path.join(G, 'tex', 'paving.png')) // 1024, 'KB')
