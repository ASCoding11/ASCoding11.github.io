"""The Cellar, the jazz club under Seventh Avenue South: a red door, fifteen steep red stairs, and a low room shaped like a slice of pie whose thin end is the stage. A bar by the stairs, little
tables with candles, a bench along each wall, everybody who ever played here in frames, and the office with the safe, whose ladder goes up to a hatch in the sidewalk.
The building is js/city/landmarks/villageswest.js (vanguard). The inside is our own, after the basement clubs of the Village. js/rooms/cellar.js. Heights: room 0, street TOP."""
from kit import *; from stuff import *; from grand import *; from cloth import curtain
from rooms.subway import fq
from PIL import ImageColor
PI = math.pi; RI, RU, N = .181, .27, 15; TOP = RI * N; Z0 = 1.1; ZR = Z0 + RU * (N - 1) + .3; ZE = 20.0; WA, WB = 4.9, 2.9; C = 2.62; SH = .68; ZS = 15.9; SY = .22
RED, GRN, BLK, WD = '#8a1a1c', '#1f3a30', '#17161a', '#4a2a1a'; BR = '#c9a45c'
PY = -PI / 2 - .12
def wx(z): return WA + (WB - WA) * (z - ZR) / (ZE - ZR)   # half the room's width at z
LEAN = math.atan2(WA - WB, ZE - ZR)
BILL = (('THE HARTWELL FOUR', 'EVERY NIGHT, ALL WEEK', '#d9a441', '#2a1512'), ('IDA MARSH TRIO', 'LAST UMBRELLA', '#5fa7b8', '#13232c'), ('SEVEN STAIRS DOWN', 'ACTUALLY FIFTEEN', '#c8472f', '#f0e2c4'), ('MOE FLATS', 'SOLO, SO QUIET PLEASE', '#e9d9b0', '#5a1c26'), ('LATE SET', 'FOR PEOPLE WITH NO TRAIN', '#7a5fae', '#f2e6cf'), ('THE COAT CHECKS', 'WARM, SLOW, NUMBERED', '#2f6a54', '#f0dca8'))
def bill(k):   # a poster: one instrument in flat colour, the name, a line under it
    a, b, c, bg = BILL[k % len(BILL)]; im = Image.new('RGB', (300, 420), bg); d = ImageDraw.Draw(im); d.ellipse([40, 40, 260, 260], fill=tuple(int(v * .5 + w * .5) for v, w in zip(ImageColor.getrgb(c), ImageColor.getrgb(bg)))); m = k % 3
    if m == 0:   # a horn
        d.line([70, 235, 205, 100], fill=c, width=13); d.polygon([(190, 95), (252, 30), (262, 122), (212, 116)], fill=c); [d.rectangle([110 + i * 24, 128 - i * 24 + 24, 120 + i * 24, 190 - i * 24 + 8], fill=c) for i in range(3)]; d.arc([88, 170, 168, 246], 0, 180, fill=c, width=10)
    elif m == 1:   # keys
        for i in range(7): x = 48 + i * 30; d.polygon([(x, 250 - i * 9), (x + 26, 242 - i * 9), (x + 26, 110 - i * 9), (x, 118 - i * 9)], fill='#f4ecd8'); (i % 7 not in (2, 6)) and d.polygon([(x + 19, 200 - i * 9), (x + 35, 196 - i * 9), (x + 35, 108 - i * 9), (x + 19, 112 - i * 9)], fill='#1a1614')
    else:   # a bass
        d.ellipse([92, 150, 208, 272], fill=c); d.ellipse([106, 92, 194, 182], fill=c); d.rectangle([143, 24, 157, 200], fill='#2a1a12'); d.ellipse([136, 14, 164, 40], fill='#2a1a12'); [d.arc([108 + q, 168, 128 + q, 220], 270 if q else 90, 90 if q else 270, fill='#2a1a12', width=4) for q in (0, 64)]
    text(d, (150, 316), a, fit(d, a, 'Limelight', 264, 46), c); text(d, (150, 362), b, fit(d, b, 'Oswald', 250, 24), '#f0e6d0' if sum(ImageColor.getrgb(bg)) < 380 else '#2a1a12'); d.rectangle([10, 10, 289, 409], outline=c, width=3); return im
def player(k):   # a black and white picture of nobody in particular: a head, shoulders, a hat, a horn, a lamp behind
    im = Image.new('L', (150, 190), 34 + 8 * (k % 4)); d = ImageDraw.Draw(im); r = np.random.default_rng(k); x = 60 + int(r.integers(30)); d.ellipse([x - 70, -30, x + 80, 130], fill=96 + 12 * (k % 5)); im = im.filter(ImageFilter.GaussianBlur(16)); d = ImageDraw.Draw(im); g = 24; d.ellipse([x - 48, 108, x + 48, 230], fill=g); d.rectangle([x - 9, 88, x + 9, 122], fill=60); d.ellipse([x - 21, 42, x + 21, 100], fill=78); d.polygon([(x - 7, 116), (x + 7, 116), (x + 2, 150), (x - 2, 150)], fill=215)
    if k % 3 == 0: d.ellipse([x - 36, 46, x + 36, 58], fill=16); d.rectangle([x - 21, 28, x + 21, 52], fill=16)
    if k % 2: d.line([x - 4, 84, x - 46, 128], fill=205, width=6); d.polygon([(x - 40, 116), (x - 34, 132), (x - 62, 150), (x - 66, 122)], fill=190)
    else: d.line([x + 40, 60, x + 30, 190], fill=150, width=7)
    im = im.filter(ImageFilter.GaussianBlur(1.4)); n = r.normal(0, 7, (190, 150)); return Image.fromarray(np.clip(np.asarray(im, float) + n, 0, 255).astype(np.uint8)).convert('RGB')
def wedge(z, s): return s * wx(z), z, -s * PI / 2 + s * LEAN   # a place on a side wall, and the way it looks
def ctable(R, x, z, k):   # a small round table, a candle in red glass, somebody's glass
    R.lathe([(.23, 0), (.23, .015), (.05, .04), (.028, .08), (.028, .7)], x, 0, z, 'iron', '#26241f', 12); R.lathe([(.3, .7), (.315, .708), (.315, .722), (.3, .73), (0, .73)], x, 0, z, 'walnut', '#5a3420', 22); R.solid(x, 0, z, .5, .73, .5, 0, 'wood', cover=True)
    R.lathe([(.028, .73), (.04, .75), (.036, .8), (.03, .81)], x, 0, z, 'plastic', '#c2281c', 10, glow=2.2, lamp='A'); R.spot((x, .86, z), (0, 1, 0), .6, '#ffb888', 178, .9, .04); R.spot((x, 1.05, z), (0, -1, 0), .6, '#ffb888', 150, .9, .04)
    if k % 3: R.lathe([(.026, .73), (.03, .82), (.027, .82), (.024, .745), (0, .745)], x + .15, 0, z + .08 * (k % 2 * 2 - 1), 'chrome', ('#e0b25a', '#b8d6c8')[k % 2], 10)
def bent(R, x, z, yaw):   # a bentwood chair
    with R.frame(x, 0, z, yaw):
        R.lathe([(.19, .43), (.2, .445), (.19, .46), (0, .462)], 0, 0, 0, 'walnut', '#3c2114', 16); [R.tube([(sx * .13, .44, sz * .13), (sx * .17, 0, sz * .19)], .012, 'walnut', '#3c2114', n=5, caps=False) for sx in (-1, 1) for sz in (-1, 1)]
        q = np.linspace(0, PI, 9); R.tube([(-.18, .44, -.14)] + [(-.18 * math.cos(t), .66 + .24 * math.sin(t), -.17 - .05 * math.sin(t)) for t in q] + [(.18, .44, -.14)], .012, 'walnut', '#3c2114', n=5, caps=False); R.tube([(-.1 * math.cos(t), .46 + .32 * math.sin(t), -.15 - .05 * math.sin(t)) for t in q], .008, 'walnut', '#3c2114', n=4, caps=False); R.solid(0, 0, 0, .38, .85, .4, 0, 'wood')
def bench(R, s, z0, z1):   # red leather along a wall
    n = round((z1 - z0) / .62); u = (z1 - z0) / n / math.cos(LEAN)
    for i in range(n):
        z = z0 + (i + .5) * (z1 - z0) / n; x, _, yaw = wedge(z, s)
        with R.frame(x, 0, z, yaw): R.box(0, 0, .25, u, .3, .44, 'walnut', WD, bevel=0, skip='b'); R.box(0, .3, .26, u - .006, .14, .5, 'leather', RED, bevel=.035); R.box(0, .46, .06, u - .006, .46, .11, 'leather', RED, bevel=.035)
    x, z, yaw = wedge((z0 + z1) / 2, s); q = (math.sin(yaw), math.cos(yaw)); R.solid(x + q[0] * .25, 0, z + q[1] * .25, (z1 - z0) / math.cos(LEAN), .45, .5, yaw, 'cloth', cover=True)
def piano(R, x, z, yaw):   # a baby grand: keys on -z, its tail behind; the lid up on its stick
    P = [(-.74, 0), (.74, 0), (.74, .35), (.70, .75), (.52, 1.05), (.3, 1.25), (.16, 1.5), (-.02, 1.68), (-.3, 1.74), (-.58, 1.66), (-.72, 1.42), (-.74, 1.0)]; K = '#0d0d10'
    with R.frame(x, SY, z, yaw):
        y0, y1 = .64, .97; n = len(P); R.poly(P, .78, 'oak', '#c8964e'); R.poly(P, y0, 'walnut', K, up=False)
        for i in range(n):
            (a, b), (c, d) = P[i], P[(i + 1) % n]; o = (0, .8, .8); g = np.array([d - b, 0, a - c]); g = g / np.linalg.norm(g); m = np.array([(a + c) / 2, .8, (b + d) / 2]); g = g if np.dot(g, m - np.array(o)) > 0 else -g
            if i: fq(R, (a, y0, b), (c, y0, d), (c, y1, d), (a, y1, b), m + g, 'paint', K); fq(R, (a, .78, b), (c, .78, d), (c, y1, d), (a, y1, b), m - g, 'paint', '#1b1512')
        for i in range(26): t = i / 25; R.tube([(-.62 + 1.2 * t, .84, .22), (-.6 + .75 * t * .9, .84, 1.6 - .85 * t)], .003, 'brass', '#d8b060', n=3, caps=False)
        R.box(0, .8, .2, 1.4, .05, .05, 'brass', BR, bevel=.006); R.box(0, y0, -.12, 1.48, .1, .26, 'paint', K, bevel=.01); [R.box(q * .71, y0 + .1, -.1, .07, .15, .22, 'paint', K, bevel=.02) for q in (-1, 1)]; R.box(0, y0 + .1, .01, 1.36, .17, .03, 'paint', K, bevel=.005)
        for i in range(36): X = -.66 + 1.32 * (i + .5) / 36; R.box(X, y0 + .1, -.13, .0345, .022, .15, 'plastic', '#efe8d6', bevel=0, skip='b'); (i % 7 not in (2, 6)) and i < 35 and R.box(X + .0183, y0 + .12, -.1, .018, .014, .09, 'plastic', '#121212', bevel=0, skip='b')
        c, si = math.cos(.62), math.sin(.62); L = lambda p: (.74 - (.74 - p[0]) * c, y1 + .02 + (.74 - p[0]) * si, p[1]); Q = [L(p) for p in P if p[1] > .1 or p[0] > 0] + [L((-.74, .12))]
        # the lid, hinged on the long straight side, both faces
        m = np.mean(Q, 0); nv = np.array([si, c, 0.]) * np.array([1, 1, 1]); [fq(R, m, Q[i], (np.array(Q[i]) + Q[(i + 1) % len(Q)]) / 2, Q[(i + 1) % len(Q)], m + e * nv, 'paint', (K, '#15110f')[e < 0]) for i in range(len(Q)) for e in (1, -1)]
        R.tube([(-.45, y1 - .1, .7), (-.3, y1 + .62, .72)], .012, 'walnut', K, n=5); [R.lathe([(.045, 0), (.05, .06), (.03, .1), (.05, .5), (.06, y0)], X, 0, Z, 'paint', K, 10) for X, Z in ((-.6, .12), (.6, .12), (-.3, 1.4))]; R.box(0, 0, .3, .06, y0, .06, 'paint', K); [R.box(q * .05, .05, .22, .05, .015, .12, 'brass', BR, bevel=.004) for q in (-1, 0, 1)]
        R.box(0, y1 + .02, .12, .7, .26, .015, 'paint', K, tilt=.22, bevel=.004); [wallpic(R, sheet(i), q, y1 + .16, .1, .2, .25, PI, off=.01) for i, q in enumerate((-.2, .06))]
        R.solid(0, 0, .5, 1.5, 1.0, 1.2, 0, 'wood', cover=True); R.solid(-.3, 0, 1.4, .8, 1.0, .7, 0, 'wood', cover=True); R.box(0, .42, -.72, .62, .07, .34, 'leather', '#1a1718', bevel=.02); [R.box(sx * .26, 0, -.72 + sz * .13, .04, .42, .04, 'walnut', K, bevel=.004) for sx in (-1, 1) for sz in (-1, 1)]
def sheet(i):   # a page of notes that never meant anything
    im = Image.new('RGB', (120, 150), '#efe6cf'); d = ImageDraw.Draw(im); r = np.random.default_rng(i)
    for s in range(6): y = 14 + s * 22; [d.line([8, y + j * 3, 112, y + j * 3], fill='#8a8272') for j in range(5)]; [(lambda X, Y: (d.ellipse([X - 2, Y - 2, X + 2, Y + 2], fill='#1a1612'), d.line([X + 2, Y, X + 2, Y - 9], fill='#1a1612')))(14 + q * 11, y + int(r.integers(13))) for q in range(9)]
    return im
def drums(R, x, z, yaw):
    SK, SH_ = '#a89f8c', '#7a1d22'
    def drum(px, y, pz, r, h, tint, tilt=0): R.lathe([(r, 0), (r, h)], px, y, pz, 'plastic', tint, 20); R.lathe([(r, h), (0, h + .002)], px, y, pz, 'paper', SK, 20); [R.lathe([(r + .012, q), (r + .014, q + .012), (r + .002, q + .02)], px, y, pz, 'chrome', None, 20) for q in (0, h - .015)]; [R.box(px + (r + .008) * math.cos(t), y + h * .25, pz + (r + .008) * math.sin(t), .016, h * .5, .016, 'chrome', None, bevel=0) for t in np.linspace(0, 2 * PI, 9)[:-1]]
    def cym(px, y, pz, r): R.lathe([(r, 0), (r * .3, r * .1), (r * .12, r * .2), (0, r * .22)], px, y, pz, 'brass', '#d8a94a', 24); R.lathe([(0, r * .2), (r * .12, r * .18), (r, -.002)], px, y, pz, 'brass', '#a87f36', 24); R.tube([(px, 0, pz), (px, y + .06, pz)], .01, 'chrome', None, n=6); [R.tube([(px, .3, pz), (px + .24 * math.cos(t), 0, pz + .24 * math.sin(t))], .008, 'chrome', None, n=4) for t in (0, 2.1, 4.2)]
    with R.frame(x, SY, z, yaw):
        R.poly([(-1.0, -.9), (1.0, -.9), (1.0, .85), (-1.0, .85)], .004, 'rug', '#6a2a2a')
        R.tube([(0, .29, .15), (0, .29, .55)], .27, 'plastic', SH_, n=26); im, d = pic(300, 300, SK); d.ellipse([4, 4, 296, 296], outline='#2a1a12', width=8); text(d, (150, 120), 'THE', font('Limelight', 34), '#2a1a12'); text(d, (150, 172), 'HARTWELL 4', fit(d, 'HARTWELL 4', 'Limelight', 230, 50), '#8a1a1c'); R.decal(im, (-.19, .1, .556), (.19, .1, .556), (.19, .48, .556), (-.19, .48, .556), size=(150, 150))
        [R.tube([(.28 * math.cos(t), .29 + .28 * math.sin(t), q) for t in np.linspace(0, 2 * PI, 21)], .012, 'chrome', None, n=5, caps=False) for q in (.15, .55)]; drum(-.34, .52, -.12, .18, .14, SH_); drum(.46, .1, -.2, .21, .42, SH_); drum(-.17, .72, .24, .14, .2, SH_); drum(.17, .72, .24, .15, .21, SH_); [R.tube([(-.34 + .15 * math.cos(t), 0, -.12 + .15 * math.sin(t)), (-.34, .52, -.12)], .008, 'chrome', None, n=4) for t in (0, 2.1, 4.2)]
        cym(-.68, .86, .12, .18); cym(-.45, 1.18, .5, .24); cym(.62, 1.08, .4, .27); R.lathe([(0, 0), (.16, 0), (.03, .05), (.025, .44)], 0, 0, -.55, 'chrome', None, 10); R.lathe([(.16, .44), (.17, .49), (.14, .53), (0, .535)], 0, 0, -.55, 'leather', '#1a1718', 16); R.solid(0, 0, .1, 1.3, .9, .9, 0, 'wood', cover=True)
def bass(R, x, z, yaw):   # a double bass on its spike, leaning back a little
    c = '#6a3216'; pr = [(.0, .0), (.2, .02), (.31, .12), (.335, .28), (.3, .42), (.215, .53), (.205, .62), (.24, .74), (.245, .86), (.19, .99), (.09, 1.08), (.03, 1.12)]
    with R.frame(x, SY + .1, z, yaw):
        e = lambda y: -y * .1; s_ = [(a, b) for a, b in pr] + [(-a, b) for a, b in pr[::-1]]
        for q, sg in ((.1, 1), (-.1, -1)): [fq(R, (0, pr[i][1], q * 1.18 + e(pr[i][1])), (0, pr[i + 1][1], q * 1.18 + e(pr[i + 1][1])), (t * pr[i + 1][0], pr[i + 1][1], q + e(pr[i + 1][1])), (t * pr[i][0], pr[i][1], q + e(pr[i][1])), (0, .5, sg * 9), 'cherry', c) for i in range(len(pr) - 1) for t in (-1, 1)]
        for t in (-1, 1): [fq(R, (t * pr[i][0], pr[i][1], .1 + e(pr[i][1])), (t * pr[i + 1][0], pr[i + 1][1], .1 + e(pr[i + 1][1])), (t * pr[i + 1][0], pr[i + 1][1], -.1 + e(pr[i + 1][1])), (t * pr[i][0], pr[i][1], -.1 + e(pr[i][1])), (t * 9, pr[i][1], 0), 'cherry', '#4e2410') for i in range(len(pr) - 1)]
        nk = lambda y, d=.0: (0, y, .14 + e(y) + d); R.tube([nk(.62), nk(1.72)], .022, 'walnut', '#17110e', n=6); R.tube([nk(1.7), (0, 1.82, .1 + e(1.8)), (0, 1.86, .04 + e(1.86)), (0, 1.82, .0 + e(1.82))], .026, 'cherry', '#4e2410', n=7); [R.tube([(t * .02, 1.74 + i * .04, .1 + e(1.75)), (t * .1, 1.75 + i * .04, .1 + e(1.75))], .008, 'brass', BR, n=5) for t in (-1, 1) for i in (0, 1)]
        [R.tube([(q * .012, .2, .15 + e(.2)), (q * .012, .46, .2 + e(.46)), (q * .009, 1.72, .165 + e(1.72))], .0022, 'chrome', None, n=3, caps=False) for q in (-1.5, -.5, .5, 1.5)]; R.box(0, .38, .155 + e(.4), .13, .09, .015, 'oak', '#c8964e', bevel=.004); R.box(0, .1, .13 + e(.2), .07, .2, .02, 'walnut', '#17110e', bevel=.006)
        [R.box(t * .1, .36, .113 + e(.42), .012, .15, .003, 'rubber', '#120c08', bevel=0) for t in (-1, 1)]; R.tube([(0, 0, 0), (0, -.1, 0)], .008, 'steel', n=5)
def horn(R, x, y, z, yaw, s=1.0):   # a big old brass horn hung on the wall
    with R.frame(x, y, z, yaw):
        q = np.linspace(0, 2 * PI * 1.35, 26); R.tube([(s * (.28 - .012 * t) * math.cos(t), s * (.28 - .012 * t) * math.sin(t), .06 + .012 * t) for t in q], s * .028, 'brass', '#cf9f44', n=8); e = (s * .27, 0, .06); prof = ((0, .03), (.12, .035), (.25, .05), (.36, .085), (.42, .14), (.45, .2))
        for (a, b), (c, d) in zip(prof, prof[1:]): n = 18; th = np.linspace(0, 2 * PI, n + 1); P = [[(e[0] + s * r * math.cos(t), s * h, e[2] + .03 + s * r * math.sin(t)) for t in th] for h, r in ((a, b), (c, d))]; Nn = np.array([[(math.cos(t), -.4, math.sin(t)) for t in th]] * 2); R.grid(P, Nn, np.zeros((2, n + 1, 2)) + .1, 'brass', '#cf9f44', two=True)
        [R.tube([(s * (-.08 + i * .07), -s * .1, .07), (s * (-.08 + i * .07), s * .1, .07)], s * .022, 'brass', '#e0b656', n=8) for i in range(3)]
def stairs(R):
    w = SH; zf = Z0 + RU * (N - 1); I = (0, 2.4, 2.6); hi = TOP + 2.15
    R.poly([(-w, .15), (w, .15), (w, Z0), (-w, Z0)], TOP, 'rubber', '#3a2a28'); R.solid(0, TOP - .4, (Z0 + .1) / 2, 2 * w, .4, Z0 - .1, 0, 'stone')
    for i in range(N):
        y, z = TOP - (i + 1) * RI, Z0 + i * RU; fq(R, (w, y, z), (-w, y, z), (-w, y + RI, z), (w, y + RI, z), (0, y, z + 9), 'paint', '#7a1518')
        if i < N - 1: R.poly([(-w, z), (w, z), (w, z + RU), (-w, z + RU)], y, 'rubber', '#4a3a36'); R.box(0, y - .004, z + RU - .025, 2 * w - .02, .009, .045, 'brass', '#b8954e', bevel=0, skip='b'); R.solid(0, y - .6, z + RU / 2, 2 * w, .6, RU, 0, 'wood')
    H = lambda z: hi if z <= Z0 else hi + (C - hi) * min(1, (z - Z0) / (zf - Z0))   # the ceiling comes down with the steps
    for s in (-1, 1):
        zs = [.15, Z0, zf, ZR]; f = lambda z: TOP if z <= Z0 else TOP * (1 - (z - Z0) / (zf - Z0)) if z < zf else 0
        for a, b in zip(zs, zs[1:]): fq(R, (s * w, max(0, f(a) - .3), a), (s * w, max(0, f(b) - .3), b), (s * w, H(b), b), (s * w, H(a), a), (0, 2, (a + b) / 2), 'paint', RED)
        R.solid(s * (w + .08), 0, ZR / 2, .16, hi, ZR, 0, 'plaster'); R.tube([(s * (w - .07), TOP + .9, .5), (s * (w - .07), TOP + .9, Z0), (s * (w - .07), .9, zf), (s * (w - .07), .9, ZR)], .02, 'brass', BR, n=8)
    fq(R, (-w, hi, .15), (w, hi, .15), (w, hi, Z0), (-w, hi, Z0), I, 'paint', '#5a1214'); fq(R, (-w, hi, Z0), (w, hi, Z0), (w, C, zf), (-w, C, zf), (0, 0, 3), 'paint', '#5a1214'); fq(R, (-w, C, zf), (w, C, zf), (w, C, ZR), (-w, C, ZR), (0, 0, 5), 'paint', '#5a1214')
    fq(R, (-w, TOP, .15), (w, TOP, .15), (w, hi, .15), (-w, hi, .15), I, 'paint', RED); R.solid(0, TOP, .05, 2 * w, 3, .2, 0, 'wood'); R.box(0, TOP, .18, 1.06, 2.06, .05, 'paint', '#a02024', bevel=.012); [R.box(q * .23, TOP + y, .21, .34, h, .014, 'paint', '#8a181c', bevel=.006) for q in (-1, 1) for y, h in ((.2, .7), (1.05, .8))]; R.box(0, TOP + .98, .235, .9, .045, .05, 'brass', BR, bevel=.01); R.box(0, TOP + 2.06, .18, 1.2, .07, .07, 'walnut', WD, bevel=.008); [R.box(q * .57, TOP, .18, .08, 2.06, .07, 'walnut', WD, bevel=.008) for q in (-1, 1)]
    for i, (z, s) in enumerate(((1.35, 1), (2.15, -1), (2.75, 1), (3.55, -1), (4.2, 1), (4.75, -1))): y = TOP * (1 - max(0, z - Z0) / (zf - Z0)) + 1.42; wallpic(R, bill(i), s * w, y, z, .5, .7, -s * PI / 2, size=(160, 224)); 
    for z in (.62, 2.5, 4.2): R.lathe([(.05, 0), (.07, .02), (.05, .09), (0, .11)], 0, H(z) - .14 if z < 1 else H(z) - .15, z, 'plastic', '#ffcf8a', 12, glow=5, lamp='A'); R.spot((0, H(z) - .2, z), (0, -1, 0), 2.6, '#ffc27a', 165, .8, .08)
def shell(R):
    a0, a1 = (-WA, ZR), (WA, ZR); K = dict(h=C, dado=(.95, 'walnut', WD, '#5a3420'), skirt=(.12, '#1a1210')); P = [(-WA, ZR), (WA, ZR), (WB, ZE), (-WB, ZE)]
    R.poly(P, 0, 'planks', '#5a3a26'); [R.poly([(x0, z), (x1, z), (x1, ZR), (x0, ZR)], 0, 'planks', '#5a3a26') for x0, x1, z in ((-SH, SH, ZR - .3), (-3.05, -2.15, ZR - .14))]; R.poly(P, C, 'plaster', '#3a3330', up=False); R.solid(0, -.3, (ZE) / 2, 2 * WA + .6, .3, ZE + 1, 0, 'stone'); od = (-3.05, -2.15)
    R.wall((WB, ZE), (WA, ZR), 'paint', GRN, **K); R.wall((-WA, ZR), (-WB, ZE), 'paint', GRN, **K); R.wall((-WB, ZE), (WB, ZE), 'oldbrick', '#7a4a3a', h=C)
    R.wall((WA, ZR), (-WA, ZR), 'paint', GRN, th=.14, holes=[(WA - SH, WA + SH, 0, C), (WA - od[1], WA - od[0], 0, 2.1)], jamb=('walnut', WD), **K)
    for z in (8.6, 12.2, 15.6): w = wx(z); R.box(0, C - .2, z, 2 * w, .2, .22, 'paint', '#2a2422', bevel=.01)
    for x, z in ((1.95, 12.2), (-1.95, 8.6)): R.lathe([(.14, 0), (.14, .06), (.085, .1), (.08, C - .3), (.13, C - .2)], x, 0, z, 'paint', '#3a2a20', 16); R.solid(x, 0, z, .2, C, .2, 0, 'metal')
    for s, off, r, c in ((1, .5, .055, '#4a3a34'), (1, .75, .03, '#6a5a3a'), (-1, .45, .07, '#33302e')): R.tube([(s * (wx(ZR + .1) - off), C - .1, ZR + .05), (s * (wx(ZS) - off), C - .1, ZS)], r, 'paint', c, n=8)
    # everybody who ever played here
    k = 0
    for s in (-1, 1):
        for z in np.arange(8.0 if s > 0 else 6.6, 15.4, .62):
            for j in range(2):
                if (k * 7) % 11 == 3: k += 1; continue
                x, zz, yaw = wedge(z + .1 * (j % 2) + .03 * (k % 3), s); w, h = ((.3, .38), (.36, .28), (.26, .33))[k % 3]; picture(R, player(k % 9), x, 1.3 + .46 * j + .02 * (k % 2), zz, w, h, yaw, frame=('#17110e', '#6a4a24', '#2a2a2c')[k % 3], mat=.03, size=(75, 95), key=f'pl{k % 9}'); k += 1
    x, z, yaw = wedge(7.2, 1); horn(R, x, 1.75, z, yaw, 1.1)
def bar(R):   # along the wall by the stairs, on the left as you come in
    z = ZR + 1.25; x0, x1 = 1.35, 4.15; m, L = (x0 + x1) / 2, x1 - x0; R.box(m, 0, z, L, 1.04, .42, 'walnut', WD, bevel=.008); R.box(m, 1.04, z + .02, L + .12, .05, .58, 'walnut', '#6a3c22', bevel=.018); R.solid(m, 0, z, L, 1.08, .5, 0, 'wood', cover=True); n = 5
    [R.box(x0 + L * (i + .5) / n, .2, z + .215, L / n - .1, .68, .016, 'walnut', '#5a3420', bevel=.008) for i in range(n)]; R.tube([(x0, .2, z + .36), (x1, .2, z + .36)], .022, 'brass', BR, n=8); [R.tube([(x0 + L * q, .2, z + .36), (x0 + L * q, .2, z + .2)], .012, 'brass', BR, n=5) for q in (.05, .5, .95)]
    [stool(R, x, z + .72, RED, .78) for x in (1.75, 2.45, 3.15, 3.85)]; r = np.random.default_rng(5); zb = ZR + .16; R.box(m, 0, zb + .02, L, .9, .36, 'walnut', WD, bevel=.006); R.box(m, .9, zb + .02, L + .04, .035, .4, 'walnut', '#6a3c22', bevel=.008)
    fq(R, (x0 + .1, 1.0, ZR + .012), (x1 - .1, 1.0, ZR + .012), (x1 - .1, 2.2, ZR + .012), (x0 + .1, 2.2, ZR + .012), (m, 1.5, 9), 'chrome', '#6f7270'); [R.box(m, y, ZR + .1, L - .1, .025, .19, 'walnut', '#5a3420', bevel=.005) for y in (1.28, 1.72)]; R.box(m, 2.2, ZR + .1, L, .09, .22, 'walnut', WD, bevel=.01)
    for y in (.935, 1.305, 1.745):
        for i in range(int((L - .3) / .105)): X = x0 + .2 + i * .105; (r.random() < .9 and not (y < 1 and 2.3 < X < 3.0)) and bottle(R, X, y, ZR + .1 + .03 * r.random(), ('#7a3b12', '#c98a2a', '#2f6a3c', '#9fc4c8', '#8e1c1a', '#3b2a5a', '#d8c27a')[int(r.integers(7))], h=.24 + .07 * r.random(), r=.031, cap='#d8c28a')
    R.lamp((x0 + .2, 2.195, ZR + .15), (x1 - .2, 2.195, ZR + .15), (x1 - .2, 2.195, ZR + .19), (x0 + .2, 2.195, ZR + .19), 9, '#ffc070'); [pendant(R, x, C, z + .1, .55, .13, '#8a1a1c', 1.7, '#ffcf8a') for x in (2.0, 3.45)]
    R.prop('CashRegister_01', 2.65, .935, zb + .04, 0, s=.7); [mug(R, x0 + .3 + i * .1, 1.09, z - .12, '#e9e2d0', False) for i in range(3)]; im = sign(360, 200, '#14110f', [('GINGER ALE  6', 'Oswald', '#f0dca8', .2, .2), ('SAME, WITH A CHERRY  7', 'Oswald', '#f0dca8', .5, .2), ('CLAPPING IS FREE', 'Oswald', '#d8573c', .8, .2)], '#8a6a34'); picture(R, im, x1 + .32, 1.65, ZR, .5, .3, 0, frame='#6a4a24', mat=0, size=(180, 100), key='menu')
def stage(R):
    P = [(-wx(ZS), ZS), (wx(ZS), ZS), (WB, ZE), (-WB, ZE)]; R.poly(P, SY, 'planks', '#7a5030'); w = wx(ZS); fq(R, (-w, 0, ZS), (w, 0, ZS), (w, SY, ZS), (-w, SY, ZS), (0, 0, 0), 'walnut', '#2a1712'); R.box(0, SY - .03, ZS, 2 * w, .035, .05, 'brass', '#a8853f', bevel=.008); R.solid(0, 0, (ZS + ZE) / 2, 2 * w, SY, ZE - ZS, 0, 'wood')
    curtain(R, (WB - .05, ZE - .16), (-WB + .05, ZE - .16), SY + .01, C - .16, 'velvet', '#7a1420', 17, .06); piano(R, 2.1, 17.75, PY); drums(R, -.8, 18.6, PI); bass(R, -2.3, 17.1, PI + .4)
    for x, z in ((.35, 16.75), (-1.2, 16.6)): R.lathe([(.13, 0), (.14, .015), (.02, .04)], x, SY, z, 'iron', '#1c1c1e', 14); R.tube([(x, SY, z), (x, SY + 1.45, z)], .009, 'chrome', None, n=6); R.tube([(x, SY + 1.42, z + .02), (x, SY + 1.5, z - .1)], .024, 'steel', '#4a4c4e', n=10)
    R.box(-2.5, SY, 18.9, .55, .7, .4, 'paint', '#1a1a1c', bevel=.02, solid='wood')
    for x, z, tx, tz, c, I in ((-2.3, 15.5, -1.5, 17.6, '#ffdcb4', 17), (-.8, 15.5, -.4, 18.3, '#ffc9a0', 15), (.8, 15.5, .9, 17.6, '#ffdfba', 17), (2.3, 15.5, 1.7, 17.8, '#ffdcb4', 16)):
        R.lathe([(.05, 0), (.075, .02), (.075, .16), (.045, .2), (0, .205)], x, C - .44, z, 'paint', '#141414', 12); R.box(x, C - .26, z, .02, .1, .06, 'steel', '#2a2a2a', bevel=0); R.lathe([(0, 0), (.055, .001)], x, C - .446, z, 'paint', '#ffd9a0', 10, glow=7); d = np.array([tx - x, .9 - (C - .45), tz - z]); R.spot((x, C - .47, z), tuple(d / np.linalg.norm(d)), I, c, 62, .5, .05)
    for x in (-1.9, 0, 1.9): R.spot((x, C - .2, 19.3), (0, -.8, .45), 9, '#e0506a', 120, .8, .06)
    neon(R, 'THE CELLAR', -.0, 2.22, ZE - .3, PI, .2, '#ff5a3a', glow=5, light=.6); R.box(0, SY, 16.2, .4, .02, .3, 'rug', '#3a1a1c', bevel=0)
    # the jar
    with R.part('loot.tips', (2.75, 0, 15.6), kind='loot'): [R.box(2.75 + .03 * math.cos(i), .75 + .02 * i, 15.55 + .03 * math.sin(i), .07, .004, .045, 'paper', '#8aa67e', yaw=i, bevel=0) for i in range(6)]
    R.lathe([(.075, .74), (.08, .76), (.08, .9), (.065, .92)], 2.75, 0, 15.55, 'chrome', '#c8d8d6', 14); R.lathe([(.17, 0), (.03, .03), (.025, .7), (.17, .72), (.17, .74), (0, .74)], 2.75, 0, 15.55, 'walnut', WD, 14); wallpic(R, sign(120, 70, '#efe6cf', [('TIPS', 'SpecialElite', '#8a1a1c', .35, .4), ('they eat too', 'SpecialElite', '#2a2420', .75, .24)]), 2.75, .83, 15.465, .11, .065, PI, off=.004)
def office(R):   # behind the wall, on the right as you come down: a desk, the safe, cases, and the ladder to the sidewalk
    x0, x1, z0, z1 = -WA + .1, -SH - .16, 1.6, ZR - .14; q = dict(h=C, skirt=(.1, '#2a2420')); P = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]; od = (-3.05, -2.15)
    R.poly(P, 0, 'lino', '#6a6a5a'); R.poly(P, C, 'plaster', '#b8b0a0', up=False); R.wall((x1, z0), (x0, z0), 'paintbrick', '#b9ae97', **q); R.wall((x0, z0), (x0, z1), 'paintbrick', '#b9ae97', **q); R.wall((x1, z1), (x1, z0), 'paintbrick', '#b9ae97', **q); R.wall((x0, z1), (x1, z1), 'paint', '#a89c84', th=.001, solid=None, holes=[(od[0] - x0, od[1] - x0, 0, 2.1)], **q)
    door(R, 'office', sum(od) / 2, ZR - .07, 0, .88, 2.06, 'panel', WD, 'walnut', side=1, swing=1.5)
    im = sign(260, 70, '#1a1412', [('NOT THE RESTROOM', 'Oswald', '#e0c07a', .5, .5)]); wallpic(R, im, sum(od) / 2, 2.24, ZR, .52, .14, 0, size=(150, 40))
    strip(R, -2.6, C, 3.4, PI / 2, 1.2, 6, '#fff0d8'); table(R, x1 - .5, 3.3, PI / 2, 1.35, .7, .76, 'oak', '#8a5f35', 'walnut', WD); desk_lamp(R, x1 - .62, .765, 2.85, 1.3); mug(R, x1 - .5, .765, 3.6); R.box(x1 - .55, .765, 3.3, .22, .012, .3, 'paper', '#efe8d4', yaw=.2, bevel=0); bent(R, x1 - 1.2, 3.35, PI / 2)
    safebox(R, x0, 3.0, PI / 2); [picture(R, player(i + 3), x0, 1.6, 2.2 + i * .7, .3, .38, PI / 2, frame='#17110e', mat=.03, size=(75, 95), key=f'pl{(i + 3) % 9}') for i in range(3)]; books(R, x0 + .22, .62, 3.0, PI / 2, .4, 3)
    for i, (x, z, yaw, h, c) in enumerate(((x0 + .3, 4.5, .1, 1.0, '#26211f'), (x0 + .75, 4.72, -.08, .5, '#5a3a24'), (x0 + .75, 4.72, .1, .35, '#2a2a30'))): R.box(x, 0 if i < 2 else .5, z, .42, h, .3, 'leather', c, yaw=yaw, bevel=.05, solid='wood' if i < 2 else None); R.box(x, (0 if i < 2 else .5) + h * .5, z, .43, .02, .31, 'brass', BR, yaw=yaw, bevel=0)
    hx = -2.2; [R.tube([(hx + s * .2, 0, z0 + .16), (hx + s * .2, C, z0 + .16)], .02, 'steel', '#7a7f7d', n=6) for s in (-1, 1)]; [R.tube([(hx - .2, .3 + i * .3, z0 + .16), (hx + .2, .3 + i * .3, z0 + .16)], .013, 'steel', '#7a7f7d', n=5) for i in range(8)]; R.box(hx, C - .05, z0 + .42, .95, .05, .8, 'steel', '#5a605e', bevel=.006); [R.box(hx + s * .2, C - .09, z0 + .42, .05, .05, .78, 'steel', '#3f4543', bevel=0) for s in (-1, 1)]
    im = sign(240, 90, '#e8c23a', [('SIDEWALK', 'Oswald', '#1a1a1a', .32, .38), ('mind the pedestrians', 'Oswald', '#1a1a1a', .74, .24)]); wallpic(R, im, hx + .75, 1.75, z0, .42, .16, 0, size=(120, 45)); camera(R, 'cam0', wx(7.0) - .02, 2.35, 7.0, -PI / 2 + .55)
TABLES = ((-.15, 8.0), (1.55, 9.4), (-1.0, 10.4), (.75, 11.3), (-2.75, 10.0), (2.95, 10.9), (-2.55, 12.9), (-.75, 13.2), (1.15, 13.9), (2.65, 13.4))
def make():
    R = Room('cellar', at=(-7.161, 2790.84, 0), props=['garage'], h=C, name='The Cellar'); R.hole = dict(w=1.2, h=2.1); R.inside = (np.array([-WA + .1, .05, .2]), np.array([WA - .1, TOP + 1.95, ZE - .1])); R.probe = (0, 1.5, 11.5)
    stairs(R); shell(R); bar(R); stage(R); office(R); [bench(R, s, 8.4 if s > 0 else 6.9, 15.0) for s in (-1, 1)]; r = np.random.default_rng(8); k = 0
    for i, (x, z) in enumerate(TABLES):
        ctable(R, x, z, i); side = abs(x) > 2.4
        for a in ((-.75, .75) if not side else (0,)):
            yaw = a + (0 if not side else (PI / 2 if x > 0 else -PI / 2) * .5) + (r.random() - .5) * .2; px, pz = x - .52 * math.sin(yaw), z - .52 * math.cos(yaw); bent(R, px, pz, yaw)
            if (i * 2 + (a > 0)) % 3 != 1: R.point(f'g{k}', px, 0, pz, yaw); k += 1
    for z in (7.4, 10.4, 13.9): [downlight(R, s * (wx(z) - .7), C, z, 2.6, '#ffd6a8') for s in (-1, 1)]
    [R.spot((x, C - .25, z), (0, -1, 0), 1.5, '#ffcfa0', 170, .9, .12) for x, z in ((0, 7.0), (-.6, 9.6), (.9, 12.6), (-2.6, 6.8))]
    exitsign(R, 0, 2.42, ZR + .02, 0); stain(R, tracks(256, 512, 4, .3), 0, 9.5, 1.6, 7)
    for n_, x, y, z, q in (('front', 0, TOP, .75, 0), ('in', 0, 0, ZR + 1.0, 0), ('counter', 2.65, 0, ZR + 1.95, PI), ('clerk', 2.65, 0, ZR + .72, 0), ('till', 2.65, 0, ZR + .66, PI), ('sit', -.35, 0, 7.35, 0), ('tips', 2.75, 0, 14.95, 0), ('safe', -WA + 1.05, 0, 3.0, -PI / 2), ('hatch', -2.2, 0, 2.25, PI), ('office', -2.6, 0, ZR + .7, PI),
            ('band0', 2.1 - .72 * math.sin(PY), SY, 17.75 - .72 * math.cos(PY), PY), ('band1', -.8, SY, 19.15, PI), ('band2', -2.12, SY, 17.52, PI + .3), ('band3', .35, SY, 17.05, PI), ('stage', 0, 0, 15.2, 0)): R.point(n_, x, y, z, q)
    return R
