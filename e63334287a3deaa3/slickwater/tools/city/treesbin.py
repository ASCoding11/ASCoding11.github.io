#!/usr/bin/env python3
"""
assets/city/trees.bin: every tree south of 59th Street as it stands: place, kind, height, how wide its crown is.   python3 -B tools/city/treesbin.py <trees.npy>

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


T = np.load(sys.argv[1]); out = b''; n = own = old = k = 0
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
