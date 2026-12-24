#!/usr/bin/env python3
"""Which painted islands of js/city/flat.js are yellow: those that part two directions. Run after lanes.py has moved the lanes, as often as you like.

    python3 tools/streets/yellow.py

Looks from each white one to both sides, across its stripes' street: where the nearest lane on either side has it on its left hand, less than 9 m
away, it lies between two directions and is painted yellow (2). All the others, and those of kind 0 and 4, stay as flat.py made them.
"""
import collections, json, math, os, re
import numpy as np, shapely, shapely.geometry as sg
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../'); R = json.load(open(B + 'assets/city/roads.json')); N = np.array(R['N']).reshape(-1, 4) / 10
MOVED = {r[0]: r for r in json.load(open(B + 'assets/streets/paint.json'))['R']}; G, E = [], []
for i, e in enumerate(R['E']):
    if e[3] not in (0, 1) or len(e[18]) % 2: continue
    p = [N[e[0]][:2]]; c = np.round(p[0] * 10)
    for k in range(0, len(e[18]), 2): c = c + e[18][k:k + 2]; p.append(c / 10)
    p.append(N[e[1]][:2]); g = sg.LineString(p); m = MOVED.get(i)
    if g.length > 1: G.append(g); E.append(([v / 100 for v in (m[3] if m else e[16])], [v / 100 for v in (m[4] if m else e[17])], R['names'][e[2]]))
T = shapely.STRtree(G)
def lanes(q, ax):       # the lanes beside q that run about along ax: [how far to the left of ax, the way they drive along it]
    o = []
    for i in T.query(q.buffer(30)):
        g = G[i]; s = g.project(q)
        if s < .3 or s > g.length - .3: continue
        a, b, m = g.interpolate(max(0, s - .5)), g.interpolate(min(g.length, s + .5)), g.interpolate(s); d = np.array([b.x - a.x, b.y - a.y]); d /= np.hypot(*d) or 1; w = d @ ax
        if abs(w) < .85: continue
        left = np.array([ax[1], -ax[0]]); base = np.array([m.x - q.x, m.y - q.y]) @ left
        for L, way in ((E[i][0], 1), (E[i][1], -1)):
            for v in L: o.append((base - v * (1 if w > 0 else -1), way * (1 if w > 0 else -1), E[i][2]))      # (v: to the right of the street's own direction)
    return o
t = open(B + 'js/city/flat.js').read(); n = collections.Counter(); by = collections.Counter()
def tile(m):
    tx, tz = int(m[1]), int(m[2]); v = [int(x) for x in m[3].split(',')]
    for i in range(0, len(v), 4):
        if v[i + 3] not in (1, 3): continue
        q = sg.Point(tx * 256 + v[i] / 10, tz * 256 + v[i + 1] / 10); a = math.radians(v[i + 2] - 45); L = lanes(q, np.array([math.cos(a), math.sin(a)])); n['seen'] += 1
        l = min((x for x in L if x[0] > 0), default=None); r = max((x for x in L if x[0] <= 0), default=None)
        if l and r and l[0] < 9 and r[0] > -9 and l[1] == -1 and r[1] == 1: v[i + 3] = 2; n['yellow'] += 1; by[l[2]] += 1
    return "'%s_%s': [%s]" % (tx, tz, ', '.join(map(str, v)))
t = re.sub(r"'(-?\d+)_(-?\d+)': \[([^\]]*)\]", tile, t); open(B + 'js/city/flat.js', 'w').write(t); print(dict(n), by.most_common(30))
