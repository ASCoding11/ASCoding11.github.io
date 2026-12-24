"""Chapter 1, the last feast: a hall on a headland, its yard, the harbour with the iron chain, the clay flats, and the point over the ice.
You go from -Z to +Z.   python ch1.py <raw> <out>"""
from land import *
RAW, OUT = sys.argv[1], sys.argv[2]
ZB = [-90, -50, 0, 40, 60, 80, 100, 122, 146, 152]; HB = [14, 9, 7, 6, 4.4, 4.2, 4.4, 5.6, 10, 10]; WB = [60, 52, 40, 34, 27, 29, 32, 24, 15, 13]; SB = [0, 0, 0, 0, -2, -5, -7, -5, 0, 0]
def height(x, z):
    base = np.interp(z, ZB, HB); w = np.interp(z, ZB, WB); c = np.interp(z, ZB, SB); d = np.abs(x - c) + 5 * ns(x, z, 26, 1) + 1.6 * ns(x, z, 7, 2); d = np.maximum(d, (z - 152 + 3 * ns(x, z, 9, 4)) + w)
    s = sstep(w - 3, w + 7, d); h = (base + .7 * ns(x, z, 22, 3) + .18 * ns(x, z, 5, 5)) * (1 - s) - 9 * s
    # the harbour: ground runs down to a shallow shelf of the sea on the right hand
    hb = sstep(36, 46, z) * (1 - sstep(76, 86, z)) * sstep(8, 12, x); run = np.interp(x, [8, 14, 25, 29, 47, 58], [4.4, 3.4, .5, -.55, -.8, -6]) + .12 * ns(x, z, 6, 8); h = h * (1 - hb) + run * hb
    # mountains behind and across the water, ice in front
    r = 1 - np.abs(ns(x, z, 170, 9, 5)); m = np.maximum(sstep(-70, -330, z), sstep(150, 420, np.abs(x)) * sstep(420, 120, z)); h = np.maximum(h, -9 + m * (190 * r ** 3 + 40 * ns(x, z, 70, 10) + 16)); fl = ns(x, z, 26, 12, 3) + .5 * ns(x, z, 9, 13, 2); ice = sstep(186, 214, z) * sstep(260, 170, np.abs(x)); return np.where((ice > .2) & (fl > -.34 + .5 * (1 - ice)) & (h < .2), .32 + .1 * fl, h)
def cover(x, z, h, ny):
    d, _ = seg(x, z, [(7, -20), (13, -12), (8, 4), (6, 24), (4, 44), (0, 62), (-4, 84), (-7, 102), (-5, 122), (0, 146)]); y = np.hypot((x - 9) / 1.7, z - 8); mud = np.maximum.reduce([sstep(3.6, 1.2, d + 2.8 * ns(x, z, 6, 4)), sstep(9, 4, np.hypot(x - 8, z - 5) + 5 * ns(x, z, 6, 6)), sstep(5.5, 2.5, rect(x, z, 13, 4, 17, 32) + 3 * ns(x, z, 5, 9)), sstep(3.5, 1.5, rect(x, z, -13, 8, 8, 11) + 2.5 * ns(x, z, 4, 10)), sstep(27, 20, np.hypot(x + 7, z - 102) + 4 * ns(x, z, 7, 7))]); hb = sstep(38, 46, z) * (1 - sstep(74, 84, z)) * sstep(10, 15, x)
    return mud * .85, np.maximum(sstep(2.6, 1.2, h + .8 * ns(x, z, 6, 5)) * (z < 180), hb * sstep(3.4, 2.2, h)), ((z > 180) & (h > .1)) * 1.
L = Land('ch1', (-66, -56, 78, 160), height, cover, far=1100, farcell=22., grass=(.72, .80, .74))

# ---------------------------------------------------------------- things there are many of
L.proto('cask', cask(), .3, .3, .74, frail='wood'); L.proto('bench', bench(2.2), 1.1, .18, .5, frail='wood'); L.proto('table', join([table(3.2, .78, .9)] + [platter().at(x, .79, z) for x, z in ((-1.2, .1), (.1, -.15), (1.1, .12))] + [ham().at(-1.2, .86, .1, 1, 1.5), loaf().at(.1, .84, -.15), cheese().at(1.1, .8, .12)] + [cup().at(x, .79, z) for x, z in ((-.7, -.3), (-.4, .3), (.6, .28), (1.4, -.28))]), 1.6, .45, .9, frail='wood')
L.proto('chest', chest(), .5, .25, .5, frail='wood'); L.proto('birch', birch(6.5, 2), .12, .12, 5, mat='wood'); L.proto('leaves', leaves(6.5, 2, paint(0x5d6f3a)), cast=0)

# ---------------------------------------------------------------- the hall: 30 by 13, the door at its far end held open by a hammer, and one weak piece of wall
HX, HZ = -2, -28; HL, HW, WL_, RG = 30, 13, 3.0, 8.4; GAP[6.] = 1.75; hy = L.flat(HX - 8.5, HZ - 17, HX + 9, HZ + 17, 7.4, 6)
L.house(HX, HZ, 0, HL, HW, WL_, RG, doors=((6., 1), (0, 2)), y=hy)
P = lambda x, z: (HX + x, HZ + z)
wx = bow(HL, HW, 12 / HL, .18); wall = join([box(.10, WL_ - .1, .34, PLANKS, tone(.8 + .3 * (i % 3) / 2), bev=.01, grain=1).at(0, WL_ / 2, -1.58 + i * .35, 0, 0, .02 * (i % 2)) for i in range(10)] + [box(.14, .16, 3.5, TIMBER, OAK, bev=.02).at(-.08, y, 0) for y in (.7, 2.2)] + [shield(.44, a, b).at(-.16, 1.55, z, -math.pi / 2) for z, a, b in ((-1.05, MADDER, WELD), (0, UNDYED, BLACKW), (1.05, WELD, MADDER))])
px, pz = P(wx + .06, 6); L.moving('wall', (px, hy, pz), wall); L.solid(px, pz, hy, hy + WL_, .14, 1.75, mat='wood', kind='breakwall', frail='wood', dyn='wall')
door = join([box(.92, 2.2, .07, PLANKS, OAK, bev=.01, grain=1).at(.46, 1.1, 0), box(.8, .10, .10, IRON, IRONT, bev=.02).at(.44, .5, .02), box(.8, .10, .10, IRON, IRONT, bev=.02).at(.44, 1.7, .02)])
for s in (-1, 1): L.moving('door%d' % (s > 0), (HX + s * 1., hy, HZ + HL / 2 + .1), door if s < 0 else door.scale((-1, 1, 1)), yaw=0)
L.put(hearth(6, 1.3), *P(0, -3), 0, hy)
for z in (-5.4, -3, -.6): L.fire(HX, hy + .16, HZ + z, 1.25, 1.7, 15, abs_=True)
L.solid(*P(0, -3), hy, hy + .32, .75, 3.1, mat='stone', kind='hearth')
for z in (-9.5, -5.6, -1.7): # benches and tables down both sides
    for s in (-1, 1): x, zz = P(s * 4.6, z); L.inst('table', x, zz, math.pi / 2 + (0 if s > 0 else math.pi), 1, hy); L.inst('bench', x + s * .95, zz, math.pi / 2, 1, hy); L.inst('bench', x - s * .95, zz, math.pi / 2, 1, hy)
for x, z in ((-4.4, 8), (4.6, 10.6), (-4.9, 11.2)): L.inst('cask', *P(x, z), x, 1, hy)
L.put(join([box(1.2, .5, .9, CARVE, OAK, bev=.03).at(0, .25, 0), box(1.3, 1.9, .14, CARVE, OAK, bev=.03, grain=1).at(0, .95, -.42), rug(1.0, .7, MADDER).at(0, .5, 0)] + [post(2.4, .11).at(x * .72, 0, -.4) for x in (-1, 1)]), *P(0, -13.2), 0, hy); L.solid(*P(0, -13.4), hy, hy + 1.9, .75, .5, mat='wood')
cols = [MADDER, WELD, BLACKW, UNDYED]; n = 0
for s in (-1, 1): # twenty-nine shields, three of them on the weak wall
    for z in np.arange(-12.6, 13, 1.72):
        if s > 0 and 3.6 < z < 8.4 or n >= 26: continue
        x = s * (bow(HL, HW, z * 2 / HL, .18) - .08); L.put(shield(.44, cols[n % 4], cols[(n // 2 + 1) % 4]), HX + x, HZ + z, -s * math.pi / 2, hy + 2.0, fine=True); n += 1
for z in (-10.5, -2, 4, 11):
    for s in (-1, 1):
        if s > 0 and z == 4: continue
        x = s * (bow(HL, HW, z * 2 / HL, .18) - .2); L.put(sconce(), HX + x, HZ + z, -s * math.pi / 2, hy + 1.95); L.fire(HX + x - s * .22, hy + 2.38, HZ + z, .5, .95, 10, abs_=True)
for s in (-1, 1): L.put(hanging(1.6, 2.6, MADDER if s < 0 else WOAD, WELD), HX + s * 2.6, HZ - 14.6, 0, hy + .5)
for x, z, k in ((-1.6, -13.4, 0), (1.7, -12.9, 2)): L.put(chest(), *P(x, z), k, hy)

# ---------------------------------------------------------------- the yard
fy = L.flat(16, 6, 28, 34, 5.6, 4)
def burning(x, z, yaw, l=12, w=5.2):
    y = L.house(x, z, yaw, l, w, 1.9, 4.6, doors=((0, -1), (0, 2), (0, -2)), roof='shake', solidroof=True); c, s = math.cos(yaw), math.sin(yaw)
    for i, (a, t, k) in enumerate(((.5, -4.2, 2.6), (-.7, -1.2, 3.1), (.3, 2.0, 2.4), (-.4, 4.8, 1.9))): L.fire(x + a * c + t * s, y + 4.3 + .1 * i, z - a * s + t * c, k, 1.5 * k, 20, abs_=True)
burning(22, 12, .12); burning(24, 27, -.08, 11)
L.house(-17, 10, 1.35, 9, 4.6, walls='turf', roof='turf', doors=((0, -1),)); L.house(-15, 30, 1.7, 8, 4.4, walls='turf', roof='turf', doors=((0, -1),))
# a stone wall with a gap in it: somewhere to throw round
for x0, x1, z in ((-9, 1.2, 21), (5.2, 14.5, 21.6)):
    for i, x in enumerate(np.arange(x0, x1, .55)): [L.put(rock(.34 + .08 * ((i * 3 + j) % 3), (i + j) % 9, ROCK, tone(.9 + .2 * (i % 2)), .75, 1), x, z + .12 * math.sin(i * 1.7 + j), i, L.H(x, z) + .18 + j * .40) for j in range(4)]
    L.solid((x0 + x1) / 2, z, L.H((x0 + x1) / 2, z) - .5, L.H((x0 + x1) / 2, z) + 1.6, (x1 - x0) / 2, .34, mat='stone', kind='wall')
for i, (x, z) in enumerate(((12, -4), (12.8, -4.3), (12.4, -3.5), (-6.5, 14), (-7.2, 14.4), (15.5, 20), (3, 33), (3.7, 33.3), (3.4, 32.6), (-3.5, 40), (13, 4))): L.inst('cask', x, z, i, 1)
for z in (-4, -3.7): L.inst('cask', 12.4, z, z, .95, L.H(12.4, z) + .74) if z == -4 else None
L.stand(cart(), -4, 8, 1.1, .7, 1.1, 1, mat='wood'); L.stand(woodpile(2.4), 14.6, -14, 0, 1.25, .3, .95, mat='wood'); L.stand(rack(4.5, 2.2), -11, 38, .4, 2.3, .7, 2, mat='wood', nocol=1); L.stand(rack(4.5, 2.2, seed=4), 9, 38, -.3, 2.3, .7, 2, mat='wood', nocol=1)
L.stand(post(5, .24), 8, -9, 0, .26, .26, 5, mat='wood'); L.stand(post(5, .24), 2.2, -9, 0, .26, .26, 5, mat='wood'); L.stand(runestone(2.8), -9, 1, .6, .7, .25, 2.7)
for x, z in ((3.6, -10.5), (-5.6, -10.5), (10.5, 1.5), (-1, 14), (2, 20.2), (5, 30), (-4, 47), (6.5, 47)): L.torch(x, z)
# the feast came out of doors: long tables on the grass, some already over; hay for the guests' horses; what a farm keeps against its walls
FT = join([table(3.4, .74, .84)] + [platter().at(x, .75, z) for x, z in ((-1.3, .1), (.2, -.12), (1.2, .1))] + [ham().at(-1.3, .82, .1, 1, 1.5), loaf().at(.2, .80, -.12), cheese().at(1.2, .77, .1)] + [cup().at(x, .75, z) for x, z in ((-.8, -.28), (-.4, .3), (.7, .26), (1.5, -.24))])
L.proto('ftable', FT, 1.7, .42, .84, frail='wood'); L.proto('stack', stack(), .95, .95, 1.8, mat='wood'); L.proto('tub', tub(), .4, .4, .4, frail='wood'); L.proto('basket', basket(.26, .32), .25, .25, .32, frail='wood')
for x, z, a in ((-4.6, 1.2, .25), (-5.6, 5.0, -.1), (17.4, -7.5, 1.3)): L.inst('ftable', x, z, a); c_, s_ = math.cos(a), math.sin(a); [L.inst('bench', x + s_ * q * .85, z + c_ * q * .85, a, 1.15) for q in (-1, 1)]
L.stand(table(3.0, .74, .84).rot(rotX(1.45)).at(0, .42, 0), -1.4, 17.2, .7, 1.5, .5, .8, mat='wood', kind='table')
for x, z, k in ((-22.5, 3.5, 1.1), (-23.5, 6.2, .9), (-20.6, 21.5, 1.05), (-19.5, 38, 1.), (29.5, -9, 1.1)): L.inst('stack', x, z, x, k)
for i, (x, z) in enumerate(((-12.6, 7.6), (-12.4, 12.6), (-11.0, 28.2), (17.8, 7.2), (-9.4, 5.6))): L.inst('tub', x, z, i, 1)
for i, (x, z) in enumerate(((-12.2, 13.5), (-3.2, 3.6), (-6.4, 38.6), (10.6, 40.2), (17.6, 20.8))): L.inst('basket', x, z, i, 1)
L.put(wheel(.55).rot(rotX(-.28)), -13.1, 6.0, 1.35, L.H(-13.1, 6.0) + .53); L.stand(cart(), 10.5, 25.5, 2.5, .7, 1.1, 1, mat='wood'); L.stand(woodpile(2.4), -12.7, 9.2, 1.35, .3, 1.25, .9, mat='wood'); L.put(netdrape(3.2, 1.4), -13, 41.5, .9); L.put(netdrape(3., 1.4, seed=5), 13.2, 41, -.6)
L.fencing([(-10.5, -4), (-14, -5.5), (-20, -5), (-21, -.5)], seed=6); L.fencing([(-21, 15.4), (-20.5, 24)], seed=7); L.fencing([(-9.6, 25.5), (-9.4, 34.5)], seed=8)
L.fencing([(-26, -8), (-27, 6), (-25, 20)]); L.fencing([(31, -8), (33, 4)], seed=3)

# ---------------------------------------------------------------- the harbour: a jetty, a chain on iron posts, two of our ships, and one that is not
for i in range(10): L.put(join([box(2.6, .06, .34, PLANKS, tone(.75 + .06 * (i * 7 % 5)), bev=.01).at(0, 0, j * .37 - .55) for j in range(4)]), 23 + i * 1.5, 44, math.pi / 2, 1.0)
for i in range(6): [L.put(pierpost(3), 23.4 + i * 2.7, 44 + s * 1.35, i, -1.8) for s in (-1, 1)]
L.solid(30, 44, .5, 1.05, 7.6, 1.3, mat='wood', kind='jetty', deck=1); L.solid(21.4, 44, .3, .82, 1.0, 1.3, mat='wood', deck=1)
P_ = [(26.5, 50), (31, 55), (32, 62), (30.5, 69), (26, 75)]
for x, z in P_: y = min(L.H(x, z), 0); L.put(ironpost(2.6), x, z, 0, y); L.solid(x, z, y, y + 2.5, .18, .18, mat='iron', kind='iron')
top = lambda q: min(L.H(*q), 0) + 2.3
for a, b in zip(P_[:-1], P_[1:]): L.add(chain((a[0], top(a), a[1]), (b[0], top(b), b[1]), .9, .24, .034))
L.extra['iron'] = [[x, top((x, z)), z] for x, z in P_]
L.put(ship(19, 4.0, 1.5, 2.2, tint=TAR, furl=True, shields=0), 30, 38.5, math.pi / 2 + .05, -.55); L.solid(30, 38.5, -1, 1.2, 9, 1.7, .05, mat='wood', kind='ship')
L.put(ship(13, 3.0, 1.2, 1.7, mast=False), 13.5, 78, 1.2, L.H(13.5, 78) - .05, 0, .22); L.solid(13.5, 78, 3, 5.4, 1.4, 5.6, 1.2, mat='wood', kind='ship')
L.put(ship(24, 5.0, 1.8, 2.8, tint=BLACKW, sail=(paint(0x3b4650), paint(0x2a3238)), shields=8, thwarts=False), 49, 62, .06, -.75); L.solid(49, 62, -1.5, -.05, 2.1, 9.5, .06, mat='wood', kind='deck', deck=1)
for s in (-1, 1): L.solid(49 + s * 2.35, 62, -.6, 1.15, .1, 8.4, .06, mat='wood', kind='rail', cover='low')
L.torch(17, 49); L.torch(17.5, 74); L.put(anchor(1.1), 20.5, 52, .6, None, 0, .5); L.put(coil(.4), 21.4, 46.4)
L.stand(woodpile(2.6), 11, 56, 1.6, 1.3, .3, .95, mat='wood'); [L.inst('cask', 15 + .7 * i, 67 + .3 * (i % 2), i, 1) for i in range(3)]

# ---------------------------------------------------------------- the clay flats: standing stones to be thrown off, and what is left of the digging
for i, (x, z, a, h) in enumerate(((-24, 92, .3, 3.4), (9, 96, 1.2, 3.8), (-22, 114, 2, 3.1), (7, 114, .8, 3.5), (-8, 121.5, 0, 2.8))): m = lump(1, 20 + i, ROCK, tone(.8), (.62, 1.4, .34), 3).scale(h / 2.5).at(0, h * .45, 0); L.stand(m, x, z, a, .6 * h / 2.6, .36 * h / 2.6, h * .95, mat='stone', kind='stone')
r = np.random.default_rng(7)
for i in range(16): a, q = r.uniform(0, 6.28), r.uniform(15, 25); x, z = -7 + math.cos(a) * q, 102 + math.sin(a) * q; L.put(lump(r.uniform(.5, 1.3), i, MUD, tone(.95), (1.2, .5, 1), 2), x, z, a, L.H(x, z) + .05)
for x, z in ((-16, 86), (3, 87), (-27, 103), (14, 105), (-15, 119), (2, 119)): L.torch(x, z, 2.2)

# ---------------------------------------------------------------- the point: a beacon, and the end of the land
L.put(hearth(1.8, 1.4, 5), -5.5, 143, .4); L.fire(-5.5, .25, 143, 2.0, 2.4, 17); L.solid(-5.5, 143, 8, 10.6, .9, .7, .4)
L.stand(runestone(3.4), 5.6, 141, 2.8, .8, .3, 3.3); L.put(ship(9, 2.2, .9, 1.2, mast=False), 9, 128, 2.5, None, 0, .3)
for i, (x, z) in enumerate(((-20, -14), (-24, -26), (-30, 4), (-29, 18), (28, -20), (34, -30), (-22, 48), (-27, 60), (-24, 72), (-34, -30), (24, -34), (-18, 132), (12, 122))): k = .8 + .1 * (i % 4); L.inst('birch', x, z, i, k); L.inst('leaves', x, z, i, k)
for i in range(130):
    x, z = r.uniform(-50, 40), r.uniform(-50, 150); k = abs(r.normal()) * .55 + .15; h = L.H(x, z); edge = h < 3.2 and not (8 < x < 34 and 36 < z < 86)
    if edge: k *= 2.6
    if h < -2 or not edge and (rect(x, z, -10, -46, 30, 40) < 1 or abs(x + 5) < 15): continue
    L.put(rock(k, i % 9), x, z, x, h + k * .1); k > .6 and L.solid(x, z, h - .5, h + k * .6, k * .7, k * .7, x)
L.spot('seat', *P(3.6, -5.6), -math.pi / 2, hy); L.spot('modi', *P(3.6, -1.7), -math.pi / 2, hy); L.spot('high', *P(0, -11), 0, hy); L.spot('hammer', *P(-1.0, 14.6), 0, hy); L.spot('hallIn', *P(0, 7), math.pi, hy); L.spot('gap', px, pz, math.pi / 2, hy); L.spot('yard', 11, -12, 0); L.spot('gate', 3, 24, 0); L.spot('slip', 12, 50, 1.2); L.spot('clay', -7, 104, math.pi); L.spot('clayIn', -4, 84, 0); L.spot('point', 0, 141, 0); L.spot('edge', 0, 147, 0); L.spot('ice', 4, 196, 0, .4)
L.bake(RAW, OUT, quick='-q' in sys.argv, vc=1.5)
