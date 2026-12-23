"""Outlines and street fronts of the bigger buildings between 14th and 42nd Street on the East Side -> js/city/landmarks/eastsidedata.js (drawn by eastside.js, which has
one line for each: skin, colour, foot, top, balconies).

    python3 -B tools/landmarks/eastside/build.py <db.pkl> <edges.shops.json> [least height x area]

db.pkl: every building of the quarter: our tiles joined to the City's lots (MapPLUTO, 64uk-42ks) and footprints (5zhs-2jue) by place; edges.shops.json: what the game's
own shops.bin has on each of its fronts. D.<id> = { c: the point to cut at, f: floors in the City's record, y: year, a: address, t: [[from, to, outline, holes] ...], s: [[side, x, z, metres,
the lobby's middle from the left end or -1, its width, 1 if it has shops] ...] }"""
import collections, json, os, pickle, re, sys
import numpy as np, shapely
from shapely.geometry import Polygon
from shapely.ops import unary_union
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..')]
from tiers import snapper, clean
from sect import rings
SKIP = {'es41e325', 'es23e143', 'esGramercypark45', 'esGramercypark44', 'esLexington1', 'es23e135'}   # somebody else's under another name (essex41, steppedHotel, parkNorth45, parkNorth44, lexFirst, collegeHotel)
ORD = {'1': 'First', '2': 'Second', '3': 'Third'}
def name(a):
    a = a.lower().replace('avenue', 'av').replace('street', 'st'); m = re.match(r'([\d-]+)\s+(east|west|e)\s+(\d+)', a)
    if m: return 'es%se%s' % (m[3], re.sub(r'\D.*', '', m[1]))
    m = re.match(r'([\d-]*)\s*(1|2|3|first|second|third|2nd|3rd)\s*(?:st|nd|rd)? av', a)
    if m: return 'es%s%s' % ({'2nd': 'Second', '3rd': 'Third'}.get(m[2], ORD.get(m[2], m[2].title())), re.sub(r'\D.*', '', m[1]))
    m = re.match(r'(\d*)\D*?([a-z]+)', a); n = re.sub(r'[^a-z]', '', re.sub(r'\b(av|place|pl|st|north|south)\b', '', a)); return 'es%s%s' % (n.title() or 'X', re.sub(r'\D.*', '', a))
def tiers(P, tol, step, mn, same):
    lv = sorted({round(y, 1) for y, _ in P}); last = 0; secs = []
    for y in lv:
        if y - last < step and last and y != lv[-1]: continue
        u = unary_union([p.buffer(.15) for h, p in P if h > last + min(step * .5, (y - last) * .5)]).buffer(-.15)
        if u.area < mn: break
        if secs and abs(secs[-1][2].area - u.area) < same * u.area: secs[-1][1] = y
        else: secs.append([last, y, u])
        last = y
    gs = [(a, b, u.buffer(tol * .6, join_style=2).buffer(-tol * 1.2, join_style=2).buffer(tol * .6, join_style=2).simplify(tol * .6)) for a, b, u in secs]
    rr = [(a, b, q) for a, b, u in gs for q in rings(u) if q.area > mn]
    if not rr: return []
    xs = [p[0] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]; zs = [p[1] for _, _, q in rr for r in [q.exterior] + list(q.interiors) for p in r.coords]
    sx, sz = snapper(xs, .9), snapper(zs, .9); f = lambda r: [round(v, 1) for p in clean([(sx(a), sz(b)) for a, b in list(r.coords)[:-1]]) for v in p]; out = []
    for a, b, q in rr:
        e = f(q.exterior); h = [w for w in (f(i) for i in q.interiors if Polygon(i).area > 12) if len(w) >= 6]
        if len(e) >= 6: out.append([a, b, e] + ([h] if h else []))
    return out
# smaller ones that have a face: churches, libraries, firehouses, a school ... (where they stand)
PICK = [(1307.7, 1404.2), (1354, 1144.1), (1104.1, 1244.7), (1178.7, 1136), (1326.7, 1785.4), (1363.5, 1304.2), (1351.7, 427.3), (1154.3, 1807.1), (1131.4, 916.9), (1549.3, 2009.9), (1395.4, 2396.6), (863.3, 592.5), (858.3, 600.9), (1273, 1729.3), (1255.5, 1728.2), (1270.2, 1298.2), (1155.9, 2192.2), (1398.4, 1973.7), (1116.7, 1335.8),
        (1233.2, 2271.4), (1250, 1263.8), (1118.8, 497.9), (1125.2, 502.2), (1093.4, 420.7), (1281.5, 1094.8), (1296.7, 1103.5), (1257.6, 1010.2), (1077.6, 2185.2), (1081.5, 2191.8)]
def wanted(r):
    v = r['H'] * r['A']; c = r['cls'][:1]
    return v >= least or any(abs(r['x'] - x) < .2 and abs(r['z'] - z) < .2 for x, z in PICK) or v >= 8000 and c not in ('M', 'Y', 'P', 'J') and (r['yr'] >= 1918 or c and c in 'OHIWDR' and r['H'] > 24)
db = pickle.load(open(sys.argv[1], 'rb')); sh = json.load(open(sys.argv[2])); least = float(sys.argv[3]) if len(sys.argv) > 3 else 22000
used = collections.Counter(); out = []; names = {}
for r, S in sorted(zip(db, sh), key=lambda a: (a[0]['H'] * a[0]['A'] < least, a[0]['z'], a[0]['x'])):
    if r['by'] and not r['by'].startswith('es') or not wanted(r): continue
    i = name(r['addr'] or 'x %d' % r['x']); used[i] += 1; i += '' if used[i] == 1 else 'abcdefghij'[used[i] - 1]
    if i in SKIP: continue
    if i == 'es38e9': r['P'] = [(h, p.difference(shapely.box(660, 480, 690, 518))) for h, p in r['P']]   # (its wing on 39th Street gave way to the hotel of 2018)
    T = tiers(r['P'], 1.2, 5 if r['yr'] < 1945 else 6, 30, .04)
    if not T: continue
    sides = []
    for e, s in zip(r['E'], S):
        dx, dz = e[2] - e[0], e[3] - e[1]; l = (dx * dx + dz * dz) ** .5
        if min(abs(dx), abs(dz)) > .06 * l + .3: continue
        f = ('s' if dx > 0 else 'n') if abs(dx) > abs(dz) else ('e' if dz < 0 else 'w'); x, z = (e[0] + e[2]) / 2, (e[1] + e[3]) / 2; lob = [-1, 0]
        if s and abs(s['L'] - l) < 2.5:
            n = sum(int(c.split(':')[1]) for c in s['s']); at = 0
            for c in s['s']:
                k, w = c.split(':')
                if k == 'lobby' and lob[0] < 0: lob = [round((at + int(w) / 2) * s['L'] / n, 1), round(min(6.2, max(3, int(w) * s['L'] / n)), 1)]
                at += int(w)
            real = any(c.split(':')[0] not in ('none', 'lobby', 'door') for c in s['s']); sides.append([f, round(s['x'], 1), round(s['z'], 1), round(s['L'], 1), *lob, 1 if real else 0])
        else: sides.append([f, round(x, 1), round(z, 1), round(l, 1), -1, 0, 0])
    # the walls of the foot are put where the tier's own outline has them
    P = T[0][2]
    for s in sides:
        h = 0 if s[0] in 'ew' else 1; best = 1.4
        for j in range(h, len(P), 2):
            if abs(P[j] - P[(j + 2) % len(P)]) < .6 and abs(P[j] - s[1 + h]) < best: best = abs(P[j] - s[1 + h]); v = P[j]
        if best < 1.4: s[1 + h] = v
    sides.sort(key=lambda s: -s[3]); names[i] = r
    out.append('  D.%s = %s;' % (i, json.dumps(dict(c=[r['x'], r['z']], f=r['fl'], y=r['yr'], a=r['addr'].title(), t=T, s=sides[:8]), separators=(',', ':')).replace('.0,', ',').replace('.0]', ']').replace('.0}', '}')))
js = "/* Outlines, floors and street fronts of the East Side's bigger buildings, 14th to 42nd Street: made by tools/landmarks/eastside/build.py from the City's 3D model and lots. Don't edit. */\n(function () {\n  'use strict'; var D = RP.EastData = {};\n" + '\n'.join(out) + '\n})();\n'
open(os.path.join(H, '..', '..', '..', 'js/city/landmarks/eastsidedata.js'), 'w').write(js); print(len(out), 'buildings', len(js) // 1024, 'KB')
json.dump({i: [r['x'], r['z'], r['H'], r['A'], r['addr'], r['yr'], r['fl'], r['cls'], r['form'], r['mat']] for i, r in names.items()}, open('/tmp/es_names.json', 'w'))
