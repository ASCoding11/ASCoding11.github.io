"""A Village record shop: browsers full of sleeves, more sleeves on the wall than wall, one turntable that is always playing somebody's favourite, and a man who heard them before you did."""
from kit import *; from stuff import *; from corner import *; from homes import rug
PAL = [('#1f2a44', '#e8b04a', '#d8553a'), ('#e9dfc4', '#23403a', '#c8472e'), ('#5a1f2a', '#f0cf9a', '#e07a4a'), ('#e0a02c', '#2a1c18', '#f3e8cc'), ('#2f5a5a', '#f1e4c2', '#e8823a'), ('#17181c', '#d8d2c4', '#7a8fb0'), ('#c8472e', '#f3e2bc', '#1f2a44'), ('#8fa7a0', '#1d2424', '#f0e4c8')]
BAND = 'THE TOKEN CLERKS|LATE CREDIT|MISS RIVERS|FIRE ESCAPE|HALF RENT|NORTHBOUND|THE STOOPS|PIGEON HOUR|DELI CATS|WET PAINT|LAST CALL|STEAM PIPE|THE SUBLETS|OSKAR BLUE|ROOFTOP WATER|NO STANDING'.split('|')
def cover(i, n=128):   # our own: a shape or two, a name
    z = np.random.default_rng(i * 7 + 1); g, p, q = PAL[int(z.integers(8))]; im, d = pic(n, n, g); k = int(z.integers(7)); s = n / 128
    if k == 0: [d.ellipse([64 * s - e * s, 72 * s - e * s, 64 * s + e * s, 72 * s + e * s], fill=(p, q, g)[j % 3]) for j, e in enumerate((48, 36, 24, 11))]
    elif k == 1: [d.rectangle([0, (34 + j * 14) * s, n, (41 + j * 14) * s], fill=(p, q)[j % 2]) for j in range(7)]
    elif k == 2: d.polygon([(10 * s, 122 * s), (64 * s, 34 * s), (118 * s, 122 * s)], fill=p); d.ellipse([78 * s, 30 * s, 104 * s, 56 * s], fill=q)
    elif k == 3: [d.rectangle([(10 + j * 16) * s, (112 - h) * s, (22 + j * 16) * s, 112 * s], fill=(p, q)[j % 2]) for j, h in enumerate((30, 62, 44, 74, 52, 38, 58))]
    elif k == 4: [d.pieslice([(10 + (j % 2) * 56) * s, (32 + (j // 2) * 46) * s, (62 + (j % 2) * 56) * s, (84 + (j // 2) * 46) * s], j * 90, j * 90 + 180, fill=(p, q)[j % 2]) for j in range(4)]
    elif k == 5: d.rectangle([22 * s, 36 * s, 106 * s, 116 * s], fill=p); d.ellipse([44 * s, 50 * s, 84 * s, 90 * s], fill=q); d.rectangle([34 * s, 92 * s, 94 * s, 116 * s], fill=g)
    else: [d.line([(j * 12 * s - 20 * s, n), (j * 12 * s + 40 * s, 32 * s)], fill=(p, q)[j % 2], width=int(5 * s)) for j in range(11)]
    t = BAND[int(z.integers(len(BAND)))]; text(d, (n / 2, 16 * s), t, fit(d, t, ('BebasNeue', 'Oswald', 'ArchivoBlack', 'PlayfairDisplay')[int(z.integers(4))], n * .88, 18 * s), p); return worn(im, i, .15)
def bins(R, x, z, yaw, n, seed, label):   # a browser: n boxes of sleeves in a row, on a cupboard of more; it faces +z
    r = np.random.default_rng(seed); L = n * .37 + .03; W_, D_ = '#8a5f3a', '#6b4528'
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, 0, L, .08, .6, 'paint', '#1d1a18', bevel=0); R.box(0, .08, 0, L, .5, .64, 'planks', D_, bevel=.006); R.box(0, .58, 0, L, .02, .68, 'planks', W_, bevel=.004); R.box(0, .6, .33, L, .2, .02, 'planks', W_, bevel=.004); R.box(0, .6, -.33, L, .36, .02, 'planks', W_, bevel=.004); R.solid(0, 0, 0, L, .9, .7, 0, 'wood', cover=True)
        for i in range(n + 1): R.box(-L / 2 + .01 + i * .37, .6, 0, .015, .24, .64, 'planks', W_, bevel=.003)
        for i in range(n):
            m = -L / 2 + .2 + i * .37; k = 0; zz = -.28
            while zz < .27:
                t = -.16 - .06 * r.random(); c = ('#cbbfa6', '#8f3a2c', '#2f4a5a', '#d8a84a', '#e6decb', '#3a3a3f', '#5f7a5a', '#a8683a')[int(r.integers(8))]; R.box(m + r.uniform(-.008, .008), .61, zz, .312, .312, .005, 'paper', c, tilt=t, bevel=0); zz += .022 + r.random() * .012
                if r.random() < .13: R.box(m, .62, zz, .318, .345, .003, 'plastic', '#efe8d4', tilt=-.17, bevel=0); zz += .02
            im = cover(int(r.integers(99))); y0, y1, zb, zt = .615, .925, .292, .235; R.decal(im, (m - .155, y0, zb), (m + .155, y0, zb), (m + .155, y1, zt), (m - .155, y1, zt), size=(80, 80))
        im = sign(520, 90, '#1c1a18', [(label, 'BebasNeue', '#f0dfb0', .5, .72)]); wallpic(R, im, 0, .7, .341, min(L - .1, .95), .13, 0, off=.002, size=(190, 26))
def deck(R, x, y, z, yaw):   # the turntable, playing
    with R.frame(x, y, z, yaw):
        R.box(0, .02, 0, .46, .08, .36, 'walnut', '#4a2f1c', bevel=.008); R.lathe([(.158, 0), (.158, .018), (0, .018)], -.05, .1, 0, 'steel', '#a8acaa', 28); R.lathe([(.15, .018), (.15, .022), (0, .022)], -.05, .1, 0, 'plastic', '#121214', 28); R.lathe([(.05, .0225), (0, .023)], -.05, .1, 0, 'paper', '#d8553a', 18); [R.lathe([(q, .0224), (q - .002, .0226)], -.05, .1, 0, 'plastic', '#2c2c30', 28) for q in (.07, .09, .11, .13)]; R.lathe([(.03, 0), (.028, .04), (0, .042)], .17, .1, -.11, 'steel', '#c4c8c6', 12); R.tube([(.17, .145, -.11), (.16, .14, .05), (.07, .13, .1)], .006, 'chrome', n=6); R.box(.065, .121, .102, .03, .012, .02, 'plastic', '#17181a', yaw=.5, bevel=.002)
def speaker(R, x, y, z, yaw):
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .3, .52, .26, 'walnut', '#4a2f1c', bevel=.008); [R.tube([(0, h, .13), (0, h, .136)], q, 'rubber', '#1a1a1c', n=18) or R.tube([(0, h, .136), (0, h, .144)], q * .35, 'plastic', '#3a3a3e', n=12) for h, q in ((.17, .11), (.39, .055))]
def make():
    ZP, ZE = 7.6, 9.8; R = shell('vinyl', 5.0, ZP, ZE, ('oldplanks', '#7d6248'), ('plaster', '#c9bda4'), '#23202a', '#e8b04a', ['RECORDS', 'NEEDLE DROP', 'SIDE B', 'THE LOCKED GROOVE'], ['food', 'home'], dside=1, stone=('out:paint', '#2a2530'), base='#1c1922', bd=1.55, title='Records', font='ArchivoBlack', metal='#2a2530', ceil='#3a3432', trim='#c9a050', dress=[('#23202a', '#e8b04a'), ('#8f2f22', '#f6e2b8'), ('#1f4a4a', '#f3dca0'), ('#d8a02c', '#231a18')])
    a, b = R.a, R.b; bins(R, a + .36, 2.5, PI / 2, 6, 1, 'ROCK, MOSTLY'); bins(R, a + .36, 5.0, PI / 2, 5, 2, 'JAZZ AND WEATHER'); bins(R, -.03, 3.55, PI / 2, 7, 3, 'SOUL  ·  A TO Z'); bins(R, -.71, 3.55, -PI / 2, 7, 4, 'NEW IN, OLD'); bins(R, b - .36, 4.15, -PI / 2, 7, 5, '$2 AND HONEST')
    # the walls: sleeves on narrow ledges
    k = 0
    for x, yaw, z0, n in ((a, PI / 2, 1.35, 13), (b, -PI / 2, 2.75, 9)):
        for y in (1.42, 1.8, 2.18, 2.56):
            R.box(x + (.02 if x < 0 else -.02), y - .175, z0 + (n - 1) * .185, .04, .012, n * .37, 'walnut', '#5a3b26', bevel=.002)
            for i in range(n):
                k += 1
                if (k * 7) % 23 == 0: continue
                wallpic(R, cover(k), x, y, z0 + i * .37, .31, .31, yaw, off=.014 + (k % 2) * .004, size=(72, 72))
    # the counter: the deck, the till, stickers all over its front
    cx, cz = -.75, 6.25; R.box(cx, 0, cz, 2.6, .98, .56, 'planks', '#4a3324', bevel=.008); R.box(cx, .98, cz, 2.7, .04, .68, 'walnut', '#6b4a30', bevel=.006); R.solid(cx, 0, cz, 2.6, 1.02, .6, 0, 'wood', cover=True); deck(R, cx - .75, 1.02, cz, PI); till(R, cx + .35, 1.02, cz + .04, PI); tips(R, cx + .85, 1.02, cz - .16); r = np.random.default_rng(8)
    for i in range(16): im = sign(120, 70, PAL[i % 8][0], [(('LOUD', 'SIDE A', '33 ⅓', 'NO REQUESTS', 'PLAY IT', 'FLIP IT', 'MONO', 'B-SIDES')[i % 8], 'ArchivoBlack', PAL[i % 8][1], .5, .4)]); wallpic(R, im, cx - 1.15 + (i % 8) * .32 + r.uniform(-.04, .04), .3 + (i // 8) * .34 + r.uniform(-.06, .06), cz - .28, .2, .115, PI, off=.004 + i * .0002, size=(50, 29))
    [speaker(R, x, 2.3, ZP - .2, PI + s * .2) or R.box(x, 2.27, ZP - .16, .4, .03, .32, 'walnut', '#4a2f1c', bevel=.004) for x, s in ((a + .3, -1), (.55, 1))]
    im = sign(700, 420, '#1c1a20', [('IF YOU HAVE', 'BebasNeue', '#e8b04a', .24, .2), ('TO ASK WHO IT IS', 'BebasNeue', '#f0e4c8', .5, .2), ('BUY IT', 'BebasNeue', '#d8553a', .77, .24)], '#e8b04a'); wallpic(R, im, -.95, 2.2, ZP, 1.15, .69, PI, size=(270, 162)); [books(R, -1.0, 1.1 + j * .4, ZP - .15, PI, 1.7, 30 + j, .33) or R.box(-1.0, 1.07 + j * .4, ZP - .15, 1.9, .03, .28, 'walnut', '#5a3b26', bevel=.003) for j in (0, 1)]
    rug(R, .95, 3.4, 1.0, 4.4, '#54302a'); im, d = pic(300, 440, '#d8553a'); [d.ellipse([150 - e, 250 - e, 150 + e, 250 + e], fill=('#1c1a20', '#e8b04a')[j % 2]) for j, e in enumerate((120, 96, 72, 48, 24))]; text(d, (150, 60), 'THE STOOPS', font('ArchivoBlack', 40), '#f6e6c4'); text(d, (150, 405), 'TONIGHT. DOWNSTAIRS.', font('Oswald', 24), '#f6e6c4'); wallpic(R, worn(im, 4, .2), b, 1.75, 6.5, .75, 1.1, -PI / 2, size=(170, 250))
    for j, (n_, w_, bg, c1, c2) in enumerate((('MISS RIVERS', 'ONE NIGHT ONLY', '#1f4a4a', '#f3dca0', '#e07a4a'), ('PIGEON HOUR', 'FRIDAYS TILL LATE', '#e0a02c', '#2a1c18', '#a8351f'), ('FIRE ESCAPE', 'ALL AGES. SORRY.', '#23202a', '#f0e4c8', '#d8553a'))):   # bills by the door
        im, d = pic(260, 380, bg); [d.rectangle([20 + e * 32, 330 - h, 44 + e * 32, 330], fill=(c1, c2)[e % 2]) for e, h in enumerate((90, 170, 120, 220, 150, 190, 80))] if j != 1 else [d.arc([130 - e, 210 - e, 130 + e, 210 + e], 180, 360, fill=(c1, c2)[k_ % 2], width=14) for k_, e in enumerate((110, 88, 66, 44))]; text(d, (130, 50), n_, fit(d, n_, 'ArchivoBlack', 230, 44), c1); text(d, (130, 355), w_, fit(d, w_, 'Oswald', 220, 24), c1); wallpic(R, worn(im, j, .2), b, 1.72 + .05 * (j % 2), .75 + j * .66, .56, .82, -PI / 2, off=.013, size=(130, 190))
    [pendant(R, x, C, z, .6, .17, '#1f1c22', 2.6) for x, z in ((-1.3, 2.3), (-1.3, 4.8), (.9, 2.6), (.9, 5.0), (cx, 6.2))]; [R.spot((x, C - .05, z), (dx, -1, 0), 2.6, '#ffe3b8', 80, .7, r=.05) for x, dx, z in ((-1.1, -.55, 2.2), (-1.1, -.55, 4.4), (1.0, .6, 3.4), (1.0, .6, 5.3))]; downlight(R, .9, C, 1.2, 1.5); downlight(R, .9, C, 6.6, 1.5); downlight(R, .8, C, 3.8, 1.2, group='B'); camera(R, 'cam0', a, 2.95, 7.2, PI / 2 + .8)
    for n, x, z, y in (('clerk', cx, 6.92, PI), ('counter', cx + .1, 5.55, 0), ('till', cx + .35, 6.92, PI), ('tips', cx + .85, 5.55, 0), ('table', .8, 3.4, -PI / 2)): R.point(n, x, 0, z, y, kind='stand')
    return R
