"""East 69th Street by Second Avenue, the foot of an apartment tower: Bent Out of Shape, auto body. A shutter wide enough for a van, a workshop with a frame machine and a welding corner,
a spray booth behind plastic strips, an office that has never thrown anything away. In 'golden-gull' (js/story/m05.js) a bar is welded on here: shop.loud and shop.weld are this room's points.
Drive in on any other day and the car comes out another colour (js/rooms/bodyshop.js)."""
from kit import *; from stuff import *; from grand import safebox, cabinet
from front import *; from cloth import loft
XR, XL = -7.45, 7.45; H = 4.05; C0 = 3.98; XO = -2.55; ZO = 4.3; ZB = 12.6; BLU, CRM, YEL = '#2c4a63', '#cfcabb', '#c9971f'
CARS = ['#8f1f1b', '#1f4d7a', '#c9a227', '#2f5a3c', '#d9d6cc', '#23262a', '#b4541d', '#5b2f5f']
def bumper(R, x, y, z, yaw, surf, col):   # on two pegs on the wall
    with R.frame(x, y, z, yaw):
        for o, r_ in ((0, .055), (.075, .04)): R.tube([(-.86, o, -.02), (-.8, o, .1), (-.6, o, .16), (0, o, .19), (.6, o, .16), (.8, o, .1), (.86, o, -.02)], r_, surf, col, n=10)
        [R.tube([(q, -.075, 0), (q, -.075, .24), (q, -.03, .26)], .01, 'steel', n=6) for q in (-.5, .5)]
def hood(R, x, y, z, yaw, col, flat=False):   # narrower at the nose, its front edge rolled over, two creases
    n, m = 12, 8; P = np.zeros((m + 1, n + 1, 3))
    for i in range(m + 1):
        v = i / m; w = .56 + .13 * v
        for k in range(n + 1): u = -1 + 2 * k / n; b = .07 * (1 - u * u) + .022 * math.exp(-((abs(u) - .55) / .1) ** 2) - .11 * max(0, 1 - v / .16) ** 2 - .05 * max(0, abs(u) - .9) / .1; P[i, k] = (u * w, -.5 + v * 1.02 - .05 * u * u * (1 - v), b + .07) if not flat else (u * w, b, .5 - v * 1.02 + .05 * u * u * (1 - v))
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); N *= np.sign(N[4, 6, 1 if flat else 2]) or 1; uv = np.stack(np.meshgrid(np.linspace(0, .6, n + 1), np.linspace(0, .5, m + 1)), -1)
    with R.frame(x, y, z, yaw): R.grid(P, N, uv, 'paint', col, two=True)
def cardoor(R, x, y, z, yaw, col):   # standing on its foot: skin, window frame, handle
    with R.frame(x, y, z, yaw):
        R.box(0, 0, 0, 1.02, .62, .1, 'paint', col, bevel=.03); R.box(0, .3, .052, .98, .02, .012, 'chrome', bevel=.004); R.box(.36, .48, .06, .16, .035, .03, 'chrome', bevel=.008); R.tube([(-.49, .6, 0), (-.28, 1.0, 0), (.44, 1.02, 0), (.49, .6, 0)], .022, 'paint', col, n=6); R.box(.02, .06, -.055, .8, .44, .012, 'plastic', '#2b2b2c', bevel=.004)
def covered(R, x, z, yaw):   # somebody's car under a dust sheet
    with R.frame(x, 0, z, yaw): loft(R, [(.04, .99, 2.3), (.3, .97, 2.27), (.62, .93, 2.22), (.8, .88, 2.08), (.92, .82, 1.6, -.12), (1.12, .74, 1.25, -.18), (1.32, .64, .95, -.2), (1.4, .5, .72, -.2), (1.425, .02, .03, -.2)], 'wool', '#8d9599', 44, p=5); R.solid(0, 0, 0, 1.9, 1.3, 4.5, 0, 'metal', True)
def make():
    R = Room('bodyshop', at=(1561.3, -1938.3, 3.14159), props=['garage', 'home', 'food'], h=C0, name='Bent Out of Shape'); r = R.rng
    R.hole = dict(w=15.3, h=H); R.inside = (np.array([XR + .05, .05, .4]), np.array([XL - .05, C0 - .05, ZB - .05])); R.probe = (2.5, 1.7, 6)
    # ---- the street: a shutter, a second shutter that has been shut since the lift broke, and the office
    BR = '#6f4d42'; W0 = ('paintbrick', CRM); dado = (1.4, 'paintbrick', BLU, '#1f3242'); sh = (.6, 4.8)
    bay(R, XO - .05, XL, H, C0, sh, BR, sign=sign(1500, 120, BLU, [('BENT OUT OF SHAPE  ·  AUTO BODY', 'AlfaSlabOne', '#ecd9a4', .52, .76)], seed=3), wall=W0, tint='#7f8d90', sh_h=3.25)
    sg = namesign('OFFICE', 420, 120, BLU, '#ecd9a4', 'AlfaSlabOne', .7); front(R, XR, XO - .05, H, C0, [(-6.95, -4.35)], (-3.85, -2.85), W0, ('out:brickwall', BR), BR, (1.0, 3.1), sg, BLU, '#2a3a45', 'paint', '#2a3a45', n=3, rows=2, dh=2.25, names=('street',), edge=(-7.65, XO - .25), style='steel')
    for (s, x, w, y, h) in (('DENTS OUT · COLOR IN', 6.25, 2.0, 2.15, .34), ('WE HAVE SEEN WORSE', 6.25, 2.0, 1.72, .28), ('CLEARANCE 10 FT', 2.7, 1.5, 0, 0)):
        if h: q = R.decal(sign(700, 110, '#ecd9a4' if h > .3 else BLU, [(s, 'Oswald', BLU if h > .3 else '#ecd9a4', .5, .66)], seed=int(x * 9)), (x + w / 2, y, -.066), (x - w / 2, y, -.066), (x - w / 2, y + h, -.066), (x + w / 2, y + h, -.066), size=(320, 50)); q.out = True
    [signlamp(R, x, 3.98, .6, -.06) for x in (1.0, 2.7, 4.4, -5.6)]
    # ---- the shell
    R.wall((XL, ZB), (XL, .3), *W0, h=C0, dado=dado); R.wall((XR, ZO), (XR, ZB), *W0, h=C0, dado=dado); R.wall((XR, ZB), (XL, ZB), *W0, h=C0, dado=dado, holes=[]); R.wall((XR, .3), (XR, ZO), 'paint', '#c9c3ae', h=C0, skirt=(.12, '#3b332c'))
    R.poly([(XO, 0), (XL, 0), (XL, ZB), (XO, ZB)], 0, 'garagefloor', '#8d8a82'); R.poly([(XR, ZO + .06), (XO, ZO + .06), (XO, ZB), (XR, ZB)], 0, 'garagefloor', '#a3a19a'); R.poly([(XR, 0), (XO, 0), (XO, ZO + .06), (XR, ZO + .06)], 0, 'check', '#c9c2ac'); R.poly([(XR, .3), (XL, .3), (XL, ZB), (XR, ZB)], C0, 'plaster', '#bdb9ab', up=False)
    od, bd = (1.4, 2.4), (.6, 1.55)   # the office's door to the workshop (z), its door to the booth's lobby (x from XR)
    R.wall((XO, .3), (XO, ZO), 'paint', '#c9c3ae', h=C0, th=.1, skirt=(.12, '#3b332c'), back=W0, holes=[(od[0] - .3, od[1] - .3, 0, 2.12), (2.5, 3.7, 1.05, 2.1, 'win')], jamb=('paint', '#39443f')); R.wall((XO, ZO), (XR, ZO), 'paint', '#c9c3ae', h=C0, th=.1, skirt=(.12, '#3b332c')) if False else None
    R.wall((XR, ZO), (XO - .1, ZO), 'paint', '#c9c3ae', h=C0, th=.1, skirt=(.12, '#3b332c'), back=W0)
    z0 = .3 + 2.5; R.glass((XO - .05, 1.05, z0), (XO - .05, 1.05, z0 + 1.2), (XO - .05, 2.1, z0 + 1.2), (XO - .05, 2.1, z0), 'dirty'); [R.box(XO - .05, y, z0 + .6, .12, .05, 1.26, 'paint', '#39443f', bevel=.004) for y in (1.02, 2.08)]; [R.box(XO - .05, 1.05, z0 + q, .12, 1.05, .05, 'paint', '#39443f', bevel=.004) for q in (0, 1.2)]
    door(R, 'office', XO - .05, sum(od) / 2, PI / 2, .94, 2.06, 'panel', '#5c6e64', side=1); frame(R, XO - .05, sum(od) / 2, PI / 2, .98, 2.1, .1, '#39443f')
    for z in (2.2, 5.4, 8.6, 11.6): beam(R, (XO, z), (XL, z), C0, .16, .26, '#39443f')
    for x in (.1, 5.2): [beam(R, (x, a), (x, b), C0, .1, .16, '#39443f') for a, b in ((.3, 2.12), (2.28, 5.32), (5.48, 8.52), (8.68, 11.52))]
    duct(R, (-1.6, 3.4, .4), (-1.6, 3.4, ZB), .5, .4); pipes(R, (7.1, 3.4, .4), (7.1, 3.4, ZB), .035, 'paint', '#9c3b2b', 1.9, C0)
    for x in (.9, 4.2):
        for z in (3.7, 7.0, 10.2): strip(R, x, C0 - .1, z, PI / 2, 1.5, 14, '#f2f3ea', drop=.4)
    strip(R, -5.0, C0, 1.9, 0, 1.5, 11, '#fff0d8', drop=.6); R.spot((-2.0, 2.9, 10.9), (.3, -1, 0), 3.2, '#ffc684', 80, .5, .08); R.prop('industrial_wall_lamp', XO + .06, 2.95, 10.9, PI / 2)
    # ---- the spray booth: white panels, a wall of filters, lights in the corners, strips to walk through
    bz0, bz1 = ZO + .12, 10.6; R.wall((XO - .1, ZB), (XO - .1, bz1), 'paint', '#dcdcd4', h=C0, th=.1, back=W0); R.wall((XO - .1, bz0 + .05), (XO - .1, bz0), 'paint', '#dcdcd4', h=C0, th=.1) if False else None
    R.box(XO - .05, 3.1, (bz0 + bz1) / 2, .12, C0 - 3.1, bz1 - bz0, 'paint', '#dcdcd4', bevel=.004, skip='')
    for i in range(int((bz1 - bz0) / .22)):
        z = bz0 + .11 + i * .22
        if z < 8.9: q = .025 * ((i % 2) * 2 - 1); R.glass((XO - .05 + q, .06, z - .13), (XO - .05 - q * .3, .06, z + .13), (XO - .05, 3.1, z + .13), (XO - .05, 3.1, z - .13), 'dirty', '#d8e4da')
    R.solid(XO - .05, 0, (bz0 + 8.9) / 2, .1, 3.1, 8.9 - bz0, 0, 'plastic', see=True)
    with R.frame(XR + .02, 0, (bz0 + ZB) / 2, PI / 2):
        for i in range(8):
            for j in range(3): x = -3.35 + i * .95; R.box(x, .3 + j * .95, .03, .9, .9, .06, 'plastic', '#d9d7c8', bevel=.01); R.box(x, .36 + j * .95, .064, .78, .78, .012, 'wool', '#c8b79a' if (i + j) % 3 else '#a88a78', bevel=.004)
    for z in (5.6, 8.0, 10.4): strip(R, -5.0, C0, z, 0, 2.4, 13, '#ffffff', drop=.15)
    covered(R, -5.0, 7.4, .02)
    for i, c in enumerate(CARS): stain(R, blob(200, 200, 40 + i, .8, 50, 6, tuple(int(c[j:j + 2], 16) for j in (1, 3, 5))), -6.5 + (i * 1.9) % 3.6, 4.9 + i * .8, 2.0, 1.6, i, key=f'ov{i}')
    with R.frame(-6.0, 0, ZB - .35, PI): bench(R, 0, 0, 0, 2.2, .6); [R.lathe([(0, 0), (.085, 0), (.085, 0), (.085, .19), (.09, .19), (.09, .2), (0, .2)], -.95 + i * .21, .92, -.08 + .05 * (i % 2), 'steel', '#b9bcb9', 14) for i in range(9)]; [R.lathe([(.087, .05), (.087, .15)], -.95 + i * .21, .92, -.08 + .05 * (i % 2), 'paint', CARS[i % 8], 14) for i in range(9)]
    for i, c in enumerate(CARS): R.box(-7.0 + i * .24, 2.05, ZB - .012, .2, .28, .008, 'paint', c, bevel=.003)
    # ---- the workshop: the frame machine, the welding corner, parts on the walls
    for s in (-1, 1): R.box(2.7 + s * .85, 0, 7.6, .46, .012, 4.4, 'paint', YEL, bevel=.004); R.box(2.7 + s * .85, .012, 7.6, .36, .004, 4.3, 'iron', '#55524d', bevel=0)
    [stain(R, tracks(96, 512, 7 + s, .32), 2.7 + s * .72, 3.4, .32, 5.0, 0, .0035) for s in (-1, 1)]
    with R.frame(5.2, 0, 10.9, .35): R.box(0, 0, 0, .4, .1, .9, 'paint', YEL, bevel=.01); R.box(0, .1, -.3, .16, 2.2, .16, 'paint', YEL, bevel=.01); R.tube([(0, 1.5, -.2), (-.35, .9, .1), (-.8, .55, .15)], .016, 'iron', n=6); R.solid(0, 0, 0, .5, 2.3, .9, 0, 'metal', True)
    bench(R, XL - .42, 4.0, -PI / 2, 3.2, .75); bench(R, XL - .42, 7.6, -PI / 2, 2.4, .75); [R.box(XL - .02, 1.2, z, .025, 1.3, l, 'pegboard', '#a5835a', bevel=.003) for z, l in ((4.0, 3.2), (7.6, 2.4))]
    for n_, z, y, s in (('cross_pein_hammer', 2.7, 1.9, 1), ('cross_pein_hammer', 2.95, 1.92, .85), ('cross_pein_hammer', 3.2, 1.93, .7), ('pliers', 3.5, 1.92, 1), ('pipe_wrench', 3.85, 1.9, 1), ('ratchet_wrench', 4.15, 1.94, 1), ('ratchet_wrench', 4.3, 1.92, .85), ('crowbar_01', 4.75, 2.0, 1), ('bolt_cutters_01', 5.2, 2.15, .9), ('pipe_wrench', 6.8, 1.9, .9), ('pliers', 7.1, 1.9, 1.1), ('cross_pein_hammer', 7.5, 1.95, 1), ('ratchet_wrench', 7.9, 1.92, 1)): R.prop(n_, XL - .06, y, z, -PI / 2, s=s, foot=False)
    t = .92; R.prop('bench_vice_01', XL - .55, t, 2.75, -PI / 2, s=.17); R.prop('drill_press_01', XL - .4, t, 8.4, -PI / 2); R.prop('Drill_01', XL - .5, t, 4.2, .6); R.prop('metal_toolbox', XL - .45, t, 5.1, -PI / 2 + .2); R.prop('spray_paint_bottles', XL - .3, t, 7.0, -1.5); R.prop('oil_tin', XL - .28, t, 7.5, -1.4); R.prop('lubricant_spray', XL - .3, t, 3.5, 0); R.prop('small_oil_can_01', XL - .3, t, 3.75, 1.9)
    R.prop('portable_welding_cart', 6.6, 0, 10.2, -PI / 2 - .3, solid='metal', cover=True); R.prop('propane_tank', 7.0, 0, 11.2, 0, solid='metal', cover=True); R.prop('tool_cart', 5.75, 0, 5.9, PI / 2 + .15, solid='metal', cover=True); R.prop('metal_tool_chest', XL - .3, 0, 9.5, -PI / 2, solid='metal', cover=True); R.prop('metal_stool_01', 6.1, 0, 4.0, .4)
    R.box(3.4, .0, ZB - .5, 1.9, .82, .7, 'iron', '#4a4844', bevel=.01, solid='metal', cover=True); R.box(3.4, .82, ZB - .5, 2.0, .035, .8, 'steel', '#8b8a86', bevel=.004); R.tube([(2.7, .92, ZB - .5), (4.1, .92, ZB - .5)], .045, 'steel', '#9a9c9a', n=10); [R.tube([(2.75 + q, .92, ZB - .5), (2.75 + q, .86, ZB - .75)], .03, 'steel', '#9a9c9a', n=8) for q in (.2, 1.1)]; R.prop('brass_blowtorch', 4.2, .857, ZB - .65, .5); wallpic(R, sign(460, 200, '#d9b33c', [('LOOK AWAY', 'ArchivoBlack', '#1c1c1c', .34, .36), ('unless you are welding', 'Oswald', '#1c1c1c', .74, .22)], '#1c1c1c', 4), 3.4, 2.2, ZB, .9, .39, PI)
    stain(R, blob(256, 256, 61, .8, 80, 6, (24, 20, 18)), 3.4, ZB - 1.1, 2.4, 1.4, .3, key='burn')
    for i, (x, y, c) in enumerate(((-1.7, 2.35, 0), (-.35, 2.4, 1), (1.0, 2.3, 4))): hood(R, x, y, ZB, PI, CARS[c])
    for i, (y, m_, c) in enumerate(((2.15, 'chrome', None), (2.5, 'paint', CARS[2]), (2.85, 'paint', CARS[7]))): bumper(R, XL - .02, y, 11.2, -PI / 2, m_, c)
    # in the middle: a hood on trestles, half filled and half sanded; a jack; the masking paper; the hose
    for q in (-.38, .38):
        with R.frame(-.55, 0, 5.4 + q, .12): R.box(0, .78, 0, 1.2, .07, .07, 'oldplanks', '#a3835c', bevel=.004); [R.tube([(a * .5, .79, 0), (a * .56, 0, b_ * .24)], .024, 'oldplanks', '#a3835c', n=4) for a in (-1, 1) for b_ in (-1, 1)]
    hood(R, -.55, .85, 5.4, .12, '#8a4a3c', True); R.solid(-.55, 0, 5.4, 1.3, .95, 1.0, .12, 'wood', cover=True)
    with R.frame(1.2, 0, 9.9, -.5): R.box(0, .06, 0, .3, .07, .6, 'paint', '#a3281e', bevel=.01); R.box(0, .13, -.12, .12, .05, .34, 'paint', '#a3281e', bevel=.01, tilt=.2); R.cyl(0, .17, -.24, .05, .03, 'iron'); R.tube([(0, .14, .28), (0, .75, .75)], .014, 'steel'); [R.tube([(s * .12 - .02, .035, z), (s * .12 + .02, .035, z)], .035, 'iron', n=10) for s in (-1, 1) for z in (-.24, .24)]
    with R.frame(-1.95, 0, 8.1, PI / 2 + .1): [R.tube([(a, 0, .2), (a, 1.0, 0), (a, 0, -.2)], .014, 'paint', '#1f1f1f', n=6) for a in (-.4, .4)]; R.tube([(-.42, .8, .02), (.42, .8, .02)], .085, 'paper', '#b9915c', n=16); R.tube([(-.42, .45, .02), (.42, .45, .02)], .05, 'paper', '#c9b98a', n=14); R.solid(0, 0, 0, .9, 1.0, .4, 0, 'metal')
    R.tube([(5.9 + .33 * (1 - i / 80) * math.cos(i * .5), .02 + .0002 * i, 8.0 + .33 * (1 - i / 80) * math.sin(i * .5)) for i in range(38)] + [(6.4, .02, 8.3), (6.8, .02, 8.2), (7.2, .3, 8.0)], .011, 'rubber', '#b8321f', n=5, caps=False)
    ln, _d = pic(16, 16, '#d8c37a')
    for x in (.75, 4.65): R.decal(ln, (x - .05, .0025, 10.2), (x + .05, .0025, 10.2), (x + .05, .0025, 1.0), (x - .05, .0025, 1.0), key='line', tint=(.66, .5, .16))
    for i, c in enumerate((1, 5, 0, 6)): cardoor(R, XO + .75 - .02 * i, .02, 11.15 + i * .2, .05 * (i - 1), CARS[c])
    R.solid(XO + .75, 0, 11.45, 1.05, 1.0, .85, 0, 'metal', True)
    for x, n_ in ((-1.9, 4), (-1.2, 5)): [R.prop('old_tyre', x + (r.random() - .5) * .05, .003 + i * .172, .72, r.random() * 6, tilt=-PI / 2) for i in range(n_)]; R.solid(x, 0, .72, .6, n_ * .172, .6, 0, 'rubber', True)
    R.prop('rusted_wheel_rim_01', -.55, 0, .5, .1, tilt=-.25); R.prop('Barrel_01', 7.0, 0, 1.0, .7, solid='metal', cover=True); R.prop('Barrel_01', 6.35, 0, .85, 2.7, solid='metal', cover=True); R.prop('korean_fire_extinguisher_01', 5.2, 0, .6, 0, solid='metal'); R.prop('metal_trash_can', XO + .4, 0, 7.0, PI / 2, solid='metal', cover=True, s=.8); R.prop('ladder_sectioned_01', XL - .2, 0, 12.2, -PI / 2, tilt=-.09) if False else None
    R.prop('plastic_broom', XO + .12, 0, 4.0, PI / 2); R.prop('power_box_01', .25, 1.7, .33, 0); conduit(R, [(.25, 1.95, .33), (.25, 3.7, .33)], .016)
    for a_, b_ in (((XL, ZB), (XL, .3)), ((XR, ZB), (XL, ZB)), ((sh[0], .3), (XO, .3)), ((XL, .3), (sh[1], .3))): footdirt(R, a_, b_)
    for i, (x, z, w_) in enumerate(((2.6, 5.2, 2.0), (4.9, 8.2, 1.6), (.4, 8.0, 1.8), (2.8, 9.8, 1.5), (-1.2, 5.8, 1.4))): stain(R, blob(256, 256, 20 + i, .72, soft=4), x, z, w_, w_ * .9, i, key=f'oil{i}')
    # ---- the office: forty years of somebody else's insurance
    R.box(-4.9, 0, 2.75, 1.9, .74, .8, 'walnut', '#5a432c', bevel=.01, solid='wood', cover=True); R.box(-4.9, .74, 2.75, 2.0, .035, .88, 'walnut', '#6d5236', bevel=.008); desk_ = .777
    for i, (n_, x, z, y) in enumerate((('CashRegister_01', -4.2, 2.8, PI), ('clipboard', -5.0, 2.55, .3), ('office_notepads', -5.45, 2.6, .8), ('vintage_stapler', -4.75, 2.95, 1.9), ('modified_thermos', -5.7, 2.95, 0))): R.prop(n_, x, desk_, z, y)
    R.prop('modern_arm_chair_01', -4.9, 0, 3.7, PI - .3) if False else R.prop('SchoolChair_01', -4.9, 0, 3.65, PI + .2); cabinet(R, XR + .02, 1.9, PI / 2, 2, '#68736b'); safebox(R, XR + .55, ZO, PI); [dchair(R, x, .75, 0, BLU) for x in (-6.6, -5.95)]; R.prop('wall_clock', -4.0, 2.7, ZO - .0, PI, foot=False)
    wallpic(R, sign(420, 600, '#efe8d5', [('RATES', 'AlfaSlabOne', BLU, .1, .1), ('Dent, small   $60', 'Oswald', '#222222', .26, .06), ('Dent, "small"   $240', 'Oswald', '#222222', .37, .06), ('New color   $250', 'Oswald', '#222222', .48, .06), ('No questions   included', 'Oswald', '#222222', .59, .06), ('Questions   $80 each', 'Oswald', '#222222', .70, .06), ('Farm equipment   ask Sal', 'Oswald', '#222222', .81, .06)], BLU, 5), -5.3, 1.9, ZO, .7, 1.0, PI, size=(220, 314))
    wallpic(R, sign(500, 340, '#23404d', [('EVERY CAR', 'AlfaSlabOne', '#e8d2a0', .3, .2), ('IS A CONVERTIBLE ONCE', 'Oswald', '#e8d2a0', .68, .15)], '#e8d2a0', 4), XR, 2.15, 3.0, .9, .6, PI / 2, size=(200, 136))
    for n_, x, z, q, kk in (('car', 2.7, 6.4, 0, 'car'), ('mouth', 2.7, -2.6, 0, 'street'), ('roller', .15, .85, PI, 'stand'), ('bar', 2.7, 4.2, 0, 'stand'), ('welder', 1.2, 5.6, 1.2, 'stand'), ('door', -3.35, -1.4, 0, 'street'), ('in', -3.4, 1.2, 0, 'stand'), ('clerk', -4.6, 3.45, PI, 'stand'), ('counter', -4.9, 1.9, 0, 'stand'), ('till', -4.2, 3.45, PI, 'till'), ('safe', XR + .55, ZO - 1.0, 0, 'stand'), ('booth', -3.3, 10.0, -PI / 2, 'stand'), ('bench', 6.2, 4.6, PI / 2, 'stand')): R.point(n_, x, 0, z, q, kind=kk)
    return R
