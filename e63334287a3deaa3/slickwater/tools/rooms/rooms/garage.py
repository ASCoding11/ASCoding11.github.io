"""Odell's garage under the Manhattan Bridge: the crew's home. The street front, the workshop with its four bays, the planning office behind glass, the bunk room."""
from kit import *; from stuff import *
H = 4.05; W = 9.0; ZP = 11.5; ZB = 16.2; XM = 1.0      # height, half the width, the partition, the back wall, the wall between office and bunks
CREAM, GREEN, OLD, STEEL = '#d5ccb4', '#4b6555', '#a07a66', '#39443f'
def board(seed=4):   # a plan of streets, drawn in blue
    r = np.random.default_rng(seed); im, d = pic(1024, 700, '#234a72'); L = '#c9dcef'
    for i in range(0, 1024, 32): d.line([(i, 0), (i, 700)], fill='#2b5580'); d.line([(0, i), (1024, i)], fill='#2b5580')
    d.rectangle([24, 24, 1000, 676], outline=L, width=3); d.rectangle([90, 90, 700, 560], outline=L, width=7)
    for a in ([90, 300, 420, 300], [420, 90, 420, 390], [420, 460, 420, 560], [560, 300, 700, 300], [560, 300, 560, 470], [240, 300, 240, 480]): d.line(a, fill=L, width=6)
    for x, y in ((150, 160), (210, 160), (270, 160), (330, 160), (480, 150), (560, 150), (640, 150)): d.rectangle([x, y, x + 34, y + 60], outline=L, width=2)
    d.ellipse([600, 380, 670, 450], outline=L, width=5); d.line([(635, 380), (635, 450)], fill=L, width=2); d.line([(600, 415), (670, 415)], fill=L, width=2)
    d.line([(395, 640), (395, 520), (330, 420), (490, 420), (590, 415)], fill='#ff6a50', width=6); d.ellipse([570, 350, 700, 480], outline='#ff6a50', width=6)
    for i, t in enumerate(('GROUND FLOOR', 'WALL 0.6 M', 'CAMERAS: 4', 'GUARDS: 2, SHIFT 22:00', 'WAY OUT: REAR LANE')): text(d, (735, 130 + i * 52), t, font('RobotoCondensed', 27, 600), L, 'lm')
    text(d, (735, 600), 'SHEET 3 OF 5', font('Oswald', 34), L, 'lm'); return im
def streetmap(seed=9):
    r = np.random.default_rng(seed); im, d = pic(1100, 1400, '#e9e2cf'); d.polygon([(0, 0), (260, 0), (330, 500), (250, 900), (340, 1400), (0, 1400)], fill='#a9c3cc'); d.polygon([(820, 0), (1100, 0), (1100, 1400), (700, 1400), (770, 1000), (700, 600)], fill='#a9c3cc'); d.polygon([(900, 500), (1100, 380), (1100, 1400), (860, 1400)], fill='#e9e2cf')
    for i in range(34): y = i * 42; d.line([(270 + 30 * math.sin(y / 260), y + 14), (770, y - 30)], fill='#c9bf9f', width=5 if i % 5 else 12)
    for i in range(9): x = 330 + i * 52; d.line([(x, 0), (x + 20, 1400)], fill='#c9bf9f', width=7 if i % 3 else 13)
    for i in range(12): d.line([(900, 520 + i * 74), (1100, 460 + i * 74)], fill='#c9bf9f', width=6)
    for i in range(5): d.line([(925 + i * 44, 480), (900 + i * 48, 1400)], fill='#c9bf9f', width=6)
    d.rectangle([470, 240, 640, 560], fill='#b7c79c'); d.line([(700, 1010), (900, 1090)], fill='#8d8577', width=12); d.line([(705, 1100), (890, 1150)], fill='#8d8577', width=12)
    for x, y in ((560, 700), (420, 930), (640, 380), (930, 1130), (520, 1180)): d.ellipse([x - 26, y - 26, x + 26, y + 26], outline='#c8271d', width=7)
    return worn(im, 3, .22)
def note(lines, bg='#f3e79a', seed=1, w=220, h=220, col='#2a2a38'):
    im, d = pic(w, h, bg); n = len(lines)
    for i, t in enumerate(lines): text(d, (w * .5, h * (i + .8) / (n + .6)), t, fit(d, t, 'Caveat', w * .86, h / (n + .6)), col)
    return im
def calendar():
    im, d = pic(300, 460, '#f1ece0'); d.rectangle([0, 0, 300, 190], fill='#c2562f'); d.polygon([(0, 190), (90, 90), (150, 150), (220, 60), (300, 190)], fill='#2d4b57'); d.ellipse([215, 25, 262, 72], fill='#f3d38a'); text(d, (150, 222), 'NOVEMBER', font('Oswald', 36), '#2b2b2b')
    for i in range(30): x, y = i % 7, i // 7; text(d, (30 + x * 40, 268 + y * 38), str(i + 1), font('RobotoCondensed', 22), '#c0392b' if x == 0 else '#333'); 
    d.line([(100, 330), (126, 356)], fill='#c0392b', width=4); d.line([(126, 330), (100, 356)], fill='#c0392b', width=4); return im
def poster(t1, t2, bg, fg, kind):
    im, d = pic(420, 600, bg); d.rectangle([18, 18, 402, 582], outline=fg, width=5)
    if kind == 'wheel':
        d.ellipse([75, 110, 345, 380], outline=fg, width=44); d.ellipse([165, 200, 255, 290], fill=fg)
        for i in range(6): a = i * PI / 3; d.line([(210 + 40 * math.cos(a), 245 + 40 * math.sin(a)), (210 + 100 * math.cos(a), 245 + 100 * math.sin(a))], fill=fg, width=14)
    else:
        d.polygon([(60, 330), (110, 250), (180, 240), (230, 185), (320, 185), (360, 250), (375, 330)], fill=fg); d.polygon([(195, 240), (238, 200), (312, 200), (338, 245)], fill=bg); [d.ellipse([x, 295, x + 72, 367], fill=fg, outline=bg, width=8) for x in (95, 280)]
    text(d, (210, 450), t1, fit(d, t1, 'AlfaSlabOne', 350, 70), fg); text(d, (210, 525), t2, fit(d, t2, 'Oswald', 340, 38), fg); return worn(im, len(t1), .3)
def make():
    R = Room('garage', at=(1886.31, 4762.645, .61413), props=['garage', 'home'], h=H, name="Odell's garage"); r = R.rng
    R.hole = dict(w=11.9, h=H); R.inside = (np.array([-W + .1, .05, .35]), np.array([W - .1, H - .05, ZB - .1])); R.probe = (0, 1.9, 6)
    X = lambda x: W - x     # along the front wall, u from x
    dado = (1.45, 'paintbrick', GREEN, '#2f4238')
    # ---- the shell
    f0, f1 = (1.35, 5.55), (-.55, .47); win = (-5.35, -1.0, 1.15, 3.2)
    R.wall((W, .3), (5.95, .3), 'paintbrick', CREAM, dado=dado, th=.3); R.wall((-5.95, .3), (-W, .3), 'paintbrick', CREAM, dado=dado, th=.3)
    U = lambda x: 5.95 - x
    R.wall((5.95, .3), (-5.95, .3), 'paintbrick', CREAM, dado=dado, th=.3, holes=[(U(f0[1]), U(f0[0]), 0, 3.3), (U(f1[1]), U(f1[0]), 0, 2.2), (U(win[1]), U(win[0]), win[2], win[3], 'win')], back=('out:brickwall', '#86604f'), jamb=('brickwall', '#86604f'))
    R.wall((-W, .3), (-W, ZP), 'paintbrick', CREAM, dado=dado); R.wall((W, ZP), (W, .3), 'paintbrick', CREAM, dado=dado)
    R.wall((-W, ZP + .15), (-W, ZB), 'paint', '#d3d2c4', skirt=(.12, '#6d6455')); R.wall((-W, ZB), (XM - .06, ZB), 'paint', '#d3d2c4', skirt=(.12, '#6d6455')); R.wall((XM + .06, ZB), (W, ZB), 'oldbrick', OLD, skirt=(.12, '#3b332c')); R.wall((W, ZB), (W, ZP + .15), 'oldbrick', OLD, skirt=(.12, '#3b332c'))
    od, bd = (1.75, 2.75), (-1.35, -.4); gl = [(3.05, 5.75), (5.85, 8.55)]; J = lambda x: x + W   # the partition, seen from the workshop: from -x to +x
    R.wall((-W, ZP), (W, ZP), 'paintbrick', CREAM, dado=dado, holes=[(J(bd[0]), J(bd[1]), 0, 2.12), (J(od[0]), J(od[1]), 0, 2.12)] + [(J(a), J(b), 1.0, 2.9, 'win') for a, b in gl], jamb=('paint', '#39443f'))
    R.wall((W, ZP + .15), (XM + .06, ZP + .15), 'plaster', '#c6bda6', th=.004, solid=None, skirt=(.12, '#3b332c'), holes=[(W - b, W - a, 1.0, 2.9, 'nojamb') for a, b in gl] + [(W - od[1], W - od[0], 0, 2.12, 'nojamb')]); R.wall((XM - .06, ZP + .15), (-W, ZP + .15), 'paint', '#d3d2c4', th=.004, solid=None, skirt=(.12, '#6d6455'), holes=[(XM - .06 - bd[1], XM - .06 - bd[0], 0, 2.12, 'nojamb')])
    dm = (14.6, 15.55); R.wall((XM - .06, ZB), (XM - .06, ZP + .15), 'paint', '#d3d2c4', th=.12, skirt=(.12, '#6d6455'), holes=[(ZB - dm[1], ZB - dm[0], 0, 2.12)], back=('plaster', '#c6bda6'), jamb=('paint', '#5a4a3a'))
    R.poly([(-W, 0), (W, 0), (W, ZP + .07), (-W, ZP + .07)], 0, 'garagefloor', '#8d8a82'); R.poly([(XM, ZP + .07), (W, ZP + .07), (W, ZB), (XM, ZB)], 0, 'planks', '#7a5a3e'); R.poly([(-W, ZP + .07), (XM, ZP + .07), (XM, ZB), (-W, ZB)], 0, 'planks', '#86684c')
    R.poly([(-W, 0), (W, 0), (W, ZB), (-W, ZB)], H, 'plaster', '#cfcabc', up=False)
    R.box(3.45, -.02, .15, f0[1] - f0[0], .026, .3, 'steel', '#6b6b68', bevel=.004)
    # ---- the street front (its own light: the street's)
    for x in (-5.79, .91, 5.75): R.box(x, 0, -.03, .34 if x != .91 else .62, H, .06, 'out:brickwall', '#765244', bevel=.006)
    R.box(0, 3.42, -.05, 11.9, .6, .1, 'out:paint', '#22332d', bevel=.008); R.box(0, 4.0, -.1, 11.9, .05, .2, 'out:paint', '#1b2824', bevel=.006); R.box(0, 3.38, -.07, 11.9, .045, .14, 'out:paint', '#1b2824', bevel=.006)
    sg = sign(1500, 130, '#22332d', [('PRICE & QUILL AUTO', 'AlfaSlabOne', '#e9c877', .52, .78)], seed=5); f = R.decal(sg, (3.4, 3.46, -.102), (-3.4, 3.46, -.102), (-3.4, 3.98, -.102), (3.4, 3.98, -.102), key='sign'); f.out = True
    for s, t in ((4.65, 'REPAIRS'), (-4.65, 'TYRES · BRAKES')): f = R.decal(sign(420, 100, '#22332d', [(t, 'Oswald', '#e8e0cc', .5, .6)], seed=6), (s + .95, 3.47, -.102), (s - .95, 3.47, -.102), (s - .95, 3.97, -.102), (s + .95, 3.97, -.102)); f.out = True
    R.box((win[0] + win[1]) / 2, 1.06, -.03, win[1] - win[0] + .16, .09, .16, 'out:concrete', '#9b958a', bevel=.01)
    # a board over the old shop windows above the opening
    R.box(0, 4.05, -.045, 12.1, .72, .09, 'out:paint', '#22332d', bevel=.008); R.box(0, 4.77, -.08, 12.2, .05, .16, 'out:paint', '#1b2824', bevel=.006); f = R.decal(sign(1500, 110, '#22332d', [('UNDER THE BRIDGE SINCE 1974  ·  WE HAVE HEARD ALL THE TRAIN JOKES', 'Oswald', '#cfc6ae', .5, .5)], seed=7), (4.4, 4.2, -.092), (-4.4, 4.2, -.092), (-4.4, 4.66, -.092), (4.4, 4.66, -.092)); f.out = True
    for x in (4.6, 2.6, .9, -.9, -2.6, -4.6): signlamp(R, x, 4.9, .6, -.1)
    # the steel window: five panes by three
    a, b, y0, y1 = win; n, m = 5, 3
    for i in range(n + 1): x = a + (b - a) * i / n; R.box(x, y0, .15, .05 if i in (0, n) else .03, y1 - y0, .05, 'paint', '#2a332f', bevel=.003); R.box(x, y0, .122, .05 if i in (0, n) else .03, y1 - y0, .006, 'out:paint', '#2a332f', bevel=0)
    for j in range(m + 1): y = y0 + (y1 - y0 - .05) * j / m; R.box((a + b) / 2, y, .15, b - a, .045 if j in (0, m) else .03, .048, 'paint', '#2a332f', bevel=.003); R.box((a + b) / 2, y, .122, b - a, .045 if j in (0, m) else .03, .006, 'out:paint', '#2a332f', bevel=0)
    R.glass((b, y0, .15), (a, y0, .15), (a, y1, .15), (b, y1, .15), 'dirty'); R.window((a, y0, .02), (b, y0, .02), (b, y1, .02), (a, y1, .02), bars=(n, m))
    R.box((a + b) / 2, 1.1, .36, b - a + .1, .045, .16, 'oldplanks', '#8a6b4b', bevel=.005)
    # the sectional door: five panels, each runs up its track by itself
    w = f0[1] - f0[0]; ph = 3.3 / 5; xc = (f0[0] + f0[1]) / 2
    for i in range(5):
        with R.part(f'roll{i}', (xc, i * ph + ph / 2, .36), kind='roll', i=i, n=5, h=3.3, link='roller'):
            if i == 2:
                for y_, h_ in ((i * ph + .01, .1), (i * ph + ph - .1, .1)): R.box(xc, y_, .36, w - .02, h_, .045, 'paint', '#5c6e64', bevel=.004); R.box(xc, y_, .335, w - .02, h_, .003, 'out:paint', '#5c6e64', bevel=0)
                for k in range(6): x = f0[0] + .05 + (w - .1) * k / 5; R.box(x, i * ph + .11, .36, .1, ph - .21, .045, 'paint', '#5c6e64', bevel=.004); R.box(x, i * ph + .11, .335, .1, ph - .21, .003, 'out:paint', '#5c6e64', bevel=0)
                R.glass((f0[1], i * ph + .1, .36), (f0[0], i * ph + .1, .36), (f0[0], i * ph + ph - .1, .36), (f0[1], i * ph + ph - .1, .36), 'dirty')
            else:
                R.box(xc, i * ph + .003, .36, w - .02, ph - .006, .045, 'paint', '#5c6e64', bevel=.005); R.box(xc, i * ph + .003, .335, w - .02, ph - .006, .004, 'out:paint', '#5c6e64', bevel=0)
                for k in range(4): x = f0[0] + (k + .5) * w / 4; R.box(x, i * ph + .1, .384, w / 4 - .2, ph - .2, .012, 'paint', '#5c6e64', bevel=.01); R.box(x, i * ph + .1, .331, w / 4 - .2, ph - .2, .008, 'out:paint', '#546559', bevel=.004)
            for s in (-1, 1): R.box(xc + s * (w / 2 - .07), i * ph + ph - .06, .39, .07, .1, .025, 'steel', bevel=.002); R.tube([(xc + s * (w / 2 - .02), i * ph + ph, .37), (xc + s * (w / 2 + .05), i * ph + ph, .37)], .022, 'iron', n=8)
            if i == 1: R.box(xc, i * ph + .2, .4, .2, .03, .04, 'steel', bevel=.004)
    for s in (-1, 1):
        x = xc + s * (w / 2 + .045); R.tube([(x, 0, .39), (x, 3.0, .39), (x, 3.3, .48), (x, 3.42, .72), (x, 3.45, 1.1), (x, 3.45, 4.2)], .024, 'steel', '#a5a8a6', n=6); R.tube([(x, 3.45, 4.1), (x, H, 4.1)], .01, 'steel', n=5); R.tube([(x, 3.45, 2.2), (x, H, 2.2)], .01, 'steel', n=5)
    R.tube([(f0[0] - .1, 3.72, .46), (f0[1] + .1, 3.72, .46)], .028, 'steel', n=8); R.tube([(xc - .9, 3.72, .46), (xc + .9, 3.72, .46)], .055, 'iron', '#6a6864', n=10); R.box(xc, 3.55, 4.5, .4, .24, .6, 'plastic', '#b5b8b2', bevel=.015); R.box(xc, 3.62, 2.6, .05, .05, 3.6, 'steel', bevel=.004)
    door(R, 'street', (f1[0] + f1[1]) / 2, .15, PI, 1.0, 2.18, 'steel', '#4c6a5a', side=-1, swing=-1.5); R.box((f1[0] + f1[1]) / 2, .025, .122, .98, 2.14, .003, 'out:paint', '#2f463d', bevel=0) if False else None
    frame(R, (f1[0] + f1[1]) / 2, .15, PI, 1.0, 2.18, th=.3, tint='#2a332f', arch=.06)
    # ---- the ceiling: beams, a duct, pipes, lamps
    for z in (2.0, 5.2, 8.4, ZP - .1): beam(R, (-W, z), (W, z), H, .2, .3, STEEL)
    for x in (-5.6, 0, 5.9):
        for z0, z1 in ((.3, 1.92), (2.08, 5.12), (5.28, 8.32), (8.48, ZP - .2)): beam(R, (x, z0), (x, z1), H, .12, .18, STEEL)
    for x in (-5.6, 5.9):
        R.box(x, 0, ZP - .13, .22, H - .3, .016, 'paint', STEEL, bevel=.003); R.box(x, 0, ZP - .3, .22, H - .3, .016, 'paint', STEEL, bevel=.003); R.box(x, 0, ZP - .215, .012, H - .3, .16, 'paint', STEEL, bevel=0); R.solid(x, 0, ZP - .2, .22, H, .2, 0, 'metal')
        R.box(x, .02, ZP - .215, .3, .02, .3, 'iron', bevel=.003)
    duct(R, (-W, 3.42, 10.4), (W, 3.42, 10.4), .55, .42); pipes(R, (-W, 3.5, 9.75), (W, 3.5, 9.75), .04, 'paint', '#9c3b2b', 1.9, H); pipes(R, (-W, 3.62, 9.6), (W, 3.62, 9.6), .022, 'brass', None, 1.9, H)
    for i, x in enumerate((-7.0, -4.2, -1.4, 3.4, 7.2)):
        for z in (3.6, 6.8):
            if x == 3.4 and z == 3.6: continue
            strip(R, x, H - .18, z, PI / 2 if x != 7.2 else PI / 2, 1.5, 10.5, on=not (i == 1 and z == 3.6), drop=.42)
    for x in (-3.2, 1.2, 3.6): strip(R, x, H, 1.15, 0, 1.2, 7, group='A') if x != 1.2 else None
    R.prop('industrial_wall_lamp', .91, 2.75, .32, 0); R.spot((.91, 2.62, .5), (0, -1, .25), 3.2, '#ffc684', 80, .5, .08, 'B'); R.spot((-8.5, 2.7, 9.8), (0, -1, 0), 2.4, '#ffc684', 80, .5, .08, 'B'); R.prop('industrial_wall_lamp', -8.98, 2.75, 9.8, PI / 2); R.spot((-.4, 2.7, 9.2), (0, -1, .3), 2.0, '#ffc684', 80, .5, .08, 'B'); R.prop('industrial_wall_lamp', -.08, 2.75, ZP - .01, PI)
    # ---- the workbench wall (+x)
    pg = lambda z0, z1: (R.box(W - .02, 1.2, (z0 + z1) / 2, .025, 1.35, z1 - z0, 'pegboard', '#a5835a', bevel=.003))
    bench(R, W - .42, 5.2, -PI / 2, 3.4, .75); bench(R, W - .42, 8.75, -PI / 2, 2.2, .75); pg(3.5, 6.9); pg(7.65, 9.85)
    hang = [('pipe_wrench', 3.75, 1.9, 1), ('ratchet_wrench', 4.0, 1.95, 1), ('ratchet_wrench', 4.13, 1.93, .85), ('ratchet_wrench', 4.25, 1.92, .7), ('cross_pein_hammer', 4.5, 1.9, 1), ('cross_pein_hammer', 4.72, 1.93, .8), ('pliers', 4.95, 1.95, 1), ('pliers', 5.1, 1.95, .9), ('bolt_cutters_01', 5.4, 2.2, .9), ('crowbar_01', 5.75, 2.0, 1), ('pipe_wrench', 6.05, 1.95, .8), ('pliers', 6.3, 1.9, 1.1), ('cross_pein_hammer', 6.6, 1.95, 1)]
    for n_, z, y, s in hang: R.prop(n_, W - .06, y, z, -PI / 2, s=s, foot=False); R.tube([(W - .03, y + .1 * s, z), (W - .075, y + .1 * s, z)], .004, 'steel', n=4)
    for i, z in enumerate((7.95, 8.3, 8.65)): R.cyl(W - .1, 1.7, z, .02, .02, 'iron'); R.lathe([(.04, -.012), (.13, -.012), (.13, -.012), (.13, .012), (.13, .012), (.04, .012)], 0, 0, 0, 'rubber', n=14) if False else None
    top = .92
    R.prop('bench_vice_01', W - .55, top, 3.85, -PI / 2, s=.17); R.prop('drill_press_01', W - .4, top, 9.4, -PI / 2); R.prop('metal_toolbox', W - .45, top, 6.45, -PI / 2 + .2); R.prop('Drill_01', W - .55, top, 5.6, .5, tilt=0); R.prop('small_oil_can_01', W - .3, top, 4.4, 1.9); R.prop('oil_tin', W - .25, top, 4.7, -1.4); R.prop('oil_tin', W - .24, top, 4.85, -1.7); R.prop('lubricant_spray', W - .26, top, 5.05, 0); R.prop('spray_paint_bottles', W - .28, top, 8.1, -1.5); R.prop('screwdrivers_02', W - .55, top, 4.95, .3); R.prop('measuring_tape_01', W - .6, top, 5.25, 1.1); R.prop('retro_multimeter', W - .35, top, 8.6, -1.7); R.prop('brass_blowtorch', W - .35, top, 8.35, .5); R.prop('handsaw_wood', W - .4, top + .0, 5.95, .2, roll=PI / 2); R.prop('boombox', W - .28, top, 7.85, -PI / 2 - .1, s=.7) if False else R.prop('boombox', W - .25, 2.62, 5.2, -PI / 2, s=.8)
    R.box(W - .16, 2.59, 5.2, .3, .03, 2.0, 'oldplanks', '#8a6b4b', bevel=.004)
    for z in (4.4, 6.0): R.box(W - .14, 2.42, z, .24, .17, .025, 'steel', '#8a8d8b', bevel=.002)
    for i, z in enumerate((4.35, 4.5, 4.62, 5.9, 6.05)): R.prop('oil_tin', W - .17, 2.62, z, -PI / 2 + (i % 3 - 1) * .3)
    strip(R, W - .62, 3.0, 5.2, PI / 2, 1.5, 7, '#fff0d8', drop=.35); strip(R, W - .62, 3.0, 8.75, PI / 2, 1.2, 7, '#fff0d8', drop=.35)
    for z, l in ((5.2, 1.5), (8.75, 1.2)): R.tube([(W, 3.0, z - l * .38), (W - .62, 3.0, z - l * .38)], .012, 'iron', n=5); R.tube([(W, 3.0, z + l * .38), (W - .62, 3.0, z + l * .38)], .012, 'iron', n=5)
    R.prop('metal_tool_chest', W - .3, 0, 7.25, -PI / 2, solid='metal', cover=True); R.prop('metal_stool_01', 7.55, 0, 5.0, .4); R.prop('metal_stool_01', 7.7, 0, 8.6, 1.4, solid='metal'); R.prop('tool_cart', 5.95, 0, 6.6, PI / 2 + .12, solid='metal', cover=True); R.prop('portable_welding_cart', 8.35, 0, 2.7, -PI / 2 - .2, solid='metal', cover=True)
    hs = rack(R, 7.55, .3 + .27, 0, 2.3, .48, 2.3, 5)
    for i, y in enumerate(hs[:-1]):
        x = 6.55
        while x < 8.6:
            w_ = .2 + .3 * r.random(); h_ = min(.38, .14 + .26 * r.random())
            if x + w_ > 8.62: break
            if r.random() < .8: cardbox(R, x + w_ / 2, y + .003, .56 + .04 * r.random(), w_ - .03, h_, .34, (r.random() - .5) * .16, ('#a8845a', '#9a7850', '#b59069')[i % 3])
            else: R.prop('oil_tin', x + .1, y + .003, .56, r.random() * 6); w_ = .24
            x += w_
    # ---- tyres, tins and what stands about
    for x, n_ in ((-5.9, 5), (-6.6, 4), (-7.3, 5)):
        for i in range(n_): R.prop('old_tyre', x + (r.random() - .5) * .05, .003 + i * .172, .72 + (r.random() - .5) * .05, r.random() * 6, tilt=-PI / 2)
        R.solid(x, 0, .72, .6, n_ * .172, .6, 0, 'rubber', True)
    R.prop('old_tyre', -8.55, 0, 1.0, PI / 2 - .35, tilt=-.2); R.prop('rusted_wheel_rim_01', -8.6, 0, 1.55, PI / 2, tilt=-.25); R.prop('rusted_wheel_rim_01', -8.25, .0, .55, .7, tilt=-.3)
    for x, z in ((-8.6, 3.0), (-8.55, 3.62)): R.prop('Barrel_01', x, 0, z, r.random() * 6, solid='metal', cover=True)
    R.prop('metal_jerrycan', -8.6, .88, 3.0, 1.2); R.prop('portable_generator', -8.4, 0, 4.4, PI / 2 + .1, solid='metal', cover=True); R.prop('hand_truck', -8.6, 0, 5.4, PI / 2 + .1, solid='metal'); R.prop('ladder_sectioned_01', -8.75, 0, 6.3, PI / 2, tilt=-.09); R.prop('plastic_broom', -8.75, 0, 7.05, PI / 2); R.prop('metal_trash_can', -8.45, 0, 8.6, PI / 2, solid='metal', cover=True, s=.8)
    R.prop('korean_fire_extinguisher_01', 1.05, .0, .62, 0, solid='metal'); R.prop('fire_alarm', .95, 1.5, .31, 0); R.prop('power_box_01', -W + .04, 1.75, 2.0, PI / 2); conduit(R, [(-W + .03, 2.0, 2.0), (-W + .03, 3.8, 2.0)], .016); conduit(R, [(-W + .03, 2.0, 2.12), (-W + .03, 2.75, 2.12), (-W + .03, 2.75, 9.0), (-W + .03, 1.3, 9.0)]); outlet(R, -W, 1.25, 9.0, PI / 2); outlet(R, W, 1.08, 7.2, -PI / 2); R.prop('utility_box_02', -7.9, 0, ZP - .24, PI, solid='metal', cover=True); R.prop('security_camera_01', 0, 3.1, .5, 0, s=.8) if False else camera(R, 'cam0', -5.6, 3.25, ZP, PI)
    crates(R, -4.6, .75, 0, (3, 2)) if False else [cardbox(R, x, y, z, w_, h_, d_, q, solid='paper', cover=True) for x, y, z, w_, h_, d_, q in ((-2.0, 0, .62, .6, .42, .45, .08), (-2.65, 0, .66, .5, .5, .5, -.12), (-2.05, .42, .64, .45, .3, .4, -.2))]
    # a trolley jack under the wall, a creeper, a tyre machine's worth of life
    with R.frame(5.6, 0, 9.7, .5): R.box(0, .06, 0, .3, .07, .6, 'paint', '#a3281e', bevel=.01); R.box(0, .13, -.12, .12, .05, .34, 'paint', '#a3281e', bevel=.01, tilt=.2); R.cyl(0, .17, -.24, .05, .03, 'iron'); R.tube([(0, .14, .28), (0, .75, .75)], .014, 'steel'); [R.tube([(s * .12 - .02, .035, z), (s * .12 + .02, .035, z)], .035, 'iron', n=10) for s in (-1, 1) for z in (-.24, .24)]
    # a two-post lift in the fourth bay: its arms are swung out of the way
    for sx in (-1, 1):
        x = 3.4 + sx * 1.42; R.box(x, 0, 8.3, .34, .025, .5, 'paint', '#2d3136', bevel=.004); R.box(x + sx * .06, .02, 8.3, .05, 3.35, .32, 'paint', '#c9971f', bevel=.006); [R.box(x, .02, 8.3 + o * .15, .16, 3.35, .03, 'paint', '#c9971f', bevel=.006) for o in (-1, 1)]; R.solid(x, 0, 8.3, .3, 3.4, .36, 0, 'metal', True)
        R.box(x - sx * .03, .16, 8.3, .12, .75, .22, 'paint', '#2d3136', bevel=.008); R.tube([(x + sx * .0, .3, 8.3), (x, 3.3, 8.3)], .022, 'steel', n=8); R.box(x + sx * .09, 1.0, 8.12, .012, .5, .1, 'plastic', '#1a1a1a', bevel=.002)
        for o in (-1, 1): a = o * .95; R.box(x - sx * .06 + math.sin(a) * .02, .17, 8.3 + o * .42, .1, .08, .8, 'paint', '#2d3136', yaw=-sx * o * .18, bevel=.008); R.cyl(x - sx * .13, .16, 8.3 + o * .76, .06, .13, 'rubber', n=12)
    R.box(3.4, 3.37, 8.3, 3.0, .12, .26, 'paint', '#c9971f', bevel=.008); R.box(3.4 + 1.42 + .02, 1.25, 8.02, .2, .34, .16, 'plastic', '#d8d8d2', bevel=.01); R.tube([(4.88, 1.33, 7.935), (4.88, 1.33, 7.92)], .018, 'plastic', '#b3261e', n=10)
    # an engine that waits on its stand, under a rag
    with R.frame(6.35, 0, 3.1, .5):
        for s in (-1, 1): R.box(s * .3, .06, 0, .06, .06, .95, 'paint', '#7d2a22', bevel=.005); [R.tube([(s * .3 - .025, .04, o * .42), (s * .3 + .025, .04, o * .42)], .04, 'iron', n=10) for o in (-1, 1)]
        R.box(0, .06, -.35, .66, .06, .06, 'paint', '#7d2a22', bevel=.005); R.box(0, .1, -.38, .08, .75, .08, 'paint', '#7d2a22', bevel=.006); R.box(0, .52, .05, .46, .36, .62, 'iron', '#6c6a66', bevel=.03); [R.box(q * .15, .86, .05, .17, .1, .6, 'steel', '#8d8f8e', bevel=.02) for q in (-1, 1)]; R.box(0, .9, .02, .1, .12, .34, 'iron', '#4b4b4a', bevel=.02); R.cyl(0, 1.0, .02, .12, .07, 'steel', '#9b9c9a', n=18)
        for i in range(4):
            for q in (-1, 1): R.tube([(q * .23, .8, -.18 + i * .15), (q * .33, .74, -.18 + i * .15), (q * .33, .55, -.12 + i * .1)], .022, 'rusty', '#6b4b38', n=7)
        R.tube([(0, .62, .36), (0, .62, .4)], .1, 'iron', '#555555', n=16); R.tube([(.12, .8, .36), (.12, .8, .39)], .055, 'steel', n=14); R.box(0, .4, .02, .3, .13, .5, 'iron', '#3e3d3b', bevel=.03)
    R.solid(6.35, 0, 3.1, .75, 1.05, .95, .5, 'metal', True)
    # ---- signs and dirt
    wallpic(R, poster('GRIP', 'IT IS ALL THE ROAD YOU HAVE', '#d8b45a', '#3a2a20', 'wheel'), -W, 2.35, 4.4, .62, .88, PI / 2); wallpic(R, poster('NIGHT RUN', 'CLUB MEET · EVERY SECOND FRIDAY', '#23404d', '#e8d2a0', 'car'), -W, 2.35, 5.3, .62, .88, PI / 2, off=.013)
    wallpic(R, sign(420, 300, '#d9b33c', [('CAUTION', 'ArchivoBlack', '#1c1c1c', .24, .24), ('STAND CLEAR OF', 'Oswald', '#1c1c1c', .55, .15), ('THE ROLLER DOOR', 'Oswald', '#1c1c1c', .77, .15)], '#1c1c1c', 4), 5.86, 1.95, .3, .46, .33, 0); wallpic(R, calendar(), W, 1.95, 7.28, .3, .46, -PI / 2); wallpic(R, sign(500, 150, '#efe8d5', [('NO SMOKING', 'ArchivoBlack', '#b3261e', .5, .5)], '#b3261e', 3), -3.2, 2.55, ZP, .75, .225, PI)
    for i, x in enumerate((-7.0, -4.2, -1.4, 3.4)):
        im, d = pic(160, 160, '#ffffff'); text(d, (80, 84), str(i + 1), font('BebasNeue', 170), '#8f8a5c'); stain(R, im, x, 5.0, .55, .55, PI)
        R.point(f'bay{i}', x, 0, 8.1, PI, kind='bay')
    ln, d = pic(16, 16, '#d8c37a'); jt, d = pic(16, 16, '#4a4845')
    for x in (-6.2, -2.1, 2.05, 6.1): stain(R, jt, x, 5.9, .014, 11.2, y=.002, key='joint')
    for z in (3.0, 8.6): stain(R, jt, 0, z, 17.9, .014, y=.002, key='joint')
    R.box(.6, -.018, 4.2, 6.4, .022, .22, 'iron', '#5a5a58', bevel=.002); [R.box(-2.45 + i * .1, .003, 4.2, .02, .004, .17, 'rubber', '#101010', bevel=0) for i in range(62)]
    for x in (-8.4, -5.6, -2.8, 0, 2.0, 4.8): R.decal(ln, (x - .045, .0025, 10.6), (x + .045, .0025, 10.6), (x + .045, .0025, 5.4), (x - .045, .0025, 5.4), key='line', tint=(.62, .52, .24))
    for i in range(5): stain(R, blob(256, 256, 20 + i, .75 - .08 * i, soft=3 + i), (-7, -4.1, -1.3, 3.5, 3.2)[i], (7.3, 6.6, 7.6, 7.0, 3.2)[i], 1.5 + .3 * (i % 3), 1.3, i, key=f'oil{i}')
    for i, (x, z, w_) in enumerate(((7.4, 5.6, 1.8), (6.9, 8.3, 1.4), (-8, 3.4, 1.7), (-.2, 1.6, 1.6), (6.6, 2.4, 1.3), (-5, 2.7, 1.5), (.6, 9.8, 1.4))): stain(R, 'oil%d' % (i % 5), x, z, w_, w_, i * 1.3, y=.0045)
    for x in (2.75, 4.15): stain(R, tracks(96, 512, int(x * 10), .3), x, 4.0, .34, 7.6, 0, .0035)
    for a_, b_ in (((W, .3), (5.6, .3)), ((1.3, .3), (.5, .3)), ((-.6, .3), (-W, .3)), ((-W, .3), (-W, ZP)), ((-W, ZP), (bd[0], ZP)), ((bd[1], ZP), (od[0], ZP)), ((od[1], ZP), (W, ZP)), ((W, ZP), (W, .3))): footdirt(R, a_, b_)
    for x, w_ in ((-3.2, 4.2),): wallpic(R, drip(512, 128, 5, .35), x, .87, .3, w_, .5, 0, off=.011, mul=True)
    for z in (1.5, 6.4, 9.6): wallpic(R, drip(256, 256, int(z * 9), .4), -W, 3.1, z, 1.7, 1.6, PI / 2, off=.008, mul=True)
    # ---- the planning office
    for a_, b_ in gl:
        R.box((a_ + b_) / 2, .97, ZP + .07, b_ - a_ + .04, .06, .2, 'paint', STEEL, bevel=.004)
        for i in range(5): x = a_ + (b_ - a_) * i / 4; R.box(x, 1.0, ZP + .07, .045, 1.9, .05, 'paint', STEEL, bevel=.003)
        for y in (1.62, 2.26, 2.855): R.box((a_ + b_) / 2, y, ZP + .07, b_ - a_, .04, .048, 'paint', STEEL, bevel=.003)
        R.glass((a_, 1.0, ZP + .07), (b_, 1.0, ZP + .07), (b_, 2.9, ZP + .07), (a_, 2.9, ZP + .07), 'pane')
    door(R, 'office', sum(od) / 2, ZP + .075, PI, .97, 2.09, 'wired', '#46584f', side=1); frame(R, sum(od) / 2, ZP + .075, PI, .97, 2.1, th=.15, tint=STEEL, arch=.06); door(R, 'bunks', sum(bd) / 2, ZP + .075, PI, .92, 2.09, 'panel', '#5f7466', side=-1, swing=-1.5); frame(R, sum(bd) / 2, ZP + .075, PI, .92, 2.1, th=.15, tint=STEEL, arch=.06); frame(R, XM, sum(dm) / 2, PI / 2, .92, 2.1, th=.12, tint='#5a4a3a')
    cx, cz = 5.0, 13.75; table(R, cx, cz, 0, 2.6, 1.3, .86, 'oldplanks', '#7a5a3c', 'iron', '#3d3f3e', .05); T = .865
    stain_ = lambda im, x, z, w_, d_, q, y=T, **k: (lambda qq: R.decal(im, *[qq @ np.array([a_, 0, b_]) + [x, y, z] for a_, b_ in ((-w_ / 2, d_ / 2), (w_ / 2, d_ / 2), (w_ / 2, -d_ / 2), (-w_ / 2, -d_ / 2))], **k))(rot(q))
    stain_(board(), cx - .1, cz + .02, 1.25, .85, PI + .05, key='plan', size=(900, 615)); stain_(note(['guards', 'swap at 10', '-> 4 min!'], seed=2), cx - .9, cz - .3, .15, .15, PI + .3, T + .002); stain_(note(['N drives', 'O - safe', 'Q - lights'], '#f0efe6'), cx + .85, cz - .32, .2, .2, PI - .25, T + .002); stain_(note(['van: grey', 'plates OFF'], '#bfe0c8'), cx + .8, cz + .3, .14, .14, PI + .5, T + .002)
    for i, (x, z, q) in enumerate(((-.62, .5, .3), (.7, -.48, .9), (.55, .46, -.4))): R.lathe([(.034, 0), (.041, .01), (.041, .095), (.041, .095), (.036, .095), (.034, .012), (0, .012)], cx + x, T, cz + z, 'enamel', ('#b9402f', '#dcd6c6', '#2f5b6a')[i], 14); R.cyl(cx + x, T + .07, cz + z, .035, .002, 'paint', '#2a160c', 12)
    R.prop('desk_lamp_arm_01', cx + 1.12, T, cz + .48, -2.4); R.prop('measuring_tape_01', cx + .35, T, cz - .5, .8); R.box(cx - 1.12, T, cz + .35, .14, .045, .07, 'plastic', '#1c1d1f', yaw=.4, bevel=.008)
    pendant(R, cx - .65, H, cz, 1.95, .24, '#2f4a3c', 2.6); pendant(R, cx + .65, H, cz, 1.95, .24, '#2f4a3c', 2.6)
    for x, z, q in ((4.0, 12.72, .2), (5.6, 12.6, -.25), (4.4, 14.85, PI - .1), (5.9, 14.95, PI + .5)): R.prop('metal_stool_01', x, 0, z, q, solid='metal')
    # the wall of plans
    bx, bw = 5.2, 3.6; R.box(bx, 1.0, ZB - .015, bw, 1.75, .02, 'corkboard', None, bevel=.002)
    for y in (.97, 2.75): R.box(bx, y, ZB - .02, bw + .08, .045, .035, 'oak', '#7b5636', bevel=.004)
    for s in (-1, 1): R.box(bx + s * (bw / 2 + .02), .97, ZB - .02, .045, 1.82, .035, 'oak', '#7b5636', bevel=.004)
    z9 = ZB - .026; wp = lambda im, x, y, w_, h_, q=0, o=.0, **k: wallpic(R, im, x, y, z9, w_, h_, PI, off=.002 + o, **k)
    wp(streetmap(), 6.05, 1.88, 1.15, 1.46, key='map', size=(800, 1018)); wp('plan', 4.45, 2.2, 1.0, .68); photos = []
    for i, (x, y) in enumerate(((3.62, 2.42), (3.62, 1.98), (3.65, 1.5), (4.1, 1.42), (4.62, 1.4), (5.1, 1.55))):
        im, d = pic(200, 170, '#f4f1e8'); q = np.random.default_rng(i + 40); d.rectangle([10, 10, 190, 135], fill=('#6d7f88', '#8a7a66', '#5b6470')[i % 3]); x0 = 10
        while x0 < 185: w_ = int(18 + 30 * q.random()); h_ = int(40 + 70 * q.random()); d.rectangle([x0, 135 - h_, min(190, x0 + w_), 135], fill=('#3e444a', '#59534b', '#2f3338')[int(q.integers(3))]); [d.point((x0 + 5 + 6 * a_, 135 - h_ + 7 + 8 * b_), fill='#e9d9a2') for a_ in range(max(0, w_ // 6 - 1)) for b_ in range(max(0, h_ // 8 - 1)) if q.random() < .5]; x0 += w_
        text(d, (100, 152), ('front, noon', 'side lane', 'the vault?', 'camera 2', 'loading bay', 'roof hatch')[i], font('Caveat', 26), '#222'); wp(im, x, y, .3, .255)
    red = '#b3221c'
    for a_, b_ in (((3.62, 2.3), (4.6, 2.05)), ((4.6, 2.05), (6.02, 1.85)), ((3.65, 1.6), (4.6, 2.05)), ((5.1, 1.62), (6.02, 1.85)), ((6.02, 1.85), (6.3, 2.35))): R.tube([(a_[0], a_[1], ZB - .042), (b_[0], b_[1], ZB - .042)], .0035, 'wool', red, n=4, caps=False); [R.lathe([(0, -.008), (.009, 0), (0, .008)], p_[0], p_[1], ZB - .042, 'plastic', red, 6) for p_ in (a_, b_)]
    strip(R, bx, 3.05, ZB - .35, 0, 1.8, 7, '#ffe9c8', drop=.0, n=1); R.tube([(bx - .7, 3.05, ZB - .35), (bx - .7, 3.05, ZB)], .012, 'iron', n=5); R.tube([(bx + .7, 3.05, ZB - .35), (bx + .7, 3.05, ZB)], .012, 'iron', n=5)
    # a cabinet of drawers, the crew's own safe, a chair that has been slept in
    for i, x in enumerate((8.7, 8.7)):
        z = 14.9 + i * .52; R.box(W - .32, 0, z, .62, 1.32, .48, 'paint', '#6f7a74', bevel=.008, solid='metal', cover=True)
        for k in range(4): R.box(W - .636, .04 + k * .32, z, .012, .3, .44, 'paint', '#7b8780', bevel=.004); R.box(W - .65, .2 + k * .32, z, .02, .018, .12, 'steel', bevel=.003)
    R.prop('television_02', W - .35, 1.32, 14.92, -PI / 2 + .2); R.prop('potted_plant_04', W - .3, 1.32, 15.5, 0)
    with R.frame(1.65, 0, 15.65, PI / 2 + .0): R.box(0, .04, 0, .72, .95, .66, 'paint', '#2f3a3f', bevel=.02, solid='metal', cover=True); R.box(0, .1, .335, .62, .83, .03, 'paint', '#37444a', bevel=.01); R.cyl(0, 0, 0, .01, .01, 'steel'); [R.box(s * .3, 0, o * .27, .06, .05, .06, 'iron', bevel=.004) for s in (-1, 1) for o in (-1, 1)]
    with R.frame(1.65, 0, 15.65, PI / 2): R.tube([(0, .6, .345), (0, .6, .37)], .055, 'steel', n=16); R.tube([(-.16, .6, .35), (-.16, .6, .4)], .012, 'steel', n=6); R.tube([(-.24, .6, .4), (-.08, .6, .4)], .01, 'chrome', n=6)
    R.point('stash', 2.35, 0, 15.6, -PI / 2, kind='stash'); R.prop('ArmChair_01', 7.6, 0, 12.45, -.55, solid='fabric', cover=True); R.prop('wall_clock', W, 2.5, 13.6, -PI / 2, foot=False); radiator(R, W - .02, 13.55, -PI / 2, 1.1)
    R.poly([(3.2, 12.6), (6.9, 12.6), (6.9, 15.0), (3.2, 15.0)], .008, 'rug', None, ts=.09)
    # ---- the bunk room: two bunks, a sofa, the kitchen, the wardrobe
    def bunk(x, z, yaw, seed):
        with R.frame(x, 0, z, yaw):
            for s in (-1, 1):
                for o in (-1, 1): R.box(s * .47, 0, o * .98, .055, 1.75, .055, 'paint', '#2f3b46', bevel=.006)
                for y in (.32, 1.32): R.box(s * .47, y, 0, .035, .08, 1.94, 'paint', '#2f3b46', bevel=.004)
                for y in (.7, 1.7): R.box(0, y, s * .98, .92, .035, .035, 'paint', '#2f3b46', bevel=.004)
                for i in range(5): R.tube([((i - 2) * .16, 1.38, s * .98), ((i - 2) * .16, 1.7, s * .98)], .009, 'paint', '#2f3b46', n=6, caps=False)
            for i, y in enumerate((.36, 1.36)):
                R.box(0, y, 0, .9, .17, 1.9, 'wool', '#cfc8b6', bevel=.04); R.box(0, y + .14, .22, .95, .07, 1.42, 'quilt', ('#7b3b33', '#3e5a68', '#6b6a3f', '#8a6b45')[(seed + i) % 4], bevel=.03); R.box(0, y + .17, -.68, .58, .12, .36, 'wool', '#e3ddcc', yaw=.06 * (1 - 2 * i), bevel=.05)
            for y in (.45, .78, 1.1): R.box(.47, y, .7, .02, .03, .4, 'paint', '#2f3b46', bevel=.003)
        R.solid(x, 0, z, 1.0, 1.55, 2.02, yaw, 'wood', True)
    bunk(-8.42, 15.1, 0, 0); bunk(-8.42, 12.85, PI, 2); R.point('bed', -7.4, 0, 14.0, -PI / 2, kind='bed'); R.prop('painted_wooden_nightstand', -8.6, 0, 14.0, PI / 2, solid='wood'); R.prop('alarm_clock_01', -8.6, .62, 13.92, PI / 2)
    # the wardrobe: a long rail of clothes behind two doors that stand open
    wx, wz = -5.55, ZB - .32
    with R.frame(wx, 0, wz, PI):
        w_, d_, h_ = 2.0, .6, 2.15
        for s in (-1, 1): R.box(s * (w_ / 2 - .012), 0, 0, .025, h_, d_, 'walnut', '#6b4a33', bevel=.003)
        R.box(0, .08, 0, w_, .025, d_, 'walnut', '#6b4a33', bevel=.003); R.box(0, h_ - .03, 0, w_, .03, d_, 'walnut', '#6b4a33', bevel=.004); R.box(0, 0, d_ / 2 - .03, w_, .08, .02, 'walnut', '#5b3e2a', bevel=.002); R.box(0, .1, -d_ / 2 + .01, w_ - .03, h_ - .12, .012, 'ply', '#8a6b4b', bevel=0); R.box(0, 1.85, 0, w_ - .05, .022, d_ - .04, 'walnut', '#6b4a33', bevel=.002)
        R.tube([(-w_ / 2 + .02, 1.72, .02), (w_ / 2 - .02, 1.72, .02)], .014, 'chrome', n=8); cs = '#22262b #5a2f2a #3f4c5c #7c7464 #20302b #8b7d5e #40302a #30343c #6d2f38 #c8c1b0 #2b3b52 #555a4a'.split(); x = -.86; k = 0
        while x < .84:
            t_ = .045 + .04 * r.random(); l_ = .72 + .42 * r.random(); c_ = cs[k % 12]; k += 1; s_ = ('wool', 'denim', 'leather', 'wool')[k % 4]; R.box(x, 1.62 - l_, .02 + (r.random() - .5) * .03, t_, l_, .46, s_, c_, bevel=.018, yaw=(r.random() - .5) * .14); R.tube([(x, 1.62, .02), (x, 1.725, .02)], .004, 'steel', n=4); x += t_ + .015
        for i in range(5): R.box(-.8 + i * .38, .105, .08, .11, .1, .28, 'leather', ('#1d1b1a', '#4b2f20', '#d8d4ca', '#1d1b1a', '#5a3b26')[i], bevel=.03); R.box(-.68 + i * .38, .105, .08, .11, .1, .28, 'leather', ('#1d1b1a', '#4b2f20', '#d8d4ca', '#1d1b1a', '#5a3b26')[i], bevel=.03)
        cardbox(R, -.6, 1.872, 0, .5, .2, .4); R.box(.1, 1.872, 0, .42, .16, .34, 'leather', '#5a3b26', bevel=.03); R.lathe([(.16, 0), (.16, .008), (.1, .012), (.1, .012), (.095, .1), (.06, .13), (0, .13)], .65, 1.873, .03, 'wool', '#2b2b2e', 18)
        for s in (-1, 1): R.box(s * (w_ / 2 + .3 * .62), .09, d_ / 2 + .3 * .78, .022, h_ - .12, .62 * .98, 'walnut', '#6b4a33', yaw=s * .9, bevel=.003); 
    R.solid(wx, 0, wz, 2.0, 2.15, .6, 0, 'wood', True); R.point('wardrobe', wx, 0, wz - 1.15, 0, kind='wardrobe')
    R.box(-3.9, .25, ZB - .03, .62, 1.55, .03, 'walnut', '#5b3e2a', bevel=.006); R.glass((-3.63, .3, ZB - .05), (-4.17, .3, ZB - .05), (-4.17, 1.75, ZB - .05), (-3.63, 1.75, ZB - .05), 'mirror')
    # the kitchen on the wall between: counter, sink, stove, icebox
    kz = 12.95
    with R.frame(XM - .13 - .31, 0, kz, -PI / 2):
        R.box(-.0, .1, 0, 1.6, .78, .58, 'paint', '#cdbf9b', bevel=.004); R.box(0, 0, -.04, 1.6, .1, .5, 'paint', '#2a2622', bevel=0); R.box(0, .88, .01, 1.64, .04, .62, 'laminate', '#b9b3a2', bevel=.006)
        for i in range(4): x = -.6 + i * .4; R.box(x, .14, .295, .38, .56, .018, 'paint', '#d8cba8', bevel=.005); R.box(x, .72, .295, .38, .14, .018, 'paint', '#d8cba8', bevel=.005); R.cyl(x, .775, .31, .014, .02, 'brass', n=8) if False else R.box(x, .785, .312, .09, .012, .016, 'steel', bevel=.003); R.box(x + (.14 if i % 2 == 0 else -.14), .6, .312, .012, .09, .016, 'steel', bevel=.003)
        R.box(.35, .905, .02, .54, .018, .42, 'steel', bevel=.004); R.box(.35, .9235, .02, .46, .002, .34, 'steel', '#5b5e5e', bevel=0); R.tube([(.35, .92, -.2), (.35, 1.16, -.2), (.35, 1.2, -.13), (.35, 1.16, -.04), (.35, 1.12, -.03)], .013, 'chrome', n=8)
        R.box(0, .92, -.295, 1.64, .5, .012, 'whitetiles', '#d9d6c8', bevel=0); R.box(0, 1.62, -.16, 1.6, .6, .3, 'paint', '#cdbf9b', bevel=.005)
        for i in range(4): R.box(-.6 + i * .4, 1.64, 0, .38, .56, .016, 'paint', '#d8cba8', bevel=.005); R.box(-.6 + i * .4 + (.14 if i % 2 == 0 else -.14), 1.68, .015, .012, .09, .014, 'steel', bevel=.003)
        R.prop('vintage_electric_kettle', -.55, .92, .0, .6); R.prop('pot_enamel_01', -.2, .92, .02, .3); R.box(0, 1.6, -.12, .9, .02, .06, 'paint', '#fff0d0', bevel=0, glow=5, lamp='A'); R.lamp((-.45, 1.595, -.15), (.45, 1.595, -.15), (.45, 1.595, -.09), (-.45, 1.595, -.09), 6, '#ffe2b8', show=False)
    R.solid(XM - .44, 0, kz, 1.64, .92, .62, -PI / 2, 'wood', True); R.solid(XM - .3, 1.62, kz, 1.6, .6, .3, -PI / 2, 'wood')
    # table and chairs, a sofa turned to the set
    R.prop('wooden_table_02', -1.6, 0, 13.6, .06, solid='wood', cover=True); [R.prop('dining_chair_02', x, 0, z, q, solid='wood') for x, z, q in ((-2.45, 13.5, PI / 2 + .3), (-1.5, 14.3, PI - .2), (-1.0, 14.15, PI + .5))]; R.prop('vintage_telephone_wall_clock', -1.8, 1.55, ZP + .155, 0, foot=False); R.prop('Sofa_01', -4.3, 0, ZP + .62, 0, solid='fabric', cover=True); R.prop('modern_coffee_table_01', -4.3, 0, 13.0, PI / 2, solid='wood', cover=True); R.prop('Television_01', -2.35, .55, ZB - .4, PI + .1); R.prop('side_table_01', -2.35, 0, ZB - .4, PI, solid='wood', cover=True); R.prop('dartboard', -6.8 + .0, 1.75, ZP + .16, 0, foot=False); R.prop('book_encyclopedia_set_01', -4.55, .39, 12.95, .3)
    R.prop('hanging_picture_frame_01', -2.9, 1.75, ZB, PI, foot=False) if False else picture(R, poster('BRIDGE', 'TO BRIDGE · THE OLD FERRY LINE', '#355a63', '#e7d3a1', 'car'), -2.75, 1.75, ZB, .5, .7, PI, mat=0)
    pendant(R, -1.6, H, 13.6, 1.85, .2, '#8a3a2a', 2.0); pendant(R, -5.0, H, 13.9, 1.3, .26, '#d8cdb0', 2.6, shape='drum', angle=88); pendant(R, -7.9, H, 14.0, 1.5, .14, '#2f4a3c', .9, group='B') ; R.poly([(-6.2, 12.4), (-2.9, 12.4), (-2.9, 14.7), (-6.2, 14.7)], .008, 'rug', '#7b4034', ts=.09)
    radiator(R, -6.55, ZP + .17, 0, .9) if False else None
    for a_, b_ in (((-W, ZP + .15), (-W, ZB)), ((-W, ZB), (XM - .1, ZB)), ((XM + .06, ZB), (W, ZB)), ((W, ZB), (W, ZP + .15))): footdirt(R, a_, b_, .22)
    # ---- the places the game uses
    R.point('plan', cx, 0, cz - 1.05, 0, kind='plan'); R.point('bench', W - 1.15, 0, 5.2, PI / 2, kind='bench'); R.point('roller', 1.1, 1.25, .3, 0, kind='button'); R.point('light', .7, 1.3, .3, 0, kind='switch'); switch(R, .72, 1.3, .3, 0); switch(R, 3.0 - .08, 1.3, ZP + .16, 0); R.box(1.1, 1.16, .33, .1, .18, .06, 'paint', '#d9b33c', bevel=.008); R.cyl(1.1, 0, 0, .001, .001, 'paint') if False else [R.tube([(1.1, y, .355), (1.1, y, .372)], .02, 'plastic', c, n=12) for y, c in ((1.29, '#2f8a4a'), (1.21, '#b3261e'))]
    for n_, x, z, q in (('odell', 7.6, 6.0, PI / 2), ('nell', 4.2, 12.6, 0), ('mara', 5.9, 7.6, -PI / 2), ('crew0', -3.4, 13.4, -2.6), ('crew1', -1.0, 12.9, 1.2), ('in', 0, 1.6, 0)): R.point(n_, x, 0, z, q, kind='stand')
    return R
