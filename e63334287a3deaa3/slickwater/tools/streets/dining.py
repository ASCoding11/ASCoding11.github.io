"""assets/streets/dining.json: where restaurants may put tables out, on the sidewalk or in the parking lane.
  python3 dining.py <folder>      (numpy, shapely, pyproj; the folder of paint.py, with kinds.bin in it; run it after paint.py)
From NYC Open Data, fpeh-f7ci (Dining Out NYC Locations): only the place, the street of its address and which kind. No restaurant's name is taken.
{ v: 1, P: [x, z, yaw, k, w, n, ...] } six numbers a place:
  k 0 on the sidewalk: x z on the building line; k 1 in the parking lane: x z on the curb. dm. yaw: from the building to the street, degrees. w: sidewalk, dm. n: length to fill, dm
Left out: no such street near by, too narrow a sidewalk, and in the road wherever the curb lane is for buses, bicycles or driving in our game."""
import collections, json, os, re, sys, urllib.parse, urllib.request
import numpy as np, shapely, shapely.geometry as sg
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'city')); G = os.path.join(H, '..', '..', 'assets')
from common import wll
D = sys.argv[1]; F = os.path.join(D, 'dine.json')
if not os.path.exists(F):
    q = urllib.request.Request('https://data.cityofnewyork.us/resource/fpeh-f7ci.json?' + urllib.parse.urlencode({'$limit': 20000, 'borough': 'Manhattan', '$select': 'street,license_type,license_status,latitude,longitude'}), headers={'User-Agent': 'street-model-research/1.0'})
    open(F, 'wb').write(urllib.request.urlopen(q, timeout=120).read())
KI = json.load(open(os.path.join(D, 'kinds.json'))); KM = np.memmap(os.path.join(D, 'kinds.bin'), np.uint8, 'r').reshape(-1, 512, 512)
def ground(x, z): t = KI.get('%d_%d' % (x // 256, z // 256)); return 255 if t is None else int(KM[t, int(z % 256 * 2), int(x % 256 * 2)])
def norm(s):
    s = re.sub(r'\s+', ' ', s.upper().strip())
    for i, w in enumerate(('FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH', 'TENTH')): s = re.sub(r'\b%s AV' % w, '%d AV' % (i + 1), s)
    s = re.sub(r'^\d+[A-Z]?(-\d+)?( 1/2)? (?=\S)', '', s).replace("'", '').replace('LAGUARDIA', 'LA GUARDIA').replace('MAC DOUGAL', 'MACDOUGAL').replace('LASALLE', 'LA SALLE')
    for a, b in (('STREET', 'ST'), ('AVENUE', 'AV'), ('PLACE', 'PL'), ('SQUARE', 'SQ'), ('LANE', 'LN'), ('BOULEVARD', 'BLVD'), ('PARKWAY', 'PKWY'), ('DRIVE', 'DR'), ('ROAD', 'RD'), ('SAINT', 'ST'), ('AVE', 'AV'), ('SLIP', 'SLIP')): s = re.sub(r'\b%s\b' % a, b, s)
    s = re.sub(r'^(EAST|WEST|NORTH|SOUTH) (?!END|SIDE|ST$)', lambda m: m[1][0] + ' ', s); s = re.sub(r'\b(\d+)(ST|ND|RD|TH)\b', r'\1', s)
    s = re.sub(r'\bST ST$', 'ST', s); s = re.sub(r' (EAST|WEST|SOUTH|NORTH)(?= \d+ ST$|$)', lambda m: ' ' + m[1][0], s)
    return {'AV OF THE AMERICAS': '6 AV', 'CHRISTOPHER ST W': 'CHRISTOPHER ST'}.get(s, s)
R = json.load(open(os.path.join(G, 'city', 'roads.json'))); N = np.array(R['N']).reshape(-1, 4) / 10; PA = {q[0]: q for q in json.load(open(os.path.join(G, 'streets', 'paint.json')))['R']}
E = []; by = collections.defaultdict(list)
for i, e in enumerate(R['E']):
    if e[3] not in (0, 4) or not (e[16] or e[17]): continue
    q = [tuple(N[e[0]][:2])]; x, z = np.round(np.array(q[0]) * 10)
    for k in range(0, len(e[18]), 2): x += e[18][k]; z += e[18][k + 1]; q.append((x / 10, z / 10))
    q.append(tuple(N[e[1]][:2])); l = sg.LineString(q); by[norm('1 ' + R['names'][e[2]])].append(len(E)); E.append((i, l, e))
why = collections.Counter(); lost = collections.Counter(); P = []; used = []
for d in json.load(open(F)):
    if d.get('license_status') != 'Issued' or not d.get('latitude'): why['no place'] += 1; continue
    x, z = [float(v[0]) for v in wll([float(d['longitude'])], [float(d['latitude'])])]; p = sg.Point(x, z); name = norm(d['street']); C = by.get(name, []); k = 1 if d['license_type'] == 'Roadway' else 0
    if not C: why['street not found'] += 1; lost[name] += 1; continue
    i, l, e = E[min(C, key=lambda c: E[c][1].distance(p))]
    if l.distance(p) > 60: why['street far away'] += 1; lost[name + ' far'] += 1; continue
    sa, sb = max(e[13] / 100, 5) + 7, max(e[14] / 100, 5) + 7
    if l.length < sa + sb + 5: why['block too short'] += 1; continue
    n = 90 if k else 80; s0 = float(np.clip(l.project(p), sa + n / 20, l.length - sb - n / 20)); done = False
    if l.length < sa + sb + n / 10: why['block too short'] += 1; continue
    for ds in (0, 3, -3, 6, -6, 10, -10, 15, -15):                  # (somebody may be there already)
        s = s0 + ds
        if not sa + n / 20 <= s <= l.length - sb - n / 20: continue
        f, u, v = l.interpolate(s), l.interpolate(s - .5), l.interpolate(s + .5); dx, dz = v.x - u.x, v.y - u.y; h = np.hypot(dx, dz); nx, nz = -dz / h, dx / h; side = 1 if (x - f.x) * nx + (z - f.y) * nz > 0 else -1; nx *= side; nz *= side
        def walk(q):                                               # curb and building line, metres from the middle
            a, b = f.x + dx / h * q, f.y + dz / h * q; o = 0.
            while o < 22 and ground(a + nx * o, b + nz * o) != 1 and ground(a + nx * o, b + nz * o) != 6: o += .1
            w = o
            while w < o + 14 and ground(a + nx * w, b + nz * w) in (1, 2, 6): w += .1
            return o, w
        W = [walk(q) for q in (-n / 20, -n / 40, 0, n / 40, n / 20)]; c = max(q[0] for q in W); w = min(q[1] for q in W)
        if c > 21 or max(q[0] for q in W) - min(q[0] for q in W) > .5 or max(q[1] for q in W) - w > .8: continue
        ox, oz = (f.x + nx * w, f.y + nz * w) if not k else (f.x + nx * c, f.y + nz * c)
        if any(q[2] == k and np.hypot(q[0] - ox, q[1] - oz) < n / 10 + 1.2 for q in used): continue
        done = True; break
    if not done: why['no room along it'] += 1; continue
    if not k and w - c < 2.9: why['sidewalk too narrow'] += 1; continue
    if k:
        q = PA.get(i); lanes = (q[3] + q[4]) if q else e[16] + e[17]; park = (q[6] if side > 0 else q[5]) if q else (e[7] & (2 if side > 0 else 1)); bands = q[7] if q else []
        if not park: why['road: no parking there'] += 1; continue
        near = max([v / 100 * side + 1.35 for v in lanes] + [b[1] / 100 * side + b[2] / 200 for b in bands if b[0] in (20, 21, 23, 24, 25)] + [0])
        if c - near < 2.2: why['road: lane in the way'] += 1; continue
    used.append((ox, oz, k)); why[('sidewalk', 'road')[k]] += 1
    P += [round(ox * 10), round(oz * 10), round(np.degrees(np.arctan2(-nx, -nz))) % 360, k, round((w - c) * 10), n]
t = os.path.join(G, 'streets', 'dining.json'); json.dump({'v': 1, 'P': [int(v) for v in P]}, open(t, 'w'), separators=(',', ':'))
print(dict(why)); print(lost.most_common(30)); print(os.path.getsize(t) // 1024, 'KB')
