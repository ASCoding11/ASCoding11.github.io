"""The Quiet Room, 94th floor of Hale Meridian: a white room that swallows sound (walls of felt wedges, a felt floor, nine microphones), at its end the round door Walter Quill
built, whose spokes stand at ten past four, a lock on either side of it, thirty feet apart; and behind it something small, grey and full of other people's houses.
Mission 16 (js/story/m16.js, js/story/tower.js) knows its places by their measures: keep pillars, locks, door, shelves and the far door where they are."""
from kit import *; from stuff import *; from grand import *; from shapely.geometry import Point
def mixed(a, b, t): return '#' + ''.join('%02x' % int(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))
X, D, H = 13.0, 20.0, 4.6; Z1, Z2, VX, VH = 20.8, 30.0, 4.5, 3.2; DR, CY = 1.6, 1.56; FELT, FELT2, STEEL, BR = '#f3f1ea', '#e6e3da', '#aab0b2', '#b8843c'
def wedge(R, w, h, across, d=.34, n=3):   # one block of three felt wedges on the frame's plane (+z into the room), its middle at the origin
    a, b = (h, w) if across else (w, h); P, N, U = [], [], []; s = a / n; q = 1 / math.hypot(d, s / 2)
    for i in range(n):
        x = -a / 2 + i * s
        for x0, z0, x1, z1, nx in ((x, 0, x + s / 2, d, -1), (x + s / 2, d, x + s, 0, 1)):
            for xx, zz in ((x0, z0), (x1, z1)): P.append((xx, zz)); N.append((nx * d * q, s / 2 * q)); U.append(len(U) * .1)
    f = lambda x, y, z: (y, -x, z) if across else (x, y, z); t = float(R.rng.random() * 3)
    R.grid([[f(x, y, z) for x, z in P] for y in (-b / 2, b / 2)], [[f(nx, 0, nz) for nx, nz in N]] * 2, [[(u + t, v + t) for u in U] for v in (0, b / 1.2)], 'wool', FELT if (int(t * 10) % 5) else FELT2)
    for y, s_ in ((-b / 2, -1), (b / 2, 1)):   # its ends
        for i in range(n): x = -a / 2 + i * s; L = [f(x, y, 0), f(x + s, y, 0), f(x + s / 2, y, d), f(x + s / 2, y, d)]; L = L if (s_ < 0) != across else [L[1], L[0], L[3], L[2]]; R.grid([[L[0], L[1]], [L[3], L[2]]], [[f(0, s_, 0)] * 2] * 2, [[(0, 0), (.2, 0)], [(.1, .2), (.1, .2)]], 'wool', FELT2)
def felted(R, x, z, yaw, L, free):   # a wall of wedges L long; free(u, y): this place is wanted for something else
    with R.frame(x, 0, z, yaw):
        g = .9; n = round(L / g); g = L / n
        for i in range(n):
            u = -L / 2 + (i + .5) * g
            for j in range(4):
                y = .5 + (j + .5) * .92
                if free(u, y): continue
                with R.frame(u, y, .02): wedge(R, g - .02, .9, (i + j) % 2)
        R.box(0, .0, .03, L, .36, .06, 'paint', '#e2e0d9', bevel=.004, skip='b'); R.box(0, .37, .05, L - .1, .035, .05, 'paint', '#fff8ea', bevel=0, glow=2.6, lamp='A', skip='b')
def white(R):
    W = ('paint', '#d9d7d0'); R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], 0, 'wool', '#918e86'); R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], H, 'paint', '#e6e4dc', up=False)
    R.wall((-X, 0), (-X, D), *W, h=H, holes=[(3.05, 4.95, 0, 2.45, 'nojamb')]); R.wall((X, D), (X, 0), *W, h=H); R.wall((X, 0), (-X, 0), *W, h=H)
    felted(R, X, D / 2, -PI / 2, D, lambda u, y: False); felted(R, -X, D / 2, PI / 2, D, lambda u, y: abs(u - 6) < 1.75 and y < 2.9); felted(R, 0, 0, 0, 2 * X, lambda u, y: abs(u) < 1.9 and y < 2.9)
    for s in (-1, 1): R.wall((-X, D) if s < 0 else (5.9, D), (-5.9, D) if s < 0 else (X, D), *W, h=H, th=.1, solid=None); felted(R, s * (X + 5.9) / 2, D, PI, X - 5.9, lambda u, y: False)
    # seams in the felt underfoot, and the way worn into it by men who aren't allowed shoes
    [R.box(-X + i * 2.6, .0005, D / 2, .012, .002, D, 'wool', '#98958c', bevel=0, skip='b') for i in range(1, 10)]; [R.box(0, .0005, i * 2.5, 2 * X, .002, .012, 'wool', '#98958c', bevel=0, skip='b') for i in range(1, 8)]
    # overhead: felt baffles on edge, five long lights between them, nine microphones
    for i in range(41): R.box(0, H - .4, .5 + i * .475, 2 * X - .1, .4, .045, 'wool', FELT2, bevel=0, skip='tew')
    for i in range(-2, 3):
        x = i * 4.8; R.box(x, H - .47, D / 2, .62, .05, 17.4, 'paint', '#e2e0d9', bevel=.006)
        for j in range(9): a = 1.6 + j * 1.9; R.lamp((x - .24, H - .475, a), (x + .24, H - .475, a), (x + .24, H - .475, a + 1.7), (x - .24, H - .475, a + 1.7), 7.5, '#fff6e6', glow=2.4); R.lamp((x + .3, H - .41, a), (x - .3, H - .41, a), (x - .3, H - .41, a + 1.7), (x + .3, H - .41, a + 1.7), 2.2, '#fff6e6', show=False)
    for q in range(8): a = .7 + q * 2.35; [R.lamp((s * (X - 1.5) - .1, H - .45, a), (s * (X - 1.5) + .1, H - .45, a), (s * (X - 1.5) + .1, H - .45, a + 2.2), (s * (X - 1.5) - .1, H - .45, a + 2.2), 26, '#fff6e6', glow=2.4) for s in (-1, 1)]
    for q in range(9): a = -11 + q * 2.45; R.lamp((a, H - .45, 1.4), (a + 2.3, H - .45, 1.4), (a + 2.3, H - .45, 1.6), (a, H - .45, 1.6), 26, '#fff6e6', glow=2.4)
    for x in (-7.2, 0, 7.2):
        for z in (3.2, 9.0, 15.2): R.tube([(x, H - .3, z), (x, 3.05, z)], .006, 'rubber', '#2a2c2d', n=5, caps=False); R.lathe([(0, 0), (.028, .01), (.03, .06), (.03, .06), (.02, .075), (.02, .2), (0, .205)], x, 2.86, z, 'steel', '#8f9698', 10); R.box(x, 3.0, z + .021, .008, .008, .004, 'paint', '#ff3a20', bevel=0, glow=4)
    for x in (-3.6, 3.6):   # six pillars, in felt to the shoulder
        for z in (4.4, 9.0, 13.6): R.box(x, 0, z, .84, H - .4, .84, 'wool', FELT, bevel=.07, skip='tb'); R.solid(x, 0, z, .9, H, .9, 0, 'stone', cover=True); R.box(x, 0, z, .9, .1, .9, 'brass', BR, bevel=.006); R.box(x, 2.6, z, .865, .03, .865, 'brass', BR, bevel=.004)
    # the way in: an elevator that opens on a bench, eight pairs of guards' boots, and a request
    R.box(0, 0, .09, 3.7, 2.9, .16, 'paint', '#dcdad3', bevel=.01, skip='b'); [R.box(s * .56, .01, .18, 1.09, 2.45, .03, 'chrome', '#c9ccca', bevel=.004) for s in (-1, 1)]; [R.box(s * 1.17, 0, .19, .1, 2.56, .08, 'brass', BR, bevel=.008) for s in (-1, 1)]; R.box(0, 2.46, .19, 2.44, .1, .08, 'brass', BR, bevel=.008); im = sign(200, 90, '#16150f', [('94', 'Oswald', '#ffd98a', .52, .8)]); wallpic(R, im, 0, 2.7, .172, .34, .15, 0, glow=1.0)
    for s in (-1, 1):
        x = s * 3.2; R.box(x, .4, .72, 1.7, .05, .42, 'oak', '#c9a173', bevel=.012); [R.box(x + q * .76, 0, .72, .05, .4, .38, 'oak', '#c9a173', bevel=.006) for q in (-1, 1)]; R.box(x, .16, .72, 1.5, .025, .38, 'oak', '#c9a173', bevel=.004); R.solid(x, 0, .72, 1.7, .45, .42, 0, 'wood')
        for i in range(4):
            for q in (-.055, .055):   # a boot: sole, foot, leg
                bx = x - .55 + i * .37 + q; yw = .1 * ((i * 7) % 3 - 1); R.box(bx, .186, .74, .085, .025, .27, 'rubber', '#17181a', yaw=yw, bevel=.004); R.box(bx, .21, .77, .08, .06, .2, 'leather', '#1c1c1e', yaw=yw, bevel=.02); R.box(bx, .21, .66, .08, .15, .1, 'leather', '#1c1c1e', yaw=yw, bevel=.02)
    im = sign(420, 210, '#e9e6dc', [('NO SHOES.', 'Oswald', '#2b2a26', .32, .3), ('It hears them.', 'PlayfairDisplay', '#6f6a5e', .7, .17)]); [wallpic(R, im, s * 3.2, 1.5, .4, .8, .4, 0) or R.box(s * 3.2, 1.27, .37, .86, .46, .02, 'paint', '#e9e6dc', bevel=.004) for s in (-1, 1)]
    # the far door, where they come from
    with R.frame(-X, 0, 4, PI / 2):
        R.box(0, 2.45, .02, 2.1, .14, .3, 'steel', STEEL, bevel=.01); [R.box(s * .99, 0, .02, .12, 2.45, .3, 'steel', STEEL, bevel=.01) for s in (-1, 1)]; [R.box(s * .465, .01, -.03, .92, 2.42, .05, 'paint', '#9ba1a2', bevel=.006) for s in (-1, 1)]; [R.box(s * .09, .95, .0, .03, .5, .03, 'steel', '#c3cacb', bevel=.006) for s in (-1, 1)]; R.solid(0, 0, 0, 2, 2.45, .2, 0, 'metal'); im = sign(300, 80, '#26282a', [('GUARD ROOM', 'Oswald', '#e8e4d8', .52, .5)]); wallpic(R, im, 0, 2.52, .172, .5, .12, 0)
        R.box(1.35, 1.2, .06, .16, .24, .08, 'paint', '#e2e0d9', bevel=.01); R.box(1.35, 1.3, .102, .03, .03, .005, 'paint', '#ff4a28', bevel=0, glow=3)
    # Hale's chair, a small table, two coffees. He did say
    R.prop('modern_arm_chair_01', .15, 0, 12.35, PI, s=.95, solid='wood'); t = (-1.1, 11.6); R.cyl(t[0], .5, t[1], .28, .03, 'walnut', '#7a4628', n=28); R.tube([(t[0], .02, t[1]), (t[0], .5, t[1])], .022, 'brass', BR, n=8); R.cyl(t[0], 0, t[1], .17, .02, 'brass', BR, n=22); R.solid(t[0], 0, t[1], .5, .53, .5, 0, 'wood'); [plate(R, t[0] + q, .53, t[1] + q * .5, .07) or mug(R, t[0] + q, .54, t[1] + q * .5, '#f0ede4') for q in (-.12, .12)]
def door(R):   # Walter's: a clock that only has one time in it
    F = ('paint', '#c8cccb'); w = 5.9; hole = Point(0, CY).buffer(DR, 40)
    with R.upright(D): R.poly([(-w, 0), (w, 0), (w, H), (-w, H)], 0, *F, cut=hole)
    with R.upright(Z1, back=True): R.poly([(-w, 0), (w, 0), (w, VH + .3), (-w, VH + .3)], 0, *F, cut=hole)
    with R.upright(D):
        R.lathe([(DR + .3, 0), (DR + .3, .05), (DR + .26, .07), (DR + .06, .07), (DR, .03)], 0, 0, CY, 'brass', BR, 56); R.lathe([(DR, -.8), (DR, -.4), (DR, -.4), (DR, .03)], 0, 0, CY, 'steel', '#8f979a', 56, inside=True)
        for i in range(24): a = i * PI / 12 + PI / 24; R.lathe([(.035, .068), (.035, .08), (.02, .092), (0, .094)], (DR + .16) * math.cos(a), 0, CY + (DR + .16) * math.sin(a), 'brass', '#8a6428', 10) if CY + (DR + .16) * math.sin(a) > .06 else None
    for s in (-1, 1): R.box(s * 3.55, 0, D - .02, .05, H, .05, 'brass', BR, bevel=.006); R.box(s * 5.88, 0, D - .04, .1, H, .1, 'brass', BR, bevel=.01); R.solid(s * (w / 2 + .6), 0, D + .4, w - 1.2, H, .8, 0, 'metal'); R.solid(s * (X + w) / 2, 0, D + .1, X - w, H, .5, 0, 'metal')
    R.solid(0, 3.1, D + .4, 2.6, H - 3.1, .8, 0, 'metal'); R.quad((.9, .012, Z1 + .02), (-.9, .012, Z1 + .02), (-.9, .012, D - .1), (.9, .012, D - .1), 'steel', '#8d9497')
    [R.spot((x, H - .5, D - 1.9), (0, -.75, 1), 13, '#ffe6c0', 50, .5, .06) for x in (-4.5, 0, 4.5)]
    with R.part('round', (DR + .22, 0, D - .02), kind='door', w=2 * DR + .3, h=3.1, side=1, swing=-1.75, auto=False, lock=True, mat='metal', rate=.25):
        with R.upright(D):
            r = DR; R.lathe([(0, -.52), (r - .24, -.52), (r - .24, -.52), (r - .2, -.48), (r - .2, -.24), (r - .2, -.24), (r - .1, -.24), (r - .1, -.24), (r - .06, .07), (r - .06, .07), (r + .1, .09), (r + .1, .09), (r + .12, .12), (r + .12, .2), (r + .12, .2), (r + .08, .24), (r + .08, .24)], 0, 0, CY, 'steel', '#a5acae', 56)
            R.lathe([(r + .08, .24), (r - .1, .26), (r - .1, .26), (r - .14, .22), (r - .14, .22)], 0, 0, CY, 'brass', BR, 56); R.lathe([(r - .14, .22), (.62, .22), (.62, .22), (.58, .3), (.58, .3), (0, .33)], 0, 0, CY, 'paint', '#a3abad', 56); R.lathe([(.66, .222), (.66, .25), (.6, .26), (.58, .3)], 0, 0, CY, 'brass', BR, 48)
            for i in range(60): a = i * PI / 30; q = 1.36; big = i % 5 == 0; [R.lathe([(.05, .22), (.05, .27), (.02, .285), (0, .286)], q * math.cos(a), 0, CY + q * math.sin(a), 'brass', GILT, 12)] if big else R.lathe([(.012, .22), (.012, .232), (0, .233)], q * math.cos(a), 0, CY + q * math.sin(a), 'brass', BR, 6)
        c = lambda q, a, d: (q * math.cos(a), CY + q * math.sin(a), D - d)
        for i in range(12): a = i * PI / 6 + PI / 12; R.tube([(1.34 * math.cos(a), CY + 1.34 * math.sin(a), D + .36), (1.5 * math.cos(a), CY + 1.5 * math.sin(a), D + .36)], .055, 'chrome', None, n=12)   # its bolts, drawn in
        # the wheel: seen from outside +x is on the LEFT, so the hands of ten past four point to -x: the short one at four, the long one at two
        four, two = PI - (PI / 2 - 4 * PI / 6 - PI / 36), PI - (PI / 2 - 2 * PI / 6)
        R.tube([c(.42, a, .5) for a in np.linspace(0, 2 * PI, 41)], .024, 'brass', GILT, n=8, caps=False); [R.tube([c(.0, a, .5), c(q, a, .5)], [t, t * .55], 'brass', GILT, n=8) for a, q, t in ((four, .78, .042), (two, 1.14, .032))]; [R.tube([c(.05, a, .5), c(.42, a, .5)], .014, 'brass', BR, n=6) for a in (four + PI, two + PI, PI / 2)]
        with R.upright(D): R.lathe([(.1, .3), (.1, .5), (.13, .53), (.09, .58), (0, .6)], 0, 0, CY, 'brass', GILT, 20)
        for y in (.75, 2.2): R.box(DR + .1, y, D - .16, .62, .26, .14, 'steel', '#8f979a', bevel=.03); R.cyl(DR + .3, y - .08, D - .16, .085, .42, 'chrome', None, 16)
        R.solid(0, .0, D - .06, 2 * DR, 3.1, .5, 0, 'metal')
    for s in (-1, 1):   # the locks
        x = s * 4.5; R.box(x, 0, D - .28, .5, .06, .5, 'brass', BR, bevel=.008); R.box(x, .06, D - .28, .42, 1.02, .42, 'paint', '#b9bfc0', bevel=.02); R.box(x, 1.08, D - .28, .5, .07, .5, 'brass', BR, bevel=.012); R.solid(x, 0, D - .28, .5, 1.15, .5, 0, 'metal')
        R.cyl(x, 1.15, D - .28, .1, .035, 'brass', GILT, n=26); R.box(x, 1.185, D - .28, .018, .003, .075, 'paint', '#0c0c0c', bevel=0); R.cyl(x, 1.185, D - .245, .02, .003, 'paint', '#0c0c0c', n=12); R.box(x, .8, D - .494, .05, .05, .01, 'paint', '#ffb84a', bevel=.003, glow=3)
        im = sign(300, 100, '#ffffff', [(('ONE', 'OTHER')[s > 0], 'PlayfairDisplay', '#7a6238', .5, .6)]); R.decal(im, (x + .45, 1.75, D - .004), (x - .45, 1.75, D - .004), (x - .45, 2.05, D - .004), (x + .45, 2.05, D - .004), mul=True)
def vault(R):
    G = ('paint', '#c9cecd'); R.poly([(-VX, D), (VX, D), (VX, Z2), (-VX, Z2)], 0, 'rubber', '#8c9294'); R.poly([(-VX, Z1), (VX, Z1), (VX, Z2), (-VX, Z2)], VH, 'paint', '#d4d7d5', up=False); R.wall((-VX, Z1), (-VX, Z2), *G, h=VH); R.wall((-VX, Z2), (VX, Z2), *G, h=VH); R.wall((VX, Z2), (VX, Z1), *G, h=VH)
    for j in range(4): a = 21.5 + j * 2.0; R.lamp((-.14, VH - .06, a), (.14, VH - .06, a), (.14, VH - .06, a + 1.5), (-.14, VH - .06, a + 1.5), 34, '#ffe6bc', glow=2.6)
    R.box(0, VH - .05, 25.3, .4, .05, 8.2, 'steel', '#8f979a', bevel=.004, skip='t')
    r = np.random.default_rng(94); lab = [sign(110, 44, '#efe9da', [(t, 'SpecialElite', '#33302a', .55, .5)]) for t in ('WATER ST', 'ORCHARD', 'BEDFORD', 'W 116TH', 'MOTT ST', 'ATLANTIC', 'BLEECKER', 'HESTER')]
    for i in range(8):
        s = 1 if i % 2 == 0 else -1; z = 21.4 + (i >> 1) * 1.9
        with R.frame(s * VX, 0, z, -s * PI / 2):   # +z looks into the room
            [R.box(q * .87, 0, .32, .04, 2.5, .6, 'paint', '#5d6668', bevel=.004, skip='b') for q in (-1, 1)]; [R.box(0, y, .32, 1.7, .03, .6, 'paint', '#5d6668', bevel=.003) for y in (.1, .58, 1.06, 1.54, 2.02, 2.47)]; R.solid(0, 0, .32, 1.8, 2.5, .62, 0, 'metal')
            with R.part(f'load{i}', (0, 0, 0), kind='thing'):
                for a in range(5):
                    for b in range(5):
                        if i == 7 and a == 4 and b > 1: continue
                        x = -.68 + b * .34; y = .13 + a * .48; q = float(r.random()) * .05; c = mixed('#98a2a5', '#7e898c', r.random()); R.box(x, y, .33 + q, .29, .36, .46, 'paint', c, bevel=.006, skip='b'); R.box(x, y + .3, .335 + q, .3, .07, .47, 'paint', c, bevel=.006, skip='b'); z_ = .33 + q + .232
                        R.box(x, y + .13, z_, .13, .06, .004, 'brass', BR, bevel=0); R.decal(lab[i], (x - .055, y + .14, z_ + .0045), (x + .055, y + .14, z_ + .0045), (x + .055, y + .18, z_ + .0045), (x - .055, y + .18, z_ + .0045), size=(110, 44))
    # money, on a table, in the middle, where you can't not see it
    z = 27.1; R.box(0, .72, z, 1.7, .05, .9, 'steel', '#8f979a', bevel=.008); [R.box(a * .78, 0, z + b * .38, .05, .72, .05, 'steel', '#7d8689', bevel=.004) for a in (-1, 1) for b in (-1, 1)]; R.box(0, .2, z, 1.56, .03, .8, 'steel', '#7d8689', bevel=.004); R.solid(0, 0, z, 1.7, 1.1, .9, 0, 'metal', cover=True)
    for a in range(9):
        for b in range(4):
            for c in range(2 + int(r.integers(3))): x, y, q = -.68 + a * .17, .772 + c * .075, z - .3 + b * .2; R.box(x, y, q, .15, .07, .17, 'paper', mixed('#8fa58a', '#a9b79c', r.random()), yaw=(r.random() - .5) * .1, bevel=.004); R.box(x, y + .001, q, .154, .071, .035, 'paper', '#ece4cc', bevel=0)
    [R.box(-.5 + i * .5, .235, z + (i % 2) * .08, .44, .36, .5, 'plastic', '#d8d2c0', yaw=.06 * (i - 1), bevel=.02) for i in range(3)]
    R.box(0, 1.0, Z2 - .17, 2.6, .05, .34, 'oak', '#a98558', bevel=.008); [R.box(s * 1.0, .84, Z2 - .1, .04, .16, .2, 'steel', '#7d8689', bevel=.003) for s in (-1, 1)]; R.spot((0, VH - .1, Z2 - 1.0), (0, -.85, .5), 9, '#ffe0b0', 42, .5, .05)   # an empty shelf. For the time being
def points(R):
    P = lambda n, x, z, yaw=0, k='stand': R.point(n, x, 0, z, yaw, kind=k)
    P('entry', 0, 1.4); P('chair', 0, 11.5, PI); P('lockA', 4.5, 18.9); P('lockB', -4.5, 18.9); P('door', -1.9, 18.7); P('inside', 0, 22.0); P('far', -11.6, 4.0, PI / 2)
    for i in range(8): P(f'shelf{i}', 3.1 if i % 2 == 0 else -3.1, 21.4 + (i >> 1) * 1.9, PI / 2 if i % 2 == 0 else -PI / 2)
    for i, (x, z, q) in enumerate(((6, 6.5, 2.2), (-6, 9.0, -2.4), (7, 13.4, 1.2), (-7.5, 14.5, -1.0))): P(f'guard{i}', x, z, q)
def make():
    R = Room('quiet', at=(210.6, -1003.6, PI), props=['home'], h=H, name='The Quiet Room'); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .05, .05, .05]), np.array([X - .05, H - .05, Z2 - .05])); R.probe = (0, 1.8, 10.5)
    R.solid(0, -.4, 15.2, 2 * X + 1, .4, 31.4, 0, 'stone'); R.solid(0, H, 10, 2 * X + 1, .3, 21, 0, 'stone'); R.solid(0, VH, 25.6, 2 * VX + .6, .3, 9.6, 0, 'stone')   # nothing under it but 380 m of air
    white(R); door(R); vault(R); points(R); return R
