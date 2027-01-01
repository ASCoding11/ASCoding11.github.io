"""Where cars stand at the curb on side streets the City's list of parked cars left empty: assets/streets/paint.json `G`, and one lane in the middle of a
street that has cars on both sides (assets/city/roads.json). Their `R` records, without any line on the road, were added after it. From the City's "Parking Regulation Locations and Signs" (data.cityofnewyork.us, nfid-uabd).

    python3 -B curbs.py man.csv rows.json [write]        (needs numpy, pyproj)

man.csv: the signs of Manhattan (on_street, from_street, to_street, side_of_street, sign_description, sign_x_coord, sign_y_coord); rows.json: the empty curbs
[name, edge, 'left' or 'right', metres, place, cars on the other side ...]. A sign's place is only good along the street, not across it: its side is the letter.
G: [[edge x 2 + 1 for its right side, from, to, from, to ... metres], ...]. Run it once: a second time it finds nothing, the curbs are full then.
"""
import collections, csv, json, math, os, re, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, '../../'); sys.path.insert(0, os.path.join(H, '../city'))
from common import wll
from pyproj import Transformer
SH = {'W': 'WEST', 'E': 'EAST', 'N': 'NORTH', 'S': 'SOUTH', 'St': 'STREET', 'Av': 'AVENUE', 'Pl': 'PLACE', 'Sq': 'SQUARE', 'Dr': 'DRIVE', 'Ln': 'LANE', 'Blvd': 'BOULEVARD', 'Pkwy': 'PARKWAY', 'Ter': 'TERRACE', 'Ct': 'COURT'}
def full(n): return ' '.join(SH.get(w, w).upper() for w in n.split())
def tidy(n): return re.sub(r'\s+', ' ', n).strip()
def kind(d):             # True: cars or vans stand there at least part of the day, False: never, None: says nothing
    d = d.upper()
    if re.search(r'BUS STOP|BUS LAYOVER|BUS LANE|TAXI|HOTEL|FIRE ZONE|AMBULANCE|DIPLOMAT|BIKE|MOBILE FOOD|CROSSWALK|NO (STOPPING|STANDING|PARKING) ANY', d): return False
    if re.search(r'NO STANDING|NO STOPPING', d) and not re.search(r'EXCEPT|\dAM|\dPM|SUNDAY|NIGHT|MIDNIGHT', d): return False
    if re.search(r'PARKING|HMP|HOUR|TRUCK|COMMERCIAL|STANDING|LOADING|STOPPING|METER|SANITATION|BROOM|AUTHORIZED|POLICE|EXCEPT', d): return True
rows = [(tidy(r['on_street']), {tidy(r['from_street']), tidy(r['to_street'])}, r['side_of_street'], kind(r['sign_description']), r['sign_x_coord'], r['sign_y_coord']) for r in csv.DictReader(open(sys.argv[1]))]
rows = [r for r in rows if r[3] is not None]; at = [i for i, r in enumerate(rows) if r[4] and r[5]]
ll = Transformer.from_crs(2263, 4326, always_xy=True).transform([float(rows[i][4]) for i in at], [float(rows[i][5]) for i in at]); P = np.column_stack(wll(np.array(ll[0]), np.array(ll[1])))
by, lost = collections.defaultdict(list), collections.defaultdict(list)
for j, i in enumerate(at): by[rows[i][0]].append((P[j], rows[i]))
for r in rows:
    if not (r[4] and r[5]): lost[r[0]].append(r)
RF, PF = B + 'assets/city/roads.json', B + 'assets/streets/paint.json'; R, Q = json.load(open(RF)), json.load(open(PF)); N = np.array(R['N']).reshape(-1, 4) / 10
ends = collections.defaultdict(set)
for e in R['E']:
    for n in e[:2]: ends[n].add(full(R['names'][e[2]]))
known = {r[0] for r in Q['R']}
def line(e):
    q = np.round(N[e[0]][:2] * 10); p = [q / 10]
    for k in range(0, len(e[18]), 2): q = q + e[18][k:k + 2]; p.append(q / 10)
    p.append(N[e[1]][:2]); o = [p[0]]
    for a in p[1:]:
        if np.hypot(*(a - o[-1])) > .05: o.append(a)
    return np.array(o)
A = math.radians(29); TRUE = {'N': (-math.sin(A), -math.cos(A)), 'S': (math.sin(A), math.cos(A)), 'E': (math.cos(A), -math.sin(A)), 'W': (-math.cos(A), math.sin(A))}   # the map is turned with Manhattan's grid
def posts(i, side):
    e = R['E'][i]; p = line(e); nm = full(R['names'][e[2]]); d = p[-1] - p[0]; out = np.array([-d[1], d[0]]) * (1 if side else -1); s0, o = 0, []
    mine = lambda s: s in TRUE and np.dot(TRUE[s], out) > 0
    for a, b in zip(p[:-1], p[1:]):
        u = b - a; l = np.hypot(*u); u = u / l
        for w, r in by[nm]:
            s = (w - a) @ u
            if -.5 < s < l + .5 and abs((w - a)[1] * u[0] - (w - a)[0] * u[1]) < 14 and mine(r[2]): o.append((s0 + s, r[3]))
        s0 += l
    if not o:            # listed without a place: right for the whole block, or not at all
        o = [(s0 / 2, r[3]) for r in lost[nm] if mine(r[2]) and len(r[1] & (ends[e[0]] | ends[e[1]]) - {nm}) > 1]
        if o and sum(k for s, k in o) < len(o) / 2: o = [(s0 / 2, False)]
        elif o: o = [(s0 / 2, True)]
    g = {}
    for s, k in o: g[round(s)] = g.get(round(s), True) and k
    return s0, g
n, m = collections.Counter(), collections.Counter(); G, moved = [], []; done = {}
for nm, i, sd, use, place, k in json.load(open(sys.argv[2])):
    if not str(k).startswith('lone'): continue
    side = int(sd == 'right'); e = R['E'][i]; L, g = posts(i, side); w = (e[5] + e[6]) / 100; f, r = e[16], e[17]; lanes = len(f) + len(r)
    def no(why): n[why] += 1; m[why] += use
    if i in known: no('has a paint record'); continue
    if re.search(r'FDR|Transverse|Loop|Alley|Riverside|Tunnel|Hwy| Av\b|^Av |Broadway|Bowery', nm): no('no such street'); continue
    if not g: no('no sign listed'); continue
    if lanes > 2 or f and r: no('two ways, or three lanes and more'); continue
    if w < 6: no('under 6 m wide'); continue
    run, s, c = [], 7, sorted(g)
    while s < L - 7:
        ok = g[min(c, key=lambda a: abs(a - s))]
        if ok and run and run[-1][1] == s: run[-1][1] = s + 1
        elif ok: run.append([s, s + 1])
        s += 1
    run = [q for q in run if q[1] - q[0] > 6]
    if sum(q[1] - q[0] for q in run) < 12: no('never allowed'); continue
    G.append([i * 2 + side] + [round(v) for q in run for v in q]); n['cars now'] += 1; m['cars now'] += sum(q[1] - q[0] for q in run)
    mid = round((e[6] - e[5]) / 2); new = [mid] if w < 10.4 else [mid - 155, mid + 155]
    if i not in done: done[i] = 1; moved.append((nm, i, w, f, r, new)); e[16 if f else 17] = new if f or len(new) < 2 else new[::-1]
print(dict(n)); print({k: int(v) for k, v in m.items()}, 'm'); print(len(moved), 'streets with their lane moved'); print(*moved[:12], sep='\n')
if 'write' in sys.argv:
    Q['G'] = G; json.dump(Q, open(PF, 'w'), separators=(',', ':'), ensure_ascii=False); json.dump(R, open(RF, 'w'), separators=(',', ':'), ensure_ascii=False)
