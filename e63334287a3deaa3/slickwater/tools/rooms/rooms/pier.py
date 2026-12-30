"""The shed of Pier 36, the bay behind the tow pound: Bastion Security's store of things nobody has come back for. Racks to the roof, a lift truck, a cage for what is worth something, the
guard's hut with the safe, and along the back wall what the forms call MISCELLANEOUS: a carousel horse, a bear, a tuba, half a sign. What happens: js/rooms/pier.js."""
from kit import *; from stuff import *; from grand import *; from art import bear, ovoid, hang; from gems import *
A, B, Z0, ZS, ZE, XS = -6.2, 14.0, .3, 5.9, 22.0, 4.9; H = 7.2; ST = '#59645f'; OR = '#c4662a'; BL = '#2d4f78'; YE = '#d9a92e'; T = .12
def wcrate(R, x, y, z, w=1.1, h=.9, d=.9, yaw=0, mark=None, seed=0):   # deal boards, battens, a stencil
    tt = ('#b08a58', '#a37e50', '#bd9a6a')[seed % 3]
    with R.frame(x, y, z, yaw):
        R.box(0, 0, 0, w, h, d, 'planks', tt, bevel=.006)
        for s in (-1, 1): [R.box(s * (w / 2 - .06), 0, q * (d / 2 + .009), .1, h, .02, 'planks', '#8f6d44', bevel=.003) for q in (-1, 1)]; [R.box(0, v, s * (d / 2 + .009), w - .22, .1, .02, 'planks', '#8f6d44', bevel=.003) for v in (.0, h - .1)]
        R.solid(0, 0, 0, w, h, d, 0, 'wood', cover=True)
        if mark: im = Image.new('RGB', (200, 100), '#ffffff'); dr = ImageDraw.Draw(im); text(dr, (100, 50), mark, fit(dr, mark, 'Oswald', 190, 80), '#3a2c1c'); R.decal(im, (-w * .3, h * .3, d / 2 + .004), (w * .3, h * .3, d / 2 + .004), (w * .3, h * .3 + w * .3, d / 2 + .004), (-w * .3, h * .3 + w * .3, d / 2 + .004), size=(100, 50), mul=True, key='mk' + mark)
def pallet(R, x, y, z, yaw=0): 
    with R.frame(x, y, z, yaw): [R.box(-.5 + i * .2, .11, 0, .13, .02, .98, 'oldplanks', '#a08558', bevel=0) for i in range(6)]; [R.box(0, 0, o, 1.15, .11, .09, 'oldplanks', '#8d744c', bevel=0) for o in (-.44, 0, .44)]
def prack(R, x, z0, n, seed, levels=(0, 1.75, 3.4), face=1):   # a run of pallet rack along z, n bays of 2.7 m, 1.05 deep, on both of whose sides one walks; what stands in it
    r = np.random.default_rng(seed); L = 2.7
    for i in range(n + 1):
        z = z0 + i * L
        for s in (-1, 1): R.box(x + s * .48, 0, z, .09, 4.7, .07, 'paint', BL, bevel=0)
        for k in range(5): R.box(x, .3 + k * .9, z, .92, .035, .03, 'paint', BL, bevel=0, tilt=0); 
        R.solid(x, 0, z, 1.05, 4.7, .1, 0, 'metal')
    for i in range(n):
        zc = z0 + (i + .5) * L
        for y in levels[1:]:
            [R.box(x + s * .48, y - .12, zc, .05, .12, L - .08, 'paint', OR, bevel=0) for s in (-1, 1)]; R.box(x, y - .02, zc, .96, .02, L - .1, 'osb', '#a98a5c', bevel=0)
        R.solid(x, 0, zc, 1.05, 1.6, L, 0, 'wood', cover=True); R.solid(x, levels[1] - .12, zc, 1.05, 3.6, L, 0, 'wood')
        for y in levels:
            for o in (-.66, .66):
                k = int(r.integers(7)); zz = zc + o + r.uniform(-.06, .06); ya = r.uniform(-.06, .06)
                if k == 0: continue
                pallet(R, x, y, zz, PI / 2)
                if k < 3: wcrate(R, x, y + .13, zz, .95, float(r.uniform(.6, 1.1)), .85, PI / 2 * face + ya, ('NO. 88', 'THIS WAY UP?', 'LOST', 'ASK PETE')[int(r.integers(4))] if r.random() < .6 else None, int(r.integers(3)))
                elif k < 5:
                    yy = y + .13; c = 0
                    for a in range(2):
                        for b in range(2):
                            for h_ in range(int(r.integers(1, 4))): cardbox(R, x - .23 + a * .46, yy + h_ * .3, zz - .23 + b * .46, .44, .29, .44, r.uniform(-.05, .05), ('#a8845a', '#b8946a', '#98764e')[int(r.integers(3))], tape=False)
                elif k == 5: [R.box(x + r.uniform(-.1, .1), y + .13 + j * .24, zz, .3 + .3 * r.random(), .22, .7, 'leather', ('#5a3a26', '#2c3a4a', '#7c2f2a', '#3d4a3a')[int(r.integers(4))], yaw=PI / 2 + r.uniform(-.2, .2), bevel=.03) for j in range(int(r.integers(2, 4)))]
                else: [R.lathe([(.2, 0), (.31, .02), (.33, .1), (.31, .2), (.2, .22)], x, y + .13 + j * .225, zz, 'rubber', '#1c1d1e', 14) for j in range(int(r.integers(2, 5)))]
def forklift(R, x, z, yaw):   # yellow, counterweighted, its forks down in front (+z)
    with R.frame(x, 0, z, yaw):
        R.box(0, .22, -.25, 1.05, .55, 1.5, 'paint', YE, bevel=.05); R.box(0, .3, -1.0, 1.05, .75, .5, 'paint', '#3a3d3f', bevel=.1); R.box(0, .77, -.45, .95, .28, .8, 'paint', YE, bevel=.05); R.box(0, 1.03, -.4, .5, .12, .5, 'leather', '#1a1b1c', bevel=.04); R.box(0, 1.12, -.68, .48, .45, .1, 'leather', '#1a1b1c', bevel=.04)
        for s in (-1, 1):
            R.tube([(s * .46, .75, .42), (s * .42, 2.05, .1), (s * .42, 2.08, -.95), (s * .46, .95, -1.05)], .028, 'paint', '#23272a', n=6); R.box(s * .32, .1, .62, .1, 2.0, .12, 'paint', '#23272a', bevel=.004); R.box(s * .22, .06, 1.15, .11, .035, 1.05, 'steel', '#7d8082', bevel=.004); R.box(s * .22, .06, .68, .11, .5, .04, 'steel', '#7d8082', bevel=.004)
            for zz, rr in ((.35, .3), (-.95, .23)):
                with R.frame(s * .52, rr, zz, 0): R.tube([(-s * .1, 0, 0), (s * .1, 0, 0)], rr, 'plastic', '#17181a', n=18); R.tube([(s * .09, 0, 0), (s * .108, 0, 0)], rr * .5, 'paint', '#d8d6cc', n=12)
        [R.box(0, 2.07, -.95 + i * .21, .84, .02, .04, 'paint', '#23272a', bevel=0) for i in range(6)]; [R.box(0, y, .62, .62, .08, .06, 'paint', '#23272a', bevel=0) for y in (.4, 1.2, 2.02)]; [R.box(-.32 + i * .16, .55, .69, .025, .75, .025, 'paint', '#23272a', bevel=0) for i in range(5)]; R.tube([(0, .9, .32), (0, 1.22, .1)], .02, 'plastic', '#23272a', n=6); R.lathe([(.15, 0), (.17, .012), (.15, .024)], 0, 1.23, .08, 'plastic', '#17181a', 16); R.cyl(.3, 2.1, -.8, .05, .1, 'paint', '#e8862a', n=10)
        R.solid(0, 0, -.35, 1.1, 2.1, 1.9, 0, 'metal', cover=True); R.solid(0, 0, 1.1, .65, .14, 1.1, 0, 'metal')
def horse(R, x, z, yaw):   # off a carousel: cream, a red saddle, one ear gone
    C, M = '#efe4cc', '#8a3a2a'
    with R.frame(x, 0, z, yaw):
        R.lathe([(0, 0), (.36, 0), (.36, .05), (.1, .09), (.03, .12), (.028, 2.3)], 0, 0, 0, 'brass', '#c9973a', 20); y = 1.0; ovoid(R, (0, y, -.56), (0, y + .06, .52), .27, 'paint', C, 16, 8); ovoid(R, (0, y + .05, .2), (0, y + .68, .72), .17, 'paint', C, 12, 7); ovoid(R, (0, y + .7, .56), (0, y + .44, 1.02), .115, 'paint', C, 12, 7)
        for s, z_, k in ((-1, .36, 1), (1, .36, -1), (-1, -.42, -1), (1, -.42, 1)): R.tube([(s * .12, y - .05, z_), (s * .14, y - .36, z_ + k * .2), (s * .14, y - .62, z_ + k * .1 - .06), (s * .14, y - .72, z_ + k * .12)], [.095, .06, .036, .045], 'paint', C, n=9); R.lathe([(.055, 0), (.045, .07)], s * .14, y - .78, z_ + k * .13, 'paint', '#3a2a1e', 8)
        R.box(.045, y + .74, .6, .035, .1, .04, 'paint', C, bevel=.012); [ovoid(R, (0, y + .74 - i * .11, .5 - i * .075), (0, y + .6 - i * .11, .36 - i * .075), .055, 'paint', '#c9973a', 7, 4) for i in range(6)]; ovoid(R, (0, y + .1, -.55), (0, y - .4, -.78), .07, 'paint', '#c9973a', 8, 5); R.box(0, y + .2, -.04, .44, .09, .5, 'leather', M, bevel=.04); R.box(0, y + .27, -.24, .34, .12, .08, 'leather', M, bevel=.035); [R.box(s * .262, y - .12, -.04, .025, .34, .36, 'paint', '#24536b', bevel=.01) for s in (-1, 1)]; [R.lathe([(0, 0), (.014, .004), (0, .01)], s * .085, y + .62, .74, 'plastic', '#101010', 6) for s in (-1, 1)]; R.solid(0, 0, 0, .6, 1.9, 1.5, 0, 'wood', cover=True)
def tuba(R, x, y, z): 
    G = '#d3a848'
    with R.frame(x, y, z): R.lathe([(.03, 0), (.05, .25), (.075, .5), (.12, .7), (.2, .82), (.29, .88), (.28, .885), (.18, .82), (.1, .7)], 0, .14, 0, 'brass', G, 22); R.tube([(0, .16, 0), (-.05, .06, 0), (-.16, .04, 0), (-.26, .12, 0), (-.28, .4, 0), (-.24, .56, 0), (-.13, .58, 0), (-.08, .46, 0), (-.1, .24, 0), (-.17, .2, .0), (-.2, .3, .03), (-.19, .62, .06), (-.24, .7, .14)], .022, 'brass', G, n=9); [R.tube([(-.12 + i * .045, .3, .05), (-.12 + i * .045, .5, .05)], .016, 'chrome', None, n=8) for i in range(3)]
def make():
    R = Room('pier', at=(2675.20, 4610.85, -.9385), props=['garage', 'home'], h=H, name=''); OW = 4.4; OH = 4.2; R.hole = dict(w=OW + .2, h=OH + .1); SD = -4.9; R.side(SD, 0, 0, 1.2, 2.4); R.inside = (np.array([A + .05, .05, Z0 + .05]), np.array([B - .05, H - .05, ZE - .05])); R.probe = (0, 2.4, 9.5); R.glassy = 3
    BR = ('brickwall', '#a08a7c'); kw = dict(h=H, th=.2)
    R.poly([(A, 0), (XS, 0), (XS, ZS), (B, ZS), (B, ZE), (A, ZE)], 0, 'garagefloor', '#a09d94'); R.poly([(A, Z0), (XS, Z0), (XS, ZS), (B, ZS), (B, ZE), (A, ZE)], H, 'planks', '#8d7f6a', up=False)
    R.wall((XS, Z0), (A, Z0), *BR, h=H, th=.3, jamb=('steel', '#6d726f'), holes=[(XS - OW / 2, XS + OW / 2, 0, OH), (XS - SD - .55, XS - SD + .55, 0, 2.3)]); R.wall((A, Z0), (A, ZE), *BR, **kw); R.wall((A, ZE), (B, ZE), *BR, **kw); R.wall((B, ZE), (B, ZS), *BR, **kw); R.wall((B, ZS), (XS, ZS), *BR, **kw); R.wall((XS, ZS), (XS, Z0), *BR, **kw)
    # the street side of the two openings: steel round the big one, a lamp over the small one
    for s in (-1, 1): R.box(s * (OW / 2 + .05), 0, -.02, .12, OH + .1, .1, 'out:paint', '#4d5552', bevel=.004)
    R.box(0, OH, -.02, OW + .2, .12, .1, 'out:paint', '#4d5552', bevel=.004); [R.box(SD + s * .58, 0, -.01, .08, 2.4, .08, 'out:paint', '#3a4b5c', bevel=.004) for s in (-1, 1)]; R.box(SD, 2.3, -.01, 1.24, .1, .08, 'out:paint', '#3a4b5c', bevel=.004)
    door(R, 'staff', SD, .15, PI, 1.06, 2.26, 'steel', '#3f5871', side=-1, swing=-1.5, lock='Staff only', skin='#3f5871'); w = OW; ph = OH / 5
    for i in range(5):
        with R.part(f'roll{i}', (0, i * ph + ph / 2, .36), kind='roll', i=i, n=5, h=OH, link='bay', w=w): R.box(0, i * ph + .003, .36, w - .02, ph - .006, .04, 'rollerdoor', '#a49a86', bevel=.004); R.box(0, i * ph + .003, .335, w - .02, ph - .006, .004, 'out:rollerdoor', '#a49a86', bevel=0)
    for s in (-1, 1): x = s * (w / 2 + .045); R.tube([(x, 0, .4), (x, OH - .3, .4), (x, OH, .5), (x, OH + .12, .8), (x, OH + .15, 5.0)], .026, 'steel', '#a5a8a6', n=6); [R.tube([(x, OH + .15, z), (x, H, z)], .01, 'steel', n=4) for z in (2.4, 4.8)]
    # ---- the roof: trusses, purlins, three lights of wired glass
    for z in (3.0, 7.0, 11.0, 15.0, 19.0):
        x0, x1 = A, (XS if z < ZS else B); R.box((x0 + x1) / 2, H - .16, z, x1 - x0, .14, .16, 'paint', ST, bevel=0); R.box((x0 + x1) / 2, H - 1.05, z, x1 - x0, .12, .12, 'paint', ST, bevel=0); n = round((x1 - x0) / 1.6)
        for i in range(n): a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; m = (a + b) / 2; R.tube([(a, H - .98, z), (m, H - .12, z), (b, H - .98, z)], .035, 'paint', ST, n=5)
    for x in (A + .2, 0.8, 7.4, B - .2): z0 = Z0 if x < XS else ZS; R.box(x, H - .1, (z0 + ZE) / 2, .1, .1, ZE - z0, 'paint', ST, bevel=0)
    for x, z in ((-.6, 9.0), (4.4, 9.0), (10.6, 9.0), (-.6, 17.0), (4.4, 17.0), (10.6, 17.0)):
        a, b, c, d = x - 1.0, x + 1.0, z - 1.5, z + 1.5; R.quad((a, H - .01, d), (a, H - .01, c), (b, H - .01, c), (b, H - .01, d), 'paper', '#cfd8d8', glow=1.6, lamp=None); R.window((a, H - .015, c), (a, H - .015, d), (b, H - .015, d), (b, H - .015, c), sky=1.0); [R.box(x + o, H - .05, z, .04, .05, 3.0, 'paint', ST, bevel=0) for o in (-1, -.33, .33, 1)]; [R.box(x, H - .05, z + o, 2.0, .05, .04, 'paint', ST, bevel=0) for o in (-1.5, -.5, .5, 1.5)]
    for x, z in ((0, 2.4), (.8, 7.4), (.8, 12.6), (.8, 18.0), (8.9, 8.4), (8.9, 14.0), (8.9, 19.6)): pendant(R, x, H, z, 1.7, .3, '#33413b', 6.5, '#ffe6c4', shape='bell', angle=78)
    for x, z in ((.8, 7.4), (8.9, 14.0)): R.spot((x, H - 1.9, z), (0, -1, 0), 6.0, '#ffe0b4', 78, .5, r=.12, group='B')
    # ---- racks: two runs with an aisle a lift truck can turn in
    prack(R, 6.0, 8.2, 4, 3); prack(R, 11.6, 8.2, 4, 8); prack(R, A + .62, 10.6, 3, 5)
    for z0, z1, x in ((1.0, 21.0, 2.9), (1.0, 7.6, -1.9), (8.0, 19.5, 7.6), (8.0, 19.5, 10.1)): R.box(x, .001, (z0 + z1) / 2, .1, .003, z1 - z0, 'paint', '#c9a02e', bevel=0)
    forklift(R, 1.9, 11.6, 2.75); pallet(R, 1.2, 0, 13.9, 2.7); wcrate(R, 1.2, .13, 13.9, 1.0, .85, .9, 2.7, 'THIS WAY UP?', 1)
    # ---- the guard's hut: boards to the hip, glass over, a flat roof with things on it
    hx, h0, h1 = -2.7, 2.9, 7.2; HB = ('laminate2', '#c9c6b8'); dz = 5.9
    for (a, b, hole) in (((A, h0), (hx, h0), [(1.2, 3.1, 1.0, 2.1, 'win')]), ((hx, h0), (hx, h1), [(.5, 2.3, 1.0, 2.1, 'win'), (dz - h0 - .45, dz - h0 + .45, 0, 2.1, 'nojamb')]), ((hx, h1), (A, h1), [])):
        R.wall(a, b, 'paint', '#5f7686', h=2.6, th=.08, holes=hole, jamb=('paint', '#e6e2d4'))
    R.wall((hx - .08, h0 + .08), (A, h0 + .08), *HB, h=2.5, th=.001, solid=None, holes=[(.32, 2.22, 1.0, 2.1, 'nojamb')]); R.wall((hx - .08, h1 - .08), (hx - .08, h0 + .08), *HB, h=2.5, th=.001, solid=None, holes=[(h1 - .08 - dz - .45, h1 - .08 - dz + .45, 0, 2.1, 'nojamb'), (h1 - .08 - (h0 + 2.3), h1 - .08 - (h0 + .5), 1.0, 2.1, 'nojamb')]); R.wall((A, h1 - .08), (hx - .08, h1 - .08), *HB, h=2.5, th=.001, solid=None)
    R.poly([(A, h0 + .08), (hx - .08, h0 + .08), (hx - .08, h1 - .08), (A, h1 - .08)], .004, 'lino', '#7d8278'); R.poly([(A, h0 + .08), (hx - .08, h0 + .08), (hx - .08, h1 - .08), (A, h1 - .08)], 2.48, 'paint', '#dcd8ca', up=False); R.box((A + hx) / 2, 2.6, (h0 + h1) / 2, hx - A + .2, .08, h1 - h0 + .2, 'paint', '#4f6270', bevel=.006); R.solid((A + hx) / 2, 2.5, (h0 + h1) / 2, hx - A, .2, h1 - h0, 0, 'wood')
    im = sign(300, 90, '#efe9d8', [('STAFF', 'Oswald', '#1d2c44', .36, .5), ('You are not staff', 'RobotoCondensed', '#1d2c44', .78, .2)], '#1d2c44'); f = R.decal(im, (SD - .7, 1.45, -.012), (SD - 1.25, 1.45, -.012), (SD - 1.25, 1.62, -.012), (SD - .7, 1.62, -.012), size=(150, 45)); f.out = True
    R.glass((A + 1.2, 1.0, h0 + .04), (A + 3.1, 1.0, h0 + .04), (A + 3.1, 2.1, h0 + .04), (A + 1.2, 2.1, h0 + .04)); R.glass((hx - .04, 1.0, h0 + .5), (hx - .04, 1.0, h0 + 2.3), (hx - .04, 2.1, h0 + 2.3), (hx - .04, 2.1, h0 + .5)); door(R, 'hut', hx - .04, dz, PI / 2, .88, 2.08, 'panel', '#6d8494', 'paint', side=1, swing=1.5)
    im = sign(420, 90, '#1d2c44', [('UNCLAIMED PROPERTY', 'Oswald', '#e0a12a', .5, .6)], '#e0a12a'); wallpic(R, im, hx, 2.33, h0 + 1.4, 1.5, .32, PI / 2, size=(220, 47)); strip(R, (A + hx) / 2, 2.48, 5.0, PI / 2, 1.2, 9, group='A'); R.spot(((A + hx) / 2, 2.3, 5.0), (0, -1, 0), 2.4, '#ffe6c4', 130, .8, r=.12, group='B')
    R.prop('metal_office_desk', -3.6, 0, 4.2, -PI / 2, solid='metal', cover=True); dt = R.size('metal_office_desk')[1][1]; R.prop('SchoolChair_01', -4.55, 0, 4.2, PI / 2 + .2); R.prop('desk_lamp_arm_01', -3.55, dt, 4.8, 2.2); mug(R, -3.75, dt, 3.9, '#24465a'); R.prop('clipboard', -3.7, dt, 4.35, .4); R.prop('television_02', A + .45, .95, 3.55, .6); R.box(A + .36, 0, 3.55, .6, .95, .7, 'paint', '#68736b', bevel=.006); R.solid(A + .36, 0, 3.55, .6, 1.3, .7, 0, 'metal'); safebox(R, A, 5.9, PI / 2); R.box(A + .22, .62, 5.9, .5, .03, .56, 'planks', '#8f6d44', bevel=0); [R.box(A + .22, .65 + j * .05, 5.9, .24, .045, .32, 'paper', ('#d8b878', '#e8dfc8', '#c9a868')[j % 3], yaw=.1 * j, bevel=0) for j in range(4)]; cabinet(R, -4.1, h1 - .08, PI, 2, '#68736b')
    im = sign(300, 220, '#f2efe6', [('FORM 88-C', 'Oswald', '#1d2c44', .16, .16), ('Did they bring it?', 'RobotoCondensed', '#222222', .4, .1), ('Did they, though?', 'RobotoCondensed', '#222222', .56, .1), ('GIVE THEM NOTHING', 'Oswald', '#a3271d', .82, .13)], '#a3271d'); wallpic(R, im, A, 1.65, 4.75, .8, .58, PI / 2, size=(170, 125))
    # ---- the cage: what somebody might come back for
    CX0, CX1, CZ = A, -2.0, 19.0   # back left corner
    def mesh(L, h=2.6):   # wire on a steel frame, along the frame's x
        [R.box(v, 0, 0, .05, h, .05, 'paint', ST, bevel=0) for v in (0, L)]; [R.box(L / 2, y, 0, L, .05, .04, 'paint', ST, bevel=0) for y in (0, 1.25, h - .05)]; n = round(L / .11); [R.tube([(L * i / n, .05, 0), (L * i / n, h - .05, 0)], .0045, 'steel', '#9aa19e', n=3, caps=False) for i in range(1, n)]; [R.tube([(0, .05 + j * .16, 0), (L, .05 + j * .16, 0)], .004, 'steel', '#9aa19e', n=3, caps=False) for j in range(1, 16)]
    gx = -2.95
    with R.frame(A, 0, CZ): mesh(gx - .5 - A)
    R.solid((A + gx - .5) / 2, 0, CZ, gx - .5 - A, 2.6, .06, 0, 'metal', see=True)
    with R.frame(CX1, 0, CZ, -PI / 2): mesh(ZE - CZ)
    R.solid(CX1, 0, (CZ + ZE) / 2, .06, 2.6, ZE - CZ, 0, 'metal', see=True); R.box((gx + .5 + CX1) / 2, 0, CZ, CX1 - gx - .5, 2.6, .05, 'paint', ST, bevel=0); R.solid((gx + .5 + CX1) / 2, 0, CZ, CX1 - gx - .5, 2.6, .06, 0, 'metal'); R.box(gx, 2.1, CZ, 1.0, .5, .05, 'paint', ST, bevel=0); R.solid(gx, 2.1, CZ, 1.0, .5, .06, 0, 'metal')
    with R.part('cage', (gx - .48, 0, CZ), kind='door', w=.96, h=2.08, side=1, swing=1.6, lock='The cage is locked', mat='metal'):
        with R.frame(gx - .48, .01, CZ): mesh(.96, 2.06)
        R.box(gx + .4, .95, CZ + .0, .1, .16, .08, 'steel', '#8a8f8c', bevel=.004)
    im = sign(300, 80, '#a3271d', [('VALUABLE. PROBABLY.', 'Oswald', '#f4f0ea', .5, .56)]); wallpic(R, im, gx, 2.35, CZ - .026, .9, .24, PI, size=(150, 40), off=.004); rack(R, A + .3, 20.6, PI / 2, 2.4, .5, 2.0, 4)
    [cardbox(R, A + .32, y, 19.8 + i * .5, .4, .28, .36, .06 * i) for i in range(4) for y in (.16, 1.42) if (i + int(y * 2)) % 3]; tuba(R, A + .4, .8, 20.2); R.prop('vintage_suitcase', A + .35, .77, 21.0, 1.6)
    with R.frame(-3.2, 0, 21.2):
        R.box(0, 0, 0, 1.0, .8, .7, 'planks', '#8f6d44', bevel=.006); R.solid(0, 0, 0, 1.0, .85, .7, 0, 'wood', cover=True)
        with R.part('loot.watches', (0, .8, 0), kind='thing'): R.box(0, .8, 0, .6, .07, .4, 'velvet', '#17191b', bevel=.008); [(R.cyl(-.21 + (i % 5) * .105, .872, -.1 + (i // 5) * .2, .022, .01, 'brass' if i % 3 else 'chrome', '#d8b060' if i % 3 else None, n=14), R.box(-.21 + (i % 5) * .105, .869, -.1 + (i // 5) * .2, .02, .006, .13, 'leather', '#3a2418', bevel=0)) for i in range(10)]
    with R.frame(-4.5, 0, 21.55), R.part('loot.silver', (0, 0, 0), kind='thing'): R.lathe([(0, .02), (.1, 0), (.11, .02), (.03, .05), (.025, .2), (.09, .26), (.16, .4), (.15, .55), (.17, .56), (.145, .5), (0, .3)], 0, .5, 0, 'chrome', None, 24); [R.tube([(s * .15, .92, 0), (s * .26, .98, 0), (s * .25, 1.05, 0), (s * .16, 1.04, 0)], .012, 'chrome', None, n=7) for s in (-1, 1)]
    R.box(-4.5, 0, 21.55, .5, .5, .5, 'planks', '#a37e50', bevel=.006); R.solid(-4.5, 0, 21.55, .5, .5, .5, 0, 'wood')
    R.spot((-3.9, H - 1.9, 20.4), (0, -1, 0), 5, '#ffe6c4', 80, .5, r=.12)
    # ---- MISCELLANEOUS
    im = sign(500, 90, '#1d2c44', [('MISCELLANEOUS', 'Oswald', '#efe9d8', .5, .62)]); wallpic(R, im, 3.4, 3.2, ZE, 2.6, .46, PI, size=(260, 46)); horse(R, .2, 20.6, PI - .5); bear(R, 2.2, 21.0, PI + .1); R.box(4.0, 0, 21.8, 1.9, 2.2, .06, 'paint', '#7c2f2a', bevel=.01, tilt=-.05); hang(R, 'veil', 4.1, .55, 21.62, 1.2, .9, PI, 13, 'gilt', label=False)
    [R.box(5.6 + i * .16, 0, 21.75 - .02 * i, .05, 2.3 - .1 * i, .55, 'paint', c, bevel=.02, tilt=-.06) for i, c in enumerate(('#e9e2cf', '#2f6f8a', '#d98a3a'))]; R.prop('ladder_sectioned_01', 8.6, 0, 21.6, PI); [R.prop('old_tyre', 13.4, i * .2, 6.6, i, s=1) for i in range(4)]; R.prop('hand_truck', XS + .45, 0, 6.4, .4)
    [R.prop('Barrel_01', x, 0, z, x * 9, solid='metal', cover=True) for x, z in ((9.0, 6.5), (9.7, 6.4), (9.3, 7.1))]; wcrate(R, 4.1, 0, 1.2, 1.1, .95, .95, .1, 'LOST', 2); wcrate(R, 4.15, .95, 1.15, .8, .7, .75, -.1, None, 0); wcrate(R, 4.1, 0, 2.5, 1.0, .8, .9, -.12, 'NO. 88', 1); wcrate(R, 12.9, 0, 21.2, 1.2, 1.1, 1.1, .1, 'ASK PETE', 0)
    R.prop('power_box_01', A + .02, 1.4, 8.6, PI / 2); R.prop('korean_fire_extinguisher_01', A + .2, 0, 9.4, PI / 2); R.prop('metal_trash_can', -2.35, 0, 7.6, 1); conduit(R, [(A + .05, 1.7, 8.6), (A + .05, H - .2, 8.6)], .02); camera(R, 'cam', XS - .05, 4.7, 3.4, -PI / 2, .4)
    stain(R, tracks(256, 512, 5, .4), .2, 3.0, 2.6, 5.6); stain(R, tracks(256, 512, 9, .35), 3.4, 12.5, 2.2, 9); stain(R, blob(256, 256, 4, .5), -.6, 9.6, 2.4, 2.0); stain(R, blob(256, 256, 6, .5), 8.6, 12.0, 1.8, 2.6); footdirt(R, (A, 7.4), (A, ZE), .5); footdirt(R, (B, ZE), (B, ZS), .5); footdirt(R, (A, ZE), (B, ZE), .5)
    for n, x, z, yw in (('step', 0, 1.6, PI), ('clerk', -4.0, 5.2, PI / 2), ('safe', A + 1.0, 5.9, -PI / 2), ('hutdoor', hx + .6, dz, PI / 2), ('cagedoor', gx, CZ - .7, 0), ('watches', -3.2, 20.45, 0), ('silver', -4.6, 20.8, 0), ('horse', .2, 19.2, 0), ('misc', 3.4, 19.6, 0), ('aisle', 8.8, 12.0, 0), ('back', 8.8, 20.4, PI), ('truck', 0, 12.0, PI / 2), ('roller', -1.9, 1.4, PI), ('staffdoor', SD, 1.1, PI), ('guard', .4, 16.0, PI)): R.point(n, x, 0, z, yw, kind='stand')
    R.point('fuse', A + .12, 1.4, 8.6, PI / 2, kind='switch'); R.point('outroll', 0, 0, -1.2, 0, kind='stand'); R.point('outstaff', SD, 0, -.8, 0, kind='stand')
    return R
