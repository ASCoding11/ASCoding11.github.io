"""The Oculus (2016), after the real one: a hall like the inside of a white bird. You come in at the street on a balcony at the end, stairs go down along the walls to a marble floor, shops stand
behind slanting white posts on two storeys, and over them the ribs lean in from both sides to a strip of sky. js/rooms/oculus.js. The origin is the middle of the floor; z: + is toward the far end (west),
x: + is left walking in. w(z): how far the wall is from the middle. Group A: the lights under the galleries and in the shops, group B: what burns all night. Daylight: strips of glass between the ribs."""
from kit import *; from stuff import *; from grand import *
from rooms.church import sheet
from rooms.clockhotel import palm
PI = math.pi; H = 53.0; Y1 = 5.4; Y2 = 10.4; ZB = 37.0; ZS = 23.5; NR = 63; NP = 37; WH, WH2, WH3 = '#fafbfa', '#eef1f0', '#c3c9c9'; GLASS = '#dfeceb'
def w(z): return 15.4 * max(0.0, 1 - (z / H) ** 2) ** .55 + .7
def spine(z): return 31.5 + 7.5 * (1 - (z / H) ** 2)
def rib(z): W = w(z); S = spine(z); return [(W + 1.2, Y1 + .1), (W + 1.7, Y2), (W + 1.35, Y2 + (S - Y2) * .28), (W * .86 + .9, Y2 + (S - Y2) * .55), (W * .52 + 1.1, Y2 + (S - Y2) * .82), (1.75, S)]
def bend(P, n):   # a smooth line through the points
    P = np.asarray(P, float); m = len(P); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(m - 1):
        a, b, c, d = Q[i:i + 4]
        for t in np.linspace(0, 1, n + 1)[:-1]: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o.append(P[-1]); return np.array(o)
def blade(R, C, z, s, hw, dep, tint=WH):   # a flat rib in the plane of z: C its inner edge (x, y); three faces, the back never seen
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], -1); mid = np.array([0, 14.0]); N *= np.sign(((mid - C) * N).sum(1))[:, None]; d = np.asarray(dep, float); B = C - N * (d[:, None] if d.ndim else d); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]) / 2
    v = lambda P, zz: np.column_stack([s * P[:, 0], P[:, 1], np.full(len(P), zz)]); nn = np.column_stack([s * N[:, 0], N[:, 1], 0 * N[:, 0]])
    def f(a, b, no, wd):
        G = np.stack([a, b], 1); k = len(a) // 2; c = np.cross(G[k, 1] - G[k, 0], G[k + 1, 0] - G[k, 0]); no = np.broadcast_to(no[:, None] if no.ndim == 2 else no, G.shape); U = np.stack([np.broadcast_to([0, wd], (len(a), 2)), np.stack([L, L], 1)], -1)
        if np.dot(c, no[k, 0]) < 0: G, U = G[:, ::-1], U[:, ::-1]
        R.grid(G, no, U, 'paint', tint)
    f(v(C, z - hw), v(C, z + hw), nn, .1); f(v(C, z + hw), v(B, z + hw), np.array([0, 0, 1.]), .4); f(v(B, z - hw), v(C, z - hw), np.array([0, 0, -1.]), .4)
def face(R, P, to, surf='paint', tint=WH2, **k):   # four corners, turned so that they look toward the place to
    P = [np.asarray(q, float) for q in P]; n = np.cross(P[1] - P[0], P[3] - P[0]); m = sum(P) / 4; P = P if np.dot(n, np.asarray(to, float) - m) > 0 else [P[1], P[0], P[3], P[2]]; return R.quad(*P, surf, tint, **k)
def both(R, P, surf='paint', tint=WH):   # a thin panel, seen from either side
    n = np.cross(np.subtract(P[1], P[0]), np.subtract(P[3], P[0])); n = n / np.linalg.norm(n) * .03; [face(R, [np.add(q, n * e) for q in P], sum(np.asarray(q, float) for q in P) / 4 + n * e * 50, surf, tint) for e in (-1, 1)]
def strip(R, f0, f1, zs, n0, surf, tint, uvk=.25, flip=False, **k):   # a band that follows the wall: f0(z), f1(z) -> (x, y, z) from the lower to the upper edge, for both sides
    for s in (-1, 1):
        G = np.array([[(s * f(z)[0], f(z)[1], z) for z in zs] for f in (f0, f1)], float); N = np.broadcast_to(np.array([-s * n0[0], n0[1], 0.]), G.shape); U = np.array([[(z * uvk, i * np.linalg.norm(np.subtract(f1(z), f0(z))) * uvk) for z in zs] for i in (0, 1)], float); c = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0])
        if np.dot(c, N[0, 0]) < 0: G, U = G[:, ::-1], U[:, ::-1]
        R.grid(G, N, U, surf, tint, **k)
# ------------------------------------------------------------------ pictures: the insides of shops of our own, seen through their glass
SHOPS = [('MERIDIAN TIME', '#17242e', '#f0dcae'), ('SOLE HARBOR', '#f2f2ee', '#22303a'), ('PAPER BOAT BOOKS', '#7a2c24', '#f6ead0'), ('LITTLE THAW', '#cfe6ea', '#1c3a4a'), ('NORTH PIER SOAP', '#e9e2d2', '#3c5a48'), ('TWO SPOONS', '#e8b23c', '#2c2018'), ('GLASS & ELM', '#26261f', '#d8c68c'), ('THE LAMP ROOM', '#f4efe2', '#a4521e')]
def inside(k, wd=300, ht=190):
    r = np.random.default_rng(70 + k); s = 2; W_, H_ = wd * s, ht * s; im = Image.new('RGB', (W_, H_), ('#efe3cb', '#f1ede4', '#d9b88e', '#dfeef0', '#e6e0cf', '#f0d8a4', '#8f7c5c', '#f2dfba')[k]); d = ImageDraw.Draw(im); hz = H_ * .46; x0, x1, y0, y1 = W_ * .16, W_ * .84, H_ * .2, H_ * .72; sh = lambda c, q: tuple(int(min(255, int(c[i:i + 2], 16) * q)) for i in (1, 3, 5)); base = '#%02x%02x%02x' % im.getpixel((2, 2)); wood_ = ('#6d4a2a', '#c9c4ba', '#5a3820', '#e8eef0', '#7a9078', '#a8642c', '#3a3024', '#b98a52')[k]
    d.polygon([(0, 0), (W_, 0), (x1, y0), (x0, y0)], fill=sh(base, 1.04)); d.polygon([(0, H_), (W_, H_), (x1, y1), (x0, y1)], fill=sh(wood_, .72)); d.polygon([(0, 0), (x0, y0), (x0, y1), (0, H_)], fill=sh(base, .8)); d.polygon([(W_, 0), (x1, y0), (x1, y1), (W_, H_)], fill=sh(base, .84)); d.rectangle([x0, y0, x1, y1], fill=sh(base, .92))
    for i in range(5): t = (i + .5) / 5; [d.ellipse([W_ / 2 + (q - 1.5) * W_ * (.3 - .16 * t) - 9 + 5 * t, y0 * t * .9, W_ / 2 + (q - 1.5) * W_ * (.3 - .16 * t) + 9 - 5 * t, y0 * t * .9 + 9 - 5 * t], fill='#ffffff') for q in range(4)]
    P = ['#22303a', '#a43a2c', '#d8a23c', '#3f6a58', '#e9e4d8', '#7c8c98', '#c87848', '#30406a']
    kind = ('case', 'wall', 'shelf', 'cafe', 'shelf', 'cafe', 'case', 'globe')[k]
    if kind == 'shelf':
        for j in range(4):   # shelves on the back wall, and going away on both sides
            y = y0 + (y1 - y0) * (.2 + j * .2); d.rectangle([x0 + 14, y, x1 - 14, y + 4], fill=sh(wood_, .8)); x = x0 + 18
            while x < x1 - 30: ww = 6 + r.random() * 14; hh = (y1 - y0) * (.07 + .08 * r.random()); d.rectangle([x, y - hh, x + ww, y], fill=sh(P[int(r.integers(8))], .7 + .4 * r.random())); x += ww + 2 + r.random() * 6
            for sx in (0, 1):
                X = lambda t: (x0 * t) if not sx else W_ - (W_ - x1) * t; Yb = lambda t: (H_ * (.18 + j * .2)) * (1 - t) + y * t; d.line([(X(0), Yb(0)), (X(1), Yb(1))], fill=sh(wood_, .7), width=6)
                for t in np.arange(.05, .95, .11): hh = (30 + 16 * r.random()) * (1 - .5 * t); d.polygon([(X(t), Yb(t) - hh), (X(t + .07), Yb(t + .07) - hh * .96), (X(t + .07), Yb(t + .07)), (X(t), Yb(t))], fill=sh(P[int(r.integers(8))], .75))
    elif kind == 'wall':   # one thing on each small shelf, a lit panel
        d.rectangle([x0 + 20, y0 + 12, x0 + (x1 - x0) * .42, y1 - 30], fill='#ffffff'); d.ellipse([x0 + 50, y0 + 40, x0 + (x1 - x0) * .36, y1 - 70], fill='#22303a')
        for j in range(4):
            for i in range(6): x = x0 + (x1 - x0) * (.48 + i * .085); y = y0 + (y1 - y0) * (.2 + j * .2); d.rectangle([x, y, x + 24, y + 3], fill=sh(base, .7)); d.polygon([(x + 2, y), (x + 3, y - 9), (x + 9, y - 10), (x + 13, y - 5), (x + 22, y - 3), (x + 22, y)], fill=P[int(r.integers(8))])
    elif kind == 'cafe':   # a long counter, boards over it, stools
        d.rectangle([x0, y1 - (y1 - y0) * .36, x1, y1], fill=wood_); d.rectangle([x0, y1 - (y1 - y0) * .40, x1, y1 - (y1 - y0) * .36], fill='#f4f0e6'); [d.rectangle([x0 + 16 + i * 78, y0 + 14, x0 + 82 + i * 78, y0 + 58], fill='#22282a') for i in range(5)]; [d.line([(x0 + 24 + i * 78, y0 + 22 + j * 8), (x0 + 50 + (i * 31 + j * 17) % 26 + i * 78, y0 + 22 + j * 8)], fill='#e9e4d8', width=2) for i in range(5) for j in range(4)]; [d.ellipse([x0 + 30 + i * 60, y0 + 70, x0 + 48 + i * 60, y0 + 88], fill='#fff4d0') for i in range(7)]
        for i in range(12): x = x0 + 20 + i * 33; d.rectangle([x, y1 - (y1 - y0) * .40 - 8 - 14 * r.random(), x + 12, y1 - (y1 - y0) * .40], fill=P[int(r.integers(8))])
    elif kind == 'globe':   # lamps of every size
        for i in range(34): x, y, e = x0 * .5 + r.random() * (W_ - x0), H_ * (.12 + .42 * r.random()), 5 + 15 * r.random(); d.line([(x, 0), (x, y)], fill='#5a4a34', width=1); d.ellipse([x - e, y - e, x + e, y + e], fill=('#fff2cc', '#ffd890', '#ffffff')[i % 3])
    else:   # niches with a light in each
        for j in range(2):
            for i in range(6): x = x0 + 18 + i * (x1 - x0 - 30) / 6; y = y0 + 16 + j * (y1 - y0) * .42; ww = (x1 - x0) / 6 - 16; d.rectangle([x, y, x + ww, y + (y1 - y0) * .32], fill='#fff0cc'); d.ellipse([x + ww * .3, y + 14, x + ww * .7, y + 14 + ww * .4], outline='#8a6a2c', width=5, fill='#f8f8f4')
    for cx, cy, q in ((.34, .80, 1.0), (.66, .80, 1.0), (.5, .92, 1.35)):   # tables with things on them
        a = W_ * .11 * q; b = H_ * .035 * q; X, Y = W_ * cx, H_ * cy; d.polygon([(X - a, Y), (X - a * .8, Y - b * 2), (X + a * .8, Y - b * 2), (X + a, Y)], fill=sh(wood_, 1.1)); d.rectangle([X - a, Y, X + a, Y + b * 3], fill=sh(wood_, .75)); [d.rectangle([X + e * a * .25 - 7 * q, Y - b - (10 + 16 * r.random()) * q, X + e * a * .25 + 6 * q, Y - b], fill=P[int(r.integers(8))]) for e in range(-3, 4)]
    return im.filter(ImageFilter.GaussianBlur(1.2)).resize((wd, ht), Image.LANCZOS)
def name(k): n, b, f = SHOPS[k]; return sign(420, 56, b, [(n, 'PlayfairDisplay' if k % 2 == 0 else 'Oswald', f, .5, .62)])
def poster(k):
    r = np.random.default_rng(k); C = [('#e8b23c', '#1c3a4a', 'SLOW TRAINS', 'since 1909'), ('#1c3a4a', '#f0dcae', 'LOOK UP', 'it is free'), ('#a43a2c', '#f6ead0', 'SOUP', 'level one')][k % 3]; im = sign(300, 460, C[0], [(C[2], 'Oswald', C[1], .82, .12), (C[3], 'Oswald', C[1], .92, .055)]); d = ImageDraw.Draw(im)
    if k % 3 == 0: [d.rectangle([40, 90 + i * 44, 260 - i * 14, 116 + i * 44], fill=C[1]) for i in range(5)]
    elif k % 3 == 1: [d.line([(150, 40), (20 + i * 26, 330)], fill=C[1], width=7) for i in range(11)]
    else: d.pieslice([50, 100, 250, 300], 0, 180, fill=C[1]); [d.arc([100 + i * 40, 70, 130 + i * 40, 180], 90, 270, fill=C[1], width=7) for i in range(3)]
    return im
def panes():   # glass between the ribs: bright, with its thin bars
    im = Image.new('RGB', (64, 256), '#eaf3f6'); d = ImageDraw.Draw(im); a = np.asarray(im).astype(float) * np.linspace(1.0, .9, 256)[:, None, None]; im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); [d.line([(0, y), (64, y)], fill='#a9b6ba', width=3) for y in range(8, 256, 32)]; return im
# ------------------------------------------------------------------ pieces
def post(R, s, z, a=.24):   # a slanting post from the floor to the gallery, thick at the top like a bone
    W = w(z); C = np.array([(W - 1.7, 0), (W - 1.25, 1.6), (W - .75, 3.4), (W - .1, Y1 - .15)]); blade(R, bend(C, 3), z, s, a, np.interp(np.linspace(0, 1, 10), [0, .5, 1], [.42, .5, 1.0])); R.solid(s * (W - 1.4), 0, z, .5, 3, .45, 0, 'stone')
def lines(z0, z1, n): return np.linspace(z0, z1, n)
def shop(R, s, z0, z1, k, floor):   # one front: glass, a name, what stands in its window
    za, zb = (z0, z1); xa, xb = s * (w(za) + (1.3 if not floor else 3.6)), s * (w(zb) + (1.3 if not floor else 3.6)); mx, mz = (xa + xb) / 2, (za + zb) / 2; L = math.hypot(xb - xa, zb - za); yaw = math.atan2(-(zb - za) * s, (xb - xa) * s)
    if math.cos(yaw - (-s * PI / 2)) < 0: yaw += PI
    h = 3.5 if not floor else 3.2
    with R.frame(mx, floor * Y1, mz, yaw):
        n = max(1, round(L / 4.6)); d = 1.5
        for i in range(n): x0, x1 = -L / 2 + i * L / n, -L / 2 + (i + 1) * L / n; R.decal(f'in{k}', (x0, .02, -d), (x1, .02, -d), (x1, h, -d), (x0, h, -d), glow=.85); R.F[-1].lamp = 'A' if k else 'B'
        R.quad((-L / 2, .01, 0), (L / 2, .01, 0), (L / 2, .01, -d), (-L / 2, .01, -d), 'oak', '#8a7458'); R.quad((-L / 2, h, -d), (L / 2, h, -d), (L / 2, h, 0), (-L / 2, h, 0), 'plaster', WH2); [R.box(x, 0, -d / 2, .1, h, d, 'paint', WH2, bevel=0, skip='tb') for x in (-L / 2 + .05, L / 2 - .05)]
        R.box(0, h, -.06, L, 1.45 if not floor else .85, .16, 'paint', WH, bevel=0, skip='ew'); R.box(0, 0, -.02, L, .12, .08, 'steel', '#9aa2a4', bevel=0, skip='ewb'); [R.box(-L / 2 + i * L / (n * 2), .12, -.02, .045, h - .12, .06, 'steel', '#b8bfc0', bevel=0, skip='tb') for i in range(n * 2 + 1)]
        R.decal(name(k), (-1.5, h + .2, .026), (1.5, h + .2, .026), (1.5, h + .56, .026), (-1.5, h + .56, .026), key=f'nm{k}', size=(280, 38)); R.lamp((-L / 2 + .2, h - .02, -.35), (L / 2 - .2, h - .02, -.35), (L / 2 - .2, h - .02, -.55), (-L / 2 + .2, h - .02, -.55), 5.5, '#ffe8c4')
        if not floor:
            R.glass((-L / 2, .12, 0), (L / 2, .12, 0), (L / 2, h, 0), (-L / 2, h, 0)); r = np.random.default_rng(k * 7 + int(z0) + 90); R.solid(0, 0, -.1, L, h, .2, 0, 'glass')
            for i in range(n * 2):   # stands in the window
                x = -L / 2 + (i + .5) * L / (n * 2); hh = .5 + .5 * r.random(); c = ('#22303a', '#a43a2c', '#d8a23c', '#3f6a58', '#e9e4d8')[int(r.integers(5))]; R.box(x, .02, -.75, .5, hh, .5, 'paint', '#f0eee8', bevel=.01, skip='b'); m = (i + k) % 3
                if m == 0: R.lathe([(0, 0), (.16, 0), (.2, .16), (.1, .34), (.07, .44), (.09, .46)], x, .02 + hh, -.75, 'ceramic' if 'ceramic' in SURF else 'paint', c, 10)
                elif m == 1: R.box(x - .06, .02 + hh, -.78, .2, .3, .14, 'leather', c, yaw=.3, bevel=.03); R.box(x + .14, .02 + hh, -.66, .14, .12, .12, 'paint', '#e9e4d8', bevel=.01)
                else: [R.box(x + (r.random() - .5) * .05, .02 + hh + q * .07, -.75, .3, .065, .22, 'paint', ('#22303a', '#a43a2c', '#d8a23c')[(q + i) % 3], yaw=(r.random() - .5) * .3, bevel=.004) for q in range(4)]
def gallery(R):   # the upper storey: its floor's edge, a glass rail
    zs = lines(-H + .4, H - .4, 57); zf = lines(-ZB, ZB, 41); f = lambda o, y: (lambda z: (w(z) + o, y)); strip(R, f(3.7, Y1), f(-.25, Y1), zf, (0, 1), 'marble', WH2); strip(R, f(-.25, Y1 - .5), f(-.25, Y1), zf, (1, 0), 'paint', WH); strip(R, f(1.4, Y1 - .5), f(-.25, Y1 - .5), zf, (0, -1), 'paint', WH)
    for s in (-1, 1):
        L = lines(-ZB, ZB, 38)
        for a, b in zip(L[:-1], L[1:]): p, q = (s * (w(a) - .15), a), (s * (w(b) - .15), b); R.glass((p[0], Y1 + .05, p[1]), (q[0], Y1 + .05, q[1]), (q[0], Y1 + 1.05, q[1]), (p[0], Y1 + 1.05, p[1]))
        R.tube([(s * (w(z) - .15), Y1 + 1.08, z) for z in L], .035, 'paint', '#f4f6f4', n=6, caps=False)
        for a, b in zip(lines(-ZB, ZB, 20)[:-1], lines(-ZB, ZB, 20)[1:]):   # to stand on, and to be stopped by
            m, k = (w(a) + w(b)) / 2, math.atan2(s * (w(b) - w(a)), b - a); d = math.hypot(w(b) - w(a), b - a)
            R.solid(s * (m + 1.72), Y1 - .4, (a + b) / 2, 3.95, .4, d + .3, k, 'stone'); R.solid(s * (m - .15), Y1 - .7, (a + b) / 2, .16, 1.75, d + .05, k, 'glass', cover=True)
    strip(R, f(3.7, Y1 + 4.0), f(3.7, Y2 + .6), zs, (1, 0), 'paint', WH2); strip(R, f(3.7, Y2 + .5), f(1.9, Y2 + .5), zs, (0, -1), 'paint', WH2)   # (the ceiling behind the ribs' feet)
def back(z): W = w(z); S = spine(z); return np.array([(W + 3.0, Y2 + .6), (W + 3.1, Y2 + (S - Y2) * .28), (W * .86 + 2.5, Y2 + (S - Y2) * .58), (W * .5 + 2.4, Y2 + (S - Y2) * .86), (1.9, S + .6)])   # where the glass is, behind the ribs
def shell(R):
    zs = np.linspace(-H + 1.1, H - 1.1, NR); st = zs[1] - zs[0]
    for i, z in enumerate(zs):
        C = bend(rib(z), 3); u = np.linspace(0, 1, len(C)); [blade(R, C, z, s, .15, np.interp(u, [0, .3, .8, 1], [.95, 1.75, 1.35, .8])) for s in (-1, 1)]; S = spine(z); R.box(0, S - .1, z, 3.6, .5, .2, 'paint', WH, bevel=0, skip='ewt')
    for s in (-1, 1):   # the two long edges of the strip of sky
        P = [(s * 1.75, spine(z) - .05, z) for z in np.linspace(-H + .5, H - .5, 25)]; R.tube(P, .3, 'paint', WH, n=6, caps=False)
    def glass(sun):
        for s in (-1, 1):
            for a, b in zip(zs[:-1], zs[1:]):
                A, B = back(a), back(b); G = np.array([[(s * P[j][0], P[j][1], z) for P, z in ((A, a), (B, b))] for j in range(len(A))]); N = np.broadcast_to((-s, -.3, 0.), G.shape); c = np.cross(G[1, 1] - G[1, 0], G[2, 0] - G[1, 0]); U = np.stack(np.meshgrid([0, 1], np.linspace(0, 1, len(A))), -1).astype(float)
                if c[0] * -s < 0: G, U = G[:, ::-1], U[:, ::-1]
                g = R.grid(G, N, U, 'paper', None, print_='pane', glow=.8 if sun else 0)
                if not sun: g.tint = np.array((.05, .07, .10))
        T = np.array([[(q * 1.7, spine(z) + .5, z) for z in np.linspace(-H + 1, H - 1, 25)] for q in (-1, 1)]); U = np.stack(np.meshgrid(np.linspace(0, 1, 25), [0, 1]), -1); c = np.cross(T[0, 1] - T[0, 0], T[1, 0] - T[0, 0])
        if c[1] > 0: T, U = T[:, ::-1], U[:, ::-1]
        g = R.grid(T, np.broadcast_to((0, -1., 0), T.shape), U, 'paper', None, print_='sky', glow=1.5 if sun else 0)
        if not sun: g.tint = np.array((.05, .07, .10))
    glass(False)
    for k in range(22):   # daylight: sheets of it between the glass and the ribs, and the strip above
        z0, z1 = -39.6 + k * 3.6, -36 + k * 3.6; m = (z0 + z1) / 2; Q = back(max(z0, z1, key=abs)) - (.08, .05); Q = Q[[0, 2, 3]]; S = min(spine(z0), spine(z1)); R.window((-1.3, S + .35, z0), (1.3, S + .35, z0), (1.3, S + .35, z1), (-1.3, S + .35, z1), (1, 2), 2.4)
        for a, b in zip(Q[:2], Q[1:]): R.window((a[0], a[1], z1), (a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (2, 5), 2.3); R.window((-a[0], a[1], z0), (-a[0], a[1], z1), (-b[0], b[1], z1), (-b[0], b[1], z0), (2, 5), 2.3)
    for e in (-1, 1):   # the two narrow ends
        z = e * (H - 1.15); C = bend(rib(z), 2); G = np.array([[(-x, y, z), (x, y, z)] for x, y in C]); U = np.stack(np.meshgrid([0, 1], np.linspace(0, 1, len(C))), -1).astype(float); 
        if e > 0: G, U = G[:, ::-1], U[:, ::-1]
        R.grid(G, np.broadcast_to((0, 0, -1. * e), G.shape), U, 'paper', None, print_='pane', glow=0).tint = np.array((.05, .07, .10)); R.G2.append((G - (0, 0, .03 * e), U, e)); [R.box(x, Y1, z - .1 * e, .1, float(np.interp(-x, -C[::-1, 0], C[::-1, 1])) - Y1 if False else 24, .3, 'paint', WH, bevel=0, skip='tb') for x in (-1.2, 0, 1.2)]
    with R.part('day', (0, 0, 0), kind='thing'):
        glass(True); [R.grid(G, np.broadcast_to((0, 0, -1. * e), G.shape), U, 'paper', None, print_='pane', glow=.8) for G, U, e in R.G2]
def balcony(R, e):   # e: -1 the way in, 1 the far end. A bow of a balcony at the street's height, stairs down both walls, a passage under it
    n = 11; t = np.linspace(-.7, .7, n); W = w(ZB) + .2; A = w(ZB); E = [(q * W, e * (ZB - 5.2 * (1 - q * q))) for q in t]; S1 = [(w(35.6) - 4, e * 35.6), (A - 4, e * ZB)]; flip = lambda L: [(-x, z) for x, z in L[::-1]]
    far = [(A + .3, e * ZB)] + [(w(z_) + .3, e * z_) for z_ in (41, 45, 49, H)]; P = E + S1 + far + flip(E[-1:] + S1 + far)[:-1]; R.poly(P, Y1, 'terrazzo', '#e4e7e4'); R.poly(P, Y1 - .7, 'paint', WH, up=False)
    X = np.array(E); G = np.array([[(x, y, z) for x, z in E] for y in (Y1 - .7, Y1 + .02)]); N = np.array([[(x * .25 / W, 0, -e * 1.0) for x, z in E]] * 2); c = np.cross(G[0, 6] - G[0, 5], G[1, 5] - G[0, 5]); U = np.stack(np.meshgrid(np.linspace(0, 6, n), [0, .3]), -1)
    if np.dot(c, (0, 0, -e)) < 0: G, N, U = G[:, ::-1], N[:, ::-1], U[:, ::-1]
    R.grid(G, N, U, 'paint', WH); G2 = G.copy(); G2[1, :, 1] = Y1 + 1.0; G2[0, :, 1] = Y1; [both(R, [G2[0, i], G2[0, i + 1], G2[1, i + 1], G2[1, i]]) for i in range(n - 1)]
    ways = [[(s * x, z) for x, z in L] for s in (-1, 1) for L in (E[-1:] + S1[:1], S1, [(A - 4, e * ZB), (A - 1.63, e * ZB)], [(A - 1.63, e * ZB), (A - .15, e * ZB)])]   # beside the stairs; the third is where one steps onto them: no rail
    for i, (a, b) in enumerate(ways):
        mouth = i % 4 == 2; m = np.array([(a[0] + b[0]) / 2, Y1, (a[1] + b[1]) / 2]); q = np.array([b[1] - a[1], 0, a[0] - b[0]]); q = q * np.sign(np.dot(q, m - (0, Y1, e * 45))); top = Y1 if mouth else Y1 + .02
        face(R, [(a[0], Y1 - .7, a[1]), (b[0], Y1 - .7, b[1]), (b[0], top, b[1]), (a[0], top, a[1])], m + q * 20, tint=WH)
        if not mouth: both(R, [(a[0], Y1, a[1]), (b[0], Y1, b[1]), (b[0], Y1 + 1.0, b[1]), (a[0], Y1 + 1.0, a[1])])
        if i % 4 == 3: R.tube([(a[0], Y1 + 1.04, a[1]), (b[0], Y1 + 1.04, b[1])], .05, 'paint', '#f4f6f4', n=6)
    for a, b in list(zip(E[:-1], E[1:])) + [q for i, q in enumerate(ways) if i % 4 != 2]: mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; R.solid(mx, Y1 - .7, mz, math.hypot(b[0] - a[0], b[1] - a[1]) + .1, 1.7, .22, math.atan2(-(b[1] - a[1]), b[0] - a[0]), 'stone', cover=True)
    R.tube([(x, Y1 + 1.04, z) for x, z in flip(S1) + E + S1], .05, 'paint', '#f4f6f4', n=6)
    bow = [(u, u + .4, W * math.sqrt(max(0, 1 - (ZB - u - .4) / 5.2))) for u in np.arange(31.8, 34, .4)]   # the floor under one's feet: the bow in slices, then between the stairs, then wall to wall
    for a, b, h in bow + [(34.2, 36, 7.75), (36, ZB + .05, 7.5)] + [(z, z + 3, w(z) + 1.5) for z in (37, 40, 43, 46, 49)]: R.solid(0, Y1 - .4, e * (a + b) / 2, 2 * h, .4, b - a, 0, 'stone')
    m = 27; r_ = Y1 / m; g = (ZB - ZS) / m
    for s in (-1, 1):   # stairs along the wall
        for i in range(m): z = ZB - (i + .5) * g; y = Y1 - (i + 1) * r_; x = w(z) - 2.75; R.box(s * x, 0 if i % 3 == 5 else max(0, y - .35), e * z, 2.1, r_ + min(y, .35), g + .02, 'marble', WH2 if i % 2 else '#d5dada', bevel=.01, skip='b'); R.solid(s * x, 0, e * z, 2.1, y + r_, g + .02, 0, 'stone')
        for o in (-1.12, 1.12): L = [(s * (w(z) - 2.75 + o), Y1 - (ZB - z) / g * r_, e * z) for z in np.linspace(ZB, ZS, 8)]; q = np.array([[(x, y - .45, z) for x, y, z in L], [(x, y + 1.0, z) for x, y, z in L]]); [both(R, [q[0, i], q[0, i + 1], q[1, i + 1], q[1, i]]) for i in range(7)]; R.tube([(x, y + 1.05, z) for x, y, z in L], .045, 'paint', '#f4f6f4', n=6); [R.solid((L[i][0] + L[i + 1][0]) / 2, max(0, L[i + 1][1]), (L[i][2] + L[i + 1][2]) / 2, .12, 1.3 + r_ * 4, abs(L[i + 1][2] - L[i][2]) + .05, 0, 'metal') for i in range(7)]
    # the end: glass doors to the street above, a passage below
    zd = 48.6; W = w(zd) + .4
    with R.frame(0, 0, e * zd, PI if e > 0 else 0):
        R.quad((-W - 1.4, Y1, 0), (W + 1.4, Y1, 0), (W + 1.4, Y1 + 4.4, 0), (-W - 1.4, Y1 + 4.4, 0), 'paint', WH2); [R.box(x, Y1, .08, .09, 3.0, .12, 'steel', '#aab2b4', bevel=.005, skip='bn') for x in (-2.2, -1.1, 0, 1.1, 2.2)]; R.box(0, Y1 + 3.0, .08, 4.6, .22, .14, 'steel', '#aab2b4', bevel=.005, skip='n'); R.decal(sign(256, 170, '#dfe9ea', []), (-2.16, Y1 + .02, .03), (2.16, Y1 + .02, .03), (2.16, Y1 + 3.0, .03), (-2.16, Y1 + 3.0, .03), key='street', size=(16, 12), glow=.35); [R.box(x + q * .1, Y1 + 1.0, .17, .03, .5, .04, 'steel', '#8a9294', bevel=.005) for x in (-1.1, 1.1) for q in (-1, 1)]; wallpic(R, sign(420, 56, WH2, [('CHURCH STREET' if e < 0 else 'GREENWICH STREET', 'Oswald', '#22303a', .5, .62)]), 0, Y1 + 3.6, .02, 3.6, .48, 0, key=f'st{e}', size=(280, 38)); R.solid(0, Y1, -.15, 2 * W + 2, 5, .3, 0, 'glass')
    zp = 42.0; W = w(zp) + 1.2
    with R.frame(0, 0, e * zp, PI if e > 0 else 0):
        R.quad((-W, 0, 0), (W, 0, 0), (W, Y1 - .7, 0), (-W, Y1 - .7, 0), 'tile' if 'tile' in SURF else 'paint', WH2); R.solid(0, 0, -.15, 2 * W, 4.6, .3, 0, 'stone'); [wallpic(R, poster(k), x, 1.9, .02, 1.5, 2.3, 0, key=f'po{k % 3}', size=(150, 230), glow=.25) for k, x in enumerate((-5.4, -3.4, 3.4, 5.4))]
        if e > 0: R.box(0, 0, .04, 3.4, 2.9, .1, 'paint', '#1a1e20', bevel=0, skip='nb'); [R.box(x, 0, .12, .12, 2.95, .2, 'steel', '#aab2b4', bevel=.01, skip='nb') for x in (-1.7, 0, 1.7)]; R.box(0, 2.95, .14, 3.7, .6, .24, 'paint', '#1c2226', bevel=.01, skip='n'); wallpic(R, sign(420, 66, '#1c2226', [('TRAINS · ALL LINES', 'Oswald', '#f4f4ee', .5, .62)]), 0, 3.25, .27, 3.4, .5, 0, key='tr', size=(300, 46), glow=.8)
        else: [R.box(x, 0, .06, 1.1, 2.3, .06, 'steel', '#b4bcbe', bevel=.005, skip='nb') for x in (-.57, .57)]; wallpic(R, sign(300, 60, WH2, [('STAFF ONLY', 'Oswald', '#22303a', .5, .5)]), 0, 2.6, .02, 1.3, .26, 0, key='sf', size=(180, 36))
    [R.lamp((x - .5, Y1 - .72, e * 38.9), (x + .5, Y1 - .72, e * 38.9), (x + .5, Y1 - .72, e * 39.5), (x - .5, Y1 - .72, e * 39.5), 9, '#fff0d8', 'B') if e > 0 else R.lamp((x - .5, Y1 - .72, -39.5), (x + .5, Y1 - .72, -39.5), (x + .5, Y1 - .72, -38.9), (x - .5, Y1 - .72, -38.9), 9, '#fff0d8', 'B') for x in (-6, -2, 2, 6)]; [R.spot((x, Y1 - .9, e * 39), (0, -1, 0), 5, '#fff0d8', 80, .6, .1, 'B') for x in (-5, 0, 5)]; [R.spot((x, Y1 + 5.0, e * 44), (0, -1, 0), 8, '#fff0d8', 75, .6, .1) for x in (-3, 3)]
def cart(R):   # coffee on the marble
    with R.frame(3.4, 0, -6.0, 0):
        for x, z, a, b in ((0, 1.1, 3.4, .6), (0, -1.1, 3.4, .6), (1.4, 0, .6, 1.6)): R.box(x, 0, z, a, 1.04, b, 'walnut', '#8a5c34', bevel=.012, skip='b'); R.box(x, 1.04, z, a + .1, .05, b + .1, 'marble', '#ece8de', bevel=.012); R.solid(x, 0, z, a, 1.1, b, 0, 'wood', cover=True)
        R.box(.9, 1.09, -1.1, .75, .5, .45, 'steel', '#c2c8c8', bevel=.03); R.box(.9, 1.59, -1.1, .6, .06, .36, 'steel', '#8a9294', bevel=.01); [R.lathe([(.035, 0), (.045, .11), (.05, .115), (0, .12)], .7 + i * .13, 1.65, -1.05, 'paint', '#f2efe6', 8) for i in range(4)]; R.lathe([(.12, 0), (.14, .3), (.1, .42), (0, .45)], .1, 1.09, -1.1, 'steel', '#b0b8b8', 12)
        R.box(-.9, 1.09, 1.1, 1.1, .34, .4, 'walnut', '#6a4424', bevel=.01); [R.lathe([(0, 0), (.06, .01), (.075, .05), (.05, .085), (0, .1)], -1.3 + i * .2, 1.43, 1.02 + .14 * (i % 2), 'leather', '#c08a4c', 8) for i in range(5)]; R.box(1.1, 1.09, 1.1, .3, .2, .3, 'paint', '#22262a', bevel=.02)
        [R.tube([(x, 1.05, z), (x, 2.55, z)], .03, 'paint', '#f4f6f4', n=6) for x in (-1.6, 1.6) for z in (-1.3, 1.3)]; R.box(0, 2.55, 0, 3.6, .4, 3.0, 'paint', '#f4f4f0', bevel=.03); im = sign(400, 56, '#f4f4f0', [('GOOD ENOUGH COFFEE · $6', 'PlayfairDisplay', '#6a3a1c', .5, .6)]); [wallpic(R, im, 0, 2.75, q * 1.5, 2.6, .34, 0 if q > 0 else PI, key='cf', size=(260, 36)) for q in (-1, 1)]; R.lamp((-1.2, 2.54, -.2), (1.2, 2.54, -.2), (1.2, 2.54, .2), (-1.2, 2.54, .2), 7, '#ffe6be')
def benches(R):
    for x, z, a in ((-4.5, 9, .3), (4.8, 13, -.2), (-5.4, -13, -.25), (4.0, -18.5, .35)):
        with R.frame(x, 0, z, a): R.box(0, 0, 0, 2.6, .34, .8, 'marble', '#e2e6e4', bevel=.06, skip='b'); R.box(0, .34, 0, 2.7, .09, .9, 'walnut', '#a87a48', bevel=.03); R.solid(0, 0, 0, 2.7, .45, .9, 0, 'stone', cover=True)
    for i, (x, z) in enumerate(((-7.0, 3), (7.2, 3.5), (-6.8, -8), (0, 16.5))): R.lathe([(.42, 0), (.55, .5), (.6, .62), (.52, .64), (.5, .55), (0, .55)], x, 0, z, 'paint', '#f2f3f1', 16); tree(R, x, z, i); R.solid(x, 0, z, 1.0, 1.0, 1.0, 0, 'stone', cover=True)
def tree(R, x, z, seed):   # a small olive: a crooked stem and a loose round head of leaves
    r = np.random.default_rng(seed + 40); top = np.array([x + .1, 2.3, z - .06]); R.tube([(x, .5, z), (x - .06, 1.1, z + .04), (x + .05, 1.7, z), tuple(top)], [.05, .042, .035, .02], 'oak', '#5a4a38', n=6); [R.tube([(x + .02, 1.5 + .2 * i, z), tuple(top + (r.random(3) - .5) * (.9, .5, .9))], .012, 'oak', '#5a4a38', n=4, caps=False) for i in range(4)]
    for i in range(420):
        d = r.normal(size=3); d /= np.linalg.norm(d); c = top + d * (.52, .5, .52) * (.55 + .5 * r.random()); a = r.normal(size=3); a /= np.linalg.norm(a); b = np.cross(a, d); b /= np.linalg.norm(b) + 1e-6; a, b = a * .075, b * .02; face(R, [c - a - b * .3, c + b * -1, c + a, c + b], c + d, 'plastic', ('#5d7a4c', '#74905e', '#46643c', '#8a9c74')[i % 4])
def cases(R):   # the watch shop's own counters stand out on the floor before it
    for i, (x, z) in enumerate(((9.6, 3.4), (9.6, 6.4))):
        with R.frame(x, 0, z, -PI / 2):
            R.box(0, 0, 0, 1.5, .84, .62, 'walnut', '#2c343a', bevel=.012, skip='b'); R.box(0, .84, 0, 1.46, .03, .58, 'velvet', '#1f3c48', bevel=0); R.solid(0, 0, 0, 1.5, .86, .62, 0, 'wood', cover=True); [R.box(a, .87, b, .02, .3, .02, 'brass', GILT, bevel=0) for a in (-.74, .74) for b in (-.3, .3)]; R.spot((0, 2.4, .2), (0, -1, 0), 3, '#fff0d8', 34, .5, .05, 'B')
            with R.part(f'case.w{i}', (0, .87, 0), kind='break'): R.glass((-.74, .87, .3), (.74, .87, .3), (.74, 1.17, .3), (-.74, 1.17, .3)); R.glass((-.74, 1.17, .3), (.74, 1.17, .3), (.74, 1.17, -.3), (-.74, 1.17, -.3)); R.glass((.74, .87, -.3), (-.74, .87, -.3), (-.74, 1.17, -.3), (.74, 1.17, -.3)); R.solid(0, .87, 0, 1.48, .3, .6, 0, 'glass')
            with R.part(f'case.w{i}.loot', (0, .87, 0), kind='thing'):
                for k in range(7): x_ = -.6 + k * .2; R.lathe([(.035, 0), (.045, .05), (.04, .09), (0, .1)], x_, .87, .02, 'velvet', '#e9e2d2', 8); R.tube([(x_ + .048 * math.sin(t), .93 + .012 * math.cos(2 * t), .02 + .048 * math.cos(t)) for t in np.linspace(0, 2 * PI, 11)], .009, 'brass' if k % 3 else 'steel', GILT if k % 3 else '#d4dada', n=4, caps=False); R.lathe([(.022, 0), (.024, .008), (0, .009)], x_, .955, .055, 'brass' if k % 3 else 'steel', GILT if k % 3 else '#e8eeee', 10)
        R.point(f'case.w{i}', x - 1.0, 0, z, PI / 2)
def make():
    axis = 0.164; bx, bz = 586.6, 5562.8; R = Room('oculus', at=(bx, bz, -PI / 2 - axis), props=['garage'], h=Y1, name=''); R.glassy = 40; R.sleek = 5; R.G2 = []; R.hole = dict(w=.02, h=.02); W0 = w(0) + 3.7
    R.inside = (np.array([-W0, .05, -H + 2]), np.array([W0, 38, H - 2])); R.probe = (0, 5.0, 0); R.roof = [(40, [(-W0 - 2, -H - 1), (W0 + 2, -H - 1), (W0 + 2, H + 1), (-W0 - 2, H + 1)])]
    for k in range(8): R.prints[f'in{k}'] = (inside(k), (230, 146))
    R.prints['pane'] = (panes(), (32, 200)); sk = Image.new('RGB', (128, 32), '#bfe0f4'); d = ImageDraw.Draw(sk); [d.ellipse([x, y, x + 30, y + 12], fill='#eaf5fb') for x, y in ((8, 4), (50, 16), (88, 6))]; R.prints['sky'] = (sk.filter(ImageFilter.GaussianBlur(4)), (128, 32))
    # the floor: pale marble (the picture has the slabs in it, so no joints of our own: they would cut across them)
    zs = np.linspace(-43, 43, 30); out = [(w(z) + 1.4, z) for z in zs]; R.poly(out + [(-x, z) for x, z in out[::-1]], 0, 'marble', '#f3f0ea'); R.solid(0, -.4, 0, 2 * W0, .4, 2 * H, 0, 'stone')
    [post(R, s, z) for s in (-1, 1) for z in np.linspace(-H + 1.1, H - 1.1, NP)[7:-7]]; gallery(R); shell(R)
    cuts = [(-36, -25), (-25, -12), (-12, 0), (0, 12), (12, 25), (25, 36)]
    for s in (-1, 1): [shop(R, s, a, b, (0 if s > 0 and i == 3 else 1 + (i * 3 + (s > 0) * 2) % 7), 0) for i, (a, b) in enumerate(cuts)]; [shop(R, s, a, b, 1 + (i * 5 + (s > 0) * 3 + 2) % 7, 1) for i, (a, b) in enumerate(cuts)]
    for s in (-1, 1):   # what closes the ends behind the last shops, and light along both storeys
        for e in (-1, 1):
            R.solid(s * (w(36) + 1.8), 0, e * 36.12, 4, Y1 - .05, .2, 0, 'stone'); R.solid(s * (w(36) + 2.46), Y1, e * 36.12, 2.68, 6, .2, 0, 'stone')
            [face(R, [(s * (w(36) + x), y, e * 36.02) for x, y in ((x0, y0), (3.8, y0), (3.8, y1), (x0, y1))], (0, 3, 0)) for x0, y0, y1 in ((-.2, 0, Y1 - .01), (1.12, Y1, Y2 + .6))]
            for a, b, y0, y1, o in ((36, 39, 0, Y1, .3), (39, 42.1, 0, Y1, .3), (36, 40, Y1, Y2 + .7, 1.12), (40, 44, Y1, Y2 + .7, 1.12), (44, 48.7, Y1, Y2 + .7, 1.12)): face(R, [(s * (w(a) + o), y0, e * a), (s * (w(b) + o), y0, e * b), (s * (w(b) + o), y1, e * b), (s * (w(a) + o), y1, e * a)], (0, 6, e * 30))
            for a, b in ((ZB, 40), (40, 44), (44, 48.7)): face(R, [(s * (w(a) + .1), Y1 + .01, e * a), (s * (w(a) + 1.42), Y1 + .01, e * a), (s * (w(b) + 1.42), Y1 + .01, e * b), (s * (w(b) + .1), Y1 + .01, e * b)], (0, 40, e * 42), 'terrazzo', '#e4e7e4')
            for a, b in ((36, 40), (40, 44), (44, 48.7)): R.solid(s * ((w(a) + w(b)) / 2 + 1.28), Y1, e * (a + b) / 2, .3, 6, math.hypot(b - a, w(b) - w(a)) + .1, math.atan2(s * (w(b) - w(a)), e * (b - a)), 'stone')
            R.solid(s * (w(39) + .5), 0, e * 39, .3, 5, 7, 0, 'stone')
        for z in np.arange(-33, 34, 5.5): R.spot((s * (w(z) - .2), Y1 - .6, z), (-s * .15, -1, 0), 6.5, '#ffe9c8', 78, .7, .1, 'A' if int(z) % 2 else 'B'); R.spot((s * (w(z) + 1.8), Y2 + .1, z), (0, -1, 0), 4.5, '#ffe9c8', 78, .7, .1); R.spot((s * (w(z) + .4), Y2 + .4, z), (-s * .25, 1, 0), 15, '#fff4e4', 48, .7, .1, 'B' if int(z) % 2 else 'A')
        for a, b in ((-36, -25), (-25, -12), (-12, 0), (0, 12), (12, 25), (25, 36)): L = math.hypot(b - a, w(b) - w(a)); R.solid(s * ((w(a) + w(b)) / 2 + 1.5), 0, (a + b) / 2, .3, 5, L, -s * math.atan2(w(b) - w(a), b - a) * -1, 'stone'); R.solid(s * ((w(a) + w(b)) / 2 + 3.8), Y1, (a + b) / 2, .3, Y2 - Y1, L, s * math.atan2(w(b) - w(a), b - a), 'stone')   # the shop fronts of both floors
    balcony(R, -1); balcony(R, 1); cart(R); benches(R); cases(R)
    for n_, x, y, z, q in (('front', 0, Y1, -47.2, 0), ('mouth', 0, Y1, -36.5, 0), ('west', 0, Y1, 47.2, PI), ('trains', 0, 0, 40.6, 0), ('look', 0, Y1, -33.4, 0), ('floor', 0, 0, -20, 0), ('middle', 0, 0, 0, 0), ('clerk', 11.4, 0, 4.9, -PI / 2), ('counter', 3.4, 0, -3.7, PI), ('barista', 3.4, 0, -6.0, 0), ('bench', -4.5, 0, 8.1, PI), ('end', 0, 0, 30, 0)): R.point(n_, x, y, z, q)
    return R
