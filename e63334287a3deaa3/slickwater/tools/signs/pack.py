#!/usr/bin/env python3
"""python3 -I pack.py <folder make.js wrote to> <assets/tex> [sheets, for several at once]: signs0.webp to signs5.webp (2048) and the same .low.webp (1024).

Each is a sheet of distances: how far every point is from the edge of a letter, 0.5 at the edge, more inside; RANGE pixels to either end.
The shader (js/city/shopfront.js) draws letters from it that stay sharp close up, and their outline, glow and thickness.
Sheets 0 to 4: 128 names each, 512 x 64, four across. Sheet 5, from the top: 48 upright signs (the same cells, lying on their side),
64 square ones of 256 x 128, 32 pictures of 128 x 128."""
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
Image.MAX_IMAGE_PIXELS = None; RANGE = 9.0; Q = 4; src, dst = sys.argv[1:3]
def field(a, cw, ch):
    """distances cell by cell, so one sign never sees its neighbour"""
    H, W = a.shape; out = np.zeros((H // Q, W // Q), np.float32); cw *= Q; ch *= Q
    for y in range(0, H, ch):
        for x in range(0, W, cw):
            c = a[y:y + ch, x:x + cw] > 127
            if not c.any(): continue
            c = np.pad(c, Q * 10); d = (edt(c) - edt(~c))[Q * 10:-Q * 10, Q * 10:-Q * 10] / Q
            out[y // Q:(y + ch) // Q, x // Q:(x + cw) // Q] = d.reshape(ch // Q, Q, cw // Q, Q).mean((1, 3))
    return out
def load(n): return np.asarray(Image.open(src + '/sheet_%s.png' % n).convert('L'))
if __name__ == '__main__':
    for i in [int(k) for k in sys.argv[3:]] or range(6):
        if i < 5: f = np.concatenate([field(load('f%02d' % k), 512, 64) for k in range(i * 4, i * 4 + 4)])
        else:
            f = np.concatenate([field(load('t'), 512, 64), field(load('q'), 256, 128), field(load('i'), 128, 128)])
        assert f.shape == (2048, 2048), f.shape
        g = Image.fromarray(np.clip((f / RANGE * 0.5 + 0.5) * 255 + 0.5, 0, 255).astype(np.uint8)); 
        for name, im in (('', g), ('.low', g.resize((1024, 1024), Image.BOX))):
            p = dst + '/signs%d%s.webp' % (i, name); im.convert('RGB').save(p, 'WEBP', quality=88, method=6); print(p, os.path.getsize(p) // 1024, 'KB')
