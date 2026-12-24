"""Second-hand books: shelves to the ceiling with a ladder on a rail, tables of what nobody has read twice, and the cat, who owns the place."""
from kit import *; from stuff import *; from corner import *; from homes import bookwall, shade, rug
def pile(R, x, y, z, n, seed, yaw=0):   # books lying on each other
    r = np.random.default_rng(seed); C = '#5a2a26 #2c3e50 #46513c #7d6a4a #2b2723 #7a4030 #b5ab8c #3f3a50 #28413e #94804e'.split()
    for i in range(n):   # two boards, a spine, and the block of pages set in between them
        h = .02 + r.random() * .025; w = .14 + r.random() * .035; d = .2 + r.random() * .035; c = C[int(r.integers(len(C)))]
        with R.frame(x + r.uniform(-.012, .012), y, z + r.uniform(-.012, .012), yaw + r.uniform(-.25, .25) + (PI if r.random() < .4 else 0)): R.box(0, 0, 0, w, .003, d, 'paper', c, bevel=0); R.box(.004, .003, 0, w - .014, h - .006, d - .012, 'paper', '#d9cfb2', bevel=0); R.box(-w / 2 + .003, .002, 0, .006, h - .004, d, 'paper', c, bevel=0, skip='bn'); R.box(0, h - .003, 0, w, .003, d, 'paper', c, bevel=0)
        y += h
def make():
    ZP, ZE = 7.6, 9.8; R = shell('books', 5.0, ZP, ZE, ('oldplanks', '#8f6f4c'), ('plaster', '#e0d3b4'), '#23402f', '#ecd9a8', ['BOOKS', 'DOG-EARED BOOKS', 'ONCE READ', 'THE LAST CHAPTER'], ['food', 'home'], dside=-1, stone=('out:paint', '#23402f'), base='#1b3024', bd=-1.6, title='Second-hand books', font='PlayfairDisplay', metal='#23402f', ceil='#e2d8c0', trim='#a5813e', dress=[('#23402f', '#ecd9a8'), ('#5a2320', '#f0dcb0'), ('#1f2f4a', '#e9dfc4'), ('#33241a', '#e8cf94')])
    a, b = R.a, R.b; bookwall(R, b, 3.95, -PI / 2, 5.6, 2.55, 7); bookwall(R, a, 4.2, PI / 2, 4.6, 2.35, 6)
    R.tube([(b - .4, 2.42, 1.25), (b - .4, 2.42, 6.65)], .014, 'brass', '#a5813e', n=8); [R.tube([(b - .42, 2.5, z + s * .2), (b - 1.0, .02, z + s * .2)], .02, 'walnut', '#7a5232', n=8) for z in (5.75,) for s in (-1, 1)]; [R.box(b - .42 - .58 * k / 8, 2.5 - 2.48 * k / 8, 5.75, .07, .022, .4, 'walnut', '#7a5232', bevel=.003) for k in range(1, 8)]; R.solid(b - .72, 0, 5.75, .5, 1.2, .45, 0, 'wood')
    for i, (l, z) in enumerate((('CRIME', 2.1), ('TRAVEL', 3.6), ('LOVE', 5.1))): im = sign(400, 104, '#1b3024', [(l, 'PlayfairDisplay', '#f0dfb0', .5, .6)], '#a5813e'); wallpic(R, im, b - .375, 2.58, z, .5, .13, -PI / 2, size=(170, 44))
    for i, (l, z) in enumerate((('HISTORY', 2.9), ('SEA STORIES', 5.2))): im = sign(480, 104, '#1b3024', [(l, 'PlayfairDisplay', '#f0dfb0', .5, .55)], '#a5813e'); wallpic(R, im, a + .375, 2.38, z, .6, .13, PI / 2, size=(204, 44))
    # the tables: piles, cards with a word of advice
    for j, z in enumerate((2.5, 4.35)):
        x = .15; R.box(x, .7, z, .86, .05, 1.35, 'walnut', '#6b4a30', bevel=.008); [R.box(x + sx * .36, 0, z + sz * .6, .06, .7, .06, 'walnut', '#5a3b26', bevel=.006) for sx in (-1, 1) for sz in (-1, 1)]; R.solid(x, 0, z, .86, .75, 1.35, 0, 'wood', cover=True)
        [pile(R, x + (k % 2 - .5) * .42, .75, z - .48 + (k // 2) * .32, 2 + (k * 7 + j * 3) % 6, k + j * 9, .1 * (k % 3 - 1)) for k in range(8)]; im = sign(160, 90, '#f4ead0', [(('3 for $5', 'all sad')[j], 'Caveat', '#8a2a20', .5, .5)]); wallpic(R, im, x, 1.18, z - .52, .24, .14, PI, off=0, size=(90, 50)); R.tube([(x, .75, z - .515), (x, 1.12, z - .515)], .004, 'steel', n=4)
    # the window: a board of the good ones, the cat among them
    R.box(.75, .42, .62, 2.6, .05, .5, 'walnut', '#6b4a30', bevel=.006); [R.box(.75 + s * 1.2, 0, .62, .06, .42, .44, 'walnut', '#5a3b26', bevel=.004) for s in (-1, 1)]; R.solid(.75, 0, .62, 2.6, .47, .5, 0, 'wood', cover=True); [pile(R, -.3 + i * .36, .47, .6, 2 + i * 5 % 4, 60 + i, .3 * (i % 2)) for i in (0, 1, 2, 5)]; cat(R, 1.02, .47, .62, PI + .2)
    # the counter
    cx = .35; R.box(cx, 0, 6.35, 1.7, .95, .55, 'walnut', '#5a3b26', bevel=.008); R.box(cx, .95, 6.35, 1.8, .04, .66, 'walnut', '#7a5232', bevel=.006); R.solid(cx, 0, 6.35, 1.7, .99, .6, 0, 'wood', cover=True); till(R, cx - .3, .99, 6.4, PI); tips(R, cx - .72, .99, 6.2); shade(R, cx + .62, .99, 6.35, .13, .18, 2.0, foot=.26); pile(R, cx + .25, .99, 6.3, 5, 91, .4); R.prop('book_encyclopedia_set_01', cx + .1, .99, 6.52, PI)
    im = sign(660, 440, '#1b3024', [('WE ALSO BUY', 'PlayfairDisplay', '#f0dfb0', .26, .17), ('BOOKS YOU LIED', 'PlayfairDisplay', '#f0dfb0', .5, .17), ('ABOUT READING', 'PlayfairDisplay', '#f0dfb0', .74, .17)], '#a5813e'); wallpic(R, im, .6, 2.0, ZP, .9, .6, PI, size=(260, 174)); [books(R, 1.0 + k * .02, 1.2 + k * .34, ZP - .13, PI, 1.4, 70 + k) or R.box(1.0, 1.17 + k * .34, ZP - .12, 1.6, .03, .22, 'walnut', '#7a5232', bevel=.003) for k in (0,)]
    [pile(R, a + .3, 0, 6.75, 9, 81), pile(R, a + .33, 0, 7.05, 6, 82), pile(R, b - .3, 0, 7.0, 11, 83)]; rug(R, .1, 3.4, 1.7, 3.9, '#4d2b28')
    [pendant(R, x, C, z, .7, .17, '#23402f', 2.6) for x, z in ((.15, 2.5), (.15, 4.35), (cx, 6.3))]; [downlight(R, x, C, z, 2.0) for x, z in ((b - .95, 2.4), (b - .95, 4.2), (a + .95, 3.2), (a + .95, 5.2), (a + .8, 1.3))]; downlight(R, 0, C, 5.4, 1.1, group='B'); downlight(R, .8, C, 1.0, 1.4, group='B'); camera(R, 'cam0', a, 2.85, 7.2, PI / 2 + .8)
    for n, x, z, y in (('clerk', cx + .1, 6.98, PI), ('counter', cx - .1, 5.72, 0), ('till', cx - .3, 7.0, PI), ('tips', cx - .72, 5.72, 0), ('table', -.75, 4.0, PI / 2)): R.point(n, x, 0, z, y, kind='stand')
    return R
