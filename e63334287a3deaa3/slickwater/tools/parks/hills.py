"""The knolls of Central Park's southern third: python3 -B -I tools/parks/hills.py dem.tif kinds.bin assets/parks/hills.json
dem.tif: the ground's height from the U.S. Geological Survey (3D Elevation Program, public domain), -73.9845 40.7625 -73.9615 40.7785, 1940 x 1780, metres.
kinds.bin: node tools/parks/kinds.js -270 -2470 572 -1140 kinds.bin.  The game's paths, drives and lakes lie level, so what is kept is how far a lawn stands above the paths
round it: 0 at their edge, never below. A grid of two metres, 5 cm a step; what we built ourselves, rocks, courts and playgrounds stay level."""
import json, os, sys, base64, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city'))
from common import wll
X0, Z0, X1, Z1 = -270, -2470, 572, -1140; W, H = X1 - X0, Z1 - Z0
D = np.array(Image.open(sys.argv[1])).astype(float); K = np.frombuffer(open(sys.argv[2], 'rb').read(), np.uint8).reshape(H, W)
# the game's grid in degrees, by the way there and back (it is a plain turn and stretch over so small a piece)
lo = np.array([-73.9845, -73.9615, -73.9845, -73.9615]); la = np.array([40.7625, 40.7625, 40.7785, 40.7785]); gx, gz = wll(lo, la)
A = np.column_stack([gx, gz, np.ones(4)]); cl = np.linalg.lstsq(A, lo, rcond=None)[0]; ca = np.linalg.lstsq(A, la, rcond=None)[0]
x, z = np.meshgrid(np.arange(X0, X1) + 0.5, np.arange(Z0, Z1) + 0.5); L = cl[0] * x + cl[1] * z + cl[2]; B = ca[0] * x + ca[1] * z + ca[2]
h = nd.map_coordinates(D, [(40.7785 - B) / 0.016 * 1780 - 0.5, (L + 73.9845) / 0.023 * 1940 - 0.5], order=1, mode='nearest')
grass = K == 4; hard = np.isin(K, [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11]) & ~nd.binary_dilation(K == 255, iterations=2)
# what we built: level, and a little room round it
I = json.load(open('assets/parks/index.json')); keep = np.zeros_like(grass)
def box(a, b, c, d, m=0):
    i0, i1, j0, j1 = [int(round(v)) for v in (max(0, a - m - X0), min(W, c + m - X0), max(0, b - m - Z0), min(H, d + m - Z0))]
    if i0 < i1 and j0 < j1: keep[j0:j1, i0:i1] = True
for k, b in I.items():
    if not k.startswith('cp') and b[0] > X0 - 60 and b[2] < X1 + 60 and b[1] > Z0 - 60 and b[3] < Z1 + 1: box(*b[:4]); print('level:', k)
    if k.startswith('cp'):
        J = json.load(open(f'assets/parks/{k}.json'))
        for r in J['r']: p = [v / 100 + b[i & 1] for i, v in enumerate(r)]; box(min(p[::2]), min(p[1::2]), max(p[::2]), max(p[1::2]), 2)
        for f in J['f']: s = max(f[4], f[5]) / 100; box(b[0] + f[1] / 100 - s, b[1] + f[2] / 100 - s, b[0] + f[1] / 100 + s, b[1] + f[2] / 100 + s, 1)
for q in json.loads(sys.argv[4]) if len(sys.argv) > 4 else []: box(*q, 1)
# the paths' own surface carried over the lawns: near paths count, far ones less
base = np.zeros_like(h); w = np.zeros_like(h)
for s, f in ((4, 1), (10, 1e-2), (25, 1e-4), (70, 1e-7)):
    a = nd.gaussian_filter(hard.astype(float), s); base += f * nd.gaussian_filter(h * hard, s); w += f * a
base /= np.maximum(w, 1e-30)
on = grass & ~keep; d = nd.distance_transform_edt(on); t = np.clip(d / 9, 0, 1); ramp = t * t * (3 - 2 * t)
up = np.clip(nd.gaussian_filter(h, 1.2) - base, 0, None); up = 4.2 * (1 - np.exp(-up / 4.2)) * ramp; up = nd.gaussian_filter(up, 1.5) * np.clip((d - 1) / 3, 0, 1)
# bumps nobody would notice are left out: under 0.45 m at their highest, or smaller than 60 m2
lab, n = nd.label(up > 0.05); top = nd.maximum(up, lab, range(n + 1)); size = np.bincount(lab.ravel(), minlength=n + 1); ok = (np.asarray(top) >= 0.45) & (size >= 60); ok[0] = False; up = np.where(ok[lab], up, 0)
print('raised over 0.3 m:', int((up > 0.3).sum()), 'm2, over 1 m:', int((up > 1).sum()), 'of', int(on.sum()), 'highest', round(up.max(), 2))
g = nd.map_coordinates(up, np.meshgrid(np.arange(0, H, 2) - 0.5, np.arange(0, W, 2) - 0.5, indexing='ij'), order=1, mode='nearest'); q = np.clip(np.round(g / 0.05), 0, 255).astype(np.uint8); o = bytearray(); z = 0
for v in q.ravel():
    if v == 0 and z < 255: z += 1; continue
    if z: o += bytes((0, z)); z = 0
    if v: o.append(int(v))
    else: z = 1
if z: o += bytes((0, z))
s = base64.b64encode(bytes(o)).decode()
json.dump({'x': X0, 'z': Z0, 'w': q.shape[1], 'h': q.shape[0], 's': 2, 'u': 0.05, 'd': s}, open(sys.argv[3], 'w'), separators=(',', ':')); print(len(s) // 1024, 'kB')
if len(sys.argv) > 5: Image.fromarray(np.clip(np.where(up > 0.05, 60 + up * 48, np.where(hard, 20, 0)), 0, 255).astype(np.uint8)).save(sys.argv[5])
