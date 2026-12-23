"""The corner grocery: everything from milk to batteries in thirty square metres, fruit by the door, a counter behind a wall of mints, and a cat who runs it."""
from kit import *; from stuff import *; from corner import *; from goods import gondola, cooler, fruitbox, row, one, FOOD, SNACK, HOUSE
def make():
    ZP, ZE = 8.0, 10.7; R = shell('grocer', 5.6, ZP, ZE, ('lino', '#c9c2b0'), ('paint', '#e6dfc9'), '#1f6b3a', '#ffe36b', ['DELI GROCERY', 'CORNER MARKET', 'OPEN LATE DELI', 'GOOD NEIGHBOR GROCERY'], ['food', 'garage'], dside=1, stone=('out:paint', '#d8d0b8'), base='#2f4a36', bd=-1.9, font='Anton', title='Corner grocery', dress=[('#1f6b3a', '#ffe36b'), ('#c8281f', '#ffe36b'), ('#f0b81f', '#1c1c1c'), ('#1f4f8f', '#ffffff')])
    a, b = R.a, R.b; cx = a + 1.35; counter(R, cx, 1.0, 3.5, face=('laminate', '#c9a878'), top=('laminate', '#6b4a33')); till(R, cx - .05, .95, 2.9, -PI / 2); tips(R, cx + .16, .95, 3.25)
    r = np.random.default_rng(8)
    with R.frame(cx + .32, 0, 1.95, PI / 2):   # sweets under the counter's edge
        for i, y in enumerate((.3, .5, .7)): R.box(0, y, .07, 1.7, .012, .16, 'paint', '#d8d6cc', bevel=.002); row(R, -.82, .82, y + .012, .15, .17, ('gum', 'choc', 'battery', 'choc'), r)
    cat(R, cx, .955, 1.55, -PI / 2 + .3); R.box(cx, .95, 1.55, .4, .012, .5, 'paper', '#b08d62', bevel=0)
    # behind the counter: shelves to the ceiling, lottery slips, a small radio
    with R.frame(a, 0, 2.3, PI / 2):
        for i, y in enumerate((.9, 1.25, 1.6, 1.95)): R.box(0, y - .02, .14, 2.5, .02, .28, 'paint', '#e9e6dd', bevel=.002); row(R, -1.2, 1.2, y, .26, .3, (HOUSE, ('battery', 'tea', 'soup', 'gum'), SNACK, ('oat', 'star', 'berry'))[i], r)
        R.box(0, 0, .16, 2.5, .8, .32, 'laminate', '#c9a878', bevel=.004); [R.box(s * 1.25, .8, .14, .03, 1.45, .28, 'paint', '#e9e6dd', bevel=.002) for s in (-1, 1)]; R.solid(0, 0, .16, 2.5, 2.2, .32, 0, 'wood')
    gondola(R, .55, 4.55, 0, 2.6, 1.45, .8, (FOOD, SNACK), seed=4)
    # the wall by the door: fruit in crates, then cans
    for i, k in enumerate(('apple', 'orange_', 'lemon_', 'tomato_', 'pear', 'lime_')): x, z = b - .26 - (i % 2) * .0, 2.25 + (i // 2) * .5; fruitbox(R, b - (.24 if i % 2 else .62), .62 if i % 2 else .42, z, .36, .46, k, seed=i)
    R.box(b - .24, 0, 2.75, .4, .62, 1.6, 'ply', '#9a7a4c', bevel=.004); R.box(b - .62, 0, 2.75, .4, .42, 1.6, 'ply', '#9a7a4c', bevel=.004); R.solid(b - .42, 0, 2.75, .8, .62, 1.6, 0, 'wood', cover=True)
    with R.frame(b, 0, 5.3, -PI / 2):
        for i, y in enumerate((.14, .55, .95, 1.32, 1.68)): R.box(0, y - .02, .16, 3.0, .02, .32, 'paint', '#d8d6cc', bevel=.002); row(R, -1.45, 1.45, y, .3, .32, (HOUSE, FOOD, FOOD, ('rice', 'pasta', 'cracker', 'oat'), ('tissue', 'suds'))[i], r)
        R.box(0, 0, .01, 3.0, 2.0, .02, 'pegboard', '#d8d6cc', bevel=0); [R.box(s * 1.5, 0, .16, .03, 2.0, .32, 'paint', '#d8d6cc', bevel=.002) for s in (-1, 1)]; R.solid(0, 0, .16, 3.0, 2.0, .32, 0, 'metal')
    cooler(R, .75, ZP, PI, n=4, seed=6); R.box(a + .3, 0, 5.2, .5, .85, 1.0, 'paint', '#e9eceb', bevel=.02); R.glass((a + .52, .86, 5.68), (a + .52, .86, 4.72), (a + .08, .92, 4.72), (a + .08, .92, 5.68)); R.solid(a + .3, 0, 5.2, .5, .9, 1.0, 0, 'metal', cover=True); im = sign(300, 160, '#2a7fb8', [('ICE CREAM', 'Anton', '#ffffff', .36, .4), ('one per cat', 'BebasNeue', '#ffe07a', .76, .22)]); wallpic(R, im, a, 1.25, 5.2, .7, .37, PI / 2, size=(150, 80))
    menu(R, [('BACON EGG & CHEESE', '6'), ('CHOPPED CHEESE', '9'), ('TURKEY HERO', '10'), ('COFFEE, REGULAR', '1.75'), ('ADVICE', 'FREE')], a, 2.62, 2.3, PI / 2, 2.3, .78, bg='#f4e9c8', col='#26221c', hot='#a8231d', head=None, glow=.35)
    [strip(R, x, C, z, PI / 2, 1.2, 9) for x, z in ((a + 1.9, 2.3), (-.65, 4.6), (b - .9, 4.4), (b - .9, 1.9), (-.4, 6.6))]; strip(R, -.4, C, 7.4, 0, .6, 2.4, group='B'); camera(R, 'cam0', a, 2.75, 7.4, PI / 2 + .8)
    for n, x, z, y in (('clerk', a + .72, 2.5, PI / 2), ('counter', cx + .85, 2.6, -PI / 2), ('till', a + .72, 2.9, PI / 2), ('tips', cx + .8, 3.25, -PI / 2), ('cooler', .5, 6.45, 0)): R.point(n, x, 0, z, y, kind='stand')
    return R
