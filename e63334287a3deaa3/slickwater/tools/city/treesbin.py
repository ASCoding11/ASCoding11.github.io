#!/usr/bin/env python3
"""
assets/city/trees.bin: every tree south of 59th Street as it stands: place, kind, height, how wide its crown is.   python3 -B tools/city/treesbin.py <trees.npy> <folder>
(<folder>: the ground as a picture: node -e "require('./tools/yards/ground')('<folder>')")

Where they come from: the public laser scan of New York of 2017 (NOAA data set 9306, see tools/photos/scan.py) shows every crown with its
height; infrared aerial photographs of 2022 to 2025 (NAIP) show which are still green and what has been planted since; the City's count of
street trees (2015) and the maps of the parks (assets/parks/*.json) say what kind it is and add what is too small for the scan. A tree nobody
has named gets a kind that fits its shape. trees.npy: one row a tree: x, z, height, radius, kind (0 plane 1 locust 2 pear 3 oak 4 ginkgo
5 cherry 6 elm), trunk or 0, where from. tools/photos/trees/ makes it (how: tools/photos/README.md).

The file (gzip): for every tile int8 x, int8 z, uint32 bytes, then 5 bytes a tree: uint32 (x and z in 1/8 m from the tile's corner, 11 bits each; kind,
3 bits; height above 1.5 m in 1/4 m, 7 bits), then a byte: radius above 0.8 m in 1/8 m (6 bits), 64: it stands on a park's own ground (that park draws it: parks.js).
A tile that is in the file has no other trees: js/city/worker.js puts these in the place of the census (t.props[0]), and nobody plants any by chance (t.real).
"""
import sys, os, glob, gzip, json, math, struct
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = HERE + '/../../'; sys.path[:0] = [ROOT + 'tools/landmarks']
import tile
NORTH = -1130.; X0, X1, Z1 = -1500, 2900, 7168          # what has been looked at
H = [17, 13.5, 11, 16, 14, 7, 21]; R = [.33, .21, .17, .27, .2, .15, .4]; W = [6.6, 5.7, 3.5, 5.4, 3.6, 4., 8.9]       # as KIND in js/city/trees.js


def inside(P, x, z):
    c = False; j = len(P) - 2
    for i in range(0, len(P), 2):
        if (P[i + 1] > z) != (P[j + 1] > z) and x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]: c = not c
        j = i
    return c


parks = []
for f in sorted(glob.glob(ROOT + 'assets/parks/*.json')):
    J = json.load(open(f))
    if isinstance(J, dict) and 'g' in J: parks.append((J['b'], [q[2] for q in J['g']]))
def parky(x, z):
    for b, G in parks:
        if b[0] <= x < b[2] and b[1] <= z < b[3]:
            u, v = (x - b[0]) * 100, (z - b[1]) * 100
            if any(inside(p, u, v) for p in G): return True
    return False


def settled(T, folder):
    """The scan knows where a crown is, not its trunk: over a street crowns lean out, up to six metres. A tree whose middle lies over the roadway stands at the nearest place
    beside it; what grows up on the High Line, in the river or on a roof is left out (those draw their own), and of two that end up as one the taller stays."""
    from scipy.ndimage import distance_transform_edt; from scipy.spatial import cKDTree; import re
    g = json.loads(open(folder + '/ground.json').read(120).split(',"props"')[0] + '}'); K = np.fromfile(folder + '/ground.bin', np.uint8).reshape(g['H'], g['W']); gx, gz = g['X0'], g['Z0']; j0 = int(NORTH - gz) - 40; K = K[j0:]
    ok = np.isin(K, [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17]); D, (J, I) = distance_transform_edt(~ok, return_indices=True); out = []; c = dict(moved=0, line=0, roof=0, far=0, twice=0)
    HL = [list(map(float, q.split(','))) for q in re.findall(r'\[(-?[\d.]+, -?[\d.]+, [\d.]+)\]', re.search(r'L\.highLine = \[(.*?)\];', open(ROOT + 'js/city/landmarks/uptown.js').read(), re.S)[1])]
    def on(x, z):
        for a, b in zip(HL, HL[1:]):
            dx, dz = b[0] - a[0], b[1] - a[1]; t = min(1., max(0., ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
            if math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < a[2] + t * (b[2] - a[2]) + .3: return True
        return False
    for t in T:
        x, z = float(t[0]), float(t[1]); i, j = int(x - gx), int(z - gz) - j0
        if not (0 <= i < g['W'] and 0 <= j < len(K)): continue
        k, d = K[j, i], D[j, i]
        if -960 < x < -780 and on(x, z): c['line'] += 1; continue
        if d == 0 or parky(x, z): out.append(np.array(t)); continue
        if k not in (0, 2) and d > 2.3: c['roof'] += 1; continue
        if d > 8: c['far'] += 1; continue
        a, b = I[j, i] + gx + .5, J[j, i] + j0 + gz + .5; l = math.hypot(a - x, b - z) or 1.; t = np.array(t); t[0], t[1] = a + (a - x) / l * .5, b + (b - z) / l * .5
        if not ok[int(t[1] - gz) - j0, int(t[0] - gx)]: t[0], t[1] = a, b
        c['moved'] += 1; out.append(t)
    out = np.array(out); q = cKDTree(out[:, :2]); gone = set()
    for a, b in sorted(q.query_pairs(2.)):
        if a in gone or b in gone: continue
        gone.add(a if out[a, 2] < out[b, 2] else b); c['twice'] += 1
    print(len(T), 'trees:', c); return out[[i for i in range(len(out)) if i not in gone]]


T = settled(np.load(sys.argv[1]), sys.argv[2]); out = b''; n = own = old = k = 0
for f in sorted(glob.glob(ROOT + 'assets/city/t/*.bin')):
    tx, tz = map(int, os.path.basename(f)[:-4].split('_')); x0, z0 = tx * 256, tz * 256
    if z0 + 256 <= NORTH or z0 + 256 > Z1 or x0 + 256 > X1 or x0 < X0 - 60: continue
    e = b''; L = [t for t in T if x0 <= t[0] < x0 + 256 and z0 <= t[1] < z0 + 256 and t[1] >= NORTH]
    if z0 < NORTH:                                       # (north of 59th Street the count stays, in the same words)
        t = tile.load(tx, tz); q = np.nonzero(t['pK'].reshape(-1) == 0)[0]
        for i in q:
            x, z = x0 + 128 + t['pX'][i][0] / 64., z0 + 128 + t['pX'][i][2] / 64.
            if z < NORTH: a = min(5, int(t['pA'][i][1])); d = max(.07, min(1.1, t['pA'][i][2] / 5 * .0254)); h = H[a] * min(1.28, max(.34, .36 + .64 * (d / (R[a] * 1.9)) ** .75)); L.append([x, z, h, W[a] * h / H[a] * (1 if h > H[a] * .72 else .85), a, 0, 0]); old += 1
    for t in L:
        x, z = min(2047, int((t[0] - x0) * 8)), min(2047, int((t[1] - z0) * 8)); p = parky(t[0], t[1]); own += p; n += 1
        e += struct.pack('<IB', x | z << 11 | int(t[4]) << 22 | min(127, max(0, round((t[2] - 1.5) * 4))) << 25, min(63, max(0, round((t[3] - .8) * 8))) | (64 if p else 0))
    out += struct.pack('<bbI', tx, tz, len(e)) + e; k += 1
f = ROOT + 'assets/city/trees.bin'; open(f, 'wb').write(gzip.compress(out, 9, mtime=0)); print(n, 'trees in', k, 'tiles,', own, 'on parks\' own ground,', old, 'from the count north of 59th Street;', os.path.getsize(f), 'bytes')
