"""The bar on the block: a long counter gone dark with elbows, a mirror behind the bottles, two booths, coats by the door, a dartboard with more holes beside it than in it, and one stool nobody else sits on."""
from kit import *; from stuff import *; from corner import *
W1, W2, DK = '#352820', '#46362b', '#1c1917'
def tap(R, x, y, z, yaw, cols):
    with R.frame(x, y, z, yaw):
        R.tube([(0, 0, 0), (0, .3, 0)], .032, 'brass', '#a5813e', n=12); R.tube([(-.24, .32, 0), (.24, .32, 0)], .036, 'brass', '#a5813e', n=12)
        for i, c in enumerate(cols): u = (i - 1) * .16; R.tube([(u, .32, .03), (u, .31, .09), (u, .25, .1)], .011, 'chrome', n=7); R.lathe([(.008, 0), (.014, .02), (.022, .1), (.02, .15), (.008, .165)], u, .35, .02, 'enamel', c, 10)
        R.box(0, 0, .12, .5, .012, .18, 'chrome', bevel=.003)
def flask(R, x, y, z, c, h, r, cap='#1f1a16', lab='#d9cfb4'):   # a bottle on the back bar: glass, a shoulder, a paper label
    R.lathe([(r, 0), (r, h * .56), (r * .82, h * .66), (r * .34, h * .76), (r * .32, h * .94)], x, y, z, 'plastic', c, 9); R.lathe([(r * .4, h * .92), (r * .4, h), (0, h)], x, y, z, 'plastic', cap, 6); R.lathe([(r * 1.012, h * .14), (r * 1.012, h * .44)], x, y, z, 'paper', lab, 9)
def make():
    ZP, ZE = 8.0, 10.4; R = shell('tavern', 5.0, ZP, ZE, ('oldplanks', '#574a3e'), ('plaster', '#a39b86'), '#1f2f2a', '#e8cf94', ['THE LAST FERRY', 'LOW TIDE TAVERN', 'THE CROOKED STOOL', 'GOOD COMPANY'], ['home', 'food'], dside=-1, stone=('out:paint', '#26352f'), base='#1a2420', bd=-1.6, font='AbrilFatface', title='Tavern', trim='#a5813e', metal='#26352f', ceil='#7a7262', dress=[('#1f2f2a', '#e8cf94'), ('#1d2c47', '#e9dcb8'), ('#5a1f1c', '#f0dcb0'), ('#26221e', '#d9b46a')])
    a, b = R.a, R.b; r = np.random.default_rng(21)
    # the ceiling: beams across; the walls: boards to the shoulder
    [R.box((a + b) / 2, C - .14, z, b - a, .14, .14, 'oldplanks', '#3a2a1e', bevel=.008) for z in (1.5, 3.1, 4.7, 6.3, 7.7)]
    for x, s, z0, z1 in ((a, 1, .3, ZP), (b, -1, .3, ZP)):
        m, L = (z0 + z1) / 2, z1 - z0; R.box(x + s * .012, 0, m, .022, 1.35, L, 'walnut', W1, bevel=0); R.box(x + s * .03, 1.35, m, .06, .05, L, 'walnut', W2, bevel=.008); R.box(x + s * .02, 0, m, .04, .14, L, 'walnut', DK, bevel=.004); n = int(L / .62); [R.box(x + s * .024, .14, z0 + (i + .5) * L / n, .02, 1.21, .07, 'walnut', W2, bevel=.004) for i in range(n)]
    n = 5; [(R.box(x0 + (x1 - x0) / 2, 0, ZP - .012, x1 - x0, 1.35, .022, 'walnut', W1, bevel=0), R.box((x0 + x1) / 2, 1.35, ZP - .03, x1 - x0, .05, .06, 'walnut', W2, bevel=.008), R.box((x0 + x1) / 2, 0, ZP - .02, x1 - x0, .14, .04, 'walnut', DK, bevel=.004)) for x0, x1 in ((a, -2.13), (-1.07, b))]; [R.box(-1.0 + i * .62, .14, ZP - .024, .07, 1.21, .02, 'walnut', W2, bevel=.004) for i in range(6)]
    im = sign(520, 300, '#1f2f2a', [('GOOD COMPANY', 'AbrilFatface', '#d9b46a', .3, .2), ('SINCE THE LAST FLOOD', 'Oswald', '#cfc4a4', .58, .11), ('CARDS · DARTS · OPINIONS', 'Oswald', '#cfc4a4', .78, .09)], '#d9b46a'); picture(R, im, -.1, 2.0, ZP, 1.25, .72, PI, frame='#2a1f17', mat=0, size=(300, 173)); [R.tube([(1.75 + i * .22, 2.05 + .14 * (i % 2), ZP - .01), (1.75 + i * .22, 2.05 + .14 * (i % 2), ZP - .03)], .085, 'enamel', c, n=16) for i, c in enumerate(('#7a1f1c', '#1d2c47', '#26382f'))]
    # the bar: along +x, its people on the -x side; a brass rail for the feet
    z0, z1 = 1.7, 6.7; m, L = (z0 + z1) / 2, z1 - z0; cx = b - 1.62; R.box(cx, 0, m, .5, 1.02, L, 'walnut', W1, bevel=.01); R.box(cx - .06, 1.02, m, .74, .06, L + .12, 'walnut', '#5c4637', bevel=.02); R.box(cx - .41, 1.0, m, .06, .09, L + .12, 'walnut', '#46362b', bevel=.025); R.solid(cx, 0, m, .55, 1.08, L, 0, 'wood', cover=True)
    n = 7; [R.box(cx - .256, .18, z0 + (i + .5) * L / n, .016, .7, L / n - .12, 'walnut', W2, bevel=.006) for i in range(n)]; [R.box(cx - .262, .26, z0 + (i + .5) * L / n, .012, .54, L / n - .28, 'walnut', W1, bevel=.004) for i in range(n)]
    R.tube([(cx - .42, .17, z0 + .05), (cx - .42, .17, z1 - .05)], .022, 'brass', '#a5813e', n=10); [R.tube([(cx - .42, .17, z), (cx - .25, .14, z)], .012, 'brass', '#a5813e', n=6) for z in np.linspace(z0 + .3, z1 - .3, 5)]; R.box(cx + .02, 0, z1 + .02, .5, 1.02, .04, 'walnut', W1, bevel=0)
    for i, z in enumerate(np.linspace(2.15, 5.45, 6)): stool(R, cx - .8 - .05 * (i % 2), float(z), ('#43241f', '#43241f', '#26382f')[i % 3], .76)
    tap(R, cx + .08, 1.08, 3.6, PI / 2, ('#7a1f1c', '#e2c27c', '#26382f')); tap(R, cx + .08, 1.08, 4.35, PI / 2, ('#1d2c47', '#c9cccb', '#8a5a2a')); till(R, b - .33, 1.0, 6.2, -PI / 2); tips(R, cx - .1, 1.08, 6.35)
    for z in (2.2, 3.0, 5.0): R.box(cx - .22, 1.08, z, .1, .004, .1, 'paper', '#d9cfb4', yaw=z, bevel=0); R.lathe([(.024, 0), (.03, .11), (.027, .11), (.022, .012)], cx - .22, 1.084, z, 'plastic', '#cfd8d4', 10); R.lathe([(.026, .012), (.029, .08), (0, .08)], cx - .22, 1.084, z, 'plastic', '#b87a2a', 10)
    [R.lathe([(.05, 0), (.075, .05), (.07, .05), (.045, .01)], cx - .15, 1.08, z, 'enamel', '#6b2c1c', 12) for z in (2.6, 5.6)]; [R.lathe([(.013 * .9, 0), (.012, .012), (0, .02)], cx - .15 + .025 * math.cos(q), 1.1 + .004 * i, z + .025 * math.sin(q), 'plaster', '#b98a4a', 5) for z in (2.6, 5.6) for i, q in enumerate(np.linspace(0, 5.5, 7))]
    # the back bar: cupboards, a mirror in three bays, bottles on two steps, glasses hung over the counter
    with R.frame(b, 0, m, -PI / 2):
        R.box(0, 0, .24, L, .96, .48, 'walnut', W1, bevel=.008); R.box(0, .96, .25, L + .04, .04, .52, 'walnut', '#5c4637', bevel=.008); R.solid(0, 0, .24, L, 1.0, .5, 0, 'wood', cover=True); k = 5; [(R.box(-L / 2 + (i + .5) * L / k, .1, .484, L / k - .08, .76, .014, 'walnut', W2, bevel=.006), R.lathe([(.012, 0), (.014, .01), (0, .016)], -L / 2 + (i + .5) * L / k + .3, .5, .494, 'brass', '#a5813e', 6)) for i in range(k)]
        bw = L / 3
        for i in range(3):
            u = (i - 1) * bw; R.quad((u - bw / 2 + .1, 1.02, .03), (u + bw / 2 - .1, 1.02, .03), (u + bw / 2 - .1, 2.3, .03), (u - bw / 2 + .1, 2.3, .03), 'laminate', '#6b7370'); R.glass((u - bw / 2 + .1, 1.02, .034), (u + bw / 2 - .1, 1.02, .034), (u + bw / 2 - .1, 2.3, .034), (u - bw / 2 + .1, 2.3, .034), 'mirror')
            for lv, (y, z, h0) in enumerate(((1.0, .3, .3), (1.42, .15, .27), (1.82, .13, .25))):
                if lv: R.box(u, y - .025, z, bw - .22, .025, .2, 'walnut', '#5c4637', bevel=.004)
                x = u - bw / 2 + .2
                while x < u + bw / 2 - .18:
                    if lv == 0 and i == 1 and abs(x - u) < .35: x += .1; continue
                    c = ('#5a2f14', '#7a4a1a', '#1f3a26', '#a8743a', '#8f9a94', '#3a1614', '#c9b27a')[int(r.integers(7))]; rr = .03 + .009 * r.random(); flask(R, x, y, z, c, h0 * (.82 + .25 * r.random()), rr, lab=('#d9cfb4', '#b98a4a', '#26282b', '#8a2a20')[int(r.integers(4))]); x += rr * 2 + .018 + (.1 * r.random() if r.random() < .2 else 0)
        [R.box((i - 1.5) * bw, 1.0, .08, .16, 1.42, .14, 'walnut', W2, bevel=.012) for i in range(4)]; R.box(0, 2.42, .12, L + .1, .2, .26, 'walnut', W1, bevel=.014); R.box(0, 2.62, .14, L + .18, .05, .32, 'walnut', '#5c4637', bevel=.012)
        im = namesign('NO TABS. NO TROUBLE. NO DARTS AT THE CLOCK.', 1300, 90, '#2a1f17', '#d9b46a', 'AbrilFatface', .62); wallpic(R, im, 0, 2.52, .25, 3.3, .17, 0, size=(420, 24), glow=.25)
        [R.spot((x, 2.4, .2), (0, -1, .05), 1.5, '#ffdcb0', 105, .8, r=.05) for x in (-2, -1, 0, 1, 2)]
    # coats by the door (a booth there would stand in the way in), two booths under small lamps, the dartboard, the jukebox
    from homes import garment; R.box(a + .02, 1.62, 2.1, .03, .08, 1.25, 'walnut', W1, bevel=.004); [R.tube([(a + .03, 1.65, 1.62 + k * .24), (a + .12, 1.65, 1.62 + k * .24), (a + .13, 1.69, 1.62 + k * .24)], .007, 'brass', n=6) for k in range(5)]
    [garment(R, a + .13, 1.66, z, PI / 2, L, c) for z, L, c in ((1.62, .95, '#2c3440'), (2.1, 1.08, '#5a4632'), (2.58, .82, '#4a2a26'))]
    with R.frame(a, 0, 0, 0):
        for i, z in enumerate((3.85, 5.6)):
            x = .62; R.box(x, .7, z, 1.0, .045, .62, 'walnut', '#5c4637', bevel=.014); R.cyl(x + .1, 0, z, .04, .7, 'iron', DK, 10); R.lathe([(.22, 0), (.2, .025), (.04, .06)], x + .1, 0, z, 'iron', DK, 14); R.solid(x, 0, z, 1.0, .75, .6, 0, 'wood', cover=True)
            for s in (-1, 1): R.box(x - .02, 0, z + s * .62, 1.06, .4, .42, 'walnut', W1, bevel=.008); R.box(x - .02, .4, z + s * .6, 1.02, .1, .42, 'leather', '#43241f', bevel=.035); R.box(x - .02, .0, z + s * .84, 1.1, 1.22, .06, 'walnut', W2, bevel=.012); R.box(x - .02, .55, z + s * .785, 1.0, .5, .07, 'leather', '#43241f', bevel=.03); R.solid(x, 0, z + s * .68, 1.06, 1.2, .44, 0, 'wood', cover=True)
            R.lathe([(.035, 0), (.04, .05), (.034, .06), (.03, .02)], x - .3, .745, z, 'plastic', '#8a2a1c', 12, glow=.9); pendant(R, x, C - .14, z, .95, .15, '#26382f', 1.7, '#ffd9a8')
    from art import hang; hang(R, 'sea', a + .04, 1.95, 2.95, .8, .55, PI / 2, 41, 'black', label=False); hang(R, 'city', a + .04, 1.95, 4.7, .8, .55, PI / 2, 42, 'black', label=False)
    im = Image.new('RGB', (256, 256), '#1a1714'); d = ImageDraw.Draw(im)
    for k in range(20):
        q = k * 18 - 99; d.pieslice([22, 22, 234, 234], q, q + 18, fill=('#17181a', '#d9cfb0')[k % 2])
        for e0, e1 in ((22, 32), (84, 92)): d.arc([e0, e0, 256 - e0, 256 - e0], q, q + 18, fill=('#8a1f1c', '#1f5a34')[k % 2], width=9)
        text(d, (128 + 117 * math.cos(math.radians(q + 9)), 128 + 117 * math.sin(math.radians(q + 9))), str((20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)[k]), fit(d, '20', 'Oswald', 16, 13), '#e9e2cc')
    d.ellipse([116, 116, 140, 140], fill='#1f5a34'); d.ellipse([122, 122, 134, 134], fill='#8a1f1c')
    R.box(a + .03, 1.42, 7.1, .03, .66, .9, 'corkboard', '#7a5a38', bevel=.006); R.tube([(a + .045, 1.75, 7.1), (a + .075, 1.75, 7.1)], .235, 'rubber', '#1a1714', n=24); wallpic(R, im, a + .076, 1.75, 7.1, .45, .45, PI / 2, off=.001, size=(170, 170)); [R.tube([(a + .078, 1.75 + u, 7.1 + v), (a + .2, 1.76 + u, 7.1 + v)], .004, 'steel', c, n=5) for u, v, c in ((.04, -.05, '#c9cccb'), (.09, .1, '#c9cccb'), (-.03, .33, '#a8231d'))]
    with R.frame(1.15, 0, ZP, PI):   # a jukebox: arches of coloured light
        R.box(0, 0, .3, .86, .95, .56, 'walnut', '#4d3528', bevel=.02); R.box(0, .95, .3, .8, .5, .5, 'walnut', '#4d3528', bevel=.12)
        for k, (w, c) in enumerate(((.38, '#c2571f'), (.32, '#c9a23c'), (.26, '#2f7a5a'))): R.tube([(-w, .1, .59), (-w, .95, .59), (-w * .8, 1.22, .59), (-w * .3, 1.36 - k * .04, .59), (w * .3, 1.36 - k * .04, .59), (w * .8, 1.22, .59), (w, .95, .59), (w, .1, .59)], .02, 'plastic', c, n=8, glow=.8)
        R.box(0, .62, .585, .42, .3, .012, 'paper', '#efe0b8', bevel=0, glow=.5); [R.box(0, .66 + i * .05, .593, .36, .006, .002, 'paint', '#6b2c1c', bevel=0) for i in range(5)]; R.box(0, .16, .585, .42, .4, .012, 'steel', '#5a5650', bevel=.002); R.solid(0, 0, .3, .86, 1.4, .58, 0, 'wood'); R.spot((0, .9, .75), (0, -.2, 1), 1.6, '#ff9a4a', 130, .8, r=.15)
    [pendant(R, cx - .1, C - .02, z, .85, .16, '#26382f', 1.9, '#ffd9a8') for z in (2.5, 4.2, 5.9)]; downlight(R, -.4, C, 7.2, 1.1, '#ffd9a8'); downlight(R, -1.6, C, .9, 1.0, '#ffd9a8'); downlight(R, -.3, C, 4.4, .8, group='B'); camera(R, 'cam0', a, 2.75, 7.7, PI / 2 + .8)
    for n, x, z, y in (('clerk', b - .92, 4.85, -PI / 2), ('counter', cx - .62, 4.98, PI / 2), ('till', b - .95, 6.2, PI / 2), ('tips', cx - .7, 6.2, PI / 2), ('table', a + 1.5, 4.7, -PI / 2)): R.point(n, x, 0, z, y, kind='stand')
    return R
