"""A corner pharmacy: white light on white shelves, two aisles of small boxes, and at the back a counter a step higher than you are, where somebody in a white coat reads your handwriting."""
from kit import *; from stuff import *; from corner import *; from goods import gondola, cooler, row, one, HEALTH, BATH, SNACK
G = '#1d5540'
def cross(R, x, y, z, yaw, s=.5, col=G, glow=0):
    with R.frame(x, y, z, yaw): R.box(0, -s / 2, .02, s / 3, s, .04, 'plastic', col, bevel=.004); R.box(0, -s / 6, .021, s, s / 3, .042, 'plastic', col, bevel=.004)
def make():
    ZP, ZE = 8.4, 10.9; R = shell('pharmacy', 5.6, ZP, ZE, ('terrazzo', '#b6b7ae'), ('paint', '#d3d7cd'), G, '#ffffff', ['PHARMACY', 'BETTER BY MONDAY PHARMACY', 'CHEMIST & SUNDRIES', 'TAKE TWO DRUGSTORE'], ['food', 'garage'], dside=1, stone=('out:paint', '#dfe3e0'), base='#2a4a3c', bd=-1.9, font='ArchivoBlack', title='Pharmacy', trim='#c9cccb', dress=[(G, '#ffffff'), ('#27466b', '#f0f4f2'), ('#3a2a1c', '#e8cf94'), ('#7a1f2a', '#f4e6d0')])
    a, b = R.a, R.b; r = np.random.default_rng(11)
    # the back counter, on its step: a glass screen, two hatches, the shelves of small bottles behind it
    zc = 6.35; x0, x1 = -1.15, b; m, L = (x0 + x1) / 2, x1 - x0; R.box(m, 0, (zc + ZP) / 2 - .1, L, .14, ZP - zc + .2, 'lino', '#bfc4c0', bevel=.004); R.box(m, 0, zc, L, 1.12, .5, 'paint', '#c9cdc4', bevel=.008); R.box(m, 0, zc - .256, L, .5, .012, 'paint', G, bevel=0); R.box(m, 1.12, zc, L + .04, .04, .62, 'laminate', '#8a6a48', bevel=.006); R.solid(m, 0, zc, L, 1.16, .55, 0, 'wood', cover=True)
    for p, q in ((x0 + .04, -.35), (.45, 1.25), (2.05, b)): R.glass((q, 1.16, zc + .02), (p, 1.16, zc + .02), (p, 1.95, zc + .02), (q, 1.95, zc + .02)); [R.box(v, 1.16, zc + .02, .025, .8, .03, 'steel', '#c9cccb', bevel=.002) for v in (p, q)]
    R.box(m, 1.95, zc + .02, L, .3, .06, 'paint', G, bevel=.004); im = namesign('PRESCRIPTIONS', 900, 110, G, '#ffffff', 'ArchivoBlack', .7); wallpic(R, im, m, 2.1, zc - .012, 2.6, .28, PI, size=(330, 36), glow=.08); cross(R, x1 - .35, 2.1, zc - .01, PI, .2, '#ffffff')
    with R.frame(.55, .14, ZP, PI):
        W = 3.3; [R.box(s * W / 2, 0, .14, .03, 2.1, .28, 'paint', '#d3d6d0', bevel=.002) for s in (-1, 0, 1)]
        for j in range(6):
            y = .1 + j * .33; R.box(0, y, .14, W, .02, .28, 'paint', '#d3d6d0', bevel=.002); x = -W / 2 + .08
            while x < W / 2 - .08 and y > .5:
                h = .08 + .09 * r.random(); w = .026 + .014 * r.random(); c = ('#a8621f', '#d3d6d0', '#a8621f', '#d8dcd8', '#2f5f8a')[int(r.integers(5))]; R.lathe([(0, 0), (w, 0), (w, h * .8), (w * .8, h * .84)], x, y + .02, .2, 'plastic', c, 8); R.lathe([(w * .92, h * .82), (w * .92, h), (0, h)], x, y + .02, .2, 'plastic', '#eceeea', 8); x += w * 2 + .008 + (.12 * r.random() if r.random() < .12 else 0)
            if y < .5: [cardbox(R, -W / 2 + .3 + i * .5, y + .02, .15, .4, .22, .24, 0, ('#a8845a', '#dfe3e0')[(i + j) % 2]) for i in range(6)]
    till(R, 1.65, 1.16, zc + .06, 0); tips(R, x0 + .22, 1.16, zc - .12); [R.box(.95 + i * .13, 1.16, zc + .12, .1, .15 + .02 * (i % 2), .05, 'paper', '#eef0ec', yaw=.2 * i - .2, bevel=.001) for i in range(3)]; R.lathe([(.05, 0), (.065, .05), (.075, .09), (.068, .09), (.05, .02)], -.75, 1.16, zc + .1, 'marble', '#e9e9e4', 16); R.tube([(-.77, 1.2, zc + .1), (-.7, 1.31, zc + .06)], .014, 'marble', '#e9e9e4', n=8)
    # the aisles
    gondola(R, -.55, 3.75, 0, 2.9, 1.4, .8, (HEALTH, BATH), tint='#cfd3cd', seed=9)
    for side, z, L2, ks in ((1, 3.95, 3.4, (BATH, ('tissue', 'cotton'), HEALTH, BATH, ('shampoo', 'sun', 'vita'))), (-1, 4.0, 4.2, (('tissue', 'suds'), HEALTH, ('vita', 'cough', 'sleep'), HEALTH, ('plaster', 'cotton', 'tooth')))):
        with R.frame(b if side > 0 else a, 0, z, -side * PI / 2):
            for i, y in enumerate((.14, .55, .95, 1.32, 1.68)): R.box(0, y - .02, .16, L2, .02, .32, 'paint', '#cfd3cd', bevel=.002); row(R, -L2 / 2 + .05, L2 / 2 - .05, y, .3, .32, ks[i], r, holes=.08); R.box(0, y - .035, .322, L2, .035, .004, 'plastic', '#f4e9a8' if i % 2 else '#ffffff', bevel=0)
            R.box(0, 0, .01, L2, 2.0, .02, 'paint', '#d3d8d4', bevel=0); [R.box(s * L2 / 2, 0, .16, .03, 2.0, .32, 'paint', '#cfd3cd', bevel=.002) for s in (-1, 1)]; R.solid(0, 0, .16, L2, 2.0, .32, 0, 'metal'); im = sign(420, 80, '#1d5540' if side > 0 else '#27466b', [(('BATH & SUNDRIES', 'COUGHS & CUTS')[side < 0], 'ArchivoBlack', '#ffffff', .5, .5)]); wallpic(R, im, 0, 2.2, .3, 1.9, .3, 0, size=(240, 40), glow=.05); R.box(0, 2.04, .29, 1.94, .33, .02, 'paint', '#c9cccb', bevel=.002)
    # a penny scale, a bench for waiting, a poster with advice
    with R.frame(b - .3, 0, 1.75, -PI / 2): R.box(0, 0, .12, .36, .1, .42, 'enamel', '#7a1f2a', bevel=.02); R.box(0, .1, .14, .3, .015, .32, 'rubber', '#26282b', bevel=.004); R.box(0, .1, -.08, .12, 1.15, .1, 'enamel', '#7a1f2a', bevel=.02); R.tube([(0, 1.42, -.1), (0, 1.42, .0)], .18, 'chrome', n=22); im = Image.new('RGB', (180, 180), '#f0ece0'); d = ImageDraw.Draw(im); [d.line([(90 + 72 * math.sin(t * PI / 12), 90 - 72 * math.cos(t * PI / 12)), (90 + 84 * math.sin(t * PI / 12), 90 - 84 * math.cos(t * PI / 12))], fill='#26282b', width=3) for t in range(24)]; d.line([(90, 90), (128, 46)], fill='#a8231d', width=5); text(d, (90, 128), 'HONEST', fit(d, 'HONEST', 'Oswald', 80, 22), '#26282b'); R.decal(im, (-.115, 1.305, .004), (.115, 1.305, .004), (.115, 1.535, .004), (-.115, 1.535, .004), size=(90, 90)); R.solid(0, 0, .1, .4, 1.5, .45, 0, 'metal')
    R.box(a + .24, .42, 1.25, .4, .04, 1.1, 'planks', '#a8845a', bevel=.006); [R.box(a + .24, 0, z, .34, .42, .04, 'steel', '#9aa09e', bevel=.003) for z in (.82, 1.68)]; R.solid(a + .24, 0, 1.25, .4, .46, 1.1, 0, 'wood', cover=True)
    im = sign(300, 400, '#f4f1e4', [('REST.', 'PlayfairDisplay', '#1f7a4d', .2, .15), ('DRINK WATER.', 'PlayfairDisplay', '#1f7a4d', .42, .09), ('STOP LOOKING', 'PlayfairDisplay', '#7a1f2a', .64, .09), ('IT UP.', 'PlayfairDisplay', '#7a1f2a', .8, .12)], '#1f7a4d'); wallpic(R, im, a, 1.7, 1.25, .66, .88, PI / 2, size=(180, 240))
    [strip(R, x, C, z, PI / 2, 1.5, 6.5, '#f4f7f2') for x, z in ((a + 1.05, 2.4), (a + 1.05, 4.9), (b - 1.1, 2.4), (b - 1.1, 4.9))]; strip(R, .6, C, 7.5, 0, 1.5, 6.5, '#f4f7f2'); strip(R, -.4, C, 6.0, 0, .6, 2.2, group='B'); camera(R, 'cam0', a, 2.8, 7.9, PI / 2 + .8)
    for n, x, z, y in (('clerk', .85, 7.15, PI), ('counter', .85, 5.65, 0), ('till', 1.65, 7.1, PI), ('tips', x0 + .3, 5.65, 0), ('table', a + 1.0, 1.3, -PI / 2)): R.point(n, x, .14 if n in ('clerk', 'till') else 0, z, y, kind='stand')
    return R
