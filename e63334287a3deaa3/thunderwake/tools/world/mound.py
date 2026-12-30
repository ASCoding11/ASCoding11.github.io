"""Chapter 3, Thrym's hill: a snowed-up road to a gate, a hall cut out of black rock and held up by tree trunks, a kitchen, kennels, and the
room where his sister keeps things. A ring: hall -> kitchen -> kennels -> hoard -> behind the high table. +Z goes in.   python mound.py <raw> <out>"""
from land import *
RAW, OUT = sys.argv[1], sys.argv[2]
# rooms: x0, z0, x1, z1, floor, height of the roof
ROOM = [(-13, -29, 13, 18, 0, 12.5), (-2.4, -41, 2.4, -27, 0, 5.4), (11, 2.4, 21, 6.4, 0, 4.4), (21, -4, 34, 12, 0, 6), (26, 10, 30, 20, 0, 4.2), (21, 19, 36, 32, 0, 5.4), (11, 26, 23, 29.6, 0, 4.2), (-11, 24, 12, 41, 0, 8.6), (-2, 16, 2, 26, 0, 4.4)]
def rr(x, z, r, k=1.5): return rect(x, z, r[0] + k, r[1] + k, r[2] - k, r[3] - k) - k
def inner(x, z): return np.minimum.reduce([np.where(rr(x, z, r) > 0, rr(x, z, r), -np.minimum.reduce([x - r[0], r[2] - x, z - r[1], r[3] - z])) for r in ROOM])
def height(x, z):
    w = .55 * ns(x, z, 3.4, 1) + .5 * ns(x, z, 9, 2); d = inner(x, z) + w; hill = 15 * sstep(60, 20, np.hypot(x - 6, (z - 6) * .8)) + 4 + 3 * ns(x, z, 24, 5); cave = hill * sstep(-.1, 1.7, d) + .05 * ns(x, z, 2, 7) * sstep(.5, -.5, d)
    # the road up to it, between banks of snow
    s = np.abs(x + 3 * np.sin(z * .07) * sstep(-44, -60, z)) + 1.2 * ns(x, z, 11, 3); road = np.interp(z, [-120, -80, -44], [-3, -1.2, 0]) + sstep(4.5, 13, s) * (7 + 3 * ns(x, z, 20, 4)) + .18 * ns(x, z, 5, 8)
    k = sstep(-39.5, -42.5, z); r = 1 - np.abs(ns(x, z, 150, 9, 5)); m = sstep(90, 380, np.hypot(x, z)); return np.maximum(cave * (1 - k) + np.maximum(road, (hill * sstep(2.6, 5, np.abs(x) + .4 * w)) * sstep(-52, -43, z)) * k, m * 170 * r ** 3 + m * 8)
def cover(x, z, h, ny): out = sstep(-40, -42, z); top = (h > 6) * (inner(x, z) > 2.4) * 1.; return (1 - out) * (1 - top) * 1., 0 * x, np.maximum(out, top)
L = Land('mound', (-24, -96, 48, 52), height, cover, far=900, farcell=22., grass=(.5, .5, .55))

L.farsink = 60.   # there are rooms in there
# ---------------------------------------------------------------- the roof: a hanging country of its own
def ceil(x, z):
    w = .8 * ns(x, z, 4, 11) + .9 * ns(x, z, 11, 12); c = np.full(np.shape(x), -9.)
    for r in ROOM: d = rr(x, z, r, 2) ; e = np.where(d > 0, d, -np.minimum.reduce([x - r[0], r[2] - x, z - r[1], r[3] - z])); c = np.maximum(c, r[5] * (.60 + .40 * sstep(1, -6, e)) - 5 * np.maximum(0, e - .9) + w * (.55 if r[5] > 5 else .25))
    return c
def shell(x0, z0, x1, z1, keep, st=.8):
    X, Z = np.meshgrid(np.arange(x0, x1 + .01, st), np.arange(z0, z1 + .01, st)); Y = ceil(X, Z); g1, g0 = np.gradient(Y, st, axis=1), np.gradient(Y, st, axis=0); N = unit(np.stack([g1, -np.ones_like(g1), g0], -1)); nx, nz = X.shape[1], X.shape[0]; ix = np.arange(nx * nz).reshape(nz, nx); a, b, d, e = ix[:-1, :-1].ravel(), ix[:-1, 1:].ravel(), ix[1:, :-1].ravel(), ix[1:, 1:].ravel()
    ok = (inner(X, Z) < 2.6) & (Z > -41.3); q = ok[:-1, :-1] & ok[1:, 1:] & ok[:-1, 1:] & ok[1:, :-1]; cx, cz = X[:-1, :-1] + st / 2, Z[:-1, :-1] + st / 2; q &= keep(cx, cz); q = q.ravel(); T = np.concatenate([np.stack([a, b, d], 1)[q], np.stack([b, e, d], 1)[q]]); u, inv = np.unique(T, return_inverse=True)
    v = np.stack([X, Y, Z], -1).reshape(-1, 3)[u]; k = .62 + .5 * ns(v[:, 0], v[:, 2], 6, 14); return Mesh(v, N.reshape(-1, 3)[u], np.column_stack([v[:, 0], v[:, 2]]) / TILE[CLIFF], inv.reshape(-1, 3), CLIFF, np.outer(.5 * np.sqrt(np.clip(k, .2, 1)), [.92, .97, 1.05]))
LID = (-6.4, -15.2, 6.4, 1.6); lid = lambda x, z: (x > LID[0]) & (x < LID[2]) & (z > LID[1]) & (z < LID[3])
for i in range(-16, 48, 16):
    for j in range(-44, 52, 16): m = shell(i, j, i + 16, j + 16, lambda x, z: ~lid(x, z)); len(m.t) and L.add(m, shadow=False)
lm = shell(-6.4, -15.2, 6.4, 1.6, lambda x, z: lid(x, z)); L.moving('lid', (0, 0, 0), lm)
C = lambda x, z: float(ceil(np.array([float(x)]), np.array([float(z)]))[0])

# ---------------------------------------------------------------- tree trunks, and what is fixed to them
POST = [(s * 6.6, z) for z in (-23.5, -14.5, -5.5, 3.5) for s in (-1, 1)]
def trunk(h): return join([lathe([(.62, 0), (.55, .5), (.46, 1.6), (.44, h * .6), (.5, h)], 13, BARK, tone(.8)), lathe([(.60, 2.0), (.62, 2.1), (.62, 3.1), (.60, 3.2)], 13, CARVE, OAK, uvs=1.4), lathe([(.66, 1.86), (.68, 1.93), (.66, 2.0)], 13, IRON, IRONT), lathe([(.66, 3.2), (.68, 3.27), (.66, 3.34)], 13, IRON, IRONT)] + [beam((0, h - 2.6, 0), (sx, h - .3, sz), .3, .3, TIMBER, OAK) for sx, sz in ((1.7, 0), (-1.7, 0), (0, 1.7), (0, -1.7))])
for i, (x, z) in enumerate(POST): h = C(x, z) + .5; L.moving('post%d' % i, (x, -.1, z), trunk(h), yaw=i * .8); L.solid(x, z, 0, h, .5, .5, mat='wood', kind='post', dyn='post%d' % i)
for z in (-23.5, -14.5, -5.5, 3.5): h = min(C(-6, z), C(6, z)) - .1; L.put(beam((-7.4, h, 0), (7.4, h, 0), .5, .55, TIMBER, OAK), 0, z, 0, 0)
for x, z in ((-1.9, -38.5), (1.9, -38.5), (-1.9, -32), (1.9, -32), (17, 2.9), (17, 5.9), (26.6, 15), (29.4, 15), (17, 26.6), (17, 29.1), (-1.6, 21.5), (1.6, 21.5)): L.stand(post(4.6, .16, carve=False), x, z, 0, .16, .16, 4.4, 0, mat='wood')
for a, b in (((-1.9, -38.5), (1.9, -38.5)), ((-1.9, -32), (1.9, -32)), ((17, 2.9), (17, 5.9)), ((26.6, 15), (29.4, 15)), ((17, 26.6), (17, 29.1)), ((-1.6, 21.5), (1.6, 21.5))): L.put(beam((a[0], 3.75, a[1]), (b[0], 3.75, b[1]), .26, .3, TIMBER, OAK), 0, 0, 0, 0)

# ---------------------------------------------------------------- the gate
gl = join([box(2.3, 4.5, .16, PLANKS, OAK, bev=.02, grain=1).at(1.15, 2.25, 0)] + [box(2.1, .16, .24, IRON, IRONT, bev=.03).at(1.1, y, 0) for y in (.6, 2.2, 3.9)] + [lathe([(.14, 0), (.17, .03), (.14, .06)], 10, IRON, IRONT).rot(rotX(math.pi / 2)).at(2.0, 2.0, -.1)])
L.moving('gateL', (-2.35, 0, -41.0), gl); L.moving('gateR', (2.35, 0, -41.0), gl.scale((-1, 1, 1))); L.solid(0, -41, 0, 4.6, 2.4, .15, mat='wood', kind='gate', dyn='gateL')
for s in (-1, 1): L.stand(carved(5.6, .7, .5), s * 2.9, -41.4, 0, .4, .3, 5.6, -.1, mat='wood'); L.put(beast(2.0, OAK).scale((s, 1, 1)), s * 3.0, -41.5, math.pi, 5.3); L.torch(s * 4.6, -44, 2.4)
L.put(beam((-3.6, 5.1, 0), (3.6, 5.1, 0), .55, .6, CARVE, OAK), 0, -41.4, 0, 0)
for i in range(26): q = (i * .618) % 1; L.put(rock(1.5 + .5 * (i % 3), i % 9, ROCK, tone(.8), .8), -4.6 + 9.2 * q, -40.4 + .5 * math.sin(i * 2.1), i, 6.4 + i * .23)   # the hill, over the door
for i in range(9): L.put(rock(2.2, i, SNOW, tone(1.0), .45), -5 + i * 1.25, -40.2, i, 12.6 + .4 * math.sin(i))
for i in range(7): L.put(rock(.8 + .15 * (i % 3), i, ROCK, tone(.8)), -3.6 - .5 * (i % 2), -41.6, i, .5 + i * 1.0); L.put(rock(.8 + .15 * (i % 3), i + 3, ROCK, tone(.8)), 3.6 + .5 * (i % 2), -41.6, i, .5 + i * 1.0)
r = np.random.default_rng(5)
for i in range(46):
    z = r.uniform(-92, -46); x = (1 if i % 2 else -1) * r.uniform(5.5, 16); h = L.H(x, z); k = r.uniform(.4, 1.6); L.put(rock(k, i % 9, ROCK, tone(.85)), x, z, i, h + .1 * k); L.solid(x, z, h - .5, h + k * .6, k * .7, k * .7)
L.proto('birch', birch(5.6, 6), .12, .12, 5, mat='wood')
for i, (x, z) in enumerate(((-9, -58), (10, -63), (-11, -72), (8, -78), (12, -52), (-13, -84), (-8, -48.5), (15, -70))): L.inst('birch', x, z, i, .85 + .1 * (i % 4))
for z in (-56, -68, -80): L.stand(stake(2.4, .07), -4.2, z, 0, .08, .08, 2, mat='wood'); L.put(lamp(), -4.0, z + .1, 0, L.H(-4.2, z) + 2.7); L.fire(-4.0, L.H(-4.2, z) + 1.95, z + .1, .4, 1.0, 11, blue=True, abs_=True)

# ---------------------------------------------------------------- blue lamps on chains, ice let into the roof
def hang(x, z, y, k=1.1, rr_=12):
    c = C(x, z); L.put(join([lamp().scale(1.7)] + [cyl(.02, max(.1, c - y), seg=5, lay=IRON, tint=IRONT)]), x, z, x, y, fine=False); L.fire(x, y - 1.3, z, .6, k, rr_, blue=True, abs_=True)
for x, z in ((-10, -20), (10, -20), (-10, -9), (10, -9), (-10, 2), (10, 2), (-4, 13), (4, 13)): hang(x, z, 6.0)
for x, z, y in ((0, -35, 4.0), (15.5, 4.4, 3.7), (28, 16, 3.6), (18.5, 27.8, 3.5), (0, 22.5, 3.6), (-7, 30, 5.2), (7.5, 36.5, 5.2), (24, 28, 4.2)): hang(x, z, y, .8, 9)
WIN = [(-3, 9), (9, -14.5), (-9, -2), (8, 10), (0, -21), (0, 33)]
for x, z in WIN:
    c = C(x, z); a = np.linspace(0, 2 * math.pi, 8)[:-1]; L.put(join([prism([(math.cos(t) * (1.5 + .4 * math.sin(t * 3 + x)), math.sin(t) * (1.2 + .3 * math.cos(t * 2 + z))) for t in a], -.25, .1, ICE, tone(1.1)).lit(.22)]), x, z, x, c - .05, shadow=False); L.fire(x, c - 3.6, z, 1, 2.0, 17, col=(.42, .62, .85), draw=False, abs_=True)
L.extra['win'] = [[x, round(C(x, z), 2), z] for x, z in WIN]; L.extra['post'] = [[x, z] for x, z in POST]; L.extra['lid'] = list(LID)

# ---------------------------------------------------------------- the hall
def straw(x, z, a, b, i):
    t = np.linspace(0, 6.283, 57)[:-1][::-1]; r_ = .84 + .14 * np.sin(t * 3 + i) + .08 * np.sin(t * 17 + i) + .05 * np.sin(t * 25); L.put(poly([(float(math.cos(q) * a * k), float(math.sin(q) * b * k)) for q, k in zip(t, r_)], .03 + .003 * i, THATCH, tone(1.0)), x, z, i, 0)
G_ = 1.5 # giants' furniture
L.proto('gtable', join([table(3.0, .78, .95).scale(G_)] + [platter(.3).at(x, .79 * G_, z) for x, z in ((-1.7, .2), (.2, -.3), (1.6, .2))] + [ham().at(-1.7, .79 * G_ + .14, .2, 1, 1.5).scale(1), loaf().scale(1.5).at(.15, .20, .1)] + [cup(.07, .17).at(x, .79 * G_, z) for x, z in ((-1.1, -.4), (-.5, .45), (.9, .42), (2.0, -.4))]), 2.2, .7, 1.2, frail='wood')
L.proto('gbench', bench(2.6, .45, .4).scale(G_), 1.9, .28, .7, frail='wood'); L.proto('cask', cask(.42, 1.05), .42, .42, 1.05, frail='wood'); L.proto('crock', pot(.34, .5, tint=tone(.9)), .3, .3, .5)
for z in (-23, -17, -11, -5):
    for s in (-1, 1): L.inst('gtable', s * 10, z - .2, math.pi / 2, 1, 0); L.inst('gbench', s * 11.35, z - .2, math.pi / 2, 1, 0); L.inst('gbench', s * 8.65, z - .2, math.pi / 2, 1, 0)
L.put(hearth(9, 1.8, 7), 0, -10, math.pi / 2, 0); L.solid(0, -10, 0, .35, .95, 4.6, mat='stone', kind='hearth')
for z in (-13.4, -10, -6.6): L.fire(0, .18, z, 1.7, 2.2, 17)
L.put(slab(-10.5, 0, 0, 10.5, .5, 7.6, PLANKS, tone(.75), bev=.05), 0, 9.6, 0, 0); L.solid(0, 13.4, -.2, .5, 10.5, 3.8, mat='wood', kind='dais', deck=1); L.solid(0, 9.35, -.2, .25, 2, .3, mat='wood', deck=1); L.put(box(4, .25, .6, PLANKS, OAK, bev=.03).at(0, .125, 0), 0, 9.3, 0, 0)
ht = join([table(5.0, .78, .85).scale((1.55, G_, 1.35)), box(7.9, .03, 1.0, WOOL, UNDYED, bev=.01).at(0, .80 * G_ + .012, 0), box(7.9, .5, .03, WOOL, UNDYED, bev=.01).at(0, .80 * G_ - .238, -.5)]); L.moving('high', (0, .5, 12.1), ht); L.solid(0, 12.1, .5, 1.75, 3.9, .6, mat='wood', kind='high', dyn='high', frail='wood')
seat = lambda w, h, t: join([box(w, .72, .95, CARVE, OAK, bev=.04).at(0, .36, 0), box(w + .1, h, .2, CARVE, OAK, bev=.04, grain=1).at(0, h / 2, .5), rug(w * .9, .8, t).at(0, .72, 0)] + [post(h + .5, .13).at(s * w * .53, 0, .48) for s in (-1, 1)])
L.put(seat(1.9, 2.9, MADDER), 1.1, 13.7, 0, .5); L.solid(1.1, 14.1, .5, 3.4, 1.0, .3, mat='wood'); L.put(bench(3.4, .45, .4).scale((1, G_, G_)), -2.4, 13.55, 0, .5); L.put(seat(1.5, 2.2, WOAD), 3.6, 13.7, 0, .5); L.solid(3.6, 14.1, .5, 2.7, .8, .3, mat='wood')
straw(0, -21, 1.8, 5.4, 9)
for i, (x, z, a, b) in enumerate(((-4.6, -20, 3, 2.2), (4.8, -8, 2.6, 3), (-4.4, -2, 2.4, 3.4), (3.4, 5, 3.4, 2.2), (-3, 6, 3, 2))): straw(x, z, a, b, i)
for i, (x, t1, t2) in enumerate(((-8.5, WOAD, UNDYED), (-4.6, MADDER, WELD), (6.6, WOAD, UNDYED), (10, MADDER, WELD))): L.put(hanging(2.4, 4.2, t1, t2), x, 17.2, 0, 2.2)
for x, z in ((-11.4, 6), (-10.4, 6.8), (-11.6, 7.4), (11.6, 8.4), (11.8, -26.4), (-11.6, -26.6), (10.8, -27)): L.inst('cask', x, z, x, 1, 0)
# the wedding ox, eight salmon and a barrel
def ox():
    b = lathe([(0, -1.0), (.30, -.95), (.46, -.6), (.50, 0), (.44, .55), (.34, .85), (0, 1.0)], 14, LEATHER, paint(0x6b4326)).rot(rotX(math.pi / 2)).scale((1, .85, 1)); o = [b.at(0, .5, 0), lump(.27, 3, LEATHER, paint(0x5c3820), (.8, .85, 1.35)).at(0, .72, 1.2)] + [lathe([(.17, 0), (.13, .3), (.06, .5), (.05, .62), (0, .63)], 8, LEATHER, paint(0x5c3820)).rot(rotX(s2 * 1.1)).at(s * .28, .35, s2 * .62) for s in (-1, 1) for s2 in (-1, 1)]
    o += [tube([(s * .12, .9, 1.15), (s * .42, 1.0, 1.15), (s * .56, 1.25, 1.2), (s * .5, 1.5, 1.28)], .05, 8, IRON, paint(0xe0a83a, 1.5)) for s in (-1, 1)]; return join(o + [box(1.5, .07, 2.7, PLANKS, OAK, bev=.03).at(0, .04, 0)])
L.moving('ox', (-2.3, .5 + 1.22, 12.05), ox().scale(.82), yaw=math.pi / 2)
L.moving('salmon', (-.4, .5 + 1.22, 11.95), join([platter(.62).scale((1.2, 1, .8))] + [fish(.8, paint(0xb06a52)).rot(rotX(0)).at(-.42 + i * .12, .08 + .03 * (i % 2), .02 * (i % 3), math.pi / 2) for i in range(8)]))
L.moving('ale', (-4.1, .5, 12.6), cask(.5, 1.25, OAK))

# ---------------------------------------------------------------- the kitchen: fires, tables, ox legs, plates
for x, z in ((33.0, 0), (33.0, 7)): L.put(hearth(2.6, 1.3, int(z) + 2), x - .4, z, math.pi / 2, 0); L.solid(x - .4, z, 0, .4, .7, 1.4, mat='stone'); L.fire(x - .4, .18, z, 1.2, 1.7, 13); L.put(join([tube([(-.9, 0, s * 1.0), (0, 2.2, s * .1)], .05, 6, TIMBER, OAK) for s in (-1, 1)] + [tube([(.9, 0, 0), (0, 2.2, 0)], .05, 6, TIMBER, OAK), pot(.5, .6).at(0, .75, 0), cyl(.012, .8, seg=5, lay=IRON, tint=IRONT).at(0, 1.35, 0)]), x - .4, z, 0, 0)
for x, z, y in ((26, -.4, 0), (26.4, 6.2, .15), (24.6, 10.2, 1.5)): L.inst('gtable', x, z, y, .92, 0)
for x, z in ((22.6, -2.4), (23.6, -2.8), (22.4, -1.2), (30.4, 3.4), (31, 4.3), (30.2, 10.8), (22.4, 9.2), (32.6, 11), (29.2, 3.1)): L.inst('cask', x, z, x, 1, 0)
for i, (x, z) in enumerate(((29, -2.6), (29.8, -2.8), (31.4, 10.4), (24, 7.8), (23.2, 1.0))): L.inst('crock', x, z, i, 1 + .2 * (i % 2), 0)
L.stand(woodpile(3, 1.4), 28.6, -3.2, 0, 1.5, .4, 1.4, 0, mat='wood')
for i in range(5): L.put(join([ham().scale(1.7).rot(rotX(math.pi)), cyl(.01, 1.3, seg=4, lay=TIMBER, tint=HEMP)]), 24 + i * 1.5, 3.4 + .5 * (i % 2), i, 3.4, fine=True)
L.put(beam((-4.2, 0, 0), (4.2, 0, 0), .16, .16, TIMBER, OAK), 27, 3.6, 0, 4.4)

# ---------------------------------------------------------------- the kennels: pens, straw, bones
L.fencing([(21.5, 24), (25.2, 24)], 1.3, 1); L.fencing([(31.4, 24.4), (35.6, 24.4)], 1.3, 2); L.fencing([(31.4, 24.4), (31.4, 28)], 1.3, 3); L.fencing([(25.2, 24), (25.2, 21.4)], 1.3, 4)
for i, (x, z, a, b) in enumerate(((23, 21.6, 1.6, 1.6), (33.4, 27.4, 1.8, 2.4), (28.6, 26.6, 2.2, 1.4), (33.4, 21.4, 1.6, 1.4))): straw(x, z, a, b, i + 5)
for i, (x, z) in enumerate(((28, 23), (31.5, 21), (24.4, 26.6), (30, 29.4), (26.4, 30.4))): L.put(join([cyl(.03, .5, seg=6, lay=LEATHER, tint=BONE).rot(rotZ(math.pi / 2)), lump(.05, 1, LEATHER, BONE).at(-.5, 0, 0), lump(.05, 2, LEATHER, BONE).at(0, 0, 0)]), x, z, i * 2, .05, fine=True)
for x, z in ((35, 31), (34, 31.2), (22, 31.2), (35.2, 19.8)): L.inst('cask', x, z, x, 1, 0)
L.torch(29.8, 31.2, 2.0); L.torch(21.6, 25.6, 2.0)

# ---------------------------------------------------------------- the hoard: everything Busla ever wanted, in heaps, with labels
GOLD = paint(0xb58a3a, 1.0); COINS = paint(0x9a7230, 1.0)
def heap(rr_, h, seed):
    g = np.random.default_rng(seed); o = [lathe([(rr_ * 1.0, -.05), (rr_ * .8, h * .3), (rr_ * .45, h * .75), (0, h)], 18, PEBBLE, COINS, uvs=5)]
    for i in range(26): a, q = g.uniform(0, 6.28), g.uniform(.25, 1.05); y = h * (1 - q) * .95 + .03; k = i % 5; m = (cup(.06, .14, IRON, GOLD) if k == 0 else platter(.17, GOLD) if k == 1 else lathe([(.09, 0), (.11, .015), (.09, .03)], 10, IRON, GOLD) if k == 2 else shield(.4, MADDER, WELD).rot(rotX(-1.2)) if k == 3 and i % 2 else pot(.1, .14, GOLD)); o.append(m.at(math.cos(a) * rr_ * q, max(.02, y), math.sin(a) * rr_ * q, a, g.uniform(-.5, .5), g.uniform(-.6, .6)))
    return join(o)
for i, (x, z, a, h) in enumerate(((-7.6, 37.6, 2.4, 1.7), (-8.6, 28.6, 1.7, 1.2), (4.2, 38.8, 2.0, 1.4), (9.4, 34.2, 1.6, 1.1), (-2.6, 38.9, 1.3, .8), (8.4, 39.2, 1.3, .9))): L.put(heap(a, h, i), x, z, i, 0); L.solid(x, z, 0, h * .7, a * .75, a * .75, mat='iron', kind='heap')
L.proto('chest', chest(1.3, .6, .62), .65, .3, .62, frail='wood')
for x, z, y in ((-4.6, 27, .4), (-5.4, 33.6, 1.4), (4.8, 27.2, -.3), (3.2, 34.6, 2.0), (-10, 33, 1.5), (10.6, 30.2, 1.6), (6, 31.4, .7)): L.inst('chest', x, z, y, 1, 0)
sh = join([box(4.4, .10, .55, PLANKS, OAK, bev=.02).at(0, y, 0) for y in (.9, 1.7, 2.5)] + [box(.12, 2.8, .6, TIMBER, OAK, bev=.02).at(s * 2.15, 1.4, 0) for s in (-1, 0, 1)] + [pot(.14, .22, GOLD).at(-1.6, .95, 0), pot(.18, .2, IRONT).at(-.9, .95, 0), cup(.08, .2, IRON, GOLD).at(1.4, 1.75, 0), cup(.08, .2, IRON, GOLD).at(1.75, 1.75, .05), platter(.24, GOLD).at(-1.4, 1.95, .1, 0, 1.3), horn(BONE, 1.4).at(.9, .98, 0), pot(.12, .3, GOLD).at(-.6, 2.55, 0), loaf().at(1.2, 2.6, 0)]); L.stand(sh, 0, 40.2, math.pi, 2.3, .35, 2.7, 0, mat='wood')
for x, z, y in ((-3.4, 25.0, 0), (3.6, 25.0, 0)): L.put(anchor(1.3), x, z, y, 0, -.3); L.solid(x, z, 0, 1.6, .5, .3, mat='iron')
L.put(join([box(.9, 1.5, .06, PLANKS, PALE, bev=.01, grain=1)] + [box(.5 + .1 * (i % 3), .035, .02, PAINT, paint(0x3a1c10), bev=0).at(-.08, .6 - i * .13, -.04) for i in range(9)]), 13.0, 28.6, -math.pi / 2 - .1, 1.9, fine=True)
L.torch(-4, 31, 2.0); L.torch(6.6, 28.6, 2.0); L.fire(0, 3.2, 39, .1, 1.5, 9, col=(1, .8, .45), draw=False, abs_=True)

for t_ in (('road', -1, -74, 0), ('gate', 0, -45.5, 0), ('in', 0, -30, 0), ('bride', -1.6, 13.5, math.pi, .5), ('modi', -3.4, 13.5, math.pi, .5), ('thrym', 1.1, 13.6, math.pi, .5), ('busla', 3.6, 13.6, math.pi, .5), ('leave', 9, 4.4, math.pi / 2), ('kitchen', 19, 4.4, math.pi / 2), ('kennels', 28, 18.4, 0), ('hoardin', 14.4, 27.8, -math.pi / 2), ('hoard', 0, 32, 0), ('belt', 0, 39.2, 0, 1.75), ('back', 0, 24.4, math.pi), ('hall', 0, 0, math.pi), ('hearth', 0, -10, 0), ('k0', 24, 2, 0), ('k1', 31, 9, 0), ('k2', 28, 0, 0), ('k3', 23.5, 8, 0), ('d0', 23.4, 21.6, 0), ('d1', 33.2, 27, 0), ('d2', 28.4, 26.4, 0)): L.spot(*t_)
L.bake(RAW, OUT, quick='-q' in sys.argv, vc=1.2, top=8.)
