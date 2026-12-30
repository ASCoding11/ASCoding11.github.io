"""Clothes and who wears them in a shop: jackets on hangers and on dummies, shirts, shoes, ties, bolts of cloth, a barber's chair. All in the current frame, facing +z."""
from kit import *; from stuff import *
PI = math.pi
def loft(R, rings, surf, tint=None, n=14, k=1.0, a=None, p=2.4, d=0.0):
    """a skin over level ovals from the foot up: rings [(y, half width, half depth[, z of the middle])]; a: (from, to) angles per ring, 0 the front, + to its left as you look at it;
    k, d: this much bigger, this much proud of it"""
    r = [(q + (0,))[:4] if len(q) < 4 else q for q in rings]; m = SURF[surf.replace('out:', '')][0]; P = np.zeros((len(r), n + 1, 3)); uv = np.zeros((len(r), n + 1, 2)); L = 0
    for i, (y, w, h, z) in enumerate(r):
        t = np.linspace(*((-PI, PI) if a is None else a[i]), n + 1); s, c = np.sin(t), np.cos(t); f = lambda v: np.sign(v) * np.abs(v) ** (2 / p); P[i] = np.stack([f(s) * (w * k + d), np.full(n + 1, y), z + f(c) * (h * k + d)], 1)
        if i: L += np.linalg.norm(P[i] - P[i - 1], axis=1).max()
        uv[i, :, 0] = t * (w + h) * .5 / m; uv[i, :, 1] = L / m
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); o = P - np.array([[[0, y, z]] for y, w, h, z in r]); s = np.sign((N * o).sum(-1).sum()) or 1; return R.grid(P, N * s, uv, surf, tint, two=a is not None)
HANG = [(-.77, .215, .07), (-.55, .205, .075), (-.36, .19, .072), (-.17, .205, .08), (-.06, .212, .066), (-.015, .165, .056), (.025, .07, .05)]
BODY = [(-.78, .205, .15), (-.6, .2, .148), (-.4, .168, .122), (-.2, .2, .14), (-.08, .212, .118), (-.02, .165, .09), (.03, .075, .068)]
def jacket(R, tint, shirt='#e9e6dc', tie=None, body=HANG, surf='wool', arm=.2, n=12, lap=True, deep=.34, sleeve=.62):
    """its collar at the frame's height 0; body HANG or BODY"""
    ys = [q[0] for q in body]; top = body[-1][0]; op = [-.03 if y < -deep - .02 else .0 + .62 * max(0, (y + deep) / (top + deep)) ** .8 * (1 if y < -.03 else 1.35) for y in ys]; loft(R, body, surf, tint, n, a=[(o, 2 * PI - o) for o in op])
    if shirt: loft(R, body[3:], 'denim' if surf == 'x' else 'paper', shirt, 4, k=.96, a=[(-.85, .85)] * (len(body) - 3)); R.tube([(-.05, top + .012, .035), (0, top - .012, .062 * body[-1][2] / .05), (.05, top + .012, .035)], .012, 'paper', shirt, n=5)
    if tie: loft(R, body[3:], 'velvet', tie, 1, k=.97, d=.004, a=[(-.14, .14)] * (len(body) - 4) + [(-.22, .22)]); R.box(0, top - .045, body[-1][2] * .9 + .012, .034, .035, .022, 'velvet', tie, bevel=.006)
    if lap: dk = '#' + ''.join(f'{int(int(tint[i:i + 2], 16) * .82):02x}' for i in (1, 3, 5)); [loft(R, body[2:], surf, dk, 4, d=.013, a=[(s * o, s * (o + w)) if s > 0 else (s * (o + w), s * o) for o, w in zip(op[2:], (.0, .3, .42, .5, .6))]) for s in (1, -1)]
    [R.lathe([(0, 0), (.009, 0), (.007, .005), (0, .006)], .012, -deep - .02 - .11 * i, body[2][2] + .006, 'plastic', '#1c1712', 6) for i in range(0)]
    w = body[4][1]; [R.tube([(s * (w - .035), -.055, 0), (s * (w + arm * .12), -.2, .004), (s * (w + arm * .22), -.42, .02), (s * (w + arm * .2), -sleeve, .045)], [.058, .062, .054, .046], surf, tint, n=8) for s in (1, -1)]
def hanger(R, y=0): R.tube([(-.17, y - .02, 0), (0, y + .045, 0), (.17, y - .02, 0)], .009, 'walnut', '#8a6038', n=5, caps=False); R.tube([(0, y + .045, 0), (0, y + .1, 0), (.02, y + .125, 0), (.0, y + .145, 0), (-.018, y + .13, 0)], .003, 'steel', n=4, caps=False)
def rail(R, x, z, yaw, L, tints, y=1.62, gap=.075, post=True, seed=1, dress=False):   # a bar of jackets, shoulders across it; yaw: the way you look at them end on
    r = np.random.default_rng(seed)
    with R.frame(x, 0, z, yaw):
        R.tube([(-L / 2, y + .13, 0), (L / 2, y + .13, 0)], .013, 'brass', n=8)
        if post: [R.tube([(s * L / 2, 0, 0), (s * L / 2, y + .13, 0)], .016, 'brass', n=8) for s in (-1, 1)]; [R.box(s * L / 2, 0, 0, .05, .03, .5, 'brass', bevel=.006) for s in (-1, 1)]
        u = -L / 2 + .1; i = 0
        while u < L / 2 - .08:
            t = tints[int(i / 5) % len(tints)] if r.random() < .8 else tints[int(r.integers(len(tints)))]
            with R.frame(u, y, 0, PI / 2 + .12 * (r.random() - .5)): hanger(R); jacket(R, t, shirt=None, body=HANG if not dress else [(-1.1, .2, .09)] + HANG[2:], n=8, arm=.1, lap=False)
            u += gap * (.85 + .35 * r.random()) + (.12 if r.random() < .06 else 0); i += 1
def dummy(R, x, z, yaw, tint='#26303f', shirt='#efece2', tie='#6d1f26', y=0, h=1.47, solid=True):   # a tailor's dummy on a turned stand
    with R.frame(x, y, z, yaw):
        R.cyl(0, 0, 0, .16, .025, 'walnut', '#4a2f1c', n=20); R.lathe([(.03, .02), (.02, .1), (.026, .3), (.016, .42), (.02, h - .8)], 0, 0, 0, 'walnut', '#4a2f1c', 10)
        with R.frame(0, h, 0): jacket(R, tint, shirt, tie, BODY, n=17, arm=.16); loft(R, [(-.8, .15, .11), (-.7, .17, .125), (-.4, .155, .11), (.03, .07, .063), (.09, .055, .055)], 'paper', '#d9c9a8', 12); R.lathe([(.058, 0), (.058, .012), (.03, .03), (.02, .05), (.026, .07), (0, .085)], 0, .088, 0, 'walnut', '#4a2f1c', 12)
    if solid: R.solid(x, y, z, .45, h + .15, .4, yaw, 'wood')
def shoe(R, x, y, z, yaw, tint='#3a1d10'):
    with R.frame(x, y, z, yaw): loft(R, [(0, .042, .138), (.012, .044, .142)], 'rubber', '#1a1410', 12, p=2.2); loft(R, [(.012, .041, .138), (.03, .043, .138, .001), (.052, .038, .112, -.018), (.072, .033, .078, -.05), (.1, .031, .05, -.08)], 'leather', tint, 12, p=2.2); R.box(0, .098, -.08, .04, .002, .07, 'rubber', '#15100c', bevel=0); [R.box(0, .058 + i * .012, -.0 - i * .022, .034, .004, .006, 'paper', '#1a1410', bevel=0, tilt=.5) for i in range(3)]
def shoes(R, x, y, z, yaw, n, tints, gap=.3):
    with R.frame(x, y, z, yaw): [shoe(R, (i - (n - 1) / 2) * gap + s * .055, 0, 0, s * .06, tints[i % len(tints)]) for i in range(n) for s in (-1, 1)]
def shirts(R, x, y, z, yaw, k, tint, r):   # folded, one on the other
    with R.frame(x, y, z, yaw):
        for i in range(k): R.box(.006 * (r.random() - .5), i * .043, .008 * (r.random() - .5), .25, .04, .33, 'paper', tint, bevel=.014)
        R.box(0, k * .043 - .003, .1, .11, .024, .1, 'paper', tint, bevel=.01); R.box(0, k * .043 + .004, .155, .03, .02, .012, 'plastic', '#efe9da', bevel=.003)
def bolt(R, x, y, z, yaw, tint, L=.75, r=.075, surf='wool'):   # a roll of cloth lying along x, its end loose
    with R.frame(x, y, z, yaw): R.tube([(-L / 2, r, 0), (L / 2, r, 0)], r, surf, tint, n=12); [R.cyl(0, 0, 0, .001, .001, 'paper', n=3) for _ in ()]; R.tube([(-L / 2 - .02, r, 0), (L / 2 + .02, r, 0)], .022, 'paper', '#c8b088', n=8)
def ties(R, x, y, z, yaw, tints):   # a fan of them on a table
    with R.frame(x, y, z, yaw):
        for i, t in enumerate(tints):
            a = (i - (len(tints) - 1) / 2) * .16
            with R.frame(0, .002 + i * .0015, -.12, a): R.quad((-.016, 0, .02), (-.034, 0, .42), (.034, 0, .42), (.016, 0, .02), 'velvet', t, two=True); R.box(0, 0, .02, .034, .012, .03, 'velvet', t, bevel=.004)
def tallmirror(R, x, z, yaw, w=.8, h=2.0, y=.12, wood='#5a3a22'):   # its back to the wall
    with R.frame(x, y, z, yaw): R.box(0, 0, .02, w, h, .035, 'walnut', wood, bevel=.01); R.mirror((-w / 2 + .05, .05, .0385), (w / 2 - .05, .05, .0385), (w / 2 - .05, h - .05, .0385), (-w / 2 + .05, h - .05, .0385), eye=1.62 - y)
def curtain(R, a, b, y0, y1, surf='velvet', tint='#5a1c26', waves=7, amp=.045):   # hung from a rail between two points (x, z)
    a, b = np.array(a, float), np.array(b, float); n = waves * 8; t = np.linspace(0, 1, n + 1); L = np.linalg.norm(b - a); u = (b - a) / L; nr = np.array([-u[1], u[0]]); P = np.zeros((3, n + 1, 3)); m = SURF[surf][0]
    for i, (y, k) in enumerate(((y0, 1.15), ((y0 + y1) / 2, 1), (y1, .7))): q = a + np.outer(t * L, u) + np.outer(np.sin(t * waves * 2 * PI) * amp * k, nr); P[i] = np.stack([q[:, 0], np.full(n + 1, y), q[:, 1]], 1)
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); uv = np.stack([np.repeat((t * L * 1.4 / m)[None], 3, 0), np.repeat(np.array([[y0], [(y0 + y1) / 2], [y1]]) / m, n + 1, 1)], -1); R.grid(P, N, uv, surf, tint, two=True); R.tube([(a[0], y1 + .02, a[1]), (b[0], y1 + .02, b[1])], .014, 'brass', n=8)
def sewing(R, x, y, z, yaw):   # an old black machine
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .42, .05, .19, 'walnut', '#5a3a22', bevel=.008); R.box(0, .05, 0, .38, .02, .16, 'paint', '#17181a', bevel=.008); loft(R, [(.07, .035, .045), (.12, .03, .035), (.2, .03, .033), (.27, .036, .036)], 'paint', '#17181a', 10); R.tube([(.12, .1, 0), (.12, .24, 0), (.02, .265, 0), (-.13, .255, 0)], [.04, .036, .032, .034], 'paint', '#17181a', n=10); R.tube([(-.13, .26, 0), (-.13, .13, 0)], .022, 'paint', '#17181a', n=8); R.tube([(-.13, .14, 0), (-.13, .075, 0)], .004, 'steel', n=5); R.tube([(.17, .2, 0), (.185, .2, 0)], .06, 'chrome', n=16); R.box(0, .245, .037, .17, .018, .002, 'brass', '#d8b45a', bevel=0); R.lathe([(.018, 0), (.018, .003), (.008, .006), (.008, .035), (.018, .038), (.018, .041)], .04, .285, 0, 'velvet', '#7a1f2a', 10)
def barberchair(R, x, z, yaw, seat='#7a1a1c', arm='#e9e4d8'):
    with R.frame(x, 0, z, yaw):
        R.lathe([(.3, 0), (.3, .02), (.24, .05), (.1, .09), (.06, .12), (.055, .36), (.13, .4), (.13, .42)], 0, 0, 0, 'chrome', n=24); R.box(0, .42, 0, .54, .06, .54, 'chrome', bevel=.02); R.box(0, .47, .02, .5, .12, .52, 'leather', seat, bevel=.045)
        with R.frame(0, 0, 0): R.box(0, .56, -.25, .48, .56, .1, 'leather', seat, bevel=.04, tilt=.16); R.box(0, 1.2, -.35, .26, .13, .08, 'leather', seat, bevel=.035, tilt=.16); [R.tube([(s * .05, 1.05, -.36), (s * .05, 1.25, -.4)], .008, 'chrome', n=6) for s in (-1, 1)]
        for s in (-1, 1): R.tube([(s * .29, .46, -.2), (s * .3, .68, -.23), (s * .3, .7, .2), (s * .29, .46, .22)], .016, 'chrome', n=8); R.box(s * .3, .7, -.01, .075, .045, .42, 'leather', seat, bevel=.018); R.lathe([(0, 0), (.0, 0)], 0, 0, 0, 'chrome', n=3) if False else None
        R.tube([(-.2, .44, .26), (-.2, .2, .5), (.2, .2, .5), (.2, .44, .26)], .014, 'chrome', n=7); R.box(0, .19, .5, .4, .02, .17, 'chrome', bevel=.006, tilt=.35); R.tube([(.18, .3, 0), (.36, .36, .02), (.4, .37, .02)], .009, 'chrome', n=6); R.solid(0, 0, 0, .66, 1.1, .7, 0, 'metal', cover=True)
def pole(R, x, y, z, h=.62, r=.06, out=True):   # red, white and blue, going round without ever arriving
    o = 'out:' if out else ''; [R.cyl(x, y + d, z, r * 1.35, .05, o + 'chrome', n=18) for d in (-.05, h)]; R.lathe([(r * 1.2, 0), (r * .9, .06), (0, .11)], x, y + h + .05, z, o + 'chrome', None, 16); R.cyl(x, y, z, r, h, o + 'paint', '#f4f1ea', n=20, glow=.35); t = np.linspace(0, 1, 26)
    for i, c in enumerate(('#b01e22', '#23407f', '#b01e22', '#23407f')): a = i * PI / 2 + t * 2.2 * 2 * PI; R.tube([(x + math.sin(v) * r * .93, y + .012 + u * (h - .024), z + math.cos(v) * r * .93) for u, v in zip(t, a)], .0135, o + 'paint', c, n=6, glow=.3)
    R.tube([(x, y + .02, z), (x, y + .02, z + .22)], .012, o + 'iron', n=6); R.tube([(x, y + h, z), (x, y + h, z + .22)], .012, o + 'iron', n=6)
