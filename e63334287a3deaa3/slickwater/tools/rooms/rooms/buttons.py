"""A button shop in the Garment District: two walls of little drawers with one of what's inside sewn on the front, ribbon by the yard, zippers by the pound, a table where somebody is always matching a blue."""
from kit import *; from stuff import *; from corner import *
COL = '#c8472e #1f2a44 #e8b04a #f0e8d4 #2f5a4a #17181c #8a5f3a #c9a050 #a8b8c0 #6e1f3a #3f6f8f #d88a9a #7a8a4a #5a3f6a'.split()
def drawers(R, z0, n, x, side, seed):   # along z from z0, n across; side 1: on the wall at x with its face to +x
    r = np.random.default_rng(seed); w, h = .2, .125; m = 15; L = n * w; zm = z0 + L / 2; D = .3; fx = x + side * D
    R.box(x + side * D / 2, 0, zm, D, .42, L + .06, 'walnut', '#5a3b26', bevel=.006); R.box(x + side * (D / 2 - .012), .42, zm, D - .03, m * h + .02, L, 'walnut', '#3c2819', bevel=0); R.box(x + side * D / 2, .42 + m * h + .02, zm, D + .06, .06, L + .1, 'walnut', '#6b4a30', bevel=.01); R.box(x + side * (D / 2 + .03), .42, zm, D + .02, .03, L + .08, 'walnut', '#6b4a30', bevel=.006); R.solid(x + side * D / 2, 0, zm, D, 2.4, L, 0, 'wood')
    for i in range(n):
        for j in range(m):
            z, y = z0 + (i + .5) * w, .455 + j * h; o = .02 + (.07 if r.random() < .012 else 0); R.box(fx - side * .02 + side * o / 2, y, z, o + .01, h - .012, w - .012, 'paper', ('#b59c6e', '#a88c5c', '#bfa87c')[int(r.integers(3))], bevel=0)
            f = fx - side * .015 + side * o; c = COL[int((i // 3 * 5 + j // 4 * 3 + r.integers(4)) % len(COL))]; q = (.019, .025, .031, .036)[int(r.integers(4))]; mat = ('plastic', 'plastic', 'enamel', 'brass')[int(r.integers(4))]; R.tube([(f, y + h / 2, z), (f + side * .008, y + h / 2, z)], q, mat, c if mat != 'brass' else '#c9a050', n=8)
            if .75 < y < 1.95: R.box(f + side * .0084, y + h / 2 - q * .3, z, .0008, q * .6, q * .6, 'plastic', '#241c16', bevel=0, skip='bn')
def ribbons(R, x, y, z, L, seed, r0=.075):   # rolls on a rod along z
    r = np.random.default_rng(seed); R.tube([(x, y, z - L / 2), (x, y, z + L / 2)], .008, 'steel', n=6); u = -L / 2 + .02
    while u < L / 2 - .05:
        w = .02 + r.random() * .045; q = r0 * (.65 + .35 * r.random()); c = COL[int(r.integers(len(COL)))]; R.tube([(x, y, z + u), (x, y, z + u + w)], q, 'velvet', c, n=10); [R.tube([(x, y, z + u + e), (x, y, z + u + e + .002)], q + .008, 'paper', '#e6dcc4', n=9) for e in (-.003,)]
        if r.random() < .5: R.box(x + q * .98, y - .16, z + u + w / 2, .002, .16, w * .9, 'velvet', c, bevel=0)
        u += w + .012
def make():
    ZP, ZE = 7.5, 9.8; R = shell('buttons', 5.0, ZP, ZE, ('oldplanks', '#9a7a56'), ('plaster', '#dccfb2'), '#1f3a4a', '#f3dfae', ['BUTTONS', 'TRIM & PROPER', 'LOOSE THREADS', 'NOTIONS OF GRANDEUR'], ['food', 'home'], dside=-1, stone=('out:paint', '#1f3a4a'), base='#162a36', bd=-1.6, title='Buttons and trim', font='PlayfairDisplay', metal='#1f3a4a', ceil='#e6dcc6', trim='#c9a050', dress=[('#1f3a4a', '#f3dfae'), ('#6e1f2a', '#f3dfae'), ('#2f4a34', '#f0e2b8'), ('#2a2320', '#e2bd6a')])
    a, b = R.a, R.b; drawers(R, 1.3, 23, b, -1, 3); drawers(R, 1.9, 20, a, 1, 4)
    for s, x, z in ((1, a + .52, 3.6), (-1, b - .52, 5.0)): [R.tube([(x - s * .17, 0, z + e * .2), (x + s * .2, 0 + .001, z + e * .23), (x - s * .1, 2.38, z + e * .2)][1:], .018, 'walnut', '#7a5232', n=8) for e in (-1, 1)]; [R.box(x + s * (.2 - .3 * k / 8), 2.38 * k / 8, z, .07, .02, .4, 'walnut', '#7a5232', bevel=.003) for k in range(1, 8)]
    # the table in the middle: ribbon on rods above, trays of odd ones below
    x, z0, z1 = .1, 1.9, 4.9; zm = (z0 + z1) / 2; R.box(x, .82, zm, .95, .05, z1 - z0, 'walnut', '#7a5636', bevel=.008); [R.box(x + sx * .4, 0, zm + sz * 1.42, .07, .82, .07, 'walnut', '#5a3b26', bevel=.006) for sx in (-1, 1) for sz in (-1, 1)]; R.box(x, .2, zm, .85, .03, 2.8, 'walnut', '#6b4a30', bevel=.004); R.solid(x, 0, zm, .95, .87, z1 - z0, 0, 'wood', cover=True)
    [cardbox(R, x + (i % 2 - .5) * .4, .23, z0 + .35 + i * .38, .34, .24 + .05 * (i % 3), .32, .05 * (i % 3 - 1), ('#b08d62', '#9a7850')[i % 2]) for i in range(7)]; [R.box(x + sx * .02, .87, zm + sz * 1.0, .05, .72, .05, 'walnut', '#5a3b26', bevel=.004) for sx in (0,) for sz in (-1, 0, 1)]
    for s in (-1, 1): [ribbons(R, x + s * .1, 1.12 + j * .22, zm + e * .5, .9, 40 + j * 2 + e + s * 20) for j in range(3) for e in (-1, 1)]
    r = np.random.default_rng(6)
    for i in range(8):
        for s in (-1, 1):
            tx, tz = x + s * .33, z0 + .24 + i * .36; R.box(tx, .87, tz, .24, .012, .31, 'walnut', '#8a6038', bevel=.002); [R.box(tx + e * .117, .87, tz, .008, .035, .31, 'walnut', '#8a6038', bevel=0) for e in (-1, 1)]; [R.box(tx, .87, tz + e * .152, .24, .035, .008, 'walnut', '#8a6038', bevel=0) for e in (-1, 1)]; c = COL[(i * 3 + s) % len(COL)]
            for _ in range(15): q = .013 + r.random() * .009; R.lathe([(q, 0), (q, .004), (0, .0045)], tx + r.uniform(-.095, .095), .883 + r.random() * .008, tz + r.uniform(-.13, .13), 'plastic', c if r.random() < .8 else COL[int(r.integers(len(COL)))], 6)
    # the counter, a cutting mat, scissors on a string, spools behind
    cx, cz = .5, 6.05; R.box(cx, 0, cz, 2.3, .94, .56, 'walnut', '#4a3222', bevel=.008); R.box(cx, .94, cz, 2.4, .04, .68, 'walnut', '#7a5232', bevel=.006); R.solid(cx, 0, cz, 2.3, .98, .6, 0, 'wood', cover=True); till(R, cx - .35, .98, cz + .04, PI); tips(R, cx - .85, .98, cz - .16); R.box(cx + .55, .98, cz, .6, .006, .42, 'rubber', '#2f5a4a', bevel=0); [R.box(cx + .27 + k * .07, .9861, cz, .002, .0005, .4, 'paper', '#cfe0c8', bevel=0) for k in range(9)]
    for s in (-1, 1): R.tube([(cx + .55, .995, cz), (cx + .55 + s * .03, .995, cz - .16)], .006, 'steel', n=5); R.tube([(cx + .55 - s * .035 + math.cos(t) * .025, .995, cz + .06 + math.sin(t) * .035) for t in np.linspace(0, 2 * PI, 11)], .006, 'enamel', '#a8251d', n=5, caps=False)
    for j in range(5):
        y = 1.2 + j * .27; R.box(1.0, y, ZP - .09, 2.1, .02, .16, 'walnut', '#7a5232', bevel=.003)
        for i in range(27): c = COL[(i // 2 + j * 3) % len(COL)]; xx = .02 + i * .075; R.lathe([(.022, 0), (.022, .012), (.012, .014)], xx, y + .02, ZP - .09, 'paper', '#dccfae', 7); R.lathe([(.012, .1), (.022, .102), (.022, .114), (0, .114)], xx, y + .02, ZP - .09, 'paper', '#dccfae', 7); R.lathe([(.024, .016), (.026, .055), (.024, .098)], xx, y + .02, ZP - .09, 'velvet', c, 8)
    im = sign(760, 300, '#1f3a4a', [('YES, WE HAVE IT', 'PlayfairDisplay', '#f3dfae', .34, .24), ('no, not in that blue', 'Caveat', '#f3dfae', .7, .24)], '#c9a050'); wallpic(R, im, 1.0, 2.82, ZP, 1.25, .49, PI, size=(290, 114)); im = sign(420, 120, '#f0e6cc', [('ZIPPERS $1', 'BebasNeue', '#a8251d', .5, .62)]); wallpic(R, im, a, 2.55, 1.35, .5, .143, PI / 2, size=(130, 37))
    R.tube([(a + .1, 2.38, 1.0), (a + .1, 2.38, 1.75)], .01, 'steel', n=6); [R.box(a + .1, 2.37 - l, 1.03 + i * .033, .004, l, .022, 'velvet', COL[(i * 5 + 1) % len(COL)], bevel=0) for i, l in enumerate(.5 + .5 * ((np.arange(22) * 7) % 5) / 5)]
    # the window: a dressmaker's form of buttons, more ribbon
    R.box(.75, .42, .62, 2.6, .05, .5, 'walnut', '#6b4a30', bevel=.006); [R.box(.75 + s * 1.2, 0, .62, .06, .42, .44, 'walnut', '#5a3b26', bevel=.004) for s in (-1, 1)]; R.solid(.75, 0, .62, 2.6, .47, .5, 0, 'wood', cover=True)
    for i in range(6): c = COL[(i * 4 + 2) % len(COL)]; xx = -.3 + i * .42; R.lathe([(0, 0), (.09, 0), (.1, .02), (.1, .2), (.106, .205), (.106, .22), (.1, .22)], xx, .47, .62, 'plastic', '#d8e0dc', 14); [R.lathe([(.02, 0), (.02, .005), (0, .006)], xx + math.cos(k * 2.4) * .065 * math.sqrt((k % 9) / 9), .66 + (k // 9) * .006, .62 + math.sin(k * 2.4) * .065 * math.sqrt((k % 9) / 9), 'plastic', c, 8) for k in range(27)]
    [pendant(R, x_, C, z, .62, .19, '#1f3a4a', 2.3) for x_, z in ((.1, 2.4), (.1, 4.4), (cx, 6.0))]; [R.spot((x_, C - .05, z), (dx, -1, 0), 1.5, '#ffe6c0', 80, .7, r=.05) for x_, dx, z in ((1.0, .55, 2.4), (1.0, .55, 4.6), (-1.0, -.55, 3.0), (-1.0, -.55, 5.0))]; downlight(R, -1.2, C, 1.2, 1.5); downlight(R, -1.2, C, 6.6, 1.5); downlight(R, -1.0, C, 4.2, 1.2, group='B'); camera(R, 'cam0', a, 2.9, 7.1, PI / 2 + .8)
    for n, x_, z, y in (('clerk', cx + .1, 6.72, PI), ('counter', cx - .1, 5.35, 0), ('till', cx - .35, 6.72, PI), ('tips', cx - .85, 5.35, 0), ('table', -.75, 3.4, PI / 2)): R.point(n, x_, 0, z, y, kind='stand')
    return R
