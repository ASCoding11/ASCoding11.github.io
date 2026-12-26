"""How full the car parks are and which way the cars stand: assets/yards/full.json, for js/city/yards.js (USE.parking).

    python3 -B tools/yards/full.py [contact-sheet-folder]        (numpy, rasterio, pillow; three minutes)

Every car park (class 7) of more than 110 square metres in Manhattan south of 62nd Street, from the flights of tools/photos/air.py (looked at only). Asphalt is even and gray; a car is a patch that
differs from it, 4.7 by 1.9 metres with hard edges, so its long sides give the direction. full: the share of the ground cars cover against that of a full lot (0.55); along: 1 the cars stand along the
lot's longer side, 0 across it.    { "tx_tz": { "lot's number": [full in percent, along, 1 if they stand on lifts, 2 if they are buses] } }   (numbered like lots.json: redo it whenever that changes)
"""
import json, math, os, sys; H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../..'); sys.path.insert(0, os.path.join(R, 'tools/photos'))
import numpy as np, air
from concurrent.futures import ThreadPoolExecutor
L = json.load(open(R + '/assets/yards/lots.json')); A = []; SEEN = json.load(open(H + '/seen.json'))
for k, a in L.items():
    if k == 'keep': continue
    tx, tz = map(int, k.split('_'))
    for i in range(0, len(a), 7):
        r = a[i:i + 7]; x, z, hx, hz = tx * 256 + r[1] / 4, tz * 256 + r[2] / 4, r[4] / 4, r[5] / 4
        named = any(abs(s[0] - x) < 5 and abs(s[1] - z) < 5 and s[2] == 'parking' for s in SEEN)
        if (r[0] == 7 and hx * hz * 4 > 110 or named) and -1500 < x < 3000 and -950 < z < 6100 and not (x < -700 and z > 4200) and not (x > 2050 and z < 1900) and not (x > 1950 and z > 5700): A.append((k, i // 7, x, z, r[3] / 500, hx, hz))
def look(c):
    k, n, x, z, yaw, hx, hz = c; r = math.hypot(hx, hz) + 2; V = []; pic = None
    for f in ('ny_2024', 'nj_2023', 'ny_2022', 'ny_2021'):
        try: p = np.asarray(air.picture(air.AIR[f], x - r, z - r, x + r, z + r))[..., :3] / 255.
        except Exception: continue
        if not p.any(): continue
        h, w = p.shape[:2]; j, i = np.mgrid[:h, :w]; X = (i + .5) / w * 2 * r - r; Z = (j + .5) / h * 2 * r - r; s, o = math.sin(yaw), math.cos(yaw); u = X * o - Z * s; v = X * s + Z * o; m = (abs(u) < hx) & (abs(v) < hz); g = p.mean(-1); mx, mn = p.max(-1), p.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-6)
        leaf = (p[..., 1] > p[..., 0] * 1.02) & (p[..., 1] > p[..., 2] * 1.1) & (sat > .1); q = m & ~leaf
        if q.sum() < 60 or pic is None: pic = p if pic is None else pic
        if q.sum() < 60: continue
        # the asphalt: the most common gray of the lot (sunlit or shaded), what differs from it is a car, its shadow or a line
        hist, e = np.histogram(g[q], 24, (0, 1)); hist = np.convolve(hist, [1, 1, 1], 'same'); b = (e[hist.argmax()] + e[hist.argmax() + 1]) / 2; car = q & ((abs(g - b) > .085) | (sat > .3))
        gz, gx = np.gradient(g); a, b2 = gx * o - gz * s, gx * s + gz * o; E = [np.abs(a[q]).sum(), np.abs(b2[q]).sum()]; V.append((car.sum() / q.sum(), E[0] / (E[0] + E[1]), b))
    return (np.median([t[0] for t in V]), np.mean([t[1] for t in V]), pic) if V else None
if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex: V = list(ex.map(look, A))
    out = {}; eye = json.load(open(H + '/full-seen.json')) if os.path.exists(H + '/full-seen.json') else []
    for c, v in zip(A, V):
        if not v: continue
        full = min(1, max(0, (v[0] - .06) / .46)); cars_v = v[1] > .5; along = int(cars_v == (c[6] >= c[5])); e = [q for q in eye if abs(q[0] - c[2]) < 2 and abs(q[1] - c[3]) < 2]
        if e: full, along = e[0][2] / 100, e[0][3] if len(e[0]) > 3 else along
        out.setdefault(c[0], {})[str(c[1])] = [round(full * 100), along] + ([e[0][4]] if e and len(e[0]) > 4 else [])
    json.dump(out, open(R + '/assets/yards/full.json', 'w'), separators=(',', ':')); F = [q[0] for t in out.values() for q in t.values()]; print(len(A), len(F), 'full in percent, tenths:', np.percentile(F, range(10, 100, 10)).round())
    if len(sys.argv) > 1:
        from PIL import Image, ImageDraw
        W = sorted([(c, v) for c, v in zip(A, V) if v], key=lambda q: -q[0][5] * q[0][6])[:126]
        for s in range(0, len(W), 42):
            o = Image.new('RGB', (1750, 1500)); d = ImageDraw.Draw(o)
            for n, (c, v) in enumerate(W[s:s + 42]):
                r = math.hypot(c[5], c[6]) + 2; t = Image.fromarray((v[2] * 255).astype('uint8')).resize((248, 248)); x, y = n % 7 * 250, n // 7 * 250; o.paste(t, (x, y)); q = out[c[0]][str(c[1])]; S_, C_ = math.sin(c[4]), math.cos(c[4]); K = 248 / 2 / r
                P = [(x + 124 + (a * c[5] * C_ + b * c[6] * S_) * K, y + 124 + (-a * c[5] * S_ + b * c[6] * C_) * K) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; d.line(P + P[:1], fill=(255, 0, 255)); d.text((x + 3, y + 236), '%d %d,%d %d%% %s' % (s + n, c[2], c[3], q[0], 'long' if q[1] else 'cross'), fill=(255, 255, 0))
            o.save('%s/full%d.jpg' % (sys.argv[1], s // 42), quality=87)
