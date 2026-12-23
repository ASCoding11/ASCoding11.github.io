"""Chapter 4: the sheet of sea ice where the brothers fall out, in plates that go down when the hammer lands on them; and, put away under it, the
loose pieces the flight is made of (js/levels/ch4.js): the drowned ship, walls, arch, pillar and shelf of ice.   python floe.py <raw> <out>"""
from land import *
RAW, OUT = sys.argv[1], sys.argv[2]
R0 = 36.
def height(x, z):
    q = np.hypot(x, z) + 2.6 * ns(x, z, 14, 1) + 1.0 * ns(x, z, 5, 2); ridge = (1 - np.abs(ns(x, z, 26, 3, 3))) ** 6; far = sstep(46, 62, q); h = .34 + .10 * ns(x, z, 8, 4) + ridge * (1.2 + 4.2 * far) * sstep(41, 50, q)
    berg = np.maximum(0, ns(x, z, 120, 9, 4) - .28) * 95 * sstep(120, 260, np.hypot(x, z)); return np.where(q < R0, -12., h + berg)
def cover(x, z, h, ny): return 0 * x, 0 * x, 0 * x + 1.
L = Land('floe', (-64, -64, 64, 64), height, cover, far=900, farcell=20., grass=(.8, .85, .9))
SN, BL = tone(1.5, .96, 1., 1.05), tone(1.0, .62, .9, 1.12)

# ---------------------------------------------------------------- the plates: broken floes. A dozen shapes that fit each other, laid like paving
from scipy.spatial import Voronoi
PX, PZ, NX, NZ = 26.4, 19.2, 4, 3; g = np.random.default_rng(12)
seeds = np.array([((i + .5 + (.34 if j % 2 else -.1)) * PX / NX + g.uniform(-1.5, 1.5), (j + .5) * PZ / NZ + g.uniform(-1.4, 1.4)) for j in range(NZ) for i in range(NX)])
vo = Voronoi(np.concatenate([seeds + [a * PX, b * PZ] for a in range(-2, 3) for b in range(-2, 3)])); n0 = 12 * NX * NZ
def worn(P, r):   # corners knocked off, edges chipped
    Q = []
    for i in range(len(P)):
        a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]; u, w = a - b, c - b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); Q += [b + u / lu * min(.5, lu * .25), b + w / lw * min(.5, lw * .25)]
        nn = np.array([w[1], -w[0]]) / lw; lw > 2.2 and Q.append(b + w * r.uniform(.4, .6) - nn * r.uniform(-.02, .16) * np.sign(nn @ b) )
    return np.array(Q)
MID = []; k = 0
for t in range(NX * NZ):
    P = vo.vertices[vo.regions[vo.point_region[n0 + t]]]; c = (P.max(0) + P.min(0)) / 2; P = P - c; P = P[np.argsort(np.arctan2(P[:, 0], P[:, 1]))]; d = np.linalg.norm(P, axis=1)[:, None]; P = worn(P * (1 - .05 / d), np.random.default_rng(t)); bare = t % 5 == 3
    rim = lambda k_, y, j=0: [(p[0] * k_, y + j * math.sin(p[0] * 3 + p[1] * 5), p[1] * k_) for p in P]; hx, hz = P.max(0)
    edge = loft([rim(.88, .95), rim(.965, .945, .012), rim(.995, .89, .02), rim(1., .55), rim(.96, .25), rim(.86, 0)], ICE, BL, closed=True, caps=False, sharp=50); top = poly([(p[0] * .885, p[1] * .885) for p in P], .952, ICE if bare else SNOW, tone(1.15, .72, .92, 1.05) if bare else SN)
    L.proto('plate%d' % t, join([top, edge]), hx * .93, hz * .93, .95, mat='ice', kind='plate%d' % t); MID.append(c)
for t, c in enumerate(MID):
    for a in range(-3, 3):
        for b in range(-3, 4):
            x, z = c[0] + a * PX, c[1] + b * PZ
            if math.hypot(x, z) < R0 + 7: L.inst('plate%d' % t, x, z, 0, 1, -.60); k += 1
say('plates', k)

# ---------------------------------------------------------------- the flight's own pieces, kept out of sight
def sheet(w, h, seed, nx=16, ny=13, lean=.0, deep=5.5):   # a cliff of ice along Z, facing +X, the foot in the sea
    Z, Y = np.meshgrid(np.linspace(w / 2, -w / 2, nx), np.linspace(-4, h, ny)); e = np.minimum(1, (w / 2 - np.abs(Z)) / (w * .10)); X = deep * (ns(Z + seed * 71, Y * .55, 13, seed) + .55 * ns(Z + seed * 31, Y * .5, 5, seed + 3)) * e + lean * np.maximum(0, Y) + 1.6 * np.round(ns(Z, Y * 0 + seed, 17, seed + 5) * 2) * e
    P = np.stack([X, Y + 3 * ns(Z, Y * 0, 15, seed + 8) * (Y > 0) * e * (Y / h), Z], -1); back = P[-1] + np.array([-9., 1.5, 0]); P = np.concatenate([P, back[None]]); return loft([p for p in P], ICE, SN, closed=False, sharp=28, uvs=.55)
def topped(m, k=.8): c = m.c.copy(); u = m.n[:, 1] > .5; c[u] = SN; l = m.l.copy(); l[u] = SNOW; lo = m.v[:, 1]; c[~u] *= (np.clip(.62 + lo[~u] / 60, .55, 1.0) ** .5)[:, None]; return m.copy(c=np.clip(c, 0, 1), l=l)
def seen(m, s=1): return m
P0 = (0, -60, 0)
L.moving('gship', P0, ship(24, 5.0, 1.8, 2.8, tint=paint(0x23302c), sail=(paint(0x46584e), paint(0x2a3833)), shields=5, thwarts=False, ribs=False, stations=17))
for n, sd in (('wall0', 3), ('wall1', 11)): L.moving(n, P0, topped(sheet(52, 58, sd)))
def lumpy(r, seed, sq, n=3): m = rock(r, seed, ICE, SN, 1, n); return topped(m.scale(sq))
L.moving('pillar', P0, join([lumpy(6.5, 5, (1, 5.2, 1.1)).at(0, 26, 0), lumpy(8.5, 8, (1, .8, 1)).at(0, 0, 0)]))
L.moving('arch', P0, join([lumpy(9, 21, (2.9, .72, .9)).at(0, 41, 0), lumpy(8, 22, (.8, 3.2, .9)).at(-23, 18, 0), lumpy(8, 23, (.8, 3.2, .9)).at(23, 18, 0)]))
L.moving('shelf', P0, lumpy(15, 31, (1.5, .42, 1.5)))
L.moving('chunk', P0, lumpy(3.2, 41, (1, .9, 1.1), 2))
L.moving('berg', P0, join([lumpy(16, 51, (1.3, .9, 1)).at(0, 3, 0), lumpy(10, 52, (.9, 1.7, .8)).at(-5, 9, 2)]))

for t_ in (('mid', 0, 0, 0), ('magni', -.5, -9, 0), ('modi', .5, 9, math.pi), ('land', -2, -52, 0)): L.spot(*t_)
L.bake(RAW, OUT, quick='-q' in sys.argv, vc=2.4, top=8.)
