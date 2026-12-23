"""A slice counter, as there is on every other corner: pies under glass, a deck oven behind them, a shelf to stand and eat at, a menu that hasn't changed but for the prices."""
from kit import *; from stuff import *; from corner import *
def make():
    ZP, ZE = 6.9, 9.3; R = shell('slice', 5.0, ZP, ZE, ('check', '#d9d2c4'), ('whitetiles', '#f0ece0'), '#a8231d', '#ffffff', ['PIZZA', 'BIG FOLD PIZZA', 'MAMA KNOWS PIZZA', 'SLICE & SONS'], ['food', 'garage'], dside=1, stone=('out:paint', '#e6e0cf'), base='#7c1f1a', bd=1.35, title='Slice counter', dress=[('#a8231d', '#ffffff'), ('#1f5a34', '#fff3d6'), ('#1c1c1e', '#ffcf3a'), ('#efe4c8', '#a8231d')])
    a, b = R.a, R.b; cx = a + 2.0; counter(R, cx, 1.35, 5.3, glass=.34); R.box(cx, .3, 3.32, .63, .06, 3.9, 'paint', '#f0ece0', bevel=.002)
    for i in range(6): pie(R, cx - .02, .955, 1.75 + i * .5, .21, i)
    till(R, cx - .06, .95, 4.95, PI / 2 + PI); tips(R, cx + .1, .95, 5.17); [R.box(cx - .16, 1.302 + k * .045, 1.8 + k % 2 * .02, .4, .042, .4, 'paper', '#e6ddcb', yaw=.03 * (k % 3 - 1), bevel=.002) for k in range(7)]; [R.box(cx - .16, 1.302 + k * .045, 2.35, .4, .042, .4, 'paper', '#e6ddcb', yaw=.04 * (k % 2), bevel=.002) for k in range(4)]
    # the oven: two decks, a glow in the crack, and the hood
    oz = 3.0; ox = a + .42
    for k in range(2):
        y = .5 + k * .5; R.box(ox, y, oz, .8, .48, 1.7, 'steel', '#a9aeb0', bevel=.01); R.box(ox + .405, y + .1, oz, .02, .24, 1.3, 'steel', '#7d8386', bevel=.004); R.tube([(ox + .45, y + .36, oz - .55), (ox + .45, y + .36, oz + .55)], .014, 'chrome', n=8); [R.tube([(ox + .41, y + .36, oz + s * .55), (ox + .45, y + .36, oz + s * .55)], .01, 'chrome', n=6) for s in (-1, 1)]; R.box(ox + .402, y + .345, oz, .008, .02, 1.28, 'paint', '#ff8a2a', glow=4, bevel=0)
        [R.tube([(ox + .4, y + .42, oz + .68 + j * .06), (ox + .425, y + .42, oz + .68 + j * .06)], .018, 'plastic', '#17181a', n=8) for j in range(2)]
    R.box(ox, 0, oz, .74, .5, 1.6, 'paint', '#26282b', bevel=.01); R.solid(a + .4, 0, 3.0, .8, 1.5, 1.7, 0, 'metal'); R.box(a + .45, 2.05, oz, .9, .4, 1.9, 'steel', '#b9bdbd', bevel=.01); R.box(a + .35, 2.45, oz, .4, C - 2.45, .5, 'steel', '#a9aeb0', bevel=.004); R.spot((a + .7, 2.03, oz), (0, -1, 0), 3, '#ffd9a0', 120, .8, r=.1)
    [R.tube([(a + .06, .9 + 0, 4.15 + i * .1), (a + .06, 2.1, 4.15 + i * .1)], .012, 'oldplanks', '#b98f58', n=6) for i in range(2)]; [R.box(a + .05, 2.05, 4.15 + i * .1 - .0, .012, .4, .09, 'steel', '#c3c7c6', bevel=.003) for i in range(2)]
    R.box(a + .32, 0, 5.0, .62, .9, 1.3, 'steel', '#b0b5b6', bevel=.008); R.solid(a + .32, 0, 5.0, .62, .9, 1.3, 0, 'metal', cover=True); [R.lathe([(0, 0), (.1, .01), (.115, .05), (.08, .075), (0, .085)], a + .3, .9, 4.65 + i * .27, 'paper', '#e9d9b4', 12) for i in range(3)]; R.lathe([(0, 0), (.09, 0), (.1, .09), (.095, .09), (.085, .012), (0, .012)], a + .25, .9, 5.45, 'steel', '#c3c7c6', 14); R.lathe([(.086, .07), (0, .072)], a + .25, .9, 5.45, 'enamel', '#a82c1c', 14)
    # what it costs, and somebody's cousin in a frame
    menu(R, [('PLAIN SLICE', '3.50'), ('PEPPERONI', '4.25'), ('MUSHROOM', '4.25'), ('GRANDMA', '4.75'), ('WHITE', '4.50'), ('SICILIAN', '4.75'), ('WHOLE PIE', '26')], a, 2.35 + .02, 5.35, PI / 2, 1.5, 1.05, bg='#a8231d', col='#ffffff', hot='#ffe07a', head='SLICES')
    menu(R, [('GARLIC KNOTS (6)', '4'), ('MEATBALL HERO', '11'), ('SODA', '2.50'), ('EXTRA NAPKINS', 'NO')], a, 2.4, 1.35, PI / 2, 1.15, .75, bg='#16181a', head='ALSO')
    # the shelf along the wall, stools, shakers; a cooler of soda by the door
    R.box(b - .17, 1.02, 3.35, .34, .04, 3.1, 'laminate', '#8a2a20', bevel=.006); [R.box(b - .1, .82, z, .2, .2, .03, 'steel', '#8f9698', bevel=.003) for z in (2.0, 3.35, 4.7)]; R.solid(b - .17, .9, 3.35, .34, .18, 3.1, 0, 'wood')
    for z in (2.4, 3.3, 4.25): stool(R, b - .5, z)
    for z in (2.2, 3.9): [R.lathe([(.032, 0), (.034, .08), (.03, .1), (.0, .115)], b - .15 + .0, 1.06, z + k * .09, 'enamel', c, 10) for k, c in enumerate(('#e9e4d6', '#b8301e', '#5a6b32'))]; R.box(b - .14, 1.06, z + .35, .12, .12, .12, 'steel', '#c3c7c6', bevel=.006)
    pie(R, b - .19, 1.066, 3.05, .11, 0); from goods import cooler; cooler(R, b, 6.05, -PI / 2, n=1, w=.8, d=.62, seed=5)
    im = sign(300, 380, '#f4efe2', [('THE USUAL', 'PlayfairDisplay', '#7c1f1a', .2, .12), ('MOE  ·  1,204 SLICES', 'BebasNeue', '#26221c', .5, .1), ('and counting', 'PlayfairDisplay', '#26221c', .72, .09)]); picture(R, im, b, 1.95, 2.4, .42, .52, -PI / 2); im = sign(420, 260, '#ffe9b0', [('NO, WE DON’T', 'ArchivoBlack', '#a8231d', .3, .2), ('HAVE PINEAPPLE', 'ArchivoBlack', '#a8231d', .62, .2)]); picture(R, im, b, 1.95, 4.0, .6, .38, -PI / 2, mat=0)
    [strip(R, x, C, z, PI / 2, 1.2, 9) for x, z in ((a + 1.3, 1.9), (a + 1.3, 4.6), (b - .9, 3.2))]; strip(R, .2, C, 6.1, 0, .6, 2, group='B')
    camera(R, 'cam0', b, 2.75, 6.6, -PI / 2 - .8)
    for n, x, z, y in (('clerk', a + 1.24, 4.2, PI / 2), ('counter', cx + .75, 4.2, -PI / 2), ('till', a + 1.24, 4.95, PI / 2), ('tips', cx + .72, 5.17, -PI / 2), ('shelf', b - .95, 2.85, PI / 2)): R.point(n, x, 0, z, y, kind='stand')
    return R
