"""The Metropolitan Museum: the Great Hall under three saucer domes, the big stairs, a sculpture hall under a coffered vault, the armour court with its banners, and upstairs the picture gallery and the
red cabinet. A smaller museum of our own after the real one (Hunt, 1902): every picture and every coat of arms is ours, and so is every statue (tools/rooms/sculpt.py makes them from formulas; run it first). js/rooms/museum.js.
x: + is south (downtown), z: + is west (the park). Lamps: group A is the evening's light, group B what burns after closing. Daylight comes by R.window: the round lights in the domes, the skylights."""
from kit import *; from stuff import *; from grand import *; from art import *
from cloth import loft
from rooms.church import sheet, headed, archring
from rooms.subway import fq
from shapely.geometry import Polygon, box as sbox
PI = math.pi; ZA, ZB = 3.0, 17.0; ZC = 10.0; RC = 1.6; A_ = 7.0; P_ = 15.4; SP = 8.0; TOP = SP + A_; BX = (0, P_, -P_); XE = P_ + A_; XW = XE + RC; BAL = 5.6
G0 = XW + .4; SL, SH = 28.0, 5.0; AL, AH = 28.0, 6.0; UP = 5.04; SZ = ZB + RC + .4; NS = 28; RI = UP / NS; RU = .32; SW = 8.0; LZ = SZ + NS * RU
ST = '#cfc6b5'; ST2 = '#bfb39e'; DK = '#8f8069'; MB = '#d9cfbd'
stone = lambda R, x, y, z, w, h, d, t=ST, **k: R.box(x, y, z, w, h, d, 'plaster', t, bevel=k.pop('bevel', .02), **k)
hoop = lambda R, r, y, t, c=ST2, s='plaster', n=40: R.tube([(r * math.cos(a), y, r * math.sin(a)) for a in np.linspace(0, 2 * PI, n + 1)], t, s, c, n=4, caps=False)

def glowline(R, a, b, c, d, E, col, **k):   # a long strip of light in pieces (one long lamp gives specks: its few samples lie metres apart)
    a, b, c, d = (np.asarray(v, float) for v in (a, b, c, d)); L1, L2 = np.linalg.norm(b - a), np.linalg.norm(d - a); n = max(1, round(max(L1, L2) / 2.4))
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        if L1 >= L2: R.lamp(a + (b - a) * t0, a + (b - a) * t1, d + (c - d) * t1, d + (c - d) * t0, E, col, **k)
        else: R.lamp(a + (d - a) * t0, b + (c - b) * t0, b + (c - b) * t1, a + (d - a) * t1, E, col, **k)
# ---------------------------------------------------------------- pictures
def oculus(day):   # a round light with sixteen spokes
    im, d = pic(200, 200, '#c9dcec' if day else '#10151f')
    for y in range(200): d.line([0, y, 200, y], fill=tuple(int(v * (1.05 - .2 * y / 200)) for v in ((214, 228, 240) if day else (18, 24, 36))))
    [d.line([100, 100, 100 + 99 * math.cos(i * PI / 4), 100 + 99 * math.sin(i * PI / 4)], fill='#4a4a44', width=4) for i in range(8)]; d.ellipse([72, 72, 128, 128], outline='#4a4a44', width=4); return im
def lunette(day):   # a half round window, small panes
    im, d = pic(360, 180, '#d4e2ee' if day else '#111722'); [d.line([i * 20, 0, i * 20, 180], fill='#5a5a52', width=6 if i in (6, 12) else 1) for i in range(19)]; [d.line([0, j * 20, 360, j * 20], fill='#5a5a52', width=1) for j in range(10)]; return im
def poster(k):
    T = [('ARMS & IDLENESS', 'Five hundred years of standing very still', '#7a1d22', '#f0d9a0'), ('THE LATE CATS', 'Stone, bronze, and one that wandered in', '#23404a', '#f1e6cf'), ('BLUE & WHITE', 'Vases nobody was allowed to touch', '#e9e4d8', '#24477a'), ('GILT', 'Two hundred frames and what was in them', '#c99b3c', '#2a1a10')][k]
    im = sign(300, 460, T[2], [(T[0], 'PlayfairDisplay', T[3], .74, .1), (T[1], 'PlayfairDisplay', T[3], .84, .032), ('GREAT HALL · ALL WINTER', 'Oswald', T[3], .93, .035)]); im.paste(painting(('wood', 'rings', 'still', 'blocks')[k], 260, 270, 31 + k).resize((260, 270)), (20, 22)); return im
def arms(k):   # a banner: our own beasts and bars
    im, d = pic(150, 240, '#7a1d22'); C = [('#a8242f', '#e8c04a'), ('#24477a', '#e9e4d8'), ('#2f5a3f', '#e8c04a'), ('#1c1a18', '#e9e4d8'), ('#c99b3c', '#1f2f55')][k % 5]; d.rectangle([0, 0, 150, 240], fill=C[0]); c = C[1]
    if k % 5 == 0: [d.polygon([(0, 30 + i * 70), (75, 60 + i * 70), (150, 30 + i * 70), (150, 58 + i * 70), (75, 88 + i * 70), (0, 58 + i * 70)], fill=c) for i in range(3)]
    if k % 5 == 1: d.rectangle([0, 0, 75, 120], fill=c); d.rectangle([75, 120, 150, 240], fill=c); [d.ellipse([x - 22, y - 22, x + 22, y + 22], outline=q, width=9) for x, y, q in ((37, 60, C[0]), (112, 180, C[0]), (112, 60, c), (37, 180, c))]
    if k % 5 == 2: [d.polygon([(75 + (r if i % 2 == 0 else r * .42) * math.sin(i * PI / 6), y - (r if i % 2 == 0 else r * .42) * math.cos(i * PI / 6)) for i in range(12)], fill=c) for y, r in ((70, 46), (170, 46))]
    if k % 5 == 3: [d.rectangle([i * 37.5, j * 40, i * 37.5 + 37.5, j * 40 + 40], fill=c) for i in range(4) for j in range(6) if (i + j) % 2]
    if k % 5 == 4: d.polygon([(0, 0), (40, 0), (150, 200), (150, 240), (110, 240), (0, 40)], fill=c); d.ellipse([88, 24, 134, 70], fill='#a8242f'); d.ellipse([16, 168, 62, 214], fill='#a8242f')
    return im

# ---------------------------------------------------------------- things made for these rooms
import contextlib
@contextlib.contextmanager
def leaning(R, x, y, z, yaw=0, roll=0):   # a frame that leans to one side
    c, s = math.cos(roll), math.sin(roll)
    with R.frame(x, y, z, yaw):
        R.M.append(R.M[-1] @ np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]))
        try: yield
        finally: R.M.pop()
def sword(R, x, y, z, yaw=0, roll=0, L=1.0, curve=0, gold=GILT):   # its grip at x y z, the blade up
    with leaning(R, x, y, z, yaw, roll):
        n = 7; t = np.linspace(0, 1, n); w = .026 * (1 - .45 * t); w[-1] = .001; bx = curve * t ** 2; Y = .1 + L * t; rib = .006 * (1 - .6 * t); rib[-1] = .0005
        for q in (-1, 1):
            for e in (-1, 1): P = np.array([[(b + e * a, v, 0), (b, v, q * d)] for a, b, v, d in zip(w, bx, Y, rib)]); N = np.broadcast_to(np.array([e * .3, 0, q * 1.]), P.shape); (R.grid if e * q > 0 else lambda P, N, uv, *k: R.grid(P[:, ::-1], N, uv[:, ::-1], *k))(P, N, np.stack([P[..., 0], P[..., 1]], -1), 'chrome', '#c9ced2')
        R.tube([(0, -.09, 0), (0, 0, 0), (0, .09, 0)], [.013, .017, .014], 'leather', '#3a1c16', n=7); R.lathe([(.0, 0), (.02, .006), (.028, .022), (.02, .038), (.008, .042)], 0, -.135, 0, 'brass', gold, 10)
        if curve: R.tube([(0, .1, 0), (.06, .06, 0), (.07, -.02, 0), (.01, -.1, 0)], [.007, .009, .008, .005], 'brass', gold, n=5); R.tube([(-.07, .11, 0), (0, .1, 0)], [.004, .01], 'brass', gold, n=5)
        else: R.tube([(-.13, .115, 0), (-.06, .098, 0), (0, .1, 0), (.06, .098, 0), (.13, .115, 0)], [.011, .008, .011, .008, .011], 'brass', gold, n=6)
def shield(R, x, y, z, k, s=1.0):   # long and pointed, bowed, with one of our own coats on it; hangs in +z
    v = np.linspace(0, 1, 11); hw = np.interp(v, [0, .06, .25, .45, .7, .9, 1], [.12, .2, .27, .265, .17, .06, .004]) * s; u = np.linspace(-1, 1, 9); P = np.array([[(x + a * h, y + (.62 - 1.24 * t) * s - .05 * a * a * (t < .1) * s, z + (.13 - .11 * a * a * (h / (.27 * s)) ** 1.2 - .05 * t) * s) for a in u] for t, h in zip(v, hw)]); N = np.stack([np.broadcast_to(u * .75, (11, 9)), np.full((11, 9), -.05), np.full((11, 9), .8)], -1); uv = np.stack([np.broadcast_to(u * .5 + .5, (11, 9)), np.broadcast_to(1 - v[:, None], (11, 9))], -1); R.grid(P, N, uv, 'paper', None, two=True, print_=f'arm{k}')
    e = [tuple(p) for p in P[:, 0]] + [tuple(p) for p in P[::-1, -1]] + [tuple(p) for p in P[0, ::-2]]; R.tube(e, .011 * s, 'steel', '#8d9296', n=5, caps=False); c = P[4, 4]
    with R.upright(float(c[2]), back=True): R.lathe([(.06 * s, 0), (.05 * s, .03 * s), (.02 * s, .05 * s), (0, .055 * s)], float(c[0]), 0, float(c[1]), 'steel', '#a9afb2', 12)
def round_shield(R, x, y, z, r=.42):
    with R.upright(z, back=True): R.lathe([(r, 0), (r * 1.03, .02), (r * .95, .035), (r * .9, .045), (r * .4, .11), (r * .36, .125), (r * .3, .12), (r * .22, .17), (r * .08, .21), (0, .215)], x, 0, y, 'steel', '#8d9296', 18); [R.lathe([(.017, 0), (.012, .014), (0, .017)], x + r * .93 * math.cos(v), .036, y + r * .93 * math.sin(v), 'brass', GILT, 6) for v in np.arange(8) * PI / 4]
def strongbox(R, x, y, z, yaw=0, s=1.0):   # oak and iron, its lid a barrel
    with R.frame(x, y, z, yaw):
        w, h, d = 1.1 * s, .42 * s, .6 * s; R.box(0, .05, 0, w, h, d, 'oldplanks', '#6a4a2c', bevel=.008); a = np.linspace(0, PI, 11); c, q = np.cos(a), np.sin(a); T = h + .06; N = np.stack([0 * a, q, c], -1); P = np.array([[(e * w / 2, T + .24 * s * n, d / 2 * m) for m, n in zip(c, q)] for e in (1, -1)]); sheet(R, P, np.stack([N, N]), 'oldplanks', '#74512f')
        for e in (-1, 1): [fq(R, (e * w / 2, T, d / 2 * m1), (e * w / 2, T, d / 2 * m2), (e * w / 2, T + .24 * s * n2, d / 2 * m2), (e * w / 2, T + .24 * s * n1, d / 2 * m1), (e * 9, T, 0), 'oldplanks', '#5d4026') for m1, m2, n1, n2 in zip(c, c[1:], q, q[1:])]
        for b in (-.42, -.14, .14, .42):
            u = b * w; R.box(u, .04, 0, .07 * s, h + .01, d + .02, 'iron', '#35322e', bevel=.003, skip='nt'); P = np.array([[(u + e * .035 * s, T + (.24 * s + .008) * n, (d / 2 + .008) * m) for m, n in zip(c, q)] for e in (1, -1)]); sheet(R, P, np.stack([N, N]), 'iron', '#35322e'); [R.lathe([(.014, 0), (.01, .01), (0, .013)], u, T + .24 * s * n + .004, d / 2 * m, 'steel', '#8a847a', 6) for m, n in ((.35, .93), (-.35, .93))]
        for i in range(5): u = (i - 2) * .17 * w; R.box(u, h * .6, d / 2 + .012, .09 * s, .13 * s, .02, 'brass', '#8a6a36', bevel=.004, skip='n'); R.box(u, h * .6 + .04, d / 2 + .024, .012, .035, .004, 'paint', '#0c0a08', bevel=0, skip='n')
        [R.box(e * (w / 2 - .05), 0, f * (d / 2 - .05), .1, .06, .1, 'iron', '#35322e', bevel=.004) for e in (-1, 1) for f in (-1, 1)]
def lacquer(k):   # one leaf of the screen: gold hills, a crane or a moon on black
    im, d = pic(120, 400, '#15100e'); r = np.random.default_rng(40 + k); [d.polygon([(0, 400)] + [(x, y0 + 26 * math.sin(x / 31 + k * 1.3 + j) + 9 * math.sin(x / 9 + j)) for x in range(0, 124, 4)] + [(120, 400)], fill=c) for j, (y0, c) in enumerate(((270, '#4d3514'), (305, '#7a5520'), (345, '#b5862f')))]
    for i in range(16): x, y = r.integers(4, 116), r.integers(205, 330); d.line([x, y, x + r.integers(-9, 9), y - 34], fill='#c99b3c', width=1); [d.ellipse([x + a - 5, y - 34 + b - 2, x + a + 5, y - 34 + b + 2], fill='#d8ab52') for a, b in r.integers(-9, 9, (4, 2))]
    if k == 2: d.ellipse([34, 44, 88, 98], fill='#e3bd66')
    else: x, y = 60 - 20 * (k == 0), 100 + 26 * k; d.polygon([(x, y), (x - 40, y - 26), (x - 6, y + 9)], fill='#efe6d2'); d.polygon([(x, y), (x + 34, y - 36), (x + 10, y + 7)], fill='#efe6d2'); d.line([x - 14, y + 5, x + 28, y + 14], fill='#efe6d2', width=5); d.line([x + 24, y + 13, x + 42, y + 2], fill='#efe6d2', width=2); d.ellipse([x + 38, y - 3, x + 45, y + 4], fill='#a8242f')
    d.rectangle([3, 3, 116, 396], outline='#c99b3c', width=2); return im
def screen(R, x, y, z, yaw):   # four leaves, standing in a zigzag
    with R.frame(x, y, z, yaw):
        w = .5; f = .42; c, s = math.cos(f), math.sin(f)
        for i in range(4):
            e = 1 if i % 2 else -1; a = (i - 1.5) * w * c
            with R.frame(a, 0, 0, e * f):
                R.box(0, .06, 0, w - .01, 1.86, .03, 'walnut', '#17110e', bevel=.004); [R.box(q * (w / 2 - .035), 0, 0, .05, 1.94, .036, 'walnut', '#2a1610', bevel=.004) for q in (-1, 1)]
                for q in (1, -1): k = i if q > 0 else 3 - i; R.decal(None, (-q * .19, .16, q * .017), (q * .19, .16, q * .017), (q * .19, 1.84, q * .017), (-q * .19, 1.84, q * .017), size=(120, 400), key=f'lac{k}')
def vase(R, x, y, z, s, tint, band, kind=0, surf='laminate2', n=20):   # turned, with a few rings of colour painted on
    p = [[(0, 0), (.09, 0), (.085, .02), (.15, .14), (.19, .3), (.175, .4), (.09, .5), (.075, .56), (.12, .62), (.11, .62), (.065, .55)], [(0, 0), (.11, 0), (.1, .03), (.05, .08), (.06, .12), (.13, .24), (.15, .4), (.1, .54), (.06, .62), (.07, .7), (.1, .74), (.09, .74), (.05, .66)], [(0, 0), (.08, 0), (.07, .015), (.022, .04), (.02, .11), (.05, .14), (.085, .2), (.09, .27), (.08, .27), (.06, .17), (0, .15)]][kind]; R.lathe([(a * s, b * s) for a, b in p], x, y, z, surf, tint, n)
    if band:
        q = p[2:9]; hs = [b for a, b in q]; rs = [a for a, b in q]
        for h, t in ((.13, .012), (.2, .03), (.33, .05), (.45, .012)): R.lathe([((np.interp(h + v, hs, rs) + .0015) * s, (h + v) * s) for v in np.linspace(0, t, 3)], x, y, z, surf, band, n)
# ---------------------------------------------------------------- the Great Hall
def bay(R, xb):   # a sail of stone over a square, a dome on its ring, a round light at the top
    with R.frame(xb, 0, ZC):
        S = A_ * math.sqrt(2)
        for q in range(8):
            a = np.linspace(0, PI / 4, 9) + q * PI / 4; e = A_ / np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))); P = []
            for t in np.linspace(0, 1, 6): r = A_ + (e - A_) * t; P.append(np.stack([r * np.cos(a), SP + np.sqrt(np.maximum(0, S * S - r * r)), r * np.sin(a)], -1))
            P = np.array(P); N = np.array([0, SP, 0]) - P; sheet(R, P, N / np.linalg.norm(N, axis=-1, keepdims=True), 'plaster', ST)
        R.lathe([(A_, TOP), (6.7, TOP + .08), (6.66, TOP + .5)], 0, 0, 0, 'plaster', ST2, 48, inside=True); r = np.linspace(6.66, 2.3, 9); R.lathe([(v, TOP + .5 + 2.5 * (1 - (v / 6.66) ** 2)) for v in r] + [(2.2, TOP + 3.0)], 0, 0, 0, 'plaster', '#d5c8b0', 48, inside=True)
        hoop(R, A_ - .1, TOP + .02, .17); hoop(R, 6.6, TOP + .5, .1, DK); hoop(R, 4.7, TOP + 1.72, .09); hoop(R, 2.32, TOP + 2.72, .14); yo = TOP + 2.95
        with R.frame(0, yo, 0):
            for n_, pt in (('ocn', None), ('oc', 'day')):
                def put():
                    b = np.linspace(0, 2 * PI, 33); P = np.zeros((2, 33, 3)); P[0, :, 0] = .04 * np.cos(b); P[0, :, 2] = .04 * np.sin(b); P[1, :, 0] = 2.28 * np.cos(b); P[1, :, 2] = 2.28 * np.sin(b); P[..., 1] = 0 if pt else .05; uv = np.stack([P[..., 0] / 4.6 + .5, P[..., 2] / 4.6 + .5], -1); sheet(R, P, (0, -1., 0), 'paper', None, uv=uv, print_=n_, glow=1.7 if pt else 0)
                R.G2.append((R.M[-1].copy(), put)) if pt else put()
        R.window((-1.9, yo - .05, -1.9), (1.9, yo - .05, -1.9), (1.9, yo - .05, 1.9), (-1.9, yo - .05, 1.9), (3, 3), 1.6)
        for i in range(12): a = (i + .5) * PI / 6; R.lathe([(.05, 0), (.1, .04), (.1, .12)], 6.2 * math.cos(a), TOP + .52, 6.2 * math.sin(a), 'brass', BRONZE, 8); R.cyl(6.2 * math.cos(a), TOP + .5, 6.2 * math.sin(a), .07, .015, 'paint', '#ffe2b0', 8, glow=4, lamp='A')
        R.spot((0, TOP + 2.2, 0), (0, -1, 0), 75, '#ffe8cc', 80, .8, .8); R.spot((0, TOP - .2, 0), (0, 1, 0), 7, '#ffe8cc', 86, .8, 1.2); R.spot((0, TOP + 2, 0), (0, -1, 0), 5, '#a9bcd8', 60, .9, .5, group='B')
        for cx in (-1, 1):   # what hides in the corners shines up into the sails
            for cz in (-1, 1): R.spot((cx * 6.3, SP + .2, cz * 6.3), (-cx * .35, 1, -cz * .35), 6, '#ffdcb0', 80, .8, .3)
def arch(R, x, z, yaw, d):   # the round barrel of a big arch, d deep into +z of its frame, from its face at z
    with R.frame(x, 0, z, yaw):
        a = np.linspace(0, PI, 25); c, s = np.cos(a), np.sin(a); P = [np.stack([A_ * c, SP + A_ * s, 0 * a + v], -1) for v in np.linspace(0, d, 3)]; N = np.stack([-c, -s, 0 * a], -1); sheet(R, P, np.stack([N] * 3), 'plaster', ST2); R.tube([(A_ * .99 * p, SP + A_ * .99 * q, .0) for p, q in zip(c, s)], .13, 'plaster', ST, n=6, caps=False)
def balustrade_(R, x0, x1, y, z):   # along x in the current frame
    n = max(1, round((x1 - x0) / .56)); m, w = (x0 + x1) / 2, x1 - x0; stone(R, m, y, z, w, .16, .34, ST2); stone(R, m, y + .95, z, w, .15, .4, ST); [R.lathe([(.06, 0), (.095, .3), (.04, .62), (.06, .79)], x0 + (i + .5) * w / n, y + .16, z, 'plaster', ST, 6) for i in range(n)]; R.solid(m, y, z, w, 1.1, .34, 0, 'stone', cover=True)
def recess(R, x, z, yaw, kind, k=0):   # what is under one big arch: the wall RC behind the hall's face; the frame looks out into the hall (+z)
    with R.frame(x, 0, z, yaw):
        t = np.linspace(0, PI, 25); w, h = {'front': (6.4, 3.6), 'stairs': (SW, 5.0), 'gate': (6.0, 4.6)}.get(kind, (0, 0)); face = Polygon([(-A_, 0), (A_, 0), (A_, SP)] + [(A_ * math.cos(a), SP + A_ * math.sin(a)) for a in t] + [(-A_, SP)]); lr = 3.1; ly = 10.2; win = kind in ('front', 'side'); cut = Polygon()
        if w: cut = cut.union(sbox(-w / 2, -1, w / 2, h))
        if win: cut = cut.union(Polygon([(lr * math.cos(a), ly + lr * math.sin(a)) for a in t]))
        with R.upright(0, back=True):
            low = sbox(-20, -1, 20, BAL); R.poly(list(face.exterior.coords), 0, 'plaster', ST, cut=cut.union(sbox(-20, BAL, 20, 40))); R.poly(list(face.exterior.coords), 0, 'plaster', '#b5a284' if not win else '#c2ae8c', cut=cut.union(low))
        if win:
            with R.frame(0, ly, 0):
                headed(R, 'x', 0, 0, lr, -.35, 2 * lr, 0, 0, 'lun'); q = lambda: headed(R, 'x', 0, 0, lr, -.33, 2 * lr, 0, 1.5, 'lud'); R.G2.append((R.M[-1].copy(), q)); archring(R, 0, 0, 0, 0, lr, .4, .16, 'plaster', ST2, n=20); stone(R, 0, -.3, .08, 2 * lr + .9, .3, .22, ST2, skip='n'); R.window((-lr * .8, .1, -.2), (lr * .8, .1, -.2), (lr * .8, lr * .72, -.2), (-lr * .8, lr * .72, -.2), (6, 3), 1.0)
                c, s = np.cos(t), np.sin(t); sheet(R, [np.stack([lr * c, lr * s, 0 * t + v], -1) for v in (-.36, 0)], np.stack([np.stack([-c, -s, 0 * t], -1)] * 2), 'plaster', ST2)
        # the balcony: a shelf of stone, its front, its rail; warm lamps under it and on it
        stone(R, 0, BAL - .55, RC / 2, 2 * A_, .55, RC, ST, skip='newt', bevel=0); R.quad((-A_, BAL, RC), (A_, BAL, RC), (A_, BAL, 0), (-A_, BAL, 0), 'marble', DK); stone(R, 0, BAL - .16, RC + .06, 2 * A_, .16, .24, ST2, skip='n'); balustrade_(R, -A_, A_, BAL, RC - .16)
        glowline(R, (-A_ + .5, BAL - .56, .3), (A_ - .5, BAL - .56, .3), (A_ - .5, BAL - .56, .5), (-A_ + .5, BAL - .56, .5), 5, '#ffdcb0'); glowline(R, (-A_ + .4, BAL + .5, .9), (-A_ + .4, BAL + .5, 1.1), (A_ - .4, BAL + .5, 1.1), (A_ - .4, BAL + .5, .9), 7, '#ffdcb0', show=False)
        for s in (-1, 1): R.spot((s * 5.8, BAL - .6, .8), (0, -1, 0), 2.6, '#ffe8cc', 80, .8, .1, group='B')
        if w: [column(R, s * (w / 2 - .55), .8, BAL - .55, .42, 'plaster', ST, 12) for s in (-1, 1)] if kind != 'front' else None; stone(R, 0, h, .06, w + .5, .3, .12, ST2, skip='n'); [stone(R, s * (w / 2 + .14), 0, .06, .28, h, .12, ST2, skip='nb') for s in (-1, 1)]
        if kind != 'front' and w: R.wall((A_, 0), (w / 2, 0), 'plaster', ST, h=.001, y=0, th=.4) if False else None
        # solid stone beside the opening
        for s in (-1, 1):
            if w: R.solid(s * (w / 2 + A_) / 2, 0, -.2, A_ - w / 2, BAL, .4, 0, 'stone')
        if not w and kind != 'staff': R.solid(0, 0, -.2, 2 * A_, BAL, .4, 0, 'stone')
        if kind == 'staff': [R.solid((u0 + u1) / 2, y, -.2, u1 - u0, BAL - y, .4, 0, 'stone') for u0, u1, y in ((-A_, 1.9, 0), (2.9, A_, 0), (1.9, 2.9, 2.2))]   # (the little door is 2.4 to one side)
        courses(R, (A_, 0), (-A_, 0), .9, BAL - .7, .8, '#a3937a', .006) if not w else None
        if kind in ('plain', 'staff'):
            for x_, k_ in (((-3.9, 3), (3.9, 2)) if kind == 'plain' else ((3.9, 1),)): wallpic(R, poster(k_), x_, 2.5, 0, 1.7, 2.6, 0, size=(200, 306), key=f'po{k_}', off=.055); stone(R, x_, 1.08, .02, 1.9, 2.82, .03, '#2a241c', skip='n', bevel=0)
            if kind == 'plain': stone(R, 0, 0, .5, 1.6, .9, 1.0, ST2, skip='n', solid='stone'); R.prop('bust0@marble', 0, .9, .55, .15, s=1.35); archring(R, 0, 3.0, 0, 0, 1.15, .24, .12, 'plaster', ST2, foot=2.1)
        if kind == 'side':
            wallpic(R, poster(k), -3.2, 2.5, 0, 1.7, 2.6, 0, size=(200, 306), key=f'po{k}', off=.055); stone(R, -3.2, 1.08, .02, 1.9, 2.82, .03, '#2a241c', skip='n', bevel=0)
            with R.frame(3.0, 0, 0): stone(R, 0, 0, .5, 1.5, .9, 1.0, ST2, skip='n', solid='stone'); vase(R, 0, .9, .52, 1.3, '#e4e8e6', '#2b4f86'); bouquet(R, 0, 1.68, .52, k); archring(R, 0, 3.0, 0, 0, 1.05, .22, .12, 'plaster', ST2, foot=2.1)
        if kind == 'front': doors(R, w, h)
def bouquet(R, x, y, z, seed):   # branches in a big vase: thin tubes and flat leaves
    r = np.random.default_rng(seed + 5)
    for i in range(13):
        a, k = r.random() * 2 * PI, .35 + .75 * r.random(); tip = (x + math.cos(a) * k * .8, y + .55 + .8 * r.random(), z + math.sin(a) * k * .55); R.tube([(x, y - .1, z), ((x + tip[0]) / 2, y + .45, (z + tip[2]) / 2), tip], [.012, .009, .004], 'walnut', '#4a3a26', n=4, caps=False)
        for j in range(5): p = np.array(tip) * (1 - j * .13) + np.array((x, y + .3, z)) * (j * .13) + (r.random(3) - .5) * .14; ovoid(R, p - (.05, .02, 0), p + (.05, .02, .02), .05, 'paper', ('#e7a0a8', '#f1d6cc', '#5f7a48', '#d97a88')[int(r.integers(4))], 5, 3)
def doors(R, w, h):   # three pairs in bronze, the avenue behind their glass
    R.box(0, 2.9, -.12, w, .5, .22, 'brass', BRONZE, bevel=.02); im = sign(560, 50, '#2a2118', [('FIFTH AVENUE', 'PlayfairDisplay', '#f0cf86', .5, .62)]); wallpic(R, im, 0, 3.15, 0, 3.4, .3, 0, size=(300, 27), glow=.6); R.solid(0, 0, -.2, w, h, .3, 0, 'metal')
    for i in range(3):
        x = (i - 1) * 2.13; [R.box(x + s * 1.04, 0, -.12, .12, 3.4, .22, 'brass', BRONZE, bevel=.015) for s in (-1, 1)]
        for s in (-1, 1): c = x + s * .49; [R.box(c + e * .42, .02, -.14, .12, 2.86, .07, 'brass', BRONZE, bevel=.01) for e in (-1, 1)]; [R.box(c, y, -.14, .78, q, .07, 'brass', BRONZE, bevel=.01) for y, q in ((.02, .34), (2.7, .18))]; R.box(c - s * .3, 1.0, -.08, .035, .55, .04, 'brass', GILT, bevel=.008); R.quad((c - .38, .36, -.16), (c + .38, .36, -.16), (c + .38, 2.7, -.16), (c - .38, 2.7, -.16), 'paint', '#141a24'); g = (lambda c=c: R.quad((c - .37, .37, -.15), (c + .37, .37, -.15), (c + .37, 2.69, -.15), (c - .37, 2.69, -.15), 'paint', '#cfe0ee', glow=1.3)); R.G2.append((R.M[-1].copy(), g))
        R.box(x, .005, 1.3, 1.9, .012, 2.2, 'rubber', '#26241f', bevel=0, skip='b')
def greathall(R):
    R.poly([(-XW, 0), (XW, 0), (XW, SZ), (-XW, SZ)], 0, 'terrazzo', '#cabfac')
    for xb in BX:   # a line of dark marble round every bay, and a big square in it
        for e in (6.6, 4.2): [R.quad((xb + a - (0 if v else .1), .004, ZC + b + (.1 if v else 0)), (xb + c + (0 if v else .1), .004, ZC + b + (.1 if v else 0)), (xb + c + (0 if v else .1), .004, ZC + d - (.1 if v else 0)), (xb + a - (0 if v else .1), .004, ZC + d - (.1 if v else 0)), 'marble', '#8d6f52') for a, c, b, d, v in ((-e, e, -e, -e, 1), (-e, e, e, e, 1), (-e, -e, e, -e, 0), (e, e, e, -e, 0))]
        bay(R, xb)
    for x in (A_, -A_ - (P_ - 2 * A_)): arch(R, x, ZC, PI / 2, P_ - 2 * A_)
    for xb, kf, kb in ((0, 'front', 'stairs'), (P_, 'side', 'staff'), (-P_, 'side', 'plain')):
        arch(R, xb, ZA, PI, RC); arch(R, xb, ZB, 0, RC); recess(R, xb, ZA - RC, 0, kf, 0 if xb > 0 else 1); recess(R, xb, ZB + RC, PI, kb, 2)
    arch(R, XE, ZC, PI / 2, RC); arch(R, -XE, ZC, -PI / 2, RC); recess(R, XW, ZC, -PI / 2, 'gate'); recess(R, -XW, ZC, PI / 2, 'gate')
    for x, w in ((A_ + .7, 1.4), (-A_ - .7, 1.4), (XE + .8, RC), (-XE - .8, RC)):   # the piers
        for z in (ZA - RC / 2, ZB + RC / 2):
            stone(R, x, 0, z, w + .08, SP, RC + .08, ST, solid='stone', bevel=.02); stone(R, x, 0, z, w + .22, 1.0, RC + .22, ST2, skip='b'); stone(R, x, SP - .55, z, w + .26, .22, RC + .26, ST2); stone(R, x, SP - .33, z, w + .4, .34, RC + .4, ST); s = 1 if z < ZC else -1
            if w < 1.5: R.box(x, 6.55, z + s * (RC / 2 + .03), 1.0, 1.0, .06, 'plaster', ST2, bevel=.02); r = [(.46, 0), (.4, .05), (.3, .03), (0, .05)]; R.M.append(R.M[-1] @ np.array([[1, 0, 0, x], [0, 0, 1, 7.05], [0, s, 0, z + s * (RC / 2 + .06)], [0, 0, 0, 1.]])) if False else None
    # the desk: eight sides of pale stone, and in its middle the cat
    with R.frame(0, 0, ZC):
        for i in range(8):
            a = (i + .5) * PI / 4
            with R.frame(2.6 * math.sin(a), 0, 2.6 * math.cos(a), a): R.box(0, 0, 0, 2.3, .98, .5, 'marble', MB, bevel=.0); R.box(0, .98, 0, 2.43, .06, .7, 'marble', '#efe8da', bevel=.02); R.box(0, .12, .26, 1.8, .7, .02, 'marble', '#b9a98c', bevel=.008, skip='n'); [R.box((j - 2) * .34, .36, .285, .24, .32, .015, 'paper', ('#a8242f', '#24477a', '#c99b3c', '#2f5a3f', '#e9e4d8')[(i + j) % 5], bevel=0, skip='n') for j in range(5)] if i % 2 else None; R.solid(0, 0, 0, 2.1, 1.05, .6, 0, 'stone', cover=True)
        [R.box(1.6 * math.sin(a), .98, 0, .1, .1, .1, 'paper', '#fff', bevel=0) for a in ()]; R.lathe([(1.0, 0), (1.0, .15), (.85, .2), (.82, 1.15), (.95, 1.25), (.95, 1.35), (0, 1.35)], 0, 0, 0, 'marble', ST2, 8); R.solid(0, 0, 0, 1.6, 4, 1.6, 0, 'stone'); R.prop('cat@limestone', 0, 1.35, .05, PI, s=2.35)
        im = sign(300, 60, '#2a2118', [('TICKETS', 'PlayfairDisplay', '#f0cf86', .5, .62)]); wallpic(R, im, 0, 1.22, -2.62, .9, .18, PI, size=(140, 28), glow=.7, key='tix', off=.055); R.box(0, 1.04, -2.6, .95, .28, .04, 'brass', BRONZE, bevel=.008); R.box(-.5, 1.04, -2.4, .36, .12, .34, 'plastic', '#2a2c2e', bevel=.012); R.box(-.5, 1.16, -2.34, .3, .2, .04, 'plastic', '#1a1c1e', bevel=.008, tilt=-.3)
    for s in (-1, 1): bench_(R, s * P_, ZC, PI / 2, 3.2); bench_(R, s * (P_ - 4.4), ZC + 4, 0, 2.6)
    for s, n_ in ((1, 'SCULPTURE'), (-1, 'ARMS & ARMOUR')): im = sign(620, 60, '#cbbda4', [(n_, 'PlayfairDisplay', '#4a3c2a', .52, .72)]); wallpic(R, im, s * (XW - .13), 4.78, ZC, 4.2, .4, -s * PI / 2, size=(330, 32), key=n_)
    im = sign(620, 60, '#cbbda4', [('PICTURES', 'PlayfairDisplay', '#4a3c2a', .52, .72)]); wallpic(R, im, 0, 5.2, SZ - .53, 4.2, .34, PI, size=(330, 32), key='PICT')
    camera(R, 'cam0', 7.4, 4.6, ZB + RC - 1.65, PI + .5) if False else None
def gilt(R, x, y, z, w, h, yaw, t=.13):   # a carved frame: three steps of gold round a picture
    with R.frame(x, 0, z, yaw):
        for a, b, d, c in ((t, .0, .05, '#c99a4a'), (t * .72, t * .1, .085, '#f0c870'), (t * .2, .0, .065, '#ffe09a')):
            for s in (-1, 1): R.box(0, y + s * (h / 2 + b + a / 2) - a / 2, d / 2, w + 2 * (a + b), a, d, 'brass', c, bevel=0, skip='n'); R.box(s * (w / 2 + b + a / 2), y - h / 2 - b, d / 2, a, h + 2 * b, d, 'brass', c, bevel=0, skip='ntb')
def pict(R, kd, x, y, z, w, h, yaw, sd, px=130, label=True): hang(R, kd, x, y, z, w, h, yaw, sd, px=px, frame='none', label=label); gilt(R, x, y, z, w, h, yaw, .07 + .05 * min(w, h))
def bench_(R, x, z, yaw, L):
    with R.frame(x, 0, z, yaw): R.box(0, .4, 0, L, .09, .5, 'oak', '#9a7446', bevel=.02); [R.box(s * L * .38, 0, 0, .1, .4, .42, 'oak', '#7a5a34', bevel=.02) for s in (-1, 1)]; R.solid(0, 0, 0, L, .46, .5, 0, 'wood', cover=True)

# ---------------------------------------------------------------- the stairs
def stairs(R):
    hw = SW / 2; q = ('plaster', ST); H = 11.0
    for i in range(NS):
        y, z = i * RI, SZ - .4 + i * RU; R.quad((hw, y, z), (-hw, y, z), (-hw, y + RI, z), (hw, y + RI, z), 'marble', '#b3a68e'); R.quad((-hw, y + RI, z + RU), (hw, y + RI, z + RU), (hw, y + RI, z - .02), (-hw, y + RI, z - .02), 'marble', '#d5cab5')
        R.solid(0, 0, z + RU / 2, SW, y + RI, RU, 0, 'stone')
    z1 = LZ - .4; z2 = z1 + 3.4; R.poly([(-hw, z1), (hw, z1), (hw, z2), (-hw, z2)], UP, 'marble', '#c9bda6'); R.solid(0, UP - .4, (z1 + z2) / 2, SW, .4, z2 - z1, 0, 'stone')
    R.wall((-hw, SZ - .4), (-hw, z2), *q, h=H, th=.4, solid='stone'); R.wall((hw, z2), (hw, SZ - .4), *q, h=H, th=.4, solid='stone'); [courses(R, *w, 1.0, H - 1, .9, '#a3937a', .006) for w in (((-hw, SZ - .4), (-hw, z2)), ((hw, z2), (hw, SZ - .4)))]
    with R.upright(z2): R.poly([(-hw, UP), (hw, UP), (hw, H), (-hw, H)], 0, 'plaster', ST, cut=sbox(-1.6, UP - 1, 1.6, UP + 3.4)); [R.solid(s * 2.8, UP, z2 + .2, 2.4, 6, .4, 0, 'stone') for s in (-1, 1)]
    with R.upright(SZ - .4, back=True): R.poly([(-hw, 5.0), (hw, 5.0), (hw, H), (-hw, H)], 0, 'plaster', ST)
    R.poly([(-hw, SZ - .4), (hw, SZ - .4), (hw, z2), (-hw, z2)], H, 'plaster', '#d8ccb4', up=False); [R.box(0, H - .3, z, SW, .3, .4, 'plaster', ST2, bevel=.02, skip='tew') for z in np.linspace(SZ + 1.2, z2 - .6, 5)]
    skylight(R, 0, H - .02, (SZ + z2) / 2, 3.4, 8.4, 1.2); [stone(R, s * (hw - .1), H - .7, (SZ + z2) / 2, .2, .3, z2 - SZ, ST2, skip='nsb') for s in (-1, 1)]
    for s in (-1, 1):
        x = s * (hw - .28); f = lambda z: max(0, (z - SZ + .4) / RU * RI); R.tube([(x, 1.0, SZ - .6), (x, f(z1) + .95, z1), (x, UP + .95, z1 + .5)], .035, 'brass', GILT, n=8); [R.tube([(x, f(z), z), (x, f(z) + .95, z)], .018, 'brass', BRONZE, n=6, caps=False) for z in np.linspace(SZ, z1, 8)]
        for z in (SZ + 2.4, SZ + 6): R.box(s * (hw - .06), f(z) + 2.5, z, .12, .3, .24, 'brass', BRONZE, bevel=.03); R.lathe([(.05, 0), (.13, .04), (.16, .16), (.13, .28), (.05, .32)], s * (hw - .22), f(z) + 2.75, z, 'paint', '#ffe2b0', 12, glow=2.4, lamp='A'); R.spot((s * (hw - .5), f(z) + 2.9, z), (0, 1, 0), 3.5, '#ffd9a4', 179, .5, .15)
    R.spot((0, H - .5, SZ + 4), (0, -1, 0), 26, '#ffe2ba', 60, .8, .5); R.spot((0, H - .5, z2 - 1.6), (0, -1, 0), 14, '#ffe2ba', 60, .8, .5); R.spot((0, H - .5, SZ + 5), (0, -1, 0), 2.6, '#a9bcd8', 60, .9, .4, group='B')
def skylight(R, x, y, z, w, d, sky, lamp=.9):   # a ceiling of frosted glass in iron
    R.quad((x - w / 2, y, z - d / 2), (x + w / 2, y, z - d / 2), (x + w / 2, y, z + d / 2), (x - w / 2, y, z + d / 2), 'paint', '#28303c'); g = lambda: R.quad((x - w / 2, y - .01, z - d / 2), (x + w / 2, y - .01, z - d / 2), (x + w / 2, y - .01, z + d / 2), (x - w / 2, y - .01, z + d / 2), 'paint', '#e6eef4', glow=.8); R.G2.append((R.M[-1].copy(), g))
    n, m = max(2, round(w / .9)), max(2, round(d / 1.1)); [R.box(x - w / 2 + i * w / n, y - .06, z, .05, .05, d, 'paint', '#d8d0c0', bevel=0, skip='tns') for i in range(n + 1)]; [R.box(x, y - .06, z - d / 2 + i * d / m, w, .05, .05, 'paint', '#d8d0c0', bevel=0, skip='tew') for i in range(m + 1)]
    R.window((x - w / 2, y - .07, z - d / 2), (x + w / 2, y - .07, z - d / 2), (x + w / 2, y - .07, z + d / 2), (x - w / 2, y - .07, z + d / 2), (n, m), sky)

# ---------------------------------------------------------------- the sculpture hall, south
def plinth(R, x, z, w, h, d=None, tint='#3b423f', label=True, yaw=0):
    d = d or w
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, w + .08, .1, d + .08, 'marble', '#242826', bevel=.01); R.box(0, .1, 0, w, h - .1, d, 'marble', tint, bevel=.015); R.solid(0, 0, 0, w, h + .5, d, 0, 'stone', cover=True)
        if label: R.box(0, h * .62, d / 2 + .006, .2, .12, .012, 'paper', '#efeadd', bevel=0, skip='n')
def sculpture(R):
    with R.frame(G0, 0, ZC, PI / 2):   # z runs along it
        h, rise, L, X = 5.6, 4.6, SL, SH; W = ('plaster', '#c3bdae'); dr = [(5.0, 6.6), (12.0, 13.6), (19.0, 20.6)]
        R.poly([(-X, -.4), (X, -.4), (X, L), (-X, L)], 0, 'marble', '#77827c'); [R.quad((-X, .003, z + .02), (X, .003, z + .02), (X, .003, z - .02), (-X, .003, z - .02), 'marble', '#59635e') for z in np.arange(1, L, 1.4)]; [R.quad((x - .02, .003, L), (x + .02, .003, L), (x + .02, .003, 0), (x - .02, .003, 0), 'marble', '#59635e') for x in np.arange(-X + 1.0, X, 1.0)]
        for s in (-1, 1):
            R.wall(*(((-X, 0), (-X, L)) if s < 0 else ((X, L), (X, 0))), *W, h=h, th=.4, skirt=(.3, '#5d6660', 'marble'), solid='stone'); courses(R, *(((-X, 0), (-X, L)) if s < 0 else ((X, L), (X, 0))), .8, h - .6, .8, '#a19b8c', .005)
            R.box(s * (X - .14), h - .5, L / 2, .28, .22, L, 'plaster', '#b3ac9c', bevel=.02, skip='ns'); R.box(s * (X - .22), h - .28, L / 2, .44, .28, L, 'plaster', '#cbc5b6', bevel=.03, skip='ns')
            for a, b in dr:   # doorways that are only shown: dark bronze doors in a moulded frame under a small gable
                m = (a + b) / 2
                with R.frame(s * X, 0, m, -s * PI / 2): R.box(0, 0, .02, 1.5, 2.9, .06, 'brass', '#4a3d2a', bevel=.01, skip='nb'); [R.box(e * .37, .25 + j * .88, .06, .52, .7, .03, 'brass', '#5c4c34', bevel=.012, skip='n') for e in (-1, 1) for j in range(3)]; [stone(R, e * .92, 0, .08, .34, 3.0, .16, '#cbc5b6', skip='nb') for e in (-1, 1)]; stone(R, 0, 3.0, .1, 2.4, .4, .2, '#cbc5b6', skip='n'); stone(R, 0, 3.4, .16, 2.7, .14, .34, '#cbc5b6', skip='n')
        a = np.linspace(0, PI, 29); k = 1.45 / X; a0 = math.acos(k); c = lambda t: (X * np.cos(t), h + rise * np.sin(t))
        for lo, hi in ((0, a0), (PI - a0, PI)):
            t = np.linspace(lo, hi, 9); x, y = c(t); N = np.stack([-np.cos(t) / X, -np.sin(t) / rise, 0 * t], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); zs = np.linspace(0, L, 12); sheet(R, [np.stack([x, y, 0 * t + z], -1) for z in zs], np.stack([N] * 12), 'plaster', '#b5ae9d')
            for j in range(1, 6): q = lo + (hi - lo) * j / 6; X_, Y_ = c(q); R.box(X_ * .985, Y_ - .08, L / 2, .16, .12, L, 'plaster', '#cbc5b6', bevel=0, skip='ns')
            for z in np.arange(.7, L, 1.7): R.tube([(p * .985, v - .05, z) for p, v in zip(x, y)], .1, 'plaster', '#cbc5b6', n=4, caps=False)
        ys = h + rise * math.sin(a0); [R.box(s * 1.42, ys - .2, L / 2, .2, .5, L, 'plaster', '#cbc5b6', bevel=.02, skip='nst') for s in (-1, 1)]; skylight(R, 0, ys + .25, L / 2, 2.7, L, 1.5)
        for z, bk in ((L, False), (0, True)):
            with R.upright(z, back=bk): R.poly([(-X, 0), (X, 0)] + [(X * math.cos(t), h + rise * math.sin(t)) for t in a], 0, 'plaster', '#bdb6a6', cut=sbox(-3, -1, 3, 4.6) if bk else None)
        R.solid(0, 0, L + .2, 2 * X, h, .4, 0, 'stone'); archring(R, 0, 3.6, L, PI, 1.9, .34, .2, 'plaster', '#cbc5b6', n=18, foot=3.6)
        [R.solid(s * 4.0, 0, -.2, 2.0, h, .4, 0, 'stone') for s in (-1, 1)]
        # what stands here
        plinth(R, 0, L - 2.0, 1.3, .8, 1.2); R.prop('robed@marble', 0, .8, L - 2.0, PI, s=1.3); plinth(R, 0, 11.6, 1.3, .8, 2.3); R.prop('horse@marble', 0, .8, 11.8, PI - .25, s=1.0); plinth(R, 0, 21.2, 1.35, .6, 2.5); R.prop('lion@limestone', 0, .6, 21.2, PI, s=1.05)
        for n_, x, z, yaw, s, ph, w in (('bust0@marble', 3.1, 3.4, PI, 1.15, 1.2, .5), ('bust1@marble', -3.1, 3.4, PI, 1.1, 1.2, .5), ('horsehead@marble', 3.3, 8.6, -2.4, 1.0, 1.05, .8), ('bust2@bronze', -3.3, 8.6, 2.4, 1.1, 1.2, .5), ('horsehead@terra', -3.3, 15.4, 2.2, .9, 1.05, .74), ('cat@bronze', 3.3, 15.4, -2.2, .62, 1.1, .56), ('bust2@marble', 3.3, 21.6, -2.0, 1.15, 1.2, .5), ('horsehead@marble', -3.3, 21.6, 2.3, .95, 1.05, .78)): plinth(R, x, z, w, ph); R.prop(n_, x, ph, z, yaw, s=s)
        for z in (6.8, 17.0): bench_(R, 0, z, 0, 2.2)
        for z in (3.4, 8.6, 11.8, 15.4, 21.4, L - 2.0):
            for s in (-1, 1): xx = 3.2 if z not in (11.8, L - 2.0) else .4; R.spot((s * 2.2, ys - .3, z - 1.4), unit(A3(s * xx - s * 2.2, -6.8, 1.4)), 26, '#ffe6c4', 13, .5, .06); R.cyl(s * 1.75, ys - .42, z - 1.4, .07, .2, 'paint', '#22211e', 8)
        glowline(R, (-X + .45, h - .02, .5), (-X + .45, h - .02, L - .5), (-X + .6, h - .02, L - .5), (-X + .6, h - .02, .5), 11, '#ffdcae', show=False); glowline(R, (X - .6, h - .02, .5), (X - .6, h - .02, L - .5), (X - .45, h - .02, L - .5), (X - .45, h - .02, .5), 11, '#ffdcae', show=False); [R.spot((0, ys, z), (0, -1, 0), 10, '#ffe6c4', 70, .8, .4) for z in (5, 14, 23)]; [R.spot((0, ys, z), (0, -1, 0), 2.2, '#a9bcd8', 65, .9, .3, group='B') for z in (4, 14, 24)]
        camera(R, 'cam1', -X + .1, 4.6, 1.2, .5); R.point('vase', .0, 0, 9.4, 0) if False else None
        R.point('horse', 0, 0, 9.0, 0); R.point('robed', 0, 0, L - 5.2, 0)

# ---------------------------------------------------------------- the armour court, north
def armour(R, x, y, z, yaw, steel='#a9afb2', s=1.0, trim=None, lance=False, n=7):   # an empty suit, standing to attention
    trim = trim or '#c99b3c'; M = 'chrome' if steel > '#a0' else 'steel'
    with R.frame(x, y, z, yaw):
        q = lambda *p: tuple(v * s for v in p); T = lambda P, r, t=steel, n=n: R.tube([q(*p) for p in P], [v * s for v in r], M, t, n=n, caps=True)
        for e in (-1, 1):
            T([(e * .11, .05, -.03), (e * .115, .3, -.03), (e * .12, .46, 0)], [.05, .068, .062]); T([(e * .12, .44, .01), (e * .12, .52, .03), (e * .12, .58, .01)], [.06, .078, .062]); T([(e * .12, .56, 0), (e * .125, .8, .0), (e * .11, .94, 0)], [.068, .092, .1]); ovoid(R, q(e * .11, .035, -.09), q(e * .125, .03, .2), .055 * s, M, steel, n, 4)
            T([(e * .235, 1.38, 0), (e * .27, 1.24, 0), (e * .285, 1.12, .01)], [.062, .058, .05]); T([(e * .285, 1.14, .01), (e * .29, 1.08, .02), (e * .285, 1.02, .04)], [.05, .064, .05]); T([(e * .285, 1.04, .04), (e * .26, .88, .13), (e * .25, .84, .16)], [.045, .042, .06]); ovoid(R, q(e * .25, .87, .13), q(e * .24, .76, .19), .05 * s, M, steel, n, 3)
            ovoid(R, q(e * .13, 1.44, 0), q(e * .33, 1.36, 0), .105 * s, M, steel, n + 1, 4); T([(e * .15, 1.36, .07), (e * .23, 1.33, .075), (e * .3, 1.33, .05)], [.012, .012, .012], trim, 4)
        loft(R, [(.8 * s, .24 * s, .19 * s), (.9 * s, .215 * s, .17 * s), (1.0 * s, .17 * s, .13 * s), (1.0 * s, .165 * s, .125 * s), (1.12 * s, .195 * s, .16 * s, .015 * s), (1.28 * s, .215 * s, .17 * s, .015 * s), (1.4 * s, .19 * s, .125 * s), (1.46 * s, .1 * s, .09 * s)], M, steel, 2 * n); [loft(R, [(y0 * s, w * s, d * s), ((y0 + .012) * s, (w + .006) * s, (d + .006) * s), ((y0 + .024) * s, w * s, d * s)], 'brass', trim, 10) for y0, w, d in ((.8, .242, .192), (.9, .219, .174), (.995, .172, .132))]
        R.lathe([(v * s, w * s) for v, w in ((.095, 1.44), (.085, 1.5), (.1, 1.54), (.112, 1.62), (.108, 1.7), (.075, 1.765), (.02, 1.79), (0, 1.79))], 0, 0, .005, M, steel, 14); ovoid(R, q(0, 1.6, .02), q(0, 1.63, .185), .07 * s, M, steel, n + 1, 4); R.box(0, 1.655 * s, .098 * s, .15 * s, .014 * s, .05 * s, 'paint', '#0c0b0a', bevel=0); T([(0, 1.7, .1), (0, 1.8, .0), (0, 1.7, -.11)], [.008, .014, .008], trim, 4)
        if lance: R.tube([q(.3, 0, .2), q(.27, .82, .18), q(.22, 3.2, .1)], .018 * s, 'walnut', '#6a3a22', n=6); R.lathe([(.02 * s, 0), (.03 * s, .04 * s), (0, .24 * s)], .22 * s, 3.18 * s, .1 * s, M, steel, 6)
def armscourt(R):
    with R.frame(-G0, 0, ZC, -PI / 2):
        h, L, X, rise = 9.0, AL, AH, 2.4; W = ('plaster', '#d6cfc0'); WX = [3.2, 8.4, 13.6, 18.8, 24.0]
        R.poly([(-X, -.4), (X, -.4), (X, L), (-X, L)], 0, 'terrazzo', '#b7ab98'); [R.quad((s * (X - 1.9) - .06, .004, L - .5), (s * (X - 1.9) + .06, .004, L - .5), (s * (X - 1.9) + .06, .004, .5), (s * (X - 1.9) - .06, .004, .5), 'marble', '#6f5f4c') for s in (-1, 1)]
        for s in (-1, 1):
            with R.frame(s * X, 0, L / 2, -s * PI / 2):   # the long walls, windows high up
                u = [s * (z - L / 2) for z in WX]; hd = lambda c, g=0: Polygon([(c - 1.2 - g, 5.6), (c + 1.2 + g, 5.6)] + [(c + (1.2 + g) * math.cos(t), 7.6 + (1.2 + g) * math.sin(t)) for t in np.linspace(0, PI, 17)]); cut = Polygon()
                for c in u: cut = cut.union(Polygon([(-x_, y_) for x_, y_ in hd(c).exterior.coords]))
                with R.upright(0, back=True): R.poly([(-L / 2, 0), (L / 2, 0), (L / 2, h), (-L / 2, h)], 0, *W, cut=cut)
                R.solid(0, 0, -.2, L, h, .4, 0, 'stone'); R.box(0, 0, .02, L, .34, .05, 'marble', '#6f5f4c', bevel=.01, skip='newb'); stone(R, 0, 5.05, .08, L, .2, .16, '#e2dccf', skip='new'); stone(R, 0, h - .3, .2, L, .3, .4, '#e2dccf', skip='new')
                for c in u:
                    headed(R, 'x', c, 5.6, 8.8, -.3, 2.4, 0, 0, 'awn'); g = (lambda c=c: headed(R, 'x', c, 5.6, 8.8, -.28, 2.4, 0, 1.4, 'aw')); R.G2.append((R.M[-1].copy(), g)); archring(R, c, 7.6, 0, 0, 1.2, .2, .1, 'plaster', '#e2dccf', n=14, foot=2.0); stone(R, c, 5.4, .1, 2.9, .2, .22, '#e2dccf', skip='n'); R.window((c - 1.1, 5.7, -.2), (c + 1.1, 5.7, -.2), (c + 1.1, 8.5, -.2), (c - 1.1, 8.5, -.2), (3, 5), .9)
                    t = np.linspace(0, PI, 15); pr = [(1.2, 5.6)] + [(1.2 * math.cos(v), 7.6 + 1.2 * math.sin(v)) for v in t] + [(-1.2, 5.6)]; [fq(R, (c + p[0], p[1], 0), (c + q[0], q[1], 0), (c + q[0], q[1], -.3), (c + p[0], p[1], -.3), (c, 7.2, 0), 'plaster', '#e2dccf') for p, q in zip(pr, pr[1:])]
                for i, c in enumerate((u[0] + u[1]) / 2 + s * np.arange(4) * 5.2):   # banners on poles that lean out from the wall
                    R.tube([(c, 4.9, 0), (c, 6.1, 1.9)], .025, 'walnut', '#4a2e1c', n=6); R.lathe([(.03, 0), (.05, .05), (0, .16)], c, 6.08, 1.9, 'brass', GILT, 8)
                    P = np.array([[(c + .04 * math.sin(v * 7 + i), 5.02 + 1.16 * t_ - 1.7 * v * (1 - .12 * t_), .16 + 1.72 * t_ + .05 * math.sin(v * 5 + i)) for t_ in np.linspace(0, 1, 5)] for v in np.linspace(0, 1, 7)]); k = (i + (0 if s > 0 else 2)) % 5; uv = np.stack(np.meshgrid(np.linspace(0, 1, 5), np.linspace(1, 0, 7)), -1); R.grid(P, np.broadcast_to((1., 0, 0), P.shape), uv, 'paper', None, print_=f'arm{k}', two=True)
        t = np.linspace(0, PI, 21); zs = np.linspace(0, L, 10); N = np.stack([-np.cos(t) / X, -np.sin(t) / rise, 0 * t], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); sheet(R, [np.stack([X * np.cos(t), h + rise * np.sin(t), 0 * t + z], -1) for z in zs], np.stack([N] * 10), 'plaster', '#e0dacd'); [R.tube([(X * .99 * math.cos(v), h + rise * .98 * math.sin(v), z) for v in t], .11, 'plaster', '#cfc7b6', n=6, caps=False) for z in (.3, 5.8, 11, 16.2, 21.4, L - .3)]
        for z, bk in ((L, False), (0, True)):
            with R.upright(z, back=bk): R.poly([(-X, 0), (X, 0)] + [(X * math.cos(v), h + rise * math.sin(v)) for v in t], 0, *W, cut=sbox(-3, -1, 3, 4.6) if bk else None)
        R.solid(0, 0, L + .2, 2 * X, h, .4, 0, 'stone'); [R.solid(s * 4.5, 0, -.2, 3.0, h, .4, 0, 'stone') for s in (-1, 1)]
        # three knights and a horse that has had enough, on a floor of their own
        R.box(0, 0, 13.6, 3.4, .22, 10.4, 'oak', '#6a4a2c', bevel=.03); R.box(0, .22, 13.6, 3.1, .02, 10.1, 'velvet', '#5a1c26', bevel=0); R.solid(0, 0, 13.6, 3.4, 1.0, 10.4, 0, 'wood', cover=True); R.prop('horse@bronze', 0, .23, 12.6, PI, s=.92); R.solid(0, 1, 12.6, .9, 1.7, 1.8, 0, 'metal')
        for x, z, c in ((-.85, 9.3, '#aab0b4'), (.85, 9.3, '#b4b0a4'), (-.85, 15.4, '#6e6a62'), (.85, 15.4, '#aab0b4'), (0, 17.4, '#b9bcc0')): armour(R, x, .24, z, PI, c, 1.06, lance=z < 16)
        # along the walls: suits in glass, and between them trophies
        for s in (-1, 1):
            for i, z in enumerate((3.2, 8.4, 13.6, 18.8, 24.0)):
                with R.frame(s * (X - .8), 0, z, -s * PI / 2):
                    w = 1.15; R.box(0, 0, 0, w, .5, 1.0, 'oak', '#5a4530', bevel=.015); R.box(0, 2.6, 0, w, .08, 1.0, 'brass', BRONZE, bevel=.01); [R.box(a * (w / 2 - .02), .5, b * .48, .03, 2.1, .03, 'brass', BRONZE, bevel=0, skip='tb') for a in (-1, 1) for b in (-1, 1)]; R.solid(0, 0, 0, w, 2.7, 1.0, 0, 'glass', cover=True); a, b = w / 2, .48; [R.glass(*q) for q in (((-a, .5, b), (a, .5, b), (a, 2.6, b), (-a, 2.6, b)), ((a, .5, b), (a, .5, -b), (a, 2.6, -b), (a, 2.6, b)), ((-a, .5, -b), (-a, .5, b), (-a, 2.6, b), (-a, 2.6, -b)))]
                    armour(R, 0, .5, -.05, 0, ('#aab0b4', '#5d5a54', '#b8b2a2', '#a4aab0', '#77736a')[(i + (s > 0) * 2) % 5], 1.02 + .05 * (i % 2), n=5); R.spot((0, 2.56, .3), (0, -1, -.25), 3.4, '#ffe6c4', 70, .6, .05); R.box(0, .28, .51, .3, .12, .012, 'paper', '#efeadd', bevel=0, skip='n')
            for i, z in enumerate((5.8, 11.0, 16.2, 21.4)):
                with R.frame(s * X, 0, z, -s * PI / 2):
                    shield(R, 0, 2.15, .02, (i + 2 * (s > 0)) % 5, 1.0) if (i + (s > 0)) % 2 else round_shield(R, 0, 2.25, .03)
                    for e in (-1, 1): sword(R, e * .42, 1.62, .03, 0, e * .72, 1.0, .1 * -e if i % 2 else 0)
                    R.spot((0, 4.6, 1.3), (0, -1, -.5), 9, '#ffe6c4', 26, .6, .06)
        # a sword on its own, on a stand anybody can reach; that is the trouble with it
        plinth(R, 0, 5.6, 1.7, .95, .6, '#e6dfd0'); R.box(0, .95, 5.6, 1.6, .03, .5, 'velvet', '#4a1420', bevel=.006); [R.box(s * .45, .98, 5.6, .03, .1, .06, 'brass', GILT, bevel=.004) for s in (-1, 1)]
        with R.part('loot.sword', (0, 1.08, 5.6), kind='thing'): sword(R, -.5, 1.095, 5.6, 0, -PI / 2, 1.05)
        plinth(R, 0, L - 2.2, 1.6, .5, 1.1); strongbox(R, 0, .5, L - 2.2, PI, 1.2); archring(R, 0, 3.4, L, PI, 2.0, .3, .16, 'plaster', '#e2dccf', n=18, foot=3.4); wallpic(R, arms(0), 0, 3.0, L - .02, 1.9, 3.0, PI, size=(150, 236), key='arm0')
        for z in (5.8, 14, 22.2): ring_(R, 0, h + rise - .1, z, 3.4, 1.25)
        for z in (3, 14, 25): R.spot((0, h, z), (0, -1, 0), 3, '#a9bcd8', 65, .9, .3, group='B')
        glowline(R, (-X + .4, h + .02, .6), (-X + .4, h + .02, L - .6), (-X + .55, h + .02, L - .6), (-X + .55, h + .02, .6), 7, '#ffe6c8', show=False); glowline(R, (X - .55, h + .02, .6), (X - .55, h + .02, L - .6), (X - .4, h + .02, L - .6), (X - .4, h + .02, .6), 7, '#ffe6c8', show=False)
        camera(R, 'cam2', X - .1, 4.4, .9, -.5); R.point('sword', 0, 0, 4.7, 0); R.point('knights', 0, 0, 7.6, 0); R.point('chest', 0, 0, L - 3.7, 0)
def ring_(R, x, y, z, drop, r):   # an iron ring of small lamps on three chains
    b = y - drop; R.tube([(x + r * math.cos(a), b, z + r * math.sin(a)) for a in np.linspace(0, 2 * PI, 33)], .035, 'iron', '#2b2a27', n=6, caps=False); [R.tube([(x + r * math.cos(a), b, z + r * math.sin(a)), (x, b + 1.3, z)], .01, 'iron', '#2b2a27', n=4, caps=False) for a in np.arange(3) * 2 * PI / 3]; R.tube([(x, y, z), (x, b + 1.3, z)], .014, 'iron', '#2b2a27', n=5, caps=False)
    [(R.cyl(x + r * math.cos(a), b + .02, z + r * math.sin(a), .03, .1, 'iron', '#2b2a27', 6), R.lathe([(.028, .12), (.045, .17), (.03, .23), (0, .27)], x + r * math.cos(a), b, z + r * math.sin(a), 'paint', '#ffe6bd', 7, glow=4, lamp='A')) for a in np.arange(10) * PI / 5]; R.spot((x, b + .1, z), (0, -1, 0), 24, '#ffe2b8', 179, .5, .7); R.spot((x, b + .3, z), (0, 1, 0), 10, '#ffe2b8', 179, .5, .7)

# ---------------------------------------------------------------- upstairs: the pictures, and the red cabinet
def pictures(R):
    z0 = LZ - .4 + 3.4 + .4; z1 = z0 + 11.0; X0, X1 = -11.0, 11.0; h = 5.6; RX = 20.0; W = ('plaster', '#8c9a9a')
    with R.frame(0, UP, 0):
        R.poly([(X0, z0 - .4), (X1, z0 - .4), (X1, z1), (X0, z1)], 0, 'herring', '#a97a48'); R.solid((X0 + RX) / 2, -.3, (z0 + z1) / 2, RX - X0 + .6, .3, z1 - z0 + 1, 0, 'wood'); k = dict(h=h, th=.3, dado=(.95, 'paint', '#a9b0ab', '#c3c9c4'), skirt=(.2, '#6c7672'), crown=(.22, '#dcd6c8'), solid='plaster')
        R.wall((X1, z0), (X0, z0), *W, holes=[(X1 - 1.6, X1 + 1.6, 0, 3.4)], **k); R.wall((X0, z0), (X0, z1), *W, **k); R.wall((X0, z1), (X1, z1), *W, **k); R.wall((X1, z1), (X1, z0), *W, holes=[(z1 - z0 - 6.5, z1 - z0 - 4.5, 0, 3.0)], jamb=('panelling', '#6a4a2c'), **k)
        R.poly([(X0, z0), (X1, z0), (X1, z1), (X0, z1)], h + .9, 'plaster', '#e4dfd2', up=False); xm, zm = 0, (z0 + z1) / 2; w, d = 17.0, 6.2   # a coved ceiling up to a big frosted light
        for a, b, c, e in (((X0, z0), (X1, z0), (w / 2, zm - d / 2), (-w / 2, zm - d / 2)), ((X1, z1), (X0, z1), (-w / 2, zm + d / 2), (w / 2, zm + d / 2)), ((X0, z1), (X0, z0), (-w / 2, zm - d / 2), (-w / 2, zm + d / 2)), ((X1, z0), (X1, z1), (w / 2, zm + d / 2), (w / 2, zm - d / 2))): fq(R, (a[0], h, a[1]), (b[0], h, b[1]), (c[0], h + .88, c[1]), (e[0], h + .88, e[1]), (0, 0, zm), 'plaster', '#e4dfd2')
        skylight(R, 0, h + .86, zm, w, d, 1.3); [R.box(0, h + .72, zm + s * d / 2, w + .3, .16, .2, 'plaster', '#cfc8b8', bevel=.02) for s in (-1, 1)]; [R.box(s * w / 2, h + .72, zm, .2, .16, d, 'plaster', '#cfc8b8', bevel=.02) for s in (-1, 1)]
        glowline(R, (-w / 2, h + .8, zm - d / 2), (w / 2, h + .8, zm - d / 2), (w / 2, h + .8, zm + d / 2), (-w / 2, h + .8, zm + d / 2), .75, '#fff0d8', show=False)
        im = mural(1500, 560, 11); wallpic(R, im, 0, 2.95, z1, 6.0, 2.24, PI, size=(900, 336), key='big', off=.03); gilt(R, 0, 2.95, z1, 6.0, 2.24, PI, .24); [R.box(s * 3.3, .95, z1 - .1, .0 + .01, .01, .01, 'brass', bevel=0) for s in ()]
        L = [('fields', -6.4, z1, PI, 2.0, 1.4, 4), ('still', 6.4, z1, PI, 1.4, 1.8, 6), ('night', -9.0, z1, PI, 1.1, 1.4, 8), ('sea', 9.0, z1, PI, 1.3, .95, 9), ('sea', X0, zm - 3.4, PI / 2, 1.8, 1.25, 12), ('city', X0, zm, PI / 2, 2.4, 1.7, 13), ('wood', X0, zm + 3.4, PI / 2, 1.3, 1.7, 14), ('still', -7.8, z0, 0, 1.5, 1.1, 15), ('fields', -4.4, z0, 0, 1.9, 1.3, 16), ('city', 4.4, z0, 0, 1.6, 1.2, 17), ('night', 7.6, z0, 0, 1.9, 1.35, 18), ('wood', X1, zm + 3.7, -PI / 2, 1.2, 1.6, 19), ('sea', X1, zm - 3.9, -PI / 2, 1.8, 1.3, 20)]
        for kd, x, z, yw, w_, h_, sd in L: pict(R, kd, x, 2.55, z, w_, h_, yw, sd)
        with R.part('loot.sketch', (2.55, 2.1, z0 + .03), kind='thing'): pict(R, 'rings', 2.55, 1.75, z0, .5, .62, 0, 23, px=200)   # the small one by the door
        bench_(R, 0, zm + .6, 0, 3.0); bench_(R, -6, zm, PI / 2, 2.2); screen(R, 8.6, 0, z1 - 1.5, PI - .5); R.solid(8.6, 0, z1 - 1.5, 1.8, 1.9, .3, PI - .5, 'wood', cover=True); R.point('hide', 9.4, 0, z1 - .7, PI)
        plinth(R, -9.6, z0 + 1.3, .6, 1.05, tint='#e6dfd0'); R.prop('whale@bronze', -9.6, 1.05, z0 + 1.3, .7, s=.8); plinth(R, 5.6, zm + .4, .6, 1.05, tint='#e6dfd0'); R.box(5.6, 1.05, zm + .4, .4, .02, .4, 'velvet', '#23404a', bevel=.004)
        with R.part('loot.vase', (5.6, 1.07, zm + .4), kind='thing'): vase(R, 5.6, 1.07, zm + .4, .72, '#d8a94e', None, 1, 'brass')
        [R.spot((x, h + .5, zm), (0, -1, 0), 1.8, '#a9bcd8', 70, .9, .3, group='B') for x in (-6, 6)]; camera(R, 'cam3', X0 + .1, 4.6, z0 + .8, .9)
        R.point('pictures', 0, 0, z0 + 1.4, 0); R.point('sketch', 2.55, 0, z0 + .75, PI); R.point('vase', 5.6, 0, zm - .45, 0); R.point('big', 0, 0, z1 - 3.4, 0)
        # the red cabinet: small gilt things, and in the middle what the postcards show
        a, b = X1 + .3, RX; c, e = z0 + 1.2, z0 + 9.8; q = ('wool', '#8f2c34'); k = dict(h=3.9, th=.3, dado=(.95, 'walnut', '#4a2c1a', '#6a4426'), skirt=(.2, '#2a180e'), crown=(.16, '#c39a52'), solid='plaster'); dz = (z0 + 4.5, z0 + 6.5)
        R.poly([(a - .3, c), (b, c), (b, e), (a - .3, e)], -.001, 'cherry', '#6a3a22'); R.poly([(a, c), (b, c), (b, e), (a, e)], 3.9, 'plaster', '#d8c9a8', up=False); R.wall((b, c), (a, c), *q, **k); R.wall((a, e), (b, e), *q, **k); R.wall((b, e), (b, c), *q, **k); R.wall((a, c), (a, e), *q, holes=[(dz[0] - c, dz[1] - c, 0, 3.0, 'nojamb')], **{**k, 'th': .001, 'solid': None})
        cx, cz = (a + b) / 2, (c + e) / 2; R.box(cx, 0, cz, 3.0, .012, 3.0, 'rug', '#7a2a2a', bevel=0, skip='b'); pedestal(R, 'case.crown', cx, cz, 0, .62, 1.05, .6, '#2a1a12', what=lambda R: (velvet(R), crown(R)), lot='THE HARBOUR CROWN')
        for i, (n_, s_) in enumerate((('vase', 0), ('cups', 0), ('horsehead@marble', .42))): zz = c + 1.6 + i * 2.7; R.box(b - .35, .9, zz, .5, .05, .9, 'walnut', '#4a2c1a', bevel=.01); [R.tube([(b - .35 + u * .18, .9, zz + v * .38), (b - .35 + u * .16, 0, zz + v * .34)], .025, 'walnut', '#4a2c1a', n=6) for u in (-1, 1) for v in (-1, 1)]; R.solid(b - .35, 0, zz, .5, 1.3, .9, 0, 'wood', cover=True); R.prop(n_, b - .38, .95, zz, -PI / 2, s=s_) if s_ else vase(R, b - .36, .95, zz, .62, '#8f2430', '#e0b85c', 0) if n_ == 'vase' else [vase(R, b - .36 + u_, .95, zz + v_, .75, '#d8a94e', None, 2, 'brass', 14) for u_, v_ in ((0, -.22), (.05, .02), (-.03, .25))]; pict(R, ('night', 'still', 'sea')[i], b, 2.3, zz, .8, .6, -PI / 2, 30 + i, px=140)
        pict(R, 'still', cx - 2.2, 2.1, c, .8, 1.0, 0, 44, px=140); pict(R, 'fields', cx + 1.6, 2.1, c, 1.1, .8, 0, 41, px=140); pict(R, 'city', cx - 1.6, 2.1, e, 1.1, .8, PI, 42, px=140); pict(R, 'wood', cx + 1.8, 2.1, e, .8, 1.0, PI, 43, px=140)
        chandelier(R, cx, 3.9, cz, 1.0, .62, 8, 26, '#ffdca4'); R.spot((cx, 3.7, cz), (0, -1, 0), 12, '#fff0d4', 14, .5, .05); R.spot((cx, 3.6, cz), (0, -1, 0), 4, '#ffe2b8', 16, .6, .05, group='B'); camera(R, 'cam4', b - .1, 3.3, c + .5, -.8); R.point('case.crown', cx - .9, 0, cz, PI / 2); R.point('cabinet', a + .8, 0, cz, PI / 2)

# ---------------------------------------------------------------- behind the wall of the third bay: where the guards hang their coats
def staff(R):
    x0, x1, z0, z1 = 9.0, 17.4, SZ, SZ + 7; h = 2.9; dx = 13.0; q = ('paint', '#a8a894'); k = dict(h=h, th=.2, dado=(1.1, 'paint', '#6f7f74', '#5a675e'), skirt=(.12, '#2a2c28')); sx = 11.0
    R.poly([(x0, z0 - .4), (x1, z0 - .4), (x1, z1), (x0, z1)], 0, 'lino', '#7f7862'); R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], h, 'ceiling', '#d0ccbc', up=False); R.wall((x1, z0), (x0, z0), *q, holes=[(x1 - dx - .5, x1 - dx + .5, 0, 2.2, 'nojamb')], **{**k, 'th': .001, 'solid': None}); R.wall((x0, z0), (x0, z1), *q, **k); R.wall((x0, z1), (x1, z1), *q, holes=[(sx - .55 - x0, sx + .55 - x0, 0, 2.2)], **k); R.wall((x1, z1), (x1, z0), *q, **k)
    R.solid(sx, 0, z1 + .1, 1.1, 2.2, .1, 0, 'metal'); R.box(sx, 0, z1 + .06, 1.06, 2.18, .06, 'paint', '#4a5a52', bevel=.01); R.box(sx, 1.0, z1 - .0, .9, .06, .05, 'steel', '#b9bcb8', bevel=.01); exitsign(R, sx, 2.45, z1 - .02, PI); im = sign(240, 80, '#f0ead8', [('81ST STREET', 'Oswald', '#22332d', .34, .3), ('MIND THE STEP, MIND THE SCHOOL GROUPS', 'Oswald', '#7a1d22', .72, .14)]); wallpic(R, im, sx, 1.65, z1 + .025, .6, .2, PI, size=(200, 66))
    for i in range(6): x = x1 - .28; z = z0 + 1.0 + i * .46; R.box(x, 0, z, .5, 1.85, .44, 'paint', '#5d7468', bevel=.01); [R.box(x - .255, 1.5 + j * .06, z, .01, .02, .26, 'paint', '#2a332e', bevel=0) for j in range(3)]; R.box(x - .26, 1.0, z + .14, .02, .08, .03, 'steel', bevel=.003)
    R.solid(x1 - .28, 0, z0 + 2.15, .5, 1.9, 2.8, 0, 'metal'); table(R, 14.6, z1 - .5, 0, 2.4, .8, .78, 'laminate', '#a89a7c', 'steel', '#4a4f4c'); R.solid(14.6, 0, z1 - .5, 2.4, .8, .8, 0, 'metal', cover=True)
    for i in range(4):   # what the cameras see
        with R.frame(13.7 + i * .52, 1.6 if False else 1.45, z1 - .16, PI): R.box(0, 0, 0, .48, .36, .26, 'plastic', '#1c1d1e', bevel=.01); im, d = pic(90, 66, '#0d1512'); r = np.random.default_rng(i); d.polygon([(0, 66), (90, 66), (62, 34), (30, 34)], fill='#3c5a4c'); [d.arc([6 + j * 27, 12, 30 + j * 27, 60], 180, 360, fill='#5f8a74', width=3) for j in range(3)]; d.text((4, 2), f'CAM {i + 1}', fill='#a8e0c4'); R.decal(im, (-.2, .04, .132), (.2, .04, .132), (.2, .32, .132), (-.2, .32, .132), glow=1.3, size=(90, 66), key=f'mon{i}')
    R.box(14.5, 1.38, z1 - .16, 2.3, .06, .34, 'steel', '#8d918e', bevel=.006); stool(R, 14.4, z1 - 1.3, '#2f3a35', .5); [strip(R, x, h, z0 + 3.4, 0, 1.2, 22, '#f2f6e8') for x in (11.3, 15.2)]; downlight(R, 13.0, h, z0 + 3.0, 3, group='B')
    R.box(x0 + .08, 1.05, z0 + 4.2, .16, .8, .56, 'steel', '#7d8a84', bevel=.01); R.tube([(x0 + .08, 1.85, z0 + 4.2), (x0 + .08, h, z0 + 4.2)], .025, 'steel', '#9a9f9b', n=6); R.point('fuse', x0 + .7, 0, z0 + 4.2, -PI / 2); R.box(x0 + .03, .5, z0 + 5.6, .04, 1.3, .9, 'corkboard', bevel=.004); [R.box(x0 + .06, .8 + .42 * (i % 2), z0 + 5.3 + .3 * (i // 2), .006, .3, .22, 'paper', c, bevel=0) for i, c in enumerate(('#efe8d4', '#d8e0d4', '#efd8c4', '#efe8d4'))]
    door(R, 'staff', dx, SZ - .2, 0, 1.0, 2.2, 'panel', '#8d7c62', 'paint', side=1, both=True, swing=1.4, sign='STAFF' if False else None); im = sign(240, 60, '#2a2118', [('STAFF', 'Oswald', '#f0cf86', .5, .62)]); wallpic(R, im, dx, 2.42, SZ - .4, .6, .15, PI, size=(110, 28), glow=.4); R.point('staffin', sx, 0, z1 - .9, PI); R.point('coats', 13.2, 0, z0 + 2.4, 0)
def make():
    R = Room('museum', at=(549.5, -2996.4, -PI / 2), h=TOP, name=''); R.glassy = 7; R.G2 = []; R.hole = dict(w=.02, h=.02); ztop = LZ + 3.4 + 11.2; R.inside = (np.array([-G0 - AL + .1, .05, ZA - RC + .05]), np.array([G0 + SL - .1, TOP + 2.8, ztop])); R.probe = (0, 5.0, ZC)
    R.roof = [(TOP + 3.4, [(-G0 - AL - 1, 0), (G0 + SL + 1, 0), (G0 + SL + 1, ztop + 1), (-G0 - AL - 1, ztop + 1)])]
    for k_, im, sz in (('oc', oculus(1), (200, 200)), ('ocn', oculus(0), (80, 80)), ('lud', lunette(1), (360, 180)), ('lun', lunette(0), (120, 60)), ('aw', lunette(1).resize((180, 240)), (180, 240)), ('awn', lunette(0).resize((60, 80)), (60, 80))): R.prints[k_] = (im, sz)
    for k in range(4): R.prints[f'lac{k}'] = (lacquer(k), (120, 400))
    for k in range(5): R.prints[f'arm{k}'] = (arms(k), (150, 240))
    R.solid(0, -.4, 20, 2 * (G0 + AL) + 4, .4, 50, 0, 'stone')
    greathall(R); stairs(R); sculpture(R); armscourt(R); pictures(R); staff(R)
    with R.part('day', (0, 0, 0), kind='thing'):   # the glass while the sun is up
        for m, f in R.G2: R.M.append(m); f(); R.M.pop()
    [camera(R, f'cam{i}', x, 7.0, z, q) for i, x, z, q in ((0, 7.7, ZB - .12, PI), (5, -7.7, ZA + .12, 0))]
    for n_, x, y, z, q in (('front', 0, 0, ZA + .4, 0), ('mouth', 0, 0, ZA + 2.4, 0), ('counter', 0, 0, ZC - 3.7, 0), ('clerk', 0, 0, ZC - 1.75, PI), ('till', -.5, 0, ZC - 3.4, 0), ('cat', 5.0, 0, ZC, -PI / 2), ('south', XE - 1, 0, ZC, PI / 2), ('north', -XE + 1, 0, ZC, -PI / 2), ('foot', 0, 0, ZB - .4, 0), ('landing', 0, UP, LZ + 1.2, 0)): R.point(n_, x, y, z, q)
    return R
