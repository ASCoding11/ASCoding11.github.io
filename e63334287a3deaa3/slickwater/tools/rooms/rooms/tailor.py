"""East 63rd Street, two shops in one tenement front: Seams Likely, a tailor, and beside it A Little Off, a barber. Behind both runs the tailor's workroom, so whoever goes in by one
can come out by the other. The story's 'golden-gull' (js/story/m05.js) finds its suit here: shop.clever is the fitting mirror, shop.tailor whoever sells it."""
from kit import *; from stuff import *; from grand import *; from art import hang, urn
from front import *; from cloth import *
XR, XL = -6.45, 6.45; H = 4.05; C0 = 3.5; XD = -1.5; ZW = 8.7; ZB = 12.4; WD = '#5b3d26'; WL = '#7d5a3a'; GRN = '#2f4438'; CRM = '#e2d8c2'
SUIT = ['#1c2430', '#2c2e32', '#43382d', '#17191c', '#55585b', '#2a2f2a', '#332426']
def mirrorlit(R, x, z, yaw, w, h, y):   # a barber's mirror with bulbs up its sides
    with R.frame(x, y, z, yaw):
        R.box(0, 0, .02, w, h, .04, 'walnut', WD, bevel=.01); R.mirror((-w / 2 + .11, .05, .0415), (w / 2 - .11, .05, .0415), (w / 2 - .11, h - .05, .0415), (-w / 2 + .11, h - .05, .0415), eye=1.62 - y)
        for s in (-1, 1): [R.lathe([(0, -.03), (.02, -.025), (.031, 0), (.024, .022), (0, .032)], s * (w / 2 - .055), .12 + i * (h - .24) / 3, .07, 'paint', '#fff3dc', 10, glow=2.2) for i in range(4)]; R.spot((s * (w / 2 - .05), h * .55, .14), (0, -.25, 1), 2.6, '#ffe6c0', 80, .8)
def make():
    R = Room('tailor', at=(1257.0, -1697.8, 3.14159), props=['garage', 'home', 'food'], h=C0, name='Seams Likely'); r = R.rng
    R.hole = dict(w=13.1, h=H); R.inside = (np.array([XR + .05, .05, .35]), np.array([XL - .05, C0 - .05, ZB - .05])); R.probe = (2.6, 1.7, 4.4)
    # ---- two fronts
    sg = namesign('SEAMS  LIKELY', 1500, 170, GRN, '#e6c98a', 'PlayfairDisplay', .74); front(R, XD + .05, XL, H, C0, [(-1.1, 1.75), (3.45, 6.1)], (2.0, 3.2), ('paint', CRM), ('out:paint', GRN), '#1f2f27', (.5, 3.1), sg, GRN, '#1a2a22', 'paint', '#b08a44', n=1, rows=1, dh=2.4, names=('street',), edge=(XD, 6.52), style='glazed')
    sg = namesign('A  LITTLE  OFF', 760, 150, '#f2ede0', '#a11d20', 'AbrilFatface', .66); front(R, XR, XD - .05, H, C0, [(-4.45, -1.95)], (-6.0, -4.95), ('subway', '#e9ece8'), ('out:paint', '#f2ede0'), '#a11d20', (.6, 3.1), sg, '#f2ede0', '#a11d20', 'paint', '#a11d20', n=2, rows=1, dh=2.4, names=('barber',), edge=(-6.52, XD), style='glazed'); pole(R, -4.7, 1.75, -.26)
    for (s, x, w, y, c, f, hh) in (('ALTERATIONS  ·  REPAIRS  ·  SECOND CHANCES', .32, 2.3, .72, '#e6c98a', 'PlayfairDisplay', .1), ('SUITS FOR WEDDINGS, COURT AND BOTH', 4.78, 2.2, .72, '#e6c98a', 'PlayfairDisplay', .1)):
        im = Image.new('RGB', (900, 40), '#20302a'); d = ImageDraw.Draw(im); text(d, (450, 21), s, fit(d, s, f, 870, 30), c); q = R.decal(im, (x + w / 2, .53, -.064), (x - w / 2, .53, -.064), (x - w / 2, .53 - hh, -.064), (x + w / 2, .53 - hh, -.064), size=(420, 19)); q.out = True
    # ---- the tailor's: panelling below, green above, herringbone, brass
    W = ('paint', '#6f8272'); da = dict(h=C0, dado=(1.05, 'walnut', WD, WL)); R.wall((XL, .3), (XL, .3), *W, h=C0) if False else None
    R.wall((XD, .3), (XD, ZW), 'subway', '#e9ece8', h=C0, th=.0) if False else None
    R.wall((XL, ZW), (XL, .3), *W, **da); R.wall((XD, .3), (XD, ZW), *W, th=.1, back=('subway', '#e9ece8'), **da); R.wall((XD, ZW), (XL, ZW), *W, th=.1, back=('plaster', '#cfc7b4'), holes=[(5.9, 6.8, 0, 2.1)], jamb=('walnut', WD), **da)
    R.poly([(XD, .02), (XL, .02), (XL, ZW), (XD, ZW)], 0, 'herring', '#8a5a34'); R.poly([(XD, .3), (XL, .3), (XL, ZW), (XD, ZW)], C0, 'plaster', '#d8cfb8', up=False)
    [pendant(R, x, C0, z, .85, .26, '#b08a44', 6.6, '#fff0d8') for x, z in ((.3, 2.6), (2.6, 2.6), (4.9, 2.6), (.3, 5.9), (4.9, 5.9))]; [downlight(R, x, C0, z, 5, '#fff2e0', angle=60) for x, z in ((.3, 1.0), (4.8, 1.0), (2.6, 7.7), (.6, 7.9), (4.4, 7.9))]
    R.box(2.6, .003, 4.2, 2.6, .012, 5.2, 'carpet', '#35191a', bevel=0); [R.box(2.6 + s * 1.24, .006, 4.2, .05, .012, 5.1, 'carpet', '#c9a35a', bevel=0) for s in (-1, 1)]
    # the windows: a raised floor and three well-dressed people without heads
    for x, w, L in ((.32, 2.75, (('#26303f', '#efece2', '#6d1f26', -.7), ('#6b6f73', '#cfdbe6', '#23364a', .65))), (4.78, 2.6, (('#1f2226', '#f4f1ea', '#1f2226', -.6), ('#5a4a3a', '#efe6cf', '#3f5a4a', .62)))):
        R.box(x, 0, .72, w, .42, .8, 'walnut', WD, bevel=.008, solid='wood'); R.box(x, .42, .72, w - .06, .012, .76, 'velvet', '#3d1418', bevel=0); [dummy(R, x + a, .68, PI + a * .25, t, s, c, y=.43, h=1.38, solid=False) for t, s, c, a in L]; shoes(R, x, .435, .5, PI, 2, ['#3a1d10', '#17120f'], .32)
        [R.spot((x + a, 3.3, .95), (0, -.95, -.18), 8, '#fff0d8', 58, .5) for a in (-.65, .65)]
    # along the left wall: two tiers of jackets under a shelf of hats that went out; a rail in the middle
    with R.frame(XL, 0, 4.7, -PI / 2):
        L = 5.4; [R.box(0, y, .3, L, .035, .6, 'walnut', WL, bevel=.006) for y in (.08, 2.42)]; [R.box(-L / 2 + i * L / 3, 0, .3, .04, 2.44, .6, 'walnut', WD, bevel=.005) for i in range(4)]; R.solid(0, 0, .3, L, 2.44, .6, 0, 'cloth')
        for i in range(3):
            x = -L / 2 + (i + .5) * L / 3
            if i == 1:
                [R.box(x, .45 + j * .42, .3, L / 3 - .05, .025, .56, 'walnut', WL, bevel=.004) for j in range(5)]; [shirts(R, x - .62 + k * .31, .475 + j * .42, .32, 0, int(3 + 4 * r.random()), ['#efece2', '#c9d8e8', '#e8d3d0', '#dfe3d2', '#efece2', '#a9bccf'][int(r.integers(6))], r) for j in range(5) for k in range(5)]
            else: rail(R, x, .32, 0, L / 3 - .08, [SUIT[(i + k) % 7] for k in (0, 3, 1, 4)], y=1.98, post=False, seed=5 + i); shoes(R, x, .118, .36, 0, 5, ['#3a1d10', '#17120f', '#5a2c18'], .32)
        [cardbox(R, -L / 2 + .35 + i * .52, 2.455, .3, .42, .2 + .06 * (i % 3), .42, .06 * (i % 3 - 1), tint=('#d9cfb8', '#7a4038', '#3a4a42')[i % 3], tape=False) for i in range(10)]
    rail(R, 5.0 - .55, 5.6, PI / 2, 2.0, SUIT[:4], y=1.42, seed=21); R.solid(4.45, 0, 5.6, .5, 1.5, 2.0, 0, 'cloth', cover=True)
    # the right wall: bolts of cloth to the ceiling, then the cutting table
    with R.frame(XD, 0, 4.0, PI / 2):
        L = 3.9; [R.box(0, y, .24, L, .035, .48, 'walnut', WL, bevel=.006) for y in (.1, .62, 1.14, 1.66, 2.18, 2.7)]; [R.box(-L / 2 + i * L / 4, 0, .24, .04, 2.74, .48, 'walnut', WD, bevel=.005) for i in range(5)]; R.solid(0, 0, .24, L, 2.74, .48, 0, 'cloth')
        cl = SUIT + ['#6f7377', '#a89a80', '#1f2c3a', '#4a2f2a', '#29382f', '#8a7f68']
        for i in range(4):
            for j in range(5):
                k = 3 + int(r.integers(3)); [bolt(R, -L / 2 + (i + .5) * L / 4, .135 + j * .52 + (.13 if q > 3 else 0), .1 + (q % 4) * .125 if q < 4 else .16 + (q - 4) * .125, 0, cl[int(r.integers(len(cl)))], L / 4 - .1, .06) for q in range(k)]
    tx, tz = .55, 5.0; R.box(tx, .86, tz, 1.15, .05, 2.5, 'walnut', WL, bevel=.01); [R.box(tx + a * .5, 0, tz + b * 1.15, .09, .86, .09, 'walnut', WD, bevel=.008) for a in (-1, 1) for b in (-1, 1)]; R.box(tx, .28, tz, 1.0, .03, 2.3, 'walnut', WD, bevel=.005); R.solid(tx, 0, tz, 1.15, .91, 2.5, 0, 'wood', cover=True)
    R.box(tx - .05, .912, tz - .5, .82, .008, .95, 'wool', '#3b3d42', yaw=.06, bevel=0); [R.box(tx + .02, .921, tz - .5 + a, .5, .002, .012, 'paper', '#f4f1e6', yaw=.2 + a, bevel=0) for a in (-.25, .02, .3)]; bolt(R, tx, .912, tz - 1.08, .05, '#3b3d42', .8, .07); ties(R, tx + .25, .912, tz + .85, PI / 2, ['#6d1f26', '#23364a', '#c9a35a', '#3f5a4a', '#5a2a4a', '#1f2226', '#a85a2a']); [bolt(R, tx - .1, .31, tz - .8 + i * .2, .1 * (i % 3 - 1), cl[i], .8, .075) for i in range(8)]
    R.tube([(tx - .3, .925, tz + .2), (tx - .1, .925, tz + .3), (tx + .15, .925, tz + .18), (tx + .3, .925, tz + .32)], .006, 'paper', '#e8c93a', n=4); [R.box(tx + .34, .915, tz + a, .2, .006, .035, 'steel', yaw=s, bevel=0) for a, s in ((-.12, .25), (-.1, -.25))]
    # the counter and the till at the back, the three-fold mirror on its step, the fitting rooms
    cx, cz = .75, 7.35; R.box(cx, 0, cz, 2.0, .98, .55, 'walnut', WD, bevel=.008, solid='wood', cover=True); R.box(cx, .98, cz, 2.1, .045, .64, 'walnut', WL, bevel=.01); [R.box(cx - .66 + i * .66, .14, cz - .285, .58, .7, .02, 'walnut', WL, bevel=.008) for i in range(3)]; R.prop('CashRegister_01', cx + .5, 1.025, cz + .02, PI); desk_lamp(R, cx - .75, 1.025, cz, 2.2); R.box(cx - .25, 1.025, cz - .05, .3, .02, .22, 'leather', '#3a1f18', yaw=.1, bevel=.004)
    wallpic(R, sign(420, 200, '#efe6cf', [('MEASURE TWICE', 'AbrilFatface', GRN, .3, .2), ('PAY ONCE', 'AbrilFatface', GRN, .66, .2)], GRN), .75, 2.25, ZW, 1.2, .57, PI, size=(420, 200))
    R.box(3.0, 0, 7.75, 1.7, .16, 1.0, 'walnut', WL, bevel=.012, solid='wood'); R.box(3.0, .16, 7.75, 1.6, .008, .92, 'carpet', '#35191a', bevel=0); tallmirror(R, 3.0, ZW - .22, PI, .85, 2.1, .17, WD); [tallmirror(R, 3.0 + s * .74, ZW - .48, PI + s * .85, .7, 2.1, .17, WD) for s in (-1, 1)]; R.solid(3.0, .16, ZW - .2, 1.9, 2.1, .3, 0, 'glass')
    # (its door to the workroom is at x 4.4 .. 5.3)
    door(R, 'work', XD + 6.35, ZW + .05, 0, .86, 2.06, 'panel', WL, 'walnut', side=1); frame(R, XD + 6.35, ZW + .05, 0, .9, 2.1, .12, WD, 'walnut')
    R.prop('ArmChair_01', 5.72, 0, 7.95, PI + .4); hang(R, 'fields', 5.95, 2.0, ZW, .7, .9, PI, 9, 'gilt', label=False); dummy(R, 1.75, 2.35, PI + .3, '#33262a', '#f4f1ea', '#a8843f'); dummy(R, 3.65, 3.0, PI - .5, '#2f352e', '#efe6cf', '#5a1a20')
    # ---- the barber's: white tiles, check floor, two chairs, one of them always waiting
    BW = ('subway', '#cfd2cc'); R.wall((XD - .1, ZW), (XD - .1, .3), *BW, h=C0, th=.001, solid=None); R.wall((XR, .3), (XR, ZW), *BW, h=C0); R.wall((XR, ZW), (XD - .1, ZW), *BW, h=C0, th=.1, back=('plaster', '#cfc7b4'), holes=[(.6, 1.5, 0, 2.1)], jamb=('paint', '#7a1a1c')); R.poly([(XR, .02), (XD - .02, .02), (XD - .02, ZW), (XR, ZW)], 0, 'check', '#ffffff'); R.poly([(XR, .3), (XD - .05, .3), (XD - .05, ZW), (XR, ZW)], C0, 'ceiling', '#e9e6dc', up=False)
    [strip(R, -4.0, C0, z, 0, 1.5, 7.5, '#fff0dc') for z in (2.4, 5.2, 7.6)]; [R.box(xs, 2.35, ZW / 2 + .15, .02, .07, ZW - .3, 'paint', '#7a1a1c', bevel=0) for xs in (XR + .011, XD - .112)]
    for z in (3.2, 5.5):
        mirrorlit(R, XR, z, PI / 2, 1.35, 1.15, 1.12); R.box(XR + .2, .86, z, .4, .05, 1.5, 'marble', '#efece6', bevel=.01); R.box(XR + .18, .3, z, .34, .56, 1.3, 'paint', '#7a1a1c', bevel=.01, solid='wood'); [R.box(XR + .355, .36, z + a, .012, .44, .58, 'paint', '#f2ede0', bevel=.004) for a in (-.32, .32)]; barberchair(R, -4.75, z, PI / 2 * -1)
        for i, (c, hh) in enumerate((('#2b6f8a', .19), ('#c98a2a', .15), ('#3f7a4a', .21), ('#8a2a3a', .16), ('#dfe8ec', .18))): bottle(R, XR + .12, .91, z - .55 + i * .1, c, hh, .026)
        R.cyl(XR + .2, .91, z + .3, .045, .15, 'plastic', '#5aa8c8', n=14); [R.box(XR + .19 + .015 * i, .98, z + .3, .012, .13, .025, 'plastic', '#1c1c1c', bevel=0, tilt=.06 * i) for i in range(3)]; [R.tube([(XR + .3, .925, z + .5 + i * .05), (XR + .16, .925, z + .52 + i * .05)], .008, 'chrome', n=5) for i in range(3)]
    [dchair(R, XD - .55, z, -PI / 2, '#7a1a1c') for z in (2.1, 2.75, 3.4, 4.05)]; [R.solid(XD - .55, 0, z, .5, .85, .5, 0, 'metal', cover=True) for z in (2.1, 2.75, 3.4, 4.05)]; R.prop('side_table_01', XD - .5, 0, 1.45, 0); R.prop('potted_plant_01', XD - .5, 0, 7.9, 1.2, s=1.2); R.prop('wall_clock', XD - .11, 2.75, 5.2, -PI / 2, foot=False)
    wallpic(R, sign(420, 620, '#f4efe2', [('PRICES', 'AbrilFatface', '#7a1a1c', .1, .1), ('Haircut  $22', 'AlfaSlabOne', '#1a2430', .26, .065), ('Shave  $18', 'AlfaSlabOne', '#1a2430', .37, .065), ('Both  $30', 'AlfaSlabOne', '#1a2430', .48, .065), ('Opinions  free', 'AlfaSlabOne', '#1a2430', .59, .065), ('Good opinions  $5', 'AlfaSlabOne', '#1a2430', .70, .065), ('Eyebrows  ask nicely', 'AlfaSlabOne', '#1a2430', .81, .058)], '#7a1a1c'), XD - .101, 1.72, 5.6, .75, 1.1, -PI / 2, size=(230, 340)); hang(R, 'stripes', XD - .1, 1.75, 6.9, .7, .9, -PI / 2, 4, 'black', label=False)
    R.box(-3.4, 0, 7.6, 1.5, .95, .5, 'paint', '#7a1a1c', bevel=.01, solid='wood', cover=True); R.box(-3.4, .95, 7.6, 1.6, .045, .6, 'marble', '#efece6', bevel=.01); R.prop('retro_multimeter', -3.0, .995, 7.6, PI) if False else None; R.prop('jug_01', -3.95, .995, 7.6, .5); [R.box(-3.35, .995 + i * .035, 7.58, .4, .032, .26, 'rug', '#f2f2ee', bevel=.012) for i in range(5)]
    door(R, 'back', XR + 1.05, ZW + .05, 0, .86, 2.06, 'panel', '#7a1a1c', side=1); frame(R, XR + 1.05, ZW + .05, 0, .9, 2.1, .12, '#f2ede0')
    # ---- behind both: the workroom. Machines, the press, a safe behind next week's trousers
    P = ('plaster', '#cfc7b4'); R.wall((XL, ZB), (XL, ZW + .1), *P, h=C0); R.wall((XR, ZW + .1), (XR, ZB), *P, h=C0); R.wall((XR, ZB), (XL, ZB), *P, h=C0); R.wall((XL, ZW + .1), (XR, ZW + .1), *P, h=C0, solid=None, th=.001, holes=[(XL - XD - 6.8, XL - XD - 5.9, 0, 2.1, 'nojamb'), (XL - XR - 1.5, XL - XR - .6, 0, 2.1, 'nojamb')])
    R.poly([(XR, ZW - .06), (XL, ZW - .06), (XL, ZB), (XR, ZB)], 0, 'oldplanks', '#7a5c40'); R.poly([(XR, ZW + .1), (XL, ZW + .1), (XL, ZB), (XR, ZB)], C0, 'plaster', '#c4bca8', up=False); [strip(R, x, C0, 10.6, 0, 1.4, 17, '#f4f0e2', drop=.5) for x in (-4.4, -1.0, 2.2, 5.0)]
    for i, x in enumerate((-3.6, -1.6, .4)): table(R, x, ZB - .5, 0, 1.3, .75, .76, 'oak', '#8a6440'); sewing(R, x - .15, .76, ZB - .5, PI + .08 * (i - 1)); R.prop('SchoolChair_01', x, 0, ZB - 1.15 - .06 * i, .2 * (i - 1)); R.solid(x, 0, ZB - .5, 1.3, .8, .75, 0, 'wood', cover=True); desk_lamp(R, x + .5, .78, ZB - .4, 2.2); R.box(x - .15, .775, ZB - .72, .5, .01, .3, 'wool', SUIT[i + 1], yaw=.2, bevel=0)
    rail(R, 3.6, 10.4, 0, 2.6, ['#efece2', '#3b3d42', '#c2b190', '#22384a', '#6d3a30'], y=1.5, seed=9); R.solid(3.6, 0, 10.4, 2.6, 1.55, .5, 0, 'cloth', cover=True); safebox(R, 5.4, ZB, PI); rack(R, XR + .02, 11.0, PI / 2, 1.8, .45, 2.1, 5, solid='metal'); [bolt(R, XR + .27, .14 + j * .49, 10.45 + i * .27, 0, cl[(i * 3 + j) % len(cl)], .4, .1) for i in range(5) for j in range(4)]; dummy(R, 2.0, 11.6, PI + .5, '#8a8f94', None, None); dummy(R, -5.2, 9.5, -.8, '#c2b190', '#efece2', None)
    # paper patterns on their hooks, a wall of thread, the week's orders
    with R.frame(-1.6, 0, ZB, PI):
        R.box(0, 1.28, .05, 4.6, .03, .1, 'walnut', WL, bevel=.004); [R.box(-2.2 + i * .115, 1.31, .055, .05, .085, .05, 'velvet', ['#6d1f26', '#23364a', '#c9a35a', '#3f5a4a', '#e9e4d8', '#1f2226', '#a85a2a', '#5a2a4a'][(i * 5 + i // 7) % 8], bevel=.012) for i in range(39)]
        R.box(1.5, 1.75, .012, 1.5, 1.0, .02, 'corkboard', None, bevel=.004); [R.box(1.5 - .58 + (i % 5) * .29, 1.83 + (i // 5) * .3, .024, .16, .21, .002, 'paper', ('#efe9da', '#d9cfae', '#cfdbe6')[i % 3], tilt=0, bevel=0) for i in range(15)]
    with R.frame(1.7, 0, ZW + .101, 0):
        R.tube([(-1.5, 2.2, .06), (1.5, 2.2, .06)], .012, 'steel', n=6); [R.quad((x - w / 2, 2.17 - h + .06, .06 + .012 * (i % 2)), (x + w / 2, 2.17 - h, .06 + .012 * (i % 2)), (x + w / 2 - .04, 2.17, .06), (x - w / 2 + .05, 2.17, .06), 'paper', '#b89a68', two=True) for i, (x, w, h) in enumerate(((-1.25, .34, 1.0), (-.8, .4, .8), (-.32, .3, 1.1), (.1, .38, .7), (.55, .33, .95), (1.0, .4, 1.05), (1.36, .24, .6)))]
    R.box(-.6, 0, 9.25, 1.3, .84, .5, 'paint', '#dfe3e0', bevel=.03, solid='wood', cover=True); R.box(-.6, .84, 9.25, 1.5, .06, .42, 'wool', '#b8bcc0', bevel=.025); loft(R, [(.905, .06, .13), (.93, .058, .12), (.955, .03, .09)], 'chrome', None, 12) if False else None; wallpic(R, sign(420, 220, '#f2e6a8', [('PINS ARE NOT', 'Oswald', '#222222', .3, .22), ('BREAKFAST', 'Oswald', '#222222', .68, .26)]), -.6, 2.1, ZB, .8, .42, PI, size=(150, 78)); R.prop('ladder_sectioned_01', 5.9, 0, 9.2, 1.2) if False else None
    for n_, x, z, q, kk in (('door', 2.6, -1.4, 0, 'street'), ('in', 2.6, 1.6, 0, 'stand'), ('fitting', 3.0, 6.75, 0, 'stand'), ('seller', 1.55, 6.35, 2.2, 'stand'), ('counter', cx, cz - .75, 0, 'stand'), ('clerk', cx, cz + .7, PI, 'stand'), ('till', cx + .5, cz + .7, PI, 'till'), ('safe', 5.4, ZB - 1.0, 0, 'stand'), ('workroom', 1.6, 9.7, 0, 'stand'), ('bdoor', -5.45, -1.4, 0, 'street'), ('chair', -4.0, 3.2, -PI / 2, 'stand'), ('barber', -4.0, 4.35, PI, 'stand'), ('bback', -5.4, 8.0, 0, 'stand'), ('out', 2.6, -1.4, PI, 'street')): R.point(n_, x, 0, z, q, kind=kk)
    return R
