"""What does a front really look like? The street fronts of a block, straightened out of the government's aerial photos.

The photos of the National Agriculture Imagery Program (USDA, public domain) are laid out for the ground only, so every building leans away from the
point the camera flew over and shows the walls on its near side. air.json knows for every 100 m of Manhattan south of 61st Street and for every flight how
far they lean (found by laying the City's roof edges on the picture's edges), so a front can be stood up straight again: a real elevation, in real colour,
0.3 to 0.6 m a pixel. Enough for: the brick's colour, windows in a floor, floors, ribbon or single windows, piers, setbacks, a light base, balconies,
awnings, fire escapes. Not enough for: signs, ornament.

    pip install rasterio                                                            once (and numpy, pillow)
    python3 -B tools/photos/air.py house <x> <z> <out.jpg>                          the fronts of the building at a point of the game's world
    python3 -B tools/photos/air.py strip <x0> <z0> <x1> <z1> <out.jpg> [height]     the whole front between two points on the building line, from the street
                                                                                    side read left to right (give the points in that order), 30 m high
    python3 -B tools/photos/air.py above <x> <z> <half> <out.jpg>                   the leaning pictures themselves, one a flight (roofs, setbacks, tanks, courts)
Every flight that shows the front is one row, the sharpest first (at most four): its name (state, year) and how many pixels it has for a metre. From about 0.8 a metre up you can
count floors and windows (nj_2023 has 3.3 along: window by window); under that it is good for the colour only. nj_2023 shows fronts that look west on the East Side above 38th Street,
fronts that look east on the West Side and Downtown; the others look elsewhere, so most fronts are in at least one.
Dark fronts lie in shade (uptown fronts always do); the 2015 pictures were taken in May, the others from July to November. Trees and lower neighbours across a narrow
street can hide the lowest floors. Use it to look and to measure; no picture goes into the repo. Pictures come from Microsoft's Planetary Computer.
"""
import json, math, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_USERAGENT='map-tools/1.0')
import rasterio
from rasterio.transform import Affine
from rasterio.warp import Resampling, reproject
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'landmarks'))
AIR = json.load(open(os.path.join(HERE, 'air.json'))); A = math.radians(29.009); SA, CA = math.sin(A), math.cos(A); FT = .3048; TOKEN = None; PIX = .4      # (a front with less than so many pixels a metre of height shows nothing but streaks)
def plane(x, z): return 988250 + (x * CA - z * SA) / FT, 215400 + (-x * SA - z * CA) / FT
def token():
    global TOKEN
    if not TOKEN: TOKEN = json.load(urllib.request.urlopen(urllib.request.Request('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip', headers={'User-Agent': 'map-tools/1.0'}), timeout=60))['token']
    return TOKEN
def picture(f, x0, z0, x1, z1):          # a piece of one flight, turned like the game: x to the right, z down
    res = f['res']; W, H = int((x1 - x0) / res) + 1, int((z1 - z0) / res) + 1; a, b, c = plane(x0, z0), plane(x0 + res, z0), plane(x0, z0 + res); T = Affine(b[0] - a[0], c[0] - a[0], a[0], b[1] - a[1], c[1] - a[1], a[1]); out = np.zeros((3, H, W), np.uint8)
    for u in f['files']:
        with rasterio.open('/vsicurl/' + u + '?' + token()) as d:
            t = np.zeros_like(out); reproject(rasterio.band(d, [1, 2, 3]), t, dst_transform=T, dst_crs='EPSG:2263', resampling=Resampling.cubic); m = ~out.any(0) & t.any(0); out[:, m] = t[:, m]
        if out.any(0).mean() > .999: break
    return out.transpose(1, 2, 0)
def lean(f, x, z):                       # shift and lean of a flight at a place: a point (x, y, z) shows at (x + ox + lx y, z + oz + lz y)
    b = np.array(f['blocks'], np.float64); d = np.hypot(b[:, 0] - x, b[:, 1] - z); i = int(np.argmin(d)); return None if d[i] > 110 else b[i, 2:6] / [10, 10, 1000, 1000]
def upright(f, a, b, y0, y1, ppm=10):    # the front from a to b (seen from the street: left to right), y0 to y1 metres high
    v = lean(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if v is None: return None, 0
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = (-(b[1] - a[1]) / L, (b[0] - a[0]) / L)      # out of the wall, towards the street
    ln = -(v[2] * n[0] + v[3] * n[1])                                                          # > 0: the roof leans away from the street, the front shows
    if ln < f['res'] * PIX: return None, ln
    nx, ny = int(L * ppm), int((y1 - y0) * ppm); t = (np.arange(nx) + .5) / nx; y = y1 - (np.arange(ny) + .5) / ppm
    X = a[0] + (b[0] - a[0]) * t[None] + v[0] + v[2] * y[:, None]; Z = a[1] + (b[1] - a[1]) * t[None] + v[1] + v[3] * y[:, None]; x0, z0 = X.min() - 2, Z.min() - 2
    p = picture(f, x0, z0, X.max() + 2, Z.max() + 2).astype(np.float32)
    if not p.any(): return None, ln
    u = np.clip((X - x0) / f['res'] - .5, 0, p.shape[1] - 1.01); q = np.clip((Z - z0) / f['res'] - .5, 0, p.shape[0] - 1.01); ui, qi = u.astype(int), q.astype(int); fu, fq = (u - ui)[..., None], (q - qi)[..., None]
    r = (p[qi, ui] * (1 - fu) + p[qi, ui + 1] * fu) * (1 - fq) + (p[qi + 1, ui] * (1 - fu) + p[qi + 1, ui + 1] * fu) * fq
    if (r.sum(-1) == 0).mean() > .3: return None, ln
    return r, ln
def bright(r):                           # stretched for the eye, the same for all three colours
    m = r.max(-1); m = m[m > 0]; k = 235 / max(60., np.percentile(m, 97) if len(m) else 60.); return np.clip(r * k, 0, 255).astype(np.uint8)
def sheet(fronts, out):                  # fronts: [(title, a, b, y0, y1)]
    rows = []
    for title, a, b, y0, y1 in fronts:
        g = []
        for name, f in AIR.items():
            r, ln = upright(f, a, b, y0, y1)
            if r is not None: g.append((ln / f['res'], '%s  %s  %.1f pixels a metre up, %.1f along' % (title, name, ln / f['res'], 1 / f['res']), r))
        rows += [(t, r) for _, t, r in sorted(g, key=lambda q: -q[0])[:4]] or [(title + '  no flight shows this front well', None)]
    W = max([700] + [r.shape[1] + 20 for _, r in rows if r is not None]); H = sum(24 + (r.shape[0] if r is not None else 0) for _, r in rows); im = Image.new('RGB', (W, H), (28, 28, 30)); d = ImageDraw.Draw(im); y = 0
    for t, r in rows:
        d.text((8, y + 6), t, fill=(255, 226, 120)); y += 22
        if r is not None: im.paste(Image.fromarray(bright(r)), (10, y)); y += r.shape[0]
        y += 2
    im.save(out, quality=90); print(out, im.size, *(t for t, _ in rows), sep='\n  ')
def house(x, z):                         # the street fronts of the building at a point: straight runs of its walls that face a street
    import tile
    best = None
    for tx in {int((x + s) // 256) for s in (-40, 40)}:
        for tz in {int((z + s) // 256) for s in (-40, 40)}:
            t = tile.load(tx, tz)
            if t is None or 'wX' not in t: continue
            ox, oz = tx * 256 + 128, tz * 256 + 128; j = 0
            for b in range(len(t['bI'])):
                n = t['bC'][b][0]; w = t['wX'][j:j + n] / 64. + [ox, oz, ox, oz]; y = t['wY'][j:j + n] / 64.; fl = t['wF'][j:j + n].reshape(-1); j += n; g = (fl & 3 > 0) & (fl & 3 < 3) & (np.hypot(w[:, 2] - w[:, 0], w[:, 3] - w[:, 1]) > 1)
                if not g.any(): continue
                m = w[g]; d = np.min(np.hypot(np.clip(x, np.minimum(m[:, 0], m[:, 2]), np.maximum(m[:, 0], m[:, 2])) - x, np.clip(z, np.minimum(m[:, 1], m[:, 3]), np.maximum(m[:, 1], m[:, 3])) - z)) + .02 * math.hypot(t['bX'][b][0] / 64. + ox - x, t['bX'][b][1] / 64. + oz - z)
                if best is None or d < best[0]: best = (d, w[g], y[g], t['bH'][b][0] / 64., (tx, tz, b))
    d, w, y, h, who = best; runs = []
    for a, q in sorted(zip(w.tolist(), y.tolist()), key=lambda p: -math.hypot(p[0][2] - p[0][0], p[0][3] - p[0][1])):
        L = math.hypot(a[2] - a[0], a[3] - a[1]); e = ((a[2] - a[0]) / L, (a[3] - a[1]) / L)
        for r in runs:      # on the line of a longer piece: the same front
            if r['e'][0] * e[0] + r['e'][1] * e[1] > .995 and all(abs((px - r['a'][0]) * r['e'][1] - (pz - r['a'][1]) * r['e'][0]) < 1.2 for px, pz in (a[:2], a[2:])):
                s = [(px - r['a'][0]) * r['e'][0] + (pz - r['a'][1]) * r['e'][1] for px, pz in (a[:2], a[2:])]; r['s'] = [min(r['s'][0], *s), max(r['s'][1], *s)]; r['y'] = max(r['y'], q[1]); break
        else: runs.append(dict(a=a[:2], e=e, s=[0, L], y=q[1]))
    print('building', who, 'main roof %.1f m' % h); out = []
    for r in sorted(runs, key=lambda r: r['s'][0] - r['s'][1])[:4]:
        if r['s'][1] - r['s'][0] < 4: continue
        p = [(r['a'][0] + r['e'][0] * s, r['a'][1] + r['e'][1] * s) for s in r['s'][::-1]]      # (in the tiles a wall runs from right to left, seen from the street)
        out.append(('%.1f m wide, looks %s' % (r['s'][1] - r['s'][0], 'uptown east downtown west'.split()[int(round(math.atan2(r['e'][1], r['e'][0]) / (math.pi / 2))) % 4]), p[0], p[1], 0, r['y'] + 1))
    return out
if __name__ == '__main__':
    k, v = sys.argv[1], sys.argv[2:]
    if k == 'house': sheet(house(float(v[0]), float(v[1])), v[2])
    elif k == 'strip': a, b = (float(v[0]), float(v[1])), (float(v[2]), float(v[3])); sheet([('', a, b, 0, float(v[5]) if len(v) > 5 else 30)], v[4])
    elif k == 'above':
        x, z, h = map(float, v[:3]); im = []
        for name, f in AIR.items():
            q = lean(f, x, z)
            if q is None: continue
            p = picture(f, x - h, z - h, x + h, z + h)
            if (p.sum(-1) == 0).mean() < .5: im.append((name, Image.fromarray(bright(p.astype(np.float32))).resize((640, 640), Image.BICUBIC), q))
        s = Image.new('RGB', (640 * min(3, len(im)), 640 * ((len(im) + 2) // 3)))
        for i, (n, p, q) in enumerate(im): ImageDraw.Draw(p).text((6, 6), '%s lean %.2f %.2f' % (n, q[2], q[3]), fill=(255, 226, 120)); s.paste(p, (i % 3 * 640, i // 3 * 640))
        s.save(v[3], quality=88); print(v[3], s.size)
