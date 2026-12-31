"""The everyday shops with an inside: one shell for them all (a front with four names to choose from, a room, a back room with a door), and what stands in them. Where they are: sites.js."""
from kit import *; from stuff import *; from front import front, namesign; from art import ovoid
H, C, TOP = 3.9, 3.15, 2.95
def shell(id, W, ZP, ZE, floor, wall, band, col, names, props, dside=1, at=(0, 0, 0), metal='#33373a', stone=('out:paint', '#cfc9bb'), base='#5a5650', dado=None, font='ArchivoBlack', ceil='#e9e6dd', back=('paint', '#cfc8b6'), bd=0, trim='#7d7f80', title='', dress=(), skirt=None, crown=None):
    """W: the front's width; ZP: the partition; ZE: the end; dress: (ground, letters) for each name, over the band and under the window; dside: the end the street door is at (1: left as you walk in); bd: where along the partition its door is; skirt, crown: (height, tint) of the boards where the shop's walls meet the floor and the ceiling"""
    a, b = -W / 2 + .2, W / 2 - .2; R = Room(id, at=at, props=props, h=C, name=title or names[0]); R.hole = dict(w=W, h=H); R.inside = (np.array([a + .05, .05, .35]), np.array([b - .05, C - .05, ZE - .05])); R.probe = (0, 1.6, ZP * .5); R.a, R.b = a, b
    dr = (b - 1.32, b - .22) if dside > 0 else (a + .22, a + 1.32); win = (a + .1, b - 1.52) if dside > 0 else (a + 1.52, b - .1)
    front(R, a, b, H, C, [win], dr, wall=wall, stone=stone, base=base, wy=(.55, TOP), band=band, metal=metal, msurf='paint', trim=trim, n=2, dh=2.15, dado=dado, edge=(-W / 2, W / 2)); R.dx = sum(dr) / 2
    for i, s in enumerate(names):
        g, c = dress[i] if dress else (band, col); im = namesign(s, w=1400, h=250, bg=g, col=c, name=font, k=.72)
        with R.part(f'sign{i}', (0, TOP, 0), kind='sign'): R.box(0, TOP + .035, -.103, W - .05, .77, .006, 'out:paint', g, bevel=0); R.box(sum(win) / 2, .04, -.063, win[1] - win[0] - .06, .46, .01, 'out:paint', g, bevel=0); w = min(W - .3, .68 * 5.6); h = w / 5.6; y = TOP + .06 + (.7 - h) / 2; f = R.decal(im, (w / 2, y, -.108), (-w / 2, y, -.108), (-w / 2, y + h, -.108), (w / 2, y + h, -.108), size=(int(w * 110), int(h * 110)), glow=.45); f.out = True
    kw = dict(h=C, dado=dado, skirt=skirt, crown=crown); R.wall((a, .3), (a, ZP), *wall, **kw); R.wall((b, ZP), (b, .3), *wall, **kw); R.wall((a, ZP), (b, ZP), *wall, th=.12, back=back, holes=[(bd - .46 - a, bd + .46 - a, 0, 2.1)], **kw); R.wall((a, ZP + .12), (a, ZE), *back, h=C); R.wall((a, ZE), (b, ZE), *back, h=C); R.wall((b, ZE), (b, ZP + .12), *back, h=C)
    R.poly([(a, .25), (b, .25), (b, ZP + .06), (a, ZP + .06)], 0, *floor); R.poly([(a, ZP + .06), (b, ZP + .06), (b, ZE), (a, ZE)], 0, 'concrete', '#a5a29a'); R.poly([(a, .3), (b, .3), (b, ZE), (a, ZE)], C, 'ceiling' if ceil is None else 'paint', ceil or '#e9e6dd', up=False)
    door(R, 'back', bd, ZP + .06, 0, .88, 2.06, 'flush', '#8b8474', side=1, swing=1.4); frame(R, bd, ZP + .06, 0, .92, 2.1, .14, '#b9b2a2')
    # the back room: boxes, a mop, the box with the week's takings
    strip(R, (a + b) / 2, C, (ZP + ZE) / 2, PI / 2 if W < 5.2 else 0, 1.2, 8); strip(R, (a + b) / 2, C, ZE - .5, 0, .6, 1.5, group='B'); rack(R, b - .28, (ZP + ZE) / 2 + .1, -PI / 2, min(1.7, ZE - ZP - .3), .45, 1.9, 4); r = np.random.default_rng(len(id))
    for lv in range(3): [cardbox(R, b - .3, .14 + lv * .58, (ZP + ZE) / 2 + .1 + (i - 1) * .48, .36, .26 + r.random() * .16, .38, .1 * (r.random() - .5), ('#a8845a', '#b08d62', '#9a7850')[(i + lv) % 3]) for i in range(3) if (i + lv) % 4 != 3]
    [cardbox(R, a + .3 + (i % 2) * .42, (i // 2) * .34, ZE - .3, .38, .33, .4, .06 * (i - 1)) for i in range(4)]; R.lathe([(.15, 0), (.19, .3), (.18, .3), (.14, .03)], a + .35, 0, ZP + .5, 'plastic', '#d7b52a', 14); R.tube([(a + .35, .06, ZP + .5), (a + .14, 1.4, ZP + .4)], .013, 'oldplanks', '#b08a56', n=6); q = a + .32
    with R.frame(q, .68, ZE - .3, 0), R.part('loot.box', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .3, .1, .22, 'enamel', '#2f5a3a', bevel=.008); R.tube([(-.05, .1, 0), (-.05, .125, 0), (.05, .125, 0), (.05, .1, 0)], .006, 'steel', n=5)
    R.point('box', q + .1, 0, ZE - 1.15, 0, kind='stand'); R.point('backroom', bd, 0, ZP + .9, PI, kind='far'); footdirt(R, (a, .3), (a, ZP)); footdirt(R, (b, ZP), (b, .3)); exitsign(R, R.dx, 2.72, .33, 0)
    for n, x, z, y in (('door', R.dx, 1.35, 0), ('outside', R.dx, -1.6, 0), ('retry', R.dx, -2.3, 0)): R.point(n, x, 0, z, y, kind='stand')
    return R
def till(R, x, y, z, yaw):   # a small modern till: a drawer, a screen on a stalk, a card reader
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .4, .1, .38, 'plastic', '#26282b', bevel=.006); R.box(0, .03, .191, .34, .05, .004, 'steel', '#8f9698', bevel=0); R.tube([(0, .1, -.05), (0, .24, -.03)], .02, 'plastic', '#26282b', n=8); R.box(0, .2, -.02, .3, .2, .02, 'plastic', '#26282b', tilt=-.3, bevel=.004); R.box(.3, 0, -.04, .08, .03, .15, 'plastic', '#3a3d40', bevel=.006)
def tips(R, x, y, z):
    with R.frame(x, y, z), R.part('loot.tips', (0, 0, 0), kind='thing'): R.lathe([(0, .004), (.055, 0), (.06, .02), (.06, .13), (.05, .15), (.05, .16)], 0, 0, 0, 'plastic', '#cfe0dc', 14); [R.box(.012 * (i - 1), .05 + i * .012, 0, .075, .006, .04, 'paper', '#7d9a78', yaw=i * 1.1, tilt=.5, bevel=0) for i in range(4)]
def counter(R, x, z0, z1, w=.62, h=.95, face=('laminate', '#8a2a20'), top=('steel', '#b9bdbd'), glass=0, side=1):   # along z, customers on +x when side is 1
    m, L = (z0 + z1) / 2, z1 - z0; R.box(x, 0, m, w - .1, .1, L - .04, 'paint', '#1d1c1a', bevel=0); R.box(x, .1, m, w, h - .14, L, *face, bevel=.006); R.box(x, h - .04, m, w + .06, .04, L + .04, *top, bevel=.006); R.solid(x, 0, m, w, h, L, 0, 'wood', cover=True)
    if glass:
        a, b = x + side * (w / 2 - .02), x - side * (w / 2 - .12); t = h + glass; q = [(a, z0 + .04), (a, z1 - .04)]; q = q[::-1] if side > 0 else q; R.glass((q[0][0], h, q[0][1]), (q[1][0], h, q[1][1]), (q[1][0], t, q[1][1]), (q[0][0], t, q[0][1])); R.box((a + b) / 2, t, m, abs(a - b) + .03, .012, L - .06, 'steel', '#c9cccb', bevel=.002); [R.box(x, h, z, w - .1, glass, .012, 'steel', '#c9cccb', bevel=0) for z in (z0 + .04, z1 - .04)]
def pie(R, x, y, z, r=.22, top=0, cut=0):
    R.lathe([(0, .012), (r * .86, .012), (r * .9, .03), (r, .028), (r * 1.02, .01), (r * .96, 0)][::-1], x, y, z, 'paper', '#c98d4a', 22); R.lathe([(r * .88, .0145), (0, .0145)], x, y, z, 'enamel', ('#e6b04a', '#d8843a', '#efd9a0')[top % 3], 22)
    n = np.random.default_rng(int(x * 100 + z * 1000) % 9999)
    for i in range((13, 11, 7)[top % 3]): a, d = i * 2.4, r * .8 * math.sqrt((i + .5) / 13); R.lathe([(.021, 0), (.019, .004), (0, .003)], x + math.cos(a) * d, y + .0145, z + math.sin(a) * d, 'enamel', ('#a82c1c', '#3f6b30', '#8a3a22')[top % 3], 7)
def menu(R, lines, x, y, z, yaw, w, h, bg='#16181a', col='#f4efe0', hot='#e8b23a', font='BebasNeue', head=None, glow=.5):
    im = Image.new('RGB', (int(w * 300), int(h * 300)), bg); d = ImageDraw.Draw(im); WW, HH = im.size; n = len(lines) + (1.5 if head else 0); s = HH * .92 / n; y0 = HH * .04
    if head: text(d, (WW / 2, y0 + s * .7), head, fit(d, head, font, WW * .9, s * 1.15), hot); y0 += s * 1.5
    for i, (l, p) in enumerate(lines): f = fit(d, 'X' * 14, font, WW * .75, s * .74); text(d, (WW * .06, y0 + s * (i + .5)), l, f, col, 'lm'); text(d, (WW * .94, y0 + s * (i + .5)), p, f, hot, 'rm')
    wallpic(R, im, x, y, z, w, h, yaw, off=.03, size=(int(w * 190), int(h * 190)), glow=glow)
    with R.frame(x, y, z, yaw): R.box(0, -h / 2 - .02, .013, w + .04, h + .04, .024, 'paint', '#26282b', bevel=.003)
def cat(R, x, y, z, yaw):   # asleep, as they are
    F = '#c98a4a'; K = '#e9dcc4'
    with R.frame(x, y, z, yaw):
        ovoid(R, (-.15, .075, 0), (.15, .08, .02), .098, 'wool', F, 16, 8); ovoid(R, (.1, .06, .07), (.2, .07, .1), .062, 'wool', F, 14, 7); ovoid(R, (.15, .05, .125), (.2, .05, .15), .024, 'wool', K, 8, 4); [R.lathe([(.017, 0), (0, .036)], .15 + e * .034, .112, .085 + e * .012, 'wool', '#a86a34', 6) for e in (-1, 1)]
        R.tube([(-.13, .04, 0), (-.17, .03, .09), (-.08, .028, .14), (.04, .028, .145)], [.022, .021, .019, .012], 'wool', '#b8763a', n=8); [R.tube([(-.06 + i * .06, .165 - abs(i - 1) * .006, -.03), (-.06 + i * .06, .172 - abs(i - 1) * .006, .02)], .006, 'wool', '#a5662f', n=5) for i in range(3)]
