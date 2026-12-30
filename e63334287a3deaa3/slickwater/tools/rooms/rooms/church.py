"""Most Precious Blood in Little Italy, inside: a barrel vault painted like an evening sky, round arches on red marble columns, ten windows of coloured glass, pews, an apse with a marble
altar, an organ over the door, a rack of candles. The church on the street is js/city/landmarks/lowereastchurch.js; the inside is our own design after parish churches of the 1890s. js/rooms/church.js"""
from kit import *; from stuff import *; from grand import *
NW, AW = 4.7, 8.5; Z1 = 21.6; BAY = 3.55; ZS = [2.9 + i * BAY for i in range(6)]; SP = 4.0; TOP = 7.7; AH = 6.3; RV = NW; CR = '#e6dbc0'; RED = '#8f4a3c'
W = ('plaster', CR); GOLD = ('brass', GILT)
def sheet(R, P, N, surf, tint=None, uv=None, **k):   # a bent sheet of points, turned so that its face is on N's side
    P, N = np.asarray(P, float), np.asarray(N, float); N = np.broadcast_to(N, P.shape); i = P.shape[1] // 2; c = np.cross(P[0, i] - P[0, i - 1], P[-1, i] - P[0, i]); m = SURF[surf][0]
    if uv is None: u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[0], axis=0), axis=1))]); v = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]); uv = np.stack(np.meshgrid(u, v), -1) / m
    if np.dot(c, N[0, i]) < 0: P, N, uv = P[:, ::-1], N[:, ::-1], uv[:, ::-1]
    return R.grid(P, N, uv, surf, tint, **k)
def glasswin(seed, w=300, h=760):   # leaded glass: a border, a field of diamonds, a round picture of something simple, under a round head
    s = 2; r = np.random.default_rng(seed); W_, H_ = w * s, h * s; im = Image.new('RGB', (W_, H_), '#0c0a10'); d = ImageDraw.Draw(im); rad = W_ / 2
    A = ['#1d3f8f #2b62b8 #14306e #3d7fcf'.split(), '#8f1d2a #b83232 #6e1420 #cf5a3d'.split(), '#1f6b3f #2f8f58 #17502f #6fae4a'.split(), '#5a2a86 #7a45a8 #3f1c62 #9a6cc4'.split()][seed % 4]; G = '#e8b84a #f2d27a #d99a34'.split()
    inside = lambda x, y, m: m <= x <= W_ - m and y >= rad and y <= H_ - m or math.hypot(x - rad, y - rad) <= rad - m and y < rad
    n = 9; q = W_ / n
    for j in range(int(H_ / q * 1.6) + 2):
        for i in range(-1, n + 1):
            x = (i + .5 * (j % 2)) * q + q / 2; y = j * q * .62; P = [(x, y - q * .62), (x + q / 2, y), (x, y + q * .62), (x - q / 2, y)]
            if inside(x, y, W_ * .09): d.polygon(P, fill=(A * 2 + ['#cfd8de'])[int(r.integers(9))] if r.random() < .8 else G[int(r.integers(3))], outline='#0c0a10', width=5)
    # the border: short panes, gold and colour in turn
    b = W_ * .1; k = 0; y = rad
    while y < H_ - b: e = min(H_ - b, y + b * 1.5); [d.rectangle([x, y, x + b - 8, e - 8], fill=G[k % 3] if k % 2 else A[1]) for x in (6, W_ - b + 2)]; y = e; k += 1
    for i in range(16): a0, a1 = 180 + i * 11.25, 180 + (i + 1) * 11.25 - 1.6; d.pieslice([4, 4, W_ - 4, W_ - 4], a0, a1, fill=G[i % 3] if i % 2 else A[1]); 
    d2 = Image.new('L', (W_, H_), 0); q2 = ImageDraw.Draw(d2); q2.pieslice([b, b, W_ - b, W_ - b], 180, 360, fill=255); keep = im.copy(); kd = ImageDraw.Draw(keep); kd.rectangle([0, 0, W_, rad], fill='#0c0a10')
    for j in range(8):
        for i in range(n + 1): x = (i + .5 * (j % 2)) * q; y = b + j * q * .62; kd.polygon([(x, y - q * .62), (x + q / 2, y), (x, y + q * .62), (x - q / 2, y)], fill=(A * 2 + ['#cfd8de'])[int(r.integers(9))], outline='#0c0a10', width=5)
    im.paste(keep, (0, 0), d2)
    # the medallion: ship, dove, wheat, star, lamp ... each a few pieces
    cx, cy, R0 = W_ / 2, H_ * .5, W_ * .36; d = ImageDraw.Draw(im); d.ellipse([cx - R0, cy - R0, cx + R0, cy + R0], fill='#0c0a10')
    for i in range(20): d.pieslice([cx - R0 + 8, cy - R0 + 8, cx + R0 - 8, cy + R0 - 8], i * 18, i * 18 + 16, fill=G[i % 3])
    e = R0 * .82; d.ellipse([cx - e - 6, cy - e - 6, cx + e + 6, cy + e + 6], fill='#0c0a10'); d.ellipse([cx - e, cy - e, cx + e, cy + e], fill='#1c3f86' if seed % 4 else '#6e1420'); p = lambda *v: [(cx + e * a, cy + e * b_) for a, b_ in v]; w_ = dict(outline='#0c0a10', width=7); t = seed % 5
    if t == 0: d.polygon(p((-.6, .3), (.6, .3), (.4, .62), (-.4, .62)), fill='#a86a34', **w_); d.polygon(p((-.04, .22), (-.04, -.7), (-.6, .22)), fill='#f0ead8', **w_); d.polygon(p((.05, .22), (.05, -.6), (.5, .22)), fill='#f2d27a', **w_)
    if t == 1: d.polygon(p((-.1, .1), (.1, -.72), (.5, -.35), (.2, .15)), fill='#f0ead8', **w_); d.polygon(p((-.7, .05), (-.3, -.12), (.35, .05), (.1, .4), (-.35, .3)), fill='#ffffff', **w_); d.polygon(p((.3, .08), (.75, .3), (.6, .5), (.1, .38)), fill='#dfe6ea', **w_)
    if t == 2: [d.line(p((0, .75), (a, -.2)), fill='#d99a34', width=14) for a in (-.45, -.2, .05, .3, .5)]; [d.ellipse([cx + e * (a * (1 - y * .3)) - 22, cy - e * (.05 + y * .22) - 26, cx + e * (a * (1 - y * .3)) + 22, cy - e * (.05 + y * .22) + 26], fill='#f2d27a', outline='#0c0a10', width=5) for a in (-.45, -.2, .05, .3, .5) for y in range(3)]
    if t == 3: d.polygon([(cx + e * (.75 if i % 2 == 0 else .3) * math.sin(i * PI / 8), cy - e * (.75 if i % 2 == 0 else .3) * math.cos(i * PI / 8)) for i in range(16)], fill='#fff0c0', **w_); d.ellipse([cx - e * .2, cy - e * .2, cx + e * .2, cy + e * .2], fill='#e8b84a', **w_)
    if t == 4: d.polygon(p((-.35, .7), (.35, .7), (.22, .45), (-.22, .45)), fill='#a86a34', **w_); d.pieslice([cx - e * .5, cy - e * .35, cx + e * .5, cy + e * .6], 0, 180, fill='#d99a34', **w_); d.polygon(p((0, -.75), (.24, -.1), (0, .12), (-.24, -.1)), fill='#ff9a3a', **w_); d.polygon(p((0, -.42), (.1, -.08), (0, .06), (-.1, -.08)), fill='#fff0c0')
    for y in np.arange(rad, H_, H_ * .125): d.line([0, y, W_, y], fill='#0c0a10', width=9)
    g = np.asarray(im, float); n_ = np.asarray(Image.fromarray((r.random((24, 10)) * 90 + 165).astype(np.uint8)).resize((W_, H_), 3), float)[..., None] / 255; return Image.fromarray((g * n_).clip(0, 255).astype(np.uint8)).resize((w, h), 1)
def headed(R, img, x, y0, y1, z, w, yaw, glow, key):   # a picture with a round head on a wall; the light picture lies on a fan of points
    h = y1 - y0; rr = w / 2; a = np.linspace(0, PI, 15); top = np.stack([-np.cos(a) * rr, h - rr + np.sin(a) * rr], -1); R.prints.setdefault(key, (img, (300, int(300 * h / w)))); P = np.zeros((2, 15, 3)); P[0, :, 0] = top[:, 0]; P[1, :, 0] = top[:, 0]; P[1, :, 1] = top[:, 1]
    with R.frame(x, y0, z, yaw): f = R.grid(P, np.broadcast_to((0, 0, 1.), P.shape), np.stack([P[..., 0] / w + .5, P[..., 1] / h], -1), 'paper', None, print_=key, glow=glow)
    return f
def archring(R, x, y, z, yaw, r, w, d, surf, tint, n=14, a0=0, a1=PI, foot=0):   # a moulded round arch standing out of a wall: its middle at x, y, z
    a = np.linspace(a0, a1, n + 1); c, s = np.cos(a), np.sin(a)
    with R.frame(x, y, z, yaw):
        q = lambda rr, zz: np.stack([-c * rr, s * rr, np.full_like(c, zz)], -1); rad = np.stack([-c, s, 0 * c], -1)
        sheet(R, [q(r, d), q(r + w, d)], (0, 0, 1.), surf, tint); sheet(R, [q(r + w, 0), q(r + w, d)], np.stack([rad, rad]), surf, tint); sheet(R, [q(r, 0), q(r, d)], np.stack([-rad, -rad]), surf, tint)
        if foot: [R.box(t * (r + w / 2), -foot, d / 2, w, foot, d, surf, tint, bevel=.006, skip='n') for t in (-1, 1)]
def pew(R, x, z, w, seed):
    O = '#7a4e2a'; D = '#5e3a1e'
    with R.frame(x, 0, z, PI):   # (built with its back on +z; turned, so that you sit looking at the altar)
        R.box(0, .42, -.02, w, .035, .4, 'oak', O, bevel=.01, skip='ew'); R.box(0, .45, .2, w, .5, .03, 'oak', O, bevel=.006, tilt=.12, skip='ewb'); R.box(0, .93, .235, w, .05, .09, 'oak', D, bevel=.014, skip='ew'); R.box(0, .7, .3, w - .1, .02, .12, 'oak', O, bevel=0, skip='ewn'); R.box(0, .1, .05, w, .32, .02, 'oak', D, bevel=0, skip='ewtb'); R.box(0, .1, .42, w - .12, .06, .16, 'velvet', '#6a1f24', bevel=.016, skip='ew')
        for s in (-1, 1): R.box(s * w / 2, 0, .02, .055, .9, .5, 'oak', D, bevel=.012, skip='b'); R.box(s * w / 2, .9, .12, .075, .06, .34, 'oak', O, bevel=.018); R.box(s * (w / 2 + .03), .42, .04, .008, .3, .26, 'oak', O, bevel=.004)
        r = np.random.default_rng(seed)
        for k in range(int(r.integers(1, 4))): bx = (r.random() - .5) * (w - .5); R.box(bx, .72, .3, .13, .035, .09, 'leather', ('#6a1f24', '#23354a', '#2c3a2c')[k % 3], yaw=r.random() * .3, bevel=.004)
        R.solid(0, 0, .1, w + .05, .92, .5, 0, 'wood', cover=True)
def candle(R, x, y, z, h, r=.022, lit=True):
    R.lathe([(0, 0), (r, 0), (r, h), (r * .5, h + .003), (0, h - .004)], x, y, z, 'plastic', '#f1e8d2', 8)
    if lit: R.lathe([(0, 0), (.008, .012), (.009, .024), (.004, .046), (0, .058)], x, y + h + .008, z, 'paint', '#ffd48a', 6, glow=9)
def flowers(R, x, y, z, seed, k=26, s=1.0):
    r = np.random.default_rng(seed); R.lathe([(0, 0), (.09 * s, 0), (.13 * s, .12 * s), (.1 * s, .26 * s), (.12 * s, .3 * s), (.09 * s, .3 * s)], x, y, z, *GOLD, 12)
    for i in range(k):
        a, b, q = r.random() * 6.3, r.random() ** .6 * .26 * s, (.4 + r.random() * .34) * s; px, pz = x + math.sin(a) * b, z + math.cos(a) * b; R.tube([(x, y + .25 * s, z), (px, y + q, pz)], .005, 'plastic', '#3f6a35', n=4, caps=False)
        R.lathe([(0, 0), (.042 * s, .015), (.05 * s, .04), (.02, .06), (0, .05)], px, y + q, pz, 'velvet', ('#f3efe6', '#e8dcd0', '#d98a94', '#f3efe6')[int(r.integers(4))], 6)
        if i % 3 == 0: R.box(px, y + q - .1, pz, .09, .004, .05, 'plastic', '#3a6a34', yaw=a, bevel=0, tilt=.5)
def lantern(R, x, z, y):   # a brass ring of milk glass on a long chain
    R.tube([(x, TOP + RV - .05, z), (x, y + .55, z)], .012, 'brass', BRONZE, n=5, caps=False); R.lathe([(.05, .5), (.09, .55), (.03, .62)], x, y, z, *GOLD, 12); a = np.linspace(0, 2 * PI, 25); R.tube([(x + .52 * math.sin(t), y, z + .52 * math.cos(t)) for t in a], .022, 'brass', GILT, n=6, caps=False)
    for i in range(6):
        t = i * PI / 3; px, pz = x + .52 * math.sin(t), z + .52 * math.cos(t); R.tube([(px, y, pz), (x, y + .52, z)], .007, 'brass', GILT, n=4, caps=False); R.lathe([(.03, 0), (.04, .02), (.03, .04)], px, y, pz, *GOLD, 8); R.lathe([(.035, .03), (.075, .08), (.085, .13), (.06, .19), (0, .22)], px, y, pz, 'paint', '#ffe6bd', 10, glow=3.2)
    R.spot((x, y + .1, z), (0, -1, 0), 7.5, '#ffdca8', 88, .9, r=.3); R.spot((x, y + .3, z), (0, 1, 0), 2.6, '#ffdca8', 88, .9, r=.3); R.spot((x, y + .1, z), (0, -1, 0), 2.6, '#ffc987', 88, .9, r=.3, group='B')
def make():
    R = Room('church', at=(1163.75, 4443.8, 1.636), props=['garage'], h=AH, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-AW + .05, .05, .1]), np.array([AW - .05, TOP + RV - .4, 26.2])); R.probe = (0, 2.4, 10.5)
    # ---- floor: pale and dark marble, a red aisle down the middle
    R.poly([(-AW, -.3), (AW, -.3), (AW, Z1 + .4), (-AW, Z1 + .4)], 0, 'marble', '#cfc6b2'); [R.quad((s * 4.05, .004, 20.4), (s * 4.05 + .22, .004, 20.4), (s * 4.05 + .22, .004, 2.2), (s * 4.05, .004, 2.2), 'marble', '#7a3f34') for s in (-1, 1)]
    [R.quad((x - .16, .004, z + .16 * 0), (x, .004, z + .16), (x + .16, .004, z), (x, .004, z - .16), 'marble', '#3c3a38') for s in (-1, 1) for x in (s * 5.6, s * 6.5, s * 7.4) for z in np.arange(1.1, 21.4, .9)]
    R.box(0, 0, 10.9, 1.35, .008, 19.6, 'velvet', '#7c2328', bevel=0, skip='b'); [R.box(s * .62, .008, 10.9, .05, .002, 19.6, 'velvet', '#c79a4a', bevel=0, skip='b') for s in (-1, 1)]
    R.solid(0, -.3, 13, 18, .3, 28, 0, 'stone'); R.solid(0, 9, 13, 18, .3, 28, 0, 'stone')
    # ---- the outer walls: a dado of brown marble, windows between flat pilasters
    kw = dict(h=AH, dado=(1.25, 'marble', '#8a6a52', '#cbb58c'), skirt=(.2, '#4a3a30'))
    R.wall((AW, 0), (-AW, 0), *W, h=TOP + .2, dado=kw['dado'], skirt=kw['skirt'], holes=[(AW - .95, AW + .95, 0, 2.75)]); R.wall((-AW, 0), (-AW, Z1), *W, **kw); R.wall((AW, Z1), (AW, 0), *W, **kw)
    for s in (-1, 1): R.wall(*(((-AW, Z1), (-NW, Z1)) if s < 0 else ((NW, Z1), (AW, Z1))), *W, **kw)
    n = 40; a = np.linspace(0, PI, n + 1)   # the front wall over the loft, under the vault
    sheet(R, [np.stack([np.cos(a) * RV, np.full_like(a, TOP), 0 * a], -1), np.stack([np.cos(a) * RV, TOP + np.sin(a) * RV, 0 * a], -1)], (0, 0, 1.), 'plaster', CR)
    for i, z in enumerate((ZS[0] + ZS[1]) / 2 + np.arange(5) * BAY):
        for s in (-1, 1):
            k = i * 2 + (s > 0); q = -s * PI / 2; X = s * AW; y0, y1, w = 1.75, 5.1, 1.32; im = glasswin(k)
            with R.part(f'day{k}', (X - s * .02, 3.4, z), kind='thing'): headed(R, im, X - s * .02, y0, y1, z, w, q, 1.25, f'g{k}')
            headed(R, 'x', X - s * .012, y0, y1, z, w, q, 0, f'g{k}').tint = np.array((.16, .17, .24)); archring(R, X, y1 - w / 2, z, q, w / 2, .16, .09, 'marble', '#d8ccb0', foot=y1 - w / 2 - y0); R.box(X - s * .07, y0 - .14, z, .2, .14, w + .5, 'marble', '#d8ccb0', bevel=.02)
            R.window((X - s * .03, y0, z - s * w / 2), (X - s * .03, y0, z + s * w / 2), (X - s * .03, y1 - .2, z + s * w / 2), (X - s * .03, y1 - .2, z - s * w / 2), (3, 6), .34)
    # stations: small framed reliefs, a number under each
    for s in (-1, 1):
        for j, z in enumerate(ZS): pilaster(R, s * AW, z, -s * PI / 2, AH - .02, .62, .1, '#d9cba8')
    # ---- the arcades
    T = .62; r0 = BAY / 2 - .42
    for s in (-1, 1):
        for z in ZS: 
            if 0 < ZS.index(z) < 5: column(R, s * NW, z, SP, .3, 'marble', '#80564a')
            else: R.box(s * NW, 0, z + (-.3 if z == ZS[0] else .3), T, SP, .95, 'marble', '#cdb995', bevel=.02, solid='stone'); R.box(s * NW, SP - .3, z + (-.3 if z == ZS[0] else .3), T + .16, .3, 1.1, *GOLD, bevel=.03)
        for b in range(5):
            z = (ZS[b] + ZS[b + 1]) / 2; t = np.linspace(0, PI, 17); zz = z - np.cos(t) * r0; yy = SP + np.sin(t) * r0
            for side, top in ((-1, TOP), (1, AH)):
                x = s * (NW + side * T / 2); nn = (s * side, 0, 0.); sheet(R, [np.stack([0 * t + x, yy, zz], -1), np.stack([0 * t + x, 0 * t + top, zz], -1)], nn, 'plaster', CR)
                for u in (-1, 1): z0, z1 = sorted((z + u * r0, z + u * BAY / 2)); sheet(R, [[(x, SP, z0), (x, SP, z1)], [(x, top, z0), (x, top, z1)]], nn, 'plaster', CR)
                with R.frame(x, SP, z, s * side * PI / 2): archring(R, 0, 0, 0, 0, r0, .2, .05, 'marble', '#dccfae')
            sheet(R, [np.stack([0 * t + s * (NW - T / 2), yy, zz], -1), np.stack([0 * t + s * (NW + T / 2), yy, zz], -1)], np.stack([np.stack([0 * t, -np.sin(t), np.cos(t)], -1)] * 2), 'plaster', '#d8b980')
        for zc, zd in ((0, ZS[0]), (ZS[5], Z1)): 
            for side, top in ((-1, TOP), (1, AH)): x = s * (NW + side * T / 2); sheet(R, [[(x, 0, zc), (x, 0, zd)], [(x, top, zc), (x, top, zd)]], (s * side, 0, 0.), 'plaster', CR) if zd - zc > .01 else None
        x = s * (NW - T / 2); R.box(x - s * .06, 6.0, Z1 / 2, .14, .12, Z1, *GOLD, bevel=.02, skip='ns'); R.box(x - s * .02, 6.12, Z1 / 2, .05, .85, Z1, 'plaster', '#3f5d6b', bevel=0, skip='ns'); R.box(x - s * .1, TOP - .55, Z1 / 2, .24, .28, Z1, 'plaster', '#efe5cc', bevel=.04, skip='ns'); R.box(x - s * .14, TOP - .27, Z1 / 2, .34, .12, Z1, *GOLD, bevel=.03, skip='ns')
        for b in range(18): R.box(x - s * .05, 6.46, .8 + b * 1.18, .03, .2, .2, *GOLD, bevel=.012)
        R.poly([(s * NW, 0), (s * AW, 0), (s * AW, Z1), (s * NW, Z1)][::s], AH, 'plaster', '#d7dccd', up=False); [R.box(s * (NW + AW) / 2, AH - .16, z, AW - NW, .16, .3, 'plaster', CR, bevel=.02, skip='tew') for z in ZS]
        for i, z in enumerate((ZS[0] + ZS[1]) / 2 + np.arange(5) * BAY): pendant(R, s * 6.55, AH, z, 1.5, .16, '#c8a050', 2.4 if i % 2 == 0 else 1.6, shape='bell')
    # ---- the vault: ribs of gold and cream, between them the evening sky with its stars
    RI = NW - T / 2; a = np.linspace(0, PI, 25); arc = lambda rr, z: np.stack([np.cos(a) * rr, TOP + np.sin(a) * rr * 1.0, 0 * a + z], -1); nn = np.stack([-np.cos(a), -np.sin(a), 0 * a], -1)
    r = np.random.default_rng(4); im, d = pic(900, 400, '#2c4a78'); g = np.linspace(0, 1, 400)[:, None, None]; g = np.abs(g * 2 - 1); im = Image.fromarray((np.array([44, 72, 118]) * (1 - g) + np.array([116, 140, 158]) * g).repeat(900, 1).clip(0, 255).astype(np.uint8).reshape(400, 900, 3)); d = ImageDraw.Draw(im)
    for i in range(9):
        for j in range(4): cx, cy, q = 50 + i * 100, 50 + j * 100 + (50 if i % 2 else 0), 13; cy %= 400; d.polygon([(cx + (q if k % 2 == 0 else q * .38) * math.sin(k * PI / 5 * 1), cy - (q if k % 2 == 0 else q * .38) * math.cos(k * PI / 5)) for k in range(10)], fill='#e9c568')
    R.prints['sky'] = (im, (900, 400)); zz = [0.0] + ZS + [Z1]
    for z0, z1 in zip(zz, zz[1:]):
        if z1 - z0 < .5: P = [arc(RI, z0), arc(RI, z1)]; sheet(R, P, np.stack([nn, nn]), 'plaster', CR); continue
        P = np.array([arc(RI, z0 + .16), arc(RI, z1 - .16)]); uv = np.stack([np.broadcast_to(a / PI, (2, 25)), np.array([[0.] * 25, [1.] * 25])], -1); sheet(R, P, np.stack([nn, nn]), 'paper', None, uv=uv, print_='sky')
    for z in zz: z = min(max(z, .17), Z1 - .17); sheet(R, [arc(RI - .1, z - .2), arc(RI - .1, z + .2)], np.stack([nn, nn]), 'plaster', '#efe5cc'); [(sheet(R, [arc(RI - .1, z + u * .2), arc(RI, z + u * .2)], (0, 0, float(u)), 'plaster', '#e2d5b4'), sheet(R, [arc(RI - .115, z + u * .15 - .02), arc(RI - .115, z + u * .15 + .02)], np.stack([nn, nn]), *GOLD)) for u in (-1, 1)]
    [lantern(R, 0, z, 5.4) for z in (6.4, 11.7, 17.0)]
    # ---- the chancel: three steps, a great arch, the apse with its half dome
    CZ = 22.3; CRD = 3.7; Y = .45
    [R.box(0, i * .15, 20.55 + i * .32 + 2.4, 2 * (NW - T / 2) - .02, .15, 4.8, 'marble', '#e2dac6', bevel=.012, skip='bs') for i in range(3)]; [R.solid(0, i * .15, 20.55 + i * .32 + 2.9, 2 * NW, .15, 5.8, 0, 'stone') for i in range(3)]
    b = np.linspace(0, PI, 29); sheet(R, [np.stack([np.cos(b) * CRD, 5.6 + np.sin(b) * CRD, 0 * b + Z1], -1), np.stack([np.cos(b) * (RI), TOP + np.sin(b) * RI, 0 * b + Z1], -1)], (0, 0, -1.), 'plaster', CR); [sheet(R, [[(s * CRD, 0, Z1), (s * RI, 0, Z1)], [(s * CRD, 5.6, Z1), (s * RI, TOP, Z1)]], (0, 0, -1.), 'plaster', CR) for s in (-1, 1)]
    archring(R, 0, 5.6, Z1, PI, CRD - .02, .34, .1, *GOLD, n=28, foot=5.2); archring(R, 0, 5.6, Z1 - .02, PI, CRD + .32, .2, .06, 'marble', '#8f4a3c', n=28, foot=5.2)
    R.lathe([(CRD, 0), (CRD, 1.6)], 0, .3, Z1, 'marble', '#7d5a48', 28, arc=(-PI / 2, PI / 2), inside=True); R.lathe([(CRD, 1.9), (CRD, 5.6)], 0, 0, Z1, 'plaster', '#b9c4b4', 28, arc=(-PI / 2, PI / 2), inside=True); R.lathe([(CRD - .001, 1.86), (CRD - .07, 1.88), (CRD - .07, 1.98), (CRD, 2.0)], 0, 0, Z1, *GOLD, 28, arc=(-PI / 2, PI / 2), inside=True); R.lathe([(CRD, 5.3), (CRD - .12, 5.36), (CRD - .16, 5.55), (CRD, 5.6)], 0, 0, Z1, *GOLD, 28, arc=(-PI / 2, PI / 2), inside=True)
    t = np.linspace(0, PI / 2, 12); R.lathe([(CRD * math.cos(q), 5.6 + CRD * math.sin(q)) for q in t], 0, 0, Z1, 'plaster', '#2f4f7c', 28, arc=(-PI / 2, PI / 2), inside=True)
    for i in range(13):   # rays of gold in the dome
        q = -PI / 2 + PI * (i + .5) / 13; e = t[1:-1]; cc = CRD - .015; ha = .035; f = lambda o: np.stack([np.sin(q + o * (1 - e / (PI / 2)) ) * np.cos(e) * cc, 5.6 + np.sin(e) * cc, Z1 + np.cos(q + o * (1 - e / (PI / 2))) * np.cos(e) * cc], -1); P = [f(-ha), f(ha)]; sheet(R, P, -np.stack([(p_ - (0, 5.6, Z1)) / cc for p_ in P]), *GOLD)
    R.poly([(-CRD, Z1 - .1), (CRD, Z1 - .1), (CRD, Z1 + CRD), (-CRD, Z1 + CRD)], Y, 'marble', '#c9bda6')
    for s in (-1, 1): R.solid(s * (CRD + .7), 0, Z1 + .4, 1.6, 5, .8, 0, 'stone'); R.solid(s * 3.0, 0, Z1 + 2.6, 1.5, 5, 1.5, s * .7, 'stone'); R.solid(s * 3.76, 0, Z1 + 1.37, .6, 5, 2, -s * .35, 'stone')
    R.solid(0, 0, Z1 + CRD + .1, 5, 5, .5, 0, 'stone')
    # the high altar: marble, a tabernacle, six tall candles, a plain gilt cross
    az = Z1 + 2.35; R.box(0, Y, az, 2.6, .95, .8, 'marble', '#ece6d8', bevel=.02, solid='stone'); R.box(0, Y + .95, az - .02, 2.9, .09, .95, 'marble', '#f4efe4', bevel=.02); [R.box(x, Y + .14, az - .41, .62, .66, .03, 'marble', '#8f4a3c', bevel=.012) for x in (-.82, 0, .82)]; [R.lathe([(.07, 0), (.05, .06), (.045, .75), (.075, .82)], x, Y + .06, az - .44, *GOLD, 10) for x in (-1.24, -.41, .41, 1.24)]
    R.box(0, Y + 1.04, az + .3, 2.7, .26, .3, 'marble', '#ece6d8', bevel=.015); R.box(0, Y + 1.04, az + .22, .6, .8, .42, 'marble', '#f4efe4', bevel=.02); R.box(0, Y + 1.12, az + .005, .36, .56, .02, *GOLD, bevel=.01); archring(R, 0, Y + 1.84, az, PI, .22, .08, .06, *GOLD)
    R.box(0, Y + 1.84, az + .22, .7, .06, .5, *GOLD, bevel=.015); R.box(0, Y + 1.9, az + .25, .07, 1.25, .05, *GOLD, bevel=.012); R.box(0, Y + 2.62, az + .25, .72, .07, .05, *GOLD, bevel=.012); R.lathe([(0, 0), (.16, 0), (.12, .06), (.05, .1)], 0, Y + 1.9, az + .25, *GOLD, 14)
    for x in (-1.2, -.85, -.5, .5, .85, 1.2): h = .42 + .1 * (1.2 - abs(x)); R.lathe([(.075, 0), (.06, .03), (.02, .06), (.028, h * .5), (.018, h * .55), (.05, h), (0, h)], x, Y + 1.3, az + .3, *GOLD, 10); candle(R, x, Y + 1.3 + h, az + .3, .42)
    R.quad((1.0, Y + .8, az - .492), (-1.0, Y + .8, az - .492), (-1.0, Y + 1.042, az - .492), (1.0, Y + 1.042, az - .492), 'quilt', '#fbf7ee'); flowers(R, -1.75, Y, az - .1, 3, 34, 1.5); flowers(R, 1.75, Y, az - .1, 5, 34, 1.5)
    for x in (-1.6, 1.6): R.spot((x, 6.6, Z1 - .6), (-x * .18, -.75, .62), 9, '#ffe2b0', 40, .7, r=.08); R.spot((x, 6.6, Z1 - .6), (-x * .18, -.75, .62), 2.2, '#ffcf90', 40, .7, r=.08, group='B')
    R.spot((0, 5.2, Z1 + .3), (0, .55, .8), 4.5, '#ffe2b0', 70, .8, r=.2)
    R.tube([(1.9, 8.2, Z1 + 1.2), (1.9, 3.3, Z1 + 1.2)], .006, 'brass', BRONZE, n=4, caps=False); R.lathe([(0, 0), (.05, .03), (.09, .1), (.07, .16)], 1.9, 3.0, Z1 + 1.2, *GOLD, 12); R.lathe([(.06, .14), (.075, .2), (.06, .28), (0, .28)], 1.9, 3.0, Z1 + 1.2, 'paint', '#ff4a34', 10, glow=2.5)
    # the rail, a reading desk, a chair for the priest
    for s in (-1, 1):
        R.box(s * 2.55, .72, 20.3, 3.2, .09, .24, 'marble', '#f0eadc', bevel=.02); R.box(s * 2.55, 0, 20.3, 3.2, .1, .24, 'marble', '#d8cdb6', bevel=.012); [R.lathe([(.07, .1), (.045, .16), (.075, .34), (.04, .56), (.07, .72)], s * (1.1 + i * .29), 0, 20.3, 'marble', '#e8dfcc', 9) for i in range(11)]; R.solid(s * 2.55, 0, 20.3, 3.2, .82, .26, 0, 'stone', cover=True)
    with R.frame(-2.7, Y, 21.5, PI + .25): R.box(0, 0, 0, .52, 1.02, .4, 'oak', '#6b4423', bevel=.012, solid='wood'); R.box(0, 1.02, -.02, .6, .05, .5, 'oak', '#7d5230', bevel=.012, tilt=-.32); R.box(0, .2, .21, .3, .6, .012, *GOLD, bevel=.01); R.box(0, 1.1, 0, .42, .04, .32, 'paper', '#efe7d2', bevel=.008, tilt=-.32)
    # ---- pews
    for i in range(12):
        for s in (-1, 1): pew(R, s * 2.45, 5.0 + i * 1.02, 2.95, i * 2 + (s > 0))
    # ---- the organ over the door
    OY = 3.75; R.box(0, OY - .32, 1.45, 2 * (NW - T / 2), .32, 2.9, 'oak', '#6b4423', bevel=.02); R.box(0, OY, 2.86, 2 * (NW - T / 2), .85, .08, 'oak', '#7a4e2a', bevel=.012); R.box(0, OY + .85, 2.86, 2 * (NW - T / 2), .07, .2, 'oak', '#5e3a1e', bevel=.02); [R.box(x, OY + .12, 2.91, .62, .6, .025, 'oak', '#8a5c34', bevel=.012) for x in np.arange(-3.9, 4, .78)]
    for x0, n_, h0, h1 in ((-2.7, 9, 3.2, 2.2), (0, 11, 2.0, 3.3), (2.7, 9, 2.2, 3.2)):
        R.box(x0, OY, .75, n_ * .19 + .25, .9, .8, 'oak', '#6b4423', bevel=.02)
        for i in range(n_):
            u = i / (n_ - 1); h = h0 + (h1 - h0) * (u if x0 else 1 - abs(u * 2 - 1)); px = x0 + (i - (n_ - 1) / 2) * .19; R.lathe([(.02, 0), (.075, .28), (.08, .3), (.08, h), (.066, h)], px, OY + .9, 1.0 + .12 * math.sin(u * PI), 'brass', '#e6d9b0', 10); R.box(px, OY + 1.22, 1.085 + .12 * math.sin(u * PI), .07, .05, .01, 'iron', '#1a1712', bevel=0)
    [R.lathe([(.13, 0), (.1, .1), (.09, .3), (.09, OY - .72), (.15, OY - .4)], s * 2.6, 0, 2.7, 'oak', '#5e3a1e', 12, ) for s in (-1, 1)]; [R.solid(s * 2.6, 0, 2.7, .24, 3.4, .24, 0, 'wood') for s in (-1, 1)]; [R.spot((x, OY + .95, 2.7), (0, .35, -.93), 5.5, '#ffe2b4', 62, .8, r=.12) for x in (-2.7, 0, 2.7)]; [R.spot((x, OY + .95, 2.7), (0, .35, -.93), 1.2, '#ffcf90', 62, .8, r=.12, group='B') for x in (-2.7, 0, 2.7)]; [downlight(R, x, OY - .32, 1.4, 3.2, '#ffe0b0', angle=62) for x in (-2.8, 0, 2.8)]
    # ---- the doors, a stoup, the notices
    door(R, 'out', 0, -.05, 0, 1.86, 2.7, 'panel', '#5a3620', 'oak', side=1, lock='Out to Baxter Street'); frame(R, 0, 0, 0, 1.9, 2.75, .16, '#7a4e2a', 'oak'); R.box(0, 0, -.2, 2.4, 3, .05, 'oak', '#3a2414', bevel=0, skip='b'); exitsign(R, 0, 3.05, .03, 0)
    R.lathe([(.2, 0), (.2, .06), (.08, .14), (.07, .72), (.24, .86), (.26, .98), (.22, .98), (.05, .92)], 1.75, 0, .6, 'marble', '#e8dfcc', 18); R.solid(1.75, 0, .6, .4, .95, .4, 0, 'stone')
    im = sign(420, 560, '#f3ecd8', [('THIS WEEK', 'Oswald', '#7c2328', .1, .09), ('Bingo moved to Tuesday', 'PlayfairDisplay', '#2a2018', .26, .07), ('Tuesday moved to Hall B', 'PlayfairDisplay', '#2a2018', .37, .07), ('LOST: one umbrella, black', 'Oswald', '#2a2018', .55, .06), ('FOUND: eleven umbrellas, black', 'Oswald', '#2a2018', .65, .06), ('Please don’t feed the organist', 'PlayfairDisplay', '#7c2328', .84, .06)], border='#8a6a3a'); wallpic(R, im, -2.2, 1.7, .02, .62, .83, 0)
    im = sign(420, 560, '#e9e2cd', [('THE FEAST', 'Oswald', '#2f4a3c', .14, .13), ('eleven days in September', 'PlayfairDisplay', '#2a2018', .32, .07), ('sausage, peppers', 'PlayfairDisplay', '#2a2018', .5, .07), ('and a brass band', 'PlayfairDisplay', '#2a2018', .6, .07), ('Volunteers: bring earplugs', 'Oswald', '#7c2328', .82, .06)], border='#2f4a3c'); wallpic(R, im, -3.0, 1.7, .02, .62, .83, 0)
    # ---- candles for a wish, in the left aisle by the last column: four steps of red and blue glass
    r = np.random.default_rng(8)
    with R.frame(7.55, 0, 18.4, -PI / 2):
        R.box(0, 0, -.1, 1.9, .5, .75, 'iron', '#2a2622', bevel=.012)
        for j in range(4):
            y, z = .55 + j * .16, .22 - j * .2; R.box(0, y, z, 1.86, .025, .19, 'iron', '#3a342c', bevel=.004); [R.box(s * .92, 0, z, .025, y, .03, 'iron', '#2a2622', bevel=0) for s in (-1, 1)]
            for i in range(12):
                x = -.83 + i * .151; on = r.random() < .72; c = '#c8261c' if (i + j) % 4 else '#2a55b0'; R.lathe([(.026, 0), (.036, .015), (.04, .085), (.034, .085)], x, y + .025, z, 'plastic', c, 7, glow=1.5 if on else 0)
                if on: R.lathe([(0, 0), (.008, .012), (.004, .035), (0, .042)], x, y + .085, z, 'paint', '#ffd48a', 5, glow=9)
        R.solid(0, 0, -.1, 1.95, 1.1, .8, 0, 'metal', cover=True)
        for g, e in (('A', 2.0), ('B', 2.4)): R.spot((0, 1.45, .1), (0, -.4, .9), e, '#ff9a4a', 88, .9, r=.4, group=g); R.spot((0, 1.2, .1), (0, .5, -.8), e * .8, '#ff9a4a', 88, .9, r=.4, group=g)
        R.box(.72, 0, .62, .24, .95, .22, 'iron', '#3a342c', bevel=.01); R.box(.72, .95, .62, .1, .006, .012, 'iron', '#0a0908', bevel=0); im = sign(200, 120, '#2a2622', [('CANDLES $2', 'Oswald', '#e8c878', .36, .3), ('wishes extra', 'PlayfairDisplay', '#cfc6b2', .74, .2)]); R.decal(im, (.62, .62, .732), (.82, .62, .732), (.82, .74, .732), (.62, .74, .732))
    # ---- a confessional in the other aisle
    with R.frame(-7.75, 0, 12.0, PI / 2):
        R.box(0, 0, -.1, 2.5, .12, 1.2, 'oak', '#5e3a1e', bevel=.012); R.box(0, .12, -.62, 2.4, 2.3, .06, 'oak', '#6b4423', bevel=.006); [R.box(x, .12, -.1, .08, 2.3, 1.05, 'oak', '#6b4423', bevel=.012) for x in (-1.2, -.42, .42, 1.2)]; R.box(0, 2.42, -.1, 2.7, .22, 1.3, 'oak', '#5e3a1e', bevel=.04); R.box(0, 2.64, -.1, 1.0, .3, 1.0, 'oak', '#6b4423', bevel=.05)
        for x in (-.81, .81): P = np.array([[(x - .36 + k * .06, y, .3 + .025 * (k % 2)) for k in range(13)] for y in (.16, 2.4)]); sheet(R, P, (0, 0, 1.), 'velvet', '#6a1f24')
        R.box(0, .12, .36, .76, 1.05, .05, 'oak', '#7a4e2a', bevel=.012); R.box(0, .3, .39, .5, .7, .02, 'oak', '#8a5c34', bevel=.01); P = np.array([[(-.36 + k * .06, y, .3 + .02 * (k % 2)) for k in range(13)] for y in (1.17, 2.4)]); sheet(R, P, (0, 0, 1.), 'velvet', '#5a2f6a'); R.box(0, 2.48, .56, .16, .05, .02, *GOLD, bevel=.004); R.lathe([(0, 0), (.022, .01), (.018, .04), (0, .05)], 0, 2.53, .56, 'paint', '#7cff9a', 8, glow=3); R.solid(0, 0, -.1, 2.5, 2.6, 1.2, 0, 'wood', cover=True)
    # the font at the back on the left, a side altar at the end of each aisle
    R.lathe([(.42, 0), (.42, .1), (.2, .2), (.17, .7), (.46, .9), (.5, 1.08), (.44, 1.08), (.1, .98)], -6.6, 0, 1.7, 'marble', '#e2d6be', 8); R.solid(-6.6, 0, 1.7, .8, 1.08, .8, 0, 'stone', cover=True); R.lathe([(.46, 1.08), (.3, 1.2), (.06, 1.34), (.05, 1.45), (0, 1.47)], -6.6, 0, 1.7, *GOLD, 8)
    for s in (-1, 1):
        x = s * 6.6; R.box(x, 0, Z1 - .4, 1.9, 1.0, .7, 'marble', '#e2d6be', bevel=.02, solid='stone'); R.box(x, 1.0, Z1 - .42, 2.1, .08, .8, 'marble', '#f0eadc', bevel=.02); archring(R, x, 3.6, Z1, PI, .78, .2, .12, *GOLD, foot=2.45); im = glasswin(20 + (s > 0)); headed(R, im, x, 1.15, 4.38, Z1 - .012, 1.56, PI, .35, f'sa{s}'); flowers(R, x - .7, 1.08, Z1 - .45, 11 + s, 16, .8); flowers(R, x + .7, 1.08, Z1 - .45, 14 + s, 16, .8); [candle(R, x + q, 1.08, Z1 - .5, .3) for q in (-.35, .35)]; R.spot((x, AH - .1, Z1 - 1.9), (0, -.75, .55), 4.2, '#ffe2b0', 46, .7, r=.06); R.spot((x, 1.7, Z1 - .8), (0, .2, .9), .7, '#ffb060', 88, .9, r=.2, group='B')
    footdirt(R, (-AW, 0), (-AW, Z1)); footdirt(R, (AW, Z1), (AW, 0)); [outlet(R, s * (AW - .005), .4, 8.6, -s * PI / 2) for s in (-1, 1)]
    for n_, x, z, q in (('door', 0, 1.2, 0), ('candles', 6.45, 18.4, PI / 2), ('pew', .62, 9.6, 0), ('front', 0, 19.2, 0), ('confess', -6.5, 12.0, -PI / 2), ('sit0', 2.6, 6.49, 0), ('sit1', -1.8, 8.53, 0), ('sit2', -3.0, 11.59, 0), ('sit3', 1.9, 13.63, 0), ('priest', -1.1, 20.0, PI), ('notice', -2.6, 1.0, PI)): R.point(n_, x, .0 if n_ != 'priest' else 0, z, q)
    return R
