"""What a jeweller has: rings in trays, necklaces on busts, watches on a roll, and the cases they lie in. Everything a little larger than life,
or nobody sees it from where the camera stands. Stones are polished metal with a colour: they pick up the room."""
from kit import *; from stuff import *
PI = math.pi; GOLD = '#f0b64a'; WHITE = '#f4f6ff'; ROSE = '#e39a7c'; STONES = (WHITE, WHITE, WHITE, '#b9102c', '#1b46c8', '#0d8f55', '#8b3fc4'); GREEN = '#123a2c'; CREAMV = '#e9e0cc'
def stone(R, x, y, z, r, c, n=6, top=False): R.lathe(([] if top else [(0, 0), (r, r * .75)]) + [(r, r * .75), (r * .3, r * 1.15)] + ([(0, r * 1.15)] if r > .01 else []), x, y, z, 'chrome', c, n, glow=.45 if c == WHITE else .3)
def ring(R, x, y, z, yaw, m, c, r=.013):   # standing in a slot, its stone up
    a = [PI * i / 3 for i in range(4)]; co, si = math.cos(yaw), math.sin(yaw); R.tube([(x + r * math.cos(t) * co, y + r * math.sin(t), z - r * math.cos(t) * si) for t in a], .0034, 'chrome', m, n=3, caps=False, glow=.22); stone(R, x, y + r + .001, z, .0075, c, 4, True)
def tray(R, x, y, z, yaw, w, d, r, cloth=CREAMV, tilt=.0, gap=.062):   # a pad with rows of rings
    with R.frame(x, y, z, yaw):
        R.box(0, 0, 0, w, .022, d, 'rug', cloth, bevel=.005); [R.box(s * (w / 2 + .004), 0, 0, .008, .03, d + .016, 'brass', bevel=.002) for s in (-1, 1)]; nx, nz = int((w - .03) / gap), max(1, int((d - .03) / .06))
        for i in range(nx):
            for j in range(nz):
                if r.random() < .06: continue
                ring(R, (i - (nx - 1) / 2) * gap, .021, (j - (nz - 1) / 2) * .06, 0, (GOLD, GOLD, WHITE, ROSE)[int(r.integers(4))], STONES[int(r.integers(len(STONES)))])
def bust(R, x, y, z, yaw, r, s=1, cloth=GREEN, k=None):   # shoulders and a neck of velvet, flat behind, with a necklace on it
    with R.frame(x, y, z, yaw):
        prof = [(.066, 0), (.112, .1), (.116, .118), (.1, .134), (.058, .15), (.04, .172), (.036, .25), (.036, .25), (.0, .262)]; fl = .46; m_ = np.eye(4); m_[2, 2] = fl; R.M.append(R.M[-1] @ m_)
        R.lathe([(a * s, b * s) for a, b in prof], 0, 0, 0, 'paper', cloth, 8); R.M.pop(); k = int(r.integers(4)) if k is None else k; m, c = (GOLD, WHITE, GOLD, WHITE)[k], STONES[int(r.integers(len(STONES)))]
        rad = lambda y_: float(np.interp(y_, [q[1] for q in prof[:-2]], [q[0] for q in prof[:-2]])) + .003
        def P(t, d0): y_ = .205 - .125 * d0 * ((1 + math.cos(t)) / 2) ** .8; q = rad(y_); return (math.sin(t) * q * s, y_ * s, math.cos(t) * q * fl * s + .002)
        for d0 in ((1,), (.72, 1.1), (.85,), (.6, .9))[k]: R.tube([P(-1.7 + 3.4 * i / 8, d0) for i in range(9)], (.0036 if k != 2 else .006) * s, 'chrome', m, n=3, caps=False, glow=.2)
        q = P(0, 1); stone(R, q[0], q[1] - .022 * s, q[2] + .005, (.017 if k != 3 else .012) * s, c, 6)
        if k in (1, 3): [stone(R, *(lambda v: (v[0], v[1] - .01 * s, v[2] + .003))(P(t, 1)), .008 * s, WHITE, 4) for t in (-.8, -.45, .45, .8)]
def watch(R, x, y, z, yaw, m, strap, tilt=.5):   # round a small cushion
    with R.frame(x, y, z, yaw):
        R.tube([(-.03, .03, 0), (.03, .03, 0)], .028, 'rug', CREAMV, n=6); R.tube([(0, .03 + .031 * math.cos(t), .031 * math.sin(t)) for t in [-1.9 + 3.8 * i / 5 for i in range(6)]], .0055, 'chrome' if strap is None else 'leather', m if strap is None else strap, n=3, caps=False)
        c = np.array([0, .03 + .033 * math.cos(tilt), .033 * math.sin(tilt)]); n = np.array([0, math.cos(tilt), math.sin(tilt)]); R.tube([c, c + n * .008], .0175, 'chrome', m, n=8); R.tube([c + n * .0081, c + n * .0086], .0145, 'paper', ('#f4f0e4', '#14171c', '#123a5c')[int(abs(x * 97 + z * 31)) % 3], n=8)
def ears(R, x, y, z, yaw, c, m=GOLD):   # a card with a pair of drops
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .055, .07, .006, 'rug', CREAMV, bevel=.002); [(R.tube([(s, .058, .005), (s, .036, .008)], .0014, 'chrome', m, n=4), stone(R, s, .022, .009, .006, c, 5)) for s in (-.013, .013)]
def goods(R, w, d, y, r, kind, back=True):   # what lies in a case w by d, on its floor at y; +z is where people look from
    n = max(1, round(w / .42)); u = w / n
    for i in range(n):
        x = (i - (n - 1) / 2) * u; k = kind[i % len(kind)]
        if k == 'r': tray(R, x, y, d * .12, 0, u * .84, d * .6, r, (CREAMV, GREEN)[i % 2])
        elif k == 'b': [bust(R, x + s * u * .24, y, -d * .12, s * -.12, r, .92, (GREEN, CREAMV)[(i + (s > 0)) % 2]) for s in (-1, 1)]; [ears(R, x + q * .075, y, d * .27, 0, STONES[int(r.integers(7))]) for q in (-1, 0, 1)]
        elif k == 'w': R.box(x, y, 0, u * .9, .03, d * .7, 'rug', GREEN, bevel=.006); [watch(R, x + (a - 1) * u * .27, y + .03, (b - .5) * d * .32, 0, (GOLD, WHITE, ROSE)[int(r.integers(3))], (None, '#3b2417', '#151515', None)[int(r.integers(4))]) for a in range(3) for b in range(2)]
        elif k == 'g': R.box(x, y, 0, u * .7, .05, d * .5, 'velvet', '#3a1220', bevel=.008); [R.box(x + (a - 1) * .062, y + .05 + b * .021, (a % 2) * .01 + b * .004, .05, .02, .11, 'chrome', GOLD, bevel=.004) for b in range(2) for a in range(3 - b)]
def showcase(R, x, z, yaw, w, kind, seed=1, name=None, d=.56, h=1.02, wood='#5a3420', lit=5, deck=.66):
    """a glass topped case, its front to yaw. name: it can be broken and emptied (parts name, name + '.loot')"""
    r = np.random.default_rng(seed)
    with R.frame(x, 0, z, yaw):
        R.box(0, .07, 0, w, deck - .07, d, 'walnut', wood, bevel=.004); R.box(0, 0, 0, w - .06, .07, d - .1, 'brass', bevel=0); R.box(0, deck - .025, 0, w + .01, .03, d + .01, 'brass', bevel=.003); R.quad((-w / 2 + .01, deck + .006, d / 2 - .01), (w / 2 - .01, deck + .006, d / 2 - .01), (w / 2 - .01, deck + .006, -d / 2 + .01), (-w / 2 + .01, deck + .006, -d / 2 + .01), 'rug', '#1b2430')
        n = max(1, round(w / .85)); [R.box((i - (n - 1) / 2) * w / n, .14, d / 2 + .002, w / n - .09, deck - .27, .012, 'walnut', wood, bevel=.005) for i in range(n)]
        for sx in (-1, 1):
            for sz in (-1, 1): R.box(sx * (w / 2 - .008), deck, sz * (d / 2 - .008), .016, h - deck, .016, 'brass', bevel=.002)
        for sz in (-1, 1): R.box(0, h - .014, sz * (d / 2 - .008), w, .016, .016, 'brass', bevel=.002)
        for sx in (-1, 1): R.box(sx * (w / 2 - .008), h - .014, 0, .016, .016, d - .03, 'brass', bevel=.002)
        R.box(0, deck, -d / 2 + .012, w - .03, h - deck - .014, .012, 'walnut', wood, bevel=0)
        if lit: R.lamp((-w / 2 + .04, h - .018, d / 2 - .02), (-w / 2 + .04, h - .034, d / 2 - .045), (w / 2 - .04, h - .034, d / 2 - .045), (w / 2 - .04, h - .018, d / 2 - .02), lit, '#fff2dc')
        a, b, f = w / 2 - .008, d / 2 - .004, lambda: (R.glass((-a, deck, b), (a, deck, b), (a, h, b), (-a, h, b)), R.glass((-a, h + .001, b), (a, h + .001, b), (a, h + .001, -b), (-a, h + .001, -b)))
        if name:
            with R.part(name, (0, deck, 0), kind='break', what='glass'): f(); R.solid(0, deck, 0, w, h - deck, d, 0, 'glass', see=True)
            with R.part(name + '.loot', (0, deck, 0), kind='loot'): goods(R, w - .06, d - .06, deck + .007, r, kind)
            R.solid(0, 0, 0, w, deck, d, 0, 'wood', True)
        else: f(); goods(R, w - .06, d - .06, deck + .007, r, kind); R.solid(0, 0, 0, w, h, d, 0, 'wood', True)
def vitrine(R, x, z, yaw, w, seed, y0=1.35, y1=2.35, d=.16, shelves=2):   # let into the wall behind the counter: glass shelves, busts
    r = np.random.default_rng(seed)
    with R.frame(x, 0, z, yaw):
        H = y1 - y0; R.quad((-w / 2, y0, .006), (w / 2, y0, .006), (w / 2, y1, .006), (-w / 2, y1, .006), 'rug', CREAMV)
        for s in (-1, 1): R.box(s * w / 2, y0 - .04, d / 2, .045, H + .08, d, 'walnut', '#5a3420', bevel=.004); R.box(0, (y1, y0 - .04)[s > 0], d / 2, w, .045, d, 'walnut', '#5a3420', bevel=.004)
        R.lamp((-w / 2 + .05, y1 - .004, d - .02), (-w / 2 + .05, y1 - .004, d - .05), (w / 2 - .05, y1 - .004, d - .05), (w / 2 - .05, y1 - .004, d - .02), 5, '#fff0d8')
        for i in range(shelves):
            y = y0 + .005 + i * H / shelves; R.box(0, y, d / 2, w - .05, .01, d - .02, 'chrome', '#d5e6e0', bevel=0) if i else None; n = max(2, int(w / .36))
            for j in range(n): bust(R, (j - (n - 1) / 2) * (w - .1) / n, y + .01, d / 2 + .0, (r.random() - .5) * .3, r, .85 + .2 * ((i + j) % 2), (GREEN, CREAMV, '#3a1220')[(i + j) % 3])
