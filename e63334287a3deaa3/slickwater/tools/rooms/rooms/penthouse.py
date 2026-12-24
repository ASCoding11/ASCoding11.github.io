"""The penthouse in Hale Meridian: nobody has slept in it. A private elevator that opens on the park; a fire in a trench of black stone, a table laid for ten who never came, a bed like an
altar, a tub at the window over downtown, and the room it is all for: a wall of front-door keys, one from every building he has emptied, each with its little tag. js/rooms/penthouse.js."""
from kit import *; from stuff import *; from grand import *; from art import hang, pedestal, velvet, urn, crown; from homes import *; from gems import watch
from rooms.parkflat import sofa, piano
def citykey(R):   # the key to the city, as big as a forearm: he bought it back from the man it was given to
    G = '#e8c060'; velvet(R); R.box(0, .02, -.05, .12, .06, .05, 'walnut', '#3a2014', bevel=.004)
    with R.frame(0, .1, 0): R.tube([(0, .1, 0), (0, .3, 0)], .013, 'brass', G, n=10); R.tube([(.055 * math.sin(a), .045 + .055 * math.cos(a), 0) for a in np.linspace(0, 2 * PI, 19)], .012, 'brass', G, n=8, caps=False); [R.box(.03, y, 0, .05, .028, .012, 'brass', G, bevel=.003) for y in (.215, .262)]; R.lathe([(.02, 0), (.024, .01), (.02, .02)], 0, .1, 0, 'brass', G, 12)
X, D, H = 9.1, 13.9, 4.2; CX, C0, C1 = 2.1, 4.3, 7.5; T = .07; BZ = '#7a6440'; DK = '#23211f'; WAL = '#5b3d29'; IV = '#d6d0c3'
def keywall(R, L, n, m, y0, dy):   # rows of hooks along the frame's x, on its wall, facing +z: brass and steel, paper tags; one place is empty
    r = np.random.default_rng(88); R.box(0, y0 - .2, .02, L, n * dy + .3, .04, 'walnut', WAL, bevel=.006)
    n0 = len(R.F)
    for j in range(n):
        R.box(0, y0 + j * dy + .1, .05, L - .1, .018, .012, 'brass', '#a5813e', bevel=0)
        for i in range(m):
            if (i, j) == (m // 2 + 1, 2): continue
            x = -L / 2 + .12 + (L - .24) * i / (m - 1); y = y0 + j * dy; c = ('#e0b85c', '#c3c8c9', '#d09a4a', '#9a7f50')[int(r.integers(4))]; q = r.uniform(-.12, .12)
            with R.frame(x, y, .06): R.box(q * .02, .055, 0, .026, .034, .004, 'enamel', c, bevel=0, tilt=0); R.box(q * .04, -.005, 0, .008, .062, .004, 'enamel', c, bevel=0); R.box(q * .04 + .006, -.003, 0, .01, .014, .003, 'steel', c, bevel=0); R.box(-.014, -.03, .004, .022, .06, .001, 'paper', '#e9dfc6', bevel=0)
    for f in R.F[n0:]: f.air = True
def make():
    R = Room('penthouse', at=(210.6, -1018.95, PI), props=['home', 'food'], h=H, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .05, .05, .25]), np.array([X - .05, H - .05, D - .25])); R.probe = (0, 1.7, 10.2); R.glassy = 16
    kw = dict(h=H, th=T, skirt=(.09, DK)); ST = ('marble', '#b9b2a4'); PL = ('plaster', '#c9c2b4'); GN = ('paint', '#2c3b36')
    R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], 0, 'marble', '#8f897d'); R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], H, 'plaster', '#e2ddd2', up=False); R.solid(0, -.3, D / 2, 2 * X + 1, .3, D + 1, 0, 'stone'); R.solid(0, H, D / 2, 2 * X + 1, .3, D + 1, 0, 'stone')
    for x0, x1, z0, z1, s, c in ((-X, -CX, 0, C1, 'herring', '#7d5b3e'), (CX, X, 0, C1, 'herring', '#6b4a32')): R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], .004, s, c)
    # ---- the two ends in glass
    for z, s in ((.1, 1), (D - .1, -1)):
        n = 8; w = 2 * X / n; [R.box(-X + i * w, 0, z, .07, H, .12, 'paint', BZ, bevel=.004) for i in range(n + 1)]; [R.box(0, y, z, 2 * X, hh, .14, 'paint', BZ, bevel=.004) for y, hh in ((0, .08), (H - .1, .1))]; R.solid(0, 0, z, 2 * X, H, .14, 0, 'glass')
        for i in range(n):
            a, b = -X + i * w + .035, -X + (i + 1) * w - .035
            if s < 0: a, b = b, a
            R.glass((b, .08, z), (a, .08, z), (a, H - .1, z), (b, H - .1, z)); R.window((a, .08, z), (b, .08, z), (b, H - .1, z), (a, H - .1, z), sky=.75)
    # ---- the long sides
    for s in (1, -1):
        hs = [(1.0 + i * 1.99 - .56 + .3, 1.0 + i * 1.99 + .56 + .3) for i in range(7)]; hs = [q for q in hs if not (q[0] < C1 < q[1])]
        if s > 0: hs = [q for q in hs if q[0] > C1 or q[1] < 3.0]
        for zz0, zz1, w_ in ((0, C1, GN if s > 0 else PL), (C1, D, ST)):
            L = [(a, b) for a, b in hs if zz0 < a < zz1]
            if s > 0: R.wall((X, zz1), (X, zz0), *w_, **kw, holes=[(zz1 - b, zz1 - a, .3, 3.8, 'win') for a, b in L], jamb=('paint', BZ), solid='stone')
            else: R.wall((-X, zz0), (-X, zz1), *w_, **kw, holes=[(a - zz0, b - zz0, .3, 3.8, 'win') for a, b in L], jamb=('paint', BZ), solid='stone')
        for a, b in hs: m = (a + b) / 2; g = s * (X + .05); R.box(g, .3, m, .03, 3.5, .04, 'paint', BZ, bevel=0); R.solid(g, .3, m, .08, 3.5, 1.1, 0, 'glass'); p, q = (a, b) if s > 0 else (b, a); R.glass((g, .3, p), (g, .3, q), (g, 3.8, q), (g, 3.8, p)); R.window((s * X, .3, q), (s * X, .3, p), (s * X, 3.8, p), (s * X, 3.8, q), sky=.65)
    # ---- walls between: the living room's back wall with two doors, the core
    kd, bd = 4.4, -4.4
    R.wall((X, C1), (CX, C1), *ST, **kw, holes=[(X - kd - .5, X - kd + .5, 0, 2.5, 'nojamb')]); R.wall((-CX, C1), (-X, C1), *ST, **kw, holes=[(-CX - bd - .5, -CX - bd + .5, 0, 2.5, 'nojamb')]); R.wall((CX, C1), (-CX, C1), 'walnut', WAL, h=H, th=T)
    Z = C1 - 2 * T; R.wall((CX, Z), (X, Z), *GN, **kw, holes=[(kd - .5 - CX, kd + .5 - CX, 0, 2.5, 'nojamb')]); R.wall((-X, Z), (-CX, Z), *PL, **kw, holes=[(bd - .5 + X, bd + .5 + X, 0, 2.5, 'nojamb')])
    for x, c in ((kd, DK), (bd, DK)): frame(R, x, C1 - T, 0, 1.0, 2.5, .17, c, arch=.05)
    door(R, 'keys', kd, C1 - T, 0, .985, 2.49, 'flush', WAL, 'walnut', side=1, swing=1.5, lock='Locked'); door(R, 'bedroom', bd, C1 - T, 0, .985, 2.49, 'flush', WAL, 'walnut', side=-1, swing=1.5)
    bz = 2.9; R.wall((CX, .2), (CX, Z), *GN, **kw); R.wall((-CX, Z), (-CX, .2), *PL, **kw, holes=[(Z - bz - .48, Z - bz + .48, 0, 2.3, 'nojamb')]); frame(R, -CX + T, bz, PI / 2, .96, 2.3, .17, DK, arch=.05); I = CX - 2 * T
    BT = ('marble', '#3c4340'); R.wall((I, C0), (I, .2), *BT, h=H, th=.01); R.wall((-I, .2), (-I, C0), *BT, h=H, th=.01, holes=[(bz - .2 - .48, bz - .2 + .48, 0, 2.3, 'nojamb')]); R.wall((-I, C0), (I, C0), *BT, h=H, th=T)
    # ---- the elevator, the alarm beside it, a long stone shelf with a head on it
    for s in (-1, 1): R.box(s * .3, .01, C1 + .03, .59, 2.5, .05, 'paint', '#a58c62', bevel=.004); R.box(s * .68, 0, C1 + .035, .16, 2.62, .07, 'marble', DK, bevel=.006)
    R.box(0, 2.52, C1 + .035, 1.52, .14, .07, 'marble', DK, bevel=.006); R.solid(0, 0, C1 + .04, 1.5, 2.6, .08, 0, 'metal'); R.box(1.25, 1.25, C1 + .02, .2, .3, .03, 'plastic', '#e4e2dc', bevel=.006); im, d = pic(120, 160, '#0f1a16'); text(d, (60, 38), 'ARMED', font('RobotoCondensed', 30, 700), '#ff8a5a'); [d.rectangle([16 + (i % 3) * 32, 66 + (i // 3) * 23, 40 + (i % 3) * 32, 82 + (i // 3) * 23], outline='#5fae8f', width=2) for i in range(12)]; R.decal(im, (1.33, 1.28, C1 + .036), (1.17, 1.28, C1 + .036), (1.17, 1.52, C1 + .036), (1.33, 1.52, C1 + .036), size=(60, 80), glow=1.4)
    hang(R, 'rings', -1.45, 1.9, C1, .85, 1.3, 0, 12, 'thin', label=False)
    # ---- the living room: a trench of fire down the middle of the west side, two long sofas, a rug, books nobody opened
    fx, fz = 5.0, 11.0; rug(R, fx, fz, 5.4, 3.6, '#a49c8a'); sofa(R, fx, fz - 1.6, 0, 3.2, '#8d877b'); sofa(R, fx + 2.75, fz + .1, -PI / 2, 2.2, '#8d877b'); R.box(fx, 0, fz + .2, 2.2, .3, .8, 'marble', DK, bevel=.01); R.solid(fx, 0, fz + .2, 2.2, .32, .8, 0, 'stone'); R.box(fx, .302, fz + .2, 1.7, .004, .3, 'paint', '#0b0a09', bevel=0); rr = np.random.default_rng(2)
    for i in range(26): a = fx - .8 + i * .064; h_ = .1 + .13 * rr.random(); R.lathe([(.012, 0), (.026, h_ * .3), (.012, h_ * .7), (0, h_)], a, .306, fz + .2 + rr.uniform(-.06, .06), 'paint', ('#ffb04a', '#ff8a2a', '#ffd27a')[i % 3], 6, glow=5, lamp='A')
    R.spot((fx, .75, fz + .2), (0, 1, 0), .8, '#ffa04a', 100, .9, r=.2); R.spot((fx, .6, fz + .2), (0, -1, 0), .8, '#ffa04a', 100, .9, r=.2, group='B'); R.spot((fx, .75, fz + .2), (0, 1, 0), 1.3, '#ffa04a', 100, .9, r=.2, group='B')
    piano(R, .1, 11.9, 2.4); shade(R, 2.2, 0, 13.0, .2, .28, 3.4, foot=1.5); R.spot((2.2, 1.5, 13.0), (0, -1, 0), 1.6, '#ffdca6', 150, .8, r=.1, group='B'); R.prop('potted_plant_01', 8.4, 0, 13.1, .4, s=1.3); R.prop('potted_plant_01', -8.4, 0, 13.2, 2.4, s=1.3)
    # a telescope, pointed at other people's windows
    with R.frame(-1.7, 0, 13.0, .5): [R.tube([(0, 1.15, 0), (math.sin(a) * .42, 0, math.cos(a) * .42)], .014, 'walnut', WAL, n=6) for a in (0, 2.09, 4.19)]; R.tube([(0, 1.36, -.42), (0, 1.29, -.05)], .024, 'brass', '#c9a24c', n=12); R.tube([(0, 1.29, -.05), (0, 1.16, .52)], .042, 'brass', '#c9a24c', n=14); R.tube([(0, 1.175, .46), (0, 1.15, .58)], .05, 'brass', '#a5813e', n=14); R.lathe([(.03, 0), (.045, .03), (.03, .09)], 0, 1.13, 0, 'brass', '#a5813e', 12); R.solid(0, 0, 0, .5, 1.3, .5, 0, 'wood', cover=True)
    # the table, laid for ten; an empty chair for every plate
    tx, tz = -5.4, 11.4; R.box(tx, .72, tz, 1.2, .05, 3.9, 'walnut', '#3a261a', bevel=.012); [R.box(tx, 0, tz + o, .6, .72, .1, 'paint', DK, bevel=.006) for o in (-1.3, 1.3)]; R.solid(tx, 0, tz, 1.2, .77, 3.9, 0, 'wood', cover=True)
    for i in range(5):
        for s in (-1, 1): z = tz - 1.52 + i * .76; plate(R, tx + s * .4, .77, z, .13, '#1f2422'); plate(R, tx + s * .4, .782, z, .09, '#ece7da'); R.lathe([(.03, 0), (.004, .006), (.004, .09), (.032, .12), (.036, .19)], tx + s * .24, .77, z + .2, 'enamel', '#dfe8ea', 10); R.prop('dining_chair_02', tx + s * .92, 0, z, -s * PI / 2, solid='wood', cover=True)
    [R.lathe([(.03, 0), (.012, .02), (.012, .22), (.02, .23)], tx, .77, tz + o, 'brass', '#c9a24c', 10) for o in (-.9, 0, .9)]; [R.cyl(tx, 1.0, tz + o, .011, .2, 'paint', '#f2ecdc', n=8) for o in (-.9, 0, .9)]; [R.box(tx, H - .75, tz + o, .06, .05, 1.1, 'brass', '#c9a24c', bevel=.004) for o in (-1.2, 0, 1.2)]
    for o in (-1.2, 0, 1.2): R.lamp((tx - .02, H - .752, tz + o - .5), (tx + .02, H - .752, tz + o - .5), (tx + .02, H - .752, tz + o + .5), (tx - .02, H - .752, tz + o + .5), 26, '#ffe0b0', glow=3); [R.tube([(tx, H, tz + o + q), (tx, H - .7, tz + o + q)], .003, 'steel', n=4) for q in (-.4, .4)]
    # a bar against the back wall
    R.box(-7.3, 0, C1 + .3, 2.4, .92, .5, 'walnut', WAL, bevel=.006); R.box(-7.3, .92, C1 + .3, 2.46, .04, .56, 'marble', DK, bevel=.006); R.solid(-7.3, 0, C1 + .3, 2.4, .96, .5, 0, 'wood', cover=True); [R.box(-7.3, y, C1 + .16, 2.2, .03, .24, 'marble', DK, bevel=.003) for y in (1.5, 1.95)]
    for i in range(18): bottle(R, -8.25 + (i % 9) * .235, (1.53, 1.98)[i // 9], C1 + .16, ('#3a2413', '#c98a3a', '#dfe6e2', '#234a34', '#7c2f2a')[i * 7 % 5], .3, .036, '#c9a24c')
    with R.frame(-6.6, .96, C1 + .32), R.part('loot.decanter', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .34, .015, .22, 'chrome', None, bevel=.004); R.lathe([(0, .015), (.06, .015), (.065, .1), (.02, .17), (.018, .22), (.03, .23), (.028, .28), (0, .29)], -.07, 0, 0, 'chrome', '#d8b080', 8); [R.lathe([(.026, .015), (.03, .09), (.026, .09)], .06 + (i % 2) * .07, 0, -.04 + (i // 2) * .08, 'chrome', None, 8) for i in range(4)]
    # ---- the room of keys
    with R.frame(X, 0, 5.1, -PI / 2): keywall(R, 4.2, 8, 24, .75, .235)
    im = sign(620, 70, WAL, [('FORTY-ONE BUILDINGS · NINE HUNDRED DOORS', 'PlayfairDisplay', '#d8b878', .5, .5)]); wallpic(R, im, X - .045, 2.92, 5.1, 2.6, .29, -PI / 2, size=(310, 35)); [R.spot((X - 1.1, H - .06, z), (.62, -.78, 0), 9, '#ffe6bd', 42, .5, r=.05) for z in (3.8, 5.1, 6.4)]; [R.spot((X - 1.1, H - .06, z), (.62, -.78, 0), 6, '#ffe6bd', 42, .5, r=.05, group='B') for z in (4.4, 5.8)]; [downlight(R, X - 1.1, H, z, .01) for z in (3.8, 5.1, 6.4)]
    pedestal(R, 'case.a', 5.3, 4.9, PI, .55, 1.05, .5, '#26302c', citykey); pedestal(R, 'case.b', 5.3, 2.6, PI, .55, 1.05, .5, '#26302c', crown); [(R.spot((5.3, H - .06, z), (0, -1, 0), 8, '#fff0d6', 24, .5, r=.04), downlight(R, 5.3, H, z, .01)) for z in (4.9, 2.6)]
    R.prop('ArmChair_01', 3.2, 0, 1.4, .9, solid='cloth', cover=True); R.prop('side_table_01', 4.2, 0, 1.0, 0, solid='wood'); shade(R, 4.2, .56, 1.0, .13, .2, 2.4, foot=.26); R.spot((4.2, 1.0, 1.0), (0, -1, 0), 1.4, '#ffdca6', 140, .8, r=.1, group='B'); safebox(R, CX, 5.9, PI / 2); R.box(CX + .22, .62, 5.9, .52, .03, .6, 'marble', DK, bevel=.004); hang(R, 'veil', CX, 1.9, 4.2, 1.3, 1.0, PI / 2, 31, 'gilt', label=False)
    # ---- the bedroom
    bx, bzz = -7.9, 4.0
    with R.frame(-X + 1.15, 0, bzz, PI / 2):
        R.box(0, .08, .1, 2.3, .2, 2.2, 'marble', DK, bevel=.01); R.box(0, .28, .1, 1.95, .26, 2.05, 'wool', '#e6e1d6', bevel=.06); R.box(0, 0, -1.03, 3.6, 1.5, .1, 'leather', '#4a3a2e', bevel=.03); [R.box(s * .48, .54, -.7, .76, .16, .44, 'wool', '#efeae0', bevel=.07) for s in (-1, 1)]; R.box(0, .5, .45, 2.05, .09, 1.45, 'velvet', '#3a4a45', bevel=.04); R.solid(0, 0, .1, 2.3, .62, 2.2, 0, 'cloth', cover=True)
        for s in (-1, 1): R.box(s * 1.45, .1, -.75, .5, .36, .45, 'walnut', WAL, bevel=.008); R.solid(s * 1.45, 0, -.75, .5, .5, .45, 0, 'wood'); shade(R, s * 1.45, .46, -.78, .12, .2, 2.0, foot=.28); R.spot((s * 1.45, .95, -.7), (0, -1, 0), 1.2, '#ffdca6', 140, .8, r=.1, group='B')
        with R.frame(1.42, .462, -.58), R.part('loot.watch', (0, 0, 0), kind='thing'): watch(R, 0, .02, 0, 0, '#d8b060', '#3a2418')
    rug(R, -5.4, 4.0, 2.4, 3.4, '#8a8272'); R.box(-4.0, .3, 1.0, 1.8, .16, .5, 'leather', '#4a3a2e', bevel=.05); [R.box(-4.0 + s * .7, 0, 1.0, .05, .3, .4, 'brass', '#a5813e', bevel=.004) for s in (-1, 1)]; R.solid(-4.0, 0, 1.0, 1.8, .46, .5, 0, 'cloth'); hang(R, 'sea', -CX, 1.8, 5.4, 1.6, 1.1, -PI / 2, 4, 'thin', label=False)
    [garment(R, -3.4 + i * .17, 1.98, Z - .32, PI / 2 + PI, (1.1, .8, 1.2)[i % 3], ('#1f2422', '#e6dfd2', '#3a4450', '#17191b')[i % 4]) for i in range(7)]; R.tube([(-3.55, 2.05, Z - .32), (-2.2, 2.05, Z - .32)], .014, 'brass', '#a5813e', n=8); R.solid(-2.9, 0, Z - .3, 1.4, 2.0, .5, 0, 'cloth')
    # ---- the bath: a stone tub at the glass, with everything south of 57th Street to look at
    R.lathe([(.62, 0), (.66, .02), (.78, .4), (.8, .6), (.74, .6), (.72, .5), (.62, .14), (0, .14)], .75, 0, 1.25, 'marble', '#e4dfd4', 32); R.lathe([(.715, .5), (0, .5)], .75, 0, 1.25, 'enamel', '#6f9a9c', 28); R.solid(.75, 0, 1.25, 1.35, .62, 1.35, 0, 'stone'); R.tube([(1.75, 0, .7), (1.75, .95, .7), (1.7, 1.02, .75), (1.35, 1.02, .95), (1.33, .98, .96)], .018, 'brass', '#a5813e', n=8)
    R.box(.6, .75, C0 - .3, 2.4, .1, .55, 'marble', '#e4dfd4', bevel=.008); R.box(.6, .3, C0 - .28, 2.2, .3, .48, 'walnut', WAL, bevel=.006); R.solid(.6, .3, C0 - .28, 2.4, .56, .55, 0, 'stone'); wallmirror(R, .6, 1.15, C0, PI, 1.9, 1.2); [R.lathe([(0, .852), (.17, .853), (.19, .9), (.2, .9), (.18, .85)], .6 + o, 0, C0 - .3, 'enamel', '#dfe3e0', 20) for o in (-.5, .5)]; [R.box(-1.5, .02 + i * .1, .7, .42, .09, .3, 'wool', '#efeae0', bevel=.03) for i in range(4)]
    door(R, 'bath', -CX + T, bz, PI / 2, .94, 2.26, 'flush', WAL, 'walnut', side=1, swing=1.5)
    # ---- light
    [downlight(R, x, H, z, 5.0, '#ffe0b4') for x, z in ((0, 8.6), (3.4, 9.0), (6.6, 9.0), (3.4, 12.6), (6.6, 12.6), (-2.4, 9.4), (-3.2, 8.6))]; [downlight(R, x, H, z, 4.6, '#ffdcaa') for x, z in ((-6.6, 2.2), (-4.0, 3.4), (-6.6, 6.0), (0, 2.8), (.9, 3.6), (3.4, 3.4), (6.9, 1.2))]; [R.spot((x, H - .06, C1 + 1.0), (0, -.78, -.62), 6, '#ffe6bd', 40, .5, r=.05) for x in (-1.45, -7.3)]
    for x, z, e in ((0, 9.0, 1.4), (-5.4, 11.4, 1.6), (-7.3, 8.4, 1.0), (0, 2.5, .8)): R.spot((x, H - .1, z), (0, -1, 0), e, '#ffd8a4', 140, .8, r=.15, group='B')
    camera(R, 'cam', X - .1, 3.4, 1.0, -1.1, .4)
    for n, x, z, yw in (('step', 0, 9.0, 0), ('lift', 0, 8.25, PI), ('panel', 1.25, 8.2, PI), ('fire', 3.2, 12.1, .9), ('table', -3.6, 9.4, -.6), ('bar', -7.9, 8.6, PI), ('decanter', -6.6, 8.6, PI), ('park', 3.6, 13.2, 0), ('keysdoor', kd, 8.15, PI), ('keysin', kd, 6.75, 0), ('keywall', 7.7, 5.1, PI / 2), ('case.a', 5.3, 5.65, PI), ('case.b', 5.3, 3.35, PI), ('safe', CX + 1.0, 5.9, -PI / 2), ('bed', -5.9, 5.75, -2.2), ('watch', -6.6, 2.75, -1.3), ('bath', -.7, 2.6, 2.2), ('tub', -.6, 1.2, PI / 2), ('downtown', -5.6, .75, PI)): R.point(n, x, 0, z, yw, kind='stand')
    R.point('fuse', 1.25, 1.4, C1 + .06, 0, kind='switch')
    return R
