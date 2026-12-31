"""Surfaces of the rooms (floors, walls, cloth, metal): Poly Haven scans (CC0) and a few made here from numbers.

  python surfs.py WORK [name ...]      writes assets/rooms/tex/s_<name>.{1024,512,256}.webp, .{512,256}.nr.webp and surfs.json (metres a tile, mean colour)

Colour: sRGB, with its crevices darkened. nr: red, green: normal (y up the wall) · blue: roughness · alpha: 64 + metal * 189.
A surface's tint in a room is the average colour it should have, so one scan of plaster serves for every painted wall.
"""
import sys, os, json, numpy as np, concurrent.futures as cf
from PIL import Image, ImageFilter
sys.argv = sys.argv if len(sys.argv) > 1 else sys.argv + ['/tmp/rooms']
from props import get, OUT, WORK
# name: Poly Haven asset, metres a tile (0: its own size)
PH = { 'plaster': 'painted_plaster_wall', 'oldplaster': 'white_plaster_02', 'peeling': 'white_rough_plaster', 'brickwall': 'red_brick', 'oldbrick': 'brick_wall_001', 'paintbrick': 'painted_brick', 'garagefloor': 'garage_floor', 'smoothfloor': 'concrete_floor_worn_001',
  'concrete': 'brushed_concrete', 'planks': 'wood_floor_worn', 'oldplanks': 'old_wood_floor', 'herring': 'herringbone_parquet', 'laminate': 'laminate_floor_02', 'oak': 'oak_veneer_01', 'walnut': 'walnut_veneer', 'cherry': 'wood_table_001', 'ply': 'plywood', 'osb': 'oriented_strand_board',
  'panelling': 'dark_paneled_wood', 'lino': 'linoleum_brown', 'marble': 'marble_01', 'granite': 'granite_tile', 'oldtiles': 'worn_tile_floor', 'mosaic': 'marble_mosaic_tiles', 'shutter': 'painted_metal_shutter', 'corrugated': 'corrugated_iron_02', 'chequer': 'metal_plate', 'enamel': 'blue_metal_plate', 'rusty': 'green_metal_rust',
  'leather': 'leather_red_02', 'wool': 'poly_wool_herringbone', 'velvet': 'velour_velvet', 'carpet': 'dirty_carpet', 'rubber': 'rubber_tiles', 'denim': 'denim_fabric_03', 'terrazzo': 'terrazzo_tiles', 'whitetiles': 'long_white_tiles', 'greytiles': 'grey_tiles' }
SIZE = { 'leather': .7, 'velvet': .6, 'wool': .35, 'carpet': 1.2, 'oldbrick': 1.15 }
N = 1024
def noise(seed, oct=5, base=4, fall=.55, sx=1, sy=1):
    r = np.random.default_rng(seed); out = np.zeros((N, N)); a = 1
    for o in range(oct):
        n = base * 2 ** o; g = r.random((max(1, int(n * sy)), max(1, int(n * sx)))); im = Image.fromarray(np.pad(g, 3, mode='wrap').astype(np.float32)); h, w = g.shape; k = im.resize((round(N * (w + 6) / w), round(N * (h + 6) / h)), Image.BICUBIC); ox, oy = round(3 * N / w), round(3 * N / h)
        out += a * np.asarray(k)[oy:oy + N, ox:ox + N]; a *= fall
    out -= out.min(); return out / out.max()
def blur(a, s): f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None] ** 2; return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * s * s * f)).real
def nrm(h, k):   # height in metres * pixels a metre
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; z = np.ones_like(h); l = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / l, -dy / l, z / l], -1)
def tiles(nx, ny, gap, shift=0, bev=.006):   # distance picture of a wall of tiles: (id, 0 in the joint .. 1 on the face)
    y, x = np.mgrid[0:N, 0:N] / N; ry = np.floor(y * ny); xx = x * nx + shift * (ry % 2); ix = np.floor(xx) % nx; fx = xx % 1 / nx; fy = y * ny % 1 / ny; d = np.minimum(np.minimum(fx, 1 / nx - fx), np.minimum(fy, 1 / ny - fy)); return (ry * 31 + ix * 17), np.clip((d - gap / 2) / bev, 0, 1), d
def rnd(i, s): return (np.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1
def scratches(seed, n, L=160):
    from PIL import ImageDraw; r = np.random.default_rng(seed); im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, l, v = r.random() * N, r.random() * N, r.random() * 6.283, r.random() * L, int(60 + 195 * r.random())
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([x + ox, y + oy, x + ox + np.cos(a) * l, y + oy + np.sin(a) * l], fill=v)
    return np.asarray(im) / 255.
def made():   # name: (metres, colour 0..1 sRGB, height -> normal, roughness, metal)
    M = {}; g = noise(1); f = noise(2, 4, 32); st = lambda v: np.repeat(np.asarray(v)[..., None] if np.ndim(v) == 2 else np.full((N, N, 1), v), 3, -1)
    sc = scratches(3, 260); M['paint'] = (1.0, st(.80 + .035 * g + .02 * f - .05 * sc), nrm(f * .5 + g * .3, .35), .38 + .16 * g + .2 * sc, 0)
    br = noise(4, 5, 2, .8, 1, 64); M['steel'] = (.8, st(.70 + .06 * br + .03 * g), nrm(br, .5), .27 + .14 * br + .12 * g + .15 * scratches(5, 120), 1)
    M['chrome'] = (1, st(.86 + .02 * g), nrm(g, .1), .07 + .10 * g * g + .15 * scratches(6, 60), 1); M['brass'] = (1, st(.80 + .03 * g) * [1, .82, .5], nrm(g, .1), .2 + .15 * g, 1); M['iron'] = (.8, st(.30 + .06 * f + .05 * g), nrm(f, .8), .52 + .2 * g, .75)
    i, e, d = tiles(8, 16, .0035, .5, .004); c = .88 + .05 * rnd(i, 1); M['subway'] = (1.22, st(np.where(d < .0016, .52 - .12 * g, c - .03 * g)), nrm(e * 3, 1.2) + st(0) * 0 + np.stack([(rnd(i, 2) - .5) * .05, (rnd(i, 3) - .5) * .05, 0 * g], -1), np.where(d < .0018, .85, .09 + .1 * g), 0)
    i, e, d = tiles(4, 4, .0012, 0, .001); y, x = np.mgrid[0:N, 0:N] // 256; ck = (x + y) % 2; w = noise(7, 5, 3); s7 = scratches(8, 500, 90)   # vinyl squares, 30.5 cm
    M['check'] = (1.22, np.where(ck[..., None] > 0, st(.80 + .06 * w - .10 * s7 - .14 * np.clip(g - .55, 0, 1)) * [1, .97, .9], st(.13 + .06 * w + .12 * s7) * [1, .98, .97]) * st(np.where(d < .0007, .6, 1)), nrm(e * .8 + s7 * .3 + blur(noise(9, 4, 6), 3) * 6, .35), .20 + .25 * w + .25 * s7, 0)
    i, e, d = tiles(4, 4, .0012, 0, .001); M['vinyl'] = (1.22, st((.72 + .05 * rnd(i, 4) + .06 * w + .05 * (noise(10, 3, 90) - .5) - .07 * s7) * np.where(d < .0007, .62, 1)), nrm(e * .8 + s7 * .3, .35), .25 + .25 * w + .25 * s7, 0)
    y, x = np.mgrid[0:N, 0:N] / N; q = np.abs(np.sin((x + y) * np.pi * 8)) ** .5 * np.abs(np.sin((x - y) * np.pi * 8)) ** .5; M['quilt'] = (.8, st(.80 + .03 * g), nrm(q, 9), .16 + .12 * g, 1)
    i, e, d = tiles(2, 2, .016, 0, .003); p = noise(11, 3, 120); pit = np.clip((p - .60) * 6, 0, 1) * e; M['ceiling'] = (1.22, st(np.where(d < .0095, .82, .80 - .30 * pit + .03 * g - .05 * rnd(i, 5))), nrm(e * 6 - pit * 2, 1), .88, 0)
    y, x = np.mgrid[0:N, 0:N] / N; r = ((x * 40) % 1 - .5) ** 2 + ((y * 40) % 1 - .5) ** 2; h = r < .055; M['pegboard'] = (1.016, st(np.where(h, .07, .60 + .06 * f + .04 * g)) * [1, .84, .66], nrm(np.where(h, 0., 1.), 2), .75, 0)
    rib = np.abs(np.sin(y * np.pi * 14)); M['rollerdoor'] = (1.05, st(.74 + .05 * g - .22 * (rib < .12) - .06 * noise(12, 4, 3, .6, 3, .5)), nrm(rib ** .7 * 14, 1.1), .42 + .2 * g, 0)
    i, e, d = tiles(16, 16, .004, 0, .006); M['pennytile'] = (.6, st(np.where(d < .004, .42 - .1 * g, .84 + .06 * rnd(i, 1) - .05 * g)), nrm(e * 3, 1), np.where(d < .004, .85, .14 + .12 * g), 0)
    M['paper'] = (.5, st(.84 + .03 * f), nrm(f, .3), .85, 0); M['plastic'] = (.6, st(.80 + .02 * g), nrm(f, .2), .34 + .12 * g + .12 * sc, 0); M['laminate2'] = (.8, st(.78 + .05 * noise(13, 3, 150) + .03 * g), nrm(f, .1), .22 + .14 * g + .15 * scratches(14, 200), 0)
    i, e, d = tiles(6, 6, .007, 0, .005); w = noise(17, 5, 4); v = rnd(i, 6); k = (.80 + .20 * v + .10 * (w - .5) + .06 * (f - .5))[..., None]   # quarry tiles, 20 cm: fired red clay, no two the same, polished by a hundred years of shoes
    M['quarry'] = (1.2, np.where((d < .0035)[..., None], st(.46 + .08 * f) * [1, .9, .78], np.array([.66, .33, .22]) * k + np.array([.05, .02, 0]) * (rnd(i, 7) - .5)[..., None]), nrm(e * 2.2 + blur(noise(18, 4, 10), 4) * 2, .5) + np.stack([(v - .5) * .035, (rnd(i, 8) - .5) * .035, 0 * g], -1), np.where(d < .0035, .85, .20 + .22 * w + .10 * v), 0)
    M['rug'] = (1.0, st(.55 + .3 * noise(15, 3, 100) + .1 * g), nrm(noise(15, 3, 100), 3), .98, 0); M['corkboard'] = (.6, st(.50 + .35 * noise(16, 4, 40)) * [1, .76, .52], nrm(noise(16, 4, 40), 3), .95, 0)
    return M
def relief(im, to):
    # A shiny, nearly smooth surface is kept without loss: packed the usual way its relief is only the packing's own 16-pixel blocks, and chrome showed each one as a tile of a mosaic
    a = np.asarray(im).copy(); faint = a[..., :2].std((0, 1)).mean() < 5 and a[..., 2].mean() < 150
    if faint: a[..., 2] = a[..., 2] // 4 * 4 + 2; Image.fromarray(a, 'RGBA').save(to, lossless=True, method=6, exact=True)
    else: im.save(to, quality=78, method=5, exact=True, alpha_quality=20)
def save(n, col, nr, sz, tab):
    for s in (1024, 512, 256):
        c = col.resize((s, s), Image.LANCZOS); c.save(f'{OUT}/s_{n}.{s}.webp', quality=80, method=5)
        if s < 1024: relief(nr.resize((s, s), Image.LANCZOS), f'{OUT}/s_{n}.{s}.nr.webp')   # (rooms.js never asks for more)
    a = (np.asarray(col).astype(float) / 255) ** 2.2; q = np.asarray(nr).astype(float) / 255; tab[n] = [round(float(sz), 3)] + [round(float(v), 4) for v in a.mean((0, 1))] + [round(float(q[..., 2].mean()), 3), round(float((q[..., 3].mean() * 255 - 64) / 189), 2)]
def ph(n):
    a = PH[n]; j = json.load(open(get(f'https://api.polyhaven.com/files/{a}', f'{WORK}/src/s/{a}.json'))); info = json.load(open(get(f'https://api.polyhaven.com/info/{a}', f'{WORK}/src/s/{a}.info.json')))
    p = {}
    for k in ('Diffuse', 'nor_gl', 'arm', 'Rough', 'AO', 'Metal'):
        q = j.get(k) or (k == 'Diffuse' and next((j[x] for x in j if 'coll' in x.lower() or 'diff' in x.lower() or x.lower().startswith('col')), None))
        if q: p[k] = Image.open(get(q['1k']['jpg']['url'], f'{WORK}/src/s/{a}_{k}.jpg'))
    gr = lambda k, d: np.asarray(p[k].convert('L').resize((N, N))).astype(float) / 255 if k in p else np.full((N, N), d)
    if 'arm' in p: A = np.asarray(p['arm'].convert('RGB').resize((N, N))).astype(float) / 255; ao, ro, me = A[..., 0], A[..., 1], A[..., 2]
    else: ao, ro, me = gr('AO', 1), gr('Rough', .7), gr('Metal', 0)
    c = np.asarray(p['Diffuse'].convert('RGB').resize((N, N), Image.LANCZOS)).astype(float) * (.4 + .6 * ao[..., None]); no = np.asarray(p['nor_gl'].convert('RGB').resize((N, N))).astype(float)
    if n == 'paintbrick': c = c * .12 + c.mean(-1, keepdims=True) * .88   # (the photograph is of a blue wall: a cream one came out with teal joints)
    nr = np.dstack([no[..., 0], no[..., 1], ro * 255, 64 + np.round(me * 3) * 63]).clip(0, 255).astype(np.uint8); return n, Image.fromarray(c.clip(0, 255).astype(np.uint8)), Image.fromarray(nr, 'RGBA'), SIZE.get(n) or max(.2, info.get('dimensions', [2000])[0] / 1000)
if __name__ == '__main__':
    want = sys.argv[2:]; T = os.path.join(HERE := os.path.dirname(os.path.abspath(__file__)), 'surfs.json'); tab = json.load(open(T)) if os.path.exists(T) else {}
    os.makedirs(OUT, exist_ok=True)
    with cf.ThreadPoolExecutor(3) as ex:
        for f in [ex.submit(ph, n) for n in PH if not want or n in want]:
            try: save(*f.result(), tab)
            except Exception as e: print('FAILED', e)
    json.dump(tab, open(T, 'w'), indent=0, sort_keys=True)
    if not want or any(w not in PH for w in want):
        for n, (sz, c, no, ro, me) in made().items():
            if want and n not in want: continue
            no = no / np.linalg.norm(no, axis=-1, keepdims=True); q = np.dstack([no[..., 0] * .5 + .5, no[..., 1] * .5 + .5, np.broadcast_to(np.clip(ro, .03, 1), (N, N)), np.full((N, N), (64 + round(me * 3) * 63) / 255)]); save(n, Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), Image.fromarray((q * 255).clip(0, 255).astype(np.uint8), 'RGBA'), sz, tab)
    json.dump(tab, open(T, 'w'), indent=0, sort_keys=True); print(len(tab), 'surfaces')
