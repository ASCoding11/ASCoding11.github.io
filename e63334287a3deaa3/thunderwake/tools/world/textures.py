"""The world's surfaces: one sheet of 512 px tiles for colour, one for bumps and shine (normal x, y in red and green, roughness
in blue). js/mat.js cuts them into a texture array, so the whole world is one material and one draw call a chunk.
CC0 scans: those already in ironveil/env/scans, and more from Poly Haven (CREDITS.md). Birch bark, split shingles, fur, sea ice and
the carved knotwork are drawn here.

    python textures.py <folder with the extra scans> <out folder>"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); SCANS = os.path.join(HERE, '../../../ironveil/env/scans'); SRC, OUT = sys.argv[1], sys.argv[2]; S = 512; rng = np.random.default_rng(4)
Y, X = np.mgrid[0:S, 0:S] / S; TAU = 2 * np.pi
def noise(fx, fy, seed, oct=4):
    """tiling noise, -1..1"""
    g = np.random.default_rng(seed); out = np.zeros((S, S)); a = 1.; tot = 0
    for o in range(oct): h, w = int(fy * 2 ** o), int(fx * 2 ** o); q = g.random((h, w)); out += a * nd.map_coordinates(q, [(Y * h) % h, (X * w) % w], order=1, mode='grid-wrap'); tot += a * .5; a *= .5
    return (out - tot) / tot * 1.6
def nor(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n[..., :2] * 127.5 + 127.5
def pack(col, h, k, ro): return col, np.dstack([nor(h, k), np.broadcast_to(np.asarray(ro, float) * 255, (S, S))])
def birch():
    n = noise(6, 6, 1); c = np.array([.80, .78, .74]) * (1 + .10 * n)[..., None] + np.array([.05, .02, -.03]) * noise(3, 2, 2)[..., None]; h = n * .3; d = np.zeros((S, S))
    for i in range(150): x, y, w, t = rng.random(), rng.random(), rng.uniform(.03, .16), rng.uniform(.0015, .006); dx = (X - x + .5) % 1 - .5; dy = (Y - y + .5) % 1 - .5; d = np.maximum(d, np.exp(-(dx / w) ** 4 - (dy / t) ** 2) * rng.uniform(.5, 1))
    for i in range(5): x, y, w = rng.random(), rng.random(), rng.uniform(.05, .10); dx = (X - x + .5) % 1 - .5; dy = (Y - y + .5) % 1 - .5; d = np.maximum(d, np.clip(1.3 - np.hypot(dx / w, dy / (w * .55)) + .5 * noise(9, 9, 20 + i), 0, 1))
    return pack(c * (1 - d[..., None] * .86), h - d * 1.2, 1.6, .8)
def shake():
    rows = 8; r = np.floor(Y * rows); fy = Y * rows % 1; c = np.zeros((S, S, 3)); h = np.zeros((S, S)); g = noise(90, 3, 5, 3)
    for k in range(rows):
        e = np.sort(rng.random(9)); e = (np.arange(9) + rng.uniform(-.25, .25, 9)) / 9; i = np.searchsorted(e, X[0]) % 9; t = rng.uniform(.75, 1.2, 9)[i]; l = rng.uniform(-.10, .10, 9)[i]; dist = np.min(np.abs(((X[0][:, None] - e[None] + .5) % 1) - .5), axis=1); m = r[:, 0] == k; c[m] = (np.array([.40, .37, .34]) * t[:, None])[None] * (1 + .30 * g[m])[..., None]; q = fy[m] - l[None]; gap = np.exp(-(dist / .0035) ** 2)[None]; h[m] = np.clip(q, 0, 1) * 4 + g[m] * .5 - gap * 3; c[m] *= (1 - .75 * np.exp(-(np.clip(1 - np.abs(q - .0), 0, 9) - 1) ** 2 / .004))[..., None] * (1 - .8 * gap)[..., None] * (.62 + .5 * np.clip(q, 0, 1))[..., None]
    c = c[::-1]; h = h[::-1]; return pack(c, h, .8, .88)
def fur():
    w = noise(5, 5, 7, 2) * .05; n = nd.map_coordinates(noise(150, 9, 8, 2), [(Y * S) % S, ((X + w) * S) % S], order=1, mode='grid-wrap'); m = nd.map_coordinates(noise(60, 5, 9, 2), [(Y * S) % S, ((X + w) * S) % S], order=1, mode='grid-wrap'); return pack(np.clip(np.array([.60, .60, .60]) * (1 + .55 * n + .35 * m)[..., None], .04, 1), n + m, 1.3, .96)
def ice():
    a = noise(4, 4, 11, 5); c = np.array([.56, .68, .73]) * (1 + .14 * a)[..., None]; pts = rng.random((26, 2)); d = np.stack([np.hypot((X + .03 * a - p[0] + .5) % 1 - .5, (Y + .03 * np.roll(a, 90, 0) - p[1] + .5) % 1 - .5) for p in pts]); d.sort(0); cr = np.exp(-((d[1] - d[0]) / (.0009 + .003 * np.clip(noise(5, 5, 15, 3) + .4, 0, 1.2))) ** 2) * np.clip(.4 + 1.2 * noise(4, 4, 16, 2), .1, 1); cr2 = np.exp(-((d[2] - d[1]) / .004) ** 2) * .5; c = c * (1 - .12 * cr2)[..., None] + np.array([.38, .36, .34]) * cr[..., None]; w = np.clip(noise(7, 7, 12, 4) - .25, 0, 1); c = c * (1 - w[..., None]) + .90 * w[..., None]; return pack(c, a * .5 - cr * .8 + w, 1.0, np.clip(.16 + .75 * w + .3 * cr, 0, 1))
def carve():
    """a running band of two beasts' ribbons plaited over and under, cut into dark oak: ours, in the manner of a thousand door jambs"""
    h = np.full((S, S), -1.); own = np.full((S, S), -1.); T = np.linspace(0, 1, 1400, endpoint=False); paths = []
    for p in range(3): f = p / 3; x = .5 + .30 * np.sin(TAU * (T * 1 + f)) + .07 * np.sin(TAU * (T * 3 + f)); y = T; paths.append((x, y, p))
    from scipy.spatial import cKDTree
    for x, y, p in paths:
        P = np.column_stack([np.r_[x, x, x], np.r_[y - 1, y, y + 1]]); d, i = cKDTree(P).query(np.column_stack([X.ravel(), Y.ravel()])); d = d.reshape(S, S); t = T[i.reshape(S, S) % 1400]; z = np.cos(TAU * (t * 2 + p / 3 * 2 + .13)) * .35; w = .058 + .016 * np.sin(TAU * (t * 2 + p * .4)); prof = np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1)); ridge = -.30 * np.exp(-((d - w * .62) / .006) ** 2); v = np.where(d < w, prof * .8 + z + 1.2 + ridge, -1); m = v > h; h = np.where(m, v, h); own = np.where(m, t, own)
    for k in range(4):                                      # tendrils off the ribbons
        cx, cy = (.12 if k % 2 else .88), .12 + k * .25; a = np.arctan2(Y - cy, X - cx); r = np.hypot(X - cx, Y - cy); sp = np.abs((r / .024 - a / TAU + 40) % 1 - .5); v = np.where(r < .085, (sp < .27) * .8, -1); h = np.maximum(h, np.where(h > -.5, h, v))
    e = (X < .035) | (X > .965); h = np.where(e, .9, h); h = nd.gaussian_filter(h, 1.6, mode='wrap'); g = noise(70, 4, 14, 3); hi = np.clip((h + 1) / 2.4, 0, 1); c = np.array([.375, .30, .235]) * (.50 + .66 * hi)[..., None] * (1 + .22 * g)[..., None]; return pack(c, h * 5 + g * .4, .55, np.clip(.85 - .3 * hi, 0, 1))
# name, source ('+' = in the extra folder, '*' = drawn here), metres a tile covers, saturation kept, mean brightness wanted, roughness x, +, turned a quarter
L = [('ROCK', '+rock_face_03', 2.7, .30, .40, 1, 0), ('CLIFF', '+rock_face', 3.4, .30, .36, 1, 0), ('MUD', 'mud', 1.3, .7, .30, 1, 0), ('PEBBLE', '+clean_pebbles', 1.6, .45, .44, 1, 0), ('GRASS', '+leafy_grass', 2.4, .55, .36, 1, 0), ('TURF', '+rocky_terrain_02', 34, .75, .35, 1, 0),
     ('PLANKS', '+weathered_planks', 1.8, .75, .40, 1, 0), ('TIMBER', 'timber', .5, .75, .38, 1, 0), ('BARK', '+pine_bark', 1.2, .35, .34, 1, 0), ('BIRCH', '*birch', 1.0, 1, None, 1, 0), ('STONE', 'fieldstone', 2, .5, .42, 1, 0), ('THATCH', '+thatch_roof_angled', 1.8, .8, .40, 1, 0),
     ('DAUB', 'plaster', 2.5, .5, .58, 1, 0), ('SHAKE', '*shake', 1.9, 1, None, 1, 0), ('SNOW', '+snow_02', 3.2, .2, .82, .8, 0), ('ICE', '*ice', 5, 1, None, 1, 0), ('IRON', '+rusty_metal_04', 1.1, .28, .30, .8, 0), ('PLATE', '+metal_plate_02', 2, .55, .36, .75, 0),
     ('WOOL', '+poly_wool_herringbone', .5, .2, .56, 1, 0), ('PAINT', '+leather_white', .8, .0, .60, .8, 0), ('LEATHER', '+brown_leather', .7, .6, .34, .9, 0), ('FUR', '*fur', .6, 1, None, 1, 0), ('SAND', '+damp_beach_sand', 2.2, .6, .40, 1, 0), ('CARVE', '*carve', .62, 1, None, 1, 0)]
COLS = 4; ROWS = -(-len(L) // COLS); A = Image.new('RGB', (COLS * S, ROWS * S)); N = Image.new('RGB', (COLS * S, ROWS * S)); info = []
def ex(n, k): return next(os.path.join(SRC, f'{n}.{k}.{e}') for e in ('jpg', 'png') if os.path.exists(os.path.join(SRC, f'{n}.{k}.{e}')))
for i, (name, src, m, sat, mean, rk, ra) in enumerate(L):
    if src[0] == '*': s, nr = globals()[src[1:]]()
    else:
        if src[0] == '+':
            a = Image.open(ex(src[1:], 'alb')).convert('RGB').resize((S, S), Image.LANCZOS); n = np.asarray(Image.open(ex(src[1:], 'nor')).convert('RGB').resize((S, S), Image.LANCZOS), float); r = Image.open(ex(src[1:], 'rough')); r = np.asarray(r.convert('L') if r.mode != 'I;16' else Image.fromarray((np.asarray(r) / 257).astype('uint8')), float); r = np.asarray(Image.fromarray(r.astype('uint8')).resize((S, S), Image.LANCZOS), float)
            nr = np.dstack([n[..., 0], n[..., 1], r])
        else:
            p = os.path.join(SCANS, src + '.512'); a = Image.open(p + '.alb.webp').convert('RGB').resize((S, S), Image.LANCZOS); nr = np.asarray(Image.open(p + '.nr.webp').convert('RGB').resize((S, S), Image.LANCZOS), float).copy()
        c = (np.asarray(a, float) / 255) ** 2.2; g = c @ [.3, .59, .11]; c = g[..., None] + (c - g[..., None]) * sat; s = np.clip(c, 0, 1) ** (1 / 2.2)
        # even out slow light and dark across a tile, so repeats do not show from far off
        b = np.asarray(Image.fromarray((np.clip(s.mean(2), 0, 1) * 255).astype('uint8')).resize((8, 8), Image.BOX).resize((S, S), Image.BICUBIC), float) / 255; s = s * (b.mean() / np.maximum(.05, b))[..., None] ** .55
        if mean: s = s * mean / s.mean()
        if name == 'GRASS': s = s * [.98, 1.10, .74]
        if name == 'SNOW': s = 1 - (1 - np.clip(s, 0, 1)) * np.array([.78, .66, .55]); s = nd.gaussian_filter(s, (1.2, 1.2, 0), mode='wrap') * .8 + s * .2
    nr = np.array(nr, float); nr[..., 2] = np.clip(nr[..., 2] * rk + ra, 0, 255); at = ((i % COLS) * S, (i // COLS) * S); A.paste(Image.fromarray((np.clip(s, 0, 1) * 255 + .5).astype('uint8')), at); N.paste(Image.fromarray(np.clip(nr + .5, 0, 255).astype('uint8')), at); info.append(dict(name=name, m=m, mean=[round(float(x), 3) for x in np.asarray(s).reshape(-1, 3).mean(0)]))
os.makedirs(OUT, exist_ok=True); A.save(os.path.join(OUT, 'world.alb.webp'), quality=76, method=6); N.save(os.path.join(OUT, 'world.nr.webp'), quality=80, method=6); json.dump(info, open(os.path.join(HERE, 'layers.json'), 'w'), indent=0)
for f in ('world.alb.webp', 'world.nr.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
print(json.dumps([l[0] for l in L]))
