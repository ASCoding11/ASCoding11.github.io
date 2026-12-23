#!/usr/bin/env python3
"""Pack the scanned surfaces (fetch.py) into the files the game loads.

    python3 -I pack.py <folder fetch.py filled> <out: blacktie/assets/tex> [only these layers, with commas]     (needs numpy and Pillow)

For each layer of layers.json, a picture of three squares under each other (Medium 512, High 1024):
    1  colour, with the crevice shading (ambient occlusion) multiplied in
    2  red, green: the surface normal (OpenGL, y up the wall); blue: roughness
    3  height, stretched to the whole range (the land shader lets the taller material win where two meet)
and one of the first square alone, 512, for phones (Low). It prints the table js/scans.js carries: the real size of a
tile in metres, the mean colour (linear), which the shaders divide by so a surface can be given any tint, and the mean
roughness.
"flat" evens out blotches wider than a sixth of a tile, which are what gives a repeating texture away. "joint" darkens
whatever lies lower than what is round it (the joints of paving and masonry, the gaps between planks), which scans made
under soft light barely show; "gap" is how wide to look, as a share of the tile. "top" tones down single stones brighter
than so many times the average, which would come back in every tile.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def load(path, channels):
    im = Image.open(path)
    if im.mode.startswith('I'):
        a = np.asarray(im, np.float32) / 65535.0
        a = a[..., None]
    else:
        a = np.asarray(im.convert('RGB'), np.float32) / 255.0
    if a.shape[0] != a.shape[1]:
        a = a[:min(a.shape[:2]), :min(a.shape[:2])]
    return a[..., :3] if channels == 3 else a[..., :1]


def shrink(a, n):
    """halve until it is n wide (exact boxes, so the tile still meets itself at its edges)"""
    while a.shape[0] > n:
        a = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
    return a


def blur(a, sigma):
    """a wide wrapped blur, done in the frequency domain"""
    n = a.shape[0]
    f = np.fft.fftfreq(n)
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[..., c]) * g)) for c in range(a.shape[2])], -1)


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    total = {}
    for l in json.load(open(os.path.join(HERE, 'layers.json'))):
        if len(sys.argv) > 3 and l['name'] not in sys.argv[3].split(','):
            continue
        d = os.path.join(src, l['name'])
        col = lin(load(d + '/color.jpg', 3))
        ao = load(d + '/ao.jpg', 1) if os.path.exists(d + '/ao.jpg') else np.ones_like(col[..., :1])
        nrm = load(d + '/normal.jpg', 3) * 2 - 1
        rough = load(d + '/rough.jpg', 1)
        hgt = load(d + '/height.jpg', 1)
        col = col * (1 - l['ao'] * (1 - ao))
        if l['flat']:
            wide = np.maximum(blur(col, col.shape[0] / 12.0), 1e-3)
            col = col * (wide.mean((0, 1)) / wide) ** l['flat']
        lo, hi = np.percentile(hgt, [1, 99])
        hgt = np.clip((hgt - lo) / max(hi - lo, 1e-3), 0, 1)
        if l.get('top'):
            lum = blur(col.mean(-1, keepdims=True), col.shape[0] * 0.006)
            most = l['top'] * lum.mean()
            col = col * np.where(lum > most, (most + (lum - most) * 0.15) / np.maximum(lum, 1e-4), 1)
        if l.get('joint'):
            deep = np.clip((blur(hgt, hgt.shape[0] * l.get('gap', 0.010)) - hgt - 0.02) / 0.14, 0, 1)
            col = col * (1 - l['joint'] * deep * deep * (3 - 2 * deep))
        mean = col.mean((0, 1))
        for n in (1024, 512):
            c = srgb(shrink(col, n))
            nn = shrink(nrm, n)
            nn = nn / np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-5)
            r = shrink(rough, n)
            h = shrink(hgt, n)
            sheet = np.concatenate([c, np.concatenate([nn[..., :2] * 0.5 + 0.5, r], -1), np.repeat(h, 3, -1)], 0)
            im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8))
            p = os.path.join(out, '%s.%d.webp' % (l['name'], n))
            im.save(p, 'WEBP', quality=80 if n == 512 else 76, method=6, use_sharp_yuv=True)
            total[n] = total.get(n, 0) + os.path.getsize(p)
            if n == 512:
                p = os.path.join(out, l['name'] + '.low.webp')
                # no relief is drawn on Low, so deep joints would be black holes there: `low` is the darkest they get, as
                # a share of the mean
                if l.get('low'):
                    q = shrink(col, n)
                    lum = q.mean(-1, keepdims=True)
                    q = q * ((lum ** 4 + (l['low'] * lum.mean()) ** 4) ** 0.25 / np.maximum(lum, 1e-4))
                    im = Image.fromarray((np.clip(srgb(q * mean / q.mean((0, 1))), 0, 1) * 255 + 0.5).astype(np.uint8))
                im.crop((0, 0, n, n)).save(p, 'WEBP', quality=74, method=6, use_sharp_yuv=True)
                total['low'] = total.get('low', 0) + os.path.getsize(p)
        print("    ['%s', %g, %.4f, %.4f, %.4f, %.2f]," % (l['name'], l['size'], mean[0], mean[1], mean[2], rough.mean()))
    print({k: '%.2f MB' % (v / 1e6) for k, v in total.items()})


main()
