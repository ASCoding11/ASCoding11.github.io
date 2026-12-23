"""A brownstone on West 71st Street: a stoop, a vestibule, a hall with a stair that talks, two parlours, a study with a safe, a pantry with a door to the garden; upstairs somebody asleep.
One of Mr. Hale's directors lives here. What happens in it: js/rooms/home.js. Three floors: the sidewalk (0), the parlour floor (PF) and the bedrooms (UP)."""
from kit import *; from stuff import *; from grand import *; from art import hang, urn, mantelclock; from homes import *
X = 2.72; PF = 1.62; C0 = 3.12; UP = PF + 3.4; C1 = 2.62; H = 4.85; HX = .9; ZA = 6.25; ZB = 10.95; ZE = 15.7; E2 = 2.94
STONE = '#7f5c49'; DARK = '#674838'; WAL = '#4c3020'; WL2 = '#6d4629'; CRM = '#e8e0cc'; IRON = '#17181a'; BR = '#c39a4e'
SN, SZ, ST, SW = 18, 4.3, .25, .84; SX = X - SW / 2; SR = (UP - PF) / SN; SE = SZ + (SN - 1) * ST   # the stairs: steps, where they begin, a tread, how wide
def brown(R, x0, x1, y0, y1, d=.1, tint=STONE, z=0): R.box((x0 + x1) / 2, y0, z - d / 2 + .02, x1 - x0, y1 - y0, d, 'out:plaster', tint, bevel=.012)
def rail(R, a, b, h=.95, y0=0, y1=0, step=.12):   # iron: a rail with spears, from a to b (x, z), its feet at y0 and y1
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / step)); P = lambda t, y: (a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + y, a[1] + (b[1] - a[1]) * t)
    for y in (.1, h - .08): R.tube([P(0, y), P(1, y)], .013, 'out:paint', IRON, n=5)
    for i in range(n + 1): R.tube([P(i / n, .02), P(i / n, h)], .008, 'out:paint', IRON, n=4, caps=False); R.lathe([(.016, 0), (.012, .03), (0, .07)], P(i / n, 0)[0], P(i / n, h)[1], P(i / n, 0)[2], 'out:paint', IRON, 4)
def front(R):
    ds = 1.75; d0, d1 = ds - .56, ds + .56; dh = PF + 2.36; wins = [(-.84, .16), (-2.3, -1.3)]; wy = (PF + .5, PF + 2.62)
    holes = [(X - d1, X - d0, PF, PF + 2.72)] + [(X - b, X - a, *wy, 'win') for a, b in wins]; R.wall((X, .32), (-X, .32), 'paint', '#7f8f86', h=H, th=.32, holes=holes, back=('out:plaster', STONE), jamb=('paint', CRM), solid='stone')
    # the street's side: rusticated below, a belt under the parlour windows, casings, a hood over the door
    for x0, x1 in ((-E2, -2.3), (-1.3, -.84), (.16, d0 - .2), (d1 + .2, E2)): brown(R, x0, x1, 0, H, .06)
    [brown(R, a, b, PF - .1, wy[0], .06) for a, b in wins]; [brown(R, a, b, wy[1], H, .06) for a, b in wins]; brown(R, -E2, d0 - .2, 1.42, 1.62, .14, DARK); brown(R, -E2, E2, H - .3, H - .02, .16, DARK); brown(R, -E2, E2, H - .1, H - .02, .26, STONE)
    for i in range(4): R.box(-.9, .33 * (i + 1), -.045, 4.05, .02, .012, 'out:plaster', '#4a3227', bevel=0)
    for a, b in wins:   # parlour windows: a heavy casing, a sill on two brackets; and the low ones under them, barred
        m = (a + b) / 2; [brown(R, x - .09, x + .09, wy[0], wy[1] + .1, .15, DARK) for x in (a - .09, b + .09)]; brown(R, a - .22, b + .22, wy[1] + .08, wy[1] + .3, .24, DARK); brown(R, a - .16, b + .16, wy[0] - .12, wy[0], .26, DARK); [brown(R, x - .07, x + .07, wy[0] - .3, wy[0] - .12, .18, DARK) for x in (a, b)]
        R.box(m, .3, -.02, 1.0, .85, .04, 'out:paint', '#0e1113', bevel=0); [R.box(m + s * .52, .24, -.05, .1, 1.0, .1, 'out:plaster', DARK, bevel=.01) for s in (-1, 1)]; R.box(m, 1.15, -.06, 1.2, .14, .14, 'out:plaster', DARK, bevel=.01); [R.tube([(m - .42 + i * .14, .3, -.07), (m - .42 + i * .14, 1.15, -.07)], .008, 'out:paint', IRON, n=4, caps=False) for i in range(7)]
    for x in (d0 - .1, d1 + .1): brown(R, x - .1, x + .1, PF, PF + 2.72, .2, DARK); brown(R, x - .12, x + .12, PF, PF + .22, .24, STONE); brown(R, x - .13, x + .13, PF + 2.5, PF + 2.75, .3, STONE)
    brown(R, d0 - .3, d1 + .3, PF + 2.72, PF + 2.86, .42, DARK); brown(R, d0 - .38, d1 + .38, PF + 2.86, PF + 2.94, .52, STONE)
    # the two sashes; the one beside the stoop slides (its catch has been broken since 1987)
    for i, (a, b) in enumerate(wins):
        m = (a + b) / 2; ym = (wy[0] + wy[1]) / 2
        def sash(y0, y1, z, out=True):
            for x in (a + .025, b - .025): R.box(x, y0, z, .05, y1 - y0, .04, 'paint', '#20261f', bevel=.003)
            for y in (y0, y1 - .05): R.box(m, y, z, b - a, .05, .04, 'paint', '#20261f', bevel=.003)
            R.glass((b - .05, y0 + .05, z), (a + .05, y0 + .05, z), (a + .05, y1 - .05, z), (b - .05, y1 - .05, z))
        sash(ym, wy[1], .13)
        R.window((a, wy[0], .02), (b, wy[0], .02), (b, wy[1], .02), (a, wy[1], .02), bars=(1, 2))
        if i: sash(wy[0], ym + .05, .19); R.solid(m, wy[0], .16, b - a, wy[1] - wy[0], .1, 0, 'glass', see=True)
    a, b = wins[0]; m = (a + b) / 2; hh = (wy[1] - wy[0]) / 2 + .05
    with R.frame(m, wy[0], .19), R.part('sash', (0, 0, 0), kind='sash'):
        for x in (-.475, .475): R.box(x, 0, 0, .05, hh, .04, 'paint', '#20261f', bevel=.003)
        for y in (0, hh - .05): R.box(0, y, 0, 1.0, .05, .04, 'paint', '#20261f', bevel=.003)
        R.glass((.45, .05, 0), (-.45, .05, 0), (-.45, hh - .05, 0), (.45, hh - .05, 0)); R.box(0, .02, .03, .16, .03, .02, 'brass', BR, bevel=.004)
    R.solid(m, wy[0], .16, 1.0, wy[1] - wy[0], .1, 0, 'glass', see=True); R.solid(m, PF, .16, 1.0, wy[0] - PF, .32, 0, 'stone')
    # the door: two tall panels, bevelled glass, a brass plate, a number over it
    n0 = len(R.F); door(R, 'street', ds, .16, PI, 1.08, 2.36, 'glazed', '#1d3a30', 'paint', y=PF, side=-1, swing=-1.5, lock='Locked')
    for f in R.F[n0:]:
        if f.N[..., 2].mean() < -.7: f.out = True
    R.box(ds, dh, .16, 1.12, .07, .16, 'paint', '#1d3a30', bevel=.004); R.glass((d1, dh + .07, .16), (d0, dh + .07, .16), (d0, PF + 2.7, .16), (d1, PF + 2.7, .16)); R.window((d0, PF + .9, .02), (d1, PF + .9, .02), (d1, PF + 2.7, .02), (d0, PF + 2.7, .02), bars=(1, 1))
    im = Image.new('RGBA', (300, 120), (0, 0, 0, 0)); ImageDraw.Draw(im).text((150, 60), '863', font=font('PlayfairDisplay', 96), fill='#e2bd62', anchor='mm'); f = R.decal(im, (ds + .28, dh + .1, .14), (ds - .28, dh + .1, .14), (ds - .28, dh + .3, .14), (ds + .28, dh + .3, .14), size=(150, 60)); f.out = True
    R.box(d0 - .1, PF + 1.2, -.13, .07, .16, .02, 'out:brass', BR, bevel=.004); R.lathe([(.016, 0), (.01, .012), (0, .014)], d0 - .1, PF + 1.27, -.142, 'out:enamel', '#f4efe2', 8)
    # the stoop: nine steps, two cheeks with newels, a landing with a mat
    n = 9; r = PF / n; t = .27; L0 = .66; sw = 1.72; cx = ds; R.box(cx, PF - .12, -L0 / 2 + .02, sw + .3, .12, L0 + .06, 'out:plaster', STONE, bevel=.012); R.solid(cx, 0, -L0 / 2 + .1, sw + .3, PF, L0 + .2, 0, 'stone'); R.box(cx, 0, -L0 / 2, sw + .24, PF - .12, L0 - .04, 'out:plaster', DARK, bevel=0)
    for i in range(1, n): h = PF - i * r; z = -L0 - (i - .5) * t; R.box(cx, h - .06, z, sw, .06, t + .04, 'out:plaster', STONE, bevel=.012); R.box(cx, 0, z + .02, sw - .04, h - .06, t, 'out:plaster', DARK, bevel=0, skip='nb'); R.solid(cx, 0, z, sw, h, t, 0, 'stone')
    zf = -L0 - (n - 1) * t
    for s in (-1, 1):
        x = cx + s * (sw / 2 + .09); R.solid(x, 0, (zf - .1) / 2 - .1, .16, PF + .8, -zf - .1, 0, 'stone')
        for i in range(n - 1): h = PF - i * r + .02; z = -L0 - (i + .5) * t; R.box(x, 0, z, .18, h, t + .004, 'out:plaster', STONE, bevel=0)
        R.box(x, 0, -L0 / 2, .18, PF + .02, L0, 'out:plaster', STONE, bevel=.008); R.box(x, 0, zf - .1, .26, .5, .26, 'out:plaster', STONE, bevel=.015); R.lathe([(.04, 0), (.05, .06), (.035, .1), (.035, .8), (.05, .84), (.055, .92), (0, 1.0)], x, .5, zf - .1, 'out:paint', IRON, 8); rail(R, (x, zf - .08), (x, -L0), .85, .5 - .02, PF + .02); rail(R, (x, -L0), (x, -.12), .87, PF, PF)
    R.box(cx, PF, -.36, .8, .012, .45, 'out:rubber', '#2f2a24', bevel=.004); rail(R, (-E2 + .05, -2.35), (.66, -2.35), 1.0); rail(R, (-E2 + .05, -2.35), (-E2 + .05, -.1), 1.0); R.box(-1.12, 0, -2.35, 3.7, .1, .16, 'out:plaster', STONE, bevel=.01); R.solid(-1.12, 0, -2.35, 3.7, 1.1, .1, 0, 'metal')
    for x, col in ((-2.45, '#3c4a44'), (-1.85, '#26282a')): R.lathe([(.2, 0), (.24, .62), (.26, .63), (.26, .67), (.2, .72), (0, .74)], x, 0, -.5, 'out:rubber', col, 14)
    R.prop('potted_plant_04', .3, 0, -.6, 1.0, s=1.0)
def make():
    R = Room('brownstone', at=(-363.94, -2075.24, 0), props=['home', 'food'], h=UP + C1, name=''); R.hole = dict(w=5.7, h=H); R.inside = (np.array([-X + .05, PF + .05, .4]), np.array([X - .05, UP + C1 - .05, ZE - .05])); R.probe = (-.9, PF + 1.6, 3.4)
    front(R); parlour(R); bedrooms(R); return R
def arch(R, x, z, yaw, w, h, y=0): frame(R, x, z, yaw, w, h, th=.14, tint=CRM, arch=.11, y=y)
def slabs(R, y, th, holes):   # a floor to stand on with a gap for the stairs
    x0, x1, z0, z1 = holes; R.solid((-X + x0) / 2, y - th, ZE / 2, x0 + X, th, ZE, 0, 'wood'); R.solid((x0 + X) / 2, y - th, z0 / 2, X - x0, th, z0, 0, 'wood'); R.solid((x0 + X) / 2, y - th, (z1 + ZE) / 2, X - x0, th, ZE - z1, 0, 'wood')
def parlour(R):
    P = PF; W = ('paint', '#7f8f86'); kw = dict(h=C0, th=.06, dado=(.95, 'paint', CRM, CRM), skirt=(.18, CRM), crown=(.16, CRM)); HL = ('paint', '#aea592')
    with R.frame(0, P, 0):
        # ---- walls: the two sides, the partition along the hall with its doorways, the crosswalls
        hd = [(2.9, 3.9, 2.3), (9.0, 9.9, 2.2), (13.2, 14.05, 2.1)]   # hall to parlour, to dining room, to study (z0, z1, height)
        R.wall((-X, .32), (-X, ZA), *W, **kw); R.wall((-X, ZA + .1), (-X, ZB), 'paint', '#633a34', **kw); R.wall((-X, ZB + .1), (-X, ZE), 'paint', '#31473c', **kw)
        R.wall((X, ZE), (X, .32), *HL, **kw)
        for z0, z1, w in ((.32, ZA, W), (ZA + .1, ZB, ('paint', '#633a34')), (ZB + .1, ZE, ('paint', '#31473c'))):
            d = [q for q in hd if z0 < q[0] < z1]; R.wall((HX - .07, z1), (HX - .07, z0), *w, h=C0, th=.07, holes=[(z1 - b, z1 - a, 0, h, 'nojamb') for a, b, h in d], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown'])
        R.wall((HX + .07, .32), (HX + .07, ZE), *HL, h=C0, th=.07, holes=[(a - .32, b - .32, 0, h, 'nojamb') for a, b, h in hd], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown'])
        for a, b, h in hd: arch(R, HX, (a + b) / 2, PI / 2, b - a, h)
        for z0, z1, g in ((.32, ZA, [(2.45, 3.95)]), (ZA + .1, ZB, [(1.35, 3.15)]), (ZB + .1, ZE, [(0, 2.5)])):   # (the gaps: chimneypiece, sideboard, books)
            wains(R, (-X, z0), (-X, z1), g); wains(R, (HX - .07, z1), (HX - .07, z0), [(z1 - b, z1 - a) for a, b, h in hd if z0 < a < z1])
        wains(R, (HX + .07, 1.65), (HX + .07, 11.1), [(a - 1.65, b - 1.65) for a, b, h in hd[:2]]); wains(R, (X, SZ - .1), (X, 1.65))
        c = -.94; w = 2.0; WD = X + HX - .07   # wide pocket doors between the parlours, a doorway to the study
        R.wall((-X, ZA), (HX - .07, ZA), *W, h=C0, th=.05, holes=[(X + c - w / 2, X + c + w / 2, 0, 2.45, 'nojamb')], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown']); R.wall((HX - .07, ZA + .1), (-X, ZA + .1), 'paint', '#633a34', h=C0, th=.05, holes=[(HX - .07 - c - w / 2, HX - .07 - c + w / 2, 0, 2.45, 'nojamb')], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown']); arch(R, c, ZA + .05, 0, w, 2.45)
        for s in (-1, 1): R.box(c + s * (w / 2 - .12), .01, ZA + .05, .3, 2.42, .045, 'walnut', WL2, bevel=.004)
        q = -.2; R.wall((-X, ZB), (HX - .07, ZB), 'paint', '#633a34', h=C0, th=.05, holes=[(X + q - .45, X + q + .45, 0, 2.15, 'nojamb')], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown']); R.wall((HX - .07, ZB + .1), (-X, ZB + .1), 'paint', '#31473c', h=C0, th=.05, holes=[(HX - .07 - q - .45, HX - .07 - q + .45, 0, 2.15, 'nojamb')], dado=kw['dado'], skirt=kw['skirt'], crown=kw['crown']); arch(R, q, ZB + .05, 0, .9, 2.15); door(R, 'study', q, ZB + .05, 0, .88, 2.12, 'panel', WAL, 'walnut', side=1, swing=1.5, lock='Locked. A study usually is')
        R.wall((-X, ZE), (HX - .07, ZE), 'paint', '#31473c', **kw); gd = 1.8; R.wall((HX + .07, ZE), (X, ZE), *HL, h=C0, th=.2, holes=[(gd - .45 - HX - .07, gd + .45 - HX - .07, 0, 2.2)], skirt=kw['skirt'], jamb=('paint', CRM)); door(R, 'garden', gd, ZE + .1, PI, .88, 2.16, 'glazed', '#1d3a30', 'paint', side=1, swing=1.4, lock='Bolted from the inside'); R.box(gd, 0, ZE + .6, 1.8, 2.8, .05, 'paint', '#0b1016', bevel=0)
        # ---- floors and ceilings
        fl = [(-X, .02), (X, .02), (X, ZE + .2), (-X, ZE + .2)]; R.poly(fl, 0, 'herring', '#9a6a3f'); R.poly([(HX + .07, .32), (X, .32), (X, 1.6), (HX + .07, 1.6)], .004, 'check', '#e2dccb'); R.poly([(HX + .07, 11.1), (X, 11.1), (X, ZE), (HX + .07, ZE)], .004, 'check', '#cfd3c4')
        from shapely.geometry import box as sb; hole = sb(X - SW - .06, SZ + .55, X, SE); R.poly([(-X, .32), (X, .32), (X, ZE), (-X, ZE)], C0, 'plaster', '#efe8d8', up=False, cut=hole)
        for x, z, r in ((-.94, 3.3, .62), (-.94, 8.6, .55), (-.94, 13.3, .4)): [R.lathe([(r * k, 0), (r * k * .96, -.035 - .01 * i), (r * k * .86, -.012)], x, C0, z, 'plaster', '#efe8d8', 28) for i, k in enumerate((1, .66, .34))]
        # ---- the vestibule: patterned tile, a second door with old glass, umbrellas, a bowl for keys
        R.wall((HX + .07, 1.55), (X, 1.55), *HL, h=C0, th=.05, holes=[(.35, 1.27, 0, 2.2, 'nojamb')], skirt=kw['skirt'], crown=kw['crown']); R.wall((X, 1.65), (HX + .07, 1.65), *HL, h=C0, th=.05, holes=[(X - HX - .07 - 1.27, X - HX - .07 - .35, 0, 2.2, 'nojamb')], skirt=kw['skirt'], crown=kw['crown']); arch(R, HX + .88, 1.6, 0, .92, 2.2); door(R, 'inner', HX + .88, 1.6, 0, .9, 2.16, 'glazed', WL2, 'walnut', side=-1, swing=-1.45)
        R.lathe([(.12, 0), (.13, .02), (.12, .5), (.14, .52)], X - .2, 0, .62, 'brass', BR, 14); [R.tube([(X - .2 + math.cos(a) * .04, .1, .62 + math.sin(a) * .04), (X - .2 + math.cos(a) * .1, .85, .62 + math.sin(a) * .1), (X - .22 + math.cos(a) * .12, .93, .62 + math.sin(a) * .1)], .014, 'paint', col, n=5) for a, col in ((0, '#1c2a3a'), (2, '#5a2420'), (4, '#23231f'))]
        # ---- the hall: a runner, a console under a mirror, coats; and the stairs
        rug(R, 1.38, 3.2, .7, 2.6, '#5a2a2c'); R.box(X - .17, .78, 2.9, .3, .04, 1.0, 'marble', '#d8d0c0', bevel=.008); [R.tube([(X - .28, .78, 2.9 + s * .42), (X - .22, .4, 2.9 + s * .44), (X - .28, 0, 2.9 + s * .42)], .018, 'brass', BR, n=7) for s in (-1, 1)]; R.solid(X - .17, 0, 2.9, .3, .85, 1.0, 0, 'wood'); wallmirror(R, X, 1.12, 2.9, -PI / 2, .8, 1.15); shade(R, X - .17, .82, 3.24, .12, .18, 1.6, foot=.26); R.lathe([(0, .01), (.07, .012), (.11, .05), (.115, .05), (.07, 0)], X - .17, .82, 2.68, 'enamel', '#2b4f86', 16); [R.lathe([(.012, 0), (.014, .004), (0, .005)], X - .17 + a, .835, 2.68 + b, 'brass', BR, 8) for a, b in ((.02, .02), (-.03, 0), (0, -.03))]
        for i in range(SN):
            z = SZ + (i + .5) * ST; y = (i + 1) * SR
            if i < SN - 1: R.box(SX, y - .04, z - .015, SW, .04, ST + .03, 'walnut', WL2, bevel=.006); R.box(SX, y - SR, z - ST / 2 + .012, SW, SR - .04, .02, 'paint', CRM, bevel=0); R.box(SX, y, z - .015, .56, .01, ST + .03, 'rug', '#5a2a2c', bevel=0); R.box(SX, y - SR + .01, z - ST / 2 - .002, .56, SR - .04, .012, 'rug', '#5a2a2c', bevel=0); R.tube([(SX - .3, y - SR + .02, z - ST / 2 - .014), (SX + .3, y - SR + .02, z - ST / 2 - .014)], .006, 'brass', BR, n=5); R.solid(SX, max(0, y - .5), z, SW, min(y, .5), ST, 0, 'wood')
            if i < SN - 1: x = X - SW - .02; R.box(x, 0, z, .05, y - .02, ST + .002, 'paint', CRM, bevel=0); [R.lathe([(.018, 0), (.012, .1), (.02, .3), (.012, .6), (.016, .86)], x, y, z + o, 'paint', CRM, 6) for o in (-.07, .055)]
        x = X - SW - .02; R.tube([(x, SR + .92, SZ + .1), (x, UP - P + .84, SE)], .032, 'walnut', WAL, n=8); R.lathe([(.07, 0), (.075, .12), (.05, .2), (.055, .9), (.08, .95), (.08, 1.02), (.05, 1.06), (.075, 1.13), (0, 1.2)], x, 0, SZ - .02, 'walnut', WAL, 12); R.solid(x, 0, (SZ + SE) / 2 + .1, .07, 3.2, SE - SZ - .3, 0, 'wood'); R.solid(x, 0, SZ, .14, 1.15, .14, 0, 'wood')
        [hang(R, k, HX + .07, 1.75, z, .5, .62, PI / 2, i + 3, 'thin', px=100, label=False) for i, (k, z) in enumerate((('sea', 4.7), ('wood', 5.5), ('fields', 6.3), ('city', 7.1), ('still', 7.9)))]
        # ---- the front parlour: a chimneypiece, sofas nobody sits on, a piano nobody plays
        mantel(R, -X, 3.2, PI / 2); hang(R, 'sea', -X, 1.95, 3.2, 1.2, .85, PI / 2, 11, 'gilt', label=False, light=0); curtains(R, -.34, .32, 1.0, .04, 2.75, '#6b2a2a'); curtains(R, -1.8, .32, 1.0, .04, 2.75, '#6b2a2a'); rug(R, -.95, 3.2, 2.3, 3.0, '#5b2f2a')
        with R.frame(-X + .16, 1.14, 3.2, PI / 2): mantelclock(R)
        [urn(R, -X + .17, 1.14, 3.2 + s * .62, .55, kind=i) for i, s in enumerate((-1, 1))]
        R.prop('Sofa_01', -.95, 0, 5.6, PI, s=.92, solid='wood', cover=True); R.prop('ArmChair_01', -2.0, 0, 1.5, .7, solid='wood', cover=True); R.prop('ArmChair_01', .15, 0, 1.55, -.5, solid='wood', cover=True); table(R, -.95, 4.1, 0, 1.15, .6, .44, 'walnut', WL2, 'walnut', WAL, .035); R.solid(-.95, 0, 4.1, 1.15, .46, .6, 0, 'wood'); R.prop('tea_set_01', -.95, .445, 4.1, .5); books(R, -1.32, .445, 4.0, .3, .16, 5, .2); R.prop('side_table_01', .5, 0, 5.75, 0, solid='wood'); shade(R, .5, .56, 5.75, E=3.2); R.prop('side_table_01', -2.42, 0, 5.75, 0, solid='wood'); shade(R, -2.42, .56, 5.75, E=3.2); R.prop('potted_plant_01', -2.4, 0, .75, .4)
        chandelier(R, -.94, C0, 3.3, .75, .42, 7, 4.5)
        # ---- the dining room: a long table laid for eight, silver on the sideboard
        rug(R, -.94, 8.6, 2.5, 3.4, '#26364a'); table(R, -.94, 8.6, PI / 2, 2.5, 1.05, .75, 'walnut', WL2, 'walnut', WAL, .035); R.solid(-.94, 0, 8.6, 1.05, .78, 2.5, 0, 'wood', cover=True); [R.prop('dining_chair_02', -.94 + s * .78, 0, 8.6 + o + .04 * s, PI / 2 * -s + .06 * o, solid='wood') for s in (-1, 1) for o in (-.8, 0, .8)]
        for s in (-1, 1):
            for o in (-.8, 0, .8): plate(R, -.94 + s * .36, .752, 8.6 + o, .13); plate(R, -.94 + s * .36, .764, 8.6 + o, .09, '#dfe6e6'); [R.box(-.94 + s * .36, .753, 8.6 + o + k * .17, .19, .004, .016, 'chrome', None, bevel=0) for k in (-1, 1)]; R.lathe([(.03, 0), (.004, .006), (.004, .09), (.03, .12), (.034, .17), (.03, .19)], -.94 + s * .2, .752, 8.6 + o + .2, 'paint', '#dfe9ea', 10)
        [(R.lathe([(.05, 0), (.05, .01), (.012, .03), (.014, .2), (.03, .22)], -.94, .752, 8.6 + o, 'chrome', None, 10), R.cyl(-.94, .97, 8.6 + o, .011, .2, 'plastic', '#f4ecd8', n=8)) for o in (-.35, .35)]
        sb_ = (-X + .24, 8.6); R.box(sb_[0], .08, sb_[1], .46, .84, 1.7, 'walnut', WAL, bevel=.01); R.box(sb_[0], .92, sb_[1], .5, .035, 1.8, 'marble', '#3a3734', bevel=.008); [R.box(sb_[0] + .236, .16, sb_[1] + o, .012, .68, .5, 'walnut', WL2, bevel=.01) for o in (-.55, 0, .55)]; R.solid(sb_[0], 0, sb_[1], .46, .95, 1.7, 0, 'wood', cover=True); hang(R, 'still', -X, 1.95, 8.6, 1.3, .9, PI / 2, 21, 'gilt', label=False)
        with R.frame(sb_[0], .957, sb_[1]), R.part('loot.silver', (0, 0, 0), kind='thing'):
            for z, s_ in ((-.5, 1.0), (.05, .8)): R.lathe([(.07, 0), (.075, .015), (.03, .03), (.1, .09), (.12, .16), (.08, .22), (.05, .235), (.02, .26), (0, .275)], 0, 0, z, 'chrome', None, 18); R.tube([(0, .12, z + .1), (0, .17, z + .19), (0, .23, z + .22)], .012, 'chrome', None, n=7); R.tube([(0, .2, z - .09), (0, .2, z - .17), (0, .09, z - .16), (0, .07, z - .09)], .009, 'chrome', None, n=6)
            R.lathe([(.0, .012), (.2, .012), (.24, .025), (.24, .02), (.2, .004), (0, .004)], 0, 0, .55, 'chrome', None, 26); [R.lathe([(.045, 0), (.045, .01), (.012, .03), (.013, .22), (.03, .25)], .08, 0, z, 'chrome', None, 10) for z in (-.24, .3)]
        chandelier(R, -.94, C0, 8.6, .85, .38, 6, 4); R.prop('painted_wooden_cabinet', .5, 0, 7.35, -PI / 2, s=.85, solid='wood')
        # ---- the study: books, a desk, the safe behind the Admiral
        bookwall(R, -X, 12.35, PI / 2, 2.4); rug(R, -.9, 13.4, 2.2, 2.6, '#5a2420'); dz = 13.9
        R.box(-.9, .74, dz, 1.6, .05, .8, 'walnut', WL2, bevel=.012); R.box(-.9, .79, dz, 1.3, .004, .55, 'leather', '#26402f', bevel=0); [R.box(-.9 + s * .56, 0, dz, .42, .74, .7, 'walnut', WAL, bevel=.01) for s in (-1, 1)]; R.solid(-.9, 0, dz, 1.6, .8, .8, 0, 'wood', cover=True); desk_lamp(R, -1.5, .79, dz + .1, 3.0); R.prop('dining_chair_02', -.75, 0, dz + .82, PI + .25, solid='wood')
        with R.frame(-.85, .796, dz - .02), R.part('loot.laptop', (0, 0, 0), kind='thing'): R.prop('classic_laptop', 0, 0, 0, PI, s=.72)
        R.box(-.45, .796, dz + .12, .3, .03, .22, 'paper', '#efe6cf', yaw=.2, bevel=0); R.prop('ArmChair_01', .2, 0, 11.75, -.9, solid='wood', cover=True); hang(R, 'veil', -X, 1.75, 14.6, .7, .9, PI / 2, 8, 'black', label=False)
        sx = -.9   # the wall safe: a niche in the back wall, a portrait on hinges over it
        with R.frame(sx, 1.32, ZE - .02, PI):
            R.box(0, 0, -.13, .56, .5, .012, 'paint', '#1a1d20', bevel=0); [R.box(s * .285, -.02, -.05, .03, .54, .18, 'steel', '#5b6266', bevel=.003) for s in (-1, 1)]; [R.box(0, y, -.05, .6, .03, .18, 'steel', '#5b6266', bevel=.003) for y in (-.03, .5)]
            with R.frame(0, 0, -.06), R.part('cash', (0, 0, 0), kind='thing'): [R.box(-.15 + (i % 3) * .15, .0 + (i // 3) * .055, 0, .14, .05, .07, 'paper', '#7d9a78', bevel=.004) for i in range(9)]; R.box(.12, .165, 0, .2, .07, .1, 'velvet', '#1c2a4a', bevel=.01)
            with R.frame(-.27, 0, .03), R.part('safe', (0, 0, 0), kind='door', w=.54, h=.5, side=-1, swing=-1.7, auto=False, lock=True): R.box(.27, .004, 0, .54, .49, .06, 'steel', '#7d868a', bevel=.008); R.box(.27, .03, .032, .46, .43, .006, 'paint', '#3a4246', bevel=.004); R.tube([(.44, .16, .035), (.44, .16, .07), (.44, .3, .07), (.44, .3, .035)], .011, 'chrome', n=7)
            with R.frame(-.06, .26, .07), R.part('dial', (0, 0, 0), kind='dial'):
                with R.upright(0, True): R.cyl(0, 0, 0, .062, .018, 'chrome', None, n=24); R.cyl(0, .018, 0, .03, .02, 'paint', '#15181a', n=16)
        with R.frame(sx + .42, 1.12, ZE - .1), R.part('portrait', (0, 0, 0), kind='door', w=.84, h=.96, side=1, swing=1.9, auto=False, lock=True):
            with R.frame(-.42, .0, 0, PI):
                R.box(0, 0, 0, .84, .96, .04, 'walnut', WAL, bevel=.01); im, d = pic(420, 500, '#2a2f2c'); admiral(im, d); f = R.decal(im, (-.34, .07, .024), (.34, .07, .024), (.34, .89, .024), (-.34, .89, .024), size=(210, 250)); [R.box(*q, 'brass', BR, bevel=.01) for q in ((0, .02, .02, .82, .055, .03), (0, .885, .02, .82, .055, .03), (-.385, .02, .02, .055, .92, .03), (.385, .02, .02, .055, .92, .03))]
        pendant(R, -.94, C0, 12.6, .8, .2, '#26402f', 9.0)
        wx = -2.02; R.quad((wx - .42, .95, ZE - .012), (wx + .42, .95, ZE - .012), (wx + .42, 2.45, ZE - .012), (wx - .42, 2.45, ZE - .012), 'paint', '#9fb4c4', glow=.25).nolight = True; R.window((wx - .42, .95, ZE - .03), (wx + .42, .95, ZE - .03), (wx + .42, 2.45, ZE - .03), (wx - .42, 2.45, ZE - .03), sky=.8)   # to the gardens, a blind down
        [R.box(wx + s * .47, .85, ZE - .03, .1, 1.7, .06, 'paint', CRM, bevel=.008) for s in (-1, 1)]; [R.box(wx, y, ZE - .03, 1.04, .1, .07, 'paint', CRM, bevel=.008) for y in (.85, 2.45)]; [R.box(wx, y, ZE - .02, .84, .03, .03, 'paint', CRM, bevel=0) for y in (1.7,)]
        # what is left on at night: the hall lantern, the desk lamp, a light over the silver, a lamp in the parlour
        R.spot((-1.45, 1.12, dz + .12), (0, -1, .1), 3.2, '#ffd9a0', 130, .8, r=.08, group='B'); R.spot((-1.45, 1.3, dz + .12), (0, 1, 0), .8, '#a8e0b0', 150, .8, r=.08, group='B'); R.spot((-X + .3, 2.55, 8.6), (.15, -1, 0), 3.0, '#ffdca6', 110, .8, r=.1, group='B'); R.tube([(-X + .02, 2.5, 8.6), (-X + .22, 2.62, 8.6)], .008, 'brass', BR, n=5); R.box(-X + .24, 2.58, 8.6, .07, .05, .5, 'brass', BR, bevel=.01); R.spot((.5, .95, 5.75), (0, -1, 0), 1.6, '#ffdca6', 150, .8, r=.1, group='B'); R.spot((.5, 1.0, 5.75), (0, 1, 0), 1.3, '#ffdca6', 120, .8, r=.1, group='B'); R.spot((1.55, C0 - .14, 14.0), (0, -1, 0), 1.2, '#ffe2b4', 100, .8, r=.1, group='B')
        # ---- the pantry at the end of the hall: a sink, a stove, tomorrow's cake
        for z, w in ((12.1, 1.0), (13.9, 1.6)): R.box(X - .3, 0, z, .58, .88, w, 'paint', '#5f7466', bevel=.006); [R.box(X - .6, .1, z + o * w / 4, .012, .7, w / 2 - .06, 'paint', '#6c8374', bevel=.008) for o in (-1, 1)]; R.box(X - .3, .88, z, .62, .04, w + .02, 'marble', '#d8d0c0', bevel=.006); R.solid(X - .3, 0, z, .6, .92, w, 0, 'wood', cover=True)
        R.prop('electric_stove', X - .33, 0, 12.85, -PI / 2, solid='metal'); R.prop('brass_pot_01', X - .3, .93, 12.75, .3); R.prop('vintage_electric_kettle', X - .3, .92, 11.9, 1.2); R.prop('strawberry_chocolate_cake', X - .32, .92, 14.3, .5); R.prop('wooden_cutting_board', X - .3, .92, 13.6, .3); [R.prop('lemon', X - .3 + a, .95, 13.6 + b, a * 9) for a, b in ((0, 0), (.08, .05))]; R.prop('jug_01', X - .2, .92, 12.4, 0)
        for y in (1.5, 1.9): R.box(X - .15, y, 13.0, .28, .03, 2.8, 'walnut', WL2, bevel=.004); [R.prop(n, X - .15, y + .03, 11.9 + i * .42, i) for i, n in enumerate(('jug_01', 'wooden_bowl_02', 'pot_enamel_01', 'brass_pot_01', 'long_life_food', 'wooden_bowl_02'))] if y < 1.7 else [plate(R, X - .15, y + .035 + k * .012, 12.0 + i * .5, .12, '#dfe6e6') for i in range(5) for k in range(4)]
        for z in (12.6, 14.6): R.lathe([(.16, 0), (.16, -.03), (.12, -.09), (0, -.11)], 1.55, C0, z, 'paint', '#fff2d6', 16, glow=1.3); R.spot((1.55, C0 - .14, z), (0, -1, 0), 9, '#ffe2b4', 85, .8, r=.12)
        # ---- the hall's lantern burns all night (group B too)
        for g in 'AB': R.spot((1.55, C0 - .95, 3.2), (0, -1, 0), 7 if g == 'A' else 2.6, '#ffd9a0', 150, .8, r=.1, group=g); R.spot((1.55, C0 - .7, 3.2), (0, 1, 0), 3 if g == 'A' else 1, '#ffd9a0', 140, .8, r=.1, group=g)
        R.tube([(1.55, C0, 3.2), (1.55, C0 - .5, 3.2)], .008, 'brass', BR, n=6); R.lathe([(.05, .42), (.13, .36), (.14, .06), (.08, 0)], 1.55, C0 - .92, 3.2, 'paper', '#fff0cf', 8, glow=1.0); [R.lathe([(.145, y), (.15, y + .02), (.145, y + .03)], 1.55, C0 - .92, 3.2, 'brass', BR, 16) for y in (.05, .34)]
        for n, x, z, yw in (('hall', 1.4, 2.4, 0), ('parlour', -.6, 2.4, PI), ('dining', .35, 9.45, -PI / 2), ('silver', -X + .85, 8.6, -PI / 2), ('laptop', -.9, 13.2, 0), ('safe', -.9, 15.05, 0), ('studydoor', q, 10.3, 0), ('pantry', 1.6, 13.4, 0), ('garden', gd, ZE - .55, 0), ('foot', SX, SZ - .45, 0), ('window', -.34, 1.0, 0), ('home', 1.75, .85, 0), ('sofa', -.95, 4.95, PI)): R.point(n, x, 0, z, yw, kind='stand')
    R.solid(0, PF - .3, ZE / 2 + .2, 2 * X + .1, .3, ZE + .4, 0, 'wood'); R.solid(0, 0, .5, 2 * X, PF - .3, .3, 0, 'stone')
    R.point('outside', 1.75, 0, -3.6, 0, kind='stand'); R.point('step', 1.75, PF, -.5, 0, kind='stand'); R.point('ledge', 1.05, PF, -.42, -.6, kind='stand')
def admiral(im, d):   # somebody's great-grandfather, who was never at sea
    d.rectangle([0, 0, 420, 500], fill='#2f352f'); d.ellipse([-60, 330, 480, 760], fill='#1b2436'); d.polygon([(210, 330), (150, 420), (210, 500), (270, 420)], fill='#e6dfcc'); d.ellipse([135, 110, 285, 330], fill='#c08a68'); d.pieslice([120, 80, 300, 260], 180, 360, fill='#d9d4c8'); d.ellipse([120, 190, 160, 300], fill='#d9d4c8'); d.ellipse([260, 190, 300, 300], fill='#d9d4c8')
    for x in (180, 240): d.ellipse([x - 9, 205, x + 9, 217], fill='#241a14'); d.line([(x - 16, 192), (x + 16, 188 if x > 200 else 196)], fill='#cfc8ba', width=6)
    d.polygon([(210, 215), (196, 262), (222, 262)], fill='#a87252'); d.line([(182, 288), (240, 286)], fill='#7a3f33', width=6); [d.ellipse([70 + i * 26, 410, 90 + i * 26, 430], fill='#c39a4e') for i in range(3)]; d.rectangle([0, 0, 420, 500], outline='#171a17', width=8)
def cat(R, x, z):   # the Admiral's cat: asleep on the runner at the head of the stairs, or sitting up and looking at you
    F, B, W = '#c7793a', '#a65c28', '#efe2cc'; blob = lambda x, y, z, r, h, t, k=1.0, n=14: R.lathe([(0, -h), (r * .6 * k, -h * .8), (r * .95 * k, -h * .35), (r, 0), (r * .92, h * .4), (r * .6, h * .8), (0, h)], x, y, z, 'wool', t, n)
    def head(x, y, z, yaw, up):
        with R.frame(x, y, z, yaw):
            blob(0, 0, 0, .058, .05, F); blob(0, -.014, .043, .026, .02, W, n=8)
            for s in (-1, 1):
                R.lathe([(.02, 0), (.014, .024), (.002, .05)], s * .034, .034, 0, 'wool', B, 6)
                if up: R.box(s * .023, .004, .05, .014, .013, .008, 'enamel', '#9fc04a', bevel=.003)
                else: R.box(s * .024, .004, .052, .017, .003, .004, 'paint', '#4a2a16', bevel=0)
    with R.frame(x, .024, z, .6), R.part('cat', (0, 0, 0), kind='thing'):
        blob(0, .075, 0, .155, .075, F); blob(.03, .1, -.03, .12, .07, B); R.tube([(.15 * math.cos(a), .035, .15 * math.sin(a)) for a in [i * .28 - .6 for i in range(12)]], .024, 'wool', B, n=8); head(-.03, .085, .13, .5, False)
    with R.frame(x, .024, z, .6), R.part('catup', (0, 0, 0), kind='thing'):
        R.lathe([(0, 0), (.1, .01), (.115, .07), (.095, .15), (.065, .23), (.05, .28), (0, .3)], 0, 0, 0, 'wool', F, 14); blob(0, .15, .055, .045, .085, W, n=10); [R.cyl(s * .035, 0, .085, .018, .15, 'wool', F, n=8) or blob(s * .035, .012, .1, .024, .014, W, n=8) for s in (-1, 1)]; R.tube([(.0, .03, -.1), (.1, .025, -.13), (.17, .025, -.05), (.17, .03, .06)], .022, 'wool', B, n=8); head(0, .32, .02, 0, True)
def bedrooms(R):
    ZM = 6.3; ZT = 10.0; W = ('paint', '#a8b3b0'); HL = ('paint', '#aea592'); kw = dict(h=C1, th=.06, skirt=(.16, CRM), crown=(.12, CRM)); L0 = X - SW - .06
    with R.frame(0, UP, 0):
        d1 = (2.6, 3.45); d2 = (8.6, 9.45)
        R.wall((-X, .32), (-X, ZM), *W, **kw); R.wall((-X, ZM + .1), (-X, ZT), 'paint', '#c9b7a0', **kw); R.wall((X, ZT), (X, .32), *HL, **kw); R.wall((HX - .07, .32), (-X, .32), *W, **kw); R.wall((X, .32), (HX + .07, .32), *HL, **kw)
        for z0, z1, w, d in ((.32, ZM, W, d1), (ZM + .1, ZT, ('paint', '#c9b7a0'), d2)): R.wall((HX - .07, z1), (HX - .07, z0), *w, h=C1, th=.07, holes=[(z1 - d[1], z1 - d[0], 0, 2.1, 'nojamb')], skirt=kw['skirt'], crown=kw['crown'])
        R.wall((HX + .07, .32), (HX + .07, ZT), *HL, h=C1, th=.07, holes=[(a - .32, b - .32, 0, 2.1, 'nojamb') for a, b in (d1, d2)], skirt=kw['skirt'], crown=kw['crown']); R.wall((-X, ZM), (HX - .07, ZM), *W, **kw); R.wall((HX - .07, ZM + .1), (-X, ZM + .1), 'paint', '#c9b7a0', **kw); R.wall((-X, ZT), (HX - .07, ZT), 'paint', '#c9b7a0', **kw); R.wall((HX + .07, ZT), (X, ZT), *HL, **kw)
        for n, d in (('bedroom', d1), ('dressing', d2)): arch(R, HX, sum(d) / 2, PI / 2, .85, 2.1); door(R, n, HX, sum(d) / 2, -PI / 2, .83, 2.07, 'panel', CRM, 'paint', side=1, swing=1.45)
        door(R, 'cat', 1.75, ZT - .02, PI, .8, 2.05, 'panel', CRM, 'paint', both=False, lock="The cat's room. You wouldn't dare"); frame(R, 1.75, ZT - .03, PI, .8, 2.05, .05, CRM)
        from shapely.geometry import box as sb; R.poly([(-X, .32), (X, .32), (X, ZT), (-X, ZT)], 0, 'planks', '#8a5f3c', cut=sb(L0, SZ + .55, X, SE)); R.poly([(-X, .32), (X, .32), (X, ZT), (-X, ZT)], C1, 'plaster', '#efe8d8', up=False)
        zs = SZ + .55; [R.box(x, C0 - UP + PF, (zs + SE) / 2, .05, UP - PF - C0 + .005, SE - zs, 'paint', CRM, bevel=0) for x in (L0, X - .005)]; R.box((L0 + X) / 2, C0 - UP + PF, zs, X - L0 + .05, UP - PF - C0 + .005, .05, 'paint', CRM, bevel=0)   # (the edge of the floor)
        # the well: a balustrade along it and across its head
        [R.lathe([(.018, 0), (.012, .1), (.02, .3), (.012, .6), (.016, .86)], L0, 0, zs + i * .13, 'paint', CRM, 6) for i in range(int((SE - zs) / .13) + 1)]; [R.lathe([(.018, 0), (.012, .1), (.02, .3), (.012, .6), (.016, .86)], L0 + i * .13, 0, zs, 'paint', CRM, 6) for i in range(8)]; R.tube([(L0, .88, SE + .02), (L0, .88, zs), (X, .88, zs)], .03, 'walnut', WAL, n=8); R.solid(L0, 0, (zs + SE) / 2, .07, 1.0, SE - zs, 0, 'wood', see=True); R.solid((L0 + X) / 2, 0, zs, X - L0, 1.0, .07, 0, 'wood', see=True)
        R.lathe([(.06, 0), (.06, .95), (.08, 1.0), (0, 1.1)], L0, 0, SE + .04, 'walnut', WAL, 10); rug(R, 1.36, 3.6, .66, 5.4, '#5a2a2c'); hang(R, 'veil', X, 1.6, 2.2, .7, .9, -PI / 2, 5, 'thin', label=False)
        # ---- the bedroom: curtains drawn, a big bed, somebody in it
        for x in (-.34, -1.8): R.quad((x + .5, .6, .335), (x - .5, .6, .335), (x - .5, 2.2, .335), (x + .5, 2.2, .335), 'paint', '#9fb4c4', glow=.25).nolight = True; R.window((x - .5, .6, .35), (x + .5, .6, .35), (x + .5, 2.2, .35), (x - .5, 2.2, .35), sky=.35); curtains(R, x, .33, .62, .04, 2.3, '#3c4f63', 11)
        bx, bz = -1.55, 4.0
        with R.frame(bx, 0, bz, PI / 2):   # its head to the wall at -x
            R.box(0, .12, .1, 1.75, .2, 2.05, 'walnut', WAL, bevel=.02); R.box(0, .32, .1, 1.7, .22, 2.0, 'wool', '#ece6d8', bevel=.06); R.box(0, .0, -.98, 1.85, 1.25, .08, 'velvet', '#3c4f63', bevel=.03); [R.box(s * .43, .53, -.68, .7, .14, .42, 'wool', '#f4efe4', yaw=.04 * s, bevel=.07) for s in (-1, 1)]; R.box(0, .5, .38, 1.84, .1, 1.5, 'wool', '#7f93a5', bevel=.05); R.box(0, .575, -.32, 1.84, .05, .22, 'wool', '#ece6d8', bevel=.025); R.solid(0, 0, .1, 1.8, .6, 2.1, 0, 'cloth', cover=True)
        with R.frame(bx, .54, bz + .43, PI / 2), R.part('asleep', (0, 0, 0), kind='thing'):
            R.box(0, 0, -.02, .5, .27, .62, 'wool', '#7f93a5', bevel=.11); R.box(-.03, 0, .5, .4, .2, .7, 'wool', '#7f93a5', bevel=.09); R.box(.05, 0, .95, .3, .22, .24, 'wool', '#7f93a5', bevel=.09); R.box(0, .04, -.36, .58, .2, .14, 'wool', '#ece6d8', bevel=.06)
        cat(R, 1.36, 7.7)
        [R.prop('painted_wooden_nightstand', -X + .28, 0, bz + s * 1.25, PI / 2, solid='wood') for s in (-1, 1)]; shade(R, -X + .28, .56, bz - 1.25, .12, .17, 1.4, foot=.24); shade(R, -X + .28, .56, bz + 1.25, .12, .17, 1.1, g='B', foot=.24); R.spot((-X + .2, 1.1, 8.66), (.2, -1, 0), 1.6, '#ffdca6', 150, .8, r=.1, group='B'); rug(R, -.4, 4.0, 1.4, 2.6, '#3c4f63'); R.prop('vintage_wooden_drawer_01', .5, 0, 5.4, -PI / 2, solid='wood'); hang(R, 'night', -X, 1.75, 4.0, 1.1, .7, PI / 2, 9, 'thin', label=False); R.prop('ArmChair_01', .1, 0, 1.1, -.5, solid='wood')
        # ---- the dressing room: a table with a mirror and the box one came for
        tz = 8.2; R.box(-X + .27, .74, tz, .5, .04, 1.2, 'walnut', WL2, bevel=.01); [R.box(-X + .27, 0, tz + s * .48, .46, .74, .24, 'walnut', WAL, bevel=.01) for s in (-1, 1)]; R.solid(-X + .27, 0, tz, .5, .8, 1.2, 0, 'wood'); wallmirror(R, -X, .95, tz, PI / 2, .7, .9); shade(R, -X + .2, .78, tz + .46, .1, .15, 1.6, foot=.2); R.prop('SchoolChair_01', -X + .85, 0, tz + .1, -PI / 2)
        with R.frame(-X + .3, .78, tz - .2), R.part('loot.jewels', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .2, .1, .3, 'velvet', '#5a2a2c', bevel=.012); R.box(-.1, .1, 0, .015, .2, .3, 'velvet', '#5a2a2c', bevel=.006); [R.lathe([(.012, 0), (.014, .008), (.008, .014)], -.04 + (i % 3) * .045, .1, -.1 + (i // 3) * .07, 'brass', '#e2bd62', 10) for i in range(9)]; R.tube([(.04 * math.cos(a) + .02, .106, .09 * math.sin(a)) for a in [i * PI / 8 for i in range(17)]], .006, 'enamel', '#f6f1e6', n=5)
        for i in range(13): x = -2.05 + i * .165 + (.12 if i > 7 else 0); garment(R, x, 1.93, ZT - .28, PI / 2 + .1 * (i % 3 - 1), (1.05, .8, 1.2, .72)[i * 7 % 4], ('#2b3a4a', '#5a2a2c', '#3a3a34', '#8a7350', '#23231f', '#d6cfc0', '#4d5b4a')[i * 5 % 7])
        R.tube([(-2.2, 2.0, ZT - .28), (.3, 2.0, ZT - .28)], .014, 'brass', BR, n=7); R.box(-.95, 2.1, ZT - .28, 2.7, .04, .5, 'walnut', WL2, bevel=.006); [R.box(-2.0 + i * .5, 2.14, ZT - .28, .36, .2, .32, 'paper', ('#d8cdb0', '#8fa39a', '#c9a227')[i % 3], bevel=.008) for i in range(5)]; R.solid(-.95, 0, ZT - .28, 2.6, 2.0, .5, 0, 'cloth'); R.prop('vintage_suitcase', .4, 0, 6.9, .5, solid='wood'); rug(R, -.9, 8.0, 1.6, 1.8, '#8a6a40')
        R.lathe([(.16, 0), (.16, -.03), (.12, -.09), (0, -.11)], -.9, C1, 8.0, 'paint', '#fff2d6', 16, glow=1.1); R.spot((-.9, C1 - .14, 8.0), (0, -1, 0), 8, '#ffe2b4', 85, .8, r=.12); pendant(R, -.9, C1, 3.2, .4, .22, '#e6dcc2', 4.0, shape='bell')
        for g in 'AB': R.spot((1.4, C1 - .3, 9.2), (0, -1, 0), 4 if g == 'A' else 1.6, '#ffd9a0', 150, .8, r=.1, group=g)
        R.lathe([(.12, 0), (.12, -.02), (.09, -.16), (0, -.19)], 1.4, C1, 9.2, 'paint', '#fff0d0', 14, glow=.9)
        for n, x, z, q in (('top', 1.36, 9.2, PI), ('landing', 1.36, 2.2, 0), ('bedside', -.2, 4.0, -PI / 2), ('jewels', -X + .95, tz - .5, -PI / 2), ('dressing', .2, 8.9, -PI / 2), ('getup', -.15, 3.5, .6)): R.point(n, x, 0, z, q, kind='stand')
        R.point('bed', bx - .1, .56, bz + .42, PI / 2, kind='lie')
    slabs(R, UP, .22, (L0, X, SZ + .55, SE))
