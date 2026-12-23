"""Third Avenue in the Seventies, one old brick house with two shops: Nuts & Volts, hardware, and Pane Relief, window cleaners. A stock room runs behind both. The window cleaners' ropes hang
where 'golden-gull' (js/story/m05.js) borrows one: shop.quiet. In the stock room the hardware man keeps what he doesn't put in the window (js/rooms/hardware.js)."""
from kit import *; from stuff import *; from grand import safebox, cabinet
from front import *
XR, XL = -6.75, 6.75; H = 4.05; C0 = 3.6; XD = -1.35; ZW = 9.2; ZB = 12.8; RED, SKY, CRM = '#8a2a1e', '#2b6f8a', '#d3cab4'
def tin(R, x, y, z, col, s=1): R.lathe([(0, 0), (.085, 0), (.085, 0), (.085, .19), (.09, .19), (.09, .2), (0, .2)], x, y, z, 'steel', '#b9bcb9', 12) if s == 1 else R.cyl(x, y, z, .05, .11, 'steel', '#b9bcb9', n=10); R.lathe([(.087 if s == 1 else .0515, .04 if s == 1 else .015), (.087 if s == 1 else .0515, .155 if s == 1 else .09)], x, y, z, 'paint', col, 12)
def bucket(R, x, y, z, col, h=.28): R.lathe([(0, 0), (.11, 0), (.11, 0), (.15, h), (.158, h), (.158, h - .02), (.145, h - .02), (.106, .015), (0, .015)], x, y, z, 'plastic', col, 16); R.tube([(x - .15, y + h - .02, z), (x - .1, y + h - .13, z + .13), (x + .1, y + h - .13, z + .13), (x + .15, y + h - .02, z)], .005, 'steel', n=4)
def coil(R, x, y, z, yaw, col, r=.2, k=5, seed=0):   # a rope hung on a peg: loops that don't lie quite the same
    g = np.random.default_rng(seed)
    with R.frame(x, y, z, yaw):
        R.tube([(0, 0, 0), (0, .01, .16)], .014, 'steel', n=6)
        for i in range(k): a, b, o, q = r * (.62 + .1 * g.random()), r * (1.35 + .3 * g.random()), .035 + .021 * i, .03 * (g.random() - .5); R.tube([(q + a * math.sin(t) * (1 - .35 * math.cos(t)), -b + b * math.cos(t) - .0, o) for t in np.linspace(0, 2 * PI, 19)[:-1]], .011, 'wool', col, n=5, closed=True)
        [R.tube([(a, -.28 + q, .03), (a * 1.0, -.28 + q, .03 + .021 * k + .012)], .012, 'wool', col, n=5) for a in (-.13, .13) for q in (0, .025)]
def spool(R, x, y, z, col, L=.42, r=.16):   # rope or chain by the yard, on a bar along x
    [R.tube([(x + s * L / 2 - .008, y, z), (x + s * L / 2 + .008, y, z)], r, 'oldplanks', '#a3835c', n=18) for s in (-1, 1)]; R.tube([(x - L / 2, y, z), (x + L / 2, y, z)], r * .74, 'wool', col, n=16); R.tube([(x + L * .2, y, z + r * .74), (x + L * .22, y - .3, z + r * .78)], .01, 'wool', col, n=5)
def squeegee(R, x, y, z, yaw, L=1.4, col='#c9a23a'):
    with R.frame(x, y, z, yaw): R.tube([(0, 0, .04), (0, L, .04)], .013, 'steel', '#b9bcbb', n=7); R.box(0, L, .04, .36, .025, .03, 'brass', None, bevel=.004); R.box(0, L + .025, .04, .36, .02, .008, 'rubber', '#1a1a1a', bevel=0); R.tube([(0, 0, .04), (0, .16, .04)], .019, 'rubber', col, n=8)
def make():
    R = Room('hardware', at=(1390.8, -2269.0, 3.14159), props=['garage', 'home', 'food'], h=C0, name='Nuts & Volts'); r = R.rng
    R.hole = dict(w=13.75, h=H); R.inside = (np.array([XR + .05, .05, .35]), np.array([XL - .05, C0 - .05, ZB - .05])); R.probe = (2.6, 1.7, 3.2)
    sg = namesign('NUTS & VOLTS  ·  HARDWARE', 1700, 160, RED, '#f0dfb4', 'AlfaSlabOne', .62); front(R, XD + .05, XL, H, C0, [(-1.0, 1.9), (3.5, 6.4)], (2.1, 3.3), ('paint', CRM), ('out:paint', RED), '#4c2018', (.55, 3.1), sg, RED, '#3a1e16', 'paint', '#c9a35a', n=2, rows=1, dh=2.35, names=('street',), edge=(XD, 6.85), style='glazed')
    sg = namesign('PANE RELIEF', 900, 150, '#e8ecec', SKY, 'AlfaSlabOne', .72); front(R, XR, XD - .05, H, C0, [(-4.55, -1.75)], (-6.2, -5.1), ('paint', '#c9d4d4'), ('out:paint', '#e8ecec'), SKY, (.8, 3.1), sg, '#e8ecec', '#24485a', 'paint', SKY, n=2, rows=1, dh=2.35, names=('cleaners',), edge=(-6.85, XD), style='glazed')
    for s, x, w, bg, c, y in (('KEYS CUT · ROPE BY THE YARD · ADVICE', .45, 2.5, '#4c2018', '#f0dfb4', .2), ('IF WE HAVE NOT GOT IT, YOU DO NOT NEED IT', 4.95, 2.6, '#4c2018', '#f0dfb4', .2), ('WINDOW CLEANERS · NO HEIGHT REFUSED', -3.15, 2.5, SKY, '#ffffff', .4)): q = R.decal(sign(900, 80, bg, [(s, 'Oswald', c, .5, .66)]), (x + w / 2, y, -.064), (x - w / 2, y, -.064), (x - w / 2, y + .21, -.064), (x + w / 2, y + .21, -.064), size=(420, 36)); q.out = True
    # ---- the shell
    W = ('paint', CRM); K = dict(h=C0, skirt=(.12, '#3b2a20')); R.wall((XL, ZW), (XL, .3), *W, **K); R.wall((XD, .3), (XD, ZW), *W, th=.1, back=('paint', '#c9d4d4'), **K); R.wall((XD, ZW), (XL, ZW), *W, th=.1, back=('plaster', '#bfb7a4'), holes=[(1.0, 1.9, 0, 2.1)], jamb=('paint', '#4a3a2c'), **K)
    R.wall((XR, .3), (XR, ZW), 'paint', '#c9d4d4', h=C0, skirt=(.12, '#3a4a50')); R.wall((XR, ZW), (XD - .1, ZW), 'paint', '#c9d4d4', h=C0, th=.1, skirt=(.12, '#3a4a50'), back=('plaster', '#bfb7a4'), holes=[(3.9, 4.8, 0, 2.1)], jamb=('paint', '#3a4a50'))
    R.poly([(XD, .02), (XL, .02), (XL, ZW), (XD, ZW)], 0, 'oldplanks', '#8a6846'); R.poly([(XR, .02), (XD, .02), (XD, ZW), (XR, ZW)], 0, 'lino', '#8fa0a0'); R.poly([(XR, .3), (XL, .3), (XL, ZB), (XR, ZB)], C0, 'ceiling', '#d8d4c6', up=False)
    P = ('paintbrick', '#b9b2a2'); PK = dict(h=C0, skirt=(.12, '#3b332c')); R.wall((XL, ZB), (XL, ZW + .1), *P, **PK); R.wall((XR, ZW + .1), (XR, ZB), *P, **PK); R.wall((XR, ZB), (XL, ZB), *P, **PK); R.poly([(XR, ZW - .06), (XL, ZW - .06), (XL, ZB), (XR, ZB)], 0, 'smoothfloor', '#9a968c')
    for x in (1.0, 4.3):
        for z in (2.2, 5.0, 7.8): strip(R, x, C0, z, PI / 2, 1.5, 13, '#fff3dc', drop=.35)
    [strip(R, -4.0, C0, z, 0, 1.5, 12, '#f2f6ff', drop=.1) for z in (2.4, 5.2, 7.9)]; [strip(R, x, C0, 11.0, 0, 1.4, 13, '#fff0d8', drop=.5) for x in (-4.6, -.6, 3.6)]
    # ---- hardware, the left wall: pegboard with a price under everything
    R.box(XL - .015, .95, 4.6, .025, 1.75, 6.6, 'pegboard', '#b08d62', bevel=.003)
    L = [('cross_pein_hammer', 1.0), ('cross_pein_hammer', .85), ('cross_pein_hammer', .7), ('crowbar_01', 1.0), ('crowbar_01', .85), ('pipe_wrench', 1.0), ('pipe_wrench', .85), ('pipe_wrench', .7), ('ratchet_wrench', 1.0), ('ratchet_wrench', .85), ('pliers', 1.0), ('pliers', 1.0), ('pliers', .85), ('bolt_cutters_01', .9), ('handsaw_wood', 1.0), ('handsaw_wood', 1.0)]; z = 1.65
    for i, (n_, s) in enumerate(L):
        big = n_ in ('bolt_cutters_01', 'crowbar_01', 'handsaw_wood'); z += .19 if big else .13
        R.prop(n_, XL - .05, 2.35, z, -PI / 2, s=s, foot=False); R.tube([(XL - .02, 2.45, z), (XL - .075, 2.45, z)], .004, 'steel', n=4); z += .19 if big else .13
        if not big or n_ == 'crowbar_01': R.prop(n_, XL - .05, 1.72, z - .15, -PI / 2, s=s, foot=False)
        R.box(XL - .03, 1.2 + .02 * (i % 3), z - .16, .004, .05, .08, 'paper', '#f0d98a', bevel=0)
    # bins of nails below it, each with one glued on its front
    for i in range(11):
        for j in range(3): x, y, zz = XL - .26 + .06 * j, .12 + .27 * j, 1.55 + i * .6; R.box(x, y, zz, .4, .2, .54, 'paint', ('#5b6e66', '#5b6e66', '#6d7f78')[j], bevel=.006); R.box(x - .02, y + .16, zz, .34, .035, .48, 'iron', ('#77736c', '#9a7a4a', '#8d8f90')[(i + j) % 3], bevel=0); R.box(x - .203, y + .06, zz, .004, .07, .16, 'paper', '#efe6cf', bevel=0)
    R.solid(XL - .24, 0, 4.55, .5, .92, 6.6, 0, 'metal')
    # smaller things on cards between them, and a second row of the big ones
    for i in range(24):
        z = 1.55 + i * .262
        for j in range(2):
            if (i * 5 + j * 3) % 7: R.box(XL - .04, 1.32 + j * .72, z, .02, .16, .1, 'paper', ('#e2dccb', '#d9a521', '#c0392b', '#2f6f9a')[(i // 3 + j) % 4], bevel=0); R.box(XL - .056, 1.36 + j * .72, z, .02, .07, .05, 'steel', ('#8d8f90', '#c9a35a')[(i // 3) % 2], bevel=.006)
    [R.prop('pliers', XL - .05, 1.98, 6.0 + i * .2, -PI / 2, foot=False) for i in range(4)]; [R.prop('ratchet_wrench', XL - .05, 1.7, 6.9 + i * .16, -PI / 2, s=1 - .08 * i, foot=False) for i in range(5)]
    # the middle: two runs of shelves, back to back
    G = ['#c0392b', '#d9a521', '#2f6f9a', '#3f7a4a', '#d9d4c6', '#6d4a8a', '#c9642a', '#222a30']
    def goods(x0, x1, y, z, hh, kind):
        x = x0
        while x < x1 - .1:
            k = kind if r.random() < .8 else int(r.integers(5)); c = G[int(r.integers(8))]
            if x + (.2, .34, .28, .36, .3)[k] > x1: break   # (nothing past the end panel)
            if k == 0: tin(R, x + .1, y, z, c); w = .2; (r.random() < .6 and hh > .42) and tin(R, x + .1, y + .2, z, G[int(r.integers(8))])
            elif k == 1: w = .22 + .12 * r.random(); cardbox(R, x + w / 2, y, z, w - .02, min(hh - .04, .16 + .16 * r.random()), .3, (r.random() - .5) * .08, (c, '#a8845a', '#e2dccb')[int(r.integers(3))], tape=False)
            elif k == 2: [bottle(R, x + .05 + q * .085, y, z + .05 * (q % 2) - .02, c, .2 + .03 * (q % 2), .034, '#222222') for q in range(3)]; w = .28
            elif k == 3: [tin(R, x + .06 + q * .11, y + p_ * .11, z + .04, G[(q + p_) % 8], 0) for q in range(3) for p_ in range(2)]; w = .36
            else: w = .3; R.box(x + .14, y, z, .26, .1, .28, 'plastic', c, bevel=.012); [R.tube([(x + .05 + q * .045, y + .08, z), (x + .05 + q * .045, y + .2 + .02 * (q % 2), z)], .012, 'plastic', '#e8dfc8' if q % 2 else '#222222', n=6) for q in range(5)]
            x += w
    for gx in (.75, 3.35):
        with R.frame(gx, 0, 4.3, PI / 2):   # (it runs along the shop: frame x is the shop's z)
            for s in (-1, 1): (R.box(s * 1.75, 0, 0, .05, 1.62, .84, 'paint', '#6f8078', bevel=.006), R.box(s * 1.78, .3, 0, .012, 1.1, .7, 'pegboard', '#c2b699', bevel=0), [R.box(s * (1.8), .5 + j * .3, (i - 1.5) * .15, .03, .16, .1, 'plastic', G[(i + j * 3) % 8], bevel=.01) for i in range(4) for j in range(3)])
            R.box(0, .1, 0, 3.45, 1.45, .02, 'pegboard', '#c2b699', bevel=0); R.box(0, 0, 0, 3.45, .1, .8, 'paint', '#3a2a22', bevel=.004); R.box(0, 1.55, 0, 3.5, .03, .5, 'steel', '#5b6e66', bevel=.004)
            for j, y in enumerate((.1, .6, 1.08)): [R.box(0, y, s * .21, 3.45, .025, .4, 'paint', '#7b8b84', bevel=.003) for s in (-1, 1)]; [R.box(0, y - .015, s * .412, 3.45, .045, .006, 'paper', '#f0d98a', bevel=0) for s in (-1, 1)]
            R.solid(0, 0, 0, 3.55, 1.58, .86, 0, 'metal', cover=True)
            for j, (y, hh) in enumerate(((.127, .46), (.627, .44), (1.107, .42))):
                for s in (-1, 1): goods(-1.68, 1.68, y, s * .21, hh, (j + (s > 0) + (gx > 2) * 2) % 5)
            [bucket(R, -1.5 + i * .36, 1.58, .02 * (i % 2), G[(i * 3) % 8]) for i in range(9)]
        q = sign(300, 90, RED, [(('PAINT · GLUE', 'PLUMBING · WORSE')[gx > 2], 'Oswald', '#f0dfb4', .5, .55)]); R.box(gx, 2.35, 2.5, .95, .28, .02, 'paint', RED, bevel=0); wallpic(R, q, gx, 2.49, 2.49, .92, .26, PI); [R.tube([(gx + a, 2.62, 2.5), (gx + a, C0, 2.5)], .004, 'steel', n=4) for a in (-.4, .4)]
    # rope and chain by the yard on the right wall, long things standing, brooms in a barrel
    with R.frame(XD, 0, 5.4, PI / 2):
        for j, y in enumerate((.55, 1.1, 1.65)): [spool(R, -1.0 + i * .5, y, .24, ('#d9c79a', '#c0392b', '#2f6f9a', '#e8e4d6', '#d9a521')[(i + j * 2) % 5]) for i in range(5)]; R.tube([(-1.3, y, .24), (1.3, y, .24)], .012, 'steel', n=6)
        [R.box(s * 1.3, 0, .24, .06, 1.95, .4, 'oldplanks', '#8a6b4b', bevel=.005) for s in (-1, 1)]; R.solid(0, 0, .24, 2.7, 1.95, .45, 0, 'wood')
    R.prop('Barrel_01', XD + .45, 0, 3.3, .4, solid='metal', cover=True); [R.tube([(XD + .45 + .16 * math.cos(a), .3, 3.3 + .16 * math.sin(a)), (XD + .45 + .26 * math.cos(a), 1.5 + .1 * (i % 3), 3.3 + .26 * math.sin(a))], .013, 'oldplanks', ('#c9a35a', '#a8845a')[i % 2], n=6) for i, a in enumerate(np.linspace(0, 5.4, 7))]; [R.box(XD + .45 + .27 * math.cos(a), 1.52 + .1 * (i % 3), 3.3 + .27 * math.sin(a), .3, .16, .06, 'rug', ('#c98a3a', '#3f7a4a', '#8a2a1e')[i % 3], yaw=a, bevel=.012) for i, a in enumerate(np.linspace(0, 5.4, 7))]
    R.prop('ladder_sectioned_01', XD + .2, 0, 2.2, PI / 2, tilt=-.09); R.prop('hand_truck', XD + .3, 0, 7.4, PI / 2 + .2, solid='metal')
    # planks and pipe in the back corner, stacks of paint nobody collected
    [R.box(XD + .3 + .09 * i, 0, ZW - .28 + .03 * (i % 2), .07, 2.3 + .22 * (i % 4), .16, 'oldplanks', ('#c9a36a', '#b58d58', '#d2b080')[i % 3], tilt=.05, bevel=.004) for i in range(9)]; R.solid(XD + .66, 0, ZW - .25, .95, 2.4, .4, 0, 'wood')
    [tin(R, 2.15 + (i % 3) * .2, (i // 3) * .2, ZW - .16 - .19 * (i // 3 % 2), G[(i * 5) % 8]) for i in range(9)]; R.solid(2.35, 0, ZW - .25, .65, .6, .4, 0, 'metal', cover=True); R.prop('portable_generator', XD + .5, 0, 8.05, PI / 2, solid='metal', cover=True)
    wallpic(R, sign(500, 200, '#d9b33c', [('NO REFUNDS', 'ArchivoBlack', '#1c1c1c', .34, .3), ('on advice', 'Oswald', '#1c1c1c', .74, .22)], '#1c1c1c', 4), .1, 2.55, ZW, 1.0, .4, PI, size=(200, 80))
    # the counter at the back on the left, keys behind it, the till; paint chips
    cx, cz = 3.9, 7.6; R.box(cx, 0, cz, 3.0, .95, .6, 'oldplanks', '#6d4a30', bevel=.008, solid='wood', cover=True); R.box(cx, .95, cz, 3.1, .045, .7, 'oldplanks', '#8a6846', bevel=.008); R.prop('CashRegister_01', cx + .9, .995, cz + .05, PI); R.prop('Drill_01', cx - .7, .995, cz, .5); R.prop('measuring_tape_01', cx - .2, .995, cz - .15, .8); R.prop('oil_tin', cx - 1.2, .995, cz + .1, 1.0); R.prop('clipboard', cx + .2, .995, cz - .05, .2); [R.box(cx - 1.25 + i * .62, .12, cz - .306, .54, .7, .012, 'oldplanks', '#7d5638', bevel=.005) for i in range(5)]
    R.box(cx - .2, 1.35, ZW - .012, 2.4, 1.2, .022, 'pegboard', '#7d5a3c', bevel=.003)
    for i in range(20):
        for j in range(7): x, y = cx - 1.28 + i * .114, 1.45 + j * .155; R.box(x, y, ZW - .032, .034, .036, .004, ('brass', 'steel')[(i * 7 + j * 3) % 4 == 0], None, bevel=0); R.box(x, y - .045, ZW - .032, .012, .05, .004, ('brass', 'steel')[(i * 7 + j * 3) % 4 == 0], None, bevel=0)
    wallpic(R, sign(620, 120, RED, [('KEYS CUT WHILE YOU LIE TO US', 'Oswald', '#f0dfb4', .5, .5)]), cx - .2, 2.72, ZW, 1.7, .33, PI, size=(290, 56))
    door(R, 'stock', XD + 1.45, ZW + .05, 0, .86, 2.06, 'panel', '#6b4a33', side=1); frame(R, XD + 1.45, ZW + .05, 0, .9, 2.1, .12, '#4a3a2c')
    im, d = pic(640, 420, '#efe9da'); [d.rectangle([14 + i * 62, 60 + j * 72, 66 + i * 62, 122 + j * 72], fill=tuple(int(255 * v) for v in __import__('colorsys').hsv_to_rgb(i / 10, .25 + .15 * j, .92 - .13 * j))) for i in range(10) for j in range(5)]; text(d, (320, 32), 'COLORS WE HAVE. COLORS YOU WANT ARE EXTRA', fit(d, 'COLORS WE HAVE. COLORS YOU WANT ARE EXTRA', 'Oswald', 600, 34), '#3a2a22'); wallpic(R, im, XD, 2.45, 7.9, 1.4, .92, PI / 2, size=(330, 216))
    # the windows: a pyramid of tins, a barrow of bargains, buckets
    for x, k in ((.45, 0), (4.95, 1)):
        R.box(x, 0, .72, 2.7, .5, .8, 'oldplanks', '#8a6846', bevel=.008, solid='wood')
        if k == 0: [tin(R, x + (i - (4 - j) / 2) * .19, .5 + j * .2, .72, G[(i + j * 2) % 8]) for j in range(5) for i in range(5 - j)]; R.prop('metal_toolbox', x + .95, .5, .7, PI + .2); R.prop('hanging_industrial_lamp', x - .95, .5, .7, 0) if False else bucket(R, x - .95, .5, .7, '#c0392b')
        else: R.prop('Drill_01', x - .8, .5, .7, PI + .5); R.prop('brass_blowtorch', x - .3, .5, .65, PI); R.prop('bench_vice_01', x + .3, .5, .75, PI, s=.17); [bucket(R, x + .9, .5 + i * .05, .72, G[i]) for i in range(5)]
    # ---- the window cleaners': ropes on pegs, poles, harnesses, a board with next week's buildings on it
    with R.frame(XR, 0, 6.6, PI / 2):
        R.box(0, 1.85, .015, 3.8, .12, .03, 'oldplanks', '#8a6b4b', bevel=.004)
        for i, c in enumerate(('#e8e4d6', '#2f6f9a', '#d9c79a', '#c0392b', '#e8e4d6', '#d9a521')): coil(R, 1.6 - i * .62, 1.9, .03, 0, c, .2 + .02 * (i % 2), 5 + i % 3, i)
        R.box(0, 0, .3, 3.6, .42, .5, 'oldplanks', '#7a5c40', bevel=.008, solid='wood', cover=True); [bucket(R, -1.5 + i * .45, .42, .3 + .04 * (i % 2), ('#2b6f8a', '#d9a521')[i % 2]) for i in range(4)]; coil(R, .9, .62, .3, PI / 2 - .3, '#d9c79a', .16, 6, 9) if False else None
        for k in range(6): R.tube([(1.0 + (.2 - .006 * k) * math.cos(t), .435 + .02 * k, .3 + (.17 - .005 * k) * math.sin(t)) for t in np.linspace(0, 2 * PI, 15)[:-1]], .011, 'wool', '#e8e4d6', n=5, closed=True)
    R.box(XD - .115, 1.9, 6.3, .03, .1, 2.6, 'oldplanks', '#8a6b4b', bevel=.004)
    for i, z in enumerate((5.4, 6.2, 7.0)):   # harnesses
        with R.frame(XD - .13, 1.95, z, -PI / 2): c = ('#d9641e', '#2b6f8a', '#d9641e')[i]; R.tube([(0, 0, 0), (0, .01, .1)], .012, 'steel', n=6); [R.tube([(s * .02, 0, .06), (s * .15, -.12, .06), (s * .16, -.45, .07), (s * .05, -.62, .07), (s * .14, -.8, .07), (s * .03, -.98, .06)], .018, 'wool', c, n=5) for s in (-1, 1)]; R.box(0, -.5, .07, .34, .06, .03, 'wool', '#1c1c1c', bevel=.004); [R.tube([(s * .12 + .03 * math.cos(t), -.52 + .03 * math.sin(t), .1) for t in np.linspace(0, 2 * PI, 9)[:-1]], .006, 'steel', n=5, closed=True) for s in (-1, 1)]
    [R.box(XR + .008, .12, z_, .012, 1.0, l_, 'paint', SKY, bevel=0) for z_, l_ in ((4.75, 8.85),)]; R.box(XD - .108, .12, 4.75, .012, 1.0, 8.85, 'paint', SKY, bevel=0)
    R.prop('drawer_cabinet', XR + .35, 0, 4.0, PI / 2, solid='metal', cover=True); R.prop('ladder_sectioned_01', XD - .3, 0, 7.5, -PI / 2, tilt=-.09)
    [squeegee(R, XR + .02, .05, 2.0 + i * .28, PI / 2, 1.5 + .2 * (i % 3), ('#c9a23a', '#2b6f8a')[i % 2]) for i in range(7)]
    im, d = pic(560, 380, '#f1ede0'); text(d, (280, 34), 'THIS WEEK', font('AlfaSlabOne', 36), SKY); [text(d, (40, 86 + i * 46), s, font('Caveat', 38), '#22303a', anchor='lm') for i, s in enumerate(('Mon   Park Ave, floors 9 to 40', 'Tue   still Park Ave', 'Wed   the auction house. Mind the skylight', 'Thu   York Ave. Bring the long rope', 'Fri   look down once, for luck', 'Sat   own windows (they are filthy)'))]; wallpic(R, im, XD - .1, 1.85, 3.2, 1.5, 1.02, -PI / 2, size=(520, 353))
    R.prop('metal_office_desk', -3.0, 0, 7.6, PI, solid='metal', cover=True); R.prop('SchoolChair_01', -3.0, 0, 8.5, PI + .3); R.prop('vintage_telephone_wall_clock', XD - .11, 2.5, 8.3, -PI / 2, foot=False); R.prop('modified_thermos', -2.6, .76, 7.6, 0); R.prop('office_notepads', -3.2, .76, 7.5, .3); [dchair(R, -2.0, z, -PI / 2, SKY) for z in (1.5, 2.1)]; R.prop('potted_plant_01', -2.0, 0, 4.9, .7, s=1.0); R.prop('WetFloorSign_01', -4.3, 0, 3.4, .5)
    wallpic(R, sign(420, 560, SKY, [('LOOK UP', 'AlfaSlabOne', '#ffffff', .2, .15), ('THAT IS US', 'AlfaSlabOne', '#ffffff', .42, .1), ('LOOK DOWN', 'Oswald', '#cfe4ec', .68, .08), ('we would rather not', 'Oswald', '#cfe4ec', .8, .06)], '#cfe4ec'), XR, 2.35, 1.15, .8, 1.07, PI / 2, size=(210, 280))
    door(R, 'back', XR + 4.35, ZW + .05, 0, .86, 2.06, 'panel', '#4a6a78', side=1); frame(R, XR + 4.35, ZW + .05, 0, .9, 2.1, .12, '#3a4a50')
    # ---- the stock room, and at its left end what isn't in the window
    hs = rack(R, -4.6, ZB - .27, 0, 2.6, .48, 2.3, 5); hs2 = rack(R, -1.6, ZB - .27, 0, 2.6, .48, 2.3, 5)
    for x0 in (-4.6, -1.6):
        for i, y in enumerate(hs[:-1]):
            x = x0 - 1.2
            while x < x0 + 1.0: w_ = .24 + .3 * r.random(); cardbox(R, x + w_ / 2, y + .003, ZB - .3, w_ - .03, .16 + .22 * r.random(), .36, (r.random() - .5) * .14, ('#a8845a', '#9a7850', '#b59069')[i % 3]); x += w_
    [cardbox(R, x, y, z, w_, h_, d_, q, solid='paper', cover=True) for x, y, z, w_, h_, d_, q in ((-6.2, 0, 9.8, .6, .5, .5, .08), (-6.15, .5, 9.8, .5, .35, .42, -.1), (.9, 0, 12.3, .6, .45, .5, .15))]
    table(R, 3.6, 12.2, 0, 2.6, .8, .86, 'oldplanks', '#6d4a30', lt='#2a2a2a'); R.solid(3.6, 0, 12.2, 2.6, .9, .8, 0, 'wood', cover=True); R.box(3.6, .87, 12.2, 2.3, .006, .6, 'velvet', '#23303a', bevel=0); desk_y = .878
    for x, col in ((2.85, '#2b2f2c'), (3.75, '#3a3f34')):   # open cases with foam
        R.box(x, desk_y, 12.15, .56, .07, .36, 'plastic', col, bevel=.012); R.box(x, desk_y + .068, 12.15, .5, .006, .3, 'rubber', '#4a4a4a', bevel=0); R.box(x, desk_y + .06, 12.35, .56, .36, .05, 'plastic', col, bevel=.012, tilt=.12)
    with R.frame(2.85, desk_y + .076, 12.12, .1): R.box(-.02, 0, .03, .22, .03, .06, 'plastic', '#d9c11e', bevel=.008); R.box(.07, 0, -.05, .055, .03, .13, 'plastic', '#1c1c1c', bevel=.008); R.box(-.15, .002, .03, .05, .026, .05, 'plastic', '#1c1c1c', bevel=.004)
    with R.frame(3.75, desk_y + .076, 12.12, 0): [R.tube([(-.16, .02, -.08 + i * .075), (.03 + .02 * i, .02, -.08 + i * .075)], .018, 'iron', '#2a2a2a', n=10) for i in range(3)]
    for i in range(7): R.box(4.45 + .11 * (i % 3), desk_y + .07 * (i // 3), 12.2, .1, .068, .15, 'paper', ('#7a2a1e', '#2a4a5a', '#7a6a2a')[i % 3], bevel=.004)
    [R.cyl(4.3 - .1 * i, desk_y, 12.0, .035, .13, 'paint', '#7a8a7a', n=12) for i in range(0)]; [R.cyl(3.25 + .085 * i, desk_y, 12.0 + .02 * (i % 2), .034, .13, 'paint', '#5d6a55', n=12) for i in range(3)]
    pendant(R, 3.6, C0, 12.0, 1.25, .2, '#2f4a3c', 6, '#ffe0b4'); safebox(R, 5.9, ZB, PI); cabinet(R, XL - .02, 10.6, -PI / 2, 2); wallpic(R, sign(460, 200, '#efe6cf', [('THIS TABLE IS', 'SpecialElite', '#2a2a2a', .32, .2), ('NOT HERE', 'SpecialElite', '#8a2a1e', .68, .28)]), 3.6, 2.15, ZB, .85, .37, PI, size=(200, 87)); R.prop('plastic_crate_02', 1.6, 0, 12.3, .2, solid='plastic', cover=True)
    for i, (x, z, w_) in enumerate(((2.0, 1.6, 1.6), (2.05, 6.4, 1.5), (4.9, 4.2, 1.3), (1.5, 10.7, 1.8), (-3.0, 11.0, 1.7))): stain(R, blob(256, 256, 30 + i, .4, soft=8), x, z, w_, w_, i, key=f'dirt{i}')
    for n_, x, z, q, kk in (('door', 2.7, -1.4, 0, 'street'), ('in', 2.7, 1.6, 0, 'stand'), ('wall', 5.9, 3.0, PI / 2, 'stand'), ('hammer', 5.85, 2.0, PI / 2, 'stand'), ('crowbar', 5.85, 3.1, PI / 2, 'stand'), ('counter', 3.9, 6.85, 0, 'stand'), ('clerk', 3.9, 8.4, PI, 'stand'), ('till', 4.8, 8.4, PI, 'till'), ('safe', 5.9, 11.75, 0, 'stand'), ('volt', 2.8, 11.4, 0, 'stand'), ('smoke', 3.35, 11.4, 0, 'stand'), ('mod', 3.85, 11.4, 0, 'stand'), ('ammo', 4.55, 11.4, 0, 'stand'), ('rope', -5.6, 6.6, -PI / 2, 'stand'), ('cleaners', -5.65, -1.4, 0, 'street'), ('cin', -5.0, 1.6, 0, 'stand'), ('stock', .1, 10.4, 0, 'stand')): R.point(n_, x, 0, z, q, kind=kk)
    return R
