"""Where the buses stop: assets/streets/stops.json, from the State's "MTA Bus Stops" (data.ny.gov, 2ucp-7wg5), the ones in effect now.

    python3 busstops.py <folder for the download>          (needs numpy, shapely, pyproj)

The points lie near the curb, not on it. So: the street the stop is named after (or the nearest within 30 m), the side a bus going that way keeps to, half a metre onto the sidewalk.
Out: { t: ["=routes|cross street", ...], s: [x, z, yaw, text, express, ...] }   x and z in twentieths of a metre, yaw in degrees: the way the bus goes; express 1: one pays before boarding
"""
import collections, json, math, os, re, sys, urllib.parse, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../city'))
from common import wll, polys, sg, shapely
D = sys.argv[1]; f = os.path.join(D, 'cur.json'); os.makedirs(D, exist_ok=True)
if not os.path.exists(f):
    q = {'$select': 'route_id,stop_id,stop_name,direction,latitude,longitude,revenue_stop,bundle,boarding', '$where': "in_effect='true' AND latitude>40.695 AND latitude<40.885 AND longitude>-74.022 AND longitude<-73.905", '$limit': 50000}
    with urllib.request.urlopen('https://data.ny.gov/resource/2ucp-7wg5.json?' + urllib.parse.urlencode(q), timeout=300) as r: open(f, 'wb').write(r.read())
R = json.load(open(os.path.join(HERE, '../../assets/city/roads.json'))); N = np.array(R['N'], float).reshape(-1, 4)[:, :2] / 10; NM = R['names']
SEG = []
for i, e in enumerate(R['E']):
    if e[3] == 3: continue      # (a bridge: nobody waits there)
    p = [N[e[0]]]; x, z = N[e[0]]; q = e[18] or []
    for k in range(0, len(q), 2): x += q[k] / 10; z += q[k + 1] / 10; p.append(np.array([x, z]))
    p.append(N[e[1]]); L = 0
    for a, b in zip(p, p[1:]):
        l = float(np.hypot(*(b - a)))
        if l > 0.1: SEG.append((i, *a, *b, l, L))
        L += l
G = np.array(SEG); A, B, LL = G[:, 1:3], G[:, 3:5], G[:, 5]; TOT = collections.defaultdict(float)
for s in SEG: TOT[s[0]] += s[5]
def key(s):
    s = s.upper().replace('.', ''); s = re.sub(r'\b(AVENUE|AVE)\b', 'AV', s); s = re.sub(r'\bSTREET\b', 'ST', s); s = re.sub(r'\bSAINT\b', 'ST', s); s = re.sub(r'\bAV OF THE AMERICAS\b', '6 AV', s); s = re.sub(r'\b(ADAM CLAYTON POWELL JR|A C POWELL) (BLVD|BL)\b', 'ADAM C POWELL JR BLVD', s); return re.sub(r'\s+', ' ', s).strip()
def nice(s): return re.sub(r'\b(\w)(\w*)', lambda m: m.group(1).upper() + m.group(2).lower(), s).replace('Dr M L K', 'M L King').strip()
b = os.path.join(D, 'boro.json')
if not os.path.exists(b):
    with urllib.request.urlopen('https://data.cityofnewyork.us/resource/gthc-hcne.geojson?$limit=10', timeout=300) as r: open(b, 'wb').write(r.read())
MAN = max(polys(next(f for f in json.load(open(b))['features'] if '1' == str(f['properties'].get('borocode')))['geometry']), key=lambda p: p.area); shapely.prepare(MAN)
WAY = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
st = {}
for r in json.load(open(f)):
    if r['revenue_stop'] != '1' or re.match(r'T\d', r['route_id']): continue      # (T: school trips)
    o = st.setdefault(r['stop_id'], dict(r=set(), n=r['stop_name'], d=r['direction'], p=np.array(wll(float(r['longitude']), float(r['latitude'])), float).ravel())); o['r'].add(r['route_id'])
def order(r): return (0 if re.match(r'M\d', r) else 1, int(re.search(r'\d+', r).group()) if re.search(r'\d+', r) else 0, r)
T, out, n, seen = [], [], collections.Counter(), []
for id in sorted(st):
    o = st[id]; p = o['p']
    if not MAN.contains(sg.Point(*p)): n['across a river'] += 1; continue
    d = B - A; t = np.clip(((p - A) * d).sum(1) / LL ** 2, 0, 1); q = A + d * t[:, None]; D2 = np.hypot(*(q - p).T); near = np.where(D2 < 30)[0]
    if not len(near): n['no street (another borough, a terminal)'] += 1; continue
    w = WAY.get(o['d'][:1], (0, 0)); on = key(o['n'].split('/')[0])
    def cost(k):
        e = R['E'][int(G[k, 0])]; u = d[k] / LL[k]; al = abs(u[0] * w[0] + u[1] * w[1]); s = 1 if u[0] * w[0] + u[1] * w[1] > 0 else -1
        return D2[k] + (0 if NM[e[2]] and key(NM[e[2]]) == on else 25) + (0 if al > 0.6 else 12) + (0 if (e[16] if s > 0 else e[17]) else 15)
    k = min(near, key=cost); e = R['E'][int(G[k, 0])]
    if cost(k) > 45 or D2[k] > 26: n['no street that fits'] += 1; continue
    u = d[k] / LL[k]; s = 1 if u[0] * w[0] + u[1] * w[1] >= 0 else -1; at = G[k, 6] + t[k] * LL[k]; tot = TOT[int(G[k, 0])]; lo, hi = e[11] / 100 if e[11] else 8, e[12] / 100 if e[12] else 8
    u = u * s; right = np.array([-u[1], u[0]]); wd = (e[6] if s > 0 else e[5]) / 100; a = q[k]
    x, z = a + right * (wd + 0.55); yaw = round(math.degrees(math.atan2(u[0], u[1]))) % 360
    if any(np.hypot(x - g[0], z - g[1]) < 6 for g in seen): n['two at one place'] += 1; g = min(seen, key=lambda g: np.hypot(x - g[0], z - g[1])); g[3] |= o['r']; continue
    seen.append([x, z, yaw, set(o['r']), nice(o['n'].split('/')[-1])]); n['stops'] += 1
for x, z, yaw, r, name in seen:
    L = sorted(r, key=order); loc = [q for q in L if not re.match(r'(SIM|X\d|BXM|BM|QM)', q)]; L = (loc or L)[:8]; s = '=' + ' '.join(L).replace('BX', 'Bx') + '|' + name
    if s not in T: T.append(s)
    out += [round(float(x) * 20), round(float(z) * 20), yaw, T.index(s), int(any('+' in q for q in r))]
json.dump({'t': T, 's': out}, open(os.path.join(HERE, '../../assets/streets/stops.json'), 'w'), separators=(',', ':')); print(dict(n), len(T), 'texts', sum(out[4::5]), 'express'); print(T[:12])
