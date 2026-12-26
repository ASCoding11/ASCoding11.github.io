"""The Long Shelf, the big second-hand bookshop at Broadway and 12th Street: shelves nobody can reach the top of, ladders, tables of paperbacks at three for five dollars, a chair to be found
asleep in, and a room behind glass for the books one asks to see. The house is js/city/landmarks/villageseast.js; the inside is ours. js/rooms/longshelf.js"""
from kit import *; from stuff import *; from grand import *; from corner import till, tips, cat; from homes import shade, rug; from rooms.books import pile
from rooms import stacks as ST
W0 = 6.6; ZE = 21.5; H = 4.5; WD = '#7a5434'; WK = '#5a3b26'; RED = '#a3261e'; WALL = ('plaster', '#e0dccf'); C5 = '#c0392b #2f5d8a #e0b040 #3f7a55 #e8e0cc #7a3f6a #d9743a #2b2b2e #4a9a9a #b04a5a'.split()
def spines(seed, n=768, h=170):   # a shelf as it comes in: no two the same height, some lying down, a gap where somebody just bought one
    r = np.random.default_rng(seed); im = Image.new('RGB', (n, h), '#140f0b'); d = ImageDraw.Draw(im); x = 2; C = C5 + '#f0e9d6 #efe2b8 #1d2f4a #5b2b25 #27384a #d8cfb8 #8b3a2a #c9c2b0 #3f4a35 #e6dcc4 #94763c #263238 #a33b52 #6d8fa8'.split()
    while x < n - 8:
        q = r.random(); 
        if q < .035: x += int(r.integers(10, 26)); continue
        if q < .075 and x < n - 150:   # a few lying down
            y = h; L = int(r.integers(95, 125))
            for _ in range(int(r.integers(3, 7))): t = int(r.integers(11, 20)); c = C[int(r.integers(len(C)))]; d.rectangle([x, y - t, x + L - int(r.integers(0, 14)), y - 2], fill=c); d.rectangle([x + 14, y - t + 4, x + 60, y - t + 7], fill='#e9dfc6'); y -= t
            x += L + 3; continue
        w = int(r.integers(9, 27)); hh = int(h * (.62 + .3 * r.random())); c = C[int(r.integers(len(C)))]; k = tuple(int(int(c[i:i + 2], 16) * (.8 + .25 * r.random())) for i in (1, 3, 5)); lo = sum(k) < 380; f = '#f0e6cc' if lo else '#2a241e'; d.rectangle([x, h - hh, x + w - 2, h], fill=k); d.line([x + w - 2, h - hh, x + w - 2, h], fill=tuple(v // 2 for v in k)); d.line([x, h - hh, x, h], fill=tuple(min(255, int(v * 1.2)) for v in k))
        a, b = h - hh + int(r.integers(8, 22)), h - int(r.integers(24, 48)); z = r.random()
        if z < .5: d.rectangle([x + w * .36, a, x + w * .56, b], fill=f)
        elif z < .75: d.rectangle([x + 1, a, x + w - 4, a + 34], fill=C[int(r.integers(len(C)))]); d.rectangle([x + w * .36, a + 38, x + w * .55, max(b, a + 40)], fill=f)
        else: [d.line([x + w * .45, y, x + w * .45, min(b, y + 9)], fill=f, width=max(2, w // 4)) for y in range(a, b, 13)]
        x += w
    return im
def covers(seed, n=6, m=4):   # paperbacks lying face up, each with a title of its own sort
    r = np.random.default_rng(seed); s = 90; im = Image.new('RGB', (n * s, m * 130), '#1a1410'); d = ImageDraw.Draw(im); T = 'NIGHT|THE LAST FERRY|RIVER|SALT|DOG YEARS|WHO DID IT|HE DID|ELEVEN|NORTH|A QUIET MAN|LOUDER|THE COOK|ROPE|DUST|GONE|BACK SOON|TWO KEYS|MOTH|THE ELEVATOR|ORANGES'.split('|')
    for j in range(m):
        for i in range(n):
            c = C5[int(r.integers(len(C5)))]; x, y = i * s, j * 130; d.rectangle([x + 3, y + 3, x + s - 4, y + 126], fill=c); lo = sum(int(c[k:k + 2], 16) for k in (1, 3, 5)) < 400; f = '#f4ecd8' if lo else '#22201c'; q = int(r.integers(4))
            if q == 0: d.ellipse([x + 22, y + 60, x + 66, y + 104], fill=C5[int(r.integers(len(C5)))])
            if q == 1: d.polygon([(x + 10, y + 118), (x + 45, y + 58), (x + 80, y + 118)], fill=C5[int(r.integers(len(C5)))])
            if q == 2: [d.line([x + 10, y + 64 + k * 9, x + 78, y + 64 + k * 9], fill=f, width=3) for k in range(6)]
            t = T[int(r.integers(len(T)))].split(); [text(d, (x + s / 2, y + 18 + k * 15), w, font('Oswald', 14), f) for k, w in enumerate(t)]
    return im
def run(R, x, z0, z1, h, sides, seed, signs=(), ax=0):   # wooden shelving along z, books on its sides (-1, 1 of x)
    n = max(1, round((z1 - z0) / 1.0)); b = (z1 - z0) / n; zm = (z0 + z1) / 2; L = z1 - z0; D = .62 if len(sides) == 2 else .34; lv = [.12 + i * .36 for i in range(int((h - .3) / .36))]; r = np.random.default_rng(seed)
    for i in range(n + 1): R.box(x, 0, z0 + i * b, D, h, .045, 'walnut', WD, bevel=.004)
    R.box(x, 0, zm, D - .03, .1, L, 'walnut', WK, bevel=0); R.box(x, h - .02, zm, D + .06, .05, L + .1, 'walnut', WD, bevel=.012); R.box(x - (sides[0] * (D / 2 - .012) if len(sides) == 1 else 0), .1, zm, .024, h - .12, L, 'walnut', WK, bevel=0)
    for j, y in enumerate(lv):
        R.box(x, y - .02, zm, D - .01, .024, L, 'walnut', WD, bevel=0)
        for s in sides:
            for i in range(n):
                k = int(r.integers(0, 9)); a, c = z0 + i * b + .025, z0 + (i + 1) * b - .025; X = x + s * (D / 2 - .035); P = [(X, y + .004, c), (X, y + .004, a), (X, y + .325, a), (X, y + .325, c)] if s > 0 else [(X, y + .004, a), (X, y + .004, c), (X, y + .325, c), (X, y + .325, a)]; R.decal(ST.SP[k], *P, key=f'sp{k}')
    for i in range(n * 2): pile(R, x + (r.random() - .5) * (D - .3), h + .03, z0 + .25 + i * b / 2, int(r.integers(1, 5)), seed * 50 + i) if r.random() < .3 else None
    R.solid(x, 0, zm, D, h, L, 0, 'wood')
    for k, (t, z, s) in enumerate(signs): im = sign(560, 120, RED, [(t, 'Oswald', '#fff6e0', .5, .62)]); wallpic(R, im, x + s * (D / 2 + .012), h - .16, z, .95, .2, s * PI / 2, size=(280, 60))
def ladder(R, x, z, h, s):   # leaning on a rail, its foot out on side s
    [R.tube([(x + s * .75, .03, z + q * .21), (x + s * .06, h, z + q * .21)], .021, 'walnut', '#9a7048', n=8) for q in (-1, 1)]; [R.box(x + s * (.75 - .69 * k / 9), h * k / 9 - .01, z, .08, .022, .42, 'walnut', '#9a7048', bevel=.003) for k in range(1, 9)]; [R.lathe([(.05, -.012), (.05, .012)], x + s * .77, .04, z + q * .21, 'rubber', '#1b1c1e', 10) for q in (-1, 1)]; R.solid(x + s * .5, 0, z, .5, 1.5, .5, 0, 'wood')
def tabl(R, x, z, w, L, seed, card, face=True):   # a table of books, lying face up in rows and standing in the middle
    R.box(x, .72, z, w, .05, L, 'oak', '#8a6238', bevel=.008); R.box(x, .6, z, w - .1, .12, L - .1, 'oak', '#74502c', bevel=0); [R.box(x + a * (w / 2 - .08), 0, z + b * (L / 2 - .08), .08, .62, .08, 'oak', '#6b4726', bevel=.008) for a in (-1, 1) for b in (-1, 1)]; R.solid(x, 0, z, w, .85, L, 0, 'wood', cover=True); r = np.random.default_rng(seed)
    n = int(L / .25)
    for i in range(n):
        for a in range(4):
            px = x + (a - 1.5) * (w / 4.2); pz = z - L / 2 + .14 + i * (L - .1) / n; k = int(r.integers(1, 6)); hh = .022 * k; R.box(px, .77, pz, .15, hh, .215, 'paper', '#d8cdb0', bevel=0, skip='b'); u, v = int(r.integers(6)), int(r.integers(4)); R.prints.setdefault('cov%d' % (seed % 3), (covers(seed % 3), (540, 520)))
            y = .772 + hh; uv = np.array([[[u / 6, 1 - (v + 1) / 4], [(u + 1) / 6, 1 - (v + 1) / 4]], [[u / 6, 1 - v / 4], [(u + 1) / 6, 1 - v / 4]]]); s = 1 if a > 1 else -1; dx, dz = .076, .108; P = np.array([[(px - s * dx, y, pz + s * dz), (px + s * dx, y, pz + s * dz)], [(px - s * dx, y, pz - s * dz), (px + s * dx, y, pz - s * dz)]], float)
            R.grid(P, np.broadcast_to((0, 1., 0), P.shape), uv, 'paper', None, print_='cov%d' % (seed % 3))
    im = sign(300, 170, '#f4ead0', [(card, 'Caveat', '#8a2a20', .5, .42)]); R.tube([(x, .77, z), (x, 1.32, z)], .006, 'steel', n=5); [wallpic(R, im, x, 1.38, z + q * .004, .34, .19, 0 if q > 0 else PI, off=.002, size=(170, 96)) for q in (-1, 1)]
def make():
    ST.SP = [spines(i + 40) for i in range(9)]
    R = Room('longshelf', at=(926.2, 2610.55, 1.8986), props=['home', 'food'], h=H, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-W0 + .05, .05, .1]), np.array([W0 - .05, H - .05, ZE - .05])); R.probe = (0, 1.7, 9)
    kw = dict(h=H, skirt=(.16, WK)); R.wall((W0, 0), (-W0, 0), *WALL, **kw, holes=[(W0 - .95, W0 + .95, 0, 2.55)]); R.wall((-W0, 0), (-W0, ZE), *WALL, **kw); R.wall((-W0, ZE), (W0, ZE), *WALL, **kw); R.wall((W0, ZE), (W0, 0), *WALL, **kw)
    R.poly([(-W0, -.3), (W0, -.3), (W0, ZE), (-W0, ZE)], 0, 'oldplanks', '#8d6f52'); R.poly([(-W0, 0), (W0, 0), (W0, ZE), (-W0, ZE)], H, 'ceiling', '#d9d3c2', up=False); R.solid(0, -.3, ZE / 2, 15, .3, ZE + 3, 0, 'wood'); R.solid(0, H, ZE / 2, 15, .3, ZE + 3, 0, 'stone')
    # beams, iron columns, the pipes nobody ever boxed in
    [R.box(0, H - .3, z, 2 * W0, .3, .26, 'plaster', '#e8e1cd', bevel=.02, skip='tew') for z in (5.6, 10.4, 15.2)]
    for z in (5.6, 10.4, 15.2):
        for x in (-2.95, 2.95) if z < 15 else (-2.95,): R.lathe([(.2, 0), (.2, .12), (.13, .2), (.115, H - .75), (.13, H - .7), (.12, H - .66), (.24, H - .36), (.27, H - .3)], x, 0, z, 'iron', '#c9c1a9', 16); R.solid(x, 0, z, .26, H, .26, 0, 'metal')
    pipes(R, (-W0 + .35, H - .22, .3), (-W0 + .35, H - .22, ZE - .2), .07, tint='#d3ccb8'); R.tube([(1.0, H - .42, .2), (1.0, H - .42, ZE - .2)], .16, 'steel', '#c4bfae', n=14, caps=False); [R.box(1.0, H - .28, z, .03, .28, .03, 'steel', '#9b9684', bevel=0) for z in (2.5, 8, 13, 19)]
    # the walls: shelves to four metres, a rail for the ladders
    for s, a, b, sg in ((-1, 2.6, 14.4, [('HISTORY', 4.4), ('MAPS & TRAVEL', 8.0), ('THE SEA', 11.8)]), (1, 6.6, 14.4, [('CRIME', 8.4), ('MORE CRIME', 12.2)])):
        run(R, s * (W0 - .17), a, b, 3.55, (-s,), 3 + s, [(t, z, -s) for t, z in sg]); R.tube([(s * (W0 - .42), 3.2, a + .1), (s * (W0 - .42), 3.2, b - .1)], .015, 'brass', GILT, n=8)
    ladder(R, -W0 + .4, 6.2, 3.2, 1); ladder(R, W0 - .4, 10.4, 3.2, -1)
    # the long runs that gave the shop its name
    run(R, -3.85, 6.4, 14.2, 2.75, (-1, 1), 11, [('FICTION A–K', 8.4, 1), ('FICTION L–Z', 12.2, 1), ('POETRY', 9, -1)]); run(R, 3.85, 6.4, 14.2, 2.75, (-1, 1), 12, [('COOKING', 8.4, -1), ('ART', 12.2, -1), ('THEATER', 10.4, 1)])
    for x in (-3.85, 3.85):
        for z, q in ((6.4 - .024, PI), (14.2 + .024, 0)): im = sign(260, 400, '#f1e6c8', [('ASK US', 'Oswald', RED, .16, .13), ('we may', 'PlayfairDisplay', '#2a2018', .4, .1), ('even know', 'PlayfairDisplay', '#2a2018', .54, .1), ('16 MILES', 'Oswald', RED, .76, .11), ('of shelves, less one', 'PlayfairDisplay', '#2a2018', .88, .055)], border=RED); R.box(x, 0, z, .66, 2.75, .02, 'walnut', WD, bevel=.004); wallpic(R, im, x, 1.65, z, .42, .64, q, off=.012, size=(150, 230))
    # the tables down the middle
    for i, (z, c) in enumerate(((3.6, '3 for $5'), (7.4, 'Staff picks (we disagree)'), (10.2, 'Read once'), (13.0, 'Sad, but short'))): tabl(R, -.1, z, 1.15, 1.9, i + 3, c)
    for x, z, w, L, c in ((-3.7, 1.95, 2.4, 1.0, 'New(ish)'), (-3.0, 4.2, 1.15, 1.5, 'Cats who solve crimes'), (1.95, 4.0, 1.05, 1.5, 'Beach (any weather)')): tabl(R, x, z, w, L, int(z * 10), c)
    # the counter by the door: two tills, a wall of tote bags and pencils behind it
    cx = 4.0; R.box(cx, 0, 3.0, .6, .98, 3.0, 'walnut', WK, bevel=.01); R.box(cx, .98, 3.0, .74, .045, 3.12, 'walnut', '#8a6240', bevel=.01); [R.box(cx - .306, .14, 3.0 - 1.1 + i * .73, .012, .7, .6, 'walnut', WD, bevel=.008) for i in range(4)]; R.solid(cx, 0, 3.0, .66, 1.02, 3.1, 0, 'wood', cover=True); till(R, cx + .02, 1.025, 3.5, PI / 2); till(R, cx + .02, 1.025, 2.3, PI / 2); tips(R, cx - .2, 1.025, 4.2); [pile(R, cx - .05, 1.025, z, n, 200 + n) for z, n in ((2.9, 5), (1.8, 3), (4.0, 2))]
    im = sign(700, 300, RED, [('WE BUY BOOKS', 'Oswald', '#fff6e0', .36, .34), ('and quietly regret some of them', 'PlayfairDisplay', '#f2cfae', .74, .15)]); wallpic(R, im, W0, 3.15, 3.0, 2.2, .94, -PI / 2, size=(420, 180))
    for i in range(6): z = 1.3 + i * .66; c = ('#e8dfc6', RED, '#2f3f55')[i % 3]; R.box(W0 - .07, 1.5, z, .09, .5, .44, 'denim' if i % 3 == 2 else 'wool', c, bevel=.03); [R.tube([(W0 - .07, 1.98, z + q * .1), (W0 - .05, 2.3, z)], .012, 'wool', c, n=5) for q in (-1, 1)]; im = sign(200, 200, c, [('THE LONG', 'Oswald', '#fff6e0' if i % 3 else RED, .4, .17), ('SHELF', 'Oswald', '#fff6e0' if i % 3 else RED, .62, .17)]); wallpic(R, im, W0 - .12, 1.75, z, .32, .32, -PI / 2, size=(80, 80))
    R.box(W0 - .06, 2.3, 2.95, .05, .05, 4.0, 'walnut', WK, bevel=.01); run(R, W0 - .17, .9, 5.0, 1.3, (-1,), 31)
    # ---- the rare books, behind glass
    gx, gz = .9, 16.2; F = '#4d3323'
    def pane(a, b, holes=None):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); q = math.atan2(-(b[1] - a[1]), b[0] - a[0]); n = max(1, round(L / 1.0))
        with R.frame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, q):
            R.box(0, 0, 0, L, .8, .08, 'walnut', F, bevel=.006); [R.box(0, y, 0, L, .07, .09, 'walnut', F, bevel=.008) for y in (.8, 2.55)]; R.box(0, 2.62, 0, L, .3, .05, 'walnut', F, bevel=.004)
            for i in range(n + 1): R.box(-L / 2 + i * L / n, .8, 0, .06, 1.8, .09, 'walnut', F, bevel=.006)
            R.glass((-L / 2, .87, 0), (L / 2, .87, 0), (L / 2, 2.55, 0), (-L / 2, 2.55, 0)); R.solid(0, 0, 0, L, 2.95, .1, 0, 'glass', see=True)
    pane((gx, gz), (3.0, gz)); pane((3.96, gz), (W0, gz)); pane((gx, ZE), (gx, gz)); R.box(3.48, 2.16, gz, 1.0, .76, .07, 'walnut', F, bevel=.006); R.solid(3.48, 2.16, gz, 1.0, .8, .1, 0, 'wood')
    door(R, 'rare', 3.48, gz, 0, .94, 2.14, 'glazed', F, 'walnut', side=1, swing=1.45, lock='Rare books. Please ask', sign=sign(260, 90, '#2a1c10', [('RARE BOOKS', 'Oswald', '#e8c878', .5, .5)]))
    run(R, W0 - .17, gz + .3, ZE - .1, 2.9, (-1,), 21); rug(R, 3.6, 19.0, 3.6, 3.4, '#5a1f22')
    with R.frame(3.7, 0, ZE - .19): 
        for y in (.9, 1.45, 2.0): R.box(0, y, 0, 3.6, .03, .34, 'walnut', WD, bevel=.004); books(R, -.6, y + .03, 0, PI, 1.7, int(y * 100), .3); books(R, 1.1, y + .03, 0, PI, .9, int(y * 90), .28)
        R.box(0, 0, 0, 3.6, .9, .36, 'walnut', WK, bevel=.008); [R.box(s * 1.8, .9, 0, .05, 1.5, .34, 'walnut', WD, bevel=.004) for s in (-1, 1)]; R.box(0, 2.4, 0, 3.75, .08, .4, 'walnut', WK, bevel=.014); R.solid(0, 0, 0, 3.6, 2.4, .36, 0, 'wood')
    # the case in the middle: one book open under glass, two shut
    R.box(3.6, 0, 18.9, 1.5, .86, .8, 'walnut', F, bevel=.012); R.box(3.6, .86, 18.9, 1.44, .03, .74, 'velvet', '#6a1a22', bevel=.008); R.solid(3.6, 0, 18.9, 1.5, 1.16, .8, 0, 'glass', cover=True); y0, y1 = .86, 1.16
    with R.part('case.first', (3.6, 0, 18.9), kind='break', mat='glass'):
        c = [(2.86, 18.51), (4.34, 18.51), (4.34, 19.29), (2.86, 19.29)]; [R.glass((*a_, 0)[:1] + (y0,) + (a_[1],), (b_[0], y0, b_[1]), (b_[0], y1, b_[1]), (a_[0], y1, a_[1])) for a_, b_ in zip(c, c[1:] + c[:1])]; R.glass((2.86, y1, 19.29), (4.34, y1, 19.29), (4.34, y1, 18.51), (2.86, y1, 18.51)); R.solid(3.6, y0, 18.9, 1.5, y1 - y0, .8, 0, 'glass', see=True)
    [R.box(x, y0, z, .02, y1 - y0, .02, 'brass', GILT, bevel=0) for x in (2.86, 4.34) for z in (18.51, 19.29)]
    with R.part('case.first.loot', (3.6, .9, 18.9), kind='loot'):
        for s in (-1, 1): R.box(3.6 + s * .115, .895, 18.86, .22, .03, .32, 'paper', '#efe4c6', bevel=.01); im = sign(220, 310, '#efe4c6', [('CHAPTER ONE', 'Oswald', '#2a2018', .14, .05)] + [('in which it all goes wrong' if k == 0 else 'mm mmmm mm mmmmm mm', 'PlayfairDisplay', '#4a4034', .26 + k * .085, .045) for k in range(8)]) if s > 0 else sign(220, 310, '#efe4c6', [('THE', 'PlayfairDisplay', '#2a2018', .25, .06), ('HARBOR', 'PlayfairDisplay', '#8a2a20', .38, .12), ('THIEF', 'PlayfairDisplay', '#8a2a20', .52, .12), ('1889', 'PlayfairDisplay', '#2a2018', .8, .06)]); R.decal(im, (3.6 + s * .115 + .1, .926, 18.71), (3.6 + s * .115 - .1, .926, 18.71), (3.6 + s * .115 - .1, .926, 19.01), (3.6 + s * .115 + .1, .926, 19.01), size=(140, 200))
        R.box(3.6, .888, 18.86, .5, .008, .36, 'leather', '#5a1f1c', bevel=0); [R.box(3.6 + s * .53, .89, 18.9, .19, .045, .26, 'leather', c, yaw=s * .12, bevel=.008) for s, c in ((-1, '#1f3a30'), (1, '#23304a'))]
    # ---- the quiet corner at the back: armchairs, a lamp, the stairs that are closed
    rug(R, -4.3, 18.4, 3.4, 2.8, '#2f3f4d'); R.prop('ArmChair_01', -5.5, 0, 18.2, PI / 2 + .15, solid='cloth'); R.prop('ArmChair_01', -3.2, 0, 18.7, -PI / 2 - .25, solid='cloth'); R.prop('side_table_01', -4.35, 0, 19.3, .2); shade(R, -5.75, 0, 19.5, .2, .28, 3.4, foot=1.45); pile(R, -4.35, .56, 19.3, 3, 71); [pile(R, x, 0, z, n, n * 7) for x, z, n in ((-6.2, 17.0, 14), (-5.9, 16.8, 9), (-2.4, 17.6, 7), (-6.2, 20.3, 17))]; cat(R, -3.25, .47, 18.65, PI / 2 + .4)
    with R.frame(-1.1, 0, 0):   # up to the second floor
        for i in range(12): R.box(0, i * .19, 17.4 + i * .3, 1.4, .19, .32, 'oldplanks', '#8a6844', bevel=.004, skip='b')
        [R.tube([(s * .72, .95, 17.4), (s * .72, 3.2, 21.0)], .03, 'walnut', '#8a6240', n=8) for s in (-1, 1)]; [R.tube([(s * .72, i * .19 + .1, 17.4 + i * .3 + .1), (s * .72, i * .19 + 1.0, 17.4 + i * .3 + .1)], .014, 'iron', '#2a2622', n=5) for s in (-1, 1) for i in range(12)]; [R.box(s * .72, 0, 17.35, .1, 1.1, .1, 'walnut', WK, bevel=.014) for s in (-1, 1)]; R.solid(0, 0, 19.3, 1.6, 3, 4.0, 0, 'wood')
        R.tube([(-.7, .85, 17.3), (-.35, .72, 17.28), (0, .68, 17.27), (.35, .72, 17.28), (.7, .85, 17.3)], .02, 'velvet', '#8e1c24', n=7); im = sign(420, 260, '#f1e6c8', [('FLOORS 2–4', 'Oswald', RED, .26, .2), ('closed for counting', 'PlayfairDisplay', '#2a2018', .56, .13), ('(since 1994)', 'PlayfairDisplay', '#2a2018', .78, .1)], border=RED); wallpic(R, im, 0, .58, 17.25, .5, .31, PI, size=(190, 118))
    run(R, -W0 + .17, 14.9, ZE - .4, 3.2, (1,), 41, [('BIOGRAPHY', 16.6, 1)]); 
    R.box(-4.2, 0, ZE - .19, 4.0, .1, .34, 'walnut', WK, bevel=0); [R.box(-6.2 + i, 0, ZE - .18, .045, 3.0, .34, 'walnut', WD, bevel=.004) for i in range(5)]; R.box(-4.2, 2.98, ZE - .18, 4.1, .05, .4, 'walnut', WD, bevel=.012); R.solid(-4.2, 0, ZE - .18, 4.05, 3, .36, 0, 'wood')
    for j in range(7):
        y = .12 + j * .4; R.box(-4.2, y - .02, ZE - .18, 4.0, .024, .33, 'walnut', WD, bevel=0); [R.decal(ST.SP[(i * 5 + j * 2) % 9], (-6.2 + i + .975, y + .004, ZE - .33), (-6.2 + i + .025, y + .004, ZE - .33), (-6.2 + i + .025, y + .345, ZE - .33), (-6.2 + i + .975, y + .345, ZE - .33), key=f'sp{(i * 5 + j * 2) % 9}') for i in range(4)]
    im = sign(560, 120, RED, [('OUT OF PRINT', 'Oswald', '#fff6e0', .5, .62)]); wallpic(R, im, -4.2, 2.84, ZE - .36, .95, .2, PI, size=(280, 60))
    # what came in this week, on the floor until somebody finds the time
    r = np.random.default_rng(6); [pile(R, x + r.random() * .06, 0, z, int(r.integers(5, 17)), 300 + i, r.random()) for i, (x, z) in enumerate([(-3.3, 6.05), (-4.2, 6.05), (3.4, 6.05), (4.3, 6.0), (-3.3, 14.6), (-4.1, 14.55), (3.5, 14.55), (4.2, 14.6), (-W0 + .3, 2.2), (-W0 + .3, 1.85), (W0 - .3, 5.3), (W0 - .35, 5.75), (W0 - .3, 6.15), (-.6, 15.5), (-1.95, 17.6), (.55, 16.5), (.6, 16.9)])]
    for x, z, q in ((-1.6, 4.9, .2), (2.2, 5.5, -.3), (-5.3, 14.65, .1)): R.box(x, 0, z, .52, .34, .38, 'paper', '#a57f52', yaw=q, bevel=.006); pile(R, x - .1, .34, z, 3, int(z * 10), q); pile(R, x + .13, .34, z, 5, int(z * 11), q + 1.5); R.solid(x, 0, z, .52, .45, .38, q, 'wood')
    for z, t, c in ((17.4, 'EVERY BOOK HERE|WAS SOMEBODY’S|FAVORITE', '#2f5d8a'), (4.2, 'A HOUSE WITHOUT BOOKS|IS JUST|EASIER TO MOVE', '#3f7a55')):
        L = t.split('|'); im = sign(900, 420, c, [(l, 'Oswald', '#f6ecd2', .25 + i * .26, .17) for i, l in enumerate(L)]); wallpic(R, im, -W0, 3.88 if z < 9 else 3.85, z, 2.0, .75, PI / 2, size=(380, 160))
    # ---- the door
    door(R, 'out', 0, -.05, 0, 1.86, 2.5, 'glazed', RED, 'paint', side=1, lock='Out to Broadway'); frame(R, 0, 0, 0, 1.9, 2.55, .16, WK, 'walnut'); R.box(0, 0, -.25, 2.6, 2.8, .04, 'paint', '#cfd6d8', bevel=0, skip='b', glow=1.1); exitsign(R, 0, 2.85, .03, 0)
    with R.part('day0', (0, 3.6, .03), kind='thing'): [R.box(x, 3.15, .02, 2.2, .85, .02, 'paint', '#dfe8ea', bevel=0, glow=1.7) for x in (-4.6, -2.2, 2.2, 4.6)]
    for x in (-4.6, -2.2, 2.2, 4.6): R.box(x, 3.15, .005, 2.2, .85, .01, 'paint', '#39424a', bevel=0); [R.box(x + d, 3.12, .03, .05, .92, .06, 'walnut', WK, bevel=.004) for d in (-1.12, 0, 1.12)]; [R.box(x, y, .03, 2.3, .06, .07, 'walnut', WK, bevel=.006) for y in (3.09, 4.0)]; R.window((x - 1.1, 3.15, .02), (x + 1.1, 3.15, .02), (x + 1.1, 4.0, .02), (x - 1.1, 4.0, .02), (2, 1), .9)
    run_front = [(-6.2, -1.25), (1.25, 3.2)]
    for a, b in run_front:   # shelves under the front windows
        n = max(1, round((b - a) / 1.0)); w = (b - a) / n; R.box((a + b) / 2, 0, .2, b - a, .1, .3, 'walnut', WK, bevel=0); [R.box(a + i * w, 0, .2, .045, 2.6, .34, 'walnut', WD, bevel=.004) for i in range(n + 1)]; R.box((a + b) / 2, 2.58, .2, b - a + .1, .05, .4, 'walnut', WD, bevel=.012); R.solid((a + b) / 2, 0, .2, b - a, 2.6, .34, 0, 'wood')
        for j in range(6):
            y = .12 + j * .4; R.box((a + b) / 2, y - .02, .19, b - a, .024, .33, 'walnut', WD, bevel=0)
            for i in range(n): k = (i * 3 + j * 5) % 9; x0, x1 = a + i * w + .025, a + (i + 1) * w - .025; R.decal(ST.SP[k], (x0, y + .004, .335), (x1, y + .004, .335), (x1, y + .345, .335), (x0, y + .345, .335), key=f'sp{k}')
    # ---- light: bare tubes over the runs, green shades over the tables, one spot on the case
    for z in (3.0, 8.4, 12.6): [strip(R, x, H, z, 0, 1.5, 7.5, '#fff6ea') for x in (-5.1, 5.1)]
    for z in (17.6, 20.2): strip(R, -3.6, H, z, 0, 1.3, 3.6, '#fff6ea')
    for i, z in enumerate((3.6, 7.4, 10.2, 13.0)): pendant(R, -.1, H, z, 1.75, .24, '#23402f', 5.2)
    [downlight(R, x, H, z, 3.2, '#ffeed8', angle=60) for x in (-2.4, 2.4) for z in (4.6, 9.0, 12.4)]; pendant(R, cx, H, 3.0, 1.7, .24, '#23402f', 4.6)
    R.spot((3.6, H - .1, 17.9), (0, -.95, .3), 7, '#ffe4b8', 26, .5, r=.04); [pendant(R, x, H, 19.0, 1.5, .2, '#6a1a22', 2.6) for x in (2.2, 5.0)]; R.lights.append({**R.lights[-1], 'g': 'B'}); [downlight(R, x, H, z, 1.8, '#ffcf95', angle=70, group='B') for x, z in ((0, 5.4), (-2.4, 11), (2.4, 15.2), (5.1, 2.6), (-4.4, 18.4))]
    camera(R, 'cam0', W0, 3.75, 5.6, -PI / 2 - .7); camera(R, 'cam1', W0, 3.6, ZE - .5, -PI / 2 - .6); footdirt(R, (-W0, ZE), (W0, ZE))
    for n_, x, z, q in (('door', 0, 1.2, 0), ('clerk', 4.8, 3.2, -PI / 2), ('counter', 3.3, 3.2, PI / 2), ('till', 4.75, 3.5, -PI / 2), ('tips', 3.35, 4.3, PI / 2), ('raredoor', 3.48, 15.5, 0), ('case.first', 3.6, 18.1, 0), ('chair', -4.6, 18.2, -PI / 2), ('table', -1.1, 7.4, PI / 2), ('mid', 1.6, 9.0, 0), ('b0', -5.2, 9.4, -PI / 2), ('b1', 1.6, 12.4, PI / 2), ('b2', -1.2, 10.4, PI / 2)): R.point(n_, x, 0, z, q)
    return R
