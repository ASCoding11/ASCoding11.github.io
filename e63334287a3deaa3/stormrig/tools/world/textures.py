"""The world's surfaces: one sheet of 512 px tiles for colour, one for bumps and shine (normal x, y in red and green, roughness
in blue). js/mat.js cuts them into a texture array, so the whole world is one material and one draw call a chunk.
All CC0 scans: those already in ironveil/env/scans, and a few more from Poly Haven (CREDITS.md).

    python textures.py <folder with the extra scans> <out folder>"""
import sys, os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SCANS = os.path.join(HERE, '../../../ironveil/env/scans'); SRC, OUT = sys.argv[1], sys.argv[2]; S = 512
# name, source ('+' = in the extra folder), metres a tile covers, saturation kept, mean brightness wanted (None = as it is), roughness x, +
L = [('ROCK', '+rock_face_03', 2.7, .30, .40, 1, 0), ('CLIFF', '+rock_face', 3.4, .30, .36, 1, 0), ('MUD', 'mud', 1.3, .7, .30, 1, 0), ('GRAVEL', 'gravel', 2, .5, .42, 1, 0), ('GRASS', '+leafy_grass', 2.4, .55, .36, 1, 0),
     ('TURF', '+rocky_terrain_02', 34, .75, .35, 1, 0), ('PLANKS', 'planks', 2, .8, .40, 1, 0), ('TIMBER', 'timber', .5, .8, .40, 1, 0), ('PAINTWOOD', 'wood_painted', 1.6, .15, .62, 1, 0), ('BRICK', 'brick_sooty', 2, .8, .32, 1, 0),
     ('STONE', 'fieldstone', 2, .5, .44, 1, 0), ('ASHLAR', 'ashlar', 1.53, .45, .50, 1, 0), ('PLASTER', 'plaster', 2.5, .3, .74, 1, 0), ('SLATE', 'slate', 3, .6, .34, 1, 0), ('COBBLES', 'cobbles', 1, .6, .36, 1, 0),
     ('CONCRETE', 'concrete', 3, .5, .52, 1, 0), ('RUST', '+rusty_metal_04', 2, .8, .34, .9, 0), ('PLATE', '+metal_plate_02', 2, .55, .34, .85, 0), ('CORRUG', '+corrugated_iron_02', 2.7, .4, .44, .8, 0), ('PAINT', '+blue_metal_plate', 2.5, .0, .60, 1, 0)]
COLS = 4; ROWS = -(-len(L) // COLS); A = Image.new('RGB', (COLS * S, ROWS * S)); N = Image.new('RGB', (COLS * S, ROWS * S)); info = []
def ex(n, k): return next(os.path.join(SRC, f'{n}.{k}.{e}') for e in ('jpg', 'png') if os.path.exists(os.path.join(SRC, f'{n}.{k}.{e}')))
for i, (name, src, m, sat, mean, rk, ra) in enumerate(L):
    if src[0] == '+':
        a = Image.open(ex(src[1:], 'alb')).convert('RGB').resize((S, S), Image.LANCZOS); n = np.asarray(Image.open(ex(src[1:], 'nor')).convert('RGB').resize((S, S), Image.LANCZOS), float); r = Image.open(ex(src[1:], 'rough')); r = np.asarray(r.convert('L') if r.mode != 'I;16' else Image.fromarray((np.asarray(r) / 257).astype('uint8')), float); r = np.asarray(Image.fromarray(r.astype('uint8')).resize((S, S), Image.LANCZOS), float)
        nr = np.dstack([n[..., 0], n[..., 1], r])
    else:
        p = os.path.join(SCANS, src + '.512'); a = Image.open(p + '.alb.webp').convert('RGB').resize((S, S), Image.LANCZOS); nr = np.asarray(Image.open(p + '.nr.webp').convert('RGB').resize((S, S), Image.LANCZOS), float).copy()
    c = (np.asarray(a, float) / 255) ** 2.2; g = c @ [.3, .59, .11]; c = g[..., None] + (c - g[..., None]) * sat; s = np.clip(c, 0, 1) ** (1 / 2.2)
    # even out slow light and dark across a tile, so repeats do not show from far off
    b = np.asarray(Image.fromarray((np.clip(s.mean(2), 0, 1) * 255).astype('uint8')).resize((8, 8), Image.BOX).resize((S, S), Image.BICUBIC), float) / 255; s = s * (b.mean() / np.maximum(.05, b))[..., None] ** .55
    if mean: s = s * mean / s.mean()
    if name == 'GRASS': s = s * [.98, 1.12, .74]   # the scan is autumn grass; this coast is wet and green
    nr[..., 2] = np.clip(nr[..., 2] * rk + ra, 0, 255); at = ((i % COLS) * S, (i // COLS) * S); A.paste(Image.fromarray((np.clip(s, 0, 1) * 255 + .5).astype('uint8')), at); N.paste(Image.fromarray(np.clip(nr + .5, 0, 255).astype('uint8')), at); info.append(dict(name=name, m=m, mean=[round(float(x), 3) for x in s.reshape(-1, 3).mean(0)]))
os.makedirs(OUT, exist_ok=True); A.save(os.path.join(OUT, 'world.alb.webp'), quality=76, method=6); N.save(os.path.join(OUT, 'world.nr.webp'), quality=80, method=6); json.dump(info, open(os.path.join(HERE, 'layers.json'), 'w'), indent=0)
for f in ('world.alb.webp', 'world.nr.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
