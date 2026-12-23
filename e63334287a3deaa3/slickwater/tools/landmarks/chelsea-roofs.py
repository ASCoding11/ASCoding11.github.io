"""What stands on the roofs of the big buildings made by hand between 14th and 34th Street and in SoHo and has no place in our models: lift houses, penthouses, set-back floors, as the
laser scan of 2017 measured them (the City's houses in assets/city have it all). Writes js/city/landmarks/chelsearoofs.js; js/city/landmarks/chelsea-roofs.js builds it.
  OUT=/tmp/heights Q=low node tests/play.js tools/landmarks/heights.js        (with chelsearoofs.js emptied first: NONE=1 python3 -B tools/landmarks/chelsea-roofs.py -)
  python3 -B tools/landmarks/chelsea-roofs.py /tmp/heights"""
import sys, os, re, json, gzip, collections, numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H]; J = H + '/../../js/city/landmarks/'; OUT = J + 'chelsearoofs.js'
HEAD = "// made by tools/landmarks/chelsea-roofs.py: what stands on the roofs of the big hand-made ones, from the laser scan of 2017. { landmark: [[top, outline, foot] ...] }\nRP.Villages.ROOFS = {\n"
if os.environ.get('NONE'): open(OUT, 'w').write(HEAD + '};\n'); sys.exit()
from tile import bld
from scipy.spatial import cKDTree
# newer than the scan, rebuilt since, or their own tops are better than flat boxes
NOT = set('masons71 parkNorth60 maritimeHotel boards156 east17_33 pennLot madison1 madison11 xi west18_515 penn2 greySteps14 redCorner14 garden iac dream zaha baruch pier57 chelseaPiers chelseaPiersNorth sixthLace east30_15 splinters spreadTower bronzeCrown toyTower bandHotel seminary seminaryWest mall33 farley market londonTerrace conEd zeckendorf appellate armory nyLife metLife flatiron empireState cubes14'.split())
X0, Z0, W, D = -1500, -1300, 4400, 8500; raw = np.frombuffer(gzip.open(sys.argv[1] + '.bin').read(), np.uint16); LT = raw[:W * D].reshape(D, W) / 50.; LN = json.load(open(sys.argv[1] + '.json'))
mine = set(re.findall(r"'(\w+)'", ''.join(open(J + f).read() for f in os.listdir(J) if re.match(r'(chelsea|soho).*\.js$', f) and not re.match(r'chelsearoofs|sohofronts|sohorows|chelsea(rows|lofts|houses)\.js', f))))
cuts = [(*c[:2], c[2] if len(c) > 2 else 2, i) for i, o in enumerate(LN) for c in o[3]]; CT = cKDTree([c[:2] for c in cuts]); out = collections.defaultdict(list); seen = 0
tidy = lambda g, e: g.buffer(.06, join_style=2).buffer(-e - .06, join_style=2).buffer(e, join_style=2).simplify(.5)
for d, c, Wl, Y, roofs, bi, bh, k in bld(100, 2500, 2300):
    if not (-1400 < c[0] < 1100 and 870 < c[1] < 4430): continue
    h = [cuts[q][3] for q in CT.query_ball_point(c, 60) if np.hypot(cuts[q][0] - c[0], cuts[q][1] - c[1]) < cuts[q][2]]
    if not h: continue
    n = LN[h[0]][0]
    if n not in mine or n in NOT or re.match(r'(lofts|oldRows|soho|rows)\d', n): continue
    seen += 1; got = []
    for y, p in roofs:
        if len(p) < 3: continue
        g = sg.Polygon(p).buffer(0); y = float(y)
        if g.area < 1: continue
        a, b, c_, e = g.bounds; xs, zs = np.meshgrid(np.arange(np.floor(a) + .5, c_ + 1), np.arange(np.floor(b) + .5, e + 1)); m = shapely.contains_xy(g, xs, zs)
        if not m.any(): continue
        o = LT[(zs[m] - Z0).astype(int), (xs[m] - X0).astype(int)]; u = float(np.median(o))
        if u > 6 and 2.4 < y - u < 26 and np.mean(y - o > 1.8) > .8: got.append((y, u, g))
    lv = []
    for t in sorted(got, key=lambda t: (round(t[1] / 1.5), t[0])):
        if lv and abs(lv[-1][0][1] - t[1]) < 1.6 and t[0] - lv[-1][0][0] < 2: lv[-1].append(t)
        else: lv.append([t])
    for i, l in enumerate(lv):   # (a lower one goes on under a higher one that stands on it)
        for q in getattr(z := tidy(shapely.union_all([t[2] for t in l]), .8), 'geoms', [z]):
            if q.area < 14 or len(q.exterior.coords) > 24: continue
            w = [(t[0], t[1], t[2].intersection(q).area) for t in l]; s = sum(t[2] for t in w)
            if s < 5: continue
            P = [round(float(v), 1) for p in list(sg.polygon.orient(q, 1).exterior.coords)[:-1] for v in p]; out[n].append([round(sum(t[0] * t[2] for t in w) / s, 1), P, round(min(t[1] for t in w), 1)])
for n in out: out[n] = sorted(out[n], key=lambda t: -sg.Polygon(np.array(t[1]).reshape(-1, 2)).area * (t[0] - t[2]))[:9]
open(OUT, 'w').write(HEAD + ',\n'.join('  %s: %s' % (n, json.dumps(v, separators=(',', ':'))) for n, v in sorted(out.items())) + '\n};\n'); print(seen, 'houses looked at;', len(out), 'landmarks get', sum(map(len, out.values())), 'parts;', os.path.getsize(OUT), 'bytes')
