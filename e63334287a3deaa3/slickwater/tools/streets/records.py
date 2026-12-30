"""The City's own lists of kiosks, bus shelters and newsstands: assets/streets/records.json.

    python3 records.py <folder for the downloads> <folder with ground.bin, ground.json>          (needs numpy, pyproj, scipy)

From NYC Open Data: LinkNYC kiosks (s4kf-3yrf, the live ones), bus stop shelters (t4f2-8md7), newsstands (w9zq-xm8b). The points are good to
a few metres, so some lie in the road or in a house: those are moved to the nearest sidewalk here (8 m at most, else left out).
Out: { k: [x, z, ...], s: ..., n: ... } in tenths of a metre. js/city/records.js sets them at the curb.
"""
import json, os, sys, urllib.request
import numpy as np
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../city')); sys.dont_write_bytecode = True
from common import wll
D, G = sys.argv[1:3]; g = json.load(open(G + '/ground.json')); W, H = g['W'], g['H']; K = np.fromfile(G + '/ground.bin', np.uint8).reshape(H, W)
jz, jx = np.nonzero((K == 1) | (K == 6)); T = cKDTree(np.column_stack([jx + g['X0'] + .5, jz + g['Z0'] + .5])); out = {}
for k, name, i in (('k', 'link', 's4kf-3yrf'), ('s', 'shelters', 't4f2-8md7'), ('n', 'newsstands', 'w9zq-xm8b')):
    f = '%s/%s.json' % (D, name)
    if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen('https://data.cityofnewyork.us/resource/%s.json?$limit=50000' % i, timeout=300).read())
    j = [r for r in json.load(open(f)) if r.get('longitude') and r.get('link_installation_status', 'Live') == 'Live']
    x, z = wll(np.array([float(r['longitude']) for r in j]), np.array([float(r['latitude']) for r in j])); m = (x > g['X0']) & (z > g['Z0']) & (x < g['X0'] + W - 1) & (z < g['Z0'] + H - 1); P = np.column_stack([x[m], z[m]])
    d, q = T.query(P); off = d > .8; P[off] = T.data[q[off]]; P = P[d < 8]; P = P[np.lexsort((P[:, 1].round(1), P[:, 0].round(1)))]; keep = []
    for p in P:
        if not any(np.hypot(*(p - o)) < 3 for o in keep[-40:]): keep.append(p)
    out[k] = [int(round(v * 10)) for p in keep for v in p]; print(name, len(j), 'in the city,', int(m.sum()), 'on the map,', int(off.sum()), 'moved,', len(keep), 'kept')
json.dump(out, open(os.path.join(HERE, '../../assets/streets/records.json'), 'w'), separators=(',', ':'))
