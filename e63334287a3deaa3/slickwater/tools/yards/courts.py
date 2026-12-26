"""The city's real ball courts: assets/yards/courts.json, for js/city/yards.js.

    mkdir <folder>; curl -G 'https://data.cityofnewyork.us/resource/qnem-b8re.json' --data-urlencode '$limit=20000' --data-urlencode "$where=borough='M'" -o <folder>/ath.json
    python3 -B tools/yards/courts.py <folder>        (numpy, shapely, pyproj, rasterio, pillow; about ten minutes, colors are kept in <folder>)

Where each lies, how long and wide, and what is played on it: NYC Parks, Athletic Facilities (NYC Open Data, public domain). What it is painted: read off New York State's
aerial photograph of 2024, or the flights before it where that one has shade or trees (tools/photos/air.py), the court itself and the ground round it, as one of a few paints. Looked at only: no picture goes into the repo.
South of 59th Street every basketball, tennis and volleyball court was looked at one by one in the same pictures (courts-seen.json: its paint, its key's, how much is in that color, what
lies round it, the side a single basket stands on, a correction in metres; and the courts that are gone: East River Park is being rebuilt, others lie under turf or a new house).
    { "tx_tz": [[what, x, z, yaw, length, width, paint, key, how, around, baskets] ...] }   what: b basketball h handball t tennis v volleyball; x z in metres; yaw: the way its length runs;
    paints: 0 bare asphalt, 1 green, 2 blue, 3 red, 4 orange, 5 yellow, 6 light gray, 7 purple, 8 sand, 9 light blue, 10 teal, -1 not to be seen from the air (the game picks);
    how: 0 no colored key, 2 the lane, 4 all inside the arc; baskets: 2, or 1: only at the end the yaw points away from. A handball court's yaw points from its wall to the players.
"""
import json, math, os, sys, colorsys; H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../..'); sys.path[:0] = [os.path.join(R, 'tools/city'), os.path.join(R, 'tools/photos')]
import numpy as np, shapely, air
from common import wll
from shapely.geometry import shape, Polygon
D = sys.argv[1]; KIND = {'BKB': 'b', 'HDB': 'h', 'TNS': 't', 'VLB': 'v'}; L = []
for r in json.load(open(D + '/ath.json')):
    k = KIND.get(r.get('primary_sport')); g = r.get('multipolygon') or r.get('the_geom')
    if not k or not g or r.get('featurestatus') != 'Active' or r.get('surface_type') == 'Sand': continue
    P = shapely.transform(shape(g), lambda a: np.column_stack(wll(a[:, 0], a[:, 1]))); q = list(P.minimum_rotated_rectangle.exterior.coords)[:4]
    a, b = math.dist(q[0], q[1]), math.dist(q[1], q[2]); i = 0 if a >= b else 1; dx, dz = q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]
    L.append([k, sum(p[0] for p in q) / 4, sum(p[1] for p in q) / 4, math.atan2(dx, dz), max(a, b), min(a, b), P])
# a handball court: its wall is where another one stands back to back with it, else at the end further from the other courts of its group
for c in L:
    if c[0] != 'h': continue
    e = [(c[1] + s * math.sin(c[3]) * c[4] / 2, c[2] + s * math.cos(c[3]) * c[4] / 2) for s in (1, -1)]; best = None
    for o in L:
        if o is c or o[0] != 'h' or abs(math.sin(o[3] - c[3])) > .2: continue
        f = [(o[1] + s * math.sin(o[3]) * o[4] / 2, o[2] + s * math.cos(o[3]) * o[4] / 2) for s in (1, -1)]; d = [min(math.dist(p, q) for q in f) for p in e]
        if min(d) < 2.5 and (best is None or min(d) < best[0]): best = (min(d), d[0] < d[1])
    if best is None:
        near = [o for o in L if o is not c and math.hypot(o[1] - c[1], o[2] - c[2]) < 60]; m = (np.mean([o[1] for o in near]), np.mean([o[2] for o in near])) if near else (c[1], c[2]); best = (9, math.dist(e[0], m) > math.dist(e[1], m))
    if best[1]: c[3] += math.pi        # (from the wall to the players)
def paint(H, h, w):       # the color most of the sunlit ground has; None: nothing to be seen (shade, trees)
    if H.shape[0] < 25: return None
    hue, sat, val = H.T; ok = val > .44
    leaf = (hue > 55) & (hue < 150) & (val < .56) & (sat > .16); ok &= ~leaf          # (crowns are dark olive, painted green is brighter and bluer)
    if ok.sum() < max(20, .12 * len(H)): return None
    hue, sat, val = hue[ok], sat[ok], val[ok]; k = np.where(sat < .15, np.where(val > .74, 6, 0), np.select([(hue < 20) | (hue > 335), hue < 38, hue < 70, hue < 178, hue < 262], [3, 4, 5, 1, 2], 7))
    k[(k == 5) & (sat < .3)] = 6; k[(k == 4) & (sat < .27)] = 0; k[(k == 2) & (sat < .2)] = 0          # (pale concrete is yellowish, asphalt bluish)
    n = np.bincount(k, minlength=8); return int(n.argmax()), int(ok.sum())
def colors(c):
    x, z, r = c[1], c[2], max(c[4], c[5]) / 2 + 3; A, B = [], []
    for f in ('ny_2024', 'nj_2023', 'ny_2022', 'ny_2021'):
        try: p = np.asarray(air.picture(air.AIR[f], x - r, z - r, x + r, z + r))[..., :3] / 255.
        except Exception: continue
        if not p.any(): continue
        h, w = p.shape[:2]; j, i = np.mgrid[:h, :w]; X = (i + .5) / w * 2 * r - r; Z = (j + .5) / h * 2 * r - r; u = X * math.sin(c[3]) + Z * math.cos(c[3]); v = X * math.cos(c[3]) - Z * math.sin(c[3])
        mx, mn = p.max(-1), p.min(-1); d = np.maximum(mx - mn, 1e-6); R, G, E = p[..., 0], p[..., 1], p[..., 2]
        H = np.stack([np.where(mx == R, (G - E) / d % 6, np.where(mx == G, (E - R) / d + 2, (R - G) / d + 4)) * 60, d / np.maximum(mx, 1e-6), mx], -1)
        inn = (abs(u) < c[4] / 2 - .7) & (abs(v) < c[5] / 2 - .7); out = ((abs(u) > c[4] / 2 + .4) | (abs(v) > c[5] / 2 + .4)) & (abs(u) < c[4] / 2 + 2) & (abs(v) < c[5] / 2 + 2)
        for q, m in ((A, inn), (B, out)):
            t = paint(H[m], h, w)
            if t and f in ('ny_2024', 'nj_2023', 'ny_2022'): q.append(t)        # (courts are repainted: the newest flight that sees one counts, 2021 only when no other does)
            elif t and not q: q.append(t)
        if A and B: break
    return (A[0][0] if A else -1, B[0][0] if B else -1)
f = D + '/colors.json'; CO = json.load(open(f)) if os.path.exists(f) else {}; LOW = [c for c in L if c[2] > -900]; todo = [c for c in L if '%.0f,%.0f' % (c[1], c[2]) not in CO]
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(6) as ex:
    for c, p in zip(todo, ex.map(colors, todo)): CO['%.0f,%.0f' % (c[1], c[2])] = p
json.dump(CO, open(f, 'w')); out = {}; import collections; tally = collections.Counter()
EYE = json.load(open(H + '/courts-seen.json')); mine = lambda D, x, z: next((v for k, v in D.items() if math.hypot(float(k.split(',')[0]) - x, float(k.split(',')[1]) - z) < 1.1), None); WAY = {'n': (0, -1), 's': (0, 1), 'e': (1, 0), 'w': (-1, 0)}
for c in L:
    key = '%.0f,%.0f' % (c[1], c[2]); p = CO.get(key) or [-1, -1]; k, x, z, yaw, l, w = c[:6]; e = mine(EYE['seen'], x, z); n = 1 if k == 'b' and l < 17.2 else 2
    if mine({g: 1 for g in EYE['gone']}, x, z): continue
    if e:
        p = [e[0], e[1], e[2], e[3]]; x += e[5] if len(e) > 5 else 0; z += e[6] if len(e) > 6 else 0; yaw = e[7] if len(e) > 7 else yaw
        if e[4] == 'f': n = 2
        elif e[4] in WAY and l < 17.2:       # its basket stands on that side: the length runs away from it
            d = WAY[e[4]]; i = max(range(4), key=lambda i: math.sin(yaw + i * math.pi / 2) * d[0] + math.cos(yaw + i * math.pi / 2) * d[1]); yaw += i * math.pi / 2 + math.pi; l, w = (w, l) if i % 2 else (l, w)
    else: p = [p[0], -1, -1, p[1]]
    tally[k, p[0]] += 1; yaw = (yaw + math.pi) % (2 * math.pi) - math.pi
    out.setdefault('%d_%d' % (x // 256, z // 256), []).append([k, round(x, 1), round(z, 1), round(yaw, 3), round(l, 1), round(w, 1), *p, n])
SCH = json.load(open(H + '/schools.json')); num = lambda c: [c[0], c[1], c[2], round(math.radians(c[3]), 3)] + c[4:]
for c in SCH['courts']: out.setdefault('%d_%d' % (c[1] // 256, c[2] // 256), []).append(num(c))          # (school yards' own courts, which the Parks' list doesn't have)
json.dump({y[0]: y[1:] for y in SCH['yards']}, open(R + '/assets/yards/schools.json', 'w'), separators=(',', ':'))
json.dump(out, open(R + '/assets/yards/courts.json', 'w'), separators=(',', ':')); print(len(L), 'courts,', len(LOW), 'below 59th;', tally.most_common(24))
