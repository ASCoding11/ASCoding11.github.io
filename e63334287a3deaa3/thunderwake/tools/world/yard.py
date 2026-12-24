"""The practice yard: a plain field above the sea with one of everything the hammer can be tried on.   python yard.py <raw> <out>"""
from land import *
RAW, OUT = sys.argv[1], sys.argv[2]
def height(x, z):
    h = 5 + 1.2 * ns(x, z, 34, 1) + .25 * ns(x, z, 8, 2); r = np.hypot(x, z * 1.0); h = h * sstep(120, 30, r) + (1 - sstep(120, 30, r)) * (4 + 12 * ns(x, z, 70, 3)); k = 1 - sstep(20, 38, r); h = h * (1 - k) + 5 * k
    s = sstep(34, 62, z); h = h * (1 - s) - 9 * s; m = sstep(48, 330, -z + 20 * ns(x, z, 80, 11)); rid = 1 - np.abs(ns(x, z, 150, 9, 5)); return h + m * (120 * rid ** 3 + 30 * ns(x, z, 60, 9)) * np.clip(1.2 - np.abs(x) / 900, .2, 1)
def paint(x, z, h, ny): r = np.hypot(x, z); return sstep(24, 12, r + 5 * ns(x, z, 9, 4)) * .9, sstep(3.4, 1.8, h + ns(x, z, 6, 5)), 0 * x
L = Land('yard', (-60, -60, 60, 72), height, paint)
L.proto('cask', cask(), .3, .3, .74, frail='wood'); L.proto('chest', chest(), .5, .25, .5, frail='wood'); L.proto('bench', bench(), .9, .18, .5, frail='wood'); L.proto('birch', birch(6.5, 2), .12, .12, 5, mat='wood'); L.proto('leaves', leaves(6.5, 2), cast=0); L.proto('pot', pot(), .22, .22, .3, frail='iron')
for i in range(5): L.inst('cask', 13 + (i % 3) * .75, 6 + (i // 3) * .8, i, 1); 
for i in range(3): L.inst('cask', 13.4 + i * .75, 6.3, i * 2, .95, L.H(13, 6) + .74)
L.inst('chest', 10, 8.5, .4); L.inst('bench', -9, 9, .3); L.inst('bench', -9, 11, -.2); L.inst('pot', -10.5, 10)
for i, (x, z) in enumerate(((-30, 6), (-34, -8), (-27, -22), (33, 4), (30, -18), (38, -9), (24, 26), (-22, 26))): L.inst('birch', x, z, i, .85 + .1 * (i % 4)); L.inst('leaves', x, z, i, .85 + .1 * (i % 4))
L.house(-17, -3, .3, 11, 5, doors=((0, 1),)); L.house(18, -16, -1.2, 9, 4.6, walls='daub', roof='shake', doors=((1, -1),))
P = [(-4, -14), (0, -16), (5, -15), (9, -12)]
for x, z in P: L.stand(ironpost(2.4), x, z, 0, .16, .16, 2.3, mat='iron', kind='iron')
for a, b in zip(P[:-1], P[1:]): L.add(chain((a[0], L.H(*a) + 2.18, a[1]), (b[0], L.H(*b) + 2.18, b[1]), .55))
L.extra['iron'] = [[x, L.H(x, z) + 2.1, z] for x, z in P]
L.stand(runestone(2.6), 0, 14, 3.14, .6, .22, 2.6); L.stand(post(4.2, .2), -7, -8, 0, .22, .22, 4.2, mat='wood'); L.stand(rack(), -12, 16, .6, 2.3, .7, 2, mat='wood', nocol=1); L.stand(woodpile(), -21.5, 5, 1.8, .95, .3, .9, mat='wood'); L.stand(cart(), 22, 8, .8, .6, 1, 1, mat='wood'); L.stand(anvil(), 14, -12, 1, .25, .25, .75, mat='iron')
L.put(ship(14, 3.4, 1.3, 1.8, shields=5), 6, 41, 1.9, .2, 0, .08); L.fencing([(-25, -12), (-25, 0)]); L.put(netdrape(), -14, 20, .3)
for x, z in ((-6, -4), (7, -5), (-13, 2.6), (12, 1)): L.torch(x, z)
L.put(hearth(2.4, 1.), 0, 7); L.fire(0, .15, 7, 1.6, 1.8, 14); L.solid(0, 7, 5, 5.3, 1.3, .6)
r = np.random.default_rng(4)
for i in range(70): a, q = r.uniform(0, 6.28), r.uniform(18, 56); k = abs(r.normal()) * .5 + .15; x, z = math.cos(a) * q, math.sin(a) * q; L.put(rock(k, i % 9), x, z, a, L.H(x, z) + k * .1); k > .6 and L.solid(x, z, L.H(x, z) - .5, L.H(x, z) + k * .6, k * .7, k * .7, a)
L.spot('start', 0, 0, 3.14); L.bake(RAW, OUT, quick='-q' in sys.argv)
