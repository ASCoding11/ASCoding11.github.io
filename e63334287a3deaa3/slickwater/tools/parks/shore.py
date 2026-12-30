"""Railings along the water where no park has laid one: python3 tools/parks/shore.py  ->  assets/parks/shore<n>.json (lines only, no ground) and their rows in index.json.
Run it after bake.py. Left out: where boats and helicopters come alongside, ship berths, and stretches shorter than 6 m."""
import json, math, glob, os, shapely.geometry as sg, shapely.ops as so
A = 'assets/parks/'; I = {k: v for k, v in json.load(open(A + 'index.json')).items() if not k.startswith('shore')}
for f in glob.glob(A + 'shore*.json'): os.remove(f)
OUT = [[1000, 6515, 1245, 6700], [1236, 6372, 1425, 6520], [1380, 6105, 1530, 6205], [1975, 1600, 2170, 1716],      # the ferry slips, the heliport, the ferry landing at Wall Street, the marina at 23rd Street
       [2280, 1975, 2350, 2045]]
AREA = [[1000, 1000, 3400, 6700]]
have = []
for k in I:
    J = json.load(open(A + k + '.json')); b = J['b']
    for l in J['l']:
        if l[0] in ('rail', 'fence', 'iron', 'link') and l[1] > 90:
            p = [(l[4][i] / 100 + b[0], l[4][i + 1] / 100 + b[1]) for i in range(0, len(l[4]), 2)]
            if len(p) > 1: have.append(sg.LineString(p))
# (Pier 15 lays its own)
have = so.unary_union(have).buffer(4).union(sg.Polygon([(1473, 5880), (1483, 5853), (1636, 5910), (1625, 5940)]).buffer(-1))
LAND = so.unary_union([sg.Polygon(list(zip(q[0][::2], q[0][1::2])), [list(zip(h[::2], h[1::2])) for h in q[1:]]).buffer(0.05) for q in json.load(open('tools/parks/land.json'))])
line = LAND.simplify(0.9).buffer(-0.9, join_style='mitre').boundary.intersection(so.unary_union([sg.box(*a) for a in AREA])).difference(have)
for q in OUT: line = line.difference(sg.box(*q))
def seam(a, b):     # the land's file ends inland too, along the edges of its tiles of 256 m: not a shore
    return any(abs((a[i] + 1.3) % 256 - 1.3) < 1.25 and abs((b[i] + 1.3) % 256 - 1.3) < 1.25 for i in (0, 1)) and math.dist(a, b) > 2
line = so.linemerge([sg.LineString(e) for l in getattr(line, 'geoms', [line]) for e in zip(l.coords, l.coords[1:]) if not seam(*e)])
CELL = 256; N = {}
for l in getattr(line, 'geoms', [line]):
    if l.length < 6: continue
    n = max(1, round(l.length / 24)); c = [l.interpolate(i / n, normalized=True) for i in range(n + 1)]
    m = l.interpolate(0.5, normalized=True)
    for i in range(n):
        s = so.substring(l, i / n, (i + 1) / n, normalized=True); q = s.interpolate(0.5, normalized=True)
        N.setdefault((math.floor(q.x / CELL), math.floor(q.y / CELL)), []).append(s)
tot = 0
for j, (t, L) in enumerate(sorted(N.items())):
    u = so.linemerge(L) if len(L) > 1 else L[0]; x0, z0, x1, z1 = u.bounds; b = [math.floor(x0) - 2, math.floor(z0) - 2, math.ceil(x1) + 2, math.ceil(z1) + 2]; k = f'shore{j}'; tot += u.length
    J = {'b': b, 'g': [], 'l': [['rail', 110, 0, 0, [round((v - b[i & 1]) * 100) for i, v in enumerate(v for c in g.coords for v in c)]] for g in getattr(u, 'geoms', [u]) if g.length > 3], 't': [], 'e': [], 'p': {}, 's': [], 'n': [], 'r': [], 'f': [], 'h': []}
    json.dump(J, open(A + k + '.json', 'w'), separators=(',', ':')); I[k] = b + [[], []]; print(k, b, round(u.length), 'm')
json.dump(I, open(A + 'index.json', 'w'), separators=(',', ':')); print(round(tot), 'm of railing')
