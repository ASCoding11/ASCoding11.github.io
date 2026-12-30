"""The street floor of the Fulton Market building at the Seaport: a hall with a fish counter as long as a bus, shellfish on ice in the middle, fruit, flowers, a chowder bar and long tables to
eat it at. 'keep-it-running' (js/story/m07.js) finds its places here as seaport.<name>. The whole street side is drawn here, since the building's own is one dark sheet (js/rooms/seaport.js)."""
from kit import *; from stuff import *; from art import ovoid; from front import slab, namesign; from goods import fruitbox; from corner import till, tips, menu, cat
PI = math.pi; P = 55.43 / 17; W = 27.7; A, B = -4.5 * P + .12, 4.5 * P - .12; H = 4.55; C = 5.5; ZB = 15.0; ZE = 18.6; GREEN, INK, CREAM, TILE = '#24463a', '#15211c', '#efe6cf', '#e9ece6'
DOORS = (-2, 2); HALL = range(-4, 5)
def fish(R, x, y, z, yaw, L, col='#8fa0a8', belly='#dfe3e0', fat=.2, n=7):   # on its side, its head along +x
    with R.frame(x, y, z, yaw):
        q = [(-.40, .03), (-.28, .32), (-.05, .86), (.18, 1), (.34, .82), (.44, .5), (.5, .06)]; h = L * fat / 2; g = []; N = []
        for u, k in q: g.append([(u * L, .004 + h * .52 * k * (1 + math.cos(t)) * .5 + 0, h * k * math.sin(t)) for t in np.linspace(-PI * .5, PI * .5, n)]); N.append([(-.25 * (1 if u > .2 else -1) * 0, math.cos(t) + .15, math.sin(t)) for t in np.linspace(-PI * .5, PI * .5, n)])
        g, N = np.array(g), np.array(N); m = n // 2 + 1; uv = np.array([[[i * .1, j * .05] for j in range(n)] for i in range(len(q))]); g, N, uv = g[:, ::-1], N[:, ::-1], uv[:, ::-1]   # (its back is the half towards +z)
        R.grid(g[:, :m].transpose(1, 0, 2), N[:, :m].transpose(1, 0, 2), uv[:, :m].transpose(1, 0, 2), 'plastic', col, two=True); R.grid(g[:, m - 1:].transpose(1, 0, 2), N[:, m - 1:].transpose(1, 0, 2), uv[:, m - 1:].transpose(1, 0, 2), 'plastic', belly, two=True)
        t = h * 1.05; R.quad((-.52 * L, .012, -t), (-.52 * L, .012, t), (-.38 * L, .014, h * .12), (-.38 * L, .014, -h * .12), 'plastic', col, two=True); R.quad((-.12 * L, .012, h * .8), (.1 * L, .012, h * .92), (.0, .01, h * 1.45), (-.12 * L, .01, h * 1.3), 'plastic', col, two=True)
        R.lathe([(L * .013, 0), (0, L * .005)], .4 * L, .004 + h * .52 * .62, h * .1, 'plastic', '#111417', 6)
def ice(R, x, z, w, d, y0, y1, yaw=0, seed=1, step=.075):   # a bed of crushed ice, y0 at its front (+z), y1 at the back
    r = np.random.default_rng(seed); nx, nz = max(3, int(w / step)), max(3, int(d / step)); X, Z = np.linspace(-w / 2, w / 2, nx), np.linspace(d / 2, -d / 2, nz); h = r.random((nz, nx)) * .045
    with R.frame(x, 0, z, yaw):
        G = np.array([[(a, y0 + (y1 - y0) * j / (nz - 1) + (h[j, i] if 0 < i < nx - 1 and 0 < j < nz - 1 else -.02), b) for i, a in enumerate(X)] for j, b in enumerate(Z)]); du, dv = np.gradient(G, axis=1), np.gradient(G, axis=0); N = np.cross(du, dv); N[N[..., 1] < 0] *= -1
        R.grid(G, N, np.array([[(a / .4, b / .4) for a in X] for b in Z]), 'plaster', '#bccdd8')
def stock(R, w, y0, y1, d, kinds, seed):   # rows of fish on a bed of ice (in its frame), with their little cards
    r = np.random.default_rng(seed); x = -w / 2 + .1
    for k, (name, price, col, belly, L, fat, s) in enumerate(kinds):
        ww = w / len(kinds); cx = -w / 2 + ww * (k + .5); n = int((ww - .1) / s)
        for i in range(n):
            for j in range(max(1, int(d / (L * .92)))):
                v = d / 2 - L * .52 - j * L * .92; t = (d / 2 - v) / d; fish(R, cx + (i - (n - 1) / 2) * s, y0 + (y1 - y0) * t + .035 + .012 * r.random(), v, PI / 2 + (r.random() - .5) * .22, L * (.94 + .1 * r.random()), col, belly, fat, 5)
        card(R, name, price, cx, y0 + .02, d / 2 - .03)
def card(R, name, price, x, y, z, w=.24, h=.15):
    im, d = pic(200, 124, '#fbf7ea'); d.rectangle([3, 3, 196, 120], outline='#1f4f8f', width=4); text(d, (100, 36), name, fit(d, name, 'PermanentMarker', 170, 38), '#1c2a3a'); text(d, (100, 86), price, fit(d, price, 'Anton', 150, 46), '#b8241d')
    with R.frame(x, y, z): R.decal(im, (-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, h, -.05), (-w / 2, h, -.05), size=(96, 60)); R.quad((w / 2, 0, -.003), (-w / 2, 0, -.003), (-w / 2, h, -.053), (w / 2, h, -.053), 'paper', '#f0ead8')
FISH = [('RED SNAPPER', '14.99', '#b8483a', '#e9b7a4', .46, .34, .19), ('MACKEREL', '6.50', '#3d6474', '#dfe6e4', .36, .21, .12), ('SEA BASS', '12.99', '#4c5558', '#c9cdc6', .5, .3, .2), ('PORGY', '5.99', '#a9a7a0', '#e9e4da', .3, .46, .17), ('BLUEFISH', '7.99', '#58727e', '#d7dedc', .56, .24, .18), ('WHITING', '4.99', '#9c9688', '#ece8de', .34, .19, .11)]
def facade(R):
    for i in range(-8, 9):
        x = i * P; a, b = x - P / 2 + .19, x + P / 2 - .19; hall = i in HALL; dr = i in DOORS
        if hall:
            if dr:
                for s in (-1, 1): door(R, ('gate' if i < 0 else 'far') + ('' if s < 0 else '2'), x + s * (b - a) / 4, .16, PI, (b - a) / 2 - .05, 2.6, 'street', GREEN, 'paint', side=s, swing=1.5 * -s)
                R.box(x, 2.6, .16, b - a, .1, .1, 'paint', GREEN, bevel=.004); lo = 2.7
            else: R.box(x, 0, .16, b - a, .62, .16, 'paint', GREEN, bevel=.01); R.box(x, .1, .07, b - a - .3, .42, .03, 'out:paint', '#2d5646', bevel=.008); R.box(x, 0, .075, b - a, .62, .02, 'out:paint', GREEN, bevel=0); lo = .62
            for k in range(4): u = a + (b - a) * k / 3; R.box(u, lo, .16, .05, 3.62 - lo, .07, 'paint', GREEN, bevel=.004); R.box(u, lo, .118, .05, 3.62 - lo, .012, 'out:paint', GREEN, bevel=0)
            for y in (lo, 2.7, 3.57): R.box(x, y, .16, b - a, .05, .07, 'paint', GREEN, bevel=.004); R.box(x, y, .118, b - a, .05, .012, 'out:paint', GREEN, bevel=0)
            R.glass((b, lo, .16), (a, lo, .16), (a, 3.62, .16), (b, 3.62, .16)); R.window((a, lo, .03), (b, lo, .03), (b, 3.62, .03), (a, 3.62, .03), bars=(3, 2))
            if not dr: R.solid(x, 0, .16, b - a, 3.62, .1, 0, 'glass', see=True, kind='glass')
        else:   # a stall that is shut: a rolling shutter with a picture somebody painted
            R.box(x, 0, .13, b - a, 3.62, .05, 'out:rollerdoor', ('#3f6d5e', '#35586b', '#7a4a3a', '#5e6a52')[i % 4], bevel=0); R.box(x, 0, .1, b - a, .08, .08, 'out:steel', '#6f7674', bevel=.004); R.box(x, 3.27, .08, b - a, .35, .16, 'out:paint', INK, bevel=.01)
            s = ('OYSTERS', 'ICE', 'FRESH EELS', 'TWINE & NET')[(i + 8) % 4]; im = namesign(s, 900, 150, '#15211c', CREAM, 'AlfaSlabOne', .7); w = 2.3; h = w / 6; f = R.decal(im, (x + w / 2, 3.27, -.006), (x - w / 2, 3.27, -.006), (x - w / 2, 3.27 + h * .9, -.006), (x + w / 2, 3.27 + h * .9, -.006), size=(230, 38), key='shut' + s); f.out = True
    for i in range(18):
        x = (i - 8.5) * P; R.box(x, 0, .02, .38, .5, .26, 'out:granite', '#7e7c76', bevel=.012); R.box(x, .5, .04, .34, 3.14, .2, 'out:paint', GREEN, bevel=.012); R.box(x, 3.42, .02, .42, .2, .28, 'out:paint', '#31604f', bevel=.012); R.box(x, .9, -.066, .16, 2.3, .012, 'out:paint', '#31604f', bevel=.004)
        if -5 < i - 8.5 < 5: R.box(x, 0, .26, .34, 3.64, .14, 'paint', GREEN, bevel=.01); R.solid(x, 0, .18, .36, 4, .3, 0, 'metal')
    R.box(0, 3.64, .05, 2 * W, .9, .22, 'out:paint', GREEN, bevel=.01); R.solid(0, 3.64, .1, 2 * W, .94, .3, 0, 'metal')
    for s in (-1, 1): R.solid(s * (W + 4.5 * P) / 2, 0, .14, W - 4.5 * P, 4, .24, 0, 'metal')
    im = namesign('FISH  ·  OYSTERS  ·  CHOWDER  ·  FRUIT  ·  FLOWERS', 2600, 110, GREEN, '#f2d58a', 'AlfaSlabOne', .8); w = 11.6; h = w * 110 / 2600; f = R.decal(im, (w / 2, 3.7, -.064), (-w / 2, 3.7, -.064), (-w / 2, 3.7 + h, -.064), (w / 2, 3.7 + h, -.064), size=(1000, 42), glow=.35); f.out = True
def crate(R, x, z, yaw, h=.3, w=.62, d=.42, y=0, t='#a5814f'):   # slats and corner posts
    with R.frame(x, y, z, yaw):
        for i in range(3): q = h * (i + .1) / 3; [R.box(0, q, s * d / 2, w, h * .26, .012, 'oldplanks', t, bevel=0) for s in (-1, 1)]; [R.box(s * w / 2, q, 0, .012, h * .26, d, 'oldplanks', t, bevel=0) for s in (-1, 1)]
        R.box(0, .01, 0, w - .02, .012, d - .02, 'oldplanks', t, bevel=0); [R.box(a * (w / 2 - .02), 0, b * (d / 2 - .02), .03, h, .03, 'oldplanks', '#8a6a3e', bevel=0) for a in (-1, 1) for b in (-1, 1)]
def scale(R, x, y, z):   # a hanging scale: a dial and a pan on three chains
    R.tube([(x, C - .02, z), (x, y + .34, z)], .008, 'steel', n=5)
    im, d = pic(160, 160, '#f4efe0'); d.ellipse([4, 4, 156, 156], outline='#1c1c1c', width=6); [d.line([80 + 60 * math.cos(t), 80 + 60 * math.sin(t), 80 + 70 * math.cos(t), 80 + 70 * math.sin(t)], fill='#1c1c1c', width=3) for t in np.linspace(0, 2 * PI, 21)]; d.line([80, 80, 112, 38], fill='#b8241d', width=6)
    for s, w in ((1, 0), (-1, PI)):
        with R.frame(x, y, z, w): R.tube([(0, .2, .0), (0, .2, .045)], .14, 'chrome', '#c9ccca', n=20); R.decal(im, (-.115, .085, .047), (.115, .085, .047), (.115, .315, .047), (-.115, .315, .047), size=(70, 70), key='dial')
    R.lathe([(0, .012), (.13, .02), (.19, .07), (.2, .07), (.135, .008), (0, 0)], x, y - .42, z, 'steel', '#b9bdbd', 18); [R.tube([(x, y + .06, z), (x + .19 * math.cos(t), y - .35, z + .19 * math.sin(t))], .004, 'steel', n=4) for t in (0, 2.1, 4.2)]
def lobster(R, x, y, z, yaw, c='#4a2c22'):
    with R.frame(x, y, z, yaw):
        R.tube([(-.12, .03, 0), (-.04, .04, 0), (.05, .042, 0), (.1, .03, 0)], [.018, .03, .036, .012], 'plastic', c, n=7); R.quad((-.18, .02, -.04), (-.18, .02, .04), (-.11, .03, .02), (-.11, .03, -.02), 'plastic', c, two=True)
        for s in (-1, 1): R.tube([(.06, .03, s * .03), (.13, .03, s * .075), (.2, .03, s * .055)], [.01, .013, .008], 'plastic', c, n=5); R.tube([(.16, .03, s * .075), (.24, .03, s * .05)], [.028, .008], 'plastic', c, n=6); R.box(.19, .025, s * .064, .03, .02, .05, 'plastic', '#2f63a8', bevel=0); [R.tube([(.05 - i * .035, .03, s * .03), (.05 - i * .04, .035, s * .085), (.04 - i * .045, .0, s * .11)], .004, 'plastic', c, n=3) for i in range(3)]
def oysters(R, x, y, z, w, d, seed, col='#8b8578', s=.05):
    r = np.random.default_rng(seed); nx, nz = int(w / (s * 1.95)), int(d / (s * 1.7))
    for i in range(nx):
        for j in range(nz):
            with R.frame(x + (i - (nx - 1) / 2) * s * 1.95 + r.random() * .012, y + r.random() * .012, z + (j - (nz - 1) / 2) * s * 1.7 + r.random() * .012, r.random() * 6): R.lathe([(s * .95, 0), (s * .7, s * .3), (0, s * .42)], 0, 0, 0, 'plaster', col if (i + j) % 3 else '#a59d8c', 5)
def bucket_(R, x, z, col, seed, y=0, n=9, leaf='#4a7a3c'):   # cut flowers in a pail
    r = np.random.default_rng(seed); R.lathe([(0, 0), (.09, 0), (.13, .27), (.138, .27), (.13, .25), (0, .22)], x, y, z, 'steel', '#a7adab', 12)
    for i in range(n):
        a, q = i * 2.4, .16 * math.sqrt((i + .5) / n); u, v = x + math.cos(a) * q, z + math.sin(a) * q; h = y + .5 + r.random() * .12; R.tube([(x + math.cos(a) * q * .5, y + .2, z + math.sin(a) * q * .5), (u, h, v)], .005, 'plastic', leaf, n=3, caps=False)
        R.lathe([(.012, 0), (.045, .025), (.038, .045), (0, .04)], u, h - .01, v, 'wool', col[i % len(col)], 7); R.quad((u, h - .16, v), (u + .06, h - .1, v + .02), (u + .1, h - .02, v + .03), (u + .03, h - .07, v), 'wool', leaf, two=True)
def lane(R):   # the long counter: marble front, ice, fish, glass; the wall of white tile behind it
    x0, x1, z = -12.2, 5.0, 11.55; m, L = (x0 + x1) / 2, x1 - x0
    R.box(m, 0, z + .05, L, .1, .95, 'paint', INK, bevel=0); R.box(m, .1, z, L, .66, 1.0, 'whitetiles', '#e6ebe6', bevel=.004); R.box(m, .76, z - .5, L + .04, .09, .08, 'paint', '#8d9896', bevel=.01); R.box(m, .1, z - .512, L, .1, .012, 'paint', '#1f5f7a', bevel=0); R.solid(m, 0, z, L, 1.0, 1.0, 0, 'stone', cover=True)
    n = 5; w = L / n
    for i in range(n):
        cx = x1 - w * (i + .5)
        with R.frame(cx, 0, z, PI):
            if i == 0: R.box(0, .76, 0, w - .06, .2, .94, 'steel', '#c1c6c5', bevel=.01); till(R, -1.25, .96, -.05, PI); tips(R, -.55, .96, .2); R.box(.95, .96, 0, .7, .03, .5, 'oak', '#d9b98a', bevel=.006); fish(R, .95, .99, 0, .15, .55, '#d98a6a', '#f0c9b0', .3)
            else:
                ice(R, 0, 0, w - .04, .92, .82, 1.0, seed=i); k = (i * 2) % 6; stock(R, w - .08, .84, 1.02, .9, [FISH[(k + q) % 6] for q in range(3)], i); R.box(0, .8, -.47, w, .3, .04, 'paint', '#8d9896', bevel=.004)
        if i: R.box(cx + w / 2, .8, z, .03, .28, .94, 'paint', '#8d9896', bevel=.004)
    # behind: a steel bench with fillets, sinks, knives on a strip, aprons
    R.box(m, 0, ZB - .36, L - .6, .86, .6, 'paint', '#7f8a88', bevel=.008); R.box(m, .86, ZB - .36, L - .5, .04, .68, 'paint', '#a9b2b0', bevel=.006); R.solid(m, 0, ZB - .36, L - .5, .9, .7, 0, 'metal', cover=True)
    for i in range(7): x = x0 + 1.2 + i * 2.3; R.box(x, .9, ZB - .36, .62, .03, .42, 'plastic', '#e9ece9', bevel=.006); c = ('#e2795a', '#ecd9cc', '#d9a79a')[i % 3]; [R.box(x - .18 + q * .13, .93, ZB - .36, .1, .035, .32, 'plastic', c, yaw=.08 * (q - 1), bevel=.014) for q in range(4)]
    for i in range(3): x = x0 + 2.4 + i * 5.2; R.box(x, 1.5, ZB - .02, 1.0, .05, .02, 'steel', '#7f8786', bevel=.003); [(R.box(x - .4 + k * .16, 1.36 - (k % 3) * .03, ZB - .04, .035, .2 + (k % 3) * .03, .003, 'chrome', bevel=0), R.box(x - .4 + k * .16, 1.55, ZB - .04, .026, .11, .018, 'plastic', '#1c1c1c', bevel=.003)) for k in range(6)]
    [scale(R, x, 2.05, z + .1) for x in (-9.0, -2.1, 3.3)]
    im = namesign('THE  LONG  COUNTER', 1800, 170, '#123a4c', CREAM, 'AlfaSlabOne', .74); wallpic(R, im, m + 1.2, 3.75, ZB, 6.6, .63, PI, off=.05, size=(720, 68), glow=.5); R.box(m + 1.2, 3.4, ZB - .02, 6.75, .7, .05, 'paint', INK, bevel=.008)
    menu(R, [(n_, p) for n_, p, *_ in FISH[:3]] + [('CLEANED FREE', 'SMILE')], -9.4, 2.55, ZB, PI, 2.0, 1.05, bg='#123a4c', col=CREAM, hot='#ffd76a', head='TODAY'); menu(R, [('LOBSTER', '18.00'), ('CLAMS, DOZEN', '9.00'), ('OYSTERS, EACH', '1.75'), ('OPENED FOR YOU', '.25')], 1.8, 2.55, ZB, PI, 2.0, 1.05, bg='#123a4c', col=CREAM, hot='#ffd76a', head='SHELLS')
    # a big one on a board, stuffed in 1961
    with R.frame(-4.2, 2.35, ZB - .04, 0), R.upright(): R.box(0, -.02, 0, 2.3, .03, .62, 'walnut', '#6b4a33', bevel=.01); fish(R, 0, .02, 0, 0, 1.95, '#3d5a78', '#cfd8da', .24, 9)
def island(R):   # shellfish: a bed of ice all round a stack of barrels, a tank with lobsters who have opinions
    w, d, z = 9.6, 2.5, 6.0; R.box(0, 0, z, w, .72, d, 'oldplanks', '#8a7450', bevel=.008); R.box(0, .72, z, w + .08, .1, d + .08, 'paint', '#8d9896', bevel=.012); [R.box(s * i * 1.6, .06, z + t * (d / 2 + .012), .07, .62, .03, 'paint', GREEN, bevel=.004) for s in (-1, 1) for i in range(4) for t in (-1, 1)]; R.solid(0, 0, z, w, .95, d, 0, 'wood', cover=True)
    for i, (s, yaw) in enumerate(((-1, PI), (1, 0))):
        ice(R, 0, z + s * .72, w - .1, 1.0, .8, .95, yaw, seed=30 + i, step=.095)
        for k, nm in enumerate((('OYSTERS', '1.75 EA'), ('CLAMS', '9.00 DZ'), ('MUSSELS', '4.99'), ('SHRIMP', '11.99')) if i else (('SCALLOPS', '16.99'), ('SHRIMP', '11.99'), ('CLAMS', '9.00 DZ'), ('OYSTERS', '1.75 EA'))):
            cx = -w / 2 + (k + .5) * w / 4; cx *= (1 if yaw == 0 else -1)
            with R.frame(cx, 0, z + s * .72, yaw):
                t, y = nm[0], .905
                if t == 'SHRIMP': r = np.random.default_rng(k + i * 9); [R.tube([(a + .03, y - (c * .14) + q * .02, c), (a, y + .012 - c * .14 + q * .02, c + .022), (a - .028, y - c * .14 + q * .02, c + .004)], [.004, .011, .008], 'plastic', '#e29a7c' if r.random() < .6 else '#d9805f', n=4) for q in range(1) for a, c in ((r.random() * 1.7 - .85, r.random() * .66 - .33) for _ in range(110))]
                else:
                    with R.frame(0, y, 0): 
                        for b_ in range(3): oysters(R, 0, -(b_ - 1) * .034 - .0, (b_ - 1) * .24, 1.8, .22, k * 7 + b_ + i, *{'OYSTERS': ('#8b8578', .055), 'CLAMS': ('#cbbd9f', .038), 'MUSSELS': ('#23283a', .042), 'SCALLOPS': ('#ead9c4', .042)}[t])
                card(R, *nm, .85, .84, .45)
    # the tank
    R.box(2.2, .82, z, 2.6, .12, .62, 'paint', INK, bevel=.01); R.box(2.2, .94, z, 2.5, .3, .54, 'plastic', '#5f8f98', bevel=0, skip=''); [R.glass((2.2 - 1.28, .94, z + s * .3), (2.2 + 1.28, .94, z + s * .3), (2.2 + 1.28, 1.5, z + s * .3), (2.2 - 1.28, 1.5, z + s * .3)) for s in (-1, 1)]; [R.glass((2.2 + s * 1.28, .94, z - .3), (2.2 + s * 1.28, .94, z + .3), (2.2 + s * 1.28, 1.5, z + .3), (2.2 + s * 1.28, 1.5, z - .3)) for s in (-1, 1)]
    [R.box(2.2 + a * 1.28, .94, z + b * .3, .03, .58, .03, 'steel', '#8f9698', bevel=.003) for a in (-1, 1) for b in (-1, 1)]; [lobster(R, 2.2 - 1.0 + i * .42, 1.245, z + (.1 if i % 2 else -.1), i * 1.7) for i in range(5)]; R.solid(2.2, .8, z, 2.6, .8, .62, 0, 'glass', see=True)
    with R.frame(2.5, 1.245, z + .02, .5), R.part('loot.lobster', (0, 0, 0), kind='thing'): lobster(R, 0, 0, 0, 0, '#2f4a7a')
    im = namesign('DO NOT NAME THEM', 700, 110, CREAM, '#1c2a3a', 'PermanentMarker', .7); [wallpic(R, im, 2.2, 1.02, z + s * .315, 1.0, .157, 0 if s > 0 else PI, size=(180, 28), key='name' + str(s)) for s in (-1, 1)]
    # crates with lemons on the other half
    for i, x in enumerate((-3.7, -3.0, -2.3, -1.6)): crate(R, x, z, .12 * (i % 3 - 1), y=.82); fruitbox(R, x, 1.02, z, .56, .38, 'lemon_' if i % 2 == 0 else 'lime_', seed=i, lite=True)
    crate(R, -3.3, z, .3, y=1.13)
    im = namesign('OYSTERS  ·  CLAMS  ·  MUSSELS  ·  SHRIMP', 2000, 130, '#1f5f7a', CREAM, 'AlfaSlabOne', .66)
    for s in (-1, 1): R.box(0, .2, z + s * (d / 2 + .03), 8.6, .42, .02, 'paint', '#1f5f7a', bevel=.004); wallpic(R, im, 0, .41, z + s * (d / 2 + .042), 6.4, .416, 0 if s > 0 else PI, off=.002, size=(640, 42), key='shellband')
    im = namesign('SHELLS', 700, 200, '#8a2a1e', CREAM, 'AlfaSlabOne', .7)
    for s in (-1, 1): R.tube([(s * 1.05, C, z), (s * 1.05, 3.5, z)], .008, 'steel', n=5); wallpic(R, im, 0, 3.15, z + s * .03, 2.5, .714, 0 if s > 0 else PI, size=(320, 92), glow=.4, key='shells' + str(s))
    R.box(0, 2.78, z, 2.6, .76, .05, 'paint', INK, bevel=.006)
def fruit(R):   # the end by the river: fruit in steps on both sides, then flowers in the window
    x, z = -10.9, 6.0
    for s in (-1, 1):
        for lv, (dz, y) in enumerate(((1.05, .5), (.55, .74))):
            R.box(x, 0, z + s * dz, 4.6, y, .52, 'oldplanks', '#8a6a42', bevel=.006)
            for i in range(7): k = ('apple', 'lemon_', 'tomato_', 'pear', 'orange_', 'plum', 'lime_')[(i * 2 + lv * 3 + (s > 0)) % 7]; fruitbox(R, x - 1.95 + i * .65, y, z + s * dz, .6, .46, k, seed=i + lv * 7 + (s > 0) * 20, lite=True)
        for i in range(4): card(R, ('APPLES', 'PEARS', 'LEMONS', 'PLUMS')[i], ('.99', '1.49', '3/$1', '2.49')[i], x - 1.6 + i * 1.1, .62, z + s * 1.33) if s > 0 else None
    R.box(x, 0, z, 4.6, 1.02, .6, 'oldplanks', '#7a5c38', bevel=.006); R.solid(x, 0, z, 4.6, .95, 2.7, 0, 'wood', cover=True); [R.prop('wicker_basket_01', x - 1.6 + i * 1.05, 1.02, z, i, 1.0) for i in range(4)]
    # an awning over it on four posts
    for a in (-1, 1): [R.tube([(x + a * 2.25, .9, z + b * .28), (x + a * 2.25, 2.75, z + b * .28)], .022, 'paint', GREEN, n=8) for b in (-1, 1)]
    for s in (-1, 1):
        for i in range(12): a = x - 2.4 + i * .4; c = '#d8d2bd' if i % 2 else '#2f6b4e'; q = [(a, 2.45, z + s * 1.5), (a + .4, 2.45, z + s * 1.5), (a + .4, 2.95, z), (a, 2.95, z)]; q = q if s > 0 else [q[1], q[0], q[3], q[2]]; R.quad(*q, 'velvet', c, two=True); v = [(a, 2.27, z + s * 1.5), (a + .4, 2.27, z + s * 1.5), (a + .4, 2.45, z + s * 1.5), (a, 2.45, z + s * 1.5)]; R.quad(*(v if s > 0 else [v[1], v[0], v[3], v[2]]), 'velvet', c, two=True)
    PK, YE, WH, PU, RE = ('#d8628a', '#e9a3bb'), ('#e8b62a', '#f0d060'), ('#efeadb', '#e6dcc0'), ('#7a4a9a', '#a07ac0'), ('#b8281f', '#d8503a')
    for i in range(9): bucket_(R, -13.9 + i * .52, 1.0 + (i % 2) * .34, (PK, YE, WH, PU, RE)[i % 5], i, y=0 if i % 2 else .3)
    R.box(-11.8, 0, .95, 4.7, .3, .4, 'oldplanks', '#8a6a42', bevel=.006); R.solid(-11.8, 0, 1.1, 4.8, .7, .8, 0, 'wood', cover=True); im = namesign('FLOWERS FOR WHOEVER IS MAD AT YOU', 1100, 110, CREAM, '#8a2a5a', 'PermanentMarker', .72); wallpic(R, im, -11.8, .16, 1.155, 2.6, .24, 0, off=.004, size=(300, 28))
def chowder(R):   # a bar along the wall at B, stools, pots
    x = B - 1.35; z0, z1 = 3.0, 8.4; m, L = (z0 + z1) / 2, z1 - z0
    R.box(x, 0, m, .5, 1.0, L, 'whitetiles', '#2f6f86', bevel=.004); R.box(x - .06, 1.0, m, .74, .05, L + .1, 'oak', '#a9753f', bevel=.012); R.solid(x, 0, m, .6, 1.05, L, 0, 'wood', cover=True); [stool(R, x - .72, z0 + .45 + i * .75, '#1f5f7a') for i in range(7)]; [R.solid(x - .72, 0, z0 + .45 + i * .75, .34, .76, .34, 0, 'metal') for i in range(7)]
    R.box(B - .32, 0, m, .6, .9, L, 'paint', '#7f8a88', bevel=.008); R.solid(B - .32, 0, m, .6, 1, L, 0, 'metal')
    for i in range(3): R.lathe([(0, 0), (.2, 0), (.21, .02), (.21, .36), (.225, .37), (.2, .37), (.2, .3), (0, .3)], B - .34, .9, z0 + .8 + i * .75, 'steel', '#c9ccca', 20); R.lathe([(.2, 0), (0, .001)], B - .34, 1.21, z0 + .8 + i * .75, 'plastic', ('#e9dcc0', '#b8452f', '#e2d0a8')[i], 16); R.tube([(B - .42, 1.2, z0 + .8 + i * .75), (B - .52, 1.42, z0 + .74 + i * .75)], .009, 'steel', n=5)
    for i in range(8): mug(R, B - .3, .9 + (i // 4) * .09, z0 + 3.4 + (i % 4) * .13, '#e9e4d6', False)
    [mug(R, x - .12, 1.05, z0 + q, '#e9e4d6') for q in (.5, 2.0, 3.9)]; [caddy(R, x - .05, z0 + q, PI / 2, 1.053, 'menu') for q in (1.2, 3.1, 4.7)]
    menu(R, [('WHITE CHOWDER', '7'), ('RED CHOWDER', '7'), ('BOTH, MIXED', 'LEAVE'), ('LOBSTER ROLL', '19'), ('COFFEE', '1.50')], B, 2.45, m, -PI / 2, 2.6, 1.25, bg='#123a4c', col=CREAM, hot='#ffd76a', head='CHOWDER BAR')
def tables(R):   # long tables and benches in the corner by the chowder; where Dov waits
    for x in (7.5, 10.4):
        z = 10.6; R.box(x, .72, z, .8, .05, 3.4, 'oldplanks', '#b08a56', bevel=.008); [(R.box(x + a * .3, 0, z + b * 1.4, .07, .72, .07, 'oldplanks', '#8a6a42', bevel=.004)) for a in (-1, 1) for b in (-1, 1)]; [R.box(x, .3, z + b * 1.4, .6, .06, .05, 'oldplanks', '#8a6a42', bevel=.004) for b in (-1, 1)]; R.solid(x, 0, z, .8, .78, 3.4, 0, 'wood', cover=True)
        for s in (-1, 1): R.box(x + s * .68, .42, z, .3, .045, 3.3, 'oldplanks', '#a8814e', bevel=.008); [R.box(x + s * .68, 0, z + b * 1.4, .24, .42, .05, 'oldplanks', '#8a6a42', bevel=.004) for b in (-1, 1)]; R.solid(x + s * .68, 0, z, .3, .46, 3.3, 0, 'wood')
        caddy(R, x, z, 0, .773, 'menu'); mug(R, x + .2, .77, z + .9); plate(R, x - .2, .77, z - .8); R.box(x + .15, .772, z - 1.2, .3, .004, .22, 'paper', '#e4ddc8', yaw=.3, bevel=0)
CRUST = ('#9a6230', '#7c4a22', '#b07a40'); CUT = '#dcb87c'
def loaf(R, x, y, z, yaw, L=.27, r=.07, c=0, n=3):   # its belly in the board, the slashes opened pale, flour in them
    with R.frame(x, y, z, yaw):
        ovoid(R, (-L / 2, r * .72, 0), (L / 2, r * .72, 0), r, 'plaster', CRUST[c % 3], 9, 6)
        for i in range(n): u = (i - (n - 1) / 2) * L * .62 / n; ovoid(R, (u - .028, r * 1.66, -.022), (u + .028, r * 1.66, .022), .012, 'plaster', CUT, 6, 4)
def boule(R, x, y, z, yaw, r=.115, c=1):
    with R.frame(x, y, z, yaw): R.lathe([(r * .8, 0), (r * .98, r * .22), (r, r * .42), (r * .86, r * .72), (r * .5, r * .95), (0, r * 1.02)], 0, 0, 0, 'plaster', CRUST[c % 3], 16); [ovoid(R, (-r * .55 * math.cos(q), r * .93, -r * .55 * math.sin(q)), (r * .55 * math.cos(q), r * .93, r * .55 * math.sin(q)), .014, 'plaster', CUT, 6, 5) for q in (.0, PI / 2)]
def wheel(R, x, y, z, r, h, rind, paste, a0=0, cut=.9):   # a cheese with a piece sold out of it; cut: how much of it, in radians
    if not cut: R.lathe([(r, 0), (r, 0), (r * 1.02, h * .5), (r, h), (r, h), (0, h)], x, y, z, 'plastic', rind, 16); return
    n = 12; A = [a0 + cut / 2 + (2 * PI - cut) * i / n for i in range(n + 1)]; P = [(x + r * math.cos(t), z + r * math.sin(t)) for t in A]
    for (ax, az), (bx, bz) in zip(P, P[1:]): R.quad((bx, y, bz), (ax, y, az), (ax, y + h, az), (bx, y + h, bz), 'plastic', rind)
    R.poly(P + [(x, z)], y + h, 'plastic', rind); (ax, az), (bx, bz) = P[0], P[-1]; R.quad((ax, y, az), (x, y, z), (x, y + h, z), (ax, y + h, az), 'plastic', paste); R.quad((x, y, z), (bx, y, bz), (bx, y + h, bz), (x, y + h, z), 'plastic', paste)
def bread(R):   # loaves and cheeses on a table with a cloth to the floor
    x, z = 9.3, 5.4; R.box(x, 0, z, 1.9, .8, 2.3, 'denim', '#8a2a1e', bevel=.03); R.box(x, .8, z, 2.0, .03, 2.4, 'oak', '#d9b98a', bevel=.01); R.solid(x, 0, z, 1.9, .95, 2.3, 0, 'wood', cover=True); r = np.random.default_rng(3)
    for i in range(3):
        for j in range(3): loaf(R, x - .72 + i * .3, .83, z - .92 + j * .15, r.uniform(-.15, .15), c=i + j)
    [loaf(R, x - .57 + i * .3, .91, z - .84 + r.uniform(-.02, .02), r.uniform(-.2, .2), c=i + 1) for i in range(2)]; [boule(R, x - .74 + i * .27, .83, z - .36 + .02 * (i % 2), i * .7, c=i) for i in range(4)]; boule(R, x - .6, .935, z - .36, .4, c=2)
    crate(R, x + .6, z - .65, .1, y=.83)
    for i in range(6): p0 = np.array((x + .42 + i * .07, .9, z - .65)); p1 = np.array((x + .40 + i * .075, 1.5 + .06 * (i % 3), z - .62 + .03 * (i % 2))); R.tube([p0, p0 + (p1 - p0) * .5, p0 + (p1 - p0) * .93, p0 + (p1 - p0) * .975, p1], [.03, .036, .034, .026, .01], 'plaster', CRUST[i % 3], n=8)
    for dx, dz, rr, h, c, q, a, k in ((-.6, .3, .2, .13, '#a5854a', '#d9c48c', 1.2, .9), (-.1, .35, .17, .1, '#75302a', '#d9bf84', .4, 0), (.35, .28, .2, .09, '#d3c6a6', '#efe6cc', 2.0, 1.3), (-.58, .8, .16, .16, '#a06f3a', '#cfa765', 1.8, .7), (-.12, .85, .2, .08, '#ddd2b8', '#f1ead6', .8, 0), (.4, .8, .15, .14, '#3f382f', '#e6d49c', 1.3, 1.6)): wheel(R, x + dx, .83, z + dz, rr, h, c, q, a, k)
    [wheel(R, x + .72, .83 + i * .1, z + .3, .2, .098, c, '#d9c48c', PI, 0) for i, c in enumerate(('#a5854a', '#a06f3a', '#a5854a'))]
    for t, p, dx in (('BREAD', '5', -.5), ('CHEESE', '8.50', .3)):
        with R.frame(x, 0, z, PI): card(R, t, p, -dx, .83, 1.12)
        card(R, t, p, dx, .83, 1.12)
    im = namesign('BREAD  +  CHEESE', 900, 150, CREAM, '#8a2a1e', 'AlfaSlabOne', .7); [wallpic(R, im, x, .5, z + s * 1.16, 1.6, .27, 0 if s > 0 else PI, size=(220, 37), key='bread') for s in (-1, 1)]
def wallthings(R):   # what boats leave behind, on the brick by the tables
    y0 = 3.5; C3 = (('#c0392b', '#efe6cf'), ('#e8b62a', '#1f5f7a'), ('#efe6cf', '#2f6b4e'), ('#d9772a', '#efe6cf'), ('#1f5f7a', '#efe6cf'))
    R.tube([(6.7, y0, ZB - .1), (11.6, y0 + .05, ZB - .1)], .02, 'oldplanks', '#8a6a42', n=7)
    for i in range(9):
        x = 6.95 + i * .55; L = .35 + .28 * ((i * 5) % 4) / 3; a, b = C3[(i * 2) % 5]; y = y0 - L; R.tube([(x, y0, ZB - .1), (x, y, ZB - .1)], .008, 'wool', '#c9b48a', n=4); R.lathe([(0, -.42), (.05, -.41), (.095, -.33), (.1, -.24)], x, y, ZB - .13, 'paint', a, 12); R.lathe([(.1, -.24), (.1, -.14)], x, y, ZB - .13, 'paint', b, 12); R.lathe([(.1, -.14), (.085, -.05), (.03, 0), (0, .01)], x, y, ZB - .13, 'paint', a, 12)
    for s in (-1, 1):   # two oars, crossed
        a, b = A3(9.2 - s * 1.35, 1.35, ZB - .05 - .03 * (s > 0)), A3(9.2 + s * 1.05, 2.35, ZB - .05 - .03 * (s > 0)); R.tube([a, b], .024, 'oldplanks', '#b08a56', n=7); c = b + (b - a) * .2; u = (b - a) / np.linalg.norm(b - a); v = np.cross(u, A3(0, 0, 1)); q = b - (b - a) * .04; R.quad(*([q - v * .07, c - v * .085, c + v * .085, q + v * .07]), 'paint', '#1f5f7a', two=True); R.quad(*([q + v * .07, c + v * .085, c - v * .085, q - v * .07]), 'paint', '#1f5f7a', two=True)
    im = sign(420, 560, '#e9dfc6', [('TUG RACE', 'AlfaSlabOne', '#1f5f7a', .14, .13), ('ON THE HUDSON', 'BebasNeue', '#8a2a1e', .27, .08), ('LABOR DAY', 'Anton', '#1c1c1c', .74, .13), ('loudest horn wins a ham', 'BebasNeue', '#1c1c1c', .88, .06)]); d = ImageDraw.Draw(im); d.polygon([(110, 330), (320, 330), (290, 370), (140, 370)], fill='#8a2a1e'); d.rectangle([160, 280, 250, 330], fill='#1c2a3a'); d.rectangle([190, 230, 220, 280], fill='#d9772a'); d.ellipse([215, 205, 250, 232], fill='#b9b4a4'); d.ellipse([240, 190, 285, 222], fill='#b9b4a4'); picture(R, im, B, 2.35, 10.6, .84, 1.12, -PI / 2, frame='#2c2018', mat=0)
def ship():   # the big black swan (Dov hasn't got his glasses): a square-rigger under all sail
    im, d = pic(720, 480, '#c9d3d2'); r = np.random.default_rng(4)
    for y in range(480): t = y / 300; d.line([0, y, 720, y], fill=tuple(int(a + (b - a) * min(1, t)) for a, b in zip((150, 172, 184), (232, 214, 178))) if y < 300 else tuple(int(a + (b - a) * (y - 300) / 180) for a, b in zip((96, 128, 134), (34, 62, 74))))
    for i in range(420): y = 304 + r.random() ** 1.4 * 172; x = r.random() * 720; w = 6 + (y - 300) * .22 * r.random(); d.line([x, y, x + w, y - 1], fill=('#dfe6dc', '#7fa0a2', '#24444e')[int(r.random() * 3)], width=2)
    d.polygon([(150, 268), (560, 262), (610, 240), (585, 292), (548, 330), (190, 330), (158, 300)], fill='#14171a'); d.line([156, 282, 588, 274], fill='#e2c27c', width=4); d.line([600, 244, 690, 196], fill='#3a2c1c', width=6); d.line([170, 330, 552, 330], fill='#8a2a1e', width=6)
    for k, (x, h) in enumerate(((235, 210), (355, 238), (475, 214))):
        d.line([x, 264, x, 264 - h - 12], fill='#3a2c1c', width=5)
        for j in range(4): y0 = 256 - h * (j + 1) / 4 + 8; y1 = 256 - h * j / 4; w0, w1 = 52 - j * 9, 60 - j * 9; d.polygon([(x - w0, y0), (x + w0, y0), (x + w1 + 9, (y0 + y1) / 2), (x + w1, y1 - 4), (x - w1, y1 - 4), (x - w1 + 9, (y0 + y1) / 2)], fill=('#efe8d6', '#e2d9c2', '#f4eedf')[(j + k) % 3], outline='#8f866f')
    for q in ([(484, 60), (590, 218), (500, 236)], [(500, 90), (650, 214), (560, 232)]): d.polygon(q, fill='#e9e1cc', outline='#8f866f')
    return im.filter(ImageFilter.GaussianBlur(.8))
def make():
    R = Room('seaport', props=['food', 'garage'], h=C, name='Fulton Market'); im = sign(180, 260, '#123a4c', [('CHOWDER', 'Anton', '#efe6cf', .3, .16), ('red or white', 'BebasNeue', '#ffd76a', .55, .1), ('not both', 'BebasNeue', '#ffd76a', .7, .1)]); R.prints['menu'] = (im, (54, 78)); R.hole = dict(w=2 * W, h=H); R.inside = (np.array([A + .05, .05, .35]), np.array([B - .05, C - .05, ZE - .05])); R.probe = (0, 1.7, 8.8)
    facade(R); k = dict(h=C, dado=None); BRK = ('brickwall', '#a8705a'); R.wall((B, .3), (A, .3), 'paint', GREEN, h=C - 3.64, y=3.64, th=.12)
    R.wall((A, .3), (A, ZB), *BRK, **k); R.wall((B, ZB), (B, .3), *BRK, **k); bd = 12.4; R.wall((A, ZB), (6.0, ZB), 'whitetiles', TILE, th=.12, **k); R.wall((6.0, ZB), (B, ZB), *BRK, th=.12, back=('paint', '#cfd4d0'), holes=[(bd - .5 - 6.0, bd + .5 - 6.0, 0, 2.2)], **k)
    R.poly([(A, .25), (B, .25), (B, ZB + .06), (A, ZB + .06)], 0, 'smoothfloor', '#6b6d68'); R.poly([(A, .3), (B, .3), (B, ZB), (A, ZB)], C, 'planks', '#4e4438', up=False)
    # iron: posts on the bays, beams across
    for i in (-3, -1, 1, 3):
        x = i * P * 1.0
        for z in (4.0, 9.3): R.lathe([(.16, 0), (.16, .12), (.1, .2), (.085, 4.6), (.12, 4.72), (.17, 4.9), (.17, 5.0)], x, 0, z, 'paint', GREEN, 14); R.solid(x, 0, z, .24, 5, .24, 0, 'metal')
        beam(R, (x, .3), (x, ZB), C, .2, .34, GREEN)
    beam(R, (A, 4.0), (B, 4.0), C - .34, .16, .22, GREEN); beam(R, (A, 9.3), (B, 9.3), C - .34, .16, .22, GREEN)
    lane(R); island(R); fruit(R); chowder(R); tables(R); picture(R, ship(), B, 2.3, 12.75, 1.5, 1.0, -PI / 2, frame='#6b4a22', mat=0); bread(R); wallthings(R)
    # the cold store: boxes of ice, the box with the morning's money
    R.wall((6.0, ZB + .12), (6.0, ZE), 'paint', '#d3d9d6', h=3.2); R.wall((6.0, ZE), (B, ZE), 'paint', '#d3d9d6', h=3.2); R.wall((B, ZE), (B, ZB + .12), 'paint', '#d3d9d6', h=3.2); R.poly([(6.0, ZB + .06), (B, ZB + .06), (B, ZE), (6.0, ZE)], 0, 'concrete', '#9a9d98'); R.poly([(6.0, ZB + .1), (B, ZB + .1), (B, ZE), (6.0, ZE)], 3.2, 'paint', '#d3d9d6', up=False)
    door(R, 'cold', bd, ZB + .06, 0, .96, 2.16, 'flush', '#c3c8c5', 'steel', side=1, swing=1.4); frame(R, bd, ZB + .06, 0, 1.0, 2.2, .14, '#8f9698'); im = namesign('COLD STORE', 400, 90, '#123a4c', CREAM, 'Anton', .7); wallpic(R, im, bd, 2.48, ZB, .9, .2, PI, size=(140, 32))
    strip(R, 8.4, 3.2, 16.9, 0, 1.2, 16); strip(R, 12.0, 3.2, 16.9, 0, 1.2, 16); strip(R, 12.6, 3.2, 16.9, 0, .6, 3, group='B'); rack(R, 8.6, ZE - .28, PI, 3.6, .45, 1.9, 4); g = np.random.default_rng(5)
    for lv in range(3): [cardbox(R, 7.2 + i * .56, .14 + lv * .58, ZE - .3, .48, .26 + g.random() * .12, .36, .1 * (g.random() - .5), ('#e6e4da', '#d5dcdc', '#a8845a')[(i + lv) % 3]) for i in range(6) if (i + lv) % 4 != 3]
    [crate(R, 7.0 + (i % 3) * .7, 15.6, 0, y=(i // 3) * .31) for i in range(8)]; R.solid(7.7, 0, 15.6, 2.1, .9, .46, 0, 'wood', cover=True); R.box(13.4, 0, ZE - .4, 1.2, .8, .55, 'steel', '#8f9698', bevel=.008); R.solid(13.4, 0, ZE - .4, 1.2, .8, .55, 0, 'metal', cover=True)
    with R.frame(13.3, .8, ZE - .4, PI), R.part('loot.box', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .34, .12, .24, 'enamel', '#2f5a3a', bevel=.008); R.tube([(-.05, .12, 0), (-.05, .145, 0), (.05, .145, 0), (.05, .12, 0)], .006, 'steel', n=5)
    # things that pile up in a market
    for x, z, w, n in ((-13.9, 9.6, .1, 4), (-13.1, 9.9, .5, 2), (13.9, 1.3, -.1, 4), (13.0, 1.2, .2, 2), (5.55, 1.1, 0, 1), (-3.6, 1.0, .1, 2)): [crate(R, x, z, w + .06 * q, y=q * .31) for q in range(n)]; R.solid(x, 0, z, .66, .31 * n, .46, w, 'wood', cover=True)
    R.prop('hand_truck', -13.9, 0, 11.6, 1.8); R.prop('Barrel_01', 13.9, 0, 9.4, .4, .9); R.solid(13.9, 0, 9.4, .6, .8, .6, 0, 'wood', cover=True); cat(R, .8, .02 + .31 * 0, 1.05, .6); R.box(.8, 0, 1.05, .5, .02, .5, 'oldplanks', '#8a6a42', bevel=0)
    im = namesign('ORDER HERE.  POINT.  NOBODY JUDGES.', 1300, 120, '#8a2a1e', CREAM, 'BebasNeue', .74); wallpic(R, im, 1.9, 3.3, ZB, 3.6, .33, PI, size=(380, 35)); im = sign(520, 340, '#e9dfc6', [('FULTON MARKET', 'AlfaSlabOne', '#123a4c', .24, .2), ('fish sold on this corner', 'BebasNeue', '#1c1c1c', .52, .13), ('since 1822', 'AlfaSlabOne', '#8a2a1e', .77, .2)]); picture(R, im, A, 2.5, 6.0, 2.3, 1.5, PI / 2, frame='#2c2018', mat=0)
    neon(R, 'FISH', -9.6, 4.35, ZB, PI, .62, '#ff5a48', light=1.2); exitsign(R, -2 * P, 3.0, .34, 0); exitsign(R, 2 * P, 3.0, .34, 0); camera(R, 'cam0', B, 4.0, 13.6, -PI / 2 - .7)
    for x in (-12.4, -9.4, -4.0, -1.35, 1.35, 4.0, 8.6, 11.6): 
        for z in (6.0,) + ((2.2, 10.7) if abs(x) in (12.4, 9.4, 4.0, 11.6, 8.6) else (10.7,)): pendant(R, x, C, z, 2.05, .24, GREEN, 3.4, '#ffe2b8', angle=72)
    for i in range(6): strip(R, -11.2 + i * 3.1, C, 13.4, 0, 1.2, 9, drop=.95)   # above the letters of the sign behind, seen from anywhere on the floor
    for x in (-8, 0, 8): strip(R, x, C, 8.4, 0, .6, 3, group='B', drop=1.2)
    footdirt(R, (A, .3), (A, ZB)); footdirt(R, (B, ZB), (B, .3))
    for n, x, z, y in (('clerk', 4.5, 12.7, PI), ('counter', 4.4, 10.4, 0), ('till', 4.4, 12.7, PI), ('tips', 3.85, 10.4, 0), ('lobster', 2.4, 7.75, PI), ('bar', B - 2.5, 5.8, PI / 2), ('gate', -2 * P, -1.7, 0), ('gate2', -2 * P - 1.4, -2.1, 0), ('stall', -.6, 9.3, -PI / 2), ('stall2', .9, 9.0, -PI / 2), ('bench', 8.95, 9.4, PI / 2), ('bench2', 8.95, 11.0, PI), ('door', -2 * P, 1.6, 0), ('door2', 2 * P, 1.6, 0), ('outside', -2 * P, -1.5, 0), ('retry', -2 * P, -2.6, 0), ('box', 13.3, 17.2, 0), ('fruit', -10.9, 8.1, PI), ('chef', B - .85, 5.6, -PI / 2)): R.point(n, x, 0, z, y, kind='stand')
    R.point('backroom', bd, 0, ZB + .9, PI, kind='far'); R.point('lane', -6, 0, 13.3, 0, kind='far'); return R
