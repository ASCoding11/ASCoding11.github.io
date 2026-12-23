"""Selvik, chapters 2 and 5: nine houses above a beach, a boathouse, a smithy, a quay, and the skerries out in the bay.
The sea is at +Z.   python selvik.py <raw> <out>"""
from land import *
RAW, OUT = sys.argv[1], sys.argv[2]
SK = [(-15, 74, 9, 3.4), (9, 93, 10, 3.0), (-17, 112, 11, 3.8), (13, 128, 9, 3.2), (-5, 150, 13, 4.6)]   # skerries: x, z, radius, height
def height(x, z):
    s = z + 4.0 * ns(x, z, 30, 1) + 1.2 * ns(x, z, 8, 2) + 5 * np.exp(-((x + 20) / 9) ** 2) * 0
    h = np.interp(s, [-70, -44, -22, -4, 10, 20, 27, 34, 44, 62, 90], [19, 13, 8.6, 5.6, 3.7, 2.3, 1.0, -.35, -2.4, -7, -9]) + .5 * ns(x, z, 20, 3) * sstep(24, 6, s) + .12 * ns(x, z, 5, 5)
    # two headlands hold the bay; the sea cuts under them
    d = np.abs(x) - (50 + 6 * ns(x, z, 24, 6)); hd = sstep(-6, 10, d) * sstep(70 + 9 * ns(x, z, 15, 8), 46, z); h = np.maximum(h, -9 + hd * (22 + 5 * ns(x, z, 18, 7)))
    for i, (cx, cz, r, k) in enumerate(SK): q = np.hypot((x - cx) / 1.15, z - cz) + 2.2 * ns(x, z, 9, 20 + i) + .8 * ns(x, z, 3.5, 40 + i); h = np.maximum(h, -9 + (9 + k + .5 * ns(x, z, 4, 30 + i)) * sstep(r + 3.5, r - 2.5, q))
    r = 1 - np.abs(ns(x, z, 170, 9, 5)); m = np.maximum(sstep(-60, -300, z), sstep(110, 380, np.abs(x)) * sstep(460, 140, z)); return np.maximum(h, -9 + m * (180 * r ** 3 + 40 * ns(x, z, 70, 10) + 14))
def cover(x, z, h, ny):
    paths = [(-34, -26), (-20, -14), (-6, -5), (4, 4), (12, 14), (19, 22)], [(-6, -5), (-14, 8), (-19, 20)], [(4, 4), (22, -8), (32, -22)], [(-6, -5), (-2, -26), (6, -40)]
    d = np.minimum.reduce([seg(x, z, p)[0] for p in paths]); mud = np.maximum.reduce([sstep(2.6, 1.0, d + 1.6 * ns(x, z, 5, 4)), sstep(8, 3.5, np.hypot(x - 9, z - 7) + 2 * ns(x, z, 5, 6)), sstep(9, 4, np.hypot(x + 6, z + 5) + 3 * ns(x, z, 6, 7))])
    return mud * .85 * (h > 1.6), np.maximum(sstep(2.7, 1.7, h + .6 * ns(x, z, 6, 5)) * (z < 60), sstep(1.4, .5, h)), 0 * x
L = Land('selvik', (-72, -62, 72, 172), height, cover, far=1100, farcell=22., grass=(.78, .80, .66))

# ---------------------------------------------------------------- things there are many of
L.proto('cask', cask(), .3, .3, .74, frail='wood'); L.proto('basket', basket(.26, .32), .25, .25, .32, frail='wood'); L.proto('bench', bench(2.0), 1.0, .18, .5, frail='wood'); L.proto('birch', birch(5.2, 4), .12, .12, 4, mat='wood'); L.proto('leaves', leaves(5.2, 4, paint(0x7a8040)), cast=0)

# ---------------------------------------------------------------- the houses. Ragna's is the long one
GAP[.5] = 1.7
R = L.flat(-17, -21, 5, -10, None, 5); L.house(-6, -15.5, math.pi / 2, 18, 6.2, 2.0, 5.2, doors=((.5, -1),), roof='turf', walls='plank', y=R)
for x, z, yaw, l, w, ro, wa in ((-27, -19, 1.2, 11, 5, 'turf', 'turf'), (-38, -8, .5, 9, 4.6, 'turf', 'stone'), (-31, 4, 1.7, 10, 4.8, 'thatch', 'daub'), (20, -13, 1.45, 11, 5, 'thatch', 'plank'), (33, -4, .4, 9, 4.6, 'turf', 'turf'), (36, -24, 1.1, 11, 5, 'shake', 'plank'), (10, -31, 1.7, 10, 5, 'turf', 'stone'), (-16, -36, 1.4, 11, 5, 'thatch', 'daub')):
    L.flat(x - 4.5, z - 4.5, x + 4.5, z + 4.5, None, 4); L.house(x, z, yaw, l, w, 1.8, 4.3, doors=((0, -1),), roof=ro, walls=wa)
    a, b = math.sin(yaw), math.cos(yaw); L.stand(woodpile(2.2), x + a * (l / 2 - 1.4) - b * (w / 2 + .75), z + b * (l / 2 - 1.4) + a * (w / 2 + .75), yaw + math.pi / 2, 1.1, .3, .9, mat='wood')
# the boathouse: its wide door to the sea
by = L.flat(-26, 13, -14, 20, 2.6, 3); L.house(-20, 16.5, math.pi / 2, 12, 5.6, 2.3, 5.0, doors=((.5, -1),), roof='shake', y=by)
# the smithy: a roof on six posts
sy = L.flat(5, 2, 14, 10, 4.3, 3); sm = [post(2.7, .11, carve=False).at(x, 0, z) for x in (-3, 0, 3) for z in (-2.1, 2.1)] + [box(6.8, .1, 3.2, SHAKE, tone(.9), bev=.01).at(0, 3.42, s * 1.36, 0, s * .52) for s in (-1, 1)] + [box(6.4, .16, .16, TIMBER, OAK).at(0, y, z) for y, z in ((2.7, -2.1), (2.7, 2.1), (4.05, 0))] + [box(1.9, .8, 1.2, STONE, tone(.8), bev=.04).at(-1.7, .4, -1.0), bellows().at(-2.9, 0, .4, .4), anvil().at(.7, 0, .1), tub(.36, .5).at(2.2, 0, -.6), bench(1.8, .85, .5).at(1.6, 0, -1.7)]
L.put(join(sm), 9.5, 6, 0, sy); [L.solid(9.5 + x, 6 + z, sy, sy + 2.7, .12, .12, mat='wood') for x in (-3, 0, 3) for z in (-2.1, 2.1)]; L.solid(7.8, 5, sy, sy + .8, .95, .6, mat='stone', kind='forge'); L.solid(10.2, 6.1, sy, sy + .74, .22, .22, mat='iron', kind='anvil'); L.solid(11.7, 5.4, sy, sy + .5, .36, .36, mat='wood'); L.solid(9.5, 6, sy + 3.2, sy + 3.6, 3.4, 2.4, mat='wood', kind='roof', nocol=1)

# ---------------------------------------------------------------- the quay: planks on piles, iron posts, masts either side of it
QX = 20
for i in range(20): L.put(join([box(3.2, .07, .34, PLANKS, tone(.72 + .06 * (i * 7 % 5)), bev=.01).at(0, 0, j * .37 - .55) for j in range(4)]), QX, 21.6 + i * 1.5, 0, 1.12)
for i in range(10): [L.put(pierpost(4.4), QX + s * 1.65, 23 + i * 3, i, -2.9) for s in (-1, 1)]
L.solid(QX, 36, .6, 1.16, 1.65, 15.2, mat='wood', kind='jetty', deck=1); L.solid(QX, 20.4, .5, .85, 1.6, .7, mat='wood', deck=1)
IR = [(QX - 1.35, 33), (QX + 1.35, 41), (QX - 1.35, 49.6)]
for x, z in IR: L.put(ironpost(1.5), x, z, 0, 1.12); L.solid(x, z, 1.1, 2.6, .12, .12, mat='iron', kind='iron')
L.put(coil(.34), QX + 1, 47.2, 0, 1.16); L.inst('cask', QX + 1.1, 30, 0, 1, 1.16); L.inst('cask', QX + 1.05, 31, 1, 1, 1.16); L.inst('basket', QX - 1.1, 37, 1, 1, 1.16)
for x, z, y, k in ((QX - 4.6, 37, .06, 9.5), (QX + 4.8, 34, math.pi - .1, 8.4), (-7, 38, .3, 7.5)): L.put(ship(k, k * .27, .95, 1.1, tint=(PINE, TAR, OAK)[int(k) % 3], furl=True, shields=0, heads=False), x, z, y, -.42); L.solid(x, z, -.8, .75, k * .11, k * .40, y, mat='wood', kind='ship')
MAST = [(QX - 4.6, 5.6, 37), (QX + 4.8, 5.2, 34), (-7, 5, 38)]

# ---------------------------------------------------------------- the beach and the yards: racks, nets, boats drawn up, a table out of doors
for x, z, y in ((-6, 19, .15), (-1.2, 20.5, -.1), (30, 10, .5), (-34, 18, -.3)): L.stand(rack(4.5, 2.2, seed=int(x) % 7), x, z, y, 2.3, .6, 2, y=None, mat='wood', nocol=1)
L.put(netdrape(3.4, 1.5), 27, 17, .3); L.put(netdrape(3., 1.4, seed=5), -10.5, 13.5, .9)
for x, z, y, r in ((-10, 25.5, 2.7, .25), (33, 21, .6, -.3)): L.put(ship(5.4, 1.5, .55, .6, mast=False, heads=False, shields=0, tint=OAK, n=5), x, z, y, L.H(x, z) - .08, 0, r); L.solid(x, z, L.H(x, z) - .3, L.H(x, z) + .7, .6, 2.3, y, mat='wood', kind='ship')
ty = L.flat(-13, -9, 1, -2, None, 3); L.stand(table(3.4, .78, .9), -6, -5.4, 0, 1.7, .45, .8, ty, mat='wood', kind='table'); L.inst('bench', -6, -4.4, 0, 1.6, ty); L.inst('bench', -6, -6.4, 0, 1.6, ty); L.put(join([bowl().at(x, .79, z) for x, z in ((-1.1, .2), (-.2, -.2), (.7, .22), (1.3, -.15))] + [loaf().at(.2, .84, .05), pot(.2, .24).at(-.6, .79, 0)]), -6, -5.4, 0, ty, fine=True); L.put(hearth(1.6, 1.2, 3), -10.6, -5.4, .3, ty)
L.stand(cart(), 26, 1, 2.2, .7, 1.1, 1, mat='wood'); L.stand(loom(), 14.6, -9.6, 1.5, .7, .2, 1.8, mat='wood'); L.stand(anchor(1.0), 16.6, 18.5, .7, .3, .3, .8, mat='iron')
for i, (x, z) in enumerate(((-3.8, 9.5), (-3.1, 9.9), (15.8, 9.4), (15.2, 10), (24.6, 19.4), (25.2, 19.9), (-13.4, 20.4), (-12.8, 21), (-24.5, -12), (17, -7.5), (3.8, -9.6))): L.inst('cask', x, z, i, 1)
for i, (x, z) in enumerate(((-7.7, 17.6), (-3, 18.6), (28.2, 11.8), (-12, 12), (13.9, 3.2))): L.inst('basket', x, z, i, 1)
for x, z in ((-13, -2), (3, -4), (15, 12), (-14.5, 21.5), (24, -7), (-26, -6), (16.6, 21.6)): L.torch(x, z, 1.75)
L.fencing([(-44, 10), (-40, 16), (-31, 17)]); L.fencing([(-22, -26), (-8, -24.5), (2, -25)], seed=2); L.fencing([(26, -14), (30, -12)], seed=4); L.fencing([(40, 4), (39, 12)], seed=5)
L.stand(runestone(2.6), -1.5, 3.4, 2.9, .65, .25, 2.5); L.stand(carved(2.2), 21.9, 19.6, 0, .17, .08, 2.2, mat='wood')
r = np.random.default_rng(11)
for i, (x, z) in enumerate(((-42, -22), (-36, -34), (-4, -44), (18, -44), (44, -16), (43, -38), (-24, -46), (27, -36), (-45, 2), (0, -52))): k = .8 + .1 * (i % 5); L.inst('birch', x, z, i, k); L.inst('leaves', x, z, i, k)
def busy(x, z): return any(math.hypot(x - a, z - b) < c for a, b, c in ((-6, -9, 15), (9, 6, 9), (-20, 17, 12), (20, 30, 7), (-31, 4, 7), (-38, -8, 7), (-27, -19, 8), (20, -13, 8), (33, -4, 7), (36, -24, 8), (10, -31, 7), (-16, -36, 8), (2, 24, 9)))
for i in range(120):
    x, z = r.uniform(-60, 60), r.uniform(-56, 44); h = L.H(x, z); k = abs(r.normal()) * .42 + .14 + .8 * (abs(x) > 44) * r.random()
    if h < -1.2 or busy(x, z): continue
    L.put(rock(k, i % 9), x, z, x, h + k * .1); k > .55 and L.solid(x, z, h - .5, h + k * .6, k * .7, k * .7, x)
for i, (cx, cz, R_, _) in enumerate(SK):
    for j in range(9):
        a = j * .7 + i; q = R_ * r.uniform(.75, 1.05); x, z = cx + math.cos(a) * q * 1.15, cz + math.sin(a) * q; h = L.H(x, z); k = r.uniform(.6, 1.5)
        if h > -2: L.put(rock(k, (i + j) % 9, ROCK, tone(.8)), x, z, a, h + k * .05); L.solid(x, z, h - .5, h + k * .5, k * .7, k * .7, a)

# ---------------------------------------------------------------- what moves: Ragna's boat, the one still out, the drowned ship, her anchor, the longship of chapter 5
boat = lambda t: join([ship(5.8, 1.7, .62, .7, mast=False, heads=False, shields=0, tint=t, n=5, deck=False)])
L.moving('boat', (3.5, L.H(3.5, 15), 15), boat(PINE), yaw=.2); L.moving('boat2', (24, -.3, 66), boat(OAK), yaw=0);
L.moving('dship', (30, -.8, 90), ship(24, 5.0, 1.8, 2.8, tint=paint(0x23302c), sail=(paint(0x3a4a42), paint(0x26332e)), shields=6, thwarts=False), yaw=math.pi); L.moving('anchor', (0, -20, 0), anchor(2.1).damp(.7))
L.moving('lship', (QX - 5.4, -.6, 58), ship(15, 3.4, 1.3, 1.9, tint=TAR, furl=True, shields=0), yaw=0)
L.extra['iron'] = [[x, 2.5, z] for x, z in IR]; L.extra['mast'] = [list(m) for m in MAST]; L.extra['sk'] = [list(s) for s in SK]

# ---------------------------------------------------------------- places
for t_ in (('wake', -8.6, 22.2, 0), ('boat', 3.5, 15, .2), ('launch', 4.5, 28.6, 0), ('net', 0, 14, .4), ('barrel', 4.6, 19, 0), ('table', -6, -4.4, math.pi), ('smithy', 9.5, 9.6, math.pi), ('anvil', 10.2, 6.1, 0), ('forge', 7.8, 5, 0), ('f0', 17.4, 23.4, 0), ('f1', -19.5, 23.0, 0), ('f2', 13.8, 9.4, 0), ('village', -2, 0, 0), ('quay', QX, 24, 0, 1.16), ('quayEnd', QX, 48.6, 0, 1.16), ('hill', -2, -26, 0), ('sk0', *SK[0][:2], 0), ('sk1', *SK[1][:2], 0), ('sk2', *SK[2][:2], 0), ('sk3', *SK[3][:2], 0), ('sk4', *SK[4][:2], 0)): L.spot(*t_)
L.bake(RAW, OUT, quick='-q' in sys.argv, vc=1.6)
