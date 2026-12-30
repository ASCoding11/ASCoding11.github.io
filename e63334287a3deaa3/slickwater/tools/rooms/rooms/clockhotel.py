"""The lobby of the Clock Hotel, between 45th and 46th Streets: a hall two floors high with a gallery round it on stone columns, a clock with four faces on a round sofa in the middle, a long
walnut desk with the keys behind it, three brass elevators, and a door at either end. The house on the street is js/city/landmarks/mideast-42.js; the inside is our own, after hotels of the 1920s."""
from kit import *; from stuff import *; from grand import *; from homes import rug, shade
from art import hang, urn, pedestal, mantelclock
from rooms.church import sheet
N, A = 6.0, 10.0; Z0, Z1, ZE = 8.0, 34.0, 42.0; G = 4.3; H = 8.5; C = 4.0; ST = '#d9cdb2'; WAL = '#4c3426'; RED = '#5c1a20'; CS = [9.0 + 6 * i for i in range(5)]; BR = '#c39a52'
def club(R, x, z, yaw, tint='#6b2a20'):   # a club chair: round arms, a deep seat
    with R.frame(x, 0, z, yaw):
        R.box(0, .1, .02, .62, .22, .62, 'leather', tint, bevel=.03); R.box(0, .3, .05, .52, .16, .56, 'leather', tint, bevel=.055); [(R.box(s * .34, .1, .0, .18, .42, .7, 'leather', tint, bevel=.05), R.tube([(s * .34, .53, -.34), (s * .34, .53, .35)], .1, 'leather', tint, n=10)) for s in (-1, 1)]; R.box(0, .3, -.32, .8, .56, .18, 'leather', tint, bevel=.07, tilt=-.12)
        [R.lathe([(.022, 0), (.034, .1)], a * .3, 0, b * .28, 'walnut', '#3a2416', 7) for a in (-1, 1) for b in (-1, 1)]; R.solid(0, 0, 0, .84, .8, .8, 0, 'cloth', cover=True)
def settee(R, x, z, yaw, L=1.9, tint='#2c4a44'):   # a button-backed sofa on turned feet
    with R.frame(x, 0, z, yaw):
        R.box(0, .16, .04, L, .16, .7, 'walnut', WAL, bevel=.02); n = round(L / .62); [R.box((i - (n - 1) / 2) * (L - .3) / n, .3, .08, (L - .3) / n - .006, .16, .6, 'velvet', tint, bevel=.05) for i in range(n)]; R.box(0, .36, -.27, L - .12, .56, .16, 'velvet', tint, bevel=.06, tilt=-.1)
        R.box(0, .9, -.33, L, .06, .06, 'walnut', WAL, bevel=.02); [(R.box(s * (L / 2 - .08), .3, .02, .15, .3, .68, 'velvet', tint, bevel=.05), R.tube([(s * (L / 2 - .08), .62, -.32), (s * (L / 2 - .08), .62, .34)], .07, 'velvet', tint, n=9)) for s in (-1, 1)]
        [R.lathe([(.02, 0), (.04, .08), (.03, .16)], a * (L / 2 - .12), 0, b * .28, 'walnut', '#3a2416', 7) for a in (-1, 1) for b in (-1, 1)]; R.solid(0, 0, 0, L, .85, .78, 0, 'cloth', cover=True)
def low(R, x, z, r=.45, h=.48):   # a round marble table
    R.lathe([(r, h - .035), (r + .012, h - .02), (r, h), (0, h)], x, 0, z, 'marble', '#3a332c', 26); R.lathe([(0, 0), (.24, 0), (.24, .03), (.05, .07), (.04, h - .1), (.13, h - .036)], x, 0, z, 'brass', BR, 14); R.solid(x, 0, z, r * 1.7, h, r * 1.7, 0, 'stone')
def palm(R, x, z, s=1.0, seed=1):   # a parlour palm in a brass pot
    q = np.random.default_rng(seed); R.lathe([(.16, 0), (.2, .02), (.25, .2), (.23, .36), (.26, .4), (.24, .42), (.2, .38)], x, 0, z, 'brass', BR, 18); R.cyl(x, .34, z, .2, .02, 'plaster', '#2c2016', 12); R.solid(x, 0, z, .42, 1.2, .42, 0, 'metal')
    for i in range(11):
        a = i * 2.4 + q.random() * .5; L = s * (.75 + .5 * q.random()); up = s * (1.35 - i * .07); T = np.linspace(0, 1, 7); P = np.stack([x + math.cos(a) * L * T ** 1.25, .38 + up * np.sin(T * 1.9) / math.sin(1.57), z + math.sin(a) * L * T ** 1.25], -1); R.tube([tuple(p) for p in P[:5]], [.012, .01, .008, .006, .004], 'wool', '#5d6b34', n=4, caps=False); side = np.array([-math.sin(a), 0, math.cos(a)])
        for j in range(5):
            for sg in (-1, 1): p = P[2 + j * 4 // 4 if j < 5 else 6]; e = p + side * sg * .2 * s * (1 - j * .13) + np.array([math.cos(a) * .13, -.05 - .02 * j, math.sin(a) * .13]) * s; m = (p + e) / 2 + np.array([0, .035, 0]); w = np.array([math.cos(a), 0, math.sin(a)]) * .028 * s; R.quad(p, m - w, e, m + w, 'wool', ('#3f5e2c', '#4c6d33', '#35522a')[(i + j) % 3], two=True)
def suitcase(R, x, y, z, yaw, w=.62, h=.42, d=.2, tint='#7a4a28', lie=False):
    with R.frame(x, y, z, yaw):
        a, b = (d, h) if lie else (h, d); R.box(0, 0, 0, w, a, b, 'leather', tint, bevel=.025); [R.box(s * w * .3, -.002, 0, .035, a + .006, b + .006, 'leather', '#3a2416', bevel=.004) for s in (-1, 1)]
        if lie: R.tube([(-.07, a / 2, b / 2), (-.06, a / 2, b / 2 + .04), (.06, a / 2, b / 2 + .04), (.07, a / 2, b / 2)], .01, 'leather', '#3a2416', n=5)
        else: R.tube([(-.07, a, 0), (-.06, a + .045, 0), (.06, a + .045, 0), (.07, a, 0)], .01, 'leather', '#3a2416', n=5)
def dial(px=256):
    im, d = pic(px, px, '#f4ecd6'); c = px / 2; d.ellipse([4, 4, px - 4, px - 4], fill='#f6efda', outline='#6a4a20', width=6)
    for i, t in enumerate('XII I II III IIII V VI VII VIII IX X XI'.split()): a = i * PI / 6; tt = Image.new('RGBA', (90, 60), (0, 0, 0, 0)); ImageDraw.Draw(tt).text((45, 30), t, font=font('PlayfairDisplay', 34), fill='#1d1a16', anchor='mm', stroke_width=1, stroke_fill='#1d1a16'); im.paste(tt, (int(c + math.sin(a) * px * .37 - 45), int(c - math.cos(a) * px * .37 - 30)), tt)
    for i in range(60): a = i * PI / 30; r0, r1 = px * .455, px * (.475 if i % 5 else .485); d.line([c + math.sin(a) * r0, c - math.cos(a) * r0, c + math.sin(a) * r1, c - math.cos(a) * r1], fill='#1d1a16', width=2 if i % 5 else 5)
    return im
def sconce(R, x, y, z, yaw, E=2.2):
    with R.frame(x, y, z, yaw): R.box(0, -.16, .02, .1, .34, .04, 'brass', BR, bevel=.012); [(R.tube([(0, -.08, .04), (s * .09, -.12, .1), (s * .12, -.02, .13)], .008, 'brass', BR, n=5), R.lathe([(.055, .0), (.035, .12)], s * .12, 0, .13, 'paper', '#f3dfb2', 12, glow=1.6, lamp='A')) for s in (-1, 1)]; R.spot((0, .16, .2), (0, 1, .25), E, '#ffdca6', 150, .8, r=.1); R.spot((0, .05, .2), (0, -1, .35), E * .6, '#ffdca6', 150, .8, r=.1)
def make():
    R = Room('clockhotel', at=(783, -25.6, PI), props=['home'], h=H, name='The Clock Hotel'); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-A + .06, .05, .3]), np.array([A - .06, H - .5, ZE - .3])); R.probe = (0, 2.2, 14); STN = ('marble', ST)
    # ---- floor: cream stone, a dark border, a star of stones under the clock
    R.solid(0, -.3, ZE / 2, 2 * A + 1, .3, ZE + 1, 0, 'stone')
    R.poly([(-A, Z0), (-N, Z0), (-N, 0), (N, 0), (N, Z0), (A, Z0), (A, Z1), (N, Z1), (N, ZE), (-N, ZE), (-N, Z1), (-A, Z1)], 0, 'marble', '#e0d5bd'); q = lambda a, b, c, d, t, y=.002: R.poly([(a, c), (b, c), (b, d), (a, d)], y, 'marble', t)
    for a, b, c, d in ((-5.2, -5.0, 1.4, ZE - 1.4), (5.0, 5.2, 1.4, ZE - 1.4), (-5.0, 5.0, 1.4, 1.6), (-5.0, 5.0, ZE - 1.6, ZE - 1.4)): q(a, b, c, d, '#4a2f28')
    for k in range(37):
        z = 3.0 + k
        for x in (-4.5, 4.5, -.5, .5) if abs(z - 21) > 3.6 else (-4.5, 4.5): R.poly([(x - .26, z), (x, z - .26), (x + .26, z), (x, z + .26)], .002, 'marble', ('#4a2f28', '#6d6455')[k % 2])
    for k in range(16): a, b = k * PI / 8, (k + 1) * PI / 8; R.poly([(0, 21), (3.0 * math.sin(a), 21 + 3.0 * math.cos(a)), (3.0 * math.sin(b), 21 + 3.0 * math.cos(b))], .003, 'marble', ('#4a2f28', '#c9b48c')[k % 2])
    # ---- walls below: stone in the halls at both ends, walnut under the gallery
    kw = dict(h=C, skirt=(.2, '#4a3f34'), crown=(.16, '#e8dfca')); wn = dict(h=C, skirt=(.2, '#2c1b10'), crown=(.16, '#d8b25a'))
    R.wall((N, Z0), (N, 0), *STN, **kw); R.wall((-N, 0), (-N, Z0), *STN, **kw); R.wall((N, ZE), (N, Z1), *STN, **kw); R.wall((-N, Z1), (-N, ZE), *STN, **kw)
    for s in (-1, 1):
        a, b = (A, Z1), (A, Z0)
        if s < 0: a, b = (-A, Z0), (-A, Z1)
        R.wall(a, b, 'walnut', '#5f4433', **wn); R.wall((s * N, Z0) if s < 0 else (A, Z0), (-A, Z0) if s < 0 else (N, Z0), 'walnut', '#5f4433', **wn); R.wall((-A, Z1) if s < 0 else (N, Z1), (-N, Z1) if s < 0 else (A, Z1), 'walnut', '#5f4433', **wn)
    def fields(x, z, yaw, L):   # raised fields in a rail and stiles, a low one and a tall one
        n = round(L / 1.45)
        with R.frame(x, 0, z, yaw): [(R.box((i - (n - 1) / 2) * L / n, y, .012, L / n - .2, h_, .024, 'walnut', '#6f5140', bevel=.012), R.box((i - (n - 1) / 2) * L / n, y + .09, .03, L / n - .38, h_ - .18, .018, 'walnut', '#543b2c', bevel=.01)) for i in range(n) for y, h_ in ((.34, .62), (1.12, 2.5))]; R.box(0, 1.0, .02, L, .06, .05, 'walnut', '#4a2e1c', bevel=.012)
    for s in (-1, 1): fields(s * A, 21, -s * PI / 2, Z1 - Z0 - .1); fields(s * (A + N) / 2, Z0, 0, A - N - .1); fields(s * (A + N) / 2, Z1, PI, A - N - .1)
    # ---- ceilings under the gallery and over the two halls, and the gallery itself: its floor edge, a rail of stone, walls with doors nobody uses
    for a, b, c, d in ((N, A, Z0, Z1), (-A, -N, Z0, Z1), (-N, N, 0, Z0), (-N, N, Z1, ZE)): R.poly([(a, c), (b, c), (b, d), (a, d)], C, 'plaster', '#eee5cf', up=False)
    for s in (-1, 1): R.box(s * (N + .02), C, 21, .34, G - C + .06, Z1 - Z0, 'marble', ST, bevel=.02); R.box(s * (N - .165), C + .06, 21, .03, .1, Z1 - Z0, 'brass', GILT, bevel=.006); R.poly([(s * N, Z0), (s * A, Z0), (s * A, Z1), (s * N, Z1)], G + .01, 'carpet', RED)
    for z, s in ((Z0, 1), (Z1, -1)): R.box(0, C, z, 2 * N, G - C + .2, .3, 'marble', ST, bevel=.02); R.box(0, C + .06, z + s * .165, 2 * N, .1, .03, 'brass', GILT, bevel=.006)
    with R.frame(0, G + .05, 0):
        for s in (-1, 1):
            for z0, z1 in [(Z0, CS[0] - .45)] + [(p + .45, r - .45) for p, r in zip(CS, CS[1:])] + [(CS[-1] + .45, Z1)]: R.box(s * N, 0, (z0 + z1) / 2, .2, .9, .1, 'marble', ST) if z1 - z0 < 1 else balustrade(R, (s * N, z0), (s * N, z1), .9, ST)
    up = dict(y=G, h=H - G, crown=(.3, '#e8dfca'), skirt=(.16, '#4a3f34')); c = ('plaster', '#d8cdb4')
    R.wall((A, Z1), (A, Z0), *c, **up); R.wall((-A, Z0), (-A, Z1), *c, **up); R.wall((A, Z0), (-A, Z0), *c, **up); R.wall((-A, Z1), (A, Z1), *c, **up)
    for s in (-1, 1):
        for i, z in enumerate((12, 18, 24, 30)): sconce(R, s * A, G + 2.0, z, -s * PI / 2, 1.1); 
        for z in (15, 21, 27):
            with R.frame(s * (A - .02), G, z, -s * PI / 2): R.box(0, 0, 0, 1.15, 2.4, .06, 'walnut', '#4a2e1c', bevel=.01); [R.box(e * .24, .12 + k * 1.08, .035, .4, .96, .012, 'walnut', WAL, bevel=.006) for e in (-1, 1) for k in (0, 1)]; R.cyl(.0, 1.05, .05, .025, .03, 'brass', GILT, 8)
    # ---- the columns, a coffered ceiling, three chandeliers
    for z in CS: [column(R, s * N, z, H - .4, .4, 'marble', '#b9a684', n=14) for s in (-1, 1)]
    R.poly([(-A, Z0), (A, Z0), (A, Z1), (-A, Z1)], H, 'plaster', '#e6dcc6', up=False); xs = [-N, -2, 2, N]; coffers(R, xs, [Z0] + [z + 3 for z in CS[:-1]] + [Z1], H, .42, .4, '#e6dabd', '#4f6a63')
    for z in (12, 21, 30): chandelier(R, 0, H, z, 2.0, 1.25, 12, 9)
    for g, k in (('A', 1), ('B', .7)):
        for z in (12, 21, 30): R.spot((0, H - 2.4, z), (0, -1, 0), 15 * k, '#fff0da', 165, .8, r=.6, group=g); R.spot((0, H - 2.2, z), (0, 1, 0), 6 * k, '#fff0da', 165, .9, r=.8, group=g)
        for s in (-1, 1):
            for z in (12, 18, 24, 30): R.spot((s * 8, C - .05, z), (0, -1, 0), 2.3 * k, '#ffe6c4', 150, .8, r=.15, group=g)
        for z in (2.6, 5.6, ZE - 5.6, ZE - 2.6): R.spot((0, C - .3, z), (0, -1, 0), 2.5 * k, '#fff0da', 160, .8, r=.2, group=g); R.spot((0, C - .5, z), (0, 1, 0), 1.1 * k, '#fff0da', 160, .9, r=.2, group=g)
    for s in (-1, 1):
        for z in (12, 18, 24, 30): R.lathe([(0, -.16), (.14, -.13), (.22, -.04), (.23, 0)], s * 8, C, z, 'paint', '#ffe8c2', 18, glow=1.6, lamp='A'); R.lathe([(.23, -.02), (.26, -.015), (.26, 0)], s * 8, C, z, 'brass', BR, 18)
    for z in (4.1, ZE - 4.1):
        R.lathe([(0, -.42), (.3, -.36), (.46, -.2), (.5, -.1)], 0, C, z, 'paint', '#ffe8c2', 24, glow=1.4, lamp='A'); R.lathe([(.49, -.12), (.53, -.1), (.49, -.07)], 0, C, z, 'brass', BR, 24); [R.tube([(.5 * math.cos(a), C - .1, z + .5 * math.sin(a)), (.12 * math.cos(a), C, z + .12 * math.sin(a))], .008, 'brass', BR, n=4) for a in (.5, 2.6, 4.7)]
    entrance(R, 0, 0, 'f', 'FORTY-FIFTH STREET', N, C, ST); entrance(R, ZE, PI, 'b', 'FORTY-SIXTH STREET', N, C, ST)
    # ---- the clock: a round sofa, a pillar of walnut, four faces
    z = 21; R.lathe([(1.42, 0), (1.42, .12)], 0, 0, z, 'walnut', '#3a2416', 40); R.lathe([(1.42, .12), (1.5, .16), (1.52, .36), (1.46, .46), (1.3, .5), (.86, .47)], 0, 0, z, 'velvet', RED, 40); R.lathe([(.88, .44), (.8, .7), (.7, .98), (.6, 1.05), (.5, 1.04)], 0, 0, z, 'velvet', RED, 40)
    for k in range(16): a = k * PI / 8; R.tube([(1.5 * math.sin(a), .3, z + 1.5 * math.cos(a)), (1.3 * math.sin(a), .505, z + 1.3 * math.cos(a)), (.9 * math.sin(a), .478, z + .9 * math.cos(a))], .008, 'velvet', '#3d1016', n=4, caps=False)
    R.solid(0, 0, z, 2.3, .5, 2.3, 0, 'cloth'); R.solid(0, 0, z, 2.3, .5, 2.3, PI / 4, 'cloth'); R.solid(0, 0, z, 1.0, 3.6, 1.0, 0, 'wood', cover=True); R.box(0, 1.0, z, .9, .1, .9, 'walnut', '#3a2416', bevel=.02); R.box(0, 1.1, z, .62, 1.1, .62, 'walnut', WAL, bevel=.02)
    for k in range(4):
        with R.frame(0, 0, z, k * PI / 2):
            R.box(0, 1.2, .312, .42, .9, .014, 'walnut', '#634736', bevel=.008); R.box(0, 2.2, .3, 1.1, .1, .5, 'walnut', '#3a2416', bevel=.02); R.box(0, 2.3, .2, .98, 1.0, .6, 'walnut', WAL, bevel=.02, skip='bn')
            with R.frame(0, 2.8, .5): R.tube([(0, 0, 0), (0, 0, .03)], .45, 'brass', BR, n=36)
    R.prints['dial'] = (dial(), (256, 256))
    for k in range(4):
        with R.frame(0, 2.8, z, k * PI / 2):
            n = 40; a = np.linspace(0, 2 * PI, n + 1); rr = np.array([0, .41]); Pn = np.array([[(r * math.sin(t), r * math.cos(t), .534) for t in a] for r in rr]); uv = np.array([[(.5 + r / .82 * math.sin(t), .5 + r / .82 * math.cos(t)) for t in a] for r in rr]); f = R.grid(Pn, np.broadcast_to(np.array([0, 0, 1.]), Pn.shape), uv, 'paint', None, print_='dial', glow=.35)
            for nm, L, w, zz in (('hour', .24, .04, .542), ('minute', .35, .026, .55)):
                with R.frame(0, 0, 0, -PI / 2), R.part(f'{nm}{k}', (0, 0, 0), kind='thing'): R.box(zz, -.06, 0, .006, .06, w * .8, 'paint', '#15130f', bevel=0); R.box(zz, 0, 0, .006, L * .7, w, 'paint', '#15130f', bevel=0); R.box(zz, L * .7, 0, .006, L * .3, w * .5, 'paint', '#15130f', bevel=0)
            R.tube([(0, 0, .53), (0, 0, .56)], .022, 'brass', GILT, n=10)
    R.box(0, 3.3, z, 1.2, .12, 1.2, 'walnut', '#3a2416', bevel=.03); R.lathe([(.5, 0), (.44, .14), (.24, .3), (.1, .4), (.1, .46), (.14, .52), (.09, .62), (0, .7)], 0, 3.42, z, 'brass', GILT, 24); R.spot((0, 5.6, z), (0, -1, 0), 4, '#ffe2b4', 60, .6, r=.2)
    # ---- the desk (left as you come in): walnut, a stone top, keys and letters behind, lamps, a bell
    dz, L = 21, 9.6; R.box(7.35, 0, dz, .62, 1.02, L, 'walnut', WAL, bevel=.012); [R.box(7.034, .2, dz + (i - 4) * L / 9, .014, .68, L / 9 - .16, 'walnut', '#634736', bevel=.008) for i in range(9)]; [R.box(7.02, y, dz, .03, hh, L + .02, 'brass', BR, bevel=.006) for y, hh in ((.08, .05), (.94, .04))]; R.box(7.33, 1.02, dz, .82, .05, L + .2, 'marble', '#3a332c', bevel=.014); R.solid(7.35, 0, dz, .7, 1.07, L, 0, 'wood', cover=True)
    R.box(A - .2, 0, dz, .4, .95, L - .6, 'walnut', '#4a2e1c', bevel=.01); R.box(A - .22, .95, dz, .46, .04, L - .56, 'walnut', WAL, bevel=.008); R.solid(A - .2, 0, dz, .4, 1.0, L - .6, 0, 'wood')
    im, d = pic(1024, 330, '#2a190e')
    for i in range(32):
        for j in range(9):
            x, y = 6 + i * 31.7, 5 + j * 36; d.rectangle([x, y, x + 27, y + 30], fill='#150c06'); d.rectangle([x, y + 30, x + 27, y + 34], fill='#5f3d22'); k_ = (i * 7 + j * 13) % 10
            if k_ < 5: d.line([x + 14, y + 4, x + 14, y + 12], fill='#d8b25a', width=2); d.ellipse([x + 9, y + 11, x + 19, y + 25], fill='#c39a52')
            if k_ in (2, 7, 8): d.polygon([(x + 3, y + 28), (x + 23, y + 28), (x + 24, y + 14), (x + 5, y + 11)], fill=('#efe6d0', '#dfe6ea', '#e9d6c4')[(i + j) % 3])
    wallpic(R, im, A, 1.98, dz, 5.8, 1.86, -PI / 2, off=.05, size=(1024, 330)); [R.box(A - .06, y, dz, .14, .08, 6.0, 'walnut', '#3a2416', bevel=.012) for y in (1.0, 2.92)]; [R.box(A - .06, 1.0, dz + s * 2.95, .14, 2.0, .1, 'walnut', '#3a2416', bevel=.012) for s in (-1, 1)]
    wallpic(R, namepic('R E C E P T I O N'), A, 3.24, dz, 2.6, .25, -PI / 2, off=.06, glow=.4, size=(420, 40)); [hang(R, k_, A - .045, 2.0, dz + s * 3.95, 1.1, .85, -PI / 2, 5 + s, 'gilt', label=False) for s, k_ in ((-1, 'sea'), (1, 'fields'))]
    for z_ in (17.2, 21.0, 24.8): shade(R, 7.45, 1.07, z_, .15, .2, 1.6)
    R.lathe([(.05, 0), (.052, .008), (.0, .012)], 7.2, 1.07, 20.1, 'walnut', '#2a190e', 14); R.lathe([(.042, .014), (.04, .03), (.02, .048), (.006, .052), (.006, .06), (0, .062)], 7.2, 1.07, 20.1, 'brass', GILT, 14); R.box(7.25, 1.07, 22.2, .36, .03, .5, 'leather', RED, yaw=.08, bevel=.006); R.box(7.25, 1.1, 22.2, .32, .006, .46, 'paper', '#efe6cf', yaw=.08, bevel=0); R.box(7.45, 1.07, 18.6, .16, .06, .2, 'plastic', '#17191b', bevel=.015); R.box(7.45, 1.13, 18.6, .06, .035, .24, 'plastic', '#17191b', bevel=.015); till(R)
    # ---- the elevators (right): stone round brass doors, an arrow over each that has given up
    for i, z_ in enumerate((16.2, 21, 25.8)):
        with R.frame(-A, 0, z_, PI / 2):
            [R.box(s * .82, 0, .05, .3, 2.75, .12, 'marble', '#3a332c', bevel=.012) for s in (-1, 1)]; R.box(0, 2.45, .05, 1.94, .5, .12, 'marble', '#3a332c', bevel=.012); R.solid(0, 0, .05, 1.94, 2.9, .12, 0, 'metal')
            for s in (-1, 1): R.box(s * .335, .01, .03, .66, 2.42, .04, 'brass', '#a07c42', bevel=.004); [R.box(s * .335, .2 + k * .74, .054, .46, .62, .012, 'brass', '#c9a050', bevel=.006) for k in range(3)]; [R.box(s * .335, .42 + k * .74, .062, .2, .2, .012, 'brass', '#e2bd62', bevel=.03) for k in range(3)]
            im = Image.new('RGB', (260, 130), '#3a332c'); d = ImageDraw.Draw(im); d.pieslice([5, 5, 255, 255], 180, 360, fill='#efe4c4', outline='#c39a52', width=5); [text(d, (130 + 98 * math.cos(PI + PI * (k + .5) / 7), 130 + 98 * math.sin(PI + PI * (k + .5) / 7)), str(k * 3 + 1), font('Oswald', 20), '#2a1a10') for k in range(7)]; e = PI + PI * (.5 + (i * 2 + 1) % 7) / 7; d.line([130, 128, 130 + 80 * math.cos(e), 128 + 80 * math.sin(e)], fill='#8e2a1c', width=6); R.decal(im, (-.42, 2.49, .112), (.42, 2.49, .112), (.42, 2.91, .112), (-.42, 2.91, .112), size=(180, 90), glow=.25, key=f'arrow{i}')
    [hang(R, k_, -A + .045, 1.95, z_, 1.3, 1.0, PI / 2, s, 'gilt', label=False) for k_, z_, s in (('city', 18.6, 3), ('blocks', 23.4, 4), ('sea', 11.6, 8), ('fields', 30.6, 9))]; wallpic(R, namepic('E L E V A T O R S'), -A, 3.24, 21, 2.6, .25, PI / 2, off=.125, glow=.4, size=(420, 40))
    # ---- where people wait: rugs, sofas, club chairs, lamps, palms by the columns
    for k, z_ in enumerate((13.2, 28.8)):
        for s in (-1, 1): rug(R, s * 3.5, z_, 3.3, 3.8, ('#5a2a26', '#2c3f4a')[k]); settee(R, s * 4.75, z_, -s * PI / 2, 1.95, ('#2c4a44', '#6b2a2e')[k]); low(R, s * 3.55, z_); [club(R, s * 3.3, z_ + e * 1.35, PI if e > 0 else 0, ('#6b3a20', '#4a3020')[k]) for e in (-1, 1)]
        [(low(R, s * 4.85, z_ + 1.4, .26, .58), shade(R, s * 4.85, .58, z_ + 1.4, .17, .22, 2.0)) for s in (-1, 1)]; R.box(3.5, .485, z_, .24, .012, .32, 'paper', '#e9e2d2', yaw=.4, bevel=0); R.prop('tea_set_01', -3.55, .48, z_, .5)
    [palm(R, s * 5.1, z_, 1.15, i * 2 + (s > 0)) for i, z_ in enumerate((9.0, 33.0)) for s in (-1, 1)]; [palm(R, s * 5.3, z_, 1.0, 9 + i * 2 + (s > 0)) for i, z_ in enumerate((2.6, ZE - 2.6)) for s in (-1, 1)]
    # ---- the hall on 45th Street: the porters' stand and a brass cart of other people's luggage
    with R.frame(-4.7, 0, 5.6, PI / 2):
        R.box(0, .2, 0, 1.15, .05, .62, 'carpet', RED, bevel=.01); [R.tube([(a * .55, .22, b * .29), (a * .55, 1.45, b * .29), (a * .4, 1.72, b * .2), (0, 1.84, 0)], .02, 'brass', GILT, n=8) for a in (-1, 1) for b in (-1, 1)]; [R.tube([(a * .57, .21, -.3), (a * .57, .21, .3)], .022, 'brass', GILT, n=7) for a in (-1, 1)]; [R.lathe([(.02, 0), (.085, .012), (.085, .05), (.02, .062)], a * .5, .05, b * .25, 'rubber', '#1c1a18', 12) for a in (-1, 1) for b in (-1, 1)]
        suitcase(R, -.18, .25, .02, .05, .7, .46, .24, '#7a4a28', True); suitcase(R, -.16, .5, .0, -.08, .6, .4, .2, '#2f4a52', True); R.solid(0, 0, 0, 1.2, 1.5, .66, 0, 'metal')
        with R.part('loot.bag', (.42, .25, 0), kind='thing'): suitcase(R, .42, .25, .0, PI / 2 + .1, .5, .38, .2, '#8a2f2a')
    R.box(4.85, 0, 5.6, .5, 1.12, 1.1, 'walnut', WAL, bevel=.012); R.box(4.82, 1.12, 5.6, .62, .04, 1.2, 'marble', '#3a332c', bevel=.01, tilt=0); R.solid(4.85, 0, 5.6, .55, 1.16, 1.15, 0, 'wood', cover=True); wallpic(R, namepic('P O R T E R S'), 4.594, .75, 5.6, .9, .09, -PI / 2, off=.006, size=(420, 40)); shade(R, 4.9, 1.16, 5.25, .12, .17, 1.2, foot=.24); hang(R, 'city', N, 2.0, 5.6, 1.4, 1.0, -PI / 2, 12, 'gilt', label=False); hang(R, 'night', -N, 2.35, 5.6, 1.3, .95, PI / 2, 6, 'gilt', label=False)
    # ---- the hall on 46th Street: three telephone boxes, the shoe-shine chair
    for i in range(3):
        with R.frame(N - .42, 0, ZE - 2.75 - 1.0 * i - .55, -PI / 2):
            [R.box(s * .47, 0, 0, .06, 2.3, .84, 'walnut', WAL, bevel=.008) for s in (-1, 1)]; R.box(0, 2.3, 0, 1.0, .16, .88, 'walnut', '#3a2416', bevel=.015); R.box(0, 0, -.4, .9, 2.3, .03, 'walnut', '#634736', bevel=0); R.box(0, .46, -.22, .84, .05, .36, 'walnut', '#3a2416', bevel=.01); R.solid(0, 0, 0, 1.0, 2.45, .86, 0, 'wood', cover=True)
            R.box(-.18, 1.2, -.36, .24, .38, .09, 'plastic', '#17191b', bevel=.012); R.tube([(-.24, 1.22, -.3), (-.24, 1.46, -.3)], .024, 'plastic', '#17191b', n=8); R.box(-.12, 1.38, -.31, .1, .1, .01, 'chrome', '#c9ccca', bevel=.02); R.spot((0, 2.28, 0), (0, -1, 0), 1.2, '#ffe0a8', 100, .7, .08); R.box(0, 2.285, 0, .3, .012, .3, 'paint', '#ffe8c2', bevel=0, glow=1.4, lamp='A')
            im = sign(260, 60, '#2a2420', [('TELEPHONE', 'PlayfairDisplay', '#e8c878', .5, .6)]); R.decal(im, (-.42, 2.33, .443), (.42, 2.33, .443), (.42, 2.44, .443), (-.42, 2.44, .443), size=(180, 40), glow=.5, key='tel')
    with R.frame(-4.9, 0, ZE - 5.0, PI / 2):
        R.box(0, 0, 0, 1.1, .5, 1.1, 'walnut', '#4a2e1c', bevel=.012); R.box(0, 0, .72, .8, .24, .36, 'walnut', WAL, bevel=.012); [R.lathe([(.05, 0), (.03, .03), (.03, .16), (.06, .18)], s * .16, .5, .42, 'brass', GILT, 8) for s in (-1, 1)]; [R.box(s * .16, .68, .42, .09, .02, .26, 'brass', GILT, bevel=.008) for s in (-1, 1)]; R.solid(0, 0, .1, 1.1, .5, 1.4, 0, 'wood')
        R.box(0, .82, -.15, .6, .1, .56, 'leather', '#8a2f2a', bevel=.03); R.box(0, .92, -.42, .6, .7, .1, 'leather', '#8a2f2a', bevel=.03, tilt=-.1); [(R.box(s * .34, 1.08, -.12, .07, .05, .56, 'walnut', WAL, bevel=.015), R.box(s * .34, .5, .1, .05, .6, .05, 'walnut', WAL, bevel=.01), R.box(s * .34, .5, -.4, .05, 1.1, .05, 'walnut', WAL, bevel=.01)) for s in (-1, 1)]; R.solid(0, .5, -.1, .8, 1.1, .8, 0, 'wood', cover=True)
        im = sign(300, 200, '#2a2420', [('SHINE', 'PlayfairDisplay', '#e8c878', .34, .3), ('$6 · looks like $600', 'PlayfairDisplay', '#e8dfc8', .72, .13)], border='#c39a52'); wallpic(R, im, 0, 2.15, -1.09, .8, .53, 0, off=.01)
    hang(R, 'still', -N, 2.0, ZE - 2.6, 1.1, .85, PI / 2, 3, 'gilt', label=False)
    # ---- the glass case: the travelling clock of a guest who left without paying in 1931
    pedestal(R, 'case.clock', -8.0, 10.6, PI / 2, .6, 1.05, .6, '#3a2416', mantelclock); R.spot((-8.0, C - .1, 10.6), (0, -1, 0), 5, '#fff0d4', 34, .5, .05); im = sign(300, 120, '#efe6cf', [('Left by Mr. Smith of Suite 1204', 'PlayfairDisplay', '#2a1a10', .32, .15), ('in place of his bill, 1931', 'PlayfairDisplay', '#2a1a10', .66, .15)]); wallpic(R, im, -8.0 + .302, .86, 10.6, .34, .136, PI / 2, off=.003)
    [camera(R, f'cam{i}', x, 3.6, z_, q_) for i, (x, z_, q_) in enumerate(((N - .1, 7.6, PI + .6), (-N + .1, 34.4, .5)))]
    for n, x, z_, y_ in (('front', 0, 1.2, 0), ('back', 0, ZE - 1.2, PI), ('clerk', 8.6, 20.6, -PI / 2), ('counter', 6.5, 20.6, PI / 2), ('till', 8.3, 23.4, -PI / 2), ('case.clock', -7.1, 10.6, -PI / 2), ('bag', -4.0, 6.0, -PI / 2), ('phone', 4.1, ZE - 3.3, PI / 2), ('shine', -3.4, ZE - 5.0, -PI / 2), ('clock', 0, 18.7, 0), ('lift', -8.9, 21, -PI / 2), ('s0', 4.25, 12.9, -PI / 2), ('s1', -4.25, 28.6, PI / 2), ('s2', 3.3, 27.95, 0), ('w0', 1.2, 24.6, 2.6), ('w1', -8.2, 24.2, -PI / 2), ('w2', 6.3, 18.4, PI / 2)): R.point(n, x, 0, z_, y_)
    return R
def till(R): R.box(7.5, 1.07, 23.4, .4, .16, .42, 'plastic', '#26282a', bevel=.012); R.box(7.52, 1.23, 23.4, .03, .28, .4, 'plastic', '#1a1c1e', bevel=.01); R.box(7.54, 1.25, 23.4, .012, .24, .36, 'paint', '#9fc0d4', bevel=0, glow=.6)
