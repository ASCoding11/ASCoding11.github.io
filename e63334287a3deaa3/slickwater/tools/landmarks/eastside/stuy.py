"""Stuyvesant Town and Peter Cooper Village as the City's tiles have them (measured in the laser scan of 2017): writes the table STUY of js/city/landmarks/chelsea-east.js.

    python3 -B tools/landmarks/eastside/stuy.py

Each line: x, z (the point the building goes by), the height of the roof, its outline, the lift houses on top [x, z, width, depth, turn, top ...], and for what doesn't start at the street, from where."""
import os, re, json, math, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..')]
import numpy as np, shapely
from shapely.geometry import Polygon
from tiers7 import tiers
from tile import bld
# arms of three crosses in Peter Cooper Village that the tiles of December 23, 2026 lack and the scan has
ARMS = {"1704.6,1957":[[43.2,[1704.6,1951.4,1692.4,1943.4,1692.8,1942.6,1683.5,1937.4,1676.4,1949.5]]],"1965.1,1956.8":[[43.2,[1961.3,1953.3,1937.5,1949.2,1937.4,1949.5,1953.9,1958.0,1953.7,1958.5]]],"1831.4,1956.3":[[43.2,[1831.6,1951.4,1818.9,1942.9,1819.0,1942.3,1810.0,1937.4,1803.4,1949.5]]]}
F = os.path.join(H, '..', '..', '..', 'js/city/landmarks/chelsea-east.js'); src = open(F).read(); i = src.index('  var STUY = {'); j = src.index('\n  };\n', i) + 6
old = json.loads(re.sub(r"'(\d_\d)'", r'"\1"', src[i + 13:j - 2].strip().rstrip(';'))); B = bld(2000, 2050, 700); out = []; n = 0; r = lambda v: round(v * 2) / 2
for q, L in old.items():
    rows = []
    for b in L:
        if len(b) > 5: continue
        t = min(B, key=lambda c: math.hypot(c[1][0] - b[0], c[1][1] - b[1])); assert math.hypot(t[1][0] - b[0], t[1][1] - b[1]) < 2, b[:3]
        P = [(y, Polygon(p).buffer(0)) for y, p in t[4] if len(p) > 2]; P += [(y, Polygon(np.array(o).reshape(-1, 2))) for y, o in ARMS.get('%g,%g' % (b[0], b[1]), [])]; T = tiers(P, .9, 45, 4, 60, 0); lifts = []; main = max(T, key=lambda k: Polygon(np.array(k[2]).reshape(-1, 2)).area * (k[1] - k[0]))
        body = [k for k in T if k[0] < main[1] - .1 or Polygon(np.array(k[2]).reshape(-1, 2)).area > 170]
        for y, p in P:   # what stands on the roof: boxes
            m = p.minimum_rotated_rectangle
            if y < main[1] + 2 or not 20 < p.area < 170 or p.area < .7 * m.area: continue
            c = np.array(m.exterior.coords)[:4]; u = c[1] - c[0]; w = float(np.hypot(*u)); d = float(np.hypot(*(c[2] - c[1]))); lifts += [round(float(m.centroid.x), 1), round(float(m.centroid.y), 1), round(w, 1), round(d, 1), round(-math.atan2(u[1], u[0]), 2), round(float(y), 1)]
        for a, y, o, *_ in body: rows.append([b[0], b[1], y, [r(v) for v in o], (lifts if y == main[1] and not any(k[4] for k in rows if k[:2] == b[:2]) else [])] + ([a] if a else [])); n += 1
    out.append("    '%s': [\n" % q + ',\n'.join('      ' + json.dumps(k, separators=(', ', ': ')).replace('.0,', ',').replace('.0]', ']') for k in rows) + ']')
src = src[:i] + '  var STUY = {\n' + ',\n'.join(out) + '\n  };\n' + src[j:]; open(F, 'w').write(src); print(len(old), 'fields', n, 'pieces')
