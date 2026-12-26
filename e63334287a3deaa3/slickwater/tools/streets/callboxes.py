"""The red fire alarm boxes: assets/streets/callboxes.json, from the City's "In-Service Alarm Box Locations" (NYC Open Data, v57i-gtxb).

    python3 callboxes.py <folder for the download>          (needs numpy, pyproj)

The City gives the middle of the crossing, not the corner, so which corner is ours: always the same one, by the number of the box.
Out: { s: [x, z, yaw, ...] }   x and z in twentieths of a metre, yaw in degrees: the way of the street's right-hand traffic there
"""
import collections, json, math, os, sys, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../city'))
from common import wll
D = sys.argv[1]; f = os.path.join(D, 'a.json'); os.makedirs(D, exist_ok=True)
if not os.path.exists(f):
    with urllib.request.urlopen('https://data.cityofnewyork.us/resource/v57i-gtxb.json?$limit=20000&borough=Manhattan', timeout=300) as r: open(f, 'wb').write(r.read())
R = json.load(open(os.path.join(HERE, '../../assets/city/roads.json'))); N = np.array(R['N'], float).reshape(-1, 4)[:, :2] / 10; AT = collections.defaultdict(list)
for i, e in enumerate(R['E']):
    if e[3] == 3: continue
    q = e[18]; m = [N[e[0]] + np.cumsum(np.array(q, float).reshape(-1, 2), 0)[k] / 10 for k in (0, -1)] if q else [N[e[1]], N[e[0]]]
    AT[e[0]].append((m[0] - N[e[0]], e[5], e[6], e[11])); AT[e[1]].append((m[1] - N[e[1]], e[6], e[5], e[12]))
out, n, had = [], collections.Counter(), []
for r in sorted(json.load(open(f)), key=lambda r: r['borobox']):
    p = np.array(wll(float(r['longitude']), float(r['latitude'])), float).ravel(); d = np.hypot(*(N - p).T); k = int(d.argmin())
    if d[k] > 25 or not AT[k]: n['not at a crossing we have'] += 1; continue
    h = int(''.join(c for c in r['borobox'] if c.isdigit()) or 0) * 7919 % 9973; L = [a for a in AT[k] if np.hypot(*a[0]) > 20]
    if not L: n['no street there'] += 1; continue
    w = sorted(L, key=lambda a: -(a[1] + a[2]))[:2]; v, wl, wr, cut = w[h % len(w)]; u = v / np.hypot(*v); right = np.array([-u[1], u[0]]); s = 1 if h // 2 % 2 else -1
    if any(np.hypot(*(N[k] - o)) < 40 for o in had): n['two at one crossing'] += 1; continue
    had.append(N[k]); x, z = N[k] + u * ((cut / 100 if cut else 9) + 2.2) + right * s * ((wr if s > 0 else wl) / 100 + 0.5); u = u * s; n['boxes'] += 1
    out += [round(float(x) * 20), round(float(z) * 20), round(math.degrees(math.atan2(u[0], u[1]))) % 360]
json.dump({'s': out}, open(os.path.join(HERE, '../../assets/streets/callboxes.json'), 'w'), separators=(',', ':')); print(dict(n))
