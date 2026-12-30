"""A street front in one call, dressed by its colours: shops, a precinct, an office. The room's side of it too."""
from kit import *; from stuff import *; from grand import BRONZE
PI = math.pi
def slab(R, x0, x1, y0, y1, t, z=-.03, d=.06, s='out:marble'):
    if x1 - x0 > .02: R.box((x0 + x1) / 2, y0, z, x1 - x0 - .006, y1 - y0 - .006, d, s, t, bevel=.008, skip='s')
def front(R, xa, xb, H, C0, wins, dr, wall=('paint', '#d8d2c2'), stone=('out:marble', '#d8d0be'), base='#8d867a', wy=(.55, 3.35), sign=None, band='#2a2f33', metal=BRONZE, msurf='brass', trim='#7d6236', leaf=1.12, dh=2.5, n=3, rows=1, dado=None, style='street', names=('street', 'street2'), edge=None, out=True, lock=None):
    """xa < xb: the room's own ends; edge: the ends of the opening in the city's wall; wins: [(x0, x1)]; dr: the doorway (x0, x1); sign: a picture along the band over it all"""
    e0, e1 = edge or (xa - .35, xb + .35); jam = (msurf, metal); top = wy[1]
    R.wall((xb, .3), (xa, .3), *wall, h=C0, th=.3, back=stone, jamb=jam, holes=([(xb - dr[1], xb - dr[0], 0, top)] if dr else []) + [(xb - b, xb - a, *wy, 'win') for a, b in wins], dado=dado); x = e0
    for a, b in sorted(wins + ([dr] if dr else [])): slab(R, x, a, 0, wy[0], base, s=stone[0]); slab(R, x, a, wy[0], top, stone[1], s=stone[0]); x = b
    slab(R, x, e1, 0, wy[0], base, s=stone[0]); slab(R, x, e1, wy[0], top, stone[1], s=stone[0]); [slab(R, a, b, 0, wy[0], base, s=stone[0]) for a, b in wins]; m = (e0 + e1) / 2; w = e1 - e0
    slab(R, e0, e1, top, H - .02, band, -.05, .1, 'out:paint'); [R.box(m, y, -.1, w, .07, .2, 'out:' + msurf, trim, bevel=.008) for y in (top - .04, H - .1)]
    if sign is not None:
        h = H - .14 - top - .04; k = h * sign.width / sign.height; k, h = min(k, w - .1), min(h, (w - .1) * sign.height / sign.width); f = R.decal(sign, (m + k / 2, top + .05, -.103), (m - k / 2, top + .05, -.103), (m - k / 2, top + .05 + h, -.103), (m + k / 2, top + .05 + h, -.103), size=(min(1000, int(k * 120)), int(h * 120)), glow=.3); f.out = True
    for a, b in wins:
        m_ = (a + b) / 2
        for i in range(n + 1): x = a + (b - a) * i / n; R.box(x, wy[0], .15, .045, top - wy[0], .07, msurf, metal, bevel=.004); R.box(x, wy[0], .1, .045, top - wy[0], .012, 'out:' + msurf, metal, bevel=0)
        for i in range(rows + 1): y = wy[0] + (top - wy[0] - .05) * i / rows; R.box(m_, y, .15, b - a, .05, .07, msurf, metal, bevel=.004); R.box(m_, y, .1, b - a, .05, .012, 'out:' + msurf, metal, bevel=0)
        R.glass((b, wy[0], .15), (a, wy[0], .15), (a, top, .15), (b, top, .15)); nr = rows if top - wy[0] > 4.5 else 1; hr = (top - wy[0]) / nr; [R.window((a, wy[0] + q * hr, .02), (b, wy[0] + q * hr, .02), (b, wy[0] + (q + 1) * hr, .02), (a, wy[0] + (q + 1) * hr, .02), bars=(n, rows if nr == 1 else 1)) for q in range(nr)]
    if not dr: return
    a, b = dr; m = (a + b) / 2; two = b - a > 1.6; leafs = [(names[0], m - (b - a) / 4 + .01, -1), (names[1], m + (b - a) / 4 - .01, 1)] if two else [(names[0], m, 1)]
    n0 = len(R.F)
    for nm, x, s in leafs: door(R, nm, x, .15, PI, (b - a) / (2 if two else 1) - .06, dh, style, metal, msurf, side=-s, swing=1.5 * s, lock=lock)
    for f in R.F[n0:]:   # the street's side of the leaves is lit by the street
        if f.N[..., 2].mean() < -.7: f.out = True
    R.box(m, dh, .15, b - a, .1, .1, msurf, metal, bevel=.005); R.glass((b, dh + .1, .15), (a, dh + .1, .15), (a, top, .15), (b, top, .15)); R.window((a, .1, .02), (b, .1, .02), (b, top, .02), (a, top, .02), bars=(2, 1)); R.box(m, -.02, .15, b - a, .028, .34, msurf, metal, bevel=.004)
def namesign(s, w=1400, h=90, bg='#2a2f33', col='#e2c27c', name='PlayfairDisplay', k=.84): im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); text(d, (w / 2, h * .52), s, fit(d, s, name, w * .96, h * k), col); return im
def bay(R, xa, xb, H, h, sh, brick='#7d5a4c', stone='out:brickwall', link='bay', tint='#8f9a96', sign=None, wall=('brickwall', '#96705e'), sh_h=3.3):   # a shutter in a wall: (xa, xb) its room, sh its opening
    R.wall((xb, .3), (xa, .3), *wall, h=h, th=.3, back=(stone, brick), jamb=('steel', None), holes=[(xb - sh[1], xb - sh[0], 0, sh_h)]); e0, e1 = xa - .2, xb + .3
    slab(R, e0, sh[0], 0, H - .02, brick, s=stone); slab(R, sh[1], e1, 0, H - .02, brick, s=stone); slab(R, *sh, sh_h, H - .02, brick, s=stone); w = sh[1] - sh[0]; ph = sh_h / 5; xc = sum(sh) / 2
    for i in range(5):
        with R.part(f'roll{i}', (xc, i * ph + ph / 2, .34), kind='roll', i=i, n=5, h=sh_h, link=link, w=w): R.box(xc, i * ph + .003, .34, w - .02, ph - .006, .04, 'rollerdoor', tint, bevel=.004); R.box(xc, i * ph + .003, .315, w - .02, ph - .006, .004, 'out:rollerdoor', tint, bevel=0)
    for s in sh: R.box(s, 0, .4, .09, sh_h + .1, .12, 'steel', '#8a8f8c', bevel=.004)
    if sign is not None: k = .46 * sign.width / sign.height; f = R.decal(sign, (xc + k / 2, sh_h + .12, -.064), (xc - k / 2, sh_h + .12, -.064), (xc - k / 2, sh_h + .58, -.064), (xc + k / 2, sh_h + .58, -.064), size=(int(k * 90), 42)); f.out = True
