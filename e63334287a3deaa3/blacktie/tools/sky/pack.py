#!/usr/bin/env python3
"""Pack the photographed skies (fetch.sh) into the pictures the game loads, and print the table js/render.js carries.

    python3 -I pack.py <folder fetch.sh filled> <out: blacktie/assets/sky>      (needs numpy and Pillow)

Each picture holds the sky above the horizon: across it goes once round, with the sun's direction in the middle; up it
goes from the horizon (bottom row) to straight up, with more rows near the horizon, where the player looks:

    height above the horizon = 90 degrees x (0.55 v + 0.45 v v)

Light is stored as s = (x / (x + 1)) ^ (1 / 2.2), so a white cloud, the glow round the sun and a deep blue all keep
their detail in 8 bits; the shader undoes it (SKY_GLSL). `lift` stretches the sky just above the horizon, which raises
a sun that stood at 2 or 5 degrees towards where the game's own sun is and makes the far clouds larger.

The printed table, all linear and relative to the picture's own strength:
    up      average light from the sky on level ground (without the sun): the colour of the sky fill
    ring    the haze: the sky's colour all the way round, 2 to 7 degrees and 18 to 32 degrees up, each as sixteen colours,
            one every 22.5 degrees from left to right with the sun at number 8. (A low sun is far too sharp a peak for a
            few waves: they swing below nothing beside it and glow on the side away from it)
"""
import os, sys
import numpy as np
from PIL import Image

SKIES = [   # name in the game, picture, lift near the horizon (1: none), strength, brightest value kept
    ('afternoon', 'kloofendal_48d_partly_cloudy_puresky', 0.85, 1.0, 14),
    ('golden', 'kloppenheim_06_puresky', 0.5, 1.0, 14),
    ('dusk', 'belfast_sunset_puresky', 0.42, 1.0, 14)]


def read(path):
    """a Radiance .hdr file as linear floats"""
    b = open(path, 'rb').read()
    i = b.index(b'\n\n') + 2
    e = b.index(b'\n', i)
    t = b[i:e].split()
    h, w, p = int(t[1]), int(t[3]), e + 1
    out, a = np.zeros((h, w, 4), np.uint8), np.frombuffer(b, np.uint8)
    for y in range(h):
        p += 4
        for c in range(4):
            x, row = 0, out[y, :, c]
            while x < w:
                n = b[p]
                p += 1
                if n > 128:
                    n -= 128
                    row[x:x + n] = b[p]
                    p += 1
                else:
                    row[x:x + n] = a[p:p + n]
                    p += n
                x += n
    f = out.astype(np.float32)
    return f[..., :3] * np.where(out[..., 3] > 0, np.exp2(f[..., 3] - 136.0), 0).astype(np.float32)[..., None]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for name, pic, lift, k, top in SKIES:
        a = read('%s/%s.4k.hdr' % (src, pic))
        h, w = a.shape[:2]
        lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        sy, sx = divmod(int(np.argmax(lum)), w)
        a = np.roll(a, w // 2 - sx, 1)
        el = (0.5 - (np.arange(h) + 0.5) / h) * 180
        # strength: the clear part of the sky (its darker third, 8 to 60 degrees up) comes out at 0.2 x k
        lum = np.roll(lum, w // 2 - sx, 1)
        a = a * (0.2 * k / np.percentile(lum[(el > 8) & (el < 60)], 35))
        for W, H, tag in ((4096, 640, ''), (2048, 320, '.low')):
            v = (np.arange(H) + 0.5) / H
            eg = 90 * (0.55 * v + 0.45 * v * v)
            ep = eg * (lift + (1 - lift) * smooth(0, 60, eg))
            y = np.clip((0.5 - ep / 180) * h - 0.5, 0, h - 1.001)
            y0 = y.astype(int)
            f = (y - y0)[:, None, None].astype(np.float32)
            s = a[y0] * (1 - f) + a[y0 + 1] * f
            if W < w:
                s = s.reshape(H, W, w // W, 3).mean(2)
            s = np.minimum(s, top)
            e = (s / (s + 1)) ** (1 / 2.2)
            p = '%s/%s%s.webp' % (out, name, tag)
            Image.fromarray((np.clip(e[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(p, 'WEBP', quality=90 if not tag else 84, method=6, use_sharp_yuv=True)
            size = os.path.getsize(p)
            if not tag:
                full, eg0 = s, np.radians(eg)
                de = np.gradient(eg0)
                sun = float(eg[np.argmax((s @ np.array([0.2126, 0.7152, 0.0722]))[:, W // 2 - 8:W // 2 + 8].max(1))])
                sz = size
        # the sky's light on level ground, without the few degrees round the sun
        az = (np.arange(4096) + 0.5) / 4096 * 2 * np.pi - np.pi
        near = np.cos(eg0)[:, None] * np.cos(az)[None] * np.cos(np.radians(sun)) + (np.sin(eg0) * np.sin(np.radians(sun)))[:, None] > np.cos(np.radians(5))
        wt = (np.cos(eg0) * np.sin(eg0) * de)[:, None] * ~near
        up = (full * wt[..., None]).sum((0, 1)) / wt.sum()
        rings = []
        for lo, hi in ((2, 7), (18, 32)):
            r = np.minimum(full[(np.degrees(eg0) > lo) & (np.degrees(eg0) < hi)].mean(0), 4)
            rings += list(np.roll(r, 128, 0).reshape(16, 256, 3).mean(1))
        f3 = lambda c: ', '.join('%.3f' % x for x in c)
        print('    %s: { up: [%s], ring: [%s] },   // sun at %.1f degrees, %d + %d KB' % (name, f3(up), ', '.join(f3(c) for c in rings), sun, sz // 1024, size // 1024))


main()
