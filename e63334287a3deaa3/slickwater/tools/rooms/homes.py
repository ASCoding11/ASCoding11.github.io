"""What homes are furnished with: chimneypieces, walls of books, wainscot, mirrors, clothes on hangers, curtains, rugs, table lamps."""
from kit import *; from stuff import *
WAL, WL2, CRM, BR = '#4c3020', '#6d4629', '#e8e0cc', '#c39a4e'
def mantel(R, x, z, yaw, tint='#d8d0c0', fire=False):   # a marble chimneypiece with a cold grate
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, .06, 1.5, 1.1, .12, 'marble', tint, bevel=.008); R.box(0, .0, .125, .82, .8, .012, 'paint', '#0c0b0a', bevel=0); [R.box(s * .6, 0, .16, .22, 1.02, .1, 'marble', tint, bevel=.012) for s in (-1, 1)]; R.box(0, .82, .16, 1.0, .2, .08, 'marble', tint, bevel=.01); R.box(0, 1.08, .17, 1.7, .06, .34, 'marble', tint, bevel=.014)
        R.box(0, .0, .4, 1.5, .02, .5, 'marble', '#3a3734', bevel=.006); [R.tube([(-.3 + i * .1, .1, .17), (-.3 + i * .1, .34, .19)], .008, 'paint', '#1a1a1a', n=5) for i in range(7)]; [R.box(-.12 + i * .13, .14, .15, .1, .09, .1, 'oldplanks', '#5a4330', yaw=.3 * i, bevel=.01) for i in range(3)]; R.solid(0, 0, .15, 1.6, 1.14, .3, 0, 'stone')
def bookwall(R, x, z, yaw, L, h=2.35, m=6):   # shelves to above one's head, full, with gaps where somebody reads
    with R.frame(x, 0, z, yaw):
        R.box(0, 0, .16, L, .12, .32, 'walnut', WAL, bevel=.006); R.box(0, .12, .015, L, h - .12, .03, 'walnut', WAL, bevel=0); R.box(0, h, .17, L + .1, .08, .38, 'walnut', WL2, bevel=.01); n = max(1, round(L / .8)); [R.box(-L / 2 + i * L / n, .12, .16, .04, h - .12, .3, 'walnut', WAL, bevel=.004) for i in range(n + 1)]; R.solid(0, 0, .17, L, h, .36, 0, 'wood')
        for j in range(m):
            y = .12 + j * (h - .12) / m; R.box(0, y, .16, L, .03, .3, 'walnut', WL2, bevel=.003); [books(R, -L / 2 + (i + .5) * L / n + (.06 if (i + j) % 3 else -.05), y + .03, .17, 0, L / n - (.12 if (i * 2 + j) % 3 else .3), 40 + i * 7 + j, .25) for i in range(n)]
def wains(R, a, b, gaps=(), y=.24, h=.62, w=.62):   # fielded panels under the rail, along a wall whose inside is left of a -> b; gaps: doorways, in metres from a
    L = math.hypot(b[0] - a[0], b[1] - a[1]); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); yaw = math.atan2(-u[1], u[0]) + PI; runs = []; at = .1
    for g0, g1 in sorted(gaps) + [(L - .02, L)]: runs.append((at, g0 - .16)); at = g1 + .16
    for p, q in runs:
        n = int((q - p) / w + .35)
        for i in range(n):
            m = p + (i + .5) * (q - p) / n
            with R.frame(a[0] + u[0] * m, 0, a[1] + u[1] * m, yaw): R.box(0, y, .004, (q - p) / n - .1, h, .016, 'paint', CRM, bevel=.007); R.box(0, y + .06, .014, (q - p) / n - .22, h - .12, .01, 'paint', CRM, bevel=.004)
def wallmirror(R, x, y, z, yaw, w, h):   # in a gilt frame, over a table
    with R.frame(x, y, z, yaw): R.box(0, 0, .015, w, h, .03, 'brass', BR, bevel=.01); R.quad((-w / 2 + .05, .05, .032), (w / 2 - .05, .05, .032), (w / 2 - .05, h - .05, .032), (-w / 2 + .05, h - .05, .032), 'laminate', '#a9b5b8')
def garment(R, x, y, z, yaw, L, tint):   # a coat or a dress on a hanger, seen from the front along its yaw
    with R.frame(x, y, z, yaw):
        R.tube([(0, .02, 0), (0, -.05, 0)], .004, 'chrome', None, n=4); rows = [(.03, -.05, .02), (.13, -.09, .035), (.215, -.15, .05), (.2, -.32, .05), (.19, -.5, .045), (.23, -L, .065)]; n = 12; P = []
        for w, h, d in rows: P.append([(w * math.cos(2 * PI * i / n), h, d * math.sin(2 * PI * i / n) * (1 + .3 * math.cos(6 * PI * i / n))) for i in range(n)])
        for a, b in zip(P, P[1:]): [R.quad(b[(i + 1) % n], b[i], a[i], a[(i + 1) % n], 'wool', tint) for i in range(n)]
def curtains(R, x, z, w, y0, y1, tint, n=9):   # gathered at both sides of a window, a rod over it; z: the wall, looking in
    R.tube([(x - w / 2 - .25, y1 + .08, z + .08), (x + w / 2 + .25, y1 + .08, z + .08)], .014, 'brass', BR, n=7)
    for s in (-1, 1):
        for i in range(n): u = i / n; a = (.5 + .5 * math.sin(i * 2.4)) * .05; R.box(x + s * (w / 2 + .18 - u * .34), y0, z + .07 + a, .05, y1 - y0 + .06, .06, 'velvet', tint, bevel=.02)
def rug(R, x, z, w, d, tint, yaw=0): R.box(x, .001, z, w, .012, d, 'rug', tint, yaw=yaw, bevel=.004); m = min(.15, w * .11); R.box(x, .012, z, w - 2 * m, .006, d - 2 * m, 'rug', '#b5a27c', yaw=yaw, bevel=0); R.box(x, .017, z, w - 2 * m - .07, .006, d - 2 * m - .07, 'rug', tint, yaw=yaw, bevel=0)
def shade(R, x, y, z, r=.17, h=.24, E=2.2, col='#ffdca6', g='A', foot=.32, tint='#efe0bd'):   # a table lamp: a turned foot, a linen shade
    R.lathe([(.07, 0), (.075, .015), (.03, .04), (.045, foot * .4), (.02, foot * .8), (.012, foot)], x, y, z, 'brass', BR, 12); R.lathe([(r, foot - .04), (r * .7, foot - .04 + h)], x, y, z, 'paper', tint, 18, glow=.55 if g == 'A' else 0); R.spot((x, y + foot + .02, z), (0, -1, 0), E, col, 140, .7, r=.08, group=g); R.spot((x, y + foot + .06, z), (0, 1, 0), E * .8, col, 110, .7, r=.06, group=g)
