"""Behind the clock on the south front of Grand Central: an iron loft as deep as a corridor, a dial four paces wide with the daylight in it, the movement that turns the hands, and the
pane at VI, which opens. The hands are parts: js/rooms/high.js sets them by the game's clock (from in here they go round the wrong way)."""
from kit import *; from stuff import *; from grand import *
from shapely.geometry import Point, box as sbox
X = 3.1; ZD, ZB = .42, 5.0; H = 4.5; CY = 2.12; RD = 1.85; IR = '#2b3532'; BR = '#b8924c'; BK = ('oldbrick', '#8d8078'); PX, PY, PW, PH = 0, CY - 1.36, .66, .5
def gear(R, x, y, z, r, n, tint, w=.05, spokes=5):   # flat to the dial, its axle along z
    with R.upright(z, back=True):
        x = -x; R.lathe([(r * .8, 0), (r * .94, 0), (r * .94, 0), (r * .94, w), (r * .94, w), (r * .8, w), (r * .8, w), (r * .8, 0)], x, 0, y, 'brass', tint, 40); R.lathe([(0, w + .012), (r * .17, w + .012), (r * .17, w + .012), (r * .17, 0)][::-1], x, 0, y, 'brass', tint, 16)
    for i in range(n): a = 2 * PI * i / n; c, s = math.cos(a), math.sin(a); tw = PI * r / n * .8; q = lambda u, v, k: (-x + c * u - s * v, y + s * u + c * v, z + k); R.quad(q(r * .93, -tw / 2, w), q(r * 1.02, -tw / 3, w), q(r * 1.02, tw / 3, w), q(r * .93, tw / 2, w), 'brass', tint); R.quad(q(r * 1.02, -tw / 3, w), q(r * 1.02, -tw / 3, 0), q(r * 1.02, tw / 3, 0), q(r * 1.02, tw / 3, w), 'brass', tint)
    for i in range(spokes): a = 2 * PI * i / spokes + .3; R.tube([(-x + math.cos(a) * r * .1, y + math.sin(a) * r * .1, z + w / 2), (-x + math.cos(a) * r * .84, y + math.sin(a) * r * .84, z + w / 2)], w * .32, 'brass', tint, n=5, caps=False)
def make():
    R = Room('clock', at=(894, 208.2, PI), props=['home', 'garage'], h=H, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .05, .05, ZD + .05]), np.array([X - .05, H - .05, ZB - .05])); R.probe = (0, 1.8, 2.6)
    kw = dict(h=H, th=.3, skirt=None); R.wall((X, ZB), (X, 0), *BK, **kw); R.wall((-X, 0), (-X, ZB), *BK, **kw); R.wall((-X, ZB), (X, ZB), *BK, **kw)
    circ = Point(0, CY).buffer(RD + .12, 32)
    with R.upright(ZD - .14, back=True): R.poly([(-X, 0), (X, 0), (X, H), (-X, H)], 0, 'oldbrick', '#8d8078', cut=circ); R.lathe([(RD + .12, -.3), (RD + .12, 0), (RD + .12, 0), (RD + .24, .02), (RD + .24, .07), (RD + .02, .07), (RD + .02, -.02)], 0, 0, CY, 'iron', IR, 56)
    R.solid(0, 0, ZD - .2, 2 * X, PY - PH / 2, .3, 0, 'stone'); [R.solid(s * (X / 2 + PW / 4), 0, ZD - .2, X - PW / 2, H, .3, 0, 'glass') for s in (-1, 1)]; R.solid(0, PY + PH / 2, ZD - .2, PW, H - PY - PH / 2, .3, 0, 'glass'); R.solid(0, PY - PH / 2, ZD - .2, PW, PH, .1, 0, 'glass', see=True)
    # the dial from behind: opal glass in an iron web, numbers the wrong way round, one pane out
    n = 1024; im = Image.new('RGB', (n, n), '#f3dfb4'); d = ImageDraw.Draw(im); c = n / 2; k = c / (RD + .06)
    for r_, w_ in ((1.84, 10), (1.24, 9), (1.10, 5), (.62, 6)): d.ellipse([c - r_ * k, c - r_ * k, c + r_ * k, c + r_ * k], outline='#1c2422', width=w_)
    for i in range(60): a = i * PI / 30; d.line([c + math.sin(a) * 1.12 * k, c - math.cos(a) * 1.12 * k, c + math.sin(a) * 1.22 * k, c - math.cos(a) * 1.22 * k], fill='#1c2422', width=9 if i % 5 == 0 else 3)
    for i in range(12): a = (i + .5) * PI / 6; d.line([c + math.sin(a) * .62 * k, c - math.cos(a) * .62 * k, c + math.sin(a) * 1.84 * k, c - math.cos(a) * 1.84 * k], fill='#1c2422', width=8)
    for i, t in enumerate(('XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI')):
        g = Image.new('RGBA', (230, 230), (0, 0, 0, 0)); ImageDraw.Draw(g).text((115, 115), t, font=font('PlayfairDisplay', 104), fill='#7c1f1c', anchor='mm', stroke_width=3, stroke_fill='#7c1f1c'); g = g.rotate(-30 * i, resample=Image.BICUBIC); a = i * PI / 6; i != 6 and im.paste(g, (int(c + math.sin(a) * 1.52 * k - 115), int(c - math.cos(a) * 1.52 * k - 115)), g)
    for i in range(12): a = i * PI / 6; d.polygon([(c + math.sin(a) * .58 * k, c - math.cos(a) * .58 * k), (c + math.sin(a + .16) * .3 * k, c - math.cos(a + .16) * .3 * k), (c, c), (c + math.sin(a - .16) * .3 * k, c - math.cos(a - .16) * .3 * k)], fill='#c98a2c', outline='#1c2422')
    im = im.transpose(Image.FLIP_LEFT_RIGHT); D = RD + .06; u0, u1, v0, v1 = .5 - PW / 4 / D, .5 + PW / 4 / D, (CY + D - PY - PH / 2) / 2 / D, (CY + D - PY + PH / 2) / 2 / D
    for a0, b0, a1, b1 in ((0, 0, 1, v0), (0, v1, 1, 1), (0, v0, u0, v1), (u1, v0, 1, v1)):   # four panes round the open one
        g = im.crop((round(a0 * n), round(b0 * n), round(a1 * n), round(b1 * n))); f = wallpic(R, g, (a0 + a1 - 1) * D, CY + (1 - b0 - b1) * D, ZD - .16, (a1 - a0) * 2 * D, (b1 - b0) * 2 * D, 0, off=0, glow=.85, size=(round((a1 - a0) * 760), round((b1 - b0) * 760)))
    R.window((D * .8, CY - D * .8, ZD - .1), (-D * .8, CY - D * .8, ZD - .1), (-D * .8, CY + D * .8, ZD - .1), (D * .8, CY + D * .8, ZD - .1), bars=(4, 4), sky=.55)
    [R.box(PX + s * PW / 2, PY - PH / 2, ZD - .09, .035, PH, .05, 'steel', IR, bevel=.004) for s in (-1, 1)]; [R.box(PX, PY + s * PH / 2 - .017, ZD - .09, PW, .035, .05, 'steel', IR, bevel=.004) for s in (-1, 1)]
    # the ledge outside it, the stone it stands in, and the keeper's milk, kept cold by forty meters of air
    R.box(0, PY - PH / 2 - .12, ZD - .55, 2.4, .1, .8, 'concrete', '#c9bda6', bevel=.02); R.window((PX + PW / 2, PY - PH / 2, ZD - .1), (PX - PW / 2, PY - PH / 2, ZD - .1), (PX - PW / 2, PY + PH / 2, ZD - .1), (PX + PW / 2, PY + PH / 2, ZD - .1), bars=(1, 1), sky=1.6)
    with R.frame(-.2, PY - PH / 2 - .02, ZD - .32), R.part('loot.milk', (0, 0, 0), kind='thing'): R.lathe([(0, 0), (.042, 0), (.045, .01), (.045, .13), (.024, .19), (.024, .225), (.03, .23), (.03, .24), (0, .242)], 0, 0, 0, 'enamel', '#f4f1e8', 16); R.lathe([(.031, .222), (.031, .245), (0, .247)], 0, 0, 0, 'paint', '#a83a2c', 14)
    with R.frame(PX + PW / 2 - .02, PY, ZD - .055), R.part('pane', (0, 0, 0), kind='thing'):
        [R.box(-PW / 2 + .02 + s * (PW / 2 - .035), -PH / 2 + .02, 0, .03, PH - .04, .03, 'steel', '#3b4744', bevel=.004) for s in (-1, 1)]; [R.box(-PW / 2 + .02, y, 0, PW - .05, .03, .03, 'steel', '#3b4744', bevel=.004) for y in (-PH / 2 + .02, PH / 2 - .05)]; R.box(-PW / 2 + .02, -PH / 2 + .03, 0, PW - .09, PH - .07, .008, 'enamel', '#ffeccb', bevel=0, glow=.9); R.box(-PW + .1, -.02, .03, .1, .025, .03, 'brass', BR, bevel=.006)
        g = Image.new('RGB', (300, 230), '#f3dfb4'); ImageDraw.Draw(g).text((150, 115), 'VI', font=font('PlayfairDisplay', 150), fill='#7c1f1c', anchor='mm', stroke_width=4, stroke_fill='#7c1f1c'); g = g.rotate(180).transpose(Image.FLIP_LEFT_RIGHT); wallpic(R, g, -PW / 2 + .02, 0, .006, .58, .43, 0, off=.004, glow=.85)
    # the hands, seen as shadows through the glass: x of their frame is the axle
    for name, L, w, z in (('hour', 1.02, .1, ZD - .06), ('minute', 1.5, .07, ZD - .02)):
        with R.frame(0, CY, z, PI / 2), R.part(name, (0, 0, 0), kind='thing'): R.box(0, -.3, 0, .012, .34, w * .8, 'paint', '#15191a', bevel=.003); R.box(0, 0, 0, .012, L * .72, w, 'paint', '#15191a', bevel=.003); R.box(0, L * .72, 0, .012, L * .28, w * .42, 'paint', '#15191a', bevel=.003); R.box(0, L * .56, 0, .014, .13, w * 2.1, 'paint', '#15191a', bevel=.04)
    with R.upright(ZD - .02, back=True): R.lathe([(0, .1), (.09, .1), (.09, .1), (.09, 0)][::-1], 0, 0, CY, 'brass', BR, 20)
    # ---- the movement, on an iron stand: a shaft to the dial, a train of wheels that turn
    mz = 1.62; R.tube([(0, CY, ZD), (0, CY, mz + .3)], .028, 'steel', '#8d9698', n=10); [R.tube([(s * .5, 0, mz + q * .3), (s * .34, CY - .5, mz + q * .22)], .035, 'steel', IR, n=8) for s in (-1, 1) for q in (-1, 1)]; R.box(0, CY - .52, mz, 1.0, .06, .62, 'steel', IR, bevel=.01); [R.box(0, CY - .46, mz + q * .26, .8, .8, .03, 'brass', '#8e6e3c', bevel=.01) for q in (-1,)]; [R.tube([(sx * .36, CY + y, mz - .26), (sx * .36, CY + y, mz + .28)], .02, 'brass', BR, n=8) for sx in (-1, 1) for y in (-.4, .28)]
    R.solid(0, 0, mz, 1.05, CY + .4, .7, 0, 'metal')
    for name, x, y, r, t, z in (('wheel0', 0, CY, .3, 40, mz + .05), ('wheel1', .4, CY - .1, .13, 18, mz + .05), ('wheel2', -.24, CY - .3, .19, 26, mz + .16)):
        with R.frame(x, y, z, PI / 2), R.part(name, (0, 0, 0), kind='thing'):
            with R.frame(0, 0, 0, -PI / 2): gear(R, 0, 0, 0, r, t, BR if name != 'wheel1' else '#d8b15a')
    with R.frame(.0, CY - .55, mz + .36), R.part('pendulum', (0, 0, 0), kind='thing'): R.tube([(0, 0, 0), (0, -.95, 0)], .009, 'brass', BR, n=6); R.lathe([(0, 0), (.09, .02), (.14, .06), (.14, .16), (.09, .2), (0, .22)], 0, -1.16, 0, 'brass', BR, 20)
    # ---- iron floor, timbers, bulbs in a ring, everything two men a week have left up here since 1913
    R.poly([(-X, ZD - .2), (X, ZD - .2), (X, ZB), (-X, ZB)], 0, 'steel', '#7d8683'); [R.box(0, .001, ZD + .3 + i * .62, 2 * X, .012, .05, 'steel', '#6d7672', bevel=.002) for i in range(8)]; R.poly([(-X, 0), (X, 0), (X, ZB), (-X, ZB)], H, 'oldplanks', '#6b5a48', up=False); [R.box(0, H - .22, z, 2 * X, .22, .16, 'oldplanks', '#58483a', bevel=.01) for z in (1.3, 2.8, 4.3)]; R.solid(0, -.3, 2.5, 6.8, .3, 5.6, 0, 'metal'); R.solid(0, H, 2.5, 6.8, .3, 5.6, 0, 'wood')
    for i in range(10):
        a = (i + .5) * PI / 5; x, y = math.sin(a) * 2.12, CY + math.cos(a) * 2.12
        if abs(x) > X - .1 or not .2 < y < H - .1: continue
        R.lathe([(.02, 0), (.022, .05)], x, y, ZD + .1, 'plastic', '#17191b', 8); R.lathe([(0, 0), (.028, .02), (.034, .05), (.02, .08), (0, .085)], x, y - .09, ZD + .1, 'paint', '#ffdca0', 10, glow=3.0)
    for g, e in (('A', 3.2), ('B', 1.6)): [R.spot((s * 1.5, 3.7, ZD + .5), (-.2 * s, -.8, .55), e, '#ffd79c', 95, .8, r=.1, group=g) for s in (-1, 1)]; R.spot((0, 2.2, ZD + .15), (0, -.1, 1), e * .7, '#ffe9c8', 88, .9, r=.6, group=g)
    pendant(R, 1.9, H - .22, 3.6, 1.2, .17, '#2f4a3c', 3.4); R.spot((1.9, 3.0, 3.6), (0, -1, 0), 1.8, '#ffd9a0', 90, .8, r=.08, group='B')
    bench(R, 2.35, 3.7, -PI / 2, 1.7, .62, .9); R.lathe([(.07, 0), (.075, .02), (.06, .09), (.018, .13), (.008, .3)], 2.35, .9, 3.15, 'brass', '#a57c3a', 14); mug(R, 2.2, .9, 3.5, '#e8e2d2'); R.box(2.4, .9, 3.95, .28, .035, .38, 'leather', '#3a2a1e', yaw=.2, bevel=.006); R.box(2.4, .936, 3.95, .25, .008, .35, 'paper', '#eee4cc', yaw=.2, bevel=0); cardbox(R, 2.3, 0, 4.7, .5, .3, .4, .1)
    stool(R, 1.45, 3.35, '#5b2326', .66); R.box(-X + .16, .0, 1.4, .3, 1.9, .5, 'paint', '#4d5f58', bevel=.012); [R.box(-X + .315, .08 + i * .6, 1.4, .01, .54, .44, 'paint', '#586b63', bevel=.006) for i in range(3)]; R.solid(-X + .16, 0, 1.4, .3, 1.9, .5, 0, 'metal')
    with R.frame(-X + .05, 2.05, 3.0), R.part('loot.hand', (0, 0, 0), kind='thing'): R.box(0, -.06, 0, .02, .11, 1.9, 'brass', '#d8ac4e', bevel=.006); R.box(0, -.12, -.35, .022, .23, .22, 'brass', '#d8ac4e', bevel=.05); R.box(0, -.09, .8, .022, .17, .3, 'brass', '#d8ac4e', bevel=.03)
    [R.tube([(-X, 2.1, 3.0 + s * .6), (-X + .1, 1.98, 3.0 + s * .6), (-X + .1, 2.06, 3.0 + s * .6)], .012, 'steel', IR, n=6) for s in (-1, 1)]; im = sign(420, 120, '#e8dfc8', [('SPARE. NOT A SOUVENIR.', 'Oswald', '#3a2a1e', .5, .34)]); wallpic(R, im, -X, 1.72, 3.0, .56, .16, PI / 2)
    im = worn(Image.new('RGB', (900, 460), '#cbbfa6'), 6); d = ImageDraw.Draw(im); [d.text((20 + (i % 3) * 300, 20 + (i // 3) * 74), t, font=font('PlayfairDisplay', 40), fill='#4a3426') for i, t in enumerate(('E. Tully 1913', 'Oiled Nov. 1918', 'M. Rourke', 'J.P. + Ada', '3 min slow, 1931', 'Snow in the VI', 'Tully & Son 1947', 'New glass 1954', 'nobody noticed', 'B. Osei 1976', 'cleaned 1998', 'pigeons 2004', 'S. Lindo 2011', 'W. QUILL, visitor', 'still right'))]; wallpic(R, im, .6, 1.95, ZB, 2.7, 1.38, PI, size=(600, 306))
    # the way down
    R.box(-2.2, .0, ZB - .62, 1.1, .03, 1.0, 'steel', '#3b4543', bevel=.004); [R.tube([(-2.2 + s * .24, 0, ZB - .12), (-2.2 + s * .24, H, ZB - .12)], .02, 'steel', '#7d8785', n=8) for s in (-1, 1)]; [R.tube([(-2.44, .3 * i + .2, ZB - .12), (-1.96, .3 * i + .2, ZB - .12)], .013, 'steel', '#7d8785', n=6) for i in range(14)]; [R.tube([(-1.6, 0, z), (-1.6, 1.05, z)], .02, 'steel', '#c9a227', n=8) for z in (ZB - 1.15, ZB - .1)]; [R.tube([(-1.6, y, ZB - 1.15), (-1.6, y, ZB - .1)], .017, 'steel', '#c9a227', n=8) for y in (.55, 1.04)]; R.solid(-1.6, 0, ZB - .62, .06, 1.05, 1.0, 0, 'metal', see=True)
    footdirt(R, (-X, 0), (-X, ZB)); footdirt(R, (-X, ZB), (X, ZB)); footdirt(R, (X, ZB), (X, 0))
    for n, x, z, q in (('ladder', -2.2, ZB - 1.0, PI), ('pane', 0, ZD + .42, PI), ('milk', 0, ZD + .42, PI), ('hand', -X + .7, 3.0, -PI / 2), ('bench', 1.55, 4.1, PI / 2), ('back', .6, 4.2, PI)): R.point(n, x, 0, z, q, kind='stand')
    return R
