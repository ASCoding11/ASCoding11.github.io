"""The lobby of Hale Meridian, 57th Street, and what is behind it: marble and bronze to be looked at, then two staff doors, a corridor, the plant room, the store with the
window cleaners' cradle, a broom closet, the service stairs. 'the-viewing' (js/story/m15.js) finds its places here as tower.<name>: seven things worth seeing while Hale looks away."""
from kit import *; from stuff import *; from grand import *; from art import hang, _mix
from front import *
import dress as D
X0, X1 = -14.5, 14.5; H = 8.55; C0 = 8.2; ZB = 16.6; ZP = 16.75; ZC = 19.0; ZD = 21.2; ZR = 21.35; ZE = 25.7; C1 = 3.4; XL = 8.2; SD = 11.5
PALE, GREEN, INK, BLOCK = '#c4bba8', '#2c3a34', '#1c2320', '#c3c5bd'; LIFTS = (-6.5, -4.3, 4.3, 6.5)
def onwall(R, x, z, yaw): return R.frame(x, 0, z, yaw)   # +z looks into the room
def lifts(R):
    names = ('1 - 40', '1 - 40', '41 - 94', 'FREIGHT')
    lf, d = pic(300, 1210, '#a47e40'); d.rectangle([0, 0, 299, 1209], outline='#5f4720', width=10)
    for k in range(11): t = -PI / 2 + (k - 5) * .16; d.line([150, 1180, 150 + 1150 * math.cos(t), 1180 + 1150 * math.sin(t)], fill='#c79f58' if k % 2 else '#6b5026', width=5)
    for k, r_ in enumerate((90, 118, 250, 278, 430, 458, 650, 678)): d.arc([150 - r_, 1180 - r_, 150 + r_, 1180 + r_], 180, 360, fill='#d8b26a' if k % 2 else '#5f4720', width=6)
    d.rectangle([24, 24, 275, 150], fill='#8e6a32', outline='#d8b26a', width=5); [d.line([24 + 36 * k, 150, 60 + 36 * k, 24], fill='#d8b26a', width=4) for k in range(7)]
    for i, x in enumerate(LIFTS):
        with onwall(R, x, ZB, PI):
            for s in (-1, 1): R.box(s * .72, 0, .05, .2, 2.75, .14, 'brass', BRONZE, bevel=.012); R.box(s * .305, .015, .012, .6, 2.42, .03, 'chrome', '#b08a4c', bevel=.004); wallpic(R, lf, s * .305, 1.225, .0285, .585, 2.36, 0)
            R.box(0, 2.45, .05, 1.24, .3, .14, 'brass', BRONZE, bevel=.012); R.box(0, 2.75, .06, 1.72, .1, .2, 'brass', '#8a6a3a', bevel=.012); R.box(0, .001, .1, 1.24, .008, .2, 'brass', '#7a5c30', bevel=0)
            im, d = pic(240, 56, '#14110b'); text(d, (120, 29), names[i], font('Oswald', 34), '#ffd98a'); wallpic(R, im, 0, 2.6, .125, .62, .145, 0, glow=.7)
            if i in (0, 2, 3):   # its buttons; the third has none for ninety-four
                bx = 1.1 if i else -1.1; R.box(bx, .95, .02, .2, .46, .03, 'brass', '#a9834a', bevel=.006)
                if i == 2: im, d = pic(150, 300, '#a9834a'); [d.ellipse([75 - 21, 30 + k * 52, 75 + 21, 72 + k * 52], fill='#efe2bd', outline='#5a4420', width=3) for k in range(3)]; [text(d, (75, 51 + k * 52), t, font('Oswald', 24), '#2a2012') for k, t in enumerate(('93', '60', '41'))]; d.ellipse([53, 212, 97, 256], fill='#d8b878', outline='#3a2c14', width=4); d.ellipse([68, 222, 82, 236], fill='#0c0a06'); d.polygon([(72, 232), (78, 232), (82, 250), (68, 250)], fill='#0c0a06'); text(d, (75, 278), '94', font('Oswald', 26), '#2a2012'); wallpic(R, im, bx, 1.18, .037, .19, .4, 0)
                else: R.box(bx, 1.14, .036, .06, .06, .012, 'paint', '#ffcf7a', bevel=.004, glow=.9)
def globe(R):   # a meridian globe in bronze tubes on dark marble, lit from behind; the name under it
    y, r = 5.35, 2.05
    with onwall(R, 0, ZB, PI):
        P = lambda f: [(f(a)) for a in np.linspace(0, 2 * PI, 49)]
        for q in (0, .28, .56, .8, 1.0): t = .042 if q in (0, 1.0) else .022; R.tube(P(lambda a: (r * q * math.sin(a), y + r * math.cos(a), .16 + .5 * math.sqrt(max(0, 1 - q * q)) * abs(math.sin(a)))) if q else [(0, y + r * math.cos(a), .16 + .5 * math.sin(a)) for a in np.linspace(0, PI, 25)], t, 'brass', '#c79a4e', n=6, caps=False)
        for b in (-.72, -.4, 0, .4, .72): w = r * math.sqrt(1 - b * b); R.tube([(w * math.sin(a), y + r * b, .16 + .5 * math.sqrt(1 - b * b) * math.cos(a)) for a in np.linspace(-PI / 2, PI / 2, 25)], .022, 'brass', '#c79a4e', n=6, caps=False)
        R.tube([(0, y - r - .42, .16), (0, y + r + .42, .16)], .03, 'brass', '#c79a4e', n=8); [R.tube([(math.cos(a) * r * .9, y + math.sin(a) * r * .9, .02), (math.cos(a) * r * .9, y + math.sin(a) * r * .9, .16)], .02, 'brass', BRONZE, n=6) for a in np.arange(4) * PI / 2 + PI / 4]
        R.spot((0, y, .6), (0, 0, -1), 20, '#ffd9a0', 150, .6, .3); im = namesign('HALE MERIDIAN', 1100, 130, INK, '#d8b06a', 'PlayfairDisplay', .74); wallpic(R, im, 0, 2.35, .066, 4.2, .5, 0, glow=.6)
        for s in (-1, 1): R.box(s * 2.85, .0, .06, .12, C0, .1, 'brass', BRONZE, bevel=.01)
def lobby(R):
    M = ('marble', PALE); k = dict(dado=(1.0, 'marble', GREEN, INK)); W = .5
    R.wall((X0, .3), (X0, ZB), *M, h=C0, **k); R.wall((X1, ZB), (X1, .3), *M, h=C0, **k)
    R.wall((X0, ZB), (X1, ZB), 'marble', PALE, h=C0, th=.15, holes=[(s * SD - .5 - X0, s * SD + .5 - X0, 0, 2.2) for s in (-1, 1)], jamb=('brass', BRONZE), **k)
    R.box(0, 0, ZB - .03, 5.6, C0, .06, 'marble', INK, bevel=0, skip='sb')
    for s, X in ((-1, X0), (1, X1)):   # bronze fins with light between them, up both long walls
        for i in range(8):
            z = 1.6 + i * 2.1; R.box(X - s * .09, 1.02, z, .18, C0 - 1.02, .09, 'brass', BRONZE, bevel=.01, skip='b')
            if i % 2 == 0 and i < 7: R.box(X - s * .05, 1.15, z + 1.05, .02, C0 - 1.7, .05, 'paint', '#fff0d0', bevel=0, glow=2.4, lamp='A'); [R.spot((X - s * .12, y, z + 1.05), (-s, 0, 0), 3.2, '#ffe2b4', 160, .6, .2) for y in (2.4, 5.2)]
    # the floor: pale terrazzo in a dark border, and the meridian itself, a line of brass with its degrees, from the door to the globe
    R.poly([(X0, .02), (X1, .02), (X1, ZB), (X0, ZB)], 0, 'terrazzo', '#8f8778'); [R.box(s * (X1 - .5), .0005, 8.4, .4, .003, 15.4, 'marble', INK, bevel=0) for s in (-1, 1)]; [R.box(0, .0005, z, 28.6, .003, .4, 'marble', INK, bevel=0) for z in (.9, ZB - .5)]
    R.box(0, .001, 8.4, .07, .005, 15.6, 'brass', '#c79a4e', bevel=0); [R.box(0, .001, 1.6 + i * .5, 1.5 if i % 5 == 0 else .6, .0045, .025, 'brass', '#c79a4e', bevel=0) for i in range(28)]
    for i in range(6): im, d = pic(150, 70, '#2f2a22'); d.rectangle([4, 4, 145, 65], outline='#c79a4e', width=4); text(d, (75, 35), f'{40 + i} N', font('Oswald', 40), '#e0b868'); R.decal(im, (1.28, .005, 1.5 + i * 2.5), (.82, .005, 1.5 + i * 2.5), (.82, .005, 1.7 + i * 2.5), (1.28, .005, 1.7 + i * 2.5), size=(75, 35))
    # the ceiling: three deep troughs of light
    xs = [X0, -9.4, -5.6, -1.9, 1.9, 5.6, 9.4, X1]; R.poly([(X0, .3), (X1, .3), (X1, ZB), (X0, ZB)], C0, 'plaster', '#d8d0bf', up=False)
    for x in (-7.5, 0, 7.5):
        for j in range(4): a = 1.5 + j * 3.6; R.lamp((x - .8, C0 - .06, a), (x + .8, C0 - .06, a), (x + .8, C0 - .06, a + 3.2), (x - .8, C0 - .06, a + 3.2), 2.3, '#ffeed2', glow=1.7)
        [R.box(x + s * .9, C0 - .34, 8.4, .14, .34, 14.9, 'brass', BRONZE, bevel=.01, skip='t') for s in (-1, 1)]; [R.box(x, C0 - .22, 1.35 + j * 3.6, 1.7, .22, .08, 'brass', BRONZE, bevel=.006, skip='t') for j in range(5)]
    for x in (-11.2, -3.7, 3.7, 11.2): [downlight(R, x, C0, z) or R.spot((x, C0 - .02, z), (0, -1, 0), 15, '#ffe4bc', 70, .5, .1) for z in (5.0, 12.2)]
    for x in (-5.0, 5.0):   # four square piers
        for z in (5.0, 11.6): R.box(x, 0, z, .84, .16, .84, 'marble', INK, bevel=.012); R.box(x, .16, z, .74, C0 - .16, .74, 'marble', GREEN, bevel=.02, skip='tb'); R.solid(x, 0, z, .8, C0, .8, 0, 'stone'); [R.box(x + a * .37, .16, z + b * .37, .06, C0 - .16, .06, 'brass', BRONZE, bevel=.006, skip='tb') for a in (-1, 1) for b in (-1, 1)]
def desk(R):   # Stroud's: a long green marble counter, five screens, one pad of forms
    x, z = 9.6, 8.3; L = 5.2
    R.box(x, 0, z, .62, 1.12, L, 'marble', GREEN, bevel=.02, solid='stone', cover=True); R.box(x - .02, 1.12, z, .82, .05, L + .2, 'marble', INK, bevel=.014); R.box(x - .318, .3, z, .02, .05, L - .3, 'brass', '#c79a4e', bevel=0); R.box(x - .318, .75, z, .02, .05, L - .3, 'brass', '#c79a4e', bevel=0)
    for s in (-1, 1): R.box(x + .75, 0, z + s * (L / 2 - .3), 1.1, 1.12, .6, 'marble', GREEN, bevel=.02, solid='stone', cover=True); R.box(x + .8, 1.12, z + s * (L / 2 - .3), 1.1, .05, .8, 'marble', INK, bevel=.014)
    R.box(x + .55, .74, z, .62, .04, L - 1.2, 'walnut', '#4c3422', bevel=.008)
    for i in range(4):
        a = z - 1.35 + i * .72 + (.15 if i > 1 else 0)
        with R.frame(x + .45, .78, a, PI / 2 + (i - 1.5) * .06): R.box(0, .12, 0, .56, .34, .025, 'plastic', '#15171a', bevel=.006); R.box(0, 0, -.02, .07, .14, .03, 'plastic', '#15171a', bevel=.004); R.box(0, 0, 0, .22, .012, .16, 'plastic', '#15171a', bevel=.004); im, d = pic(280, 168, '#0d1a1c'); [(d.rectangle([6 + (k % 3) * 91, 6 + (k // 3) * 80, 90 + (k % 3) * 91, 78 + (k // 3) * 80], fill=('#2b4a48', '#334038', '#1f3438')[(k + i) % 3]), d.line([10 + (k % 3) * 91, 60 + (k // 3) * 80, 86 + (k % 3) * 91, (48 + k * 3) + (k // 3) * 60], fill='#7fb0a4', width=2)) for k in range(6)]; wallpic(R, im, 0, .29, .0135, .53, .31, 0, off=.001, glow=1.5)
    im, d = pic(260, 340, '#f1eee2'); text(d, (130, 40), 'FORM NINE', fit(d, 'FORM NINE', 'Oswald', 200, 44), '#22272a'); text(d, (130, 80), 'Leave to be somewhere else', font('Oswald', 18), '#5a5f60'); [d.line([24, 120 + k * 32, 236, 120 + k * 32], fill='#9aa0a0', width=2) for k in range(5)]; text(d, (60, 305), 'signed', font('Oswald', 18), '#5a5f60')
    px, pz = x + .02, z + 1.62; R.box(px, 1.171, pz, .22, .03, .29, 'paper', '#efece0', bevel=.002, yaw=.08); R.decal(im, (px + .143, 1.2025, pz - .1), (px + .143, 1.2025, pz + .116), (px - .143, 1.2025, pz + .1), (px - .143, 1.2025, pz - .116), size=(200, 260)); R.tube([(px + .17, 1.178, pz - .06), (px + .15, 1.178, pz + .09)], .006, 'plastic', '#17325c', n=6)
    desk_lamp(R, x + .08, 1.17, z - 1.9, 1.8); mug(R, x + .55, .78, z + 1.5, '#26402f'); R.prop('modern_arm_chair_01', x + 1.5, 0, z + .4, -PI / 2 + .3, s=.9)
    # the rota behind it, and keys nobody has labelled
    im, d = pic(720, 480, '#ece8da'); d.rectangle([0, 0, 720, 70], fill='#22332d'); text(d, (360, 36), 'LOBBY AND 94: WHO STANDS WHERE', fit(d, 'LOBBY AND 94: WHO STANDS WHERE', 'Oswald', 660, 44), '#f2ead8')
    for i, (a, b) in enumerate((('00 - 08', 'NIGHT'), ('08 - 16', 'DAY'), ('16 - 24', 'EVENING'))): y = 100 + i * 118; d.rectangle([20, y, 700, y + 100], outline='#6a7068', width=3); text(d, (110, y + 50), a, font('Oswald', 38), '#22272a'); text(d, (110, y + 84), b, font('Oswald', 16), '#6a7068'); [d.rectangle([214 + k * 80, y + 14, 280 + k * 80, y + 86], fill=('#d9b45a', '#8fae9a', '#c98a6a')[(k + i) % 3]) for k in range(6)]
    d.rectangle([14, 208, 706, 226], outline='#b8281c', width=5); text(d, (360, 456), 'EVERYBODY CHANGES AT FOUR. ALL OF YOU. ONE FORM.', font('Oswald', 22), '#b8281c'); picture(R, im, X1, 1.75, 11.2, 1.5, 1.0, -PI / 2, '#22332d', mat=0, surf='walnut')
    with onwall(R, X1, 9.6, -PI / 2): R.box(0, 1.3, .05, .7, .9, .1, 'walnut', '#4c3422', bevel=.008); [R.box(-.24 + (k % 5) * .12, 1.42 + (k // 5) * .22, .106, .03, .07, .008, 'brass', '#c79a4e', bevel=.002) for k in range(20) if k not in (7, 13)]
def lounge(R):
    x, z = -10.4, 6.2; R.box(x, .001, z, 5.2, .014, 4.4, 'carpet', '#2e4a40', bevel=.004); R.box(x, .0012, z, 5.4, .012, 4.6, 'carpet', '#8a6a34', bevel=.004)
    for a, b, yaw, L in ((x, z + 1.75, PI, 3.0), (x, z - 1.75, 0, 3.0), (x - 2.35, z, PI / 2, 1.1)):   # low, square, cream leather on bronze: nobody has ever sat back in them
        with R.frame(a, 0, b, yaw):
            R.box(0, .05, 0, L - .1, .06, .8, 'brass', BRONZE, bevel=.01); R.box(0, .11, 0, L, .2, .92, 'leather', '#a89878', bevel=.03); n = max(1, round(L)); [R.box(-L / 2 + .16 + (k + .5) * (L - .32) / n, .3, .08, (L - .32) / n - .01, .15, .72, 'leather', '#b8a888', bevel=.045) for k in range(n)]
            R.box(0, .3, -.36, L, .42, .2, 'leather', '#a89878', bevel=.05); [R.box(q * (L / 2 - .08), .3, .06, .16, .26, .78, 'leather', '#a89878', bevel=.04) for q in (-1, 1)]; R.solid(0, 0, 0, L, .72, .92, 0, 'wood', cover=True)
    R.prop('modern_coffee_table_01', x, 0, z, PI / 2, solid='wood'); im = sign(200, 260, '#22332d', [('HALE', 'PlayfairDisplay', '#d8b06a', .3, .16), ('THE VIEW IS THE POINT', 'Oswald', '#d8b06a', .62, .055)]); y = R.size('modern_coffee_table_01')[1][1]; R.box(x + .1, y, z + .1, .21, .02, .28, 'paper', '#22332d', yaw=.3, bevel=.002)
    for a, b in ((-13.9, 2.1), (-13.9, 10.0), (-7.0, 9.4)): R.lathe([(0, 0), (.26, 0), (.36, .1), (.38, .55), (.34, .6), (.3, .55)], a, 0, b, 'marble', INK, 20); R.solid(a, 0, b, .7, .62, .7, 0, 'stone', cover=True); R.prop('potted_plant_01', a, .3, b, a + b, s=1.35)
    # the house telephone, in a niche of its own
    with onwall(R, X0, 12.8, PI / 2):
        R.box(0, 0, .22, .9, .82, .4, 'marble', GREEN, bevel=.012, solid='stone', cover=True); R.box(0, .82, .22, 1.0, .04, .5, 'marble', INK, bevel=.01); R.box(0, .86, .22, .2, .07, .22, 'plastic', '#efe6d0', bevel=.02); R.tube([(-.15, .97, .22), (-.1, .985, .22), (.1, .985, .22), (.15, .97, .22)], [.032, .018, .018, .032], 'plastic', '#efe6d0', n=8); R.cyl(0, .925, .27, .06, .012, 'brass', '#c79a4e', n=16)
        im = sign(420, 90, INK, [('HOUSE TELEPHONE', 'Oswald', '#d8b06a', .52, .5)]); wallpic(R, im, 0, 1.75, .0, .9, .19, 0, glow=.3); R.box(0, 2.2, .1, .5, .05, .16, 'brass', BRONZE, bevel=.01); R.spot((0, 2.18, .16), (0, -1, .1), 6, '#ffe0b0', 70, .5, .05)
def model(R):   # the tower among its neighbours, on a plinth: everything else is smaller, on purpose
    x, z = -4.9 + 1.6, 8.3; x = -5.0; r = np.random.default_rng(11)
    R.box(x, 0, z, 2.2, .8, 2.2, 'marble', GREEN, bevel=.02, solid='stone', cover=True); R.box(x, .8, z, 2.3, .05, 2.3, 'marble', INK, bevel=.012); g = .85
    for i in range(7):
        for j in range(7):
            if i == 3 and j == 3: continue
            a, b = x + (i - 3) * .3, z + (j - 3) * .3; h = .08 + .24 * r.random() ** 2; w, d = .13 + .1 * r.random(), .13 + .1 * r.random(); R.box(a, g, b, w, h, d, 'plastic', ('#cfc8b8', '#bdb6a6', '#d8d2c4')[int(r.integers(3))], bevel=0, skip='b')
            if h > .25: R.box(a, g + h, b, w * .6, .07, d * .6, 'plastic', '#bdb6a6', bevel=0, skip='b')
    for k in range(7): R.box(x, g, z - .06 + k * .012, .12, 1.0 + k * .055 if k < 6 else 1.42, .2 - k * .026, 'brass', '#d8ac5c', bevel=0, skip='b')
    a = 1.08
    for p, q in (((-a, a), (a, a)), ((a, a), (a, -a)), ((a, -a), (-a, -a)), ((-a, -a), (-a, a))): R.glass((x + p[0], g, z + p[1]), (x + q[0], g, z + q[1]), (x + q[0], g + 1.6, z + q[1]), (x + p[0], g + 1.6, z + p[1]))
    [R.box(x + p * a, g, z + q * a, .025, 1.6, .025, 'brass', BRONZE, bevel=0) for p in (-1, 1) for q in (-1, 1)]; [R.box(x, g + 1.6, z + q * a, 2.18, .025, .025, 'brass', BRONZE, bevel=0) for q in (-1, 1)]; [R.box(x + q * a, g + 1.6, z, .025, .025, 2.18, 'brass', BRONZE, bevel=0) for q in (-1, 1)]
    im = sign(420, 80, INK, [('HALE MERIDIAN, 1:900. DO NOT LEAN.', 'Oswald', '#d8b06a', .52, .36)]); wallpic(R, im, x, .5, z - 1.1, 1.1, .21, PI, glow=.2); R.spot((x, C0 - .4, z), (0, -1, 0), 26, '#fff0d8', 24, .4, .05)
def dressing(R):   # what the money bought for the walls and the floor, and what the staff have left lying about under it
    # the floor: brass strips between the pours, a ring of dark marble, and the wind rose the meridian runs through
    for x in (-12, -9.6, -7.2, -4.8, -2.4, 2.4, 4.8, 7.2, 9.6, 12): R.box(x, .001, 8.4, .012, .0035, 14.6, 'brass', '#a98a4a', bevel=0)
    for z in (3.5, 5.9, 10.9, 13.3): R.box(0, .001, z, 27.6, .0034, .012, 'brass', '#a98a4a', bevel=0)
    c, y = 8.35, .0048; ring = lambda r0, r1, y, surf, tint, n=64: [R.quad((r1 * math.sin(a), y, c + r1 * math.cos(a)), (r1 * math.sin(b), y, c + r1 * math.cos(b)), (r0 * math.sin(b), y, c + r0 * math.cos(b)), (r0 * math.sin(a), y, c + r0 * math.cos(a)), surf, tint) for a, b in ((2 * PI * k / n, 2 * PI * (k + 1) / n) for k in range(n))]
    ring(0.02, 3.3, y, 'marble', '#cdbfa4'); ring(2.86, 3.22, y + .0006, 'marble', INK); ring(3.22, 3.27, y + .0009, 'brass', '#c79a4e'); ring(2.8, 2.86, y + .0009, 'brass', '#c79a4e'); ring(1.5, 1.53, y + .0009, 'brass', '#c79a4e')
    for k in list(range(1, 16, 2)) + list(range(2, 16, 4)) + list(range(0, 16, 4)):   # sixteen points, the four great ones last and on top
        a = k * PI / 8; L = 2.74 if k % 4 == 0 else 2.2 if k % 2 == 0 else 1.45; q = .34 if k % 4 == 0 else .27 if k % 2 == 0 else .16; yy = y + (.0024 if k % 4 == 0 else .0018 if k % 2 == 0 else .0012)
        p = lambda r, b: (r * math.sin(b), yy, c + r * math.cos(b)); w = PI / 4 if k % 2 == 0 else PI / 8
        for sg, col in ((-1, INK if k % 4 else GREEN), (1, '#e6dcc4' if k % 4 else '#c79a4e')): t = [p(0, 0), p(q, a + sg * w), p(L, a)]; t = t if sg < 0 else [t[0], t[2], t[1]]; tri(R, t, 'marble' if k % 4 or sg < 0 else 'brass', col)
    for k, n in enumerate('NESW'): im, d = pic(120, 120, INK); text(d, (60, 62), n, font('PlayfairDisplay', 96), '#e0b868'); a = k * PI / 2; r = 3.04; u, v = -r * math.sin(a), c + r * math.cos(a); h = .15; R.decal(im, (u + h, y + .0016, v - h), (u - h, y + .0016, v - h), (u - h, y + .0016, v + h), (u + h, y + .0016, v + h), size=None, key='rose' + n)
    # the back wall: two bronze panels of the city as Hale sees it, six clocks for places he has never been to, and fins up the ends
    with onwall(R, 0, ZB, PI):
        for s in (-1, 1):
            im = skyline(5 + s); R.box(s * 5.5, 3.25, .03, 5.0, 4.1, .06, 'brass', BRONZE, bevel=.015); wallpic(R, im, s * 5.5, 5.3, .062, 4.7, 3.8, 0); [R.box(s * 5.5, yy, .07, 5.1, .09, .1, 'brass', '#a9834a', bevel=.015) for yy in (3.2, 7.31)]
            [R.spot((s * 5.5 + q, 7.6, .75), (0, -.8, -.5), 14, '#ffe0b0', 95, .7, .3) for q in (-1.3, 1.3)]; R.tube([(s * 5.5 - 2.2, 7.62, .5), (s * 5.5 + 2.2, 7.62, .5)], .035, 'brass', BRONZE, n=8); [R.tube([(s * 5.5 + q, 7.62, .5), (s * 5.5 + q, 7.7, .0)], .018, 'brass', BRONZE, n=6) for q in (-1.9, 0, 1.9)]
            for x in (8.75, 14.2): R.box(s * x, 1.02, .07, .16, C0 - 1.02, .14, 'brass', BRONZE, bevel=.01, skip='b')
            R.box(s * SD, 3.3, .03, 4.4, 1.55, .06, 'marble', INK, bevel=.012); [R.box(s * SD, yy, .05, 4.5, .05, .1, 'brass', '#a9834a', bevel=.01) for yy in (3.27, 4.85)]
            for i, (n, hh, mm) in enumerate((('NEW YORK', 7, 52), ('LONDON', 12, 52), ('GENEVA', 1, 52)) if s > 0 else (('DUBAI', 4, 52), ('HONG KONG', 8, 52), ('TOKYO', 9, 47))):
                x = s * SD + (1 - i) * 1.42
                f, d = pic(300, 300, '#efe6cf'); d.ellipse([6, 6, 293, 293], outline='#2a241a', width=6)
                for k in range(12): a = k * PI / 6; d.line([150 + 118 * math.sin(a), 150 - 118 * math.cos(a), 150 + 136 * math.sin(a), 150 - 136 * math.cos(a)], fill='#2a241a', width=10 if k % 3 == 0 else 5)
                for a, l, w in (((hh % 12 + mm / 60) * PI / 6, 72, 13), (mm * PI / 30, 112, 8)): d.line([150 - 18 * math.sin(a), 150 + 18 * math.cos(a), 150 + l * math.sin(a), 150 - l * math.cos(a)], fill='#1b1712', width=w)
                d.ellipse([138, 138, 162, 162], fill='#8a6a3a'); N = 28; rr = .4; R.tube([(x + (rr + .02) * math.cos(a), 4.18 + (rr + .02) * math.sin(a), .085) for a in np.linspace(0, 2 * PI, N + 1)], .032, 'brass', '#c79a4e', n=8)
                R.decal(disc(f), (x - rr, 4.18 - rr, .075), (x + rr, 4.18 - rr, .075), (x + rr, 4.18 + rr, .075), (x - rr, 4.18 + rr, .075), size=None, key='tz' + n)
                im = sign(300, 60, INK, [(n, 'Oswald', '#d8b06a', .52, .6)]); wallpic(R, im, x, 3.5, .062, .9, .18, 0)
    # by the door: a mat, umbrellas nobody came back for; by the desk: the day's papers, a visitors' book, somebody's hat
    D.mat(R, 0, 1.55, 2.6, 1.5); D.umbrellas(R, -2.0, .95, ('#1c2320', '#5a2a28', '#26384a'), 4)
    D.newspaper(R, 9.62, 1.171, 7.55, PI / 2 + .1, 'HALE BUYS THE SKY'); D.fedora(R, 9.7, 1.171, 9.55, .5, '#3a3a36'); D.bell(R, 9.4, 1.171, 8.6)
    # bronze posts and rope round the model, two urns of green by the globe, a low bench against each long wall
    ropes(R, [(-6.5, 6.8), (-6.5, 9.8)], '#5a1f22')
    for s in (-1, 1): R.lathe([(0, 0), (.3, 0), (.3, .06), (.14, .12), (.12, .3), (.3, .42), (.44, .7), (.46, .95), (.52, 1.0), (.5, 1.04), (.42, 1.0)], s * 2.5, 0, 16.15, 'brass', '#8a6a3a', 24); R.solid(s * 2.5, 0, 16.15, .9, 1.1, .9, 0, 'metal', cover=True); R.prop('potted_plant_01', s * 2.5, .62, 16.15, 1.1 * s, s=1.15)
def tri(R, t, surf, tint): a, b, c = t; R.quad(a, b, c, c, surf, tint)
def disc(im):   # a round picture: what is outside the rim is clear
    from PIL import Image, ImageDraw
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([3, 3, im.size[0] - 4, im.size[1] - 4], fill=255); im = im.convert('RGBA'); im.putalpha(m); return im
def skyline(seed):   # beaten bronze: towers in five depths under a sun with rays, and the one in the middle taller than it is
    W, H_ = 1410, 1140; im, d = pic(W, H_, '#6e5228'); r = np.random.default_rng(seed); cx, cy = W * (.32 if seed > 5 else .68), 330
    for k in range(48): a = k * PI / 24; b = a + PI / 48; d.polygon([(cx, cy), (cx + 1900 * math.cos(a), cy + 1900 * math.sin(a)), (cx + 1900 * math.cos(b), cy + 1900 * math.sin(b))], fill='#7d5f30')
    for q, c in ((190, '#a9834a'), (168, '#d8b26a'), (120, '#e6c684')): d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=c)
    for j, (c, e, base) in enumerate((('#8a6a38', '#9c7a44', 640), ('#785a2c', '#a9834a', 740), ('#644a22', '#b48e52', 850), ('#4e3818', '#c79a4e', 960), ('#362610', '#d8b06a', 1060))):
        x = -40
        while x < W:
            w = int(r.integers(60, 150)); h = int(r.integers(110, 420) * (1 - j * .1)); top = base - h; d.rectangle([x, top, x + w, H_], fill=c, outline=e, width=4)
            if r.random() < .6: q = w // 4; d.rectangle([x + q, top - 46, x + w - q, top], fill=c, outline=e, width=4); d.line([x + w // 2, top - 46, x + w // 2, top - 46 - int(r.integers(20, 90))], fill=e, width=4)
            for u in range(x + 16, x + w - 8, 18): d.line([u, top + 16, u, min(H_, top + h)], fill=e, width=2)
            x += w - 6
    x = W // 2
    for k in range(6): w = 190 - k * 28; d.rectangle([x - w // 2, 470 - k * 74, x + w // 2, H_], fill='#4a3414', outline='#ecc878', width=6)
    d.line([x, 100, x, 20], fill='#ecc878', width=7); [d.line([x + u, 500, x + u, H_], fill='#c79a4e', width=3) for u in range(-80, 81, 20)]; d.rectangle([4, 4, W - 5, H_ - 5], outline='#3a2a12', width=10); return im
def back(R):
    B = ('paintbrick', BLOCK); k = dict(dado=(1.2, 'paintbrick', '#6f8478', '#4d5c54')); J = ('steel', '#8a8f8c'); F = ('smoothfloor', '#8d8a82')
    R.poly([(X0, ZB), (X1, ZB), (X1, ZE), (X0, ZE)], 0, *F)
    for s in (-1, 1):   # the two passages from the lobby
        door(R, 'staff' + ('E' if s < 0 else 'W'), s * SD, ZB + .075, PI, .96, 2.16, 'steel', '#5a4a30', side=s, sign=None); im = sign(260, 60, INK, [('STAFF ONLY', 'Oswald', '#d8b06a', .52, .55)]); wallpic(R, im, s * SD, 2.4, ZB, .62, .14, PI, glow=.3)
        a, b = sorted((s * XL, s * X1)); R.wall((b, ZP), (a, ZP), *B, h=C1, th=.001, solid=None, holes=[(b - s * SD - .5, b - s * SD + .5, 0, 2.2, 'nojamb')], **k)
    R.wall((XL, ZP), (XL, ZC), *B, h=C1, **k); R.wall((-XL, ZC), (-XL, ZP), *B, h=C1, **k); R.wall((X1, ZD), (X1, ZP), *B, h=C1, **k); R.wall((X0, ZP), (X0, ZD), *B, h=C1, **k); R.wall((XL, ZC), (-XL, ZC), *B, h=C1, th=.15, **k)
    op = [(-10.5, 1.0, 2.6), (-1.4, .45, 2.1), (1.75, .6, 2.2), (9.0, 1.0, 2.6)]; R.wall((X0, ZD), (X1, ZD), *B, h=C1, th=.15, holes=[(x - w - X0, x + w - X0, 0, h) for x, w, h in op], jamb=J, **k)
    for a, b, c, d in ((X0, ZP, -XL, ZC), (XL, ZP, X1, ZC), (X0, ZC, X1, ZD), (X0, ZR, -2.45, ZE), (-2.3, ZR, -.4, 22.7)): R.poly([(a, b), (c, b), (c, d), (a, d)], C1, 'concrete', '#a8a59c', up=False)
    for x in (-12.6, -7.4, -2.2, 3.0, 8.2, 12.8): strip(R, x, C1, 20.3, 0, 1.2, 14, '#eef2e8')
    [strip(R, s * SD, C1, 17.9, 0, 1.2, 12, '#eef2e8') for s in (-1, 1)]
    for y, z, r, c in ((3.12, 19.25, .075, '#7a8f86'), (3.14, 19.45, .045, '#b06a3a'), (3.14, 19.58, .045, '#b06a3a')): R.tube([(X0 + .1, y, z), (X1 - .1, y, z)], r, 'paint', c, n=9); [R.box(x, y - r - .015, z, .035, .02, r * 2.4, 'steel', '#8a8f8c', bevel=0) for x in np.arange(-13, 14, 3.2)]
    [exitsign(R, s * SD, 2.55, ZP + .01, 0) for s in (-1, 1)]; im, d = pic(420, 120, '#26402f'); text(d, (210, 60), '<  STORE      STAIRS   PLANT  >', fit(d, '<  STORE      STAIRS   PLANT  >', 'Oswald', 380, 50), '#f2ead8'); wallpic(R, im, 0, 2.2, ZC + .001, 1.5, .42, 0)
    # ---- the plant room: as high as the lobby, all of it pipes
    a, b = 3.9, X1; R.wall((b, ZR), (a, ZR), *B, h=C0, th=.001, solid=None, holes=[(b - 10.0, b - 8.0, 0, 2.6, 'nojamb')], **k); R.wall((a, ZR), (a, ZE), *B, h=C0, **k); R.wall((a, ZE), (b, ZE), *B, h=C0, **k); R.wall((b, ZE), (b, ZR), *B, h=C0, **k); R.poly([(a, ZR), (b, ZR), (b, ZE), (a, ZE)], C0, 'concrete', '#a8a59c', up=False)
    for i, (x, c, r) in enumerate(((5.0, '#3f6b5c', .2), (5.7, '#3f6b5c', .2), (6.35, '#9a4a2c', .13), (6.8, '#9a4a2c', .13), (7.3, '#c9b25a', .09))):
        R.tube([(x, .0, 25.25), (x, C0, 25.25)], r, 'paint', c, n=14); [R.cyl(x, y, 25.25, r * 1.35, .06, 'paint', c, n=14) for y in (1.0, 3.6, 6.3)]; h = 2.7 + i * .5; R.tube([(x, h, 25.25), (x, h, 24.6), (x + .001, h, 22.2)] if i % 2 else [(x, h, 25.25), (x, h, 24.4), (13.9, h, 24.4)], r * .7, 'paint', c, n=10)
        with R.frame(x, 1.45, 25.25 - r - .06): R.tube([(.15 * math.cos(t), .15 * math.sin(t), 0) for t in np.linspace(0, 2 * PI, 17)], .014, 'paint', '#a8281c', n=6, caps=False); [R.tube([(-.15 * math.cos(t), -.15 * math.sin(t), 0), (.15 * math.cos(t), .15 * math.sin(t), 0)], .009, 'paint', '#a8281c', n=5) for t in (0, PI / 2)]
    R.solid(6.1, 0, 25.25, 2.9, 3, .6, 0, 'metal')
    for x in (9.6, 11.6):   # two pumps on their beds
        R.box(x, 0, 24.7, 1.5, .18, .8, 'concrete', '#7a776f', bevel=.01); R.solid(x, 0, 24.7, 1.5, 1.0, .8, 0, 'metal', cover=True)
        R.tube([(x - .6, .55, 24.7), (x + .1, .55, 24.7)], .24, 'paint', '#4a6a8a', n=16); R.tube([(x + .1, .55, 24.7), (x + .55, .55, 24.7)], .31, 'paint', '#3f5a74', n=16); [R.box(x + q, .18, 24.7, .1, .2, .5, 'iron', '#2a2c2d', bevel=0) for q in (-.45, .3)]; R.tube([(x + .35, .8, 24.7), (x + .35, 2.4, 24.7), (x + .35, 2.4, 25.4)], .09, 'paint', '#3f6b5c', n=10); R.cyl(x + .35, 1.5, 24.7, .15, .05, 'paint', '#3f6b5c', n=14)
    [strip(R, x, C0 - .8, 23.4, PI / 2, 1.2, 16, '#eef2e8', drop=0) for x in (6.4, 9.6, 12.8)]
    # the Quiet Room's own cable: thick as an arm, in a tray, with a clock on its switch
    with onwall(R, X1, 23.2, -PI / 2):
        R.box(0, .9, .14, .9, 1.3, .28, 'paint', '#7c8a84', bevel=.014, solid='metal'); R.box(0, .95, .283, .82, 1.2, .012, 'paint', '#8b9a93', bevel=.006); im = sign(300, 110, '#d9a521', [('94', 'Oswald', '#1c1c1c', .32, .42), ('DO NOT ASK', 'Oswald', '#1c1c1c', .76, .24)]); wallpic(R, im, -.12, 1.95, .29, .5, .18, 0)
        im, d = pic(160, 160, '#efe9da'); d.ellipse([6, 6, 154, 154], outline='#22272a', width=6); [d.line([80 + 60 * math.sin(t), 80 - 60 * math.cos(t), 80 + 70 * math.sin(t), 80 - 70 * math.cos(t)], fill='#22272a', width=4) for t in np.arange(12) * PI / 6]; d.line([80, 80, 80 + 36 * math.sin(4.17 * PI / 6), 80 - 36 * math.cos(4.17 * PI / 6)], fill='#22272a', width=8); d.line([80, 80, 80 + 56 * math.sin(PI / 3), 80 - 56 * math.cos(PI / 3)], fill='#b8281c', width=5); wallpic(R, im, -.12, 1.55, .29, .3, .3, 0)
        R.tube([(.32, 0, .22), (.32, .9, .22)], .075, 'rubber', '#17181a', n=12); R.tube([(.32, 2.2, .22), (.32, C0, .22)], .075, 'rubber', '#17181a', n=12); [R.box(.32, y, .16, .26, .05, .16, 'steel', '#8a8f8c', bevel=.004) for y in (2.6, 3.8, 5.0, 6.2, 7.4)]
    R.prop('metal_tool_chest', 4.35, 0, 23.0, PI / 2, solid='metal', cover=True); R.prop('korean_fire_extinguisher_01', 11.0, 0, ZR + .25, 0)
    # ---- the broom closet: brooms, and a plan of the 94th floor that somebody uses to find it
    a, b, c = -2.3, -.4, 22.7; W2 = ('paint', '#b9b49f'); R.wall((b, ZR), (a, ZR), *W2, h=C1, th=.001, solid=None, holes=[(b + 1.4 - .45, b + 1.4 + .45, 0, 2.1, 'nojamb')]); R.wall((a, ZR), (a, c), *W2, h=C1); R.wall((a, c), (b, c), *W2, h=C1); R.wall((b, c), (b, ZR), *W2, h=C1)
    door(R, 'closet', -1.4, ZD + .075, PI, .86, 2.06, 'flush', '#7c8a80', side=1, sign=None); wallpic(R, sign(240, 80, '#f2ead8', [('BROOMS', 'Oswald', '#22332d', .52, .6)]), -1.4, 1.62, ZD - .024, .36, .12, PI); R.prop('plastic_broom', -.62, 0, 22.45, .3, tilt=-.12); R.prop('plastic_broom', -.85, 0, 22.5, 1.0, tilt=-.1); R.lathe([(0, 0), (.13, 0), (.16, .28), (.15, .28), (.12, .02), (0, .02)], -2.0, 0, 22.35, 'paint', '#c9a227', 16); [R.prop(n, -2.12, 1.33, 21.75 + i * .22, i) for i, n in enumerate(('bleach_bottle', 'all_purpose_cleaner', 'multi_cleaner_bottle'))]; R.box(-2.14, 1.3, 21.95, .28, .03, .95, 'ply', '#a8845a', bevel=.003)
    im, d = pic(520, 400, '#dfe6ea'); d.rectangle([20, 20, 500, 380], outline='#22405a', width=6); d.rectangle([60, 60, 300, 250], outline='#22405a', width=5); text(d, (180, 140), 'QUIET ROOM', font('Oswald', 34), '#22405a'); d.rectangle([300, 60, 360, 130], outline='#b8281c', width=6); text(d, (330, 96), 'me', font('Oswald', 26), '#b8281c'); d.rectangle([380, 60, 470, 250], outline='#22405a', width=4); text(d, (425, 150), 'lifts', font('Oswald', 24), '#22405a'); d.ellipse([160, 236, 200, 266], outline='#22405a', width=5); text(d, (260, 330), '94th floor: mops on Tuesdays', font('Oswald', 28), '#22405a'); wallpic(R, im, -1.45, 1.6, c, .62, .48, PI, off=.01); strip(R, -1.35, C1, 22.0, 0, .6, 7, '#fff0d0')
    # ---- the service stairs: up, and up
    a, b = -.25, 3.75; R.wall((b, ZR), (a, ZR), *B, h=C0, th=.001, solid=None, holes=[(b - 2.35, b - 1.15, 0, 2.2, 'nojamb')], **k); R.wall((a, ZR), (a, ZE), *B, h=C0); R.wall((a, ZE), (b, ZE), *B, h=C0); R.wall((b, ZE), (b, ZR), *B, h=C0); R.poly([(a, ZR), (b, ZR), (b, ZE), (a, ZE)], C0, 'concrete', '#8a877f', up=False)
    n = 11; ru, ri = .27, .185; zf = ZE - 1.15   # two flights and a landing, then a gate
    for i in range(n): x = b - 1.2 - (i + .5) * ru + .0; R.box(x, max(0, (i + 1) * ri - .22), ZE - .7, ru + .02, min(.22, (i + 1) * ri), 1.35, 'concrete', '#97958d', bevel=.004); R.box(x + ru / 2 - .02, (i + 1) * ri, ZE - .7, .04, .004, 1.33, 'paint', '#d9a521', bevel=0); R.solid(x, 0, ZE - .7, ru, (i + 1) * ri, 1.35, 0, 'stone')
    y0 = n * ri; R.box(a + .42, y0 - .2, ZE - 1.45, .9, .2, 2.85, 'concrete', '#97958d', bevel=.004); R.solid(a + .42, y0 - .3, ZE - 1.45, .9, .3, 2.85, 0, 'stone')
    for i in range(n): x = a + .87 + (i + .5) * ru; R.box(x, y0 + (i + 1) * ri - .22, ZE - 2.15, ru + .02, .22, 1.35, 'concrete', '#97958d', bevel=.004)
    R.solid(2.0, y0 - .1, ZE - 2.15, 3.2, 3.2, 1.35, 0, 'metal', see=True)
    for z, xa, ya, xb, yb in ((ZE - 1.42, b - 1.2, .9, a + .87, y0 + .9), (ZE - 1.5, a + .87, y0 + .9, a + .87 + n * ru, 2 * y0 + .9)): R.tube([(xa, ya, z), (xb, yb, z)], .02, 'paint', '#8e1c1a', n=8); [R.tube([(xa + (xb - xa) * t, ya + (yb - ya) * t - .9, z), (xa + (xb - xa) * t, ya + (yb - ya) * t, z)], .009, 'iron', '#33302c', n=5) for t in np.linspace(.03, .97, 9)]
    im = sign(300, 200, '#26402f', [('94', 'Oswald', '#f2ead8', .36, .5), ('FLOORS, THIS WAY', 'Oswald', '#f2ead8', .82, .14)]); wallpic(R, im, b, 1.8, 22.35, .75, .5, -PI / 2); strip(R, 1.7, C0 - .2, 23.3, 0, 1.2, 12, '#eef2e8')
    R.box(1.7, 2.35, ZR + .04, .9, .16, .08, 'steel', '#8a8f8c', bevel=.01); R.box(1.7, 2.37, ZR + .1, .8, .11, .04, 'paint', '#f2f6ea', bevel=.01, glow=3); R.spot((1.7, 2.4, ZR + .2), (0, -.25, 1), 5, '#eef2e8', 150, .6, .1)
    R.box(a + .04, 3.9, ZE - 1.4, .08, .16, .9, 'steel', '#8a8f8c', bevel=.01); R.box(a + .1, 3.92, ZE - 1.4, .04, .11, .8, 'paint', '#f2f6ea', bevel=.01, glow=3); R.spot((a + .2, 3.95, ZE - 1.4), (1, -.35, 0), 5, '#eef2e8', 150, .6, .1)
    # ---- the store: the window cleaners' cradle, two ropes, one of them tired
    a, b = X0, -2.45; R.wall((b, ZR), (a, ZR), *B, h=C1, th=.001, solid=None, holes=[(b + 10.5 - 1.0, b + 10.5 + 1.0, 0, 2.6, 'nojamb')], **k); R.wall((a, ZR), (a, ZE), *B, h=C1, **k); R.wall((a, ZE), (b, ZE), *B, h=C1, **k); R.wall((b, ZE), (b, ZR), *B, h=C1, **k); [strip(R, x, C1, 23.6, 0, 1.2, 14, '#eef2e8') for x in (-12.4, -8.4, -4.6)]
    cx, cz = -7.2, 24.4; L = 4.4; W3 = 1.0; Y = '#c9a227'
    R.box(cx, .28, cz, L, .05, W3, 'chequer', '#8d9190', bevel=.004); R.solid(cx, 0, cz, L, 1.2, W3, 0, 'metal', cover=True)
    for y in (.32, .8, 1.3): [R.tube([(cx - L / 2, y, cz + s * W3 / 2), (cx + L / 2, y, cz + s * W3 / 2)], .022, 'paint', Y, n=7) for s in (-1, 1)]; [R.tube([(cx + s * L / 2, y, cz - W3 / 2), (cx + s * L / 2, y, cz + W3 / 2)], .022, 'paint', Y, n=7) for s in (-1, 1)]
    for i in range(6): x = cx - L / 2 + i * L / 5; [R.tube([(x, .3, cz + s * W3 / 2), (x, 1.3, cz + s * W3 / 2)], .022, 'paint', Y, n=7) for s in (-1, 1)]
    im = sign(600, 90, Y, [('TWO PERSONS OR ONE AND A BUCKET', 'Oswald', '#1c1c1c', .52, .5)]); wallpic(R, im, cx, 1.05, cz - W3 / 2 - .03, 2.2, .33, PI); [R.tube([(cx + s * (L / 2 - .3), .1, cz + q * .35 - .05), (cx + s * (L / 2 - .3), .1, cz + q * .35 + .05)], .1, 'rubber', '#1a1b1c', n=12) for s in (-1, 1) for q in (-1, 1)]
    for s in (-1, 1):
        x = cx + s * (L / 2 - .15); R.tube([(x, 1.3, cz - .3), (x, 1.75, cz), (x, 1.3, cz + .3)], .03, 'paint', Y, n=7); R.box(x, 1.62, cz, .3, .3, .22, 'paint', '#8e2a1c', bevel=.02); t = '#a8a498' if s < 0 else '#7a5a34'; R.tube([(x, 1.9, cz), (x + .01, C1, cz)], .014 if s < 0 else .012, 'rusty' if s > 0 else 'steel', t, n=6)
        if s > 0: rr = np.random.default_rng(3); [R.tube([(x, 2.35, cz), (x + .07 * math.cos(q), 2.35 + .07 * k_, cz + .07 * math.sin(q))], .0025, 'rusty', t, n=3, caps=False) for q, k_ in zip(rr.random(14) * 6.28, rr.random(14) * 2 - 1)]
        for k_ in range(5): R.tube([(cx + s * 1.2 + (.2 + .012 * k_) * math.cos(q), .35 + .022 * k_, cz + .1 + (.2 + .012 * k_) * math.sin(q)) for q in np.linspace(0, 2 * PI, 17)], .012, 'rubber' if s < 0 else 'oldplanks', '#8a7a5a', n=5, caps=False)
    R.lathe([(0, 0), (.13, 0), (.16, .26), (.15, .26), (.12, .02), (0, .02)], cx - .2, .33, cz, 'paint', '#4a6a8a', 14)
    rack(R, X0 + .3, 23.4, PI / 2, 2.4, .5, 2.0, 5); [cardbox(R, X0 + .32, y, 22.6 + i * .5, .4, .28, .42, .05 * i) for i in range(4) for y in (.16, .62) if (i + int(y * 10)) % 3]; [cardbox(R, x, y, z, .62, .45, .5, q, solid='wood', cover=True) for x, y, z, q in ((-3.1, 0, 22.0, .1), (-3.05, .45, 22.0, -.12), (-3.1, 0, 22.7, .04), (-3.8, 0, 21.9, .2))]; R.prop('ladder_sectioned_01', -12.9, 0, 25.45, 0, solid=None); R.prop('hand_truck', -13.8, 0, 25.2, .6)
    camera(R, 'cam2', X1 - .1, 2.95, 19.6, -PI / 2); im = sign(420, 260, '#efe9da', [('WINDOWS', 'Oswald', '#22405a', .24, .2), ('94 floors. One sponge.', 'Oswald', '#22405a', .54, .11), ('Do not look down for me.', 'Oswald', '#22405a', .76, .11)]); wallpic(R, im, -5.0, 1.7, ZD, .8, .5, PI)
def points(R):
    P = lambda n, x, z, yaw=0, k='stand': R.point(n, x, 0, z, yaw, kind=k)
    P('door', 0, 2.4); P('hale', 1.5, 4.0, PI); P('dov', -1.3, 3.0); P('lifts', 0, 14.9, PI); P('lift', LIFTS[2] - .9, 15.7); P('guards', 13.7, 11.2, PI / 2); P('desk', 8.6, 9.9, PI / 2); P('power', 13.6, 23.0, PI / 2); P('stairs', 1.75, 22.4); P('next', -1.4, 21.9); P('cradle', -6.2, 23.2); P('phone', -13.7, 12.8, -PI / 2); P('pipes', 7.8, 23.6)
    P('marlow', -7.4, 3.4, PI / 2); P('in', 0, 1.7); P('out', 0, -1.6, PI, 'street'); P('outside', 0, -2.0, 0, 'street'); P('guard0', 11.0, 8.3, -PI / 2); P('guard1', -9.0, 14.8, PI); P('guard2', 0, 20.1, PI / 2)
    for i in range(12): s = 1 if i % 2 else -1; P(f'row{i}', s * 2.3, 13.4 - i * .95, -s * PI / 2)
def make():
    R = Room('tower', at=(210.6, -982.6, PI), props=['garage', 'home', 'food'], h=C0, name='Hale Meridian'); R.hole = dict(w=30.4, h=H); R.inside = (np.array([X0 + .05, .05, .35]), np.array([X1 - .05, C0 - .05, ZE - .05])); R.probe = (0, 2.4, 8.0)
    wins = [(-14.1, -12.05), (-11.15, -9.15), (-8.25, -6.25), (-5.35, -1.7), (1.7, 5.35), (6.25, 8.25), (9.15, 11.15), (12.05, 14.1)]
    front(R, X0, X1, H, C0, wins, (-1.25, 1.25), ('marble', PALE), ('out:marble', '#cfc6b4'), INK, (.3, 7.2), namesign('HALE   MERIDIAN', 1500, 130, '#2a241a', '#e6c07a', 'PlayfairDisplay', .72), '#2a241a', BRONZE, n=2, rows=3, dh=2.9, edge=(-15.2, 15.2))
    R.solid(0, 0, 43.6, 30.4, 9, 35.0, 0, 'stone'); [R.solid(s * 15.08, 0, 13, .3, 9, 26, 0, 'stone') for s in (-1, 1)]   # the rest of the tower: its own solid block stands aside while the room is in
    chandelier(R, 0, C0 - .06, 8.35, 2.5, 1.5, 14, 14); chandelier(R, 0, C0 - .06, 8.35, 1.75, .85, 8, 0.01)   # Hale is proud of it
    lobby(R); lifts(R); globe(R); desk(R); lounge(R); model(R); dressing(R); back(R); points(R); [camera(R, n, x, 3.6, z, y) for n, x, z, y in (('cam0', X0 + .1, 1.0, PI / 2 - .5), ('cam1', X1 - .1, 15.9, -PI / 2 - .5))]
    return R
