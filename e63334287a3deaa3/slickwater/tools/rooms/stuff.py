"""Things many rooms have, made with the kit, and the drawing of their signs, papers and dirt. Everything named here is invented."""
import math, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from kit import WORK, rot, SURF, lin
PI = math.pi
# ------------------------------------------------------------------ drawing
def font(n, s, w=None):
    f = ImageFont.truetype(f'{WORK}/fonts/{n}.ttf', int(s))
    if w:
        try: f.set_variation_by_axes([w])
        except Exception: pass
    return f
def pic(w, h, bg='#ffffff'): im = Image.new('RGB', (int(w), int(h)), bg); return im, ImageDraw.Draw(im)
def text(d, xy, s, f, fill, anchor='mm', **k): d.text(xy, s, font=f, fill=fill, anchor=anchor, **k)
def fit(d, s, name, w, h, wt=None):   # the largest size at which s fits w by h
    z = h
    while z > 6:
        f = font(name, z, wt); b = d.textbbox((0, 0), s, font=f)
        if b[2] - b[0] <= w and b[3] - b[1] <= h: return f
        z -= max(1, z * .04)
    return font(name, 6, wt)
def worn(im, seed=1, k=.25, col=(120, 105, 85)):   # rubbed and dirty
    r = np.random.default_rng(seed); w, h = im.size; n = np.zeros((h, w))
    for s, a in ((8, .5), (24, .3), (90, .2)): g = r.random((max(2, h * s // max(w, h) + 2), max(2, w * s // max(w, h) + 2))); n += a * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255
    n = np.clip((n - .5) * 3.2, 0, 1)[..., None] * k; a = np.asarray(im).astype(float); return Image.fromarray((a * (1 - n) + np.array(col) * n).clip(0, 255).astype(np.uint8))
def sign(w, h, bg, lines, border=None, seed=None):   # lines: [(text, font, colour, middle y 0..1, height 0..1)]
    im, d = pic(w, h, bg)
    if border: d.rounded_rectangle([h * .04, h * .04, w - h * .04, h - h * .04], h * .07, outline=border, width=max(2, int(h * .025)))
    for t, f, c, y, k in lines: text(d, (w / 2, h * y), t, fit(d, t, f, w * .9, h * k), c)
    return worn(im, seed, .16) if seed else im
def blob(w, h, seed, dark=.6, n=60, soft=5, col=(40, 34, 28)):   # a spill, for a mul decal: white where there is nothing
    r = np.random.default_rng(seed); m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for i in range(n): a, q = r.random() * 6.28, r.random() ** 1.5 * .36; s = (1 - q * 2.2) * .13 * r.random() + .006; x, y = w * (.5 + math.cos(a) * q), h * (.5 + math.sin(a) * q); d.ellipse([x - s * w, y - s * h, x + s * w, y + s * h], fill=int(120 + 135 * r.random()))
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(soft))).astype(float)[..., None] / 255 * dark; return Image.fromarray((255 * (1 - m) + np.array(col) * m).astype(np.uint8))
def drip(w, h, seed, dark=.5, col=(60, 48, 36)):   # streaks that run down from the top edge
    r = np.random.default_rng(seed); m = np.zeros((h, w))
    for i in range(int(w / 5)): x, l, s, a = r.random() * w, h * r.random() ** 1.6, 1 + r.random() * 4, r.random(); X = np.arange(w); m += a * np.exp(-((X - x) / s) ** 2)[None] * np.clip(1 - np.arange(h) / max(l, 1), 0, 1)[:, None]
    e = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * .1), 0, 1); m = np.clip(m, 0, 1)[..., None] * dark * e[None, :, None]; return Image.fromarray((255 * (1 - m) + np.array(col) * m).clip(0, 255).astype(np.uint8))
def foot(w=256, h=64, seed=3, dark=.45, col=(52, 44, 36)):   # the dirt along the foot of a wall: dark at the bottom
    r = np.random.default_rng(seed); g = np.asarray(Image.fromarray((r.random((4, 24)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.; y = np.arange(h)[:, None] / h; m = (np.clip(y * 1.25 - .25 - g * .35, 0, 1) ** 1.3)[..., None] * dark; e = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / 10, 0, 1)[None, :, None]; m = m * e; return Image.fromarray((255 * (1 - m) + np.array(col) * m).clip(0, 255).astype(np.uint8))
def tracks(w, h, seed, dark=.4):
    r = np.random.default_rng(seed); X = np.arange(w)[None] / w; Y = np.arange(h)[:, None] / h; g = np.asarray(Image.fromarray((r.random((12, 6)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.
    m = np.exp(-(((X - .5 - .05 * np.sin(Y * 5)) / .3) ** 6)) * (.55 + .45 * (np.sin(X * 60) > -.2)) * g * np.clip(np.minimum(Y, 1 - Y) * 6, 0, 1); m = m[..., None] * dark; return Image.fromarray((255 * (1 - m) + np.array([28, 27, 26]) * m).clip(0, 255).astype(np.uint8))
# ------------------------------------------------------------------ dirt on floors and walls
def stain(R, img, x, z, w, d, yaw=0, y=.004, **k):
    q = rot(yaw); p = lambda a, b: q @ np.array([a, 0, b]) + [x, y, z]; R.decal(img, p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2), mul=True, **k)
def wallpic(R, img, x, y, z, w, h, yaw, off=.012, **k):   # flat on a wall, its face looking along yaw; x, y, z: its middle on the wall
    q = rot(yaw); p = lambda a, b: q @ np.array([a, b, off]) + [x, y, z]; return R.decal(img, p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2), **k)
def footdirt(R, a, b, h=.35, key='foot', y=0, wallh=True):   # along the foot of a wall whose inside is on the left of a -> b, and on the floor before it
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); t = (b - a) / L; n = np.array([t[1], -t[0]]); im = foot(); m = max(1, round(L / 1.6))
    for i in range(m):
        p, q = a + t * L * i / m, a + t * L * (i + 1) / m; P = lambda v, o, yy: (v[0] + n[0] * o, y + yy, v[1] + n[1] * o)
        if wallh: R.decal(im, P(q, .009, 0), P(p, .009, 0), P(p, .009, h), P(q, .009, h), key=key, mul=True)
        R.decal(im, P(p, .0, .003), P(q, .0, .003), P(q, h * 1.2, .003), P(p, h * 1.2, .003), key=key, mul=True)
# ------------------------------------------------------------------ light fittings
def strip(R, x, y, z, yaw=0, L=1.2, E=9, col='#eaf1ff', on=True, group='A', drop=0, guard=False, n=2):   # fluorescent batten, y: the ceiling
    with R.frame(x, y - drop, z, yaw):
        R.box(0, -.055, 0, L, .055, .16, 'paint', '#cfd2d0', bevel=.01, skip='t' if not drop else '')
        if drop:
            for s in (-1, 1): R.tube([(s * L * .38, 0, 0), (s * L * .38, drop, 0)], .004, 'iron', n=4, caps=False)
        for i in range(n):
            o = (i - (n - 1) / 2) * .08; R.tube([(-L / 2 + .04, -.075, o), (L / 2 - .04, -.075, o)], .013, 'paint', col if on else '#c9cbc6', n=6, glow=9 if on else 0, lamp=group if on else None)
            for s in (-1, 1): R.box(s * (L / 2 - .02), -.095, o, .035, .045, .035, 'plastic', '#d9d9d4', bevel=0)
        if on: w = .05 * n; R.lamp((-L / 2, -.10, -w), (L / 2, -.10, -w), (L / 2, -.10, w), (-L / 2, -.10, w), E * 4.5, col, group, show=False)
        if on and drop > .1: R.lamp((-L / 2, .004, w), (L / 2, .004, w), (L / 2, .004, -w), (-L / 2, .004, -w), E * .4, col, group, show=False)
def pendant(R, x, y, z, drop=1.0, r=.2, col='#2f4a3c', E=1.6, light='#ffe0b4', on=True, group='A', shape='bell', angle=75):   # a shade on a cord from the ceiling at y
    b = y - drop; prof = {'bell': [(r, 0), (r * .98, .03), (r * .72, r * .42), (r * .3, r * .72), (r * .2, r * .95), (.02, r * 1.05)], 'cone': [(r, 0), (.05, r * .8), (.02, r * .95)], 'globe': [(r * math.sin(a), -r * math.cos(a)) for a in [.12 + 2.9 * i / 9 for i in range(10)]], 'drum': [(r, 0), (r, r * .9), (.02, r * .9)]}[shape]
    R.tube([(x, b + r * .9, z), (x, y, z)], .005, 'rubber', '#1b1b1b', n=5, caps=False); R.cyl(x, y - .03, z, .05, .03, 'paint', '#d8d5cc', n=10)
    if shape == 'globe': R.lathe(prof, x, b, z, 'paint', light, 18, glow=2.6 if on else 0, lamp=group if on else None); 
    else: R.lathe(prof, x, b, z, 'enamel' if False else 'paint', col, 20); R.lathe([(p[0] * .985, p[1] + .002) for p in prof], x, b, z, 'paint', '#efe9da', 20, inside=True, glow=.9 if on else 0, lamp=group if on else None); R.lathe([(.002, r * .12), (.03, r * .2), (.034, r * .34), (.018, r * .55)], x, b, z, 'paint', light, 8, glow=14 if on else 0, lamp=group if on else None)
    E = E * 2.4
    if on: R.spot((x, b + (.0 if shape == 'globe' else r * .2), z), (0, -1, 0), E, light, 179 if shape == 'globe' else angle, .5, r * .5, group)
    if on and shape != 'globe': R.spot((x, b + r * 1.2, z), (0, 1, 0), E * .22, light, 125, .8, r * .6, group)
    if on and shape == 'globe': R.spot((x, b, z), (0, 1, 0), E * .8, light, 100, .6, r * .5, group)
def signlamp(R, x, y, out=.62, z=-.1, col='#22332d', E=.8, light='#ffd9a0'):   # a gooseneck lamp over the sign: its arm leaves the front at y and hangs its shade `out` in front
    n = 7; R.tube([(x, y, z)] + [(x, y + .16 * math.sin(math.pi * .75 * i / n), z - out * math.sin(math.pi / 2 * i / n)) for i in range(1, n + 1)], .013, 'out:iron', '#2b2b2a', n=6); R.lathe([(.001, 0), (.05, 0), (.05, .02), (.001, .02)], x, y - .01, z - .01, 'out:iron', '#2b2b2a', 8)
    b = y - .02; Z = z - out; pr = [(.15, 0), (.145, .015), (.08, .07), (.035, .1), (.03, .15), (.001, .16)]; R.lathe(pr, x, b, Z, 'out:paint', col, 14); R.lathe([(p[0] * .97, p[1] + .002) for p in pr[:4]], x, b, Z, 'out:paint', '#efe9da', 14, inside=True, glow=1.6)
    R.lathe([(.001, .0), (.028, .012), (.03, .035), (.015, .06)], x, b, Z, 'out:paint', light, 8, glow=8); k = lin(light); R.signs.append([round(float(v), 3) for v in (*R._p((x, b + .02, Z)), E, *(k / k.max()))])
def downlight(R, x, y, z, E=1.3, col='#ffe2bb', group='A', angle=48, r=.05): R.lathe([(r * 1.35, 0), (r * 1.35, .008), (r, .008)], x, y - .008, z, 'steel', '#d8d8d8', 12); R.cyl(x, y - .004, z, r, .002, 'paint', col, 12, glow=8, lamp=group); R.spot((x, y - .03, z), (0, -1, 0), E, col, angle, .6, r, group)
def exitsign(R, x, y, z, yaw):   # y its middle
    im, d = pic(192, 96, '#e8e4da'); text(d, (96, 50), 'EXIT', font('ArchivoBlack', 62), '#d01d1d')
    with R.frame(x, y, z, yaw): R.box(0, -.1, .03, .36, .2, .055, 'plastic', '#dddad2', bevel=.008); wallpic(R, im, 0, 0, .058, .33, .165, 0, off=.002, glow=1.5, key='exit'); R.lamp((-.15, -.07, .07), (.15, -.07, .07), (.15, .07, .07), (-.15, .07, .07), .6, '#ff8a70', 'B', show=False)
# ------------------------------------------------------------------ fittings on walls: x, y, z on the wall, looking along yaw
def switch(R, x, y, z, yaw, name=None):
    with R.frame(x, y, z, yaw): R.box(0, -.058, .004, .075, .116, .008, 'plastic', '#e9e6db', bevel=.003); R.box(0, -.014, .012, .012, .028, .014, 'plastic', '#f2efe6', bevel=.002, tilt=.35)
    if name: R.point(name, x, y, z, yaw, kind='switch')
def outlet(R, x, y, z, yaw):
    with R.frame(x, y, z, yaw):
        R.box(0, -.058, .003, .072, .116, .006, 'plastic', '#e9e6db', bevel=.002)
        for s in (-1, 1): R.box(0, s * .027 - .013, .0065, .032, .026, .002, 'plastic', '#cfcbbf', bevel=0)
def conduit(R, pts, r=.011, tint=None): R.tube(pts, r, 'steel', tint or '#a9adab', n=6)
def pipes(R, a, b, r, surf='paint', tint='#8c8f8a', hang=1.8, y1=None):   # a straight run with its hangers
    a, b = np.array(a, float), np.array(b, float); R.tube([a, b], r, surf, tint, n=10); L = np.linalg.norm(b - a); k = max(1, int(L / hang)); t = (b - a) / L
    for i in range(k + 1):
        p = a + t * (L * (i + .3) / (k + .6)); R.tube([p - t * .015, p + t * .015], r * 1.14, 'iron', n=10)
        if y1: R.tube([p + [0, r, 0], (p[0], y1, p[2])], .005, 'iron', n=4, caps=False)
def duct(R, a, b, w=.5, h=.35, tint='#a8adad', grille=2.4):   # a square air duct from a to b (along x or z), a and b: the middle
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); c = (a + b) / 2; yaw = math.atan2(-(b - a)[2], (b - a)[0]); 
    with R.frame(c[0], c[1], c[2], yaw):
        R.box(0, -h / 2, 0, L, h, w, 'steel', tint, bevel=.006)
        for i in range(1, int(L / 1.2) + 1): R.box(-L / 2 + i * L / (int(L / 1.2) + 1), -h / 2 - .012, 0, .03, h + .024, w + .024, 'steel', tint, bevel=.003)
        for i in range(int(L / grille)):
            x = -L / 2 + (i + .5) * L / int(L / grille); R.box(x, -h / 2 - .02, 0, .4, .02, .3, 'paint', '#d0d0ca', bevel=.004)
            for j in range(6): R.box(x, -h / 2 - .026, -.11 + j * .044, .36, .008, .018, 'iron', bevel=0, tilt=.5)
def beam(R, a, b, y, w=.16, h=.24, tint='#39443f'):   # a steel I beam under a ceiling at y, from a to b (x, z)
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); c = (a + b) / 2; yaw = math.atan2(-(b - a)[1], (b - a)[0])
    with R.frame(c[0], y, c[1], yaw): R.box(0, -h, 0, L, .016, w, 'paint', tint, bevel=.003); R.box(0, -h + .016, 0, L, h - .016, .012, 'paint', tint, bevel=0, skip='tb'); R.box(0, -.016, 0, L, .016, w, 'paint', tint, bevel=0, skip='t')
def radiator(R, x, z, yaw, L=.9, h=.62, tint='#d6d0c2'):
    with R.frame(x, 0, z, yaw):
        n = int(L / .07)
        for i in range(n):
            for d in (.06, .13): R.tube([((i - (n - 1) / 2) * .07, .09, d), ((i - (n - 1) / 2) * .07, h, d)], .021, 'paint', tint, n=7)
        for y in (.11, h - .02): R.box(0, y - .02, .095, L, .045, .12, 'paint', tint, bevel=.015)
        for s in (-1, 1): R.box(s * (L / 2 - .07), 0, .095, .03, .1, .1, 'paint', tint, bevel=.006)
        R.tube([(L / 2, .11, .095), (L / 2 + .09, .11, .095), (L / 2 + .09, 0, .095)], .012, 'brass', n=7)
    q = rot(yaw) @ np.array([0, 0, .1]); R.solid(x + q[0], 0, z + q[2], L, h, .16, yaw, 'metal', True)
# ------------------------------------------------------------------ doors: hung on the +x side of the opening seen from the side it looks to (yaw), opening away from it
def door(R, name, x, z, yaw, w=.92, h=2.08, style='panel', tint='#6b4a33', surf='paint', y=0, side=1, lock=None, both=True, th=.044, swing=None, sign=None, skin=None, **what):
    """x, z: the middle of the opening; its leaf turns round the edge on `side`. style: panel, flush, glazed, steel, wired, street (a shop's glass door). skin: a colour: its +z side is out in the street's light"""
    with R.frame(x, y, z, yaw), R.part(name, (side * w / 2, 0, 0), kind='door', w=w, h=h, side=side, swing=swing or 1.55, **({'lock': lock} if lock else {}), **what):
        s_ = lambda *a, **k: R.box(*a, **k); g = style in ('glazed', 'wired', 'street')
        if style in ('flush', 'steel'):
            R.box(0, .008, 0, w, h - .008, th, surf, tint, bevel=.003)
            if style == 'steel': R.box(0, .02, th / 2 + .001, w - .06, .25, .003, 'steel', bevel=0); R.box(0, .02, -th / 2 - .001, w - .06, .25, .003, 'steel', bevel=0)
        else:
            st = .1 if style != 'street' else .06; lo = .22 if style != 'street' else .16; mid = 1.0 if style != 'street' else None
            for sx in (-1, 1): R.box(sx * (w / 2 - st / 2), .008, 0, st, h - .008, th, surf, tint, bevel=.003)
            R.box(0, .008, 0, w - 2 * st, lo, th, surf, tint, bevel=.003); R.box(0, h - st, 0, w - 2 * st, st, th, surf, tint, bevel=.003)
            if mid:
                R.box(0, mid - .06, 0, w - 2 * st, .14, th, surf, tint, bevel=.003); R.box(0, lo + .02, 0, w - 2 * st - .03, mid - .06 - lo - .03, th * .55, surf, tint, bevel=.012); y0 = mid + .08
                if not g: R.box(0, y0, 0, w - 2 * st - .03, h - st - y0, th * .55, surf, tint, bevel=.012)
            else: y0 = lo
            if g: a = w / 2 - st; R.glass((-a, y0, 0), (a, y0, 0), (a, h - st, 0), (-a, h - st, 0), 'wired' if style == 'wired' else 'pane')
            if sign is not None: R.decal(sign, (-w / 2 + st + .1, 1.45, th * .5), (w / 2 - st - .1, 1.45, th * .5), (w / 2 - st - .1, 1.68, th * .5), (-w / 2 + st + .1, 1.68, th * .5))
        if skin: R.box(0, .01, th / 2 + .003, w - .006, h - .014, .004, 'out:paint', skin, bevel=0)
        hx = -side * (w / 2 - .07)
        for sz in ((1, -1) if both else (1,)):
            if style == 'street': R.tube([(hx, .95, sz * th / 2), (hx, .95, sz * .07), (hx, 1.35, sz * .07), (hx, 1.35, sz * th / 2)], .012, 'chrome', n=8)
            else: R.box(hx, .95, sz * (th / 2 + .003), .045, .16, .006, 'brass' if style == 'panel' else 'steel', bevel=.002); R.tube([(hx, 1.03, sz * th / 2), (hx, 1.03, sz * .062), (hx + side * .1, 1.03, sz * .062)], .009, 'brass' if style == 'panel' else 'steel', n=7)
        if style in ('steel', 'street'): R.box(side * (w / 2 - .22), h - .1, th / 2 + .03, .26, .06, .05, 'steel', bevel=.006)
        for yy in (.25, 1.05, 1.8): R.cyl(side * (w / 2 + .002), yy, th / 2, .008, .09, 'steel', n=6)
def sill(R, x, z, w, d, surf, tint, y=0):   # the floor in a doorway between two floors (tools/rooms/holes.py finds where it is missing): a hair lower than theirs, and in under them
    p, q = w / 2 + .05, d / 2 + .05; R.poly([(x - p, z - q), (x + p, z - q), (x + p, z + q), (x - p, z + q)], y - .004, surf, tint)
def frame(R, x, z, yaw, w=.92, h=2.08, th=.15, tint='#e4dfd2', surf='paint', arch=.075, y=0, solid=False):   # the casing round a doorway: in the middle of a wall th thick
    with R.frame(x, y, z, yaw):
        for s in (-1, 1):
            R.box(s * (w / 2 + .012), 0, 0, .024, h + .024, th + .004, surf, tint, bevel=0, skip='b')
            for o in (-1, 1): R.box(s * (w / 2 + arch / 2 + .01), 0, o * (th / 2 + .009), arch, h + .01 + arch, .018, surf, tint, bevel=.005, skip='b')
        R.box(0, h, 0, w, .024, th + .004, surf, tint, bevel=0)
        for o in (-1, 1): R.box(0, h + .01, o * (th / 2 + .009), w + .02, arch, .018, surf, tint, bevel=.005)
# ------------------------------------------------------------------ furniture
def bench(R, x, z, yaw, L=2.4, d=.7, h=.92, top='oldplanks', leg='#3c4a44', shelf=True, tt=None):   # a workbench, its back to -z
    with R.frame(x, 0, z, yaw):
        n = max(1, round(d / .18))
        for i in range(n): R.box(0, h - .05, -d / 2 + (i + .5) * d / n, L, .05, d / n - .004, top, tt or '#8a6b4b', bevel=.004)
        for s in (-1, 1):
            for o in (-1, 1): R.box(s * (L / 2 - .08), 0, o * (d / 2 - .07), .07, h - .05, .07, 'paint', leg, bevel=.004)
            R.box(s * (L / 2 - .08), .14, 0, .05, .05, d - .2, 'paint', leg, bevel=.003)
        for o in (-1, 1): R.box(0, h - .15, o * (d / 2 - .06), L - .22, .09, .035, 'paint', leg, bevel=.003)
        if shelf: R.box(0, .19, 0, L - .12, .022, d - .1, 'ply', '#a9865c', bevel=.002)
    R.solid(x, 0, z, L, h, d, yaw, 'wood', True)
def rack(R, x, z, yaw, L=1.8, d=.45, h=2.0, n=5, tint='#6d7672', deck='osb', solid=True, y0=.12):   # steel shelving; returns the heights of its shelves
    hs = [y0 + i * (h - y0 - .05) / (n - 1) for i in range(n)]
    with R.frame(x, 0, z, yaw):
        for sx in (-1, 1):
            for sz in (-1, 1): R.box(sx * (L / 2 - .02), 0, sz * (d / 2 - .02), .04, h, .04, 'paint', tint, bevel=.003)
        for y in hs:
            for sz in (-1, 1): R.box(0, y - .05, sz * (d / 2 - .012), L - .08, .05, .02, 'paint', tint, bevel=.003)
            R.box(0, y - .012, 0, L - .02, .014, d - .05, deck, bevel=.002)
    if solid: R.solid(x, 0, z, L, h, d, yaw, 'metal', True, see=False)
    return hs
def table(R, x, z, yaw, w=1.6, d=.8, h=.75, top='oak', tt=None, leg='paint', lt='#2a2a2a', r=.03):
    with R.frame(x, 0, z, yaw):
        R.box(0, h - .035, 0, w, .035, d, top, tt, bevel=.006)
        for s in (-1, 1):
            for o in (-1, 1): R.box(s * (w / 2 - .06), 0, o * (d / 2 - .06), r * 1.6, h - .035, r * 1.6, leg, lt, bevel=.003)
        for o in (-1, 1): R.box(0, h - .1, o * (d / 2 - .06), w - .16, .065, .02, leg, lt, bevel=.002)
    R.solid(x, 0, z, w, h, d, yaw, 'wood', True)
def picture(R, img, x, y, z, w, h, yaw, frame='#2c2018', mat=.05, surf='walnut', size=None, key=None):   # hung on a wall: x, y, z its middle
    with R.frame(x, y, z, yaw):
        for s in (-1, 1): R.box(s * (w / 2 + .012), -h / 2 - .024, .012, .024, h + .048, .024, surf, frame, bevel=.004); R.box(0, (h / 2 if s > 0 else -h / 2 - .024), .012, w, .024, .024, surf, frame, bevel=.004)
        if mat: R.quad((-w / 2, -h / 2, .007), (w / 2, -h / 2, .007), (w / 2, h / 2, .007), (-w / 2, h / 2, .007), 'paper', '#e9e4d6')
        wallpic(R, img, 0, 0, 0, w - 2 * mat, h - 2 * mat, 0, off=.009, size=size, key=key)
def books(R, x, y, z, yaw, L, seed=1, hmax=.26):   # a row of spines standing on y; x, z: its middle, backs to -z
    r = np.random.default_rng(seed); u = -L / 2; C = '#5b2b25 #27384a #3f4a35 #7a6a48 #2b2723 #8b3a2a #c8bda2 #3a2f4a #1f3d3a #a07f3e #6e6a62'.split()
    with R.frame(x, y, z, yaw):
        while u < L / 2 - .02:
            w, h, d = .015 + r.random() * .035, hmax * (.68 + .32 * r.random()), .13 + r.random() * .05
            if r.random() < .06: u += .03 + r.random() * .08; continue
            R.box(u + w / 2, 0, -.02 + d / 2 - .08, w - .001, h, d, 'paper', C[r.integers(len(C))], bevel=.002, skip='bn', tilt=0); u += w
def crates(R, x, z, yaw, n=(2, 2), name='plastic_crate_02', seed=1):
    lo, hi = R.size(name); w, h, d = hi - lo; r = np.random.default_rng(seed)
    for i in range(n[0]):
        for j in range(max(1, n[1] - (i % 2 and r.random() < .5))): q = rot(yaw) @ np.array([(i - (n[0] - 1) / 2) * (w + .03), 0, 0]); R.prop(name, x + q[0], j * h * .97, z + q[2], yaw + (r.random() - .5) * .12)
    R.solid(x, 0, z, n[0] * (w + .03), h * n[1], d, yaw, 'wood', True)
def camera(R, name, x, y, z, yaw, tilt=.35):   # on a wall at x, y, z; its lens looks along yaw. The part turns
    with R.frame(x, y, z, yaw):
        R.cyl(0, -.05, .01, .045, .1, 'plastic', '#d9d9d6', n=10); R.tube([(0, 0, .02), (0, 0, .12), (0, -.03, .16)], .014, 'plastic', '#d9d9d6', n=7)
        with R.part(name, (0, -.05, .17), kind='camera', tilt=tilt):
            R.box(0, -.09, .22, .085, .08, .22, 'plastic', '#e4e4e0', bevel=.012); R.box(0, -.008, .235, .1, .008, .27, 'plastic', '#d4d4d0', bevel=.003); R.tube([(0, -.05, .33), (0, -.05, .345)], .03, 'plastic', '#111214', n=12); R.box(.03, -.085, .331, .008, .008, .003, 'plastic', '#ff3020', bevel=0, glow=5)
def cardbox(R, x, y, z, w, h, d, yaw=0, tint='#a8845a', tape=True, label=None, solid=None, cover=False):
    R.box(x, y, z, w, h, d, 'paper', tint, yaw=yaw, bevel=.004, solid=solid, cover=cover)
    if tape:
        with R.frame(x, y, z, yaw): R.box(0, h - .0005, 0, w + .002, .0015, .05, 'plastic', '#b89a6a', bevel=0); R.box(0, h - .08, d / 2, .05, .08, .0015, 'plastic', '#b89a6a', bevel=0)

# ------------------------------------------------------------------ neon: a stroke alphabet, bent from glass tube
def _arc(cx, cy, rx, ry, a, b, n=7): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
STROKES = {   # each letter: its width and its strokes, 1 high
    'A': (.62, [[(0, 0), (.31, 1), (.62, 0)], [(.12, .36), (.5, .36)]]), 'B': (.56, [[(0, 0), (0, 1), (.28, 1)] + _arc(.28, .76, .24, .24, 90, -90) + [(0, .52)], [(.28, .52)] + _arc(.3, .26, .26, .26, 90, -90) + [(0, 0)]]),
    'C': (.6, [_arc(.36, .5, .36, .5, 48, 312, 12)]), 'D': (.6, [[(0, 0), (0, 1), (.2, 1)] + _arc(.2, .5, .4, .5, 90, -90, 10) + [(0, 0)]]), 'E': (.5, [[(.5, 1), (0, 1), (0, 0), (.5, 0)], [(0, .52), (.42, .52)]]), 'F': (.5, [[(.5, 1), (0, 1), (0, 0)], [(0, .52), (.42, .52)]]),
    'G': (.64, [_arc(.36, .5, .36, .5, 48, 330, 12) + [(.67, .46), (.4, .46)]]), 'H': (.58, [[(0, 0), (0, 1)], [(.58, 0), (.58, 1)], [(0, .52), (.58, .52)]]), 'I': (.0, [[(0, 0), (0, 1)]]), 'K': (.56, [[(0, 0), (0, 1)], [(.54, 1), (0, .42)], [(.17, .6), (.56, 0)]]), 'L': (.46, [[(0, 1), (0, 0), (.46, 0)]]),
    'M': (.76, [[(0, 0), (0, 1), (.38, .35), (.76, 1), (.76, 0)]]), 'N': (.6, [[(0, 0), (0, 1), (.6, 0), (.6, 1)]]), 'O': (.72, [_arc(.36, .5, .36, .5, 95, 455, 16)]), 'P': (.54, [[(0, 0), (0, 1), (.28, 1)] + _arc(.28, .73, .27, .27, 90, -90) + [(0, .46)]]), 'R': (.58, [[(0, 0), (0, 1), (.28, 1)] + _arc(.28, .73, .27, .27, 90, -90) + [(0, .46)], [(.28, .46), (.58, 0)]]),
    'S': (.54, [_arc(.28, .74, .25, .26, 35, 270, 9) + _arc(.27, .25, .27, .25, 90, -145, 9)]), 'T': (.6, [[(0, 1), (.6, 1)], [(.3, 1), (.3, 0)]]), 'U': (.6, [[(0, 1), (0, .3)] + _arc(.3, .3, .3, .3, 180, 360) + [(.6, 1)]]), 'W': (.86, [[(0, 1), (.2, 0), (.43, .7), (.66, 0), (.86, 1)]]), 'Y': (.6, [[(0, 1), (.3, .46), (.6, 1)], [(.3, .46), (.3, 0)]]),
    '2': (.54, [_arc(.27, .73, .27, .27, 165, -35, 9) + [(0, 0), (.56, 0)]]), '4': (.58, [[(.42, 0), (.42, 1), (0, .3), (.58, .3)]]), "'": (.0, [[(.02, 1), (0, .8)]]), ' ': (.3, [])}
def neonw(s, h, gap=.24): return sum(STROKES[c][0] + gap for c in s) * h - gap * h
def neon(R, s, x, y, z, yaw, h, col, r=.007, off=.03, out=False, glow=5, group='A', light=0, gap=.24):
    """s in neon, its middle at x, y, z on a wall that faces yaw, read from in front"""
    w = neonw(s, h, gap); u = -w / 2
    with R.frame(x, y, z, yaw):
        for c in s:
            cw, st = STROKES[c]
            for k in st: R.tube([(u + a * h, (b - .5) * h, off) for a, b in k], r, ('out:' if out else '') + 'paint', col, n=6, glow=glow, lamp=None if out else group)
            u += (cw + gap) * h
        if light: R.lamp((-w / 2, -h * .4, off + .02), (w / 2, -h * .4, off + .02), (w / 2, h * .4, off + .02), (-w / 2, h * .4, off + .02), light, col, group, show=False)
# ------------------------------------------------------------------ a diner's things
def stool(R, x, z, seat='#8e1c1a', h=.76):
    R.lathe([(0, 0), (.2, 0), (.2, .012), (.07, .035), (.035, .07), (.035, h - .1), (.09, h - .085), (.09, h - .07)], x, 0, z, 'chrome', None, 14)
    R.lathe([(.168, h - .075), (.18, h - .07), (.18, h - .04), (.168, h - .035)], x, 0, z, 'chrome', None, 18); R.lathe([(.17, h - .036), (.184, h - .015), (.165, h + .012), (.09, h + .026), (0, h + .028)], x, 0, z, 'leather', seat, 18); R.tube([(x + .15 * math.cos(a), .24, z + .15 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 15)], .008, 'chrome', n=5, caps=False); R.box(x, .235, z, .3, .008, .02, 'chrome', bevel=0); R.solid(x, 0, z, .34, h, .34, 0, 'metal')
def dchair(R, x, z, yaw, seat='#8e1c1a'):   # chromed tube and padded vinyl; it faces yaw
    with R.frame(x, 0, z, yaw):
        for s in (-1, 1): R.tube([(s * .19, 0, .19), (s * .185, .43, .17), (s * .185, .44, -.15), (s * .19, 0, -.22)], .011, 'chrome', n=6); R.tube([(s * .175, .44, -.14), (s * .18, .62, -.2), (s * .17, .86, -.26)], .011, 'chrome', n=6)
        R.box(0, .435, .01, .41, .06, .4, 'leather', seat, bevel=.022); R.box(0, .6, -.225, .37, .27, .045, 'leather', seat, bevel=.02, tilt=-.2); R.solid(0, 0, 0, .42, .85, .46, 0, 'metal')
def booth(R, z, wall=.34, seat='#8e1c1a', L=1.22, ends=(True, True), back='#651413'):   # a table and its two benches, against the wall at x = wall; z: its middle
    xm = wall + L / 2
    for s in (-1, 1):
        zb = z + s * .84; R.box(xm, 0, z + s * .56, L, .1, .42, 'steel', '#8d9090', bevel=0, skip='b'); R.box(xm, .1, z + s * .565, L, .22, .47, 'leather', back, bevel=.006); R.box(xm, 0, zb, L, 1.02, .07, 'leather', back, bevel=.01); R.box(xm, 1.02, zb, L + .02, .035, .1, 'chrome', bevel=.012)
        n = 5
        for i in range(n): R.box(wall + L * (i + .5) / n, .32, z + s * .55, L / n - .004, .13, .52, 'leather', seat, bevel=.03); R.box(wall + L * (i + .5) / n, .47, z + s * .765, L / n - .004, .52, .1, 'leather', seat, bevel=.035, tilt=0)
        R.solid(xm, 0, z + s * .58, L, .46, .52, 0, 'cloth'); R.solid(xm, 0, zb, L, 1.05, .12, 0, 'cloth', cover=True)
    dtable(R, wall + .57, z, 1.12, .66)
def dtable(R, x, z, w, d, top='#d9d3c2'):
    R.box(x, .715, z, w, .035, d, 'chrome', bevel=.008); R.box(x, .7185, z, w - .012, .034, d - .012, 'laminate2', top, bevel=.002, skip='b'); R.lathe([(.0, 0), (.24, 0), (.24, .012), (.05, .04), (.035, .08), (.035, .7), (.12, .712)], x, 0, z, 'chrome', None, 14); R.solid(x, .0, z, w, .75, d, 0, 'wood', cover=True)
def bottle(R, x, y, z, col, h=.17, r=.028, cap='#e9e4d8'): R.lathe([(0, 0), (r, 0), (r, h * .6), (r * .45, h * .82), (r * .4, h * .92)], x, y, z, 'plastic', col, 10); R.lathe([(r * .5, h * .9), (r * .5, h * .97), (0, h)], x, y, z, 'plastic', cap, 8)
def caddy(R, x, z, yaw=0, y=.753, menu='menu'):   # what stands on every table: napkins, salt, pepper, sugar, ketchup, a menu
    with R.frame(x, y, z, yaw):
        R.box(0, 0, 0, .1, .13, .075, 'chrome', bevel=.008); R.box(0, .02, .0385, .07, .09, .002, 'paper', '#f4f1ea', bevel=0); R.box(0, .02, -.0385, .07, .09, .002, 'paper', '#f4f1ea', bevel=0)
        for i, c in enumerate(('#e9e6de', '#4a4640')): R.lathe([(0, 0), (.018, 0), (.016, .055), (.016, .055)], .085, 0, -.03 + i * .05, 'plastic', c, 8); R.lathe([(.017, .055), (.017, .068), (.006, .078), (0, .078)], .085, 0, -.03 + i * .05, 'chrome', None, 8)
        R.lathe([(0, 0), (.034, 0), (.036, .09), (.03, .105)], -.1, 0, .015, 'plastic', '#ece7da', 10); R.lathe([(.032, .104), (.03, .12), (.012, .13), (.0, .13)], -.1, 0, .015, 'chrome', None, 10); bottle(R, .135, 0, 0, '#9c1d14')
        R.decal(menu, (-.09, .0, .062), (.05, .0, .062), (.05, .2, .045), (-.09, .2, .045)); R.decal(menu, (.05, .0, .066), (-.09, .0, .066), (-.09, .2, .049), (.05, .2, .049))
def mug(R, x, y, z, col='#ece6d8', full=True): R.lathe([(0, .004), (.034, 0), (.04, .02), (.041, .085), (.036, .085), (.036, .06)], x, y, z, 'enamel' if False else 'plastic', col, 12); R.tube([(x + .04, y + .068, z), (x + .066, y + .06, z), (x + .066, y + .03, z), (x + .04, y + .02, z)], .005, 'plastic', col, n=5, caps=False); R.cyl(x, y + .062, z, .035, .002, 'plastic', '#2c170c', 10) if full else None
def plate(R, x, y, z, r=.125, col='#ece7da'): R.lathe([(0, .004), (r * .6, .003), (r * .72, .008), (r, .02), (r * .98, .023), (r * .7, .012), (0, .009)], x, y, z, 'plastic', col, 18)
