"""Nell's Diner: a corner of the Lower East Side. Booths under the windows, a counter with nine stools, the pass to the kitchen, and the back room where
the crew meets. Two ways in from the street (the front door, the staff door in the side street) and a way round: dining room, back room, store, kitchen, counter.

The house stands at 117 degrees on its corner, so nearly everything here is set out in the frame S, square to the side street: x is the way in from the side
windows, z runs along them (the front door is at the end with the low z)."""
from kit import *; from stuff import *
PI = math.pi; H = 4.05; C = 3.35; W = 6.91; A = -.47694; RED = '#8e1c1a'; CREAM = '#e6dcc4'; MINT = '#9fb8a6'
sn, cs = math.sin(A), math.cos(A)
FR = lambda p, z=.3: (z + sn * p) / cs   # where the front wall (z: 0 its outside, .3 its inside) is, p metres in from the side street
XR = lambda p, z=.3: -W + p * cs + FR(p, z) * sn
def menupic():
    im, d = pic(220, 320, '#8e1c1a'); d.rectangle([10, 10, 210, 310], outline='#e8d9ae', width=4); text(d, (110, 70), "Nell's", font('Pacifico', 58), '#f2e3b8'); text(d, (110, 130), 'BREAKFAST', font('Oswald', 28), '#f2e3b8'); text(d, (110, 165), 'ALL DAY', font('Oswald', 28), '#f2e3b8'); [d.line([50, 200 + i * 20, 170, 200 + i * 20], fill='#c98f77', width=3) for i in range(5)]; return im
def board(title, rows, w=620, h=330):
    im, d = pic(w, h, '#f3e7c6'); d.rectangle([0, 0, w, 62], fill='#8e1c1a'); text(d, (w / 2, 31), title, font('AlfaSlabOne', 40), '#f7ecc9')
    n = math.ceil(len(rows) / 2); s = min(34, int((h - 80) / n * .62))
    while max(d.textlength(a + '   ' + b, font=font('Oswald', s)) for a, b in rows) > w / 2 - 36: s -= 1
    for i, (a, b) in enumerate(rows):
        x0 = 24 if i < n else w / 2 + 12; x1 = x0 + w / 2 - 36; y = 88 + (i % n) * (h - 92) / n; text(d, (x0, y), a, font('Oswald', s), '#3a2018', 'lm'); text(d, (x1, y), b, font('Oswald', s), '#8e1c1a', 'rm')
    return im
def photo(seed):   # an old picture of the neighbourhood: roofs, a sky, a water tank
    r = np.random.default_rng(seed); im, d = pic(240, 180, '#b9ad94'); [d.line([0, y, 240, y], fill=tuple(int(c - y * .25) for c in (205, 194, 170))) for y in range(180)]; x = -10
    while x < 240: w = int(r.integers(22, 60)); h = int(r.integers(40, 125)); g = int(r.integers(50, 105)); d.rectangle([x, 180 - h, x + w, 180], fill=(g, g - 6, g - 16)); [d.rectangle([x + 5 + i * 9, 188 - h + j * 14, x + 9 + i * 9, 195 - h + j * 14], fill=(g + 45, g + 38, g + 20)) for i in range(max(1, (w - 8) // 9)) for j in range(max(1, (h - 12) // 14))]; x += w + int(r.integers(0, 6))
    return worn(im.filter(ImageFilter.GaussianBlur(.7)), seed, .3)
def window(R, a, b, y0, y1, n, z=.16):   # in the front whose outside is z = 0 of the present frame, from x = a to b (a < b): steel, glass, daylight
    for i in range(n + 1): x = a + (b - a) * i / n; R.box(x, y0, z, .06 if i in (0, n) else .045, y1 - y0, .07, 'steel', bevel=.006); R.box(x, y0, z - .04, .06 if i in (0, n) else .045, y1 - y0, .012, 'out:steel', bevel=.002)
    for y in (y0, y1 - .06): R.box((a + b) / 2, y, z, b - a, .06, .07, 'steel', bevel=.006); R.box((a + b) / 2, y, z - .04, b - a, .06, .012, 'out:steel', bevel=.002)
    R.glass((b, y0, z), (a, y0, z), (a, y1, z), (b, y1, z)); R.window((a, y0, .02), (b, y0, .02), (b, y1, .02), (a, y1, .02), bars=(n, 1)); R.box((a + b) / 2, y0 - .03, .29, b - a + .1, .035, .26, 'steel', bevel=.008)
def make():
    R = Room('diner', at=(1969.36, 4405.015, -2.53253), props=['food', 'home'], h=C, name="Nell's Diner"); r = R.rng; S = lambda: R.frame(-W, 0, 0, A)
    R.hole = dict(w=13.83, h=H); m = (-W + sn * 8.02, cs * 8.02); R.side(m[0], m[1], A + PI / 2, 16.05, H); R.inside = (np.array([-13.9, .05, .35]), np.array([6.5, C - .05, 19.2])); R.probe = tuple(np.array([-W, 0, 0]) + rot(A) @ np.array([4.2, 1.6, 4.2]))
    R.prints['menu'] = (menupic(), (110, 160)); tile = (1.25, 'subway', '#efe8d6', '#8e1c1a')
    # ------------------------------------------------ the front with the door (x to the left, z = 0 the street)
    w1, dr, w2, kw = (-6.25, -3.85), (-3.6, -2.55), (-2.3, 1.9), (3.5, 5.9); y0, y1 = .92, 2.78; ob = ('out:brickwall', '#7a4438')
    a = XR(8.6); U = lambda x: a - x; R.wall((a, .3), (XR(.3), .3), 'plaster', CREAM, dado=tile, th=.3, back=ob, jamb=('steel', None), holes=[(U(w2[1]), U(w2[0]), y0, y1, 'win'), (U(dr[1]), U(dr[0]), 0, 2.5), (U(w1[1]), U(w1[0]), y0, y1, 'win')])
    k0 = XR(12.0); U = lambda x: k0 - x; R.wall((k0, .3), (XR(8.75), .3), 'whitetiles', '#e9e6dc', th=.3, back=ob, jamb=('steel', None), holes=[(U(kw[1]), U(kw[0]), 1.7, y1, 'win')])
    window(R, *w1, y0, y1, 2); window(R, *w2, y0, y1, 3); window(R, *kw, 1.7, y1, 3)
    door(R, 'street', -3.075, .15, PI, 1.0, 2.2, 'street', '#c9ccca', 'steel', side=1, swing=-1.5); R.box(-3.075, 2.2, .15, 1.05, .05, .1, 'steel', bevel=.004); R.glass((-2.55, 2.25, .15), (-3.6, 2.25, .15), (-3.6, 2.5, .15), (-2.55, 2.5, .15)); R.window((-3.6, 0.1, .02), (-2.55, .1, .02), (-2.55, 2.5, .02), (-3.6, 2.5, .02)); R.box(-3.075, -.02, .15, 1.05, .028, .32, 'steel', bevel=.004)
    def dress(R, x0, x1, holes, neons, ends):   # the outside of a front: enamel below, ribbed steel, a canopy with lamps, neon on it. x0 < x1
        xs = [x0] + [v for h in sorted(holes) for v in h] + [x1]
        for i in range(0, len(xs), 2):
            p, q = xs[i], xs[i + 1]
            if q - p > .04: R.box((p + q) / 2, 0, -.02, q - p, 2.95, .05, 'out:paint', '#7f1916', bevel=.004); [R.box((p + q) / 2, y, -.05, q - p, .022, .016, 'out:chrome', bevel=.004) for y in (.86, .8, .74, 2.8)]
        for h in holes:
            if h in ends: continue
            R.box((h[0] + h[1]) / 2, 0, -.02, h[1] - h[0], ends.get('low', {}).get(h, y0) - .03, .05, 'out:paint', '#7f1916', bevel=.004); [R.box((h[0] + h[1]) / 2, y, -.05, h[1] - h[0], .022, .016, 'out:chrome', bevel=.004) for y in (.8, .74)]
        R.box((x0 + x1) / 2, 0, -.05, x1 - x0, .12, .04, 'out:granite', '#3a3836', bevel=.004); R.box((x0 + x1) / 2, 2.8, -.02, x1 - x0, .3, .06, 'out:steel', bevel=.004)
        R.box((x0 + x1) / 2, 3.06, -.24, x1 - x0, .09, .5, 'out:steel', bevel=.012); R.box((x0 + x1) / 2, 3.15, -.18, x1 - x0, .8, .38, 'out:paint', '#d9cfb6', bevel=.02); R.box((x0 + x1) / 2, 3.95, -.2, x1 - x0, .07, .44, 'out:steel', bevel=.012); [R.box((x0 + x1) / 2, y, -.375, x1 - x0, .02, .012, 'out:chrome', bevel=.003) for y in (3.2, 3.26, 3.84, 3.9)]
        for s, x, h, col in neons:
            sh = sign(int(neonw(s, h) * 190 + 60), int(h * 230), '#d9cfb6', [], seed=2); w = neonw(s, h); dk = '#7f1916'; u = x + w / 2
            for c in s:   # painted letters behind the tubes, so the sign can be read by day
                cw, st = STROKES[c]
                for kk in st:
                    for (p, q), (p2, q2) in zip(kk, kk[1:]):
                        P0, P1 = np.array([u - p * h, 3.55 + (q - .5) * h]), np.array([u - p2 * h, 3.55 + (q2 - .5) * h]); L = np.linalg.norm(P1 - P0); t = (P1 - P0) / max(L, 1e-6); n = np.array([-t[1], t[0]]) * h * .085; e = t * h * .06; c4 = [P0 - e + n, P1 + e + n, P1 + e - n, P0 - e - n]
                        if (c4[1][0] - c4[0][0]) * (c4[2][1] - c4[0][1]) - (c4[1][1] - c4[0][1]) * (c4[2][0] - c4[0][0]) > 0: c4 = c4[::-1]
                        R.quad(*[(v[0], v[1], -.376) for v in c4], 'out:paint', dk)
                u -= (cw + .24) * h
            neon(R, s, x, 3.55, -.376, PI, h, col, r=.011, off=.03, out=True, glow=7)
        for i in range(4): x = x0 + (x1 - x0) * (i + .5) / 4; R.cyl(x, 3.052, -.3, .07, .01, 'out:paint', '#ffe2b8', 12, glow=6); k = lin('#ffdcae'); p = R._p((x, 3.0, -.55)); R.signs.append([*[round(float(v), 3) for v in p], .75, *[round(float(v), 3) for v in k / k.max()]])
    dress(R, -W + .1, W, [w1, dr, w2, kw], [("NELL'S", 1.7, .5, '#ff4a30'), ('DINER', -1.2, .5, '#ff4a30'), ('24 HOURS', -5.0, .24, '#63d8ff')], {dr: 1, 'low': {kw: 1.7}})
    im, d = pic(300, 420, '#f3e7c6'); d.rectangle([12, 12, 288, 408], outline='#8e1c1a', width=6); text(d, (150, 60), 'TODAY', font('AlfaSlabOne', 44), '#8e1c1a'); [text(d, (150, 125 + i * 52), t, font('Oswald', 32), '#3a2018') for i, t in enumerate(('Split pea soup', 'Meatloaf & mash', 'Tuna melt', 'Cherry pie', 'Bottomless cup'))]; f = R.decal(im, (2.95, 1.0, -.05), (2.3, 1.0, -.05), (2.3, 1.9, -.05), (2.95, 1.9, -.05), size=(200, 280)); f.out = True
    # ------------------------------------------------ the side street's front, and the room itself
    with S():
        sw = [(.62 + 1.9 * i, 2.42 + 1.9 * i) for i in range(5)]; sd = (12.7, 13.72); hw = (14.3, 15.4)
        R.wall((.3, FR(.3)), (.3, 11.2), 'plaster', CREAM, dado=tile, th=.3, back=ob, jamb=('steel', None), holes=[(p - FR(.3), q - FR(.3), y0, y1, 'win') for p, q in sw])
        R.wall((.3, 11.35), (.3, 15.75), 'paint', '#cdd1bd', th=.3, back=ob, jamb=('paint', '#4d5a50'), skirt=(.12, '#4d5a50'), holes=[(sd[0] - 11.35, sd[1] - 11.35, 0, 2.2), (hw[0] - 11.35, hw[1] - 11.35, 1.7, y1, 'win')])
        with R.frame(0, 0, 8.02, PI / 2):   # as you look at it from the side street: x to the left, z in. Its x is 8.02 - z of S
            t = lambda q: (8.02 - q[1], 8.02 - q[0])
            for q in sw: window(R, *t(q), y0, y1, 1)
            window(R, *t(hw), 1.7, y1, 2); ts = t(sd); tw = [t(q) for q in sw]
            dress(R, -8.03, 7.92, tw + [ts, t(hw)], [('DINER', 4.6, .5, '#ff4a30'), ('COFFEE', .4, .36, '#63d8ff'), ('PIE', -3.6, .5, '#ffb43c')], {ts: 1, 'low': {t(hw): 1.7}})
            door(R, 'side', sum(ts) / 2, .15, PI, 1.0, 2.18, 'steel', '#6d2320', side=1, swing=1.45); R.box(sum(ts) / 2, -.02, .15, 1.02, .026, .3, 'steel', bevel=.004)
            R.box(-8.0, 0, .1, .1, 2.95, .3, 'out:brickwall', '#7a4438', bevel=.004)
        R.lathe([(.17, 0), (.17, H - 1.0)], .11, 0, .06, 'out:steel', None, 16)   # the corner itself
        R.wall((.3, 11.2), (8.6, 11.2), 'plaster', MINT, dado=tile, holes=[(4.6, 5.55, 0, 2.12)], back=('paint', '#cdd1bd'), jamb=('paint', '#5a2a22'))
        R.wall((8.6, 11.2), (8.6, FR(8.6)), 'subway', '#efe8d6', holes=[(.6, 1.55, 0, 2.12), (5.2, 8.2, 1.12, 1.72, 'win')], back=('whitetiles', '#e9e6dc'), jamb=('steel', None))
        R.wall((8.75, 11.2), (12, 11.2), 'whitetiles', '#e9e6dc', holes=[(1.7, 2.65, 0, 2.12)], back=('plaster', '#a9aca0'), jamb=('steel', None)); R.wall((12, 11.2), (12, FR(12)), 'whitetiles', '#e9e6dc')
        R.wall((.3, 15.75), (6.6, 15.75), 'paint', '#cdd1bd', skirt=(.12, '#4d5a50')); R.wall((6.6, 15.75), (6.6, 11.35), 'paint', '#cdd1bd', skirt=(.12, '#4d5a50'), holes=[(.5, 1.45, 0, 2.12)], back=('plaster', '#a9aca0'), jamb=('paint', '#4d5a50'))
        R.wall((6.75, 15.75), (12, 15.75), 'paintbrick', '#c4c1b4'); R.wall((12, 15.75), (12, 11.35), 'paintbrick', '#c4c1b4'); R.box(8.675, 0, 11.35, .3, C, .02, 'plaster', '#a9aca0', bevel=0)
        f = lambda p: FR(p, 0) + .02
        R.poly([(0, f(0)), (0, 11.275), (8.675, 11.275), (8.675, f(8.675))], 0, 'check', '#8f8a7e'); R.poly([(8.675, f(8.675)), (8.675, 11.275), (12, 11.275), (12, f(12))], 0, 'vinyl', '#9a5f4a'); R.poly([(0, 11.275), (0, 15.75), (6.675, 15.75), (6.675, 11.275)], 0, 'planks', '#7a5a3e'); R.poly([(6.675, 11.275), (6.675, 15.75), (12, 15.75), (12, 11.275)], 0, 'concrete', '#8b8a84')
        R.poly([(.3, FR(.3)), (.3, 11.2), (8.6, 11.2), (8.6, FR(8.6))], C, 'ceiling', '#e9e5d9', up=False); R.poly([(8.75, FR(8.75)), (8.75, 11.2), (12, 11.2), (12, FR(12))], C, 'ceiling', '#d9d6cb', up=False); R.poly([(.3, 11.35), (.3, 15.75), (6.6, 15.75), (6.6, 11.35)], C, 'plaster', '#c9c6b8', up=False); R.poly([(6.75, 11.35), (6.75, 15.75), (12, 15.75), (12, 11.35)], C, 'plaster', '#b9b6aa', up=False)
        # ---- booths, tables, counter
        for i in range(5):
            z = 1.52 + 1.9 * i; booth(R, z, .31, RED); caddy(R, .5, z, PI / 2); pendant(R, .95, C, z, 1.45, .17, '#8e1c1a', .75, '#ffd49a')
            if i in (1, 3): mug(R, 1.05, .753, z - .16); plate(R, 1.25, .753, z + .15)
        for i, z in enumerate((2.3, 5.1, 7.9)):
            dtable(R, 3.35, z, .85, .85); caddy(R, 3.35, z, .3 * i, .753)
            for k in range(4): b = k * PI / 2; o = .62 + .08 * r.random(); dchair(R, 3.35 + o * math.sin(b), z + o * math.cos(b), b + PI + (r.random() - .5) * .35, RED)
        z0, z1 = -1.5, 8.9; zm, L = (z0 + z1) / 2, z1 - z0
        R.box(6.12, .1, zm, .46, .88, L, 'quilt', None, bevel=.004, skip='bt', surfs={'e': ('steel', '#9a9d9b')}); R.box(6.12, 0, zm, .4, .1, L - .05, 'rubber', '#1a1a1a', bevel=0); R.box(6.02, .98, zm, .78, .045, L + .06, 'chrome', bevel=.012); R.box(6.02, .9835, zm, .765, .043, L + .045, 'laminate2', '#d9d3c2', bevel=.002, skip='b'); R.box(5.87, .12, zm, .05, .05, L, 'chrome', bevel=.01); R.solid(6.05, 0, zm, .7, 1.03, L, 0, 'metal', cover=True); R.tube([(5.72, .2, z0 + .1), (5.72, .2, z1 - .1)], .02, 'chrome', n=8)
        for i in range(9): stool(R, 5.28, -.75 + 1.1 * i, RED)
        for i, z in enumerate((.35, 2.6, 4.75, 7.0)): caddy(R, 6.0, z, PI / 2, 1.026)
        mug(R, 5.85, 1.026, 1.5); plate(R, 5.86, 1.026, 1.75); mug(R, 5.85, 1.026, 6.1); R.prop('strawberry_chocolate_cake', 6.05, 1.026, 3.7); R.lathe([(0, 0), (.17, 0), (.17, .012), (.02, .02)], 6.05, 1.02, 3.7, 'chrome', None, 18)
        # the end by the window: the till and the pastry case
        R.box(7.0, 0, -1.35, 1.1, .95, .5, 'quilt', None, bevel=.004); R.box(7.0, .95, -1.35, 1.14, .04, .54, 'laminate2', '#d9d3c2', bevel=.006); R.solid(7.0, 0, -1.35, 1.1, 1.0, .5, 0, 'metal', cover=True); R.prop('CashRegister_01', 6.05, 1.026, -.95, -PI / 2, s=.72)
        for y in (.0, .2, .4): R.box(7.0, .99 + y, -1.35, 1.04, .008, .42, 'steel', bevel=0)
        for sx in (-.52, .52): R.box(7.0 + sx, .99, -1.35, .02, .42, .44, 'chrome', bevel=.002)
        R.glass((6.5, 1.0, -1.57), (7.5, 1.0, -1.57), (7.5, 1.4, -1.57), (6.5, 1.4, -1.57)); R.spot((7.0, 1.38, -1.35), (0, -1, 0), .35, '#ffe2b8', 80, .5, .05, 'A'); R.prop('croissant', 6.7, 1.0, -1.4, .4); R.prop('croissant', 6.88, 1.0, -1.32, 1.2); R.prop('carrot_cake', 7.25, 1.0, -1.35); R.prop('hamburger_buns', 6.8, 1.2, -1.35, .2)
        # the back bar
        z0, z1 = -1.2, 9.3; zm, L = (z0 + z1) / 2, z1 - z0; R.box(8.28, .1, zm, .62, .8, L, 'steel', '#b9bcba', bevel=.004, skip='be'); R.box(8.3, 0, zm, .55, .1, L, 'rubber', '#1a1a1a', bevel=0); R.box(8.27, .9, zm, .66, .035, L, 'steel', bevel=.006); R.solid(8.28, 0, zm, .64, .94, L, 0, 'metal')
        for i in range(10): z = z0 + (i + .5) * L / 10; R.box(7.966, .16, z, .012, .68, L / 10 - .03, 'steel', bevel=.004); R.tube([(7.95, .74, z - .12), (7.93, .74, z - .12), (7.93, .74, z + .12), (7.95, .74, z + .12)], .007, 'chrome', n=5)
        for z in (.2, .75):   # two coffee urns
            R.lathe([(0, 0), (.17, 0), (.17, .05), (.15, .06), (.15, .5), (.13, .55), (.03, .6), (.02, .64), (0, .65)], 8.3, .935, z, 'chrome', None, 18); R.tube([(8.15, 1.03, z), (8.09, 1.03, z), (8.09, .99, z)], .012, 'chrome', n=6); R.box(8.145, 1.2, z, .012, .16, .05, 'plastic', '#2c170c', bevel=.002)
        R.box(8.3, .935, 1.55, .42, .42, .4, 'steel', bevel=.015); [R.lathe([(0, 0), (.06, 0), (.085, .05), (.08, .11), (.05, .15), (.055, .16)], 8.1 if j else 8.32, .94 if j else 1.36, 1.55 + s * .1, 'plastic', '#3a2014', 12) for s in (-1, 1) for j in (0, 1)]
        R.box(8.32, .935, 6.75, .4, .62, .75, 'steel', bevel=.02); [R.box(8.1, 1.3, 6.47 + i * .14, .05, .12, .09, 'plastic', c, bevel=.006) for i, c in enumerate(('#8e1c1a', '#c96a1c', '#4a7a3a', '#2f5d8a', '#e4dfd0'))]; R.prop('electric_stove' if False else 'vintage_microwave', 8.33, .935, 8.0, -PI / 2); R.prop('carrot_cake', 8.2, .935, 2.35); R.prop('jug_01', 8.25, .935, 5.95, .8)
        for y in (1.42, 1.78):   # shelves with glasses and cups
            for z0_, z1_ in ((-1.1, 2.7), (6.3, 9.2)):
                R.box(8.44, y, (z0_ + z1_) / 2, .28, .025, z1_ - z0_, 'steel', bevel=.003)
                for i in range(int((z1_ - z0_) / .13)):
                    z = z0_ + .1 + i * .13
                    if y == 1.42 and abs(z - 6.75) < .5 or r.random() < .15: continue
                    if (i // 5) % 2: R.lathe([(.03, 0), (.036, .1), (.033, .1)], 8.42, y + .025, z, 'chrome' if False else 'plastic', '#c4d0cc', 8)
                    else: [R.lathe([(.03, 0), (.041, .02), (.041, .07), (.036, .07)], 8.42, y + .025 + k * .055, z, 'plastic', '#ece6d8', 9) for k in range(1 + int(r.random() * 2.5))]
        m1 = [('Two eggs any style', '6.50'), ('Buttermilk stack', '7.25'), ('Corned beef hash', '9.00'), ('Challah French toast', '8.50'), ('Western omelette', '9.25'), ('Oatmeal', '4.50'), ('Home fries', '3.75'), ('Bagel & a schmear', '3.50')]; m2 = [('Hamburger deluxe', '10.50'), ('Tuna melt', '9.75'), ('Pastrami on rye', '13.00'), ('Grilled cheese', '7.00'), ('Matzo ball soup', '6.25'), ('Greek salad', '9.50'), ('Meatloaf & mash', '12.50'), ('Egg cream', '3.75')]; m3 = [('Apple pie', '4.50'), ('Cherry pie', '4.50'), ('Cheesecake', '5.50'), ('Rice pudding', '3.75'), ('Coffee', '1.75'), ('Milkshake', '6.00')]
        for t_, m_, z, w in (('BREAKFAST', m1, .9, 1.7), ('BURGERS & SANDWICHES', m2, 4.5, 1.9), ('PIE & COFFEE', m3, 7.75, 1.6)): R.box(8.55, 2.18, z, .09, .94, w + .06, 'steel', bevel=.01); wallpic(R, board(t_, m_), 8.505, 2.65, z, w, .86, -PI / 2, off=.003, glow=.7); R.lamp((8.44, 2.3, z - w / 2), (8.44, 2.3, z + w / 2), (8.44, 3.0, z + w / 2), (8.44, 3.0, z - w / 2), .22, '#ffe9c4', 'A', show=False)
        neon(R, 'EAT', 8.6, 2.65, -1.35, -PI / 2, .5, '#ff4a30', off=.05, light=.8); neon(R, 'COFFEE', 3.0, 2.72, 11.2, PI, .26, '#63d8ff', off=.04, light=.6)
        for i in range(7): z = -.6 + 1.45 * i; pendant(R, 6.0, C, z, .95, .15, CREAM, .5, '#ffe0b4', shape='globe')
        for z in (.6, 3.7, 6.8, 9.6):   # light panels in the ceiling
            x = 3.6; R.box(x, C - .02, z, .66, .025, 1.26, 'paint', '#eeeade', bevel=.004); R.lamp((x - .3, C - .022, z - .6), (x + .3, C - .022, z - .6), (x + .3, C - .022, z + .6), (x - .3, C - .022, z + .6), 2.1, '#fff0dc')
        # the wall at the far end: pictures, a clock, the doors, the jukebox
        for i in range(5): picture(R, photo(20 + i), 1.5 + (i % 3) * .78, 1.72 + (i // 3) * .55 + .04 * (i % 2), 11.2, .56, .42, PI, size=(200, 150), key=f'ph{i}')
        door(R, 'back', 5.375, 11.275, PI, .95, 2.1, 'glazed', '#5a2a22', side=-1, sign=sign(260, 90, '#5a2a22', [('PRIVATE', 'Oswald', '#e8d9ae', .5, .6)])); frame(R, 5.375, 11.275, PI, .95, 2.1, tint='#5a2a22')
        door(R, 'restroom', 7.55, 11.17, PI, .85, 2.08, 'flush', '#5a2a22', side=1, lock='Out of order', both=False); R.box(7.55, 2.08, 11.17, 1.0, .08, .06, 'paint', '#4a211b', bevel=.006); [R.box(7.55 + s * .465, 0, 11.17, .08, 2.08, .06, 'paint', '#4a211b', bevel=.006) for s in (-1, 1)]; wallpic(R, sign(220, 160, '#f3e7c6', [('OUT OF ORDER', 'PermanentMarker', '#8e1c1a', .3, .26), ('since 1987', 'Caveat', '#3a2018', .7, .3)], seed=9), 7.55, 1.5, 11.145, .3, .22, PI, off=.004)
        exitsign(R, 5.375, 2.42, 11.2, PI); R.prop('wall_clock', 6.55, 2.55, 11.17, PI)
        with R.frame(1.05, 0, 10.72, PI):   # the jukebox
            R.box(0, 0, 0, .86, .9, .56, 'walnut', '#5a2a1c', bevel=.02); R.box(0, .08, .285, .6, .5, .02, 'chrome', bevel=.01); [R.box(-.25 + i * .1, .1, .298, .05, .46, .012, 'iron', '#2a2422', bevel=.002) for i in range(6)]
            arc = [(.43 * math.cos(t), .9 + .56 * math.sin(t)) for t in np.linspace(0, PI, 15)]
            for q, qn in zip(arc, arc[1:]): R.quad((q[0], q[1], .28), (q[0], q[1], -.28), (qn[0], qn[1], -.28), (qn[0], qn[1], .28), 'walnut', '#5a2a1c'); R.quad((0, .9, .27), (q[0], q[1], .27), (qn[0], qn[1], .27), (0, .9, .27), 'paint', '#f4c06a', glow=.9, lamp='A')
            for rr, c in ((.40, '#ff5a38'), (.35, '#ffc04a'), (.30, '#5ad0a0')): R.tube([(rr * math.cos(t), .92 + rr * 1.28 * math.sin(t), .29) for t in np.linspace(0, PI, 13)], .018, 'paint', c, n=6, glow=3, lamp='A')
            [R.tube([(s * .4, .12, .29), (s * .4, .92, .29)], .02, 'paint', '#ff5a38', n=6, glow=3, lamp='A') for s in (-1, 1)]; R.box(0, .66, .3, .62, .2, .06, 'chrome', bevel=.012, tilt=-.4); R.lamp((-.35, .5, .36), (.35, .5, .36), (.35, 1.3, .36), (-.35, 1.3, .36), .9, '#ffa050', 'A', show=False); R.solid(0, 0, 0, .86, 1.46, .6, 0, 'wood', cover=True)
        R.prop('potted_plant_01', 2.35, 0, 10.85, .4, solid='wood'); R.prop('standing_chalkboard_01', 4.6, 0, -1.0, 2.6 + PI)
        # ---- the kitchen
        R.box(11.58, .12, 5.2, .8, .78, 5.4, 'steel', '#a9acaa', bevel=.006, skip='be'); R.box(11.58, .9, 5.2, .82, .03, 5.4, 'steel', bevel=.004); R.box(11.98, .9, 5.2, .03, .9, 5.4, 'steel', bevel=0); R.solid(11.58, 0, 5.2, .82, .94, 5.4, 0, 'metal', cover=True); R.box(11.56, .93, 3.9, .7, .05, 1.8, 'iron', '#2f2d2b', bevel=.008)
        for i in range(6): z = 2.75 + i * .98; R.box(11.17, .2, z, .012, .6, .9, 'steel', bevel=.006); R.tube([(11.15, .7, z - .3), (11.12, .7, z - .3), (11.12, .7, z + .3), (11.15, .7, z + .3)], .01, 'steel', n=5); [R.cyl(11.16, .84, z - .3 + j * .2, .02, .02, 'plastic', '#1f1d1c', n=8) for j in range(4)]
        for i in range(4): R.lathe([(.1, 0), (.12, .012), (.1, .02), (.06, .016)], 11.4 + .34 * (i % 2), .93, 5.5 + .4 * (i // 2), 'iron', '#1f1d1c', 12)
        R.prop('pot_enamel_01', 11.4, .955, 5.5); R.prop('brass_pan_01', 11.74, .955, 5.9, 1.0); R.box(11.56, .93, 7.1, .5, .02, .8, 'steel', bevel=0); [R.box(11.56, .93, 6.92 + i * .36, .34, .06, .28, 'steel', '#6a6c6a', bevel=.01) for i in range(2)]
        P = [(10.95, 2.05), (10.95, 2.25), (11.3, 2.75), (12.0, 2.75), (12.0, 2.05)]   # the hood
        for (a_, b_), (c_, d_) in zip(P[:3], P[1:]): R.quad((a_, b_, 2.4), (a_, b_, 8.0), (c_, d_, 8.0), (c_, d_, 2.4), 'steel')
        for z, s in ((2.4, -1), (8.0, 1)): R.box(11.65, 2.05, z, .7, .7, .01, 'steel', bevel=0); 
        R.box(11.6, 2.75, 5.2, .5, C - 2.75, .9, 'steel', bevel=.004); [strip(R, 11.45, 2.2, z, 0, .9, 7, '#fff0d6', n=1) for z in (3.8, 6.6)]
        R.box(9.1, .86, 4.6, .66, .04, 5.0, 'steel', bevel=.004); R.box(9.1, .25, 4.6, .62, .03, 4.96, 'steel', bevel=.002); [R.tube([(9.1 + sx * .29, 0, 4.6 + z), (9.1 + sx * .29, .86, 4.6 + z)], .02, 'steel', n=6) for sx in (-1, 1) for z in (-2.4, 0, 2.4)]; R.solid(9.1, 0, 4.6, .66, .9, 5.0, 0, 'metal', cover=True); R.box(8.68, 1.1, 4.5, .5, .025, 3.0, 'steel', bevel=.004)
        for z in (3.5, 4.4, 5.3): plate(R, 8.62, 1.125, z); R.lathe([(.09, 0), (.03, .09), (.01, .1)], 8.68, 1.58, z, 'steel', None, 12); R.spot((8.68, 1.56, z), (0, -1, 0), .28, '#ffb070', 70, .5, .03, 'A')
        R.prop('wooden_cutting_board', 9.1, .9, 3.2, .3); R.prop('yellow_onion', 9.05, .9, 3.6); R.prop('yellow_onion', 9.18, .9, 3.7, 1.0); R.prop('lemon', 9.0, .9, 3.85); R.prop('long_life_food', 9.0, .28, 5.8, .3); R.prop('hamburger_buns', 9.1, .9, 6.2, 1.2); R.prop('plastic_container', 9.05, .28, 3.4)
        with R.frame(11.6, 0, -2.6, -PI / 2):   # the fridge
            R.box(0, .1, 0, 1.5, 2.0, .78, 'steel', bevel=.012, solid='metal', cover=True); [(R.box(s * .37, .2, .4, .72, 1.85, .03, 'steel', bevel=.01), R.tube([(s * .06, .8, .42), (s * .06, .8, .46), (s * .06, 1.4, .46), (s * .06, 1.4, .42)], .012, 'chrome', n=6)) for s in (-1, 1)]
        R.box(11.6, .82, .1, .7, .05, 2.2, 'steel', bevel=.004); R.box(11.6, .5, .1, .6, .32, 1.7, 'steel', '#8d9090', bevel=.01); [R.tube([(11.3 + .6 * i, 0, z), (11.3 + .6 * i, .82, z)], .02, 'steel', n=6) for i in (0, 1) for z in (-.9, 1.1)]; R.tube([(11.9, .87, .1), (11.9, 1.25, .1), (11.6, 1.32, .1), (11.55, 1.15, .1)], .014, 'chrome', n=7); R.solid(11.6, 0, .1, .7, .88, 2.2, 0, 'metal', cover=True); R.box(11.85, 1.55, .1, .28, .02, 2.2, 'steel', bevel=0); [R.lathe([(.1, 0), (.12, .16), (.115, .16)], 11.84, 1.57, -.7 + i * .32, 'steel', None, 12) for i in range(5)]
        for z in (-2.2, 1.6, 9.2): strip(R, 10.2, C, z, 0, 1.2, 9, '#f2f4ea')
        door(R, 'kitchen', 8.675, 10.125, PI / 2, .95, 2.1, 'wired', '#b9bcba', 'steel', side=-1); door(R, 'pantry', 10.925, 11.275, PI, .95, 2.1, 'flush', '#a9aca0', side=1); frame(R, 10.925, 11.275, PI, .95, 2.1, tint='#8f9288')
        # ---- the back room
        R.lathe([(0, 0), (.3, 0), (.3, .02), (.06, .06), (.045, .1), (.045, .7), (.2, .72)], 3.3, 0, 13.6, 'iron', '#2b2a28', 14); R.lathe([(0, .72), (.62, .72), (.63, .735), (.62, .755), (0, .755)], 3.3, 0, 13.6, 'walnut', '#6b452c', 24); R.solid(3.3, 0, 13.6, 1.0, .76, 1.0, .4, 'wood', cover=True)
        for k in range(5): b = .4 + k * 2 * PI / 5; dchair(R, 3.3 + .92 * math.sin(b), 13.6 + .92 * math.cos(b), b + PI + (r.random() - .5) * .4, '#3f5a4c')
        mug(R, 3.0, .757, 13.4); mug(R, 3.6, .757, 13.85); R.prop('chess_set', 3.35, .757, 13.55, .3); pendant(R, 3.3, C, 13.6, 1.25, .26, '#2f4a3c', 1.4, '#ffd9a0')
        R.prop('metal_office_desk', 1.1, 0, 15.25, PI, solid='wood', cover=True); lo, hi = R.size('metal_office_desk'); top = float(hi[1]); R.prop('classic_laptop', 1.0, top, 15.3, PI + .2); R.prop('desk_lamp_arm_01', 1.6, top, 15.45, 2.4); R.spot((1.5, top + .42, 15.3), (-.1, -1, -.1), .5, '#ffd49a', 60, .5, .04, 'A'); R.prop('clipboard', .7, top, 15.15, .4); R.prop('binder_notebook', 1.35, top, 15.1, 2.8)
        cb, d = pic(520, 330, '#b08a5a'); [(d.rectangle([x, y, x + w, y + h], fill=c), d.ellipse([x + w / 2 - 4, y + 3, x + w / 2 + 4, y + 11], fill='#b32318')) for x, y, w, h, c in ((20, 24, 110, 80, '#efe9da'), (150, 14, 90, 120, '#dfe6d4'), (262, 34, 120, 86, '#f4e6b8'), (402, 20, 96, 130, '#efe9da'), (30, 128, 90, 120, '#e8d2c8'), (142, 160, 130, 90, '#efe9da'), (300, 148, 80, 110, '#cfdbe4'), (402, 176, 100, 90, '#f4e6b8'))]; [text(d, p, t, font('Caveat', 25), '#3a2018') for p, t in (((75, 66), 'Rent: Friday'), ((322, 78), 'Pies x 12'), ((207, 206), 'Gus owes $14'), ((452, 90), 'Fix the'), ((452, 116), 'ice maker'))]
        picture(R, cb, 2.6, 1.6, 15.75, 1.5, .95, PI, mat=0, size=(420, 270)); picture(R, photo(31), 4.7, 1.7, 15.75, .8, .6, PI, size=(220, 165), key='ph9'); R.prop('Sofa_01', 5.0, 0, 11.95, 0, solid='cloth', cover=True) if False else None
        books(R, 5.6, 1.2, 15.6, PI, .7, 4); R.box(5.6, 1.17, 15.6, .9, .03, .25, 'oldplanks', '#6b452c', bevel=.004); radiator(R, .36, 14.85, PI / 2, .9); door(R, 'store', 6.675, 14.775, PI / 2, .95, 2.1, 'panel', '#4d5a50', side=1); frame(R, 6.675, 14.775, PI / 2, .95, 2.1, tint='#4d5a50')
        # the old floor safe Nell keeps the takings in
        R.box(5.95, .04, 12.0, .62, .8, .6, 'paint', '#27332e', bevel=.012, solid='metal', cover=True); 
        with R.part('safe', (5.65, .1, 11.75), kind='safe'):
            with R.frame(5.62, .1, 12.0, -PI / 2): R.box(0, 0, .0, .5, .68, .05, 'paint', '#2f3f38', bevel=.01); R.cyl(0, 0, 0, .001, .001, 'chrome'); R.tube([(.0, .42, .025), (.0, .42, .06)], .045, 'chrome', n=16); R.tube([(-.13, .3, .025), (-.13, .3, .07)], .012, 'chrome', n=6); R.tube([(-.13, .22, .07), (-.13, .38, .07)], .01, 'chrome', n=6)
        # ---- the store
        for i, z in enumerate((12.4, 14.4)):
            hs = rack(R, 11.7, z, -PI / 2, 1.8, .5, 2.0, 4)
            for j, y in enumerate(hs[:3]):
                for k in range(3):
                    zz = z - .6 + k * .6 + (r.random() - .5) * .1; q = (i * 7 + j * 3 + k) % 5
                    if q < 3: cardbox(R, 11.7, y, zz, .36 + .08 * r.random(), .24 + .1 * r.random(), .4, PI / 2 + (r.random() - .5) * .2)
                    elif q == 3: R.prop('russian_food_cans_01', 11.65, y, zz, r.random() * 6)
                    else: R.prop('long_life_food', 11.65, y, zz, r.random())
        with R.frame(8.6, 0, 15.45, PI):   # the walk-in cooler's door
            R.box(0, 0, -.1, 1.5, 2.5, .3, 'steel', bevel=.01, solid='metal'); R.box(0, .1, .08, .95, 2.1, .09, 'steel', bevel=.02); R.box(.38, 1.0, .15, .05, .3, .05, 'chrome', bevel=.012); [R.box(-.47, y, .14, .08, .16, .04, 'chrome', bevel=.01) for y in (.4, 1.8)]
        R.prop('plastic_crate_02', 7.2, 0, 11.75, .2, solid='wood', cover=True); R.prop('plastic_crate_02', 7.22, .3, 11.77, .35); R.prop('trashbag', 9.6, 0, 11.8, 1.1); R.prop('all_purpose_cleaner', 10.0, 0, 15.5); R.prop('bleach_bottle', 10.15, 0, 15.55); strip(R, 9.4, C, 13.5, 0, 1.2, 20, '#eef0e6'); strip(R, 1.6, C, 13.4, 0, 1.2, 12, '#fff0dc'); strip(R, 5.2, C, 13.4, 0, 1.2, 12, '#fff0dc')
        # what burns when it is shut
        R.spot((8.3, 1.4, 1.0), (-.6, -1, 0), 1.0, '#ffd9a0', 80, .5, .06, 'B'); R.spot((10.2, 3.1, 9.0), (0, -1, 0), 1.6, '#e6ecff', 80, .5, .06, 'B'); R.spot((5.4, 2.9, 11.0), (0, -1, -.6), 1.0, '#ff9a80', 80, .5, .06, 'B')
        # wear
        for a_, b_ in (((.3, FR(.3)), (.3, 11.2)), ((.3, 11.2), (5.0, 11.2)), ((12, 11.2), (12, FR(12)))): footdirt(R, a_, b_)
        stain(R, tracks(400, 300, 4, .3), 2.35, 5, 1.1, 10, y=.003); R.box(1.0, 0, FR(1.0) + .0, .01, .01, .01, 'rubber', '#101010', bevel=0) if False else None
        camera(R, 'cam0', 8.55, 3.05, 9.0, -PI / 2 - .5); switch(R, 5.0, 1.2, 11.35, 0)
        P = lambda n, x, z, yaw, **k: R.point(n, x, 0, z, yaw, **k)
        P('counter', 7.2, 3.6, -PI / 2, kind='stand'); P('till', 7.0, -.6, -PI / 2, kind='stand'); P('cook', 10.4, 4.4, PI / 2, kind='stand'); P('booth', 2.05, 3.0, 0, kind='stand'); P('booth2', 2.05, 4.1, PI, kind='stand'); P('back', 3.3, 12.2, PI, kind='stand'); P('back1', 4.9, 13.6, -PI / 2, kind='stand'); P('back2', 1.6, 13.2, PI / 2, kind='stand'); P('safe', 5.1, 12.0, PI / 2, kind='use'); P('light', 5.0, 11.8, PI, kind='use')
        for i in range(5): P(f'seat{i * 2}', 1.0, .97 + 1.9 * i, 0, kind='sit', h=.46); P(f'seat{i * 2 + 1}', 1.0, 2.07 + 1.9 * i, PI, kind='sit', h=.46)
        for i in range(9): P(f'stool{i}', 5.28, -.75 + 1.1 * i, PI / 2, kind='sit', h=.78)
    R.point('in', -3.075, 0, 1.4, 0, kind='stand'); R.point('out', -3.075, 0, -1.4, PI, kind='street')
    neon(R, 'OPEN', -.2, 2.35, .24, PI, .24, '#ff4a30', off=0, light=.0)
    return R
