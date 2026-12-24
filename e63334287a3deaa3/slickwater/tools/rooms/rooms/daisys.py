"""The street floor of Daisy's, the World's Biggest Store, on 34th Street: scent in the middle, coats on the left, hats and bags on the right, pearls and watches under glass, and at the back
the old wooden escalators. The building is js/city/landmarks/chelsea-herald.js (bigStore); the inside is our own, after department stores of the 1930s. js/rooms/daisys.js"""
from kit import *; from stuff import *; from grand import *; from cloth import *; from corner import till
from gems import showcase
W, ZE, C = 12.0, 27.0, 5.0; CX, CZ = (-6.2, 6.2), (6.5, 13.0, 19.5); WHI, PALE = '#ece7dc', '#d9d3c5'; RED = '#b3161f'; WD = '#8a5e38'; BR = '#c9a45c'
def scent(R, x, y, z, k, r):   # a bottle of it
    c = ('#e8b85a', '#e59a9a', '#8fc2b4', '#a88fce', '#e8d48a', '#7fa8d8')[k % 6]; h = .055 + .05 * r.random(); w = .026 + .014 * r.random()
    if k % 3: R.box(x, y, z, w * 1.7, h, w * 1.2, 'chrome', c, yaw=r.random() - .5, bevel=.004, glow=.12, skip='b')
    else: R.lathe([(w * .8, 0), (w, h * .35), (w * .4, h * .92), (0, h)], x, y, z, 'chrome', c, 8, glow=.12)
    R.box(x, y + h, z, .016, .022, .016, 'brass', GILT, bevel=.003, skip='b')
def island(R, x, z, seed):   # a round-ended counter one can walk round, a mirrored tower of bottles in its middle
    r = np.random.default_rng(seed); a, b = 1.25, 2.1; q = np.linspace(0, 2 * PI, 49); f = lambda t, k: (math.copysign(abs(math.cos(t)) ** .55, math.cos(t)) * (a - k), math.copysign(abs(math.sin(t)) ** .55, math.sin(t)) * (b - k))
    def band(k, y0, y1, surf, tint, **o):
        P = np.array([[(x + f(t, k)[0], y, z + f(t, k)[1]) for t in q] for y in (y0, y1)]); d = np.gradient(P[0], axis=0); N = np.stack([d[:, 2], 0 * q, -d[:, 0]], -1); u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[0], axis=0), axis=1))]); uv = np.stack([np.stack([u, 0 * u + y], -1) for y in (y0, y1)]) / SURF[surf][0]
        if (N[6] * (P[0][6] - np.array([x, y0, z]))).sum() < 0: N = -N
        c = np.cross(P[0, 7] - P[0, 6], P[1, 6] - P[0, 6]); 
        if np.dot(c, N[6]) < 0: P, N, uv = P[:, ::-1], N[::-1], uv[:, ::-1]
        R.grid(P, np.broadcast_to(N, P.shape), uv, surf, tint, **o)
    P2 = lambda k: [(x + f(t, k)[0], z + f(t, k)[1]) for t in q[:-1]]
    band(.08, 0, .1, 'rubber', '#1a1a1a'); band(0, .1, .74, 'paint', WHI); band(-.012, .74, .79, 'brass', BR); band(-.012, .96, 1.0, 'brass', BR); band(0, .79, .96, 'paint', '#f4ead2', glow=.55, lamp='A'); band(-.012, .12, .16, 'brass', BR); R.poly(P2(-.012), 1.0, 'marble', '#efeae0'); R.solid(x, 0, z, 2 * a - .2, 1.0, 2 * b - .2, 0, 'wood', cover=True)
    for i in range(3): h = .32; w = .92 - i * .2; L = 2.5 - i * .5; y = 1.0 + i * .3; R.box(x, y, z, w, .02, L, 'chrome', '#d6d9d8', bevel=.004); [R.box(x + sx * (w / 2 - .02), y, z + sz * (L / 2 - .02), .02, .3, .02, 'brass', BR, bevel=0) for sx in (-1, 1) for sz in (-1, 1) if i < 2]; [scent(R, x + s * (w / 2 - .055), y + .02, z + (j - (n - 1) / 2) * .135, j + i + int(s > 0), r) for n in (int((L - .1) / .135),) for s in (-1, 1) for j in range(n) if r.random() < .93]; R.box(x, y + .02, z, w - .24, .28, L - .24, 'chrome', '#e8ecec', bevel=.004)
    [scent(R, x + f(t, .16)[0], 1.0, z + f(t, .16)[1], i, r) for i, t in enumerate(np.linspace(0, 2 * PI, 44)[:-1]) if i % 11 > 2]
    for s in (-1, 1): R.lathe([(.07, 0), (.07, .01), (.012, .02), (.012, .16)], x + s * .85, 1.0, z + s * 1.2, 'brass', BR, 12); R.tube([(x + s * .85, 1.28, z + s * 1.2 - .01), (x + s * .85, 1.28, z + s * 1.2 + .01)], .125, 'brass', BR, n=20); [R.tube([(x + s * .85, 1.28, z + s * 1.2 + e * .011), (x + s * .85, 1.28, z + s * 1.2 + e * .012)], .11, 'chrome', '#f4f8fa', n=20) for e in (-1, 1)]
def daisyflower(R, x, y, z, r, yaw=0, n=11):   # paper, hung by a thread: the house's sign
    with R.frame(x, y, z, yaw):
        for i in range(n):
            t = i * 2 * PI / n; q, c = math.sin(t), math.cos(t); p = lambda u, v, d: (q * v + c * u, c * v - q * u, d); w = r * .24; R.quad(p(0, r * .2, .02), p(w, r * .66, .05), p(0, r, .02), p(-w, r * .66, .05), 'paper', '#fbf8f0', two=True)
        for s in (-1, 1): R.tube([(0, 0, 0), (0, 0, s * r * .16)], r * .27, 'paper', '#eab52e', n=14)
        R.tube([(0, r, 0), (0, C - y, 0)], .0035, 'steel', n=3, caps=False)
def hat(R, x, y, z, k, tint, s=1):
    prof = [[(.17, 0), (.172, .008), (.1, .016), (.095, .07), (.08, .115), (.05, .125), (0, .115)], [(.2, .01), (.205, .02), (.1, .012), (.098, .05), (.085, .09), (0, .105)], [(.105, 0), (.112, .03), (.1, .08), (.06, .115), (0, .125)]][k % 3]; R.lathe([(a * s, b * s) for a, b in prof], x, y, z, 'wool', tint, 18)
    if k % 3 < 2: R.lathe([(.1025 * s, .018 * s), (.1 * s, .045 * s)], x, y, z, 'velvet', ('#1c1a1e', '#8e2a2e', '#e8dcc0')[k % 3], 18)
def bag(R, x, y, z, yaw, tint, k=0, s=1):
    with R.frame(x, y, z, yaw):
        w, h, d = [(.3, .2, .11), (.24, .24, .12), (.36, .24, .13)][k % 3]; w, h, d = w * s, h * s, d * s; R.box(0, 0, 0, w, h, d, 'leather', tint, bevel=.025); R.box(0, h * .5, d / 2 + .001, w * .97, h * .5, .012, 'leather', tint, bevel=.005); R.box(0, h * .48, d / 2 + .012, .035, .028, .01, 'brass', GILT, bevel=.004); R.tube([(w * .32 * math.cos(t), h - .01 + h * .62 * math.sin(t), 0) for t in np.linspace(0, PI, 9)], .008, 'leather', tint, n=5, caps=False)
def figure(R, x, z, yaw, coat, trouser, y=0, hatk=None, arm=.16):   # a shop's mannequin: no face, a good coat
    sk = '#e9ddcb'
    with R.frame(x, y, z, yaw):
        R.cyl(0, 0, 0, .23, .02, 'chrome', '#c9ccca', n=22)
        for s in (-1, 1):
            with R.frame(s * .092, 0, 0): loft(R, [(.09, .052, .06), (.5, .062, .07), (.86, .09, .1)], 'wool', trouser, 10); loft(R, [(.02, .042, .125, .045), (.05, .042, .12, .04), (.1, .036, .055, 0)], 'leather', '#241812', 10)
        with R.frame(0, 1.5, 0): jacket(R, coat, '#efece2', None, [(-.92, .215, .158)] + BODY[1:], n=16, arm=arm); R.lathe([(.05, 0), (.046, .06), (.062, .1), (.078, .16), (.084, .22), (.072, .28), (.04, .32), (0, .33)], 0, .02, .01, 'paint', sk, 14)
        if hatk is not None: hat(R, 0, 1.75, .01, hatk, coat, 1.0)
    R.solid(x, y, z, .5, 1.9, .42, yaw, 'plastic')
def plinth(R, x, z, w, d, h=.24, yaw=0): R.box(x, 0, z, w, h, d, 'paint', WHI, yaw=yaw, bevel=.015); R.box(x, h - .05, z, w + .012, .025, d + .012, 'brass', BR, yaw=yaw, bevel=.004); R.solid(x, 0, z, w, h, d, yaw, 'wood')
def escalator(R, x, z, up):   # the old kind, all of oak: wooden treads with wide grooves, panelled sides, a rubber rail
    n = 15; w = .92; rise, run = .215, .4; z1 = z + .9 + n * run; y1 = n * rise; c = '#9a6a3c'
    with R.frame(x, 0, 0):
        R.box(0, 0, z + .4, w, .05, .9, 'steel', '#8d9290', bevel=.004); [R.box(-w / 2 + .05 + i * .075, .05, z + .45, .03, .008, .8, 'brass', '#8f8a78', bevel=0) for i in range(12)]
        for i in range(n):
            y, zz = (i + 1) * rise, z + .9 + (i + .5) * run; R.box(0, y - rise, zz, w, rise, run, 'oak', '#7c5430', bevel=0, skip='bs'); [R.box(-w / 2 + .055 + j * .092, y, zz, .062, .014, run - .012, 'oak', '#b98650', bevel=.003, skip='b') for j in range(10)]
        for s in (-1, 1):
            X = s * (w / 2 + .12); prof = [(z - .1, .0), (z - .1, .82), (z + .9, .95), (z1, y1 + .95), (z1 + .5, y1 + .95)]
            for (za, ya), (zb, yb) in zip(prof[1:], prof[2:]):
                for e, xx in ((1, X + .11), (-1, X - .11)):
                    a, b, c_, d_ = (xx, max(0, ya - 1.7), za), (xx, max(0, yb - 1.7), zb), (xx, yb, zb), (xx, ya, za); (R.quad(b, a, d_, c_, 'oak', c) if e > 0 else R.quad(a, b, c_, d_, 'oak', c))
                R.quad((X - .11, ya, za), (X - .11, yb, zb), (X + .11, yb, zb), (X + .11, ya, za), 'oak', '#b98650')
            R.quad((X - .11, 0, z - .1), (X - .11, .82, z - .1), (X + .11, .82, z - .1), (X + .11, 0, z - .1), 'oak', c); m = 9
            for i in range(m): zz = z + .9 + (i + .5) * (z1 - z - .9) / m; yy = (zz - z - .9) / run * rise + .42; [R.box(X + e * .112, yy, zz, .012, .3, .36, 'oak', '#c08a50', tilt=0, bevel=.004) for e in (-1, 1)]
            R.tube([(X, .3, z - .13), (X, .72, z - .2), (X, .88, z - .1), (X, 1.0, z + .9), (X, y1 + 1.0, z1), (X, y1 + 1.0, z1 + .5)], .045, 'rubber', '#17181a', n=8); R.solid(X, 0, (z + z1) / 2, .24, C, z1 - z + .2, 0, 'wood', cover=True)
        R.solid(0, 0, z + .9 + (z1 - z - .9) / 2 + .8, w, C, z1 - z - 2.0, 0, 'wood')
def flower(d, x, y, r, n=11, col='#fbf6ea', eye='#eab52e'):
    for i in range(n): a = i * 2 * PI / n; q, c = math.cos(a), math.sin(a); w = r * .22; d.polygon([(x + q * r * .2, y + c * r * .2), (x + q * r * .7 - c * w, y + c * r * .7 + q * w), (x + q * r, y + c * r), (x + q * r * .7 + c * w, y + c * r * .7 - q * w)], fill=col)
    d.ellipse([x - r * .27, y - r * .27, x + r * .27, y + r * .27], fill=eye)
def poster(k):   # the house's own, flat colours and big shapes
    bg, top, words = [('#1f3f5c', '#e8c25a', 'COATS'), ('#b3262c', '#f4e6c8', 'SCENT'), ('#2f5d4c', '#f4d9a0', 'HATS'), ('#d9a441', '#2a2420', 'GIFTS'), ('#5a2f55', '#f0dcae', 'PEARLS'), ('#22262c', '#e8c25a', 'GLOVES')][k % 6]; w, h = 330, 460; im, d = pic(w, h, bg); m = lambda c, t: tuple(int(int(c[i:i + 2], 16) * (1 - t) + 255 * t * .8) for i in (1, 3, 5))
    for i in range(16): a = PI + PI * i / 16; b = a + PI / 32; d.polygon([(w / 2, 330), (w / 2 + 520 * math.cos(a), 330 + 520 * math.sin(a)), (w / 2 + 520 * math.cos(b), 330 + 520 * math.sin(b))], fill=m(bg, .13))
    if k % 6 == 0: d.polygon([(165, 90), (215, 118), (250, 330), (80, 330), (115, 118)], fill=top); d.polygon([(165, 104), (182, 130), (165, 210), (148, 130)], fill=bg); [d.ellipse([160, 226 + i * 30, 171, 237 + i * 30], fill=bg) for i in range(3)]; d.rectangle([84, 262, 246, 272], fill=m(bg, .3))
    elif k % 6 == 1: d.rounded_rectangle([95, 170, 235, 325], 34, fill=top); d.rectangle([142, 128, 188, 172], fill=m(bg, .4)); d.ellipse([136, 78, 194, 136], fill=top); d.rounded_rectangle([118, 215, 212, 285], 8, fill=bg); flower(d, 165, 250, 28)
    elif k % 6 == 2: d.ellipse([45, 240, 285, 312], fill=top); d.pieslice([88, 120, 242, 330], 180, 360, fill=top); d.rectangle([88, 222, 242, 252], fill=bg); flower(d, 222, 226, 40)
    elif k % 6 == 3: d.rectangle([75, 165, 255, 325], fill='#b3161f'); d.rectangle([150, 165, 180, 325], fill='#f6efe0'); d.rectangle([75, 230, 255, 256], fill='#f6efe0'); flower(d, 165, 160, 62)
    elif k % 6 == 4: [d.ellipse([165 + 95 * math.cos(a) - 14, 185 + 118 * math.sin(a) - 14, 165 + 95 * math.cos(a) + 14, 185 + 118 * math.sin(a) + 14], fill='#f6efe0') for a in np.linspace(-.25, PI + .25, 15)]
    else: [(d.rounded_rectangle([x, 200, x + 82, 325], 20, fill=top), [d.rounded_rectangle([x + 2 + i * 20, 110 + (i in (0, 3)) * 24, x + 19 + i * 20, 230], 9, fill=top) for i in range(4)], d.rounded_rectangle([x + (76 if x < 160 else -14), 215, x + (96 if x < 160 else 6), 270], 9, fill=top)) for x in (70, 180)]
    d.rectangle([0, 352, w, h], fill=m(bg, .04)); d.rectangle([24, 352, w - 24, 356], fill=top); text(d, (w / 2, 392), words, fit(d, words, 'PlayfairDisplay', 270, 66), top); text(d, (w / 2, 437), "DAISY'S  ·  34TH STREET", font('Oswald', 18), top); return im
def make():
    R = Room('daisys', at=(172, 855.0, PI), props=['home'], h=C, name="Daisy's"); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-W + .05, .05, .3]), np.array([W - .05, C - .1, ZE - .2])); R.probe = (0, 1.9, 11.0); r = R.rng
    # ---- the shell: cream walls, a pale floor with a wide aisle down the middle and one across, round white columns
    kw = dict(h=C, th=.1, crown=(.22, '#f2ecdd'), skirt=(.16, '#5b5148')); T_ = ('plaster', '#e3dccb')
    R.wall((W, ZE), (W, 0), *T_, **kw); R.wall((-W, 0), (-W, ZE), *T_, **kw); R.wall((-W, ZE), (W, ZE), *T_, **kw); entrance(R, 0, 0, 'f', 'THIRTY-FOURTH STREET', W, 4.0, '#dcd5c4'); R.wall((W, .02), (-W, .02), *T_, y=4.0, h=1.0, th=.1)
    R.solid(0, -.3, ZE / 2, 2 * W + 1, .3, ZE + 1, 0, 'stone')
    R.poly([(-W, 0), (W, 0), (W, ZE), (-W, ZE)], 0, 'marble', '#ddd6c8'); q = lambda a, b, c, d, t, y=.002: R.poly([(a, c), (b, c), (b, d), (a, d)], y, 'marble', t)
    for s in (-1, 1): q(s * 5.1 - .05, s * 5.1 + .05, 1, ZE - 1, '#7a5a48'); q(s * 5.1 + s * .1 - .02, s * 5.1 + s * .1 + .02, 1, ZE - 1, '#7a5a48')
    R.poly([(-W, 0), (W, 0), (W, ZE), (-W, ZE)], C, 'plaster', '#f0ebdf', up=False)
    for a, b, c, d in ((5.3, W - .05, 7.4, 18.6), (-W + .05, -5.3, 7.4, 18.6)): R.poly([(a, c), (b, c), (b, d), (a, d)], .004, 'carpet', '#6a4a48' if a > 0 else '#4c5a5c')
    for x in CX:
        for z in CZ:
            R.lathe([(.44, 0), (.44, .14), (.4, .16)], x, 0, z, 'marble', '#5b5148', 24); R.lathe([(.38, .16), (.38, 1.0), (.38, C - .7)], x, 0, z, 'plaster', WHI, 24); R.lathe([(.39, .98), (.41, 1.0), (.41, 1.05), (.39, 1.07)], x, 0, z, 'brass', BR, 24); R.lathe([(.38, C - .7), (.42, C - .66), (.46, C - .5), (.62, C - .2), (.86, C - .04), (.86, C)], x, 0, z, 'plaster', '#f6f1e4', 28); R.lathe([(.43, C - .665), (.445, C - .64), (.43, C - .615)], x, 0, z, 'brass', GILT, 24); R.solid(x, 0, z, .74, C, .74, 0, 'stone', cover=True)
            R.spot((x, C - .75, z + .6), (0, 1, 0), .8, '#fff0da', 140, .8, r=.2)
    # ---- light: rows of white glass drums; the beams between them
    for z in (3.2, 9.8, 16.2, 22.8):
        if z < 22: R.box(0, C - .16, z + 3.1, 2 * W, .16, .3, 'plaster', '#f0ebdf', bevel=.02)
        for x in (-9, -3.1, 3.1, 9):
            R.lathe([(0, -.62), (.3, -.62), (.32, -.6), (.32, -.42), (.3, -.4), (0, -.4)], x, C, z, 'paint', '#fff2dc', 24, glow=1.5, lamp='A'); R.lathe([(.33, -.625), (.335, -.6), (.33, -.575)], x, C, z, 'brass', BR, 24); R.tube([(x, C - .4, z), (x, C, z)], .012, 'brass', BR, n=6)
            for g, k in (('A', 1), ('B', .7)): R.spot((x, C - .68, z), (0, -1, 0), 4.4 * k, '#fff0dc', 165, .8, r=.25, group=g); R.spot((x, C - .34, z), (0, 1, 0), 1.0 * k, '#fff0dc', 165, .9, r=.25, group=g)
    for i, (x, z, y, s) in enumerate(((-2.0, 5.6, 3.7, .42), (1.6, 7.2, 3.5, .5), (-1.4, 11.6, 3.8, .36), (2.2, 13.4, 3.55, .45), (-2.6, 15.6, 3.6, .5), (.6, 17.4, 3.85, .34), (0, 3.9, 3.75, .3))): daisyflower(R, x, y, z, s, PI + (i % 3 - 1) * .4)
    # ---- scent
    island(R, -2.3, 8.2, 3); island(R, 2.3, 8.2, 5); island(R, 0, 14.2, 8)
    # ---- the glass cases along the aisle: pearls, watches, scarves; the till
    for n_, x, k, sd in (('case.pearls', -3.0, 'b', 4), ('case.watches', 3.0, 'w', 9)): showcase(R, x, 18.4, PI, 2.4, k, sd, n_, wood='#7a5234')
    showcase(R, 0, 18.4, PI, 2.2, 'r', 12, None, wood='#7a5234'); R.box(0, 0, 20.3, 8.2, .92, .5, 'walnut', '#7a5234', bevel=.01); R.box(0, .92, 20.3, 8.3, .04, .58, 'marble', '#efeae0', bevel=.01); R.solid(0, 0, 20.3, 8.2, .96, .5, 0, 'wood', cover=True); till(R, 1.9, .96, 20.25, 0); [bag(R, -3.4 + i * .62, .96, 20.3, PI + .2 * (i % 3 - 1), c, i, .85) for i, c in enumerate(('#8e2a2e', '#2c3f5a', '#c79a5a', '#1c1a1e'))]; [R.box(-.6 + i * .34, .96, 20.3, .26 - .03 * (i % 2), .14 + .05 * (i % 3), .24, 'paper', c, yaw=.1 * i, bevel=.006) for i, c in enumerate((RED, '#f4efe2', '#3f6b52'))]; [R.box(-.6 + i * .34, .96, 20.3, .03, .145 + .05 * (i % 3), .245, 'velvet', '#e8c25a', yaw=.1 * i, bevel=0) for i in range(3)]
    # ---- coats (left): rails, a platform of mannequins, a fitting corner with a curtain and a mirror
    rail(R, 9.2, 8.9, 0, 3.4, ['#2c3a50', '#5a3a2e', '#8a8478', '#223a30'], seed=2, gap=.1); rail(R, 9.2, 10.7, 0, 3.4, ['#7a2a2c', '#c2b190', '#3b3d42'], seed=5, gap=.1); [R.solid(9.2, 0, z, 3.5, 1.8, .5, 0, 'cloth', cover=True) for z in (8.9, 10.7)]
    plinth(R, 8.6, 13.4, 3.8, 1.3); [figure(R, 8.6 + a, 13.4 + b, PI + y, c, t, .24, h_) for a, b, y, c, t, h_ in ((-1.35, .1, .5, '#8a2c2c', '#2a2a30', 0), (.1, -.15, .1, '#c7ad7a', '#3a3230', None), (1.4, .1, -.35, '#26405a', '#4a4642', 1))]
    R.box(9.2, 0, 16.2, 2.6, .78, 1.0, 'walnut', '#7a5234', bevel=.012); R.box(9.2, .78, 16.2, 2.7, .03, 1.1, 'walnut', WD, bevel=.008); R.solid(9.2, 0, 16.2, 2.6, .82, 1.0, 0, 'wood', cover=True); [shirts(R, 9.2 + (i - 3) * .36, .81, 16.2 + s * .24, PI if s < 0 else 0, 2 + (i + s) % 3, c, r) for i, c in enumerate(('#e9e6dc', '#9fb6cc', '#c98f8a', '#e8d9a8', '#8fae98', '#e9e6dc', '#39485e')) for s in (-1, 1)]
    curtain(R, (11.9, 22.3), (8.2, 22.3), .06, 2.5, tint='#6a2028', waves=12); R.tube([(8.1, 2.54, 22.3), (W, 2.54, 22.3)], .018, 'brass', BR, n=7); R.wall((8.15, 22.25), (8.15, ZE), 'plaster', '#e3dccb', h=2.6, th=.1, back=('plaster', '#e3dccb')); tallmirror(R, W - .02, 20.2, -PI / 2, 1.1, 2.1); im = sign(420, 90, '#efe6d2', [('FITTING ROOMS', 'PlayfairDisplay', '#5a2a22', .5, .56)]); wallpic(R, im, W, 2.7, 20.2, 1.7, .36, -PI / 2, off=.01); R.solid(10, 0, 22.4, 3.8, 2.6, .2, 0, 'cloth')
    # ---- hats and bags (right): a wall of shelves with light in it, tables, umbrellas
    with R.frame(-W, 0, 13, PI / 2):
        R.box(0, .0, .22, 10.4, .8, .44, 'walnut', '#7a5234', bevel=.01); R.box(0, .8, .24, 10.5, .035, .5, 'walnut', WD, bevel=.006); R.solid(0, 0, .22, 10.4, 2.9, .46, 0, 'wood'); R.box(0, .835, .02, 10.4, 2.0, .04, 'paint', '#d4c4a4', bevel=0); R.box(0, 2.84, .2, 10.6, .34, .42, 'walnut', '#7a5234', bevel=.01); im = Image.new('RGB', (2200, 90), '#7a5234'); text(ImageDraw.Draw(im), (1100, 44), 'HATS      ·      BAGS      ·      GLOVES      ·      UMBRELLAS', font('PlayfairDisplay', 58), '#f0dcae'); R.decal(im, (-4.6, 2.88, .413), (4.6, 2.88, .413), (4.6, 3.12, .413), (-4.6, 3.12, .413), size=(900, 37), glow=.4)
        for i in range(8): R.box(-5.2 + i * 1.4857, .835, .2, .05, 2.0, .36, 'walnut', '#7a5234', bevel=.004)
        for j in range(2): R.box(0, 1.42 + j * .5, .19, 10.3, .025, .34, 'walnut', WD, bevel=.003)
        TT = ('#8e2a2e', '#2c3f5a', '#c79a5a', '#1c1a1e', '#4a6a52', '#d8c8a8', '#6a4a7a')
        for i in range(7):
            R.lamp((-4.46 + i * 1.4857 - .6, 2.83, .36), (-4.46 + i * 1.4857 + .6, 2.83, .36), (-4.46 + i * 1.4857 + .6, 2.83, .3), (-4.46 + i * 1.4857 - .6, 2.83, .3), 9, '#fff0d8')
            for j, y in enumerate((.835, 1.445, 1.945)):
                for u in range(3): x = -4.46 + i * 1.4857 + (u - 1) * .44; c = TT[(i * 2 + j + u) % 7]; r.random() < .06 or (hat(R, x, y + .04, .2, u + i, c, .98) if (i + j) % 2 else bag(R, x, y, .2, .15 * (u - 1), c, u + i, .95))
    for z in (10.2, 14.4):
        R.box(-8.4, 0, z, 1.3, .8, 2.2, 'walnut', '#7a5234', bevel=.012); R.box(-8.4, .8, z, 1.4, .03, 2.3, 'marble', '#efeae0', bevel=.008); R.solid(-8.4, 0, z, 1.3, .84, 2.2, 0, 'wood', cover=True)
        for i in range(5): y = z - .85 + i * .42; (bag(R, -8.1, .83, y, -PI / 2 + .2, TT[i], i), hat(R, -8.75, .84, y, i, TT[(i + 3) % 7])) if z < 12 else (ties(R, -8.1, .83, y, -PI / 2, (TT * 2)[i:i + 4]), shoes(R, -8.75, .83, y, -PI / 2, 1, [('#3a1d10', '#1a1412', '#7a4a28')[i % 3]]))
    R.lathe([(.2, 0), (.22, .02), (.22, .5), (.2, .5), (.2, .04)], -6.4, 0, 16.4, 'brass', BR, 20); [R.tube([(-6.4 + .1 * math.cos(a), .06, 16.4 + .1 * math.sin(a)), (-6.4 + .17 * math.cos(a), .8, 16.4 + .17 * math.sin(a))], .026, 'wool', TT[i], n=6) for i, a in enumerate(np.linspace(0, 6.28, 7)[:-1])]; [R.tube([(-6.4 + .17 * math.cos(a), .8, 16.4 + .17 * math.sin(a)), (-6.4 + .185 * math.cos(a), .92, 16.4 + .185 * math.sin(a)), (-6.4 + .24 * math.cos(a), .95, 16.4 + .24 * math.sin(a)), (-6.4 + .25 * math.cos(a), .89, 16.4 + .25 * math.sin(a))], .01, 'walnut', '#5a3a22', n=5) for a in np.linspace(0, 6.28, 7)[:-1]]; R.solid(-6.4, 0, 16.4, .4, .9, .4, 0, 'metal')
    plinth(R, -8.6, 18.6, 3.4, 1.2); [figure(R, -8.6 + a, 18.6, PI + y, c, t, .24, h_) for a, y, c, t, h_ in ((-1.1, .3, '#3f6b52', '#2a2a30', 1), (0, -.1, '#d8c8a8', '#5a4640', 0), (1.1, -.4, '#5a3a6a', '#2f2a34', None))]
    # ---- the walls: flat pillars, posters in brass between them
    for s, zs in ((1, (1.0, 5.6, 10.2, 14.8, 19.0)), (-1, (1.0, 5.6, 7.4, 18.6, 22.4, 26.4))):
        for z in zs: pilaster(R, s * W, z, -s * PI / 2, C - .24, .56, .1, '#e6dfcf')
    for i, (s, z) in enumerate(((1, 3.3), (1, 7.9), (1, 12.5), (1, 16.9), (-1, 3.3), (-1, 20.5), (-1, 24.4))): picture(R, poster(i), s * W, 2.35, z, 1.75, 2.44, -s * PI / 2, frame='#b08a4a', mat=0, surf='brass', size=(250, 348), key=f'poster{i % 6}'); R.box(s * (W - .16), 3.72, z, .1, .05, 1.0, 'brass', BR, bevel=.01); R.spot((s * (W - .5), 3.75, z), (s * .55, -1, 0), 2.4, '#fff0d8', 62, .6, .05); R.spot((s * (W - .5), 3.75, z), (s * .55, -1, 0), 1.7, '#fff0d8', 62, .6, .05, 'B')
    # ---- the back: two wooden escalators, a directory, a great painted daisy
    for x in (-1.0, 1.0): escalator(R, x, 21.6, x > 0)
    R.poly([(-1.8, 22.6), (1.8, 22.6), (1.8, 26.9), (-1.8, 26.9)], C - .01, 'paint', '#4a3a2c', up=False); [R.box(s * 1.84, C - .16, 24.75, .12, .16, 4.4, 'oak', '#9a6a3c', bevel=.01) for s in (-1, 1)]; [R.box(0, C - .16, z, 3.8, .16, .12, 'oak', '#9a6a3c', bevel=.01) for z in (22.55, 26.9)]; R.lathe([(0, -.2), (.3, -.18), (.34, -.04), (.34, 0)], 0, C, 24.6, 'paint', '#fff2dc', 20, glow=1.2, lamp='A'); R.spot((0, C - .3, 24.6), (0, -1, 0), 2.6, '#ffe8c4', 140, .8, r=.2); R.tube([(-1.55, .75, 21.35), (-1.0, .6, 21.3), (-.45, .75, 21.35)], .016, 'velvet', RED, n=6); R.tube([(.45, .75, 21.35), (1.0, .6, 21.3), (1.55, .75, 21.35)], .016, 'velvet', RED, n=6)
    for s in (-1, 1): im = sign(260, 150, '#f6f0e0', [('Upper floors', 'PlayfairDisplay', '#2a1c16', .3, .2), ('closed for counting', 'PlayfairDisplay', '#2a1c16', .56, .17), ('back in January', 'PlayfairDisplay', '#8e2a1c', .82, .13)], border='#c9a45c'); R.box(s * 1.0, .44, 21.22, .42, .26, .012, 'brass', BR, bevel=.003); R.decal(im, (s + .2, .45, 21.212), (s - .2, .45, 21.212), (s - .2, .69, 21.212), (s + .2, .69, 21.212), size=(200, 115), key='closed')
    L_ = ['10  Toys, trains, regrets', '9  Beds you may not test', '8  Carpets', '7  Lamps', '6  Pots and pans', '5  Shoes, left', '4  Shoes, right', '3  Suits', '2  Coats again', '1  You are here']; im, d = pic(420, 560, '#2a2420'); text(d, (210, 40), "DAISY'S", font('PlayfairDisplay', 48), '#f0dcae'); [text(d, (34, 98 + i * 45), t, font('PlayfairDisplay', 27), '#e8c25a' if i == 9 else '#efe6d2', 'lm') for i, t in enumerate(L_)]; picture(R, im, 4.4, 1.85, ZE, 1.25, 1.66, PI, frame='#8a6a3a', mat=0, surf='brass', size=(330, 440)); im = Image.new('RGB', (1100, 330), RED); d = ImageDraw.Draw(im); text(d, (590, 130), "DAISY'S", font('PlayfairDisplay', 190), '#f4e6c8'); text(d, (590, 275), 'THE WORLD’S BIGGEST STORE', font('Oswald', 44), '#f0cf7e'); flower(d, 130, 150, 105); R.box(-5.6, 2.2, ZE - .03, 5.4, 1.66, .06, 'brass', BR, bevel=.012); wallpic(R, im, -5.6, 3.03, ZE - .06, 5.2, 1.5, PI, off=.006, size=(660, 190), glow=.12); R.spot((-5.6, C - .3, ZE - 1.6), (0, -1, 1), 3.4, '#fff0d8', 90, .7, .1)
    [R.prop('potted_plant_01', s * 3.6, 0, ZE - .7, s, s=1.15, solid='wood') for s in (-1, 1)]; [camera(R, f'cam{i}', x, 3.9, z, a) for i, (x, z, a) in enumerate(((W - .1, 1.2, -PI / 2 - .5), (-W + .1, ZE - 1.2, PI / 2 - .4)))]
    for n, x, z, y in (('front', 0, 1.2, 0), ('clerk', 1.4, 19.35, PI), ('counter', 1.4, 17.4, 0), ('till', 1.9, 19.6, 0), ('case.pearls', -3.0, 17.5, 0), ('case.watches', 3.0, 17.5, 0), ('fitting', 10.4, 20.6, PI / 2), ('pose', 6.9, 14.6, PI), ('stand', 7.4, 12.45, PI), ('bag', -7.3, 10.6, -PI / 2), ('stairs', 1.0, 20.95, 0), ('hats', -11.0, 13.0, -PI / 2), ('w0', -4.4, 9.0, PI / 2), ('w1', 9.2, 14.9, 0), ('w2', -10.9, 11.4, -PI / 2), ('w3', .2, 11.3, 0), ('w4', 4.3, 7.4, -PI / 2), ('w5', 9.6, 7.9, 0)): R.point(n, x, 0, z, y)
    return R
