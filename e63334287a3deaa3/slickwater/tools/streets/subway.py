"""Where New York's subway comes up: assets/streets/subway.json, from two public records.

    python3 subway.py <folder for the downloads>          (needs numpy, shapely, pyproj)

- the State's "MTA Subway Entrances and Exits: 2024" (data.ny.gov, i9wp-a4ja): every entrance's place, kind, station and lines
- the State's "MTA Subway Stations" (39hk-dx4f): the stations of a complex
- the City's "Planimetric Database: Railroad Structure" (data.cityofnewyork.us, dwer-xbgx): the outline of every stair (2485), ventilation
  grate (2470) and emergency exit (2480), drawn from air photographs

The outline gives a stair's true place, size and line; the State's point lies at the end where people walk in, so it says which way it goes down.
Out: { t: ["routes|station|other routes of the complex", ...], e: [x, z, yaw, length, width, kind, text, ...], g: grates [x, z, yaw, length, width, ...], h: hatches, the same }
x and z in twentieths of a metre, yaw in degrees (the model's: open end at its -z), length and width in tenths.
Kinds: 0 stair, 1 lift, 2 door in a building, 3 the old kiosk, 4 escalator under glass; + 8 only a way out
"""
import collections, json, math, os, sys, urllib.parse, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../city'))
from common import polys, wll, sg, shapely
D = sys.argv[1]; os.makedirs(D, exist_ok=True)
def get(name, url, **q):
    f = os.path.join(D, name)
    if not os.path.exists(f):
        with urllib.request.urlopen(url + '?' + urllib.parse.urlencode({'$' + k: v for k, v in q.items()}), timeout=300) as r: b = r.read()
        open(f, 'wb').write(b)
    return json.load(open(f))
E = [e for e in get('entrances.json', 'https://data.ny.gov/resource/i9wp-a4ja.json', limit=5000) if e['borough'] == 'M' and e['stop_name'] != 'Roosevelt Island']
R = get('rail.json', 'https://data.cityofnewyork.us/resource/dwer-xbgx.geojson', limit=20000, where='within_box(the_geom,40.882,-74.022,40.698,-73.905)')['features']
B = get('boro.json', 'https://data.cityofnewyork.us/resource/gthc-hcne.geojson', limit=10)['features']
MAN = max(polys(next(f for f in B if '1' == str(f['properties'].get('borocode')))['geometry']), key=lambda p: p.area); shapely.prepare(MAN)
P = collections.defaultdict(list)
for f in R:
    if f['geometry']: P[f['properties']['feat_code']] += [q for q in polys(f['geometry']) if MAN.contains(q.centroid)]
def rect(q):
    r = np.array(q.minimum_rotated_rectangle.exterior.coords)[:4]; a, b = r[1] - r[0], r[2] - r[1]; la, lb = np.hypot(*a), np.hypot(*b)
    if la < lb: a, b, la, lb = b, a, lb, la
    return r.mean(0), a / la, la, lb
def deg(ux, uz): return round(math.degrees(math.atan2(ux, uz))) % 360
def cm(v): return int(round(float(v) * 20))
texts = []
# what an entrance is called: the State's list gives the whole complex ("14 St/6 Av", six lines), a sign gives the station you walk into. So: its own station, with the
# lines of the others of the complex within 160 m, and the rest of the complex as the small ones
CO = collections.defaultdict(list)
for s in get('stations.json', 'https://data.ny.gov/resource/39hk-dx4f.json', limit=600):
    if s['borough'] == 'M': CO[s['complex_id']].append((s['stop_name'], s['daytime_routes'].split(), np.array(wll(float(s['gtfs_longitude']), float(s['gtfs_latitude'])), float).ravel(), s['station_id']))
SIGN = {'6 Av': '14 St', '8 Av': '14 St', '42 St-Port Authority Bus Terminal': '42 St-Port Authority', '86 Street': '86 St', '34 St - Hudson Yards': '34 St-Hudson Yards'}   # (as on the signs: photographs)
def text(e):
    C = CO.get(e['complex_id'], []); m = next((c for c in C if c[3] == e['station_id']), None); name, near, far = e['constituent_station_name'], [], []
    if not m or m[0] != name:                    # (four stairs of Union Square are filed under Herald Square: the name and the place are right)
        L = [(np.hypot(*(c[2] - e['p'])), k, c) for k, v in CO.items() for c in v if c[0] == SIGN.get(name, name) or c[0] == name]; d, k, best = min(L, key=lambda q: q[0], default=(1e9, 0, 0))
        if d < 400: C, m = CO[k], best
    if not m: near = e['daytime_routes'].split()
    else:
        for c in sorted(C, key=lambda c: c is not m):
            for r in c[1]:
                if r not in near + far: (near if np.hypot(*(c[2] - m[2])) < 160 else far).append(r)
    s = ' '.join(sorted(near)) + '|' + SIGN.get(name, name) + '|' + ' '.join(sorted(far))
    if s not in texts: texts.append(s)
    return texts.index(s)
A = P['2485']; RA = [rect(q) for q in A]; T = shapely.STRtree(A); hits = collections.defaultdict(list); out = []; n = collections.Counter()
for e in E:
    e['p'] = np.array([float(v) for v in wll(float(e['entrance_longitude']), float(e['entrance_latitude']))]); k = e['entrance_type']; e['way'] = 8 if e.get('entry_allowed') == 'NO' else 0
    if k == 'Easement - Passage': n['passage, left out'] += 1; continue          # (a door between a station and a cellar: nothing on the street)
    d, i = min((A[i].distance(sg.Point(e['p'])), i) for i in T.query_nearest(sg.Point(e['p']))); axis = RA[i][1]
    if (k == 'Stair' and d < 4) or (k == 'Easement - Street' and d < 1): hits[i].append(e); continue
    c = e['p']; kind = {'Stair': 0, 'Elevator': 1, 'Easement - Street': 2, 'Station House': 2, 'Escalator': 4, 'Stair/Escalator': 4}[k]
    if kind == 2 and any(o[5] & 7 == 2 and math.hypot(o[0] / 20 - c[0], o[1] / 20 - c[1]) < 6 for o in out): n['door twice'] += 1; continue
    out.append([cm(c[0]), cm(c[1]), deg(*axis), 43, 19, kind + e['way'], text(e)]); n[k + ', no outline'] += 1
for i, L in hits.items():
    c, u, l, w = RA[i]; s = [float((e['p'] - c) @ u) for e in L]
    if 'Astor' in L[0]['stop_name'] and w > 3.5: kind, parts = 3, [(c, 1 if s[0] > 0 else -1, l, L[0])]
    elif l > 8 and len(L) > 1 and min(s) < -1 < 1 < max(s): kind, parts = 0, [(c + u * l / 4, 1, l / 2, L[int(np.argmax(s))]), (c - u * l / 4, -1, l / 2, L[int(np.argmin(s))])]; n['two back to back'] += 1
    else: kind, parts = 0, [(c, 1 if sum(s) > 0 else -1, l, L[0])]; n['which end unsure'] += abs(sum(s) / len(s)) < l * 0.15
    for c2, way, l2, e in parts: out.append([cm(c2[0]), cm(c2[1]), deg(*(-u * way)), round(l2 * 10), round(w * 10), kind + e['way'], text(e)]); n['with outline'] += 1
def plain(L, lo):
    r = []
    for q in L:
        c, u, l, w = rect(q)
        if l < lo or w > 4 or q.area < 0.72 * l * w: n['odd shape, left out'] += 1; continue
        r += [cm(c[0]), cm(c[1]), deg(*u) % 180, round(l * 10), round(w * 10)]
    return r
g, h = plain(P['2470'], 1.2), plain(P['2480'], 1); to = os.path.join(HERE, '../../assets/streets/subway.json')
out.append([-5152, 7826, 270, 60, 24, 0, next(n for n, w in enumerate(texts) if '|42 St-Port Authority|' in w)])   # Eighth Avenue and 40th, under the newspaper's tower: missing in the State's list, seen in the laser scan of 2017 (tools/photos/scan.py)
json.dump({'t': texts, 'e': sum(out, []), 'g': g, 'h': h}, open(to, 'w'), separators=(',', ':'))
print(dict(n), 'kinds', collections.Counter(o[5] for o in out), len(g) // 5, 'grates', len(h) // 5, 'hatches', os.path.getsize(to) // 1024, 'KB')
print('longest', sorted(o[3] for o in out)[-8:], 'widths', np.percentile([o[4] for o in out], [5, 50, 90, 100]), 'texts', len(texts))
