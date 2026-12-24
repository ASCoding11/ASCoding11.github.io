"""For the grand rooms (banks, sale rooms, court houses): columns, coffers, chandeliers, teller screens, balustrades, a round vault door, deposit boxes."""
from kit import *; from stuff import *
from shapely.geometry import Point
PI = math.pi; STONE = '#cfc0a0'; BRONZE = '#8a6a3a'; GILT = '#d8b25a'
def desk_lamp(R, x, y, z, E): R.cyl(x, y, z, .075, .018, 'brass', n=14); R.tube([(x, y, z), (x, y + .3, z)], .008, 'brass', n=6); R.lathe([(.11, .26), (.1, .3), (.05, .345), (.012, .355)], x, y, z, 'enamel', '#1f6b4a', 16); R.lathe([(.108, .262), (.098, .3), (.05, .34)], x, y, z, 'paint', '#fff4dc', 16, inside=True, glow=2.5, lamp='A'); R.spot((x, y + .3, z), (0, -1, 0), E * .35, '#ffe2b0', 62, .5, .03)
def mirror(R, x, y, z, yaw):
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .16, .012, .1, 'brass', bevel=.004); R.tube([(0, 0, 0), (0, .1, 0)], .006, 'brass', n=6); R.box(0, .1, 0, .2, .26, .014, 'brass', bevel=.005); R.quad((-.088, .112, .0075), (.088, .112, .0075), (.088, .348, .0075), (-.088, .348, .0075), 'chrome', '#ffffff')
def boxes(R, x, z, yaw, w, h, seed):   # a wall of deposit boxes
    r = np.random.default_rng(seed)
    with R.frame(x, 0, z, yaw):
        R.box(0, .1, .12, w, h, .24, 'paint', '#6f787a', bevel=.004); n = 12; m = 9; u, v = (w - .04) / n, (h - .04) / m
        for i in range(n):
            for j in range(m): X = (i - (n - 1) / 2) * u; Y = .12 + j * v; R.box(X, Y + .006, .243, u - .012, v - .012, .012, 'paint', ('#b4bcbc', '#a7b0b0', '#bec5c4')[int(r.integers(3))], bevel=0, skip='nb'); R.box(X + u * .3, Y + v * .45, .25, .014, .014, .008, 'brass', bevel=0)
        R.solid(0, 0, .12, w, h + .1, .26, 0, 'metal')
def column(R, x, z, h, r=.4, surf='marble', tint='#b9a888', n=20, y=0, solid=True):   # fluted, on a drum, a gilded capital under a square slab
    R.box(x, y, z, r * 2.7, .14, r * 2.7, 'marble', '#4a443a', bevel=.015); R.lathe([(r * 1.28, .14), (r * 1.3, .2), (r * 1.22, .27), (r * 1.08, .3), (r * 1.08, .3), (r * 1.12, .36), (r * 1.02, .42)], x, y, z, 'marble', '#8d7f66', 24)
    a = np.linspace(0, 2 * PI, n * 3 + 1); f = 1 - .055 * (np.arange(n * 3 + 1) % 3 == 1); ys = (.42, h * .4, h - .72); P, N, uv = [], [], []
    for i, q in enumerate(ys): k = r * (1, .97, .86)[i]; P.append(np.stack([x + np.sin(a) * f * k, np.full_like(a, y + q), z + np.cos(a) * f * k], -1)); s = np.array([0, .0, -.0])[np.arange(n * 3 + 1) % 3]; N.append(np.stack([np.sin(a + s), a * 0, np.cos(a + s)], -1)); uv.append(np.stack([a * r / 2, np.full_like(a, q / 2)], -1))
    P, N, uv = map(np.array, (P, N, uv)); d = np.gradient(P[0], axis=0); nn = np.stack([d[:, 2] * 0 - d[:, 2], d[:, 0] * 0, d[:, 0]], -1); nn = np.stack([-d[:, 2], 0 * a, d[:, 0]], -1); nn *= np.sign((nn * N[0]).sum(-1, keepdims=True)); R.grid(P, np.broadcast_to(nn, P.shape), uv, surf, tint)
    t = h - .72; R.lathe([(r * .86, 0), (r * .98, .05), (r * .92, .1), (r * .92, .1), (r * .95, .16), (r * 1.02, .3), (r * 1.3, .46), (r * 1.34, .5)], x, y + t, z, 'brass', GILT, 24); R.lathe([(r * 1.0, .12), (r * 1.13, .26), (r * 1.09, .3)], x, y + t, z, 'brass', '#f0cf7e', 12); R.box(x, y + h - .22, z, r * 2.85, .22, r * 2.85, surf, tint, bevel=.02)
    if solid: R.solid(x, y, z, r * 2.05, h, r * 2.05, 0, 'stone', cover=True); R.solid(x, y, z, r * 2.05, h, r * 2.05, PI / 4, 'stone')
def pilaster(R, x, z, yaw, h, w=.8, d=.14, tint='#b9a888'):   # flat on a wall, facing +z of its frame
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, d * .65, w * 1.2, .42, d * 1.3, 'marble', '#6a5f4c', bevel=.012, skip='n'); R.box(0, .42, d / 2, w, h - 1.0, d, 'marble', tint, bevel=.012, skip='nb'); [R.box(s * w * .27, .62, d + .004, w * .16, h - 1.4, .012, 'marble', '#94866a', bevel=0, skip='n') for s in (-1, 0, 1)]
        R.box(0, h - .58, d * .6, w * 1.08, .3, d * 1.2, 'brass', GILT, bevel=.03, skip='n'); R.box(0, h - .28, d * .75, w * 1.25, .28, d * 1.5, 'marble', tint, bevel=.02, skip='n')
def courses(R, a, b, y0, y1, h=.62, tint='#8f8166', off=.004):   # the joints of cut stone on a wall whose inside is left of a -> b
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); yaw = math.atan2(*(np.array([(b - a)[1], -(b - a)[0]]) / L)); m = (a + b) / 2
    with R.frame(m[0], 0, m[1], yaw): [R.quad((-L / 2, y, off), (L / 2, y, off), (L / 2, y + .012, off), (-L / 2, y + .012, off), 'marble', tint) for y in np.arange(y0, y1, h)]
def coffers(R, xs, zs, y, d=.42, w=.34, tint='#d9d0ba', deep='#33504f', lit=()):   # beams along xs and zs under a ceiling at y; gilt edges, a rose in each field; lit: fields (i, j) of glowing glass
    x0, x1, z0, z1 = xs[0], xs[-1], zs[0], zs[-1]
    for x in xs: R.box(x, y - d, (z0 + z1) / 2, w, d, z1 - z0, 'plaster', tint, bevel=.02, skip='tns'); [R.box(x + s * (w / 2 + .012), y - d + .12, (z0 + z1) / 2, .024, .05, z1 - z0, 'brass', GILT, bevel=0, skip='tns') for s in (-1, 1)]
    for z in zs: R.box((x0 + x1) / 2, y - d + .06, z, x1 - x0, d - .06, w * .8, 'plaster', tint, bevel=.02, skip='tew')
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            a, b, c, e = xs[i] + w / 2, xs[i + 1] - w / 2, zs[j] + w * .4, zs[j + 1] - w * .4; mx, mz = (a + b) / 2, (c + e) / 2
            if (i, j) in lit:
                q = y - .1; R.lamp((a, q, c), (b, q, c), (b, q, e), (a, q, e), .55, '#fff0d2', glow=.8); nx, nz = max(2, round((b - a) / .6)), max(2, round((e - c) / .6))
                for k in range(nx + 1): R.box(a + (b - a) * k / nx, q - .035, mz, .035, .034, e - c, 'brass', BRONZE, bevel=0, skip='t')
                for k in range(nz + 1): R.box(mx, q - .03, c + (e - c) * k / nz, b - a, .029, .028, 'brass', BRONZE, bevel=0, skip='t')
            else:
                R.box(mx, y - .05, mz, b - a - .3, .05, e - c - .3, 'plaster', deep, bevel=.015, skip='t'); R.lathe([(0, -.09), (.05, -.085), (.12, -.04), (.2, -.05), (.24, 0)], mx, y - .05, mz, 'brass', GILT, 12)
def chandelier(R, x, y, z, drop=2.0, r=1.0, n=10, I=20, col='#ffeccb'):   # a bronze ring of globes on three chains, a bowl of light in the middle
    b = y - drop; ring = lambda q, h, t: R.tube([(x + q * math.cos(a), h, z + q * math.sin(a)) for a in np.linspace(0, 2 * PI, 33)], t, 'brass', BRONZE, n=6, caps=False)
    ring(r, b, .028); ring(r * .94, b + .09, .016); ring(r * .5, b - .06, .018); R.lathe([(0, -.26), (.25, -.2), (r * .42, -.08), (r * .5, -.04)], x, b, z, 'paint', col, 20, glow=1.5, lamp='A'); R.tube([(x, y, z), (x, b + .5, z)], .018, 'brass', BRONZE, n=6); R.cyl(x, y - .08, z, .16, .08, 'brass', BRONZE, n=16); R.lathe([(0, .38), (.06, .42), (.1, .5), (.03, .62)], x, b, z, 'brass', GILT, 12)
    for i in range(3): a = i * 2 * PI / 3; R.tube([(x + r * math.cos(a), b, z + r * math.sin(a)), (x, b + .55, z)], .009, 'brass', BRONZE, n=5, caps=False); R.tube([(x + r * math.cos(a), b, z + r * math.sin(a)), (x + r * .5 * math.cos(a), b - .06, z + r * .5 * math.sin(a))], .013, 'brass', BRONZE, n=5, caps=False)
    for i in range(n): a = (i + .5) * 2 * PI / n; X, Z = x + r * math.cos(a), z + r * math.sin(a); R.cyl(X, b + .02, Z, .035, .05, 'brass', GILT, n=8); R.lathe([(.03, .06), (.085, .1), (.105, .165), (.08, .235), (0, .265)], X, b, Z, 'paint', col, 10, glow=3.2, lamp='A')
    R.spot((x, b - .1, z), (0, -1, 0), I, col, 179, .5, r * .7); R.spot((x, b + .3, z), (0, 1, 0), I * .4, col, 110, .7, r * .7)
def bars(R, x0, x1, y0, y1, z=0, step=.1, r=.007, tint=BRONZE, mid=()):   # upright bars between two rails, in the current frame's x and y
    n = max(1, round((x1 - x0) / step)); [R.tube([(x0 + (x1 - x0) * i / n, y0, z), (x0 + (x1 - x0) * i / n, y1, z)], r, 'brass', tint, n=5, caps=False) for i in range(1, n)]; [R.box((x0 + x1) / 2, y, z, x1 - x0, .025, .02, 'brass', tint, bevel=.003) for y in (y0, y1 - .025, *mid)]
def tellers(R, x, z, yaw, L, n, first=1, names=()):   # a run of cages: the public stands on the +z side
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, L, .16, .56, 'marble', '#2f2c28', bevel=.006); R.box(0, .16, 0, L, .9, .6, 'marble', '#8b7a5c', bevel=.008); R.box(0, 1.06, .02, L + .04, .045, .72, 'marble', '#3a3730', bevel=.01); R.solid(0, 0, 0, L, 1.1, .62, 0, 'stone', cover=True); R.solid(0, 1.1, .05, L, 1.35, .07, 0, 'metal', see=True)
        b = L / n; R.box(0, 2.28, .05, L + .1, .3, .2, 'brass', BRONZE, bevel=.012); R.box(0, 2.58, .05, L + .2, .05, .3, 'brass', GILT, bevel=.01)
        for i in range(n + 1): X = -L / 2 + i * b; R.box(X, 1.105, .05, .09, 1.18, .12, 'brass', BRONZE, bevel=.008); R.box(X, .2, .31, .2, .82, .03, 'marble', '#6d5f46', bevel=.006, skip='n')
        for i in range(n):
            X = -L / 2 + (i + .5) * b; w = b - .1; o = .27; R.box(X, .3, .305, b - .42, .6, .014, 'marble', '#a3916f', bevel=.004, skip='n')
            with R.frame(X, 0, .05): bars(R, -w / 2, -o, 1.12, 2.27, mid=(1.55, 2.02)); bars(R, o, w / 2, 1.12, 2.27, mid=(1.55, 2.02)); bars(R, -o, o, 1.55, 2.27, mid=(2.02,)); [R.box(s * o, 1.105, 0, .03, 1.17, .04, 'brass', GILT, bevel=.004) for s in (-1, 1)]
            im = sign(300, 64, '#17140f', [(names[i] if i < len(names) else f'TELLER {first + i}', 'Oswald', '#f3d68a', .52, .66)], '#b08a44'); R.decal(im, (X - .42, 2.34, .152), (X + .42, 2.34, .152), (X + .42, 2.52, .152), (X - .42, 2.52, .152), size=(150, 32), glow=.7)
            R.box(X, 1.106, .16, .42, .012, .26, 'brass', '#b79352', bevel=.003); R.box(X + b * .28, .78, -.33, .5, .2, .06, 'walnut', '#4a2f1c', bevel=.004); desk_lamp(R, X - b * .3, 1.105, -.17, 1.5)
def sack(R, x, y, z, k=1, n=10, tint='#b9ac8c', seed=0):   # a canvas money bag, tied, slumped a little
    r = np.random.default_rng(seed); s = .9 + .2 * r.random(); q = .85 + .2 * r.random(); R.lathe([(0, 0), (.13 * s, .004), (.165 * s, .045 * q), (.168 * s, .1 * q), (.13 * s, .16 * q), (.055, .195 * q), (.028, .21 * q), (.028, .21 * q), (.05, .235 * q), (.066, .262 * q), (.03, .25 * q)], x, y, z, 'denim', tint, n); R.tube([(x + .031 * math.cos(a), y + .211 * q, z + .031 * math.sin(a)) for a in np.linspace(0, 2 * PI, 9)], .006, 'rug', '#6d4a2a', n=4, caps=False)
def balustrade(R, a, b, h=.95, tint='#b9a888', gate=None):   # stone balusters between two rails, from a to b (x, z)
    a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); m = (a + b) / 2; yaw = math.atan2(-(b - a)[1], (b - a)[0])
    with R.frame(m[0], 0, m[1], yaw):
        R.box(0, 0, 0, L, .14, .24, 'marble', '#6a5f4c', bevel=.008); R.box(0, h - .1, 0, L + .04, .1, .26, 'marble', tint, bevel=.014); n = max(1, round(L / .24)); [R.lathe([(.05, 0), (.05, .05), (.035, .1), (.062, .28), (.03, .52), (.05, h - .29), (.05, h - .24)], (i - (n - 1) / 2) * L / n, .14, 0, 'marble', tint, 8) for i in range(n)]; R.solid(0, 0, 0, L, h, .24, 0, 'stone', cover=True)
def writing(R, x, z, yaw=0, w=2.2, d=.95):   # the tall table where people fill in slips
    with R.frame(x, 0, z, yaw):
        for s in (-1, 1): R.box(s * w * .36, 0, 0, .34, .12, d * .72, 'marble', '#3a3730', bevel=.01); R.box(s * w * .36, .12, 0, .24, .88, d * .55, 'marble', '#8b7a5c', bevel=.015)
        R.box(0, 1.0, 0, w, .06, d, 'marble', '#3f4a40', bevel=.012); R.solid(0, 0, 0, w, 1.06, d, 0, 'stone', cover=True); R.box(0, 1.06, 0, w * .72, .16, .08, 'brass', BRONZE, bevel=.006)
        for i in range(4): X = (i - 1.5) * w * .17; [R.box(X, 1.09, s * .046, .13, .1, .012, 'paper', ('#e9e2cf', '#d6e2d8', '#ecd9cf', '#dfe0ea')[i], bevel=0) for s in (-1, 1)]; R.box(X * 1.3, 1.061, .27 - .5 * (i % 2), .15, .003, .09, 'paper', '#efe9da', yaw=.3 * i - .4, bevel=0)
        for s in (-1, 1): desk_lamp(R, s * w * .43, 1.06, 0, 1.6); R.lathe([(0, 0), (.05, 0), (.05, .012), (.012, .02), (.012, .05)], s * w * .24, 1.06, .3 * s, 'brass', GILT, 10); R.tube([(s * w * .24, 1.1, .3 * s), (s * w * .24 + .1, 1.22, .3 * s)], .005, 'plastic', '#16181a', n=5)
def ropes(R, pts, tint='#6d1f26'):   # brass posts and a slack velvet rope between them
    for i, (x, z) in enumerate(pts):
        R.lathe([(0, 0), (.16, 0), (.16, .02), (.05, .05), (.018, .07), (.018, .9), (.018, .9), (.04, .92), (.045, .96), (0, 1.0)], x, 0, z, 'brass', GILT, 12); R.solid(x, 0, z, .2, 1.0, .2, 0, 'metal')
        if i: a, b = np.array(pts[i - 1]), np.array(pts[i]); R.tube([(*(a + (b - a) * t)[:1], .88 - .26 * 4 * t * (1 - t), (a + (b - a) * t)[1]) for t in np.linspace(0, 1, 9)], .019, 'velvet', tint, n=6, caps=False)
def vaultdoor(R, x, z, r=1.2, cy=1.08, W=3.3, H=2.95, th=.75, swing=1.75, name='safe'):   # round, in a steel front on the wall at z, seen from -z; what is behind it begins at z + th
    ST = '#9aa3a6'; hole = Point(x, cy).buffer(r, 32); rect = [(x - W / 2, 0), (x + W / 2, 0), (x + W / 2, H), (x - W / 2, H)]
    with R.upright(z - .06): R.poly(rect, 0, 'steel', '#7d8689', cut=hole); R.lathe([(r + .16, 0), (r + .16, .03), (r + .13, .045), (r + .02, .045), (r, .03)], x, 0, cy, 'steel', '#c3cacb', 48); R.lathe([(r, -th - .06), (r, -.3), (r, -.3), (r + .0, 0), (r, .03)], x, 0, cy, 'steel', ST, 48, inside=True)
    with R.upright(z + th, back=True): R.poly([(-a, b) for a, b in rect][::-1], 0, 'steel', '#7d8689', cut=Point(-x, cy).buffer(r, 32))
    for s in (-1, 1): R.box(x + s * (W / 2 - .02), 0, z - .03, .04, H, .06, 'steel', ST, bevel=0); R.solid(x + s * (W / 4 + .28), 0, z + th / 2 - .03, W / 2 - .56, H, th + .06, 0, 'metal')
    R.box(x, H - .03, z - .03, W, .03, .06, 'steel', ST, bevel=0); R.solid(x, 2.2, z + th / 2, W, H - 2.2, th, 0, 'metal')
    for i in range(18): a = i * PI / 9 + .17; X, Y = x + (r + .3) * math.cos(a), cy + (r + .3) * math.sin(a); abs(X - x) < W / 2 - .08 and .08 < Y < H - .08 and R.lathe([(0, .02), (.022, .012), (.028, 0)][::-1], X, Y, z - .06, 'steel', '#c3cacb', 8) if False else None
    R.quad((x - .7, .012, z + th + .15), (x + .7, .012, z + th + .15), (x + .7, .012, z - .5), (x - .7, .012, z - .5), 'steel', '#8d9497')
    with R.part(name, (x - r - .22, 0, z - .16), kind='door', w=2 * r, h=2.2, side=-1, swing=swing, auto=False, lock=True, mat='metal', rate=.45):
        with R.upright(z - .06):
            R.lathe([(0, -.5), (1.02, -.5), (1.02, -.5), (1.05, -.47), (1.05, -.3), (1.05, -.3), (1.12, -.3), (1.12, -.3), (1.15, .05), (1.15, .05), (1.28, .05), (1.28, .05), (1.3, .08), (1.3, .2), (1.3, .2), (1.24, .25), (1.24, .25), (.98, .25), (.98, .25), (.95, .21), (.95, .21), (.62, .21), (.62, .21), (.6, .27), (.6, .27), (0, .29)], x, 0, cy, 'steel', '#b4bcbe', 48)
            for i in range(12): a = i * PI / 6; X, Y = x + 1.11 * math.cos(a), cy + 1.11 * math.sin(a); R.lathe([(.052, .25), (.052, .29), (.04, .3), (0, .305)], X, 0, Y, 'chrome', None, 10)
            for i in range(8): a = i * PI / 4 + PI / 8; X, Y = x + .78 * math.cos(a), cy + .78 * math.sin(a); R.lathe([(.075, .21), (.075, .26), (.03, .27), (0, .27)], X, 0, Y, 'brass', GILT, 12)
            R.lathe([(.09, .28), (.09, .5), (.06, .53), (0, .53)], x, 0, cy, 'chrome', None, 14)
        c = lambda q, a, d: (x + q * math.cos(a), cy + q * math.sin(a), z - .06 - d); R.tube([c(.4, a, .46) for a in np.linspace(0, 2 * PI, 33)], .02, 'chrome', None, n=7, caps=False); [R.tube([c(.05, a, .46), c(.52, a, .46)], .014, 'chrome', None, n=6) for a in np.arange(5) * 2 * PI / 5 + .3]
        for y in (.45, 1.5): R.box(x - r - .1, y, z - .2, .5, .28, .2, 'steel', '#7d8689', bevel=.02); R.cyl(x - r - .22, y - .06, z - .24, .075, .4, 'chrome', None, 14)
        R.solid(x, 0, z - .1, 2 * r + .1, 2.3, .4, 0, 'metal')
    with R.part('dial', (x + .02, cy + .68, z - .3), kind='dial'):
        X, Y, Z = x + .02, cy + .68, z - .3; im, d = pic(200, 200, '#16181a'); d.ellipse([4, 4, 196, 196], fill='#e9e6dc'); d.ellipse([52, 52, 148, 148], fill='#26292b')
        for k in range(50): a = k * 2 * PI / 50; p = 78 if k % 5 == 0 else 85; d.line([100 + 92 * math.sin(a), 100 - 92 * math.cos(a), 100 + p * math.sin(a), 100 - p * math.cos(a)], fill='#111111', width=3)
        R.tube([(X, Y, Z + .04), (X, Y, Z)], .1, 'chrome', None, n=20); R.decal(im, (X + .088, Y - .088, Z - .002), (X - .088, Y - .088, Z - .002), (X - .088, Y + .088, Z - .002), (X + .088, Y + .088, Z - .002), size=(100, 100))
def mural(w, h, seed=7):   # a harbour at sunrise in flat tones: our own, for a long wall
    im, d = pic(w, h, '#e2b866'); r = np.random.default_rng(seed); hz = h * .66; cx = w * .5
    for i in range(int(hz)): t = i / hz; d.line([0, i, w, i], fill=tuple(int(a + (b - a) * t) for a, b in zip((86, 112, 120), (240, 200, 122))))
    for i in range(25): a = PI + (i + .5) * PI / 25; i % 2 or d.polygon([(cx, hz), (cx + 2 * w * math.cos(a - .045), hz + 2 * w * math.sin(a - .045)), (cx + 2 * w * math.cos(a + .045), hz + 2 * w * math.sin(a + .045))], fill=(243, 214, 146))
    d.ellipse([cx - h * .26, hz - h * .26, cx + h * .26, hz + h * .26], fill='#fbeec4')
    for lay, (c, k) in enumerate((('#a98d6c', .62), ('#6f6a5e', .46), ('#3d4a4c', .3))):
        x = 0
        while x < w:
            b = r.integers(int(h * .08), int(h * .2)); q = abs(x + b / 2 - cx) / w * 2; t = h * k * (.25 + .75 * q ** .8) * (.6 + .5 * r.random()); d.rectangle([x, hz - t, x + b, hz], fill=c)
            if r.random() < .4: d.rectangle([x + b * .25, hz - t * 1.18, x + b * .75, hz], fill=c); d.line([x + b / 2, hz - t * 1.35, x + b / 2, hz - t], fill=c, width=2)
            x += b + r.integers(0, 4)
    d.rectangle([0, hz, w, h], fill='#3f6468')
    for i in range(int(w * .5)): x, y = r.random() * w, hz + r.random() ** 1.3 * (h - hz); L = 6 + 40 * (y - hz) / (h - hz); d.line([x, y, x + L, y], fill=('#e8c77c' if abs(x - cx) < h * .3 + (y - hz) else ('#5d8485', '#2d4d52')[int(r.integers(2))]), width=2)
    for x, s, f in ((w * .16, 1.0, 1), (w * .34, .6, -1), (w * .68, .7, 1), (w * .86, 1.1, -1)):
        y = hz + h * .13 * s; L = h * .62 * s; P = lambda *q: [(x + f * a * L, y - b * L) for a, b in q]; d.polygon(P((-.5, .16), (.56, .2), (.46, 0), (-.44, 0)), fill='#26302f'); d.polygon(P((-.44, .04), (.475, .04), (.46, 0), (-.44, 0)), fill='#8e3a28'); d.polygon(P((-.3, .16), (.3, .18), (.26, .28), (-.26, .28)), fill='#efe3c4')
        for a in (-.14, .06): d.polygon(P((a, .27), (a + .09, .27), (a + .07, .48), (a - .02, .48)), fill='#8e3a28'); d.polygon(P((a, .43), (a + .08, .43), (a + .07, .48), (a - .02, .48)), fill='#26302f'); [d.ellipse([x + f * (a - .05 - j * .07) * L - (6 + j * 4) * s, y - (.54 + j * .045) * L - (4 + j * 3) * s, x + f * (a - .05 - j * .07) * L + (6 + j * 4) * s, y - (.54 + j * .045) * L + (4 + j * 3) * s], fill='#f1dcae') for j in range(5)]
    return im

def safebox(R, x, z, yaw, y=0):   # a small safe with a dial, its back to the wall at x, z; parts safe, dial, cash
    with R.frame(x, y, z, yaw):
        R.box(0, 0, -.02, .5, .62, .02, 'paint', '#2d3833', bevel=.006); [R.box(s * .24, 0, .2, .02, .62, .42, 'paint', '#2d3833', bevel=.006) for s in (-1, 1)]; R.box(0, .6, .2, .5, .02, .42, 'paint', '#2d3833', bevel=.006); R.box(0, 0, .2, .5, .05, .42, 'paint', '#2d3833', bevel=.006); R.solid(0, 0, .2, .5, .64, .44, 0, 'metal'); R.box(0, .3, .17, .45, .012, .34, 'steel', bevel=0)
        with R.part('cash', (0, .05, .2), kind='loot'): [R.box(-.12 + (i % 3) * .12, .05 + (i // 3) * .03, .2, .1, .028, .2, 'paper', '#7d9a78', yaw=.05 * i, bevel=.002) for i in range(6)]; R.box(0, .315, .2, .22, .06, .16, 'velvet', '#3c2450', bevel=.01)
        with R.part('safe', (.23, .05, .41), kind='door', w=.46, h=.55, side=1, swing=1.9, auto=False, lock=True, mat='metal'):
            R.box(0, .05, .41, .46, .55, .05, 'paint', '#33413b', bevel=.008); R.tube([(-.13, .3, .435), (-.13, .3, .47)], .016, 'chrome', n=10); [R.tube([(-.13 - .06 * math.cos(a), .3 - .06 * math.sin(a), .465), (-.13 + .06 * math.cos(a), .3 + .06 * math.sin(a), .465)], .007, 'chrome', n=6) for a in (.4, 1.97)]
        with R.part('dial', (.03, .36, .437), kind='dial'):
            im, d = pic(200, 200, '#16181a'); d.ellipse([4, 4, 196, 196], fill='#e9e6dc'); d.ellipse([52, 52, 148, 148], fill='#26292b')
            for k in range(50): a = k * 2 * PI / 50; q = 92; p = 78 if k % 5 == 0 else 85; d.line([100 + q * math.sin(a), 100 - q * math.cos(a), 100 + p * math.sin(a), 100 - p * math.cos(a)], fill='#111111', width=3)
            R.tube([(.03, .36, .436), (.03, .36, .456)], .058, 'chrome', n=20); R.decal(im, (-.02, .31, .4575), (.08, .31, .4575), (.08, .41, .4575), (-.02, .41, .4575), size=(100, 100))
def cabinet(R, x, z, yaw, n=1, tint='#68736b', h=1.32):
    with R.frame(x, 0, z, yaw):
        for i in range(n):
            u = (i - (n - 1) / 2) * .47; R.box(u, 0, .3, .455, h, .6, 'paint', tint, bevel=.005); [(R.box(u, .04 + k * h / 4, .606, .42, h / 4 - .03, .014, 'paint', tint, bevel=.004), R.box(u, .04 + k * h / 4 + .2, .62, .1, .02, .018, 'steel', bevel=0), R.box(u, .04 + k * h / 4 + .1, .614, .08, .04, .004, 'paper', '#efe9da', bevel=0)) for k in range(4)]
        R.solid(0, 0, .3, n * .47, h, .6, 0, 'metal', cover=True)
def lift(R, xc, z, ups, w=2.0, d=1.8, dw=1.1, metal=BRONZE, sign=None, dead=()):   # a passenger lift on two floors: its front at z, facing -z; ups: the floors' heights. JS: RP.Lift
    x0, x1 = xc - w / 2, xc + w / 2; z0, z1 = z + .12, z + .12 + d; W_ = ('walnut', '#6e4c30')
    for n, y in enumerate(ups):
        with R.frame(0, y, 0):
            for a, b, s in (((x0, z0), (x0, z1), .06), ((x0, z1), (x1, z1), .06), ((x1, z1), (x1, z0), .06)): R.wall(a, b, *W_, h=2.45, th=s)
            R.wall((x1, z0), (x0, z0), *W_, h=2.45, solid=None, th=.001, holes=[(w / 2 - dw / 2, w / 2 + dw / 2, 0, 2.2, 'nojamb')]); R.poly([(x0, z), (x1, z), (x1, z1), (x0, z1)], 0, 'marble', '#5a5246'); R.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 2.45, 'paint', '#d8cfb8', up=False)
            R.lamp((xc - .5, 2.44, z0 + .4), (xc + .5, 2.44, z0 + .4), (xc + .5, 2.44, z1 - .4), (xc - .5, 2.44, z1 - .4), 20, '#ffeccc'); [R.box(xc + a * (w - .3) / 3, 1.12, z1 - .014, (w - .3) / 3 - .06, 1.1, .02, 'walnut', '#8a6038', bevel=.006) for a in (-1, 0, 1)]; [R.tube([(a, .95, z0 + .1), (a, .95, z1 - .1)], .02, 'brass', metal, n=8) for a in (x0 + .06, x1 - .06)]; R.tube([(x0 + .1, .95, z1 - .06), (x1 - .1, .95, z1 - .06)], .02, 'brass', metal, n=8)
            R.box(x1 - .012, 1.05, z0 + .28, .02, .5, .2, 'brass', metal, bevel=.004); [R.cyl(x1 - .035, 1.13 + i * .1, z0 + .28, .02, .012, 'paint', '#fff2c8', n=10, glow=.6 if i == 3 * n else .15) for i in range(4)]
            for s in (-1, 1):
                with R.part(f'lift{n}{"a" if s < 0 else "b"}', (xc + s * dw / 4, 0, z + .09), kind='slide', dx=s * (dw / 2 - .02)): R.box(xc + s * dw / 4, .01, z + .09, dw / 2 - .005, 2.18, .035, 'brass', metal, bevel=.004); R.box(xc + s * dw / 4, .3, z + .07, dw / 2 - .16, 1.6, .012, 'brass', '#c9a050', bevel=.004); R.solid(xc + s * dw / 4, 0, z + .09, dw / 2, 2.18, .05, 0, 'metal')
            [R.box(xc + s * (dw / 2 + .07), 0, z - .02, .14, 2.3, .06, 'marble', '#3a3a34', bevel=.008) for s in (-1, 1)]; R.box(xc, 2.2, z - .02, dw + .28, .2, .07, 'marble', '#3a3a34', bevel=.008); R.cyl(xc + dw / 2 + .32, 1.1, z - .012, .03, .012, 'brass', metal, n=12)
            for i in range(7): R.box(xc - .42 + i * .14, 2.26, z - .06, .1, .07, .01, 'paint', '#ffd890' if i == 6 * n else '#4a4438', glow=1.2 if i == 6 * n else 0, bevel=0)
def namepic(s): im = Image.new('RGB', (1260, 120), '#2a2420'); text(ImageDraw.Draw(im), (630, 58), s, font('PlayfairDisplay', 74), '#e8c878'); return im
def entrance(R, z, yaw, name, street, N, C, ST='#d9cdb2'):   # three pairs of doors in a bronze screen; daylight in the frosted glass, a dark street in it at night. N: half the wall's width, C: its height; js: parts day<name>0..2 and dark<name>0..2
    with R.frame(0, 0, z, yaw):
        R.box(0, C - .5, .1, 2 * N, .5, .2, 'marble', '#3a332c', bevel=.01); im = namepic(street); R.decal(im, (-1.6, C - .4, .203), (1.6, C - .4, .203), (1.6, C - .1, .203), (-1.6, C - .1, .203), size=(420, 40), glow=.5)
        for i, x in enumerate((-3.3, 0, 3.3)):
            [(R.box(x + s * 1.24, 0, .12, .1, C - .5, .24, 'brass', BRONZE, bevel=.01), R.box(x + s * 1.65, 0, .1, .82, C - .5, .2, 'marble', '#8f7d62', bevel=.012)) for s in (-1, 1)]; R.box(x, 2.45, .1, 2.4, .1, .16, 'brass', BRONZE, bevel=.01)
            for day in (1, 0):
                q = (lambda *a, **k: R.quad(*a, 'paint', '#dfeaf2', glow=1.5, **k)) if day else (lambda *a, **k: R.quad(*a, 'paint', '#16243a', glow=.35, **k))
                with R.part(f'{"day" if day else "dark"}{name}{i}', (x, 0, .05), kind='thing'): q((x - 1.2, .05, .05 + .004 * day), (x + 1.2, .05, .05 + .004 * day), (x + 1.2, C - .5, .05 + .004 * day), (x - 1.2, C - .5, .05 + .004 * day))
            [R.box(x + u, 2.55, .1, .03, C - 3.05, .05, 'brass', BRONZE, bevel=0) for u in (-.8, -.4, 0, .4, .8)]
            for s in (-1, 1):
                u = x + s * .6; [R.box(u + e * .52, .02, .1, .11, 2.42, .05, 'brass', BRONZE, bevel=.006) for e in (-1, 1)]; [R.box(u, y, .1, 1.0, hh, .05, 'brass', BRONZE, bevel=.006) for y, hh in ((.02, .3), (2.32, .12))]; R.tube([(x + s * .14, .95, .125), (x + s * .14, .95, .18), (x + s * .14, 1.4, .18), (x + s * .14, 1.4, .125)], .014, 'brass', GILT, n=7); [R.box(u, y, .1, .94, .015, .03, 'brass', BRONZE, bevel=0) for y in (.95, 1.6)]
        [(R.box(s * (N + 4.7) / 2, 0, .06, N - 4.7 + .3, C, .12, 'marble', ST, bevel=0)) for s in (-1, 1)]; R.solid(0, 0, .05, 2 * N, C, .24, 0, 'metal'); R.box(0, .002, 1.15, 5.2, .012, 1.9, 'rubber', '#2b2723', bevel=0)
        R.lamp((-4, 2.6, .3), (4, 2.6, .3), (4, 1.0, .3), (-4, 1.0, .3), 1.0, '#cfe0f2', 'B', show=False)
