"""Cherry Street Deli: a corner shop at the foot of a tall housing block, by the viaduct. Two shelves of groceries, cold drinks along the back, the counter by
the door, and a stock room with a staff door on the side street. Ways in: the front, the side. What there is to take: the till, and the safe in the stock room."""
from kit import *; from stuff import *; from goods import *
PI = math.pi; H = 5.45; C = 3.1; X0 = -4.5; X1 = 4.35; ZB = 10.0; XS = 2.95; ZS = 4.75; A = .1013; CREAM = '#e4ddc8'; YEL = '#f2c230'; RED = '#b3261c'; GRN = '#1f6b45'
def make():
    R = Room('deli', at=(2132.419, 4783.914, .6313), props=['food', 'garage', 'home'], h=C, name='Cherry Street Deli'); r = R.rng; W = 4.65
    R.hole = dict(w=9.3, h=H); R.side(5.011, 3.552, A - PI / 2, 7.1, H); R.inside = (np.array([X0 + .05, .05, .35]), np.array([5.2, C - .05, ZB - .05])); R.probe = (-1.7, 1.6, 4.6)
    dr = (-2.35, -1.3); w1 = (-4.05, -2.75); w2 = (-.9, 3.7); y0, y1 = .62, 2.7; ob = ('out:brickwall', '#8a5a48'); SX = lambda z: X1 + (z - .3) * math.tan(A)
    XO = lambda z: 5.08 - .125 * (z - 7.1)   # (from 7.1 m in the house's own wall leans back over the room)
    # ---- the front (x to the left as you walk in)
    U = lambda x: X1 - x; R.wall((X1, .3), (X0, .3), 'paint', CREAM, th=.3, back=ob, jamb=('steel', None), holes=[(U(w2[1]), U(w2[0]), y0, y1, 'win'), (U(dr[1]), U(dr[0]), 0, 2.55), (U(w1[1]), U(w1[0]), y0, y1, 'win')])
    def window(a, b, n):
        for i in range(n + 1): x = a + (b - a) * i / n; R.box(x, y0, .14, .05, y1 - y0, .07, 'steel', bevel=.005); R.box(x, y0, .1, .05, y1 - y0, .012, 'out:steel', bevel=.002)
        for y in (y0, y1 - .05): R.box((a + b) / 2, y, .14, b - a, .05, .07, 'steel', bevel=.005); R.box((a + b) / 2, y, .1, b - a, .05, .012, 'out:steel', bevel=.002)
        R.glass((b, y0, .14), (a, y0, .14), (a, y1, .14), (b, y1, .14)); R.window((a, y0, .02), (b, y0, .02), (b, y1, .02), (a, y1, .02), bars=(n, 1))
    window(*w1, 1); window(*w2, 3); xd = sum(dr) / 2
    door(R, 'street', xd, .15, PI, 1.0, 2.15, 'street', '#c9ccca', 'steel', side=1, swing=-1.5); R.box(xd, 2.15, .15, 1.05, .05, .1, 'steel', bevel=.004); R.glass((dr[1], 2.2, .15), (dr[0], 2.2, .15), (dr[0], 2.55, .15), (dr[1], 2.55, .15)); R.window((dr[0], .1, .02), (dr[1], .1, .02), (dr[1], 2.55, .02), (dr[0], 2.55, .02)); R.box(xd, -.02, .15, 1.05, .028, .32, 'steel', bevel=.004)
    def face(x0, x1, holes, words):   # the outside: brick, a granite foot, a yellow sign from end to end, lamps over it. x0 < x1; the frame's z = 0 is the street
        xs = [x0] + [v for h in sorted(holes) for v in h[:2]] + [x1]
        for i in range(0, len(xs), 2): p, q = xs[i], xs[i + 1]; R.box((p + q) / 2, .4, -.005, q - p, 2.7, .04, 'out:brickwall', '#8a5a48', bevel=.004) if q - p > .05 else None; R.box((p + q) / 2, 0, -.015, q - p, .4, .06, 'out:granite', '#4b4946', bevel=.006) if q - p > .05 else None
        for h in holes:
            if h[2] > .1: R.box((h[0] + h[1]) / 2, 0, -.015, h[1] - h[0], .4, .06, 'out:granite', '#4b4946', bevel=.006); R.box((h[0] + h[1]) / 2, .4, -.005, h[1] - h[0], h[2] - .43, .04, 'out:brickwall', '#8a5a48', bevel=.004); R.box((h[0] + h[1]) / 2, h[2] - .04, -.03, h[1] - h[0] + .1, .05, .14, 'out:concrete', '#b9b4a8', bevel=.006)
            if h[3] < 3.05: R.box((h[0] + h[1]) / 2, h[3], -.005, h[1] - h[0], 3.1 - h[3], .04, 'out:steel', '#8f9290', bevel=.004)
        L = x1 - x0; m = (x0 + x1) / 2; R.box(m, 3.1, -.09, L, .95, .2, 'out:paint', YEL, bevel=.012)
        for y in (3.1, 4.02): R.box(m, y, -.195, L, .035, .02, 'out:paint', RED, bevel=.003)
        for im, xc, w, h in words: f = R.decal(im, (xc + w / 2, 3.575 - h / 2, -.192), (xc - w / 2, 3.575 - h / 2, -.192), (xc - w / 2, 3.575 + h / 2, -.192), (xc + w / 2, 3.575 + h / 2, -.192), size=(int(w * 105), int(h * 105))); f.out = True
        R.box(m, 4.05, .0, L, H - 4.05, .05, 'out:brickwall', '#8a5a48', bevel=.004); R.box(m, 4.05, -.05, L, .08, .16, 'out:concrete', '#b9b4a8', bevel=.01)
    big = lambda s, w, h, c=RED, f='Anton': sign(int(w * 240), int(h * 240), YEL, [(s, f, c, .5, .92)])
    face(-W, W, [(*w1, y0, y1), (*dr, 0, 2.55), (*w2, y0, y1)], [(big('CHERRY STREET DELI', 4.6, .62), .25, 4.6, .62), (sign(420, 200, YEL, [('COFFEE · BAGELS', 'Oswald', GRN, .28, .34), ('COLD DRINKS', 'Oswald', GRN, .72, .34)]), 3.6, 1.6, .72), (sign(420, 200, YEL, [('GROCERY', 'Oswald', GRN, .28, .34), ('OPEN 24 HOURS', 'Oswald', GRN, .72, .34)]), -3.4, 1.6, .72)])
    for x in (-3.4, -1.1, 1.3, 3.6): signlamp(R, x, 4.45, z=-.03, E=.7)
    def poster(im, x, y, w, h): f = R.decal(im, (x + w / 2, y, .128), (x - w / 2, y, .128), (x - w / 2, y + h, .128), (x + w / 2, y + h, .128), size=(int(w * 260), int(h * 260))); f.out = True
    def ad(bg, c, big_, small, price, art):
        im, d = pic(300, 400, bg); d.ellipse([60, 120, 240, 300], fill=art); d.ellipse([85, 145, 215, 230], fill='#f3d9a0'); text(d, (150, 60), big_, fit(d, big_, 'AlfaSlabOne', 270, 70), c); text(d, (150, 335), small, fit(d, small, 'Oswald', 260, 34), c); d.ellipse([190, 230, 290, 330], fill='#d4271c'); text(d, (240, 280), price, font('Anton', 40), '#ffffff'); return worn(im, 5, .12)
    for i, (x, y, k) in enumerate(((3.25, .75, ad('#f6e6b0', '#8e1c1a', 'BAGEL', 'with everything', '$2', '#c98a3c')), (2.55, .72, ad('#2b6a4a', '#fff3c4', 'HERO', 'made while you wait', '$7', '#a4542a')), (-.45, .72, ad('#1f4f8f', '#ffffff', 'COFFEE', 'small, large, huge', '$1', '#5a3420')), (-3.75, .72, ad('#c23a28', '#fff0c0', 'SOUP', 'ask what it is', '$3', '#d8892f')))): poster(k, x, y, .54, .72)
    neon(R, 'OPEN', 1.2, 2.32, .2, PI, .24, '#ff4a30', off=0, light=0); neon(R, 'COLD', -3.4, 2.4, .2, PI, .17, '#63d8ff', off=0, light=0)
    # fruit on the pavement, under the big window
    for lv, (y, z) in enumerate(((.42, -.68), (.68, -.32))):
        R.box(1.5, y - .03, z, 3.3, .03, .38, 'out:oldplanks', '#8a6a48', bevel=.003)
        for i, k in enumerate(('apple', 'orange_', 'lemon_', 'pear', 'tomato_') if lv == 0 else ('plum', 'lime_', 'apple', 'orange_', 'lemon_')): fruitbox(R, .18 + i * .655, y, z, .6, .35, k, i + lv * 7, out=True); im = sign(120, 80, '#ffffff', [(('$1 EACH', '3 FOR $2', '$2 A BAG')[(i + lv) % 3], 'PermanentMarker', '#1c1c1c', .5, .5)]); f = R.decal(im, (.18 + i * .655 + .09, y + .0, z - .19), (.18 + i * .655 - .09, y, z - .19), (.18 + i * .655 - .09, y + .1, z - .19), (.18 + i * .655 + .09, y + .1, z - .19), size=(46, 26), key=f'price{(i + lv) % 3}'); f.out = True
    for x in (-.1, 1.5, 3.1): R.box(x, 0, -.68, .05, .4, .3, 'out:oldplanks', '#6d5238', bevel=.003); R.box(x, 0, -.32, .05, .66, .3, 'out:oldplanks', '#6d5238', bevel=.003)
    R.box(1.5, .02, -.87, 3.3, .36, .012, 'out:fabric' if 'fabric' in SURF else 'out:denim', '#3f7a4d', bevel=0); R.solid(1.5, 0, -.45, 3.3, .85, .85, 0, 'wood', cover=True)
    # ---- the side street: the staff door, a high barred window, brick
    with R.frame(W, 0, 0, A):   # z runs along the side street, x = 0 its outside
        sd = (5.35, 6.35); hw = (1.2, 3.4)
        with R.frame(0, 0, 3.55, -PI / 2):   # as you look at it from the side street: x to the left, z in. Its x = z of the side - 3.55
            t = lambda q: (q[0] - 3.55, q[1] - 3.55); face(-3.55, 3.53, [(*t(hw), 1.75, 2.7), (*t(sd), 0, 2.2)], [(big('CHERRY STREET DELI', 3.6, .5), -.9, 3.6, .5)]); a, b = t(hw)
            for x in np.linspace(a + .15, b - .15, 9): R.cyl(x, 1.77, .02, .009, .92, 'out:iron', '#2c2d2c', 6)
            for i in range(3): x = a + (b - a) * i / 2; R.box(x, 1.75, .14, .05, .95, .07, 'steel', bevel=.005)
            R.glass((b, 1.75, .14), (a, 1.75, .14), (a, 2.7, .14), (b, 2.7, .14)); R.window((a, 1.75, .02), (b, 1.75, .02), (b, 2.7, .02), (a, 2.7, .02), bars=(2, 1)); q = sum(t(sd)) / 2
            door(R, 'side', q, .15, PI, .98, 2.16, 'steel', '#4d5a50', side=1, swing=1.45); R.box(q, -.02, .15, 1.0, .026, .3, 'steel', bevel=.004); signlamp(R, q, 2.75, z=-.03, out=.4, E=.6)
        ix = -.3; jam = ('steel', None)
        R.wall((ix, ZS - .15), (ix, .3), 'paint', CREAM, th=.3, back=ob, jamb=jam, holes=[(ZS - .15 - hw[1], ZS - .15 - hw[0], 1.75, 2.7, 'win')], skirt=(.1, '#6b6a64')); R.wall((ix, 7.1), (ix, ZS), 'paintbrick', '#c4c1b4', th=.3, back=ob, jamb=jam, holes=[(7.1 - sd[1], 7.1 - sd[0], 0, 2.2)])
    # ---- inside walls, floors, ceilings
    R.wall((XS, ZS - .15), (SX(ZS - .15) + .05, ZS - .15), 'paint', CREAM, skirt=(.1, '#6b6a64'), back=('paintbrick', '#c4c1b4')); R.wall((XS, ZB), (XS, ZS - .15), 'paint', CREAM, skirt=(.1, '#6b6a64'), back=('paintbrick', '#c4c1b4'), jamb=('paint', '#4d5a50'), holes=[(1.0, 1.95, 0, 2.12)])
    R.wall((XO(ZB), ZB), (XO(7.05), 7.05), 'paintbrick', '#c4c1b4'); R.wall((X0, ZB), (XS, ZB), 'paint', CREAM); R.wall((X0, .3), (X0, ZB), 'paint', CREAM, skirt=(.1, '#6b6a64')); R.wall((XS + .15, ZB), (XO(ZB) + .02, ZB), 'paintbrick', '#c4c1b4')
    e = SX(ZS - .07) + .05; g = XO(ZB) + .05; R.poly([(-W + .02, .02), (4.6, .02), (e + .25, ZS - .07), (XS + .07, ZS - .07), (XS + .07, ZB), (X0, ZB), (X0, .02)], 0, 'lino' if False else 'vinyl', '#a9a08c'); R.poly([(XS + .07, ZS - .07), (e + .25, ZS - .07), (5.3, 7.05), (g, ZB), (XS + .07, ZB)], 0, 'concrete', '#8b8a84')
    R.poly([(X0, .3), (X1, .3), (e - .05, ZS - .15), (XS, ZS - .15), (XS, ZB), (X0, ZB)], C, 'ceiling', '#e6e2d6', up=False); R.poly([(XS + .15, ZS), (e, ZS), (XO(7.05), 7.05), (g - .05, ZB), (XS + .15, ZB)], C, 'plaster', '#b9b6aa', up=False)
    door(R, 'stock', XS + .075, 8.525, -PI / 2, .93, 2.1, 'flush', '#4d5a50', side=-1, sign=None); frame(R, XS + .075, 8.525, -PI / 2, .95, 2.12, .15, '#4d5a50'); im = sign(260, 90, '#ffffff', [('EMPLOYEES ONLY', 'Oswald', RED, .5, .5)], RED); wallpic(R, im, XS, 1.62, 7.7, .3, .1, -PI / 2, size=(120, 40))
    # ---- light: battens in rows, one stays on at night
    for x in (-1.75, .45): [strip(R, x, C, z, PI / 2, 1.2, 8, '#f2f4ee') for z in (2.0, 4.6, 7.2)]
    strip(R, -3.75, C, 2.9, PI / 2, 1.2, 7, '#fff3dc'); strip(R, 3.4, C, 2.3, PI / 2, 1.2, 7, '#f2f4ee'); strip(R, 4.25, C, 6.4, PI / 2, 1.2, 9, '#eef2ee'); strip(R, 4.2, C, 8.8, 0, 1.2, 8, '#eef2ee'); strip(R, -1.75, C, 8.9, 0, 1.2, 4, '#dfeaf5', group='B')
    # ---- the shelves
    gondola(R, -.55, 5.0, 0, 5.0, kinds=(SNACK, FOOD), seed=4); gondola(R, 1.35, 5.0, 0, 5.0, kinds=(HOUSE + FOOD[:5], FOOD), seed=9)
    cooler(R, -1.72, ZB - .02, PI, 6, seed=5); R.point('cooler', -1.5, 0, 8.7, 0, kind='stand')
    for i, (s, x) in enumerate((('SNACKS', -.55), ('GROCERY', 1.35))): im = sign(300, 80, GRN, [(s, 'BebasNeue', '#ffffff', .54, .74)]); [R.tube([(x + k, 2.5, 3.2), (x + k, C, 3.2)], .003, 'steel', n=4) for k in (-.4, .4)]; [R.decal(im, (x - .5 * q, 2.24, 3.2 + .006 * q), (x + .5 * q, 2.24, 3.2 + .006 * q), (x + .5 * q, 2.5, 3.2 + .006 * q), (x - .5 * q, 2.5, 3.2 + .006 * q), size=(150, 40), key='aisle' + str(i)) for q in (1, -1)]
    for i, (x, im) in enumerate(((-.55, ad('#1f6b45', '#fff3c4', 'CRISPS', 'two bags, one price', '$3', '#d8a02f')), (1.35, ad('#f3efe2', '#1f4f8f', 'SOUP', 'winter is coming', '$1', '#b8342a')))): R.decal(im, (x + .3, .42, 2.482), (x - .3, .42, 2.482), (x - .3, 1.22, 2.482), (x + .3, 1.22, 2.482), size=(150, 200))
    # an ice chest and a stand of papers along the slanting wall
    with R.frame(X1, 0, .3, A):
        R.solid(-.36, 0, 2.6, .68, .88, 1.5, 0, 'metal', cover=True); R.box(-.36, .06, 2.6, .66, .78, 1.5, 'plastic', '#e6ebee', bevel=.02); R.box(-.36, .84, 2.6, .68, .04, 1.52, 'steel', bevel=.006); R.box(-.36, .0, 2.6, .6, .06, 1.4, 'rubber', '#1d1d1d', bevel=0); im = sign(420, 200, '#2c86c8', [('ICE CREAM', 'Lobster', '#ffffff', .5, .62)]); R.decal(im, (-.692, .2, 2.0), (-.692, .2, 3.2), (-.692, .74, 3.2), (-.692, .74, 2.0), size=(200, 90)); [R.box(-.36, .882, 2.6 + s * .36, .56, .012, .68, 'chrome', bevel=.003) for s in (-1, 1)]
    # ---- the counter: till, gum and bars, a coffee urn; the sandwich case beyond it
    cx = -3.05; z0, z1 = .95, 4.55; zm, L = (z0 + z1) / 2, z1 - z0; R.box(cx, 0, zm, .56, .92, L, 'laminate', '#a98a62', bevel=.004); R.box(cx, .92, zm, .66, .04, L + .06, 'laminate2', '#5a5d5c', bevel=.006); R.solid(cx, 0, zm, .62, .98, L, 0, 'wood', cover=True)
    R.prop('CashRegister_01', cx - .02, .96, 1.75, -PI / 2, s=.66)
    with R.frame(cx + .28, 0, zm + .5, PI / 2):   # the sweets in front, towards the shop
        for i, y in enumerate((.34, .52, .70)): R.box(0, y - .012, .1 - i * .025, 2.3, .012, .2, 'plastic', '#dcdad0', bevel=0); row(R, -1.12, 1.12, y, .19 - i * .025, .15, ('gum', 'choc', 'battery'), r, .006, .03)
    for i, k in enumerate(('gum', 'choc', 'gum')): row(R, -.0, .0, 0, 0, .1, (k,), r)
    with R.frame(cx + .1, .96, 2.55, PI / 2): row(R, -.35, .35, 0, .12, .14, ('battery', 'gum', 'choc'), r, .008, 0)
    R.lathe([(0, 0), (.13, 0), (.13, .03), (.125, .04), (.125, .4), (.11, .43), (.03, .47), (.02, .5), (0, .5)], cx - .05, .96, 3.55, 'chrome', None, 20); R.cyl(cx + .09, 1.06, 3.55, .012, .03, 'rubber', '#161616', 8); [R.lathe([(.03, 0), (.04, .11), (.037, .11), (.028, .005)], cx + .05, .96 + .012 * i, 3.9, 'paper', '#e9dfc8', 10) for i in range(5)]
    im = sign(200, 260, '#fffbe8', [('NO', 'AlfaSlabOne', RED, .2, .26), ('CREDIT', 'AlfaSlabOne', RED, .5, .22), ('ask again', 'Caveat', '#333333', .72, .16), ('never', 'Caveat', '#333333', .88, .16)]); R.decal(im, (cx + .285, .5, 1.45), (cx + .285, .5, 1.17), (cx + .285, .86, 1.17), (cx + .285, .86, 1.45), size=(66, 88))
    rk = np.random.default_rng(31)
    for y in (1.05, 1.42, 1.79, 2.16):   # behind the counter
        R.box(X0 + .13, y - .02, 2.6, .26, .02, 3.9, 'laminate', '#a98a62', bevel=.002)
        with R.frame(X0, 0, 2.6, PI / 2): row(R, -1.9, 1.9, y, .24, .33, ('battery', 'tea', 'tissue', 'cookie', 'gum', 'choc', 'suds'), rk, .01, .06)
    R.box(X0 + .16, 0, 2.6, .32, .86, 3.9, 'laminate', '#8f7350', bevel=.004, solid='wood'); R.box(X0 + .17, .86, 2.6, .36, .03, 3.92, 'laminate2', '#5a5d5c', bevel=.004)
    zc = 6.3; R.box(cx, 0, zc, .72, .42, 2.0, 'steel', bevel=.006); R.box(cx - .3, .42, zc, .1, .82, 2.0, 'steel', bevel=.004); R.box(cx - .05, 1.22, zc, .6, .03, 2.0, 'steel', bevel=.004); [R.box(cx - .03, y, zc, .56, .012, 1.92, 'steel', bevel=0) for y in (.52, .86)]
    [R.box(cx + .02, .42, zc + s * .985, .66, .8, .03, 'steel', bevel=.003) for s in (-1, 1)]
    for i, (n, z) in enumerate((('carrot_cake', 5.65), ('strawberry_chocolate_cake', 6.05), ('hamburger_buns', 6.5), ('croissant', 6.85), ('croissant', 7.03))): R.prop(n, cx, .872, z, i)
    for i in range(5): z = 5.55 + i * .36; R.box(cx + .02, .534, z, .4, .05, .28, 'steel', bevel=.004); R.box(cx + .02, .56, z, .36, .035, .24, 'paper', ('#c9503c', '#e3b04b', '#7fa04a', '#d98a6a', '#efe2b8')[i], bevel=.01)
    R.lamp((cx - .15, 1.215, zc - .85), (cx - .1, 1.215, zc - .85), (cx - .1, 1.215, zc + .85), (cx - .15, 1.215, zc + .85), 5, '#ffe6bf')
    with R.part('case', (cx + .36, .42, zc), kind='break', what='glass'): R.glass((cx + .36, .42, zc + .97), (cx + .36, .42, zc - .97), (cx + .25, 1.22, zc - .97), (cx + .25, 1.22, zc + .97)); R.solid(cx + .33, .42, zc, .05, .82, 1.95, 0, 'glass', see=True)
    R.solid(cx, 0, zc, .72, .44, 2.0, 0, 'metal', cover=True); R.solid(cx - .28, .42, zc, .14, .82, 2.0, 0, 'metal', cover=True)
    R.box(X0 + .32, 0, 6.35, .62, .9, 2.1, 'steel', bevel=.006, solid='metal', cover=True); R.prop('wooden_cutting_board', X0 + .3, .9, 5.8, .3); R.prop('vintage_microwave', X0 + .28, .9, 6.95, PI / 2); im, d = pic(420, 560, '#23352b'); text(d, (210, 50), 'HEROES', font('AlfaSlabOne', 54), '#f4d774'); [text(d, (30, 120 + i * 58), a, font('Caveat', 44), '#f5efe0', 'lm') or text(d, (390, 120 + i * 58), b, font('Caveat', 44), '#f4d774', 'rm') for i, (a, b) in enumerate((('The Brooklyn', '7.50'), ('The Viaduct', '8.00'), ('Egg & cheese', '4.25'), ('Tuna melt', '6.75'), ('The Landlord', '9.00'), ('Plain, no lip', '3.00'), ('Extra pickle', 'free')))]; wallpic(R, im, X0, 1.95, 6.35, .9, 1.15, PI / 2, size=(240, 310))
    camera(R, 'cam0', X0, 2.75, 8.1, PI / 2 + .5); camera(R, 'cam1', XS, 2.75, 5.0, -PI / 2 - .3); exitsign(R, xd, 2.82, .3, 0)
    # ---- the stock room
    with R.frame(XS + .15, 0, 0):
        ys = rack(R, .27, 5.75, PI / 2, 1.5, .5, 2.1, 5); rr = np.random.default_rng(8)
        for y in ys[:-1]:
            u = -.72
            while u < .4: w = .26 + rr.random() * .2; cardbox(R, .27, y, 5.75 + u + w / 2, .36, .2 + rr.random() * .14, w, (rr.random() - .5) * .1, tint=('#a8845a', '#b08d63', '#9c7a50')[int(rr.integers(3))]); u += w + .05
    for i, (x, z, n) in enumerate(((3.42, 6.82, 'plastic_crate_01'),)): [R.prop(n, x, k * .29, z, .1 * k, tint=(1, 1, 1)) for k in range(3)]; R.solid(x, 0, z, .5, .9, .5, 0, 'wood', cover=True)
    R.prop('metal_office_desk', 3.98, 0, 9.62, PI, solid=None); R.solid(3.98, 0, 9.65, 1.5, .76, .66, 0, 'metal', cover=True); R.prop('television_02', 4.35, .76, 9.7, PI - .2, s=.8); R.prop('vintage_telephone_wall_clock', 3.3, 1.5, ZB, PI, foot=False); R.prop('power_box_01', XO(8.5), 1.4, 8.5, -PI / 2 - .125, foot=False); R.prop('trashbag', 4.85, 0, 7.0, .4); R.prop('plastic_broom', 3.35, 0, 4.95, .2)
    # the safe: a steel box with a dial, under the calendar
    sx, sz = 3.42, 7.42
    with R.frame(sx - .02, 0, sz, PI / 2):
        R.box(0, 0, -.02, .5, .62, .02, 'paint', '#2d3833', bevel=.006); [R.box(s * .24, 0, .2, .02, .62, .42, 'paint', '#2d3833', bevel=.006) for s in (-1, 1)]; R.box(0, .6, .2, .5, .02, .42, 'paint', '#2d3833', bevel=.006); R.box(0, 0, .2, .5, .05, .42, 'paint', '#2d3833', bevel=.006); R.solid(0, 0, .2, .5, .64, .44, 0, 'metal'); R.box(0, .3, .17, .45, .012, .34, 'steel', bevel=0)
        with R.part('cash', (0, .05, .2), kind='loot'): [R.box(-.12 + (i % 3) * .12, .05 + (i // 3) * .03, .2, .1, .028, .2, 'paper', '#7d9a78', yaw=.05 * i, bevel=.002) for i in range(6)]; R.box(0, .315, .2, .22, .06, .16, 'velvet', '#3c2450', bevel=.01)
        with R.part('safe', (.23, .05, .41), kind='door', w=.46, h=.55, side=1, swing=1.9, auto=False, lock=True, mat='metal'):
            R.box(0, .05, .41, .46, .55, .05, 'paint', '#33413b', bevel=.008); R.tube([(-.13, .3, .435), (-.13, .3, .47)], .016, 'chrome', n=10); [R.tube([(-.13 - .06 * math.cos(a), .3 - .06 * math.sin(a), .465), (-.13 + .06 * math.cos(a), .3 + .06 * math.sin(a), .465)], .007, 'chrome', n=6) for a in (.4, 1.97)]
        with R.part('dial', (.03, .36, .437), kind='dial'):
            im, d = pic(200, 200, '#16181a'); d.ellipse([4, 4, 196, 196], fill='#e9e6dc'); d.ellipse([52, 52, 148, 148], fill='#26292b')
            for k in range(50): a = k * 2 * PI / 50; q = 92; p = 78 if k % 5 == 0 else 85; d.line([100 + q * math.sin(a), 100 - q * math.cos(a), 100 + p * math.sin(a), 100 - p * math.cos(a)], fill='#111111', width=3)
            R.cyl(0, 0, 0, .001, .001, 'chrome') if False else None; R.tube([(.03, .36, .436), (.03, .36, .456)], .058, 'chrome', n=20); R.decal(im, (-.02, .31, .4575), (.08, .31, .4575), (.08, .41, .4575), (-.02, .41, .4575), size=(100, 100))
    # ---- wear
    stain(R, tracks(256, 512, 4, .35), xd, 2.2, 1.6, 3.2); stain(R, blob(200, 200, 6, .35), .4, 8.1, 1.4, 1.1); stain(R, blob(200, 160, 9, .4), 4.2, 6.2, 1.2, 1.4)
    im, d = pic(400, 260, '#5a3a2a'); d.rectangle([14, 14, 386, 246], outline='#e8d9ae', width=5); text(d, (200, 105), 'WIPE', font('AlfaSlabOne', 60), '#e8d9ae'); text(d, (200, 175), 'YOUR FEET', font('AlfaSlabOne', 40), '#e8d9ae'); R.box(xd, .0, .95, 1.1, .012, .75, 'rubber', '#3a2c24', bevel=.004); R.decal(im, (xd + .5, .0135, .62), (xd - .5, .0135, .62), (xd - .5, .0135, 1.28), (xd + .5, .0135, 1.28), size=(180, 118))
    # ---- places
    for n_, x, z, q, k in (('counter', -2.35, 1.9, -PI / 2, 'stand'), ('clerk', -3.8, 1.85, PI / 2, 'stand'), ('till', -3.8, 1.75, PI / 2, 'till'), ('in', xd, 1.5, 0, 'stand'), ('out', xd, -1.4, PI, 'street'), ('aisle0', .4, 5, 0, 'stand'), ('aisle1', 2.4, 5, 0, 'stand'), ('safe', 4.25, 7.42, -PI / 2, 'safe'), ('stock', 4.2, 6.3, 0, 'stand')): R.point(n_, x, 0, z, q, kind=k)
    R.point('fuse', 4.55, 1.4, 8.6, PI / 2, kind='switch'); R.point('light', -3.9, 1.2, .5, PI, kind='switch'); switch(R, -4.2, 1.3, .3, 0)
    sill(R, 5.25, 7.54, 0.15, 0.7, 'concrete', '#8b8a84'); return R
