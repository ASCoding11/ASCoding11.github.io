"""The Monarch on 44th Street, where MIDNIGHT AT THE AUTOMAT plays: a gilt foyer with the box office, three hundred red seats under a balcony, a crown over the stage, the set behind the curtain
(part 'drape', js lifts it), and past the wings a corridor with the star's dressing room and the stage door. The front is js/city/landmarks/timessquare.js (theatres44). The inside is our own, after
the Broadway houses of the 1920s. js/rooms/monarch.js. Lamps: group A is the house, group B the stage. Heights: floor 0, stage SY."""
from kit import *; from stuff import *; from grand import *; from cloth import *; from goods import *
from rooms.subway import fq
from PIL import ImageColor
PI = math.pi; F1 = 5.4; W, H = 11.0, 10.6; ZW = 22.0; ZA = 20.7; SY = .95; PW, PH = 6.4, 7.0; ZB = 31.0; SW = 9.0; FH = 15.4; BZ, BY = 11.6, 3.15; FW = 7.6; X1, X2 = 11.2, 16.0
RED, WINE, CRM = '#6a141c', '#4c1220', '#d6c8ac'; GOLD = GILT; AIS = (2.55, 3.95)
def mould(R, a, b, r, tint=GOLD, n=8): R.tube([a, b], r, 'brass', tint, n=n)
def seat(R, x, z):   # tipped up, all but a few; it faces +z
    R.box(x, .1, z - .2, .5, .72, .07, 'velvet', RED, bevel=.03); R.box(x, .42, z - .02, .46, .1, .4, 'velvet', '#7a121c', bevel=.02, skip='b')
def seats(R):
    rows = [7.3 + i * .93 for i in range(14)]
    for i, z in enumerate(rows):
        for x0, n in ((-9.55, 10), (-2.16, 8), (4.15, 10)):
            if i > 11 and abs(x0) > 3: n = 8; x0 = x0 + (1.08 if x0 < 0 else 0)
            for j in range(n): seat(R, x0 + .27 + j * .54, z)
            for j in range(n + 1): R.box(x0 + j * .54, 0, z - .1, .045, .62, .4, 'walnut', '#5e3824', bevel=0, skip='b'); R.box(x0 + j * .54, .62, z - .08, .06, .035, .36, 'walnut', '#5a3420', bevel=0, skip='b')
            m = x0 + n * .27; R.box(m, .1, z - .245, n * .54, .7, .015, 'walnut', '#7a4a30', bevel=0, skip='b'); R.solid(m, 0, z - .1, n * .54, .84, .42, 0, 'cloth', cover=True)
            for s in (-1, 1): R.spot((m + s * (n * .27 + .06), .22, z), (s * .2, -1, 0), .06, '#ffd9a0', 150, .8, .02) if i % 2 == 0 and abs(m + s * n * .27) < 4.6 else None
def foyer(R):
    C = 3.6; K = dict(h=C, dado=(1.0, 'marble', '#6a2a2c', '#8a3a38'), skirt=(.16, '#2a1210'), crown=(.22, GOLD)); P = [(-FW, .2), (FW, .2), (FW, F1), (-FW, F1)]
    R.poly(P, 0, 'marble', '#d9cdb4'); R.box(0, .001, 3.0, 11.0, .012, 3.7, 'carpet', WINE, bevel=0); R.poly(P, C, 'plaster', '#e9dcc0', up=False); R.solid(0, -.3, ZB / 2, 2 * X2 + 2, .3, ZB + 2, 0, 'stone')
    R.wall((FW, F1), (FW, .2), 'paper', '#743034', **K); R.wall((-FW, .2), (-FW, F1), 'paper', '#743034', **K); R.wall((FW, .2), (-FW, .2), 'marble', '#cdbb98', h=C, th=.1, solid=None)
    holes = [(FW + s * 3.25 - .85, FW + s * 3.25 + .85, 0, 2.5) for s in (-1, 1)]; R.wall((-FW, F1), (FW, F1), 'paper', '#743034', th=.3, back=None, holes=holes, jamb=('walnut', '#4a2618'), **K); entrance(R, .2, 0, 'm', 'THE MONARCH', FW, C, '#cdbb98')
    for s in (-1, 1):
        x = s * 3.25; [R.box(x + e * .92, 0, F1 - .03, .14, 2.6, .08, 'brass', GOLD, bevel=.015) for e in (-1, 1)]; R.box(x, 2.5, F1 - .03, 2.0, .16, .1, 'brass', GOLD, bevel=.015); im = sign(220, 56, '#2a1210', [('AISLE ' + 'AB'[s < 0], 'Limelight', '#f0cf86', .5, .62)]); wallpic(R, im, x, 2.86, F1, .8, .2, PI, size=(140, 36))
        curtain(R, (x - .84, F1 + .26), (x - .5, F1 + .26), .02, 2.46, 'velvet', RED, 3, .05); curtain(R, (x + .5, F1 + .26), (x + .84, F1 + .26), .02, 2.46, 'velvet', RED, 3, .05)
        pilaster(R, s * 1.3, F1, PI, C - .22, .5, .1, '#d8c49a'); pilaster(R, s * 6.3, F1, PI, C - .22, .5, .1, '#d8c49a')
    for x in (-4.2, 4.2): chandelier(R, x, C, 2.9, .85, .55, 8, 13)
    [picture(R, showbill(i), s * (FW - .0), 1.95, z, 1.0, 1.5, -s * PI / 2, frame=GOLD, surf='brass', mat=0, size=(230, 345), key=f'bill{i % 4}') for i, (s, z) in enumerate(((-1, 4.5), (1, 1.6), (1, 4.6), (-1, 1.2)))]
    # the crown on the floor in brass, and the box office between the aisles: a walnut front, three little arches, a grille
    with R.frame(0, 0, F1 - .02, PI):
        R.box(0, 0, 1.15, 2.1, 1.08, .4, 'walnut', '#5a3018', bevel=.012); R.box(0, 1.08, 1.17, 2.25, .06, .56, 'marble', '#e2d6bf', bevel=.015); [R.box((i - 1) * .66, .2, 1.356, .54, .7, .015, 'walnut', '#7a4526', bevel=.01) for i in range(3)]; R.solid(0, 0, 1.15, 2.1, 1.14, .4, 0, 'wood', cover=True); [(R.box(e * 1.08, 0, .67, .06, 2.4, 1.34, 'walnut', '#5a3018', bevel=.01), R.solid(e * 1.08, 0, .67, .08, 2.4, 1.34, 0, 'wood')) for e in (-1, 1)]
        bars(R, -1.0, 1.0, 1.5, 2.25, 1.25, .1, .008, GOLD); R.box(0, 2.25, .68, 2.2, .3, 1.36, 'walnut', '#5a3018', bevel=.02); im = sign(520, 90, '#1c0f0a', [('BOX OFFICE', 'Limelight', '#ffcf72', .5, .62)]); wallpic(R, im, 0, 2.4, 1.363, 1.3, .22, 0, size=(260, 45), glow=.9)
        R.lamp((-.8, 2.24, .7), (.8, 2.24, .7), (.8, 2.24, .85), (-.8, 2.24, .85), 8, '#ffdca8'); [R.box(-.75 + i * .16, 1.14, 1.05, .12, .1, .16, 'paper', ('#e8c25a', '#c8472f', '#5f9ea8')[i % 3], bevel=0) for i in range(4)]; R.prop('CashRegister_01', .55, 1.14, 1.12, PI, s=.62)
def showbill(i):
    im = Image.new('RGB', (300, 450), '#101a30'); d = ImageDraw.Draw(im); r = np.random.default_rng(i); [d.point([int(r.integers(300)), int(r.integers(260))], fill='#d8e0f0') for _ in range(70)]; k = i % 4
    d.ellipse([190, 30, 262, 102], fill='#f2e3b0'); d.ellipse([174, 24, 246, 96], fill='#101a30')
    if k == 0: [d.rectangle([40 + a * 46, 190 + b * 52, 80 + a * 46, 236 + b * 52], fill=('#f0b45a', '#d8863a', '#f6d28a')[(a + b) % 3], outline='#c9ced2', width=4) for a in range(5) for b in range(3)]
    elif k == 1: d.polygon([(120, 350), (180, 350), (170, 240), (130, 240)], fill='#d9362f'); d.ellipse([128, 186, 172, 236], fill='#e8c9a4'); d.polygon([(100, 196), (200, 196), (176, 150), (124, 150)], fill='#1a1a1a'); d.line([165, 250, 230, 200], fill='#d9362f', width=16)
    elif k == 2: [d.polygon([(30 + a * 50, 350), (62 + a * 50, 350), (56 + a * 50, 262), (36 + a * 50, 262)], fill=('#c8472f', '#e8c25a')[a % 2]) for a in range(5)]; [d.ellipse([34 + a * 50, 226, 58 + a * 50, 258], fill='#e8c9a4') for a in range(5)]; [d.line([46 + a * 50, 340, 80 + a * 50, 300], fill=('#c8472f', '#e8c25a')[a % 2], width=11) for a in range(5)]
    else: d.ellipse([70, 210, 230, 330], fill='#f2ead6'); d.ellipse([96, 226, 204, 296], fill='#6a3a1a'); [d.arc([110 + a * 30, 150, 134 + a * 30, 210], 90, 270, fill='#f2ead6', width=5) for a in range(3)]
    d.rectangle([0, 356, 300, 450], fill='#8a1620'); text(d, (150, 384), 'MIDNIGHT AT THE', font('Limelight', 26), '#ffd98a'); text(d, (150, 420), 'AUTOMAT', font('Limelight', 46), '#ffd98a'); d.rectangle([6, 6, 293, 443], outline='#d8b25a', width=4); return im
_D = {}
def dish(k):   # what lies behind an automat's little door
    if k in _D: return _D[k]
    im = Image.new('RGB', (120, 118), '#e8c27a'); d = ImageDraw.Draw(im); [d.line([0, y, 120, y], fill=(238 - y // 3, 204 - y // 2, 134 - y // 2)) for y in range(118)]; d.rectangle([0, 92, 120, 118], fill='#8d9494'); d.ellipse([14, 80, 106, 104], fill='#f4f1e8', outline='#b8b4a8')
    if k == 0: d.polygon([(26, 88), (92, 88), (92, 56), (26, 74)], fill='#c8843a'); d.polygon([(26, 74), (92, 56), (96, 50), (30, 66)], fill='#f0c878'); d.polygon([(30, 86), (90, 86), (90, 66), (30, 78)], fill='#a0202c')
    elif k == 1: [d.polygon([(24 + q, 88), (74 + q, 88), (49 + q, 44)], fill=c) for q, c in ((14, '#d8b070'), (0, '#f0dcb0'))]; d.line([30, 78, 68, 78], fill='#4a8a3a', width=5); d.line([34, 70, 64, 70], fill='#c8402a', width=5)
    elif k == 2: d.rectangle([40, 48, 80, 90], fill='#f4f1e8'); d.ellipse([40, 42, 80, 56], fill='#5a3018', outline='#d8d2c0'); d.arc([74, 54, 98, 80], 270, 90, fill='#f4f1e8', width=6); [d.arc([50 + q, 14, 60 + q, 40], 90, 270, fill='#fff6e0', width=3) for q in (0, 12)]
    elif k == 3: d.ellipse([24, 52, 96, 96], fill='#b8702a'); d.ellipse([34, 56, 86, 82], fill='#e8b868'); d.ellipse([48, 58, 72, 72], fill='#f6e8c0')
    elif k == 4: [d.ellipse([24 + q * 24, 58, 50 + q * 24, 92], fill='#c87830', outline='#8a4a1a', width=3) for q in range(3)]; [d.arc([28 + q * 24, 62, 46 + q * 24, 84], 200, 330, fill='#f0c080', width=3) for q in range(3)]
    else: d.pieslice([26, 34, 94, 116], 180, 360, fill='#d84a5a'); d.ellipse([50, 24, 70, 44], fill='#f8f0e0'); d.ellipse([56, 18, 66, 28], fill='#c81a2a')
    _D[k] = im; return im
def house(R):   # walls, ceiling, balcony, boxes
    z0 = F1 + .3; K = dict(dado=(1.1, 'walnut', '#4a2618', '#6a3a20'), skirt=(.16, '#241010')); R.poly([(-W, z0), (W, z0), (W, ZA), (-W, ZA)], 0, 'carpet', '#6a1a24'); R.poly([(-FW, F1), (FW, F1), (FW, z0), (-FW, z0)], 0, 'carpet', '#6a1a24')
    R.wall((W, ZW), (W, z0), 'paper', '#743034', h=H, **K); R.wall((-W, z0), (-W, ZW), 'paper', '#743034', h=H, **K); R.wall((W, z0), (-W, z0), 'paper', '#602629', h=BY, holes=[(W + s * 3.25 - .85, W + s * 3.25 + .85, 0, 2.5) for s in (-1, 1)], **K)
    # the balcony: a gilt front that bows towards the stage, its underside with lamps, rows of seats above
    n = 24; xs = np.linspace(-W, W, n + 1); bz = lambda x: BZ + 1.1 * math.cos(x / W * PI / 2); R.poly([(-W, z0)] + [(W, z0)] + [(x, bz(x)) for x in xs[::-1]], BY, 'plaster', '#d9c49a', up=False)
    prof = ((BY, .0), (BY + .1, .12), (BY + .2, .06), (BY + .75, .2), (BY + .85, .3), (BY + .95, .24), (BY + 1.0, .0)); cols = (GOLD, GOLD, CRM, GOLD, RED, RED)
    for a, b in zip(xs, xs[1:]):
        for (ya, oa), (yb, ob), c in zip(prof, prof[1:], cols): fq(R, (a, ya, bz(a) + oa), (b, ya, bz(b) + oa), (b, yb, bz(b) + ob), (a, yb, bz(a) + ob), ((a + b) / 2, (ya + yb) / 2 + (.3 if yb > BY + .9 else 0), bz(a) + 5), 'velvet' if c == RED else 'paint' if c == CRM else 'brass', c)
        m = (a + b) / 2; R.lathe([(.0, -.05), (.09, -.03), (.13, .02), (.09, .06), (0, .07)], m, BY + .47, bz(m) + .15, 'brass', GOLD, 8)
    for i in range(7): x = -W + 1.6 + i * (2 * W - 3.2) / 6; R.lathe([(.05, 0), (.09, .02), (.075, .12), (0, .15)], x, BY + .3, bz(x) + .24, 'paint', '#ffe2b0', 10, glow=4, lamp='A'); R.spot((x, BY + .4, bz(x) + .5), (0, .2, 1), 2.0, '#ffe4c4', 150, .8, .06)
    for i in range(5):
        z = BZ - .9 - i * .95; y = BY + .35 + i * .5; R.box(0, BY + .02, z - .1, 2 * W, y - BY - .02, .95, 'carpet', '#5a1620', bevel=0, skip='b')
        for x0, m in ((-10.4, 12), (-2.7, 10), (3.9, 12)): [R.box(x0 + .27 + j * .54, y + .1, z - .2, .5, .72, .08, 'velvet', RED, bevel=0, skip='b') for j in range(m)]
    zb = BZ - 5.6; R.wall((W, zb), (-W, zb), 'paper', '#602629', y=BY, h=H - BY, solid=None); [downlight(R, x, BY, z, 2.4, '#ffe4c8') for x in (-8.4, -5.0, -1.7, 1.7, 5.0, 8.4) for z in (7.4, 10.2)]; [R.solid(s * 7.0, 0, 11.2, .3, BY, .3, 0, 'stone') for s in (-1, 1)]; [R.lathe([(.17, 0), (.17, .3), (.12, .36), (.12, BY - .5), (.2, BY - .2), (.22, BY)], s * 7.0, 0, 11.2, 'marble', '#8a4a3a', 18) for s in (-1, 1)]
    # the ceiling: midnight blue in a gilt oval, stars, and the big light
    hole = Point(0, 0).buffer(1, 40); from shapely import affinity; ov = affinity.translate(affinity.scale(hole, 7.2, 4.0), 0, 16.2); R.poly([(-W, zb), (W, zb), (W, ZW), (-W, ZW)], H, 'plaster', '#d8c49a', up=False, cut=ov); t = np.linspace(0, 2 * PI, 49); e = lambda a, k, y: (7.2 * k * math.cos(a), y, 16.2 + 4.0 * k * math.sin(a))
    for a, b in zip(t, t[1:]): fq(R, e(a, 1, H), e(b, 1, H), e(b, .97, H + .7), e(a, .97, H + .7), (0, H, 16.2), 'paint', CRM); fq(R, (0, H + 1.3, 16.2), e(a, .97, H + .7), e((a + b) / 2, .97, H + .7), e(b, .97, H + .7), (0, 0, 16.2), 'paint', '#1d3468')
    R.tube([e(a, 1.02, H) for a in t], .11, 'brass', GOLD, n=8, caps=False); R.tube([e(a, 1.1, H) for a in t], .04, 'brass', GOLD, n=6, caps=False); [R.lamp(tuple(e(a, .985, H + .12)), tuple(e(b, .985, H + .12)), tuple(e(b, .95, H + .14)), tuple(e(a, .95, H + .14)), 5, '#ffe0bc') for a, b in zip(t[::2], t[2::2])]
    r = np.random.default_rng(4)
    for i in range(46): a, q = r.random() * 2 * PI, .12 + .8 * r.random() ** .6; x, y, z = 7.2 * q * math.cos(a), H + 1.28 - .6 * q * q * 1.0, 16.2 + 4.0 * q * math.sin(a); s = .035 + .04 * r.random(); y -= .06; fq(R, (x - s, y, z), (x, y, z - s), (x + s, y, z), (x, y, z + s), (x, 0, z), 'paint', '#ffe6b0', glow=1.4)
    chandelier(R, 0, H + 1.25, 16.2, 3.4, 1.7, 16, 60)
    # two boxes on each side, one over the other, gilt shells on the wall
    for s in (-1, 1):
        for y in (2.9, 5.9):
            zc = 18.6; m = 10; q = np.linspace(-PI / 2, PI / 2, m + 1); f = lambda a, k=0: (s * (W - (1.15 + k) * math.cos(a)), zc + (1.75 + k) * math.sin(a))
            for a, b in zip(q, q[1:]):
                (xa, za), (xb, zb_) = f(a), f(b); (xc, zc_), (xd, zd) = f(a, -.2), f(b, -.2); I = (s * (W - 9), y + .5, zc); fq(R, (xc, y - .35, zc_), (xd, y - .35, zd), (xb, y, zb_), (xa, y, za), (I[0], y - 4, zc), 'brass', GOLD); fq(R, (xa, y, za), (xb, y, zb_), (xb, y + .7, zb_), (xa, y + .7, za), I, 'paint', CRM); fq(R, (xa, y + .7, za), (xb, y + .7, zb_), (xb, y + .85, zb_), (xa, y + .85, za), I, 'velvet', RED); fq(R, (s * (W - .4), y + .85, zc), (xa, y + .85, za), ((xa + xb) / 2, y + .85, (za + zb_) / 2), (xb, y + .85, zb_), (0, y + 9, zc), 'velvet', WINE)
                fq(R, (s * W, y - .35, zc), (xc, y - .35, zc_), ((xc + xd) / 2, y - .35, (zc_ + zd) / 2), (xd, y - .35, zd), (0, -9, zc), 'plaster', '#d8c49a'); mould(R, (xa, y + .06, za), (xb, y + .06, zb_), .04); mould(R, (xa, y + .68, za), (xb, y + .68, zb_), .035)
            R.box(s * (W - .03), y + .85, zc, .06, 1.75, 2.5, 'velvet', '#2a0c12', bevel=0); curtain(R, *(((s * (W - .16), zc - 1.3), (s * (W - .16), zc - .75))[::-s]), y + .85, y + 2.55, 'velvet', RED, 4, .05); curtain(R, *(((s * (W - .16), zc + .75), (s * (W - .16), zc + 1.3))[::-s]), y + .85, y + 2.55, 'velvet', RED, 4, .05); R.box(s * (W - .14), y + 2.5, zc, .22, .16, 2.9, 'brass', GOLD, bevel=.03)
            R.spot((s * (W - .5), y + 2.3, zc), (-s * .2, -1, 0), 2.2, '#ffe0bc', 150, .8, .06); R.lathe([(0, 0), (.05, .02), (.07, .12), (0, .18)], s * (W - .35), y + 2.28, zc, 'paint', '#ffe2b0', 10, glow=3, lamp='A')
        for z in (7.4, 9.9, 12.6, 15.2): pilaster(R, s * W, z, -s * PI / 2, BY - .02 if z < 11.8 else H - .5, .55, .14, '#c4ad84')
        for z in (13.9, 16.3): R.tube([(s * (W - .02), 2.3, z), (s * (W - .2), 2.25, z), (s * (W - .2), 2.4, z)], .02, 'brass', GOLD, n=6); R.lathe([(.05, 0), (.09, .06), (.08, .2), (.03, .26)], s * (W - .2), 2.4, z, 'paint', '#ffe2b0', 10, glow=4, lamp='A'); R.spot((s * (W - .3), 2.6, z), (0, 1, 0), 2.6, '#ffe0bc', 160, .8, .06)
        R.box(s * (W - .1), H - .5, (BZ + ZW) / 2, .2, .5, ZW - BZ, 'brass', GOLD, bevel=.05)
def prosc(R):
    I = (0, 3, 10); hp = [(W - PW, W + PW, 0, PH), (W + 9.0, W + 9.95, 0, 2.1)]; R.wall((-W, ZW), (W, ZW), 'paint', '#c4ad84', th=.5, h=H, holes=hp, back=('paint', '#141214'), jamb=('brass', GOLD)); fq(R, (-SW, H, ZW + .5), (SW, H, ZW + .5), (SW, FH, ZW + .5), (-SW, FH, ZW + .5), (0, 9, 30), 'paint', '#141214')
    for k, (o, r, c) in enumerate(((.12, .1, GOLD), (.42, .16, '#c89a44'), (.78, .09, GOLD))):   # the frame: three mouldings, roses between
        w, h = PW + o, PH + o; R.tube([(-w, SY * 0, ZW - .04), (-w, h - .9, ZW - .04), (-w + .26, h - .26, ZW - .04), (-w + .9, h, ZW - .04), (w - .9, h, ZW - .04), (w - .26, h - .26, ZW - .04), (w, h - .9, ZW - .04), (w, 0, ZW - .04)], r, 'brass', c, n=8, caps=False)
    for s in (-1, 1): fq(R, (s * PW, PH, ZW - .01), (s * PW, PH - .95, ZW - .01), (s * (PW - .32), PH - .32, ZW - .01), (s * (PW - .95), PH, ZW - .01), I, 'paint', '#c8a05a')
    ro = lambda x, y, r=.1: R.tube([(x, y, ZW), (x, y, ZW - .09)], r, 'brass', GOLD, n=8)
    [ro(s * (PW + .61), .9 + i * .55) for s in (-1, 1) for i in range(11)]; [ro(-PW + .4 + i * .58, PH + .61) for i in range(23)]; [R.box(s * 8.6, 1.0, ZW - .03, 1.5, 6.4, .06, 'paint', '#8a2a2c', bevel=.02) for s in (-1, 1)]; [[R.tube([(s * 8.6 - .75, y, ZW - .05), (s * 8.6 + .75, y, ZW - .05)], .045, 'brass', GOLD, n=6) for y in (1.0 if s < 0 else 2.3, 7.4)] for s in (-1, 1)]
    # the crown
    pts = [(-1.0, 0), (1.0, 0), (1.25, .95), (.62, .5), (0, 1.15), (-.62, .5), (-1.25, .95)]; y = PH + 1.0; f = lambda p, d: (p[0], y + p[1], ZW - d); [fq(R, f(pts[a], .2), f(pts[b], .2), tuple((np.array(f(pts[b], .2)) + f(pts[c], .2)) / 2), f(pts[c], .2), (0, y, 5), 'brass', '#e8bc58') for a, b, c in ((0, 1, 3), (1, 2, 3), (0, 3, 5), (3, 4, 5), (0, 5, 6))]; R.tube([f(p, .2) for p in pts] + [f(pts[0], .2)], .05, 'brass', GOLD, n=6)
    [R.lathe([(0, -.11), (.1, -.03), (.1, .04), (0, .11)], p[0], y + p[1] + .1, ZW - .2, 'chrome', c, 10, glow=.4) for p, c in ((pts[2], '#c8202c'), (pts[4], '#2b63d0'), (pts[6], '#c8202c'))]; R.box(0, y, ZW - .2, 2.1, .2, .12, 'brass', '#e8bc58', bevel=.03); R.spot((0, y - .4, ZW - 1.6), (0, .5, 1), 9, '#ffe8cc', 80, .7, .06)
    # apron, footlights, steps
    E = 8.85; fq(R, (-W, 0, ZA), (E, 0, ZA), (E, SY, ZA), (-W, SY, ZA), I, 'walnut', '#3a1a12'); fq(R, (E, 0, ZA), (E, 0, ZW), (E, SY, ZW), (E, SY, ZA), (99, 0, ZW), 'walnut', '#3a1a12'); R.poly([(E, ZA), (W, ZA), (W, ZW + .5), (E, ZW + .5)], 0, 'carpet', '#6a1a24'); R.poly([(-W, ZA), (E, ZA), (E, ZW + .5), (-W, ZW + .5)], SY, 'planks', '#6a452a'); R.poly([(-SW, ZW + .5), (SW, ZW + .5), (SW, ZB), (-SW, ZB)], SY, 'planks', '#5a3a26'); R.solid((E - W) / 2, 0, (ZA + ZB) / 2, W + E, SY, ZB - ZA, 0, 'wood')
    for i in range(15): x = -5.6 + i * .8; R.lathe([(.13, 0), (.14, .05), (.1, .13), (0, .16)], x, SY, ZA + .16, 'brass', GOLD, 10); R.spot((x, SY + .12, ZA + .36), (0, .75, 1), 1.5, '#ffd8a0', 120, .8, .05, 'B')
    for s in (-1,):
        for i in range(4): R.box(s * 8.2, 0, ZA - .15 - (3 - i) * .3, 1.3, SY * (i + 1) / 5, .3, 'walnut', '#5a3018', bevel=.006); R.solid(s * 8.2, 0, ZA - .15 - (3 - i) * .3, 1.3, SY * (i + 1) / 5, .3, 0, 'wood')
def stage(R):
    I = (0, 3, 25); [fq(R, (s * SW, 0, ZW + .5), (s * SW, 0, ZB), (s * SW, FH, ZB), (s * SW, FH, ZW + .5), I, 'paint', '#171517') for s in (-1,)]; R.wall((SW, ZB), (SW, ZW + .5), 'paint', '#171517', h=FH, th=.12, back=('paintbrick', '#a89f8c'), holes=[(ZB - 25.4, ZB - 24.0, SY, SY + 2.3)], jamb=('paint', '#2a2628')); R.solid(-SW - .1, 0, 26.7, .2, 5, 9, 0, 'stone')
    fq(R, (-SW, SY, ZB), (SW, SY, ZB), (SW, FH, ZB), (-SW, FH, ZB), I, 'paint', '#111a30'); R.solid(0, 0, ZB + .1, 2 * SW, 6, .2, 0, 'stone'); fq(R, (-SW, FH, ZW + .5), (SW, FH, ZW + .5), (SW, FH, ZB), (-SW, FH, ZB), (0, 0, 26), 'paint', '#0c0b0c')
    with R.part('drape', (0, SY, ZW + .75), kind='free'): curtain(R, (PW + .5, ZW + .75), (-PW - .5, ZW + .75), SY + .02, PH + .5, 'velvet', '#701019', 26, .13); [R.box(0, SY + .16 + i * .16, ZW + .6, 2 * PW + .8, .05, .03, 'brass', GOLD, bevel=0) for i in range(2)]
    curtain(R, (PW + .2, ZW + .3), (-PW - .2, ZW + .3), PH - 1.0, PH + .3, 'velvet', '#7c121b', 20, .1); R.box(0, PH - 1.05, ZW + .2, 2 * PW, .1, .04, 'brass', GOLD, bevel=0)
    for z in (24.4, 27.0): [curtain(R, (s * 8.7 if s > 0 else -6.6, z), (6.6 if s > 0 else -8.7, z), SY + .02, 8.6, 'velvet', '#15131a', 7, .1) for s in (-1, 1)]
    # what stands there: the sky, a street, the automat's wall of little doors
    im = Image.new('RGB', (720, 330), '#0f1b3a'); d = ImageDraw.Draw(im); r = np.random.default_rng(2); [d.line([0, y, 720, y], fill=(15 + y // 9, 27 + y // 10, 58 + y // 6)) for y in range(330)]; [d.ellipse([x, y, x + 2, y + 2], fill='#f0e8c8') for x, y in zip(r.integers(0, 720, 120), r.integers(0, 190, 120))]; d.ellipse([520, 24, 584, 88], fill='#f4e6b4'); x = 0
    while x < 720:
        w, h = int(r.integers(24, 62)), int(r.integers(70, 210)); c = int(r.integers(14, 30)); d.rectangle([x, 330 - h, x + w, 330], fill=(c, c + 6, c + 26)); [d.rectangle([a, b, a + 3, b + 5], fill='#f0c060') for a in range(x + 5, x + w - 6, 9) for b in range(330 - h + 8, 326, 12) if r.random() < .4]
        if h > 180: d.polygon([(x + w * .3, 330 - h), (x + w * .7, 330 - h), (x + w / 2, 330 - h - 40)], fill=(c, c + 6, c + 26))
        x += w + int(r.integers(0, 5))
    f = R.decal(im, (8.2, SY + .1, ZB - .15), (-8.2, SY + .1, ZB - .15), (-8.2, SY + 7.4, ZB - .15), (8.2, SY + 7.4, ZB - .15), size=(720, 330), glow=.35)
    zs = 28.7; R.box(0, SY, zs, 9.4, 3.3, .3, 'paint', '#1f5a5c', bevel=.02, solid='wood'); R.box(0, SY + 3.3, zs, 9.7, .3, .5, 'paint', '#143c40', bevel=.05); [R.box(0, SY + 3.3 + q, zs - .24, 9.74, .035, .06, 'chrome', '#d8dcdc', bevel=.01) for q in (0, .265)]; R.box(0, SY, zs - .17, 9.4, .35, .06, 'chrome', '#c8cccc', bevel=.01)
    for i in range(14):
        for j in range(4):
            x = -4.2 + i * .646; y = SY + .62 + j * .63; R.box(x, y, zs - .16, .54, .53, .04, 'chrome', '#cfd4d4', bevel=0); R.decal(dish((i * 3 + j * 5) % 6), (x + .21, y + .06, zs - .187), (x - .21, y + .06, zs - .187), (x - .21, y + .47, zs - .187), (x + .21, y + .47, zs - .187), size=(120, 118), key=f'dish{(i * 3 + j * 5) % 6}', glow=1.3); R.tube([(x + .235, y + .24, zs - .18), (x + .235, y + .24, zs - .24)], .025, 'brass', GOLD, n=6)
    neon(R, 'AUTOMAT', 0, SY + 3.95, zs - .1, PI, .7, '#ff4a3a', glow=6, group='B', light=2.5); neon(R, 'OPEN AT MIDNIGHT', 0, SY + 3.42, zs - .27, PI, .13, '#6fe0ff', glow=4, group='B', light=0)
    for s in (-1, 1): R.lathe([(.16, 0), (.16, .1), (.05, .2), (.04, 3.0), (.09, 3.05)], s * 5.9, SY, 27.6, 'iron', '#1f3a34', 12); R.lathe([(.09, 0), (.2, .16), (.17, .34), (0, .42)], s * 5.9, SY + 3.05, 27.6, 'paint', '#ffe8c0', 12, glow=4, lamp='B'); R.solid(s * 5.9, SY, 27.6, .2, 3, .2, 0, 'metal')
    for x, z in ((-4.4, 27.2), (4.4, 27.2)): R.lathe([(.24, 0), (.04, .05), (.03, .7), (.42, .72), (.42, .75), (0, .75)], x, SY, z, 'chrome', '#d8dcdc', 18); R.solid(x, SY, z, .7, .75, .7, 0, 'metal')
    # lamps on the pipes
    for z, y in ((23.6, 7.7), (26.2, 8.6)): R.tube([(-7, y, z), (7, y, z)], .03, 'steel', '#2a2a2a', n=6); [(R.lathe([(.1, 0), (.12, .05), (.09, .3), (0, .34)], x, y - .4, z, 'paint', '#1a1a1a', 10), R.spot((x, y - .45, z), (-x * .05, -1, .28 if z < 25 else .1), 26, c, 62, .5, .08, 'B')) for x, c in zip((-5.4, -3.2, -1.1, 1.1, 3.2, 5.4), ('#ffd9a8', '#ffc2d0', '#fff0d8', '#fff0d8', '#c8dcff', '#ffd9a8'))]
    [R.spot((x, 8.0, 14.5), tuple(np.array([-x * .6, -4.6, 10.0]) / 12), 60, '#fff0dc', 40, .4, .1, 'B') for x in (-7, 0, 7)]; R.spot((-7.8, 3.6, 24.2), (0, -1, 0), 2, '#5f7fd8', 160, .8, .1); R.spot((7.8, 3.6, 25.4), (0, -1, 0), 2.4, '#5f7fd8', 160, .8, .1)
def backstage(R):   # x beyond the wing: a passage from the house to the stage door, and the star's room
    a, z0, z1, hb = SW + .12, ZW + .5, ZB, 2.9; cor = 11.1; br = ('paintbrick', '#a89f8c'); K = dict(h=hb, skirt=(.12, '#3a3632')); R.poly([(a, z0), (cor, z0), (cor, z1), (a, z1)], 0, 'lino', '#6f6a5c'); R.poly([(a, z0), (X2, z0), (X2, z1), (a, z1)], hb, 'plaster', '#b9b2a2', up=False)
    # steps from the wing down to the passage
    for i in range(4): y = SY * (4 - i) / 5; R.box(a + .15 + i * .28, 0, 24.7, .28, y, 1.4, 'oldplanks', '#6a5038', bevel=.005); R.solid(a + .15 + i * .28, 0, 24.7, .28, y, 1.4, 0, 'wood')
    R.poly([(SW, 24.0), (a, 24.0), (a, 25.4), (SW, 25.4)], SY, 'oldplanks', '#6a5038'); R.wall((SW + .12, z1), (cor, z1), *br, **K); sd = (26.4, 27.35); R.wall((cor, z1), (cor, z0), *br, th=.12, back=('paper', '#c9828a'), holes=[(z1 - sd[1], z1 - sd[0], 0, 2.1)], jamb=('paint', '#e4dfd2'), **K); R.wall((cor, z0), (a, z0), *br, th=.001, solid=None, holes=[(cor - 9.95, cor - 9.0 - .12, 0, 2.1)], **K)
    door(R, 'pass', 9.52, ZW + .1, 0, .84, 2.06, 'steel', '#8a2a2c', side=1, swing=1.5); im = sign(300, 90, '#1a1210', [('CAST ONLY', 'Oswald', '#f0cf86', .34, .4), ('yes, you too', 'Oswald', '#c8a878', .76, .26)]); wallpic(R, im, 9.48, 2.3, ZW, .6, .18, PI, size=(150, 45))
    door(R, 'star', cor + .06, sum(sd) / 2, -PI / 2, .92, 2.06, 'panel', '#e4dfd2', side=1, swing=1.5); im, d = pic(160, 160, '#e4dfd2'); d.polygon([(80 + (70 if k % 2 == 0 else 28) * math.sin(k * PI / 5), 82 - (70 if k % 2 == 0 else 28) * math.cos(k * PI / 5)) for k in range(10)], fill='#d8a93a'); wallpic(R, im, cor, 2.42, sum(sd) / 2, .42, .42, -PI / 2, size=(100, 100))
    # the stage door at the end of the passage, a board, a bench, a fire bucket
    R.box(10.1, 0, z1 - .04, 1.1, 2.16, .06, 'steel', '#5a6460', bevel=.01); R.box(10.1, .95, z1 - .1, .9, .06, .07, 'steel', '#c43a30', bevel=.01); exitsign(R, 10.1, 2.45, z1 - .02, PI); wallpic(R, sign(240, 300, '#c9b48a', [('CALL', 'Oswald', '#2a2420', .12, .14), ('Tue  7:30', 'CourierPrime', '#2a2420', .3, .09), ('Wed  7:30', 'CourierPrime', '#2a2420', .42, .09), ('Thu  7:30', 'CourierPrime', '#2a2420', .54, .09), ('Fri  7:30', 'CourierPrime', '#2a2420', .66, .09), ('who took the pie?', 'Caveat', '#a02a2a', .85, .13)]), cor, 1.6, 29.2, .6, .75, -PI / 2, size=(150, 188))
    [strip(R, 10.3, hb, z, PI / 2, 1.2, 6, '#fff0d8') for z in (24.2, 28.6)]; R.box(10.85, 0, 23.4, .4, .45, 1.3, 'oak', '#7a5230', bevel=.01, solid='wood'); [cardbox(R, 9.4, 0, 28.6 + i * .6, .45, .4, .5, .1 * i, solid='wood') for i in range(2)]
    # the star's room
    x0 = cor + .12; q = ('paper', '#c9828a'); K2 = dict(h=hb, dado=(.95, 'paint', '#efe4d2', '#d8c8ac'), skirt=(.12, '#e4d8c4'), crown=(.1, '#efe4d2')); zc0, zc1 = 24.6, 30.6; R.poly([(x0 - .12, zc0), (X2, zc0), (X2, zc1), (x0 - .12, zc1)], 0, 'carpet', '#6a5a72'); R.wall((x0, zc1), (X2, zc1), *q, **K2); R.wall((X2, zc1), (X2, zc0), *q, **K2); R.wall((X2, zc0), (x0, zc0), *q, **K2)
    with R.frame(X2, 0, 27.4, -PI / 2):   # the mirror with its bulbs, the table
        R.box(0, .68, .28, 2.4, .06, .52, 'paint', '#efe4d2', bevel=.012); [R.box(s * .95, 0, .28, .46, .68, .48, 'paint', '#e4d6c0', bevel=.01) for s in (-1, 1)]; [R.box(s * .95, y, .525, .38, .16, .012, 'paint', '#efe4d2', bevel=.006) for s in (-1, 1) for y in (.1, .3, .5)]; R.solid(0, 0, .28, 2.4, .74, .52, 0, 'wood', cover=True)
        R.box(0, .82, .03, 1.7, 1.2, .05, 'paint', '#efe4d2', bevel=.02); R.mirror((-.72, .92, .058), (.72, .92, .058), (.72, 1.92, .058), (-.72, 1.92, .058)); B = [(s * .79, .95 + i * .24) for s in (-1, 1) for i in range(5)] + [(-.6 + i * .3, 1.97) for i in range(5)]; [R.lathe([(0, -.04), (.035, -.02), (.035, .02), (0, .04)], x, y, .09, 'paint', '#fff0d0', 8, glow=6, lamp='A') for x, y in B]; [R.spot((x, y, .16), (0, 0, 1), 2.0, '#ffe8c8', 170, .8, .05) for x, y in ((-.75, 1.4), (.75, 1.4), (0, 1.95))]
        r = np.random.default_rng(3); [bottle(R, -1.05 + i * .1, .74, .2 + .08 * (i % 2), ('#c86a7a', '#e8d0a0', '#7a5fae')[i % 3], .1 + .04 * r.random(), .02) for i in range(5)]; R.lathe([(.05, 0), (.07, .1), (.06, .2), (.07, .24)], .95, .74, .2, 'enamel', '#5f9ea8', 14); [(R.tube([(.95, .9, .2), (.95 + .12 * math.cos(t), 1.2 + .05 * math.sin(3 * t), .2 + .1 * math.sin(t))], .006, 'paint', '#3a6a3a', n=4), R.lathe([(0, -.03), (.05, 0), (.03, .04), (0, .05)], .95 + .12 * math.cos(t), 1.22 + .05 * math.sin(3 * t), .2 + .1 * math.sin(t), 'velvet', ('#c8202c', '#e87a8a')[k % 2], 8)) for k, t in enumerate(np.linspace(0, 2 * PI, 8)[:-1])]
        R.lathe([(.09, 0), (.09, .015), (.02, .03), (.02, .12), (.07, .15), (.085, .22), (.05, .3), (0, .31)], .5, .74, .24, 'velvet', '#2a1a2a', 12)
        with R.part('loot.necklace', (.5, .74, .24), kind='loot'): R.tube([(.5 + .082 * math.sin(t), .94 - .035 * math.cos(t), .24 + .082 * math.cos(t)) for t in np.linspace(0, 2 * PI, 17)], .008, 'chrome', '#f4f6ff', n=5, caps=False, glow=.4); R.lathe([(0, -.03), (.02, -.01), (.018, .01), (0, .02)], .5, .89, .335, 'chrome', '#2b63d0', 8, glow=.5)
        stool(R, 0, .95, '#c9828a', .5)
    rail(R, 13.2, zc1 - .35, 0, 2.6, ('#c8202c', '#e8c25a', '#2b5f8a', '#f0e6d0', '#7a2a5a'), dress=True); [hat_(R, 12.2 + i * .45, 1.872, zc1 - .3, c) for i, c in enumerate(('#c8202c', '#1a1a1e', '#e8c25a', '#f0e6d0'))]; R.box(13.2, 1.84, zc1 - .3, 2.6, .025, .36, 'paint', '#efe4d2', bevel=.004)
    with R.frame(13.0, 0, zc0 + .5, 0): R.box(0, .12, 0, 1.7, .3, .75, 'velvet', '#7a5fae', bevel=.05); R.box(0, .36, -.28, 1.7, .5, .2, 'velvet', '#7a5fae', bevel=.06); [R.box(s * .82, .12, 0, .16, .5, .75, 'velvet', '#6a509a', bevel=.05) for s in (-1, 1)]; R.box(.45, .42, -.08, .36, .3, .12, 'velvet', '#e8c25a', bevel=.05, tilt=-.3); R.solid(0, 0, 0, 1.75, .6, .8, 0, 'cloth', cover=True)
    [picture(R, showbill(i), 12.2 + i * .85, 1.85, zc0, .56, .82, 0, frame=GOLD, surf='brass', mat=0, size=(230, 345), key=f'bill{i % 4}') for i in range(3)]; downlight(R, 13.4, hb, 26.2, 3, '#ffe8d0'); downlight(R, 13.4, hb, 29.0, 3, '#ffe8d0')
def hat_(R, x, y, z, c): R.lathe([(.16, 0), (.165, .01), (.09, .015), (.085, .1), (.06, .13), (0, .125)], x, y, z, 'wool', c, 14)
def make():
    R = Room('monarch', at=(-205.1, 63.1, 0), props=['garage'], h=H, name='The Monarch'); R.hole = dict(w=1.6, h=2.4); R.inside = (np.array([-W + .1, .05, .5]), np.array([X2 - .1, H - .1, ZB - .1])); R.probe = (0, 3.2, 15.5)
    foyer(R); house(R); seats(R); prosc(R); stage(R); backstage(R); camera(R, 'cam0', FW - .1, 3.1, 1.0, -PI / 2 - .6)
    for n_, x, y, z, q in (('front', 1.6, 0, 1.6, 0), ('counter', .3, 0, F1 - 1.95, 0), ('clerk', .1, 0, F1 - .5, PI), ('till', -.6, 0, F1 - 1.95, 0), ('seat', 3.25, 0, 15.6, 0), ('aisle', 3.25, 0, 7.0, 0), ('stage', 0, SY, 24.6, PI), ('steps', -8.2, 0, 19.0, 0), ('wing', 7.8, SY, 24.7, PI / 2), ('passage', 10.4, 0, 26.0, 0), ('star', 13.3, 0, 28.0, PI / 2), ('necklace', 15.0, 0, 26.9, PI / 2), ('dresser', 15.05, 0, 27.4, PI / 2), ('stagedoor', 10.1, 0, ZB - .9, 0), ('back', 9.5, 0, ZW - .9, 0)): R.point(n_, x, y, z, q)
    r = np.random.default_rng(6); k = 0
    for i in range(14):
        z = 7.3 + i * .93
        for x0, n in ((-9.55, 10), (-2.16, 8), (4.15, 10)):
            if i > 11 and abs(x0) > 3: continue
            for j in range(n):
                if r.random() < .11 and k < 30: R.point(f'a{k}', x0 + .27 + j * .54, 0, z, 0); k += 1
    return R
