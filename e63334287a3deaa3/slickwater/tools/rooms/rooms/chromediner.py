"""The Chrome Diner on Tenth Avenue, a dining car from 1946 that never left: black enamel and bright steel outside, eleven windows round it, a counter, four booths, and somebody awake at
any hour. The whole car is made here, outside and in: js/city/landmarks/chelsea-west.js has it for whoever sees it from further off, and steps aside (js/rooms/chromediner.js)."""
from kit import *; from stuff import *; from corner import till, tips
from rooms.diner import board
X, ZB = 5.85, 5.6; C = 2.92; Y0, Y1 = 1.12, 2.46; BK = '#121315'; SEAT = '#1f6f78'; CR = '#e4ded0'; FLOOR = '#d5d1c6'; T = .14; CUT = 4.95
def seg(R, a, b, wins, inner=True):   # one side of the car, from a to b as you look at it from outside right to left (its inside on the left going b -> a)
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); t = (b - a) / L; q = math.atan2(-t[1], t[0]); m = (a + b) / 2
    with R.frame(m[0], 0, m[1], q):   # x from a to b, z in
        xs = [-L / 2] + [v for w in wins for v in w] + [L / 2]
        R.box(0, 0, .03, L + .02, Y0 - .02, .06, 'out:enamel', BK, bevel=.004); R.box(0, Y1, .03, L + .02, 3.7 - Y1, .06, 'out:enamel', BK, bevel=.004); [R.box(0, y, -.012, L + .05, .035, .035, 'out:chrome', '#cfd2d2', bevel=.008) for y in (.25, .5, .75, 2.6, 3.0, 3.4)]
        R.box(0, .0, -.02, L + .03, .1, .04, 'out:steel', '#5e6363', bevel=.004); R.box(0, 3.66, .02, L + .08, .06, .16, 'out:chrome', '#cfd2d2', bevel=.012); R.box(0, Y0 - .045, -.005, L + .04, .05, .07, 'out:chrome', '#cfd2d2', bevel=.012); R.box(0, Y1, -.005, L + .04, .05, .07, 'out:chrome', '#cfd2d2', bevel=.012)
        if inner:
            R.box(0, .12, T - .02, L, Y0 - .14, .04, 'quilt', '#c9cdcd', bevel=0, skip='nb'); R.box(0, 0, T, L, .12, .05, 'rubber', '#1b1b1c', bevel=0, skip='n'); R.box(0, Y0 - .03, T + .02, L, .035, .13, 'chrome', bevel=.012); R.box(0, Y1, T - .02, L, C - Y1 + .1, .04, 'paint', CR, bevel=0, skip='nt'); R.box(0, Y1 - .01, T + .01, L, .05, .05, 'chrome', bevel=.012); R.box(0, C - .1, T + .02, L, .04, .06, 'chrome', bevel=.012)
        for i in range(0, len(xs), 2):   # between the panes
            p, r = xs[i], xs[i + 1]; w = r - p
            if w > .01: R.box((p + r) / 2, Y0, .03, w, Y1 - Y0, .06, 'out:chrome', '#c3c7c7', bevel=.004); R.box((p + r) / 2, Y0, T - .02, w, Y1 - Y0, .04, 'chrome', '#c3c7c7', bevel=0)
        for p, r in wins:
            R.glass((r, Y0, .06), (p, Y0, .06), (p, Y1, .06), (r, Y1, .06)); R.window((p, Y0, .03), (r, Y0, .03), (r, Y1, .03), (p, Y1, .03), bars=(1, 1)); [R.box(v, Y0, .05, .03, Y1 - Y0, .1, 'chrome', bevel=.004) for v in (p, r)]
        R.solid(0, 0, .07, L, Y0, .14, 0, 'metal', cover=True); R.solid(0, Y0, .07, L, Y1 - Y0, .06, 0, 'glass', kind='glass')   # (not see=True: the camera would go out of the window); R.solid(0, Y1, .07, L, 3.7 - Y1, .14, 0, 'metal')
def menupic():
    im, d = pic(220, 320, '#10343a'); d.rectangle([10, 10, 210, 310], outline='#dfe6e6', width=4); d.rectangle([18, 18, 202, 302], outline='#48b8c4', width=2); text(d, (110, 78), 'CHROME', font('BebasNeue', 58), '#f4f7f7'); text(d, (110, 132), 'DINER', font('BebasNeue', 58), '#f4f7f7'); [d.line([40, 172 + i * 8, 180, 172 + i * 8], fill='#48b8c4', width=3) for i in range(3)]; text(d, (110, 226), 'TENTH AVENUE', font('Oswald', 24), '#bfe6e6'); text(d, (110, 264), 'never closed', font('PlayfairDisplay', 24), '#bfe6e6'); return im
def pie(R, x, y, z, rad, kind=0, cut=False):   # cherry, apple or lemon meringue, in its tin, a slice gone if cut
    fill = ('#7a1420', '#c98a3c', '#f0dfae')[kind % 3]; arc = (0, 2 * PI * (.84 if cut else 1)); n = 26; R.lathe([(rad * .72, 0), (rad * .78, 0), (rad * 1.02, .036), (rad * 1.06, .036)], x, y, z, 'steel', '#b9bdbd', n)
    R.lathe([(rad * .92, .03), (rad * .5, .036), (0, .036)], x, y, z, 'plastic', fill, n, arc=arc); g = np.linspace(arc[0], arc[1], 40); R.tube([(x + rad * .96 * math.sin(t), y + .036 + .004 * math.sin(t * 24), z + rad * .96 * math.cos(t)) for t in g], rad * .085, 'plaster', '#c98f4a', n=6, caps=cut)
    if kind % 3 == 2: R.lathe([(rad * .9, .034), (rad * .8, .05), (rad * .62, .06), (rad * .45, .078), (rad * .3, .07), (0, .078)], x, y, z, 'plaster', '#f2e2bd', n, arc=arc)
    elif cut or kind % 3 == 1: R.lathe([(rad * .92, .036), (rad * .5, .046), (0, .05)], x, y, z, 'plaster', '#d29a55', n, arc=arc)
    else:
        for i in range(-2, 3):   # the lattice
            u = i * rad * .34; h = math.sqrt(max(0, (rad * .9) ** 2 - u * u)); [R.box(x + (u if q else 0), y + .036 + .003 * q, z + (0 if q else u), rad * .12 if q else 2 * h, .007, 2 * h if q else rad * .12, 'plaster', '#d29a55', bevel=0) for q in (0, 1)]
def make():
    R = Room('chromediner', at=(-809.2, 1804.65, PI / 2), props=['food', 'home'], h=C, name='The Chrome Diner'); R.hole = dict(w=1.1, h=2.4); R.inside = (np.array([-X + .12, .05, -.5]), np.array([X - .12, C - .05, ZB - .3])); R.probe = (0, 1.7, 2.0); R.prints['menu'] = (menupic(), (110, 160)); r = R.rng
    # ---- the car: front, two cut corners, two ends
    seg(R, (-CUT, 0), (-1.2, 0), [(-1.77, -.08), (.03, 1.72)]); seg(R, (1.2, 0), (CUT, 0), [(-1.72, -.03), (.08, 1.77)])
    seg(R, (CUT, 0), (X, .8), [(-.5, .5)]); seg(R, (-X, .8), (-CUT, 0), [(-.5, .5)]); seg(R, (X, .8), (X, ZB), [(-2.3, -.65), (-.55, 1.1)]); seg(R, (-X, ZB), (-X, .8), [(-1.1, .55), (.65, 2.3)])
    R.box(0, 0, ZB - .03, 2 * X, 3.7, .06, 'out:enamel', BK, bevel=0); R.wall((-X, ZB - .16), (X, ZB - .16), 'paint', CR, h=C, th=.1); R.solid(0, 0, ZB - .08, 2 * X, 3.7, .18, 0, 'metal')
    PF = [(-X, .8), (-CUT, 0), (CUT, 0), (X, .8), (X, ZB), (-X, ZB)]; R.poly(PF, 0, 'check', FLOOR); R.poly(PF, C, 'paint', '#ece6d6', up=False); R.poly(PF, 3.68, 'out:concrete', '#8d8a80'); R.solid(0, 2.95, ZB / 2, 2 * X, .75, ZB, 0, 'metal'); R.box(3.2, 3.68, 3.6, 1.3, .7, 1.1, 'out:steel', '#8f9592', bevel=.02); R.box(-2.4, 3.68, 4.2, .7, .95, .7, 'out:steel', '#8f9592', bevel=.02)
    # ---- the entrance: a small chrome box on the front, one door
    R.box(0, 2.42, -.28, 2.44, .6, .72, 'out:enamel', BK, bevel=.012); [R.box(0, y, -.65, 2.48, .035, .03, 'out:chrome', '#cfd2d2', bevel=.008) for y in (2.5, 2.92)]; R.box(0, 3.02, -.28, 2.52, .05, .8, 'out:chrome', '#cfd2d2', bevel=.014); R.box(0, 2.4, -.28, 2.3, .02, .66, 'paint', CR, bevel=0)
    R.box(0, 2.42, .05, 2.4, C - 2.42, .2, 'paint', CR, bevel=0, skip='nt'); R.box(0, 3.0, .03, 2.44, .7, .06, 'out:enamel', BK, bevel=0); R.box(0, 3.4, -.012, 2.44, .035, .035, 'out:chrome', '#cfd2d2', bevel=.008); R.box(0, 3.66, .02, 2.44, .06, .16, 'out:chrome', '#cfd2d2', bevel=.012)
    R.box(0, -.02, -.3, 2.4, .026, .72, 'rubber', '#2c2e30', bevel=0, skip='b')
    for s in (-1, 1):
        R.box(s * 1.19, 0, -.31, .05, 2.42, .68, 'chrome', '#bfc4c4', bevel=.006, surfs={'w' if s < 0 else 'e': ('out:enamel', BK)}); R.solid(s * 1.19, 0, -.31, .08, 3, .7, 0, 'metal'); a, b = (s * .54, s * 1.18) if s > 0 else (s * 1.18, s * .54); R.box((a + b) / 2, 0, -.62, b - a, .8, .06, 'out:enamel', BK, bevel=.004); R.box((a + b) / 2, .02, -.588, b - a, .78, .01, 'steel', '#b9bdbd', bevel=0); R.box((a + b) / 2, .8, -.62, b - a, .05, .08, 'chrome', bevel=.01)
        R.glass((b, .85, -.62), (a, .85, -.62), (a, 2.42, -.62), (b, 2.42, -.62)); R.box(s * .54, 0, -.62, .06, 2.42, .08, 'chrome', bevel=.008); R.solid((a + b) / 2, 0, -.62, b - a, 2.42, .07, 0, 'glass', see=True, kind='glass')
    R.window((-1.16, .1, -.68), (1.16, .1, -.68), (1.16, 2.4, -.68), (-1.16, 2.4, -.68), bars=(3, 1)); door(R, 'street', 0, -.62, PI, 1.02, 2.38, 'street', '#c9ccca', 'steel', side=1, swing=-1.5); R.solid(0, 2.42, -.3, 2.4, 1.2, .8, 0, 'metal')
    im = sign(300, 120, '#10343a', [('OPEN', 'BebasNeue', '#ffffff', .36, .5), ('all night, every night', 'Oswald', '#bfe6e6', .78, .18)]); f = R.decal(im, (1.1, 1.5, -.656), (.62, 1.5, -.656), (.62, 1.7, -.656), (1.1, 1.7, -.656), size=(200, 80), glow=.6); f.out = True
    # ---- the sign on the roof, and lamps under the edge that light the pavement
    R.box(0, 3.72, .3, 7.4, .95, .28, 'out:enamel', BK, bevel=.02); [R.box(0, y, .158, 7.42, .03, .02, 'out:chrome', '#cfd2d2', bevel=.004) for y in (3.76, 4.6)]; neon(R, 'CHROME DINER', 0, 4.19, .15, PI, .56, '#fff4e4', r=.016, off=.035, out=True, glow=8); neon(R, 'CHROME DINER', 0, 4.19, .15, PI, .56, '#c9d6d8', r=.022, off=.016, out=True, glow=0)
    R.tube([(-CUT, 3.55, -.05), (CUT, 3.55, -.05)], .014, 'out:paint', '#48d8e8', n=6, glow=7)
    for a, b in (((CUT, -.045), (X + .035, .77)), ((-CUT, -.045), (-X - .035, .77)), ((X + .05, .8), (X + .05, ZB)), ((-X - .05, .8), (-X - .05, ZB))): R.tube([(a[0], 3.55, a[1]), (b[0], 3.55, b[1])], .014, 'out:paint', '#48d8e8', n=6, glow=7)
    for x in (-3.6, 0, 3.6): p = R._p((x, 3.2, -.9)); R.signs.append([*[round(float(v), 3) for v in p], .9, .75, .95, 1.0])
    # ---- the ceiling: ribs of chrome, a tube of light in both long edges, panels down the middle
    for x in np.linspace(-X, X, 8)[1:-1]: R.box(x, C - .035, ZB / 2 - .05, .05, .035, ZB - .2, 'chrome', bevel=.01)
    for z, c in ((.24, '#48d8e8'), (4.3, '#ff7a5a')): R.box(0, C - .13, z, 9.7, .02, .12, 'chrome', bevel=.006); R.tube([(-4.8, C - .09, z), (4.8, C - .09, z)], .013, 'paint', c, n=6, glow=5, lamp='A'); R.spot((0, C - .2, z + .1), (0, 1, 0), .5, c, 88, .9, r=1.5)
    for i, x in enumerate(np.linspace(-X, X, 8)[:-1] + X / 7):
        if i % 2 == 0: R.box(x, C - .02, 2.2, 1.24, .022, .34, 'paint', '#eeeade', bevel=.004); R.lamp((x - .58, C - .022, 2.06), (x + .58, C - .022, 2.06), (x + .58, C - .022, 2.34), (x - .58, C - .022, 2.34), 8.0, '#fff1de')
    [R.lights.append({**l, 'E': l['E'] * .8, 'g': 'B'}) for l in list(R.lights) if 'E' in l and l['g'] == 'A']
    # ---- booths under the windows, two to a side
    for k, x in enumerate((-4.05, -2.05, 2.05, 4.05)):
        with R.frame(x, 0, 0, -PI / 2): booth(R, 0, .2, SEAT, back='#17474e'); caddy(R, .36, 0, PI / 2); (mug(R, .95, .753, -.18), plate(R, 1.05, .753, .14)) if k in (0, 2) else None; pie(R, .9, .757, .1, .09, k) if k == 3 else None
        pendant(R, x, C, .75, 1.0, .15, '#1f6f78', 1.3, '#ffdcae')
    # ---- the counter with its stools, and what stands on it
    zc = 3.12; L = 8.8; xc = .25; R.box(xc, .1, zc + .1, L, .88, .4, 'quilt', '#cfd3d3', bevel=.004, skip='bt', surfs={'s': ('steel', '#9a9d9b')}); R.box(xc, 0, zc + .1, L - .05, .1, .34, 'rubber', '#1a1a1a', bevel=0); R.box(xc, .98, zc, L + .06, .045, .68, 'chrome', bevel=.012); R.box(xc, .9835, zc, L + .045, .043, .665, 'laminate2', '#dcd8cc', bevel=.002, skip='b'); R.solid(xc, 0, zc + .05, L, 1.03, .6, 0, 'metal', cover=True); R.tube([(xc - L / 2 + .1, .2, zc - .3), (xc + L / 2 - .1, .2, zc - .3)], .02, 'chrome', n=8); R.box(xc, .52, zc - .11, L, .09, .02, 'leather', SEAT, bevel=.008)
    for i in range(9): stool(R, -3.85 + i * 1.02, 2.42, SEAT)
    for x in (-3.5, -1.0, 1.4, 3.6): caddy(R, x, zc + .05, PI, 1.026)
    mug(R, -2.0, 1.026, zc - .15); plate(R, -1.75, 1.026, zc - .14); mug(R, 2.3, 1.026, zc - .12); pie(R, .35, 1.03, zc + .05, .15); R.prop('strawberry_chocolate_cake', -.25, 1.026, zc + .05); R.prop('carrot_cake', 2.85, 1.026, zc + .05); till(R, 4.35, 1.026, zc + .05, 0); tips(R, 3.98, 1.026, zc + .08)
    # ---- behind it: a griddle under a hood, urns, a fridge, shelves of cups, the boards
    zb = 5.12; R.box(0, .1, zb, 2 * X - .5, .8, .62, 'paint', '#c9cdca', bevel=.004, skip='bs'); R.box(0, .0, zb + .03, 2 * X - .5, .1, .5, 'rubber', '#1a1a1a', bevel=0); R.box(0, .9, zb, 2 * X - .46, .035, .66, 'steel', bevel=.006); R.solid(0, 0, zb, 2 * X - .4, .94, .64, 0, 'metal')
    for i in range(11): x = -5.1 + i * 1.02; R.box(x, .16, zb - .315, .98, .68, .012, 'paint', SEAT, bevel=.004); R.tube([(x - .13, .74, zb - .33), (x - .13, .74, zb - .35), (x + .13, .74, zb - .35), (x + .13, .74, zb - .33)], .007, 'chrome', n=5)
    R.box(0, .93, ZB - .175, 2 * X - .4, .5, .02, 'quilt', '#cfd3d3', bevel=0); R.box(.1, .935, zb, 1.9, .07, .56, 'iron', '#33302d', bevel=.01); R.box(.1, 1.0, zb - .3, 1.95, .05, .03, 'chrome', bevel=.006); [R.lathe([(0, .0), (.055, 0), (.055, .012), (0, .014)], x, 1.006, z, 'leather', '#5a3420', 10) for x, z in ((-.5, 5.0), (-.32, 5.2), (-.15, 5.02))]; [R.lathe([(0, 0), (.08, 0), (.075, .008), (0, .01)], x, 1.006, z, 'plastic', c, 14) for x, z, c in ((.3, 5.05, '#e8c25a'), (.52, 5.2, '#e8c25a'), (.75, 5.05, '#d9a54a'))]
    P = [(-1.0, 1.95, 4.75), (1.2, 1.95, 4.75), (1.2, 2.5, 5.05), (-1.0, 2.5, 5.05)]; R.quad(P[1], P[0], P[3], P[2], 'steel', '#c3c7c7'); R.box(.1, 1.86, 5.1, 2.2, .09, .72, 'chrome', bevel=.012); R.box(.1, 2.5, 5.24, 2.2, C - 2.5, .4, 'steel', '#c3c7c7', bevel=.004); [R.box(.1 + s * 1.1, 1.95, 5.22, .01, .56, .44, 'steel', '#c3c7c7', bevel=0) for s in (-1, 1)]; R.spot((.1, 1.84, 5.0), (0, -1, 0), 1.6, '#ffd9a4', 70, .5, .06); R.spot((.1, 1.84, 5.0), (0, -1, 0), .9, '#ffd9a4', 70, .5, .06, 'B')
    for x in (-2.0, -1.5): R.lathe([(0, 0), (.17, 0), (.17, .05), (.15, .06), (.15, .5), (.13, .55), (.03, .6), (.02, .64), (0, .65)], x, .935, zb, 'chrome', None, 18); R.tube([(x, 1.03, zb - .15), (x, 1.03, zb - .21), (x, .99, zb - .21)], .012, 'chrome', n=6); R.box(x, 1.2, zb - .155, .05, .16, .012, 'plastic', '#2c170c', bevel=.002)
    with R.frame(4.75, 0, zb, PI): R.box(0, .935, 0, 1.3, .95, .6, 'paint', '#dfe1da', bevel=.012); [(R.box(s * .32, .99, .3, .6, .84, .02, 'paint', '#e6e8e1', bevel=.008), R.tube([(s * .06, 1.2, .32), (s * .06, 1.2, .36), (s * .06, 1.6, .36), (s * .06, 1.6, .32)], .01, 'chrome', n=6)) for s in (-1, 1)]
    R.box(-3.55, .935, zb, 1.5, .02, .5, 'paint', '#ece8dc', bevel=0); [pie(R, -4.1 + i * .5, .96, zb - .02, .17, i, i == 1) for i in range(3)]; [R.box(-3.55, 1.28, zb, 1.5, .014, .46, 'paint', '#ece8dc', bevel=.002)]; [pie(R, -4.05 + i * .5, 1.3, zb - .02, .17, i + 1, i == 2) for i in range(3)]; [R.box(-3.55 + s * .75, .935, zb, .02, .72, .5, 'chrome', bevel=.003) for s in (-1, 1)]; R.box(-3.55, 1.655, zb, 1.52, .02, .52, 'chrome', bevel=.003); R.glass((-2.8, .955, zb - .25), (-4.3, .955, zb - .25), (-4.3, 1.655, zb - .25), (-2.8, 1.655, zb - .25)); [R.spot((-3.55 + s * .4, y, zb - .1), (0, -1, 0), .9, '#ffe6c0', 85, .7, .06, g) for s in (-1, 1) for y in (1.64, 1.27) for g in 'AB']
    R.prop('vintage_microwave', 2.0, .935, zb + .02, PI); R.box(2.85, .935, zb, .7, .55, .42, 'steel', '#b9bcba', bevel=.02); [R.box(2.6 + i * .125, 1.28, zb - .23, .09, .1, .05, 'plastic', c, bevel=.006) for i, c in enumerate(('#8e1c1a', '#c96a1c', '#4a7a3a', '#2f5d8a', '#e4dfd0'))]; R.prop('jug_01', 3.5, .935, zb, .8); R.prop('hamburger_buns', 1.45, .935, zb - .05, .3)
    for x0, x1 in ((-2.75, -1.05), (1.35, 3.95)):
        R.box((x0 + x1) / 2, 1.62, ZB - .3, x1 - x0, .025, .26, 'steel', bevel=.003)
        for i in range(int((x1 - x0) / .13)):
            x = x0 + .1 + i * .13
            if r.random() < .15: continue
            if (i // 4) % 2: R.lathe([(.03, 0), (.036, .1), (.033, .1)], x, 1.645, ZB - .3, 'plastic', '#c4d0cc', 8)
            else: [R.lathe([(.03, 0), (.041, .02), (.041, .07), (.036, .07)], x, 1.645 + k * .055, ZB - .3, 'plastic', '#ece6d8', 9) for k in range(1 + int(r.random() * 2.4))]
    m1 = [('Pancakes', '8.00'), ('Eggs, two, any way', '6.50'), ('Eggs, two, his way', '9.00'), ('Hash & an apology', '10.25'), ('French toast', '8.75'), ('Oatmeal (why)', '4.50')]; m2 = [('Burger', '11.00'), ('Burger, regrets', '12.50'), ('Tuna melt', '10.25'), ('Grilled cheese', '7.50'), ('Chili, a dare', '8.25'), ('Soup of last night', '5.75')]; m3 = [('Cherry pie', '5.00'), ('Apple pie', '5.00'), ('Lemon pie', '5.25'), ('Milkshake', '6.50'), ('Coffee', '2.00'), ('More coffee', 'yes')]
    for t_, m_, x, w in (('ALL NIGHT', m1, -1.95, 1.65), ('ALSO ALL NIGHT', m2, 2.15, 1.65), ('PIE', m3, -3.8, 1.65)): R.box(x, 2.0, ZB - .2, w + .06, .84, .07, 'chrome', bevel=.01); wallpic(R, board(t_, m_), x, 2.42, ZB - .235, w, .78, PI, off=.004, glow=.75)
    neon(R, 'EAT', 4.6, 2.42, ZB - .16, PI, .46, '#ff4a30', off=.05, light=.8, r=.011); R.prop('wall_clock', 3.6, 2.42, ZB - .19, PI)
    # ---- the ends: a jukebox, coats, a paper left behind
    with R.frame(X - .5, 0, 1.75, -PI / 2):
        R.box(0, 0, 0, .86, .9, .56, 'walnut', '#3a2018', bevel=.02); R.box(0, .08, .285, .6, .5, .02, 'chrome', bevel=.01); [R.box(-.25 + i * .1, .1, .298, .05, .46, .012, 'iron', '#2a2422', bevel=.002) for i in range(6)]; arc = [(.43 * math.cos(t), .9 + .56 * math.sin(t)) for t in np.linspace(0, PI, 15)]
        for q, qn in zip(arc, arc[1:]): R.quad((q[0], q[1], .28), (q[0], q[1], -.28), (qn[0], qn[1], -.28), (qn[0], qn[1], .28), 'walnut', '#3a2018'); R.quad((0, .9, .27), (q[0], q[1], .27), (qn[0], qn[1], .27), (0, .9, .27), 'paint', '#5ad0d8', glow=.9, lamp='A'); R.quad((q[0], q[1], -.28), (0, .9, -.28), (0, .9, -.28), (qn[0], qn[1], -.28), 'walnut', '#3a2018')
        for rr, c in ((.40, '#ff5a38'), (.35, '#ffc04a'), (.30, '#48d8e8')): R.tube([(rr * math.cos(t), .92 + rr * 1.28 * math.sin(t), .29) for t in np.linspace(0, PI, 13)], .018, 'paint', c, n=6, glow=3, lamp='A')
        [R.tube([(s * .4, .12, .29), (s * .4, .92, .29)], .02, 'paint', '#ff5a38', n=6, glow=3, lamp='A') for s in (-1, 1)]; R.box(0, .66, .3, .62, .2, .06, 'chrome', bevel=.012, tilt=-.4); R.spot((0, 1.0, .4), (0, -.2, 1), .9, '#ffa050', 88, .9, r=.3); R.solid(0, 0, 0, .86, 1.46, .6, 0, 'wood', cover=True)
    R.prop('potted_plant_01', -X + .5, 0, 1.6, .4, solid='wood'); im = sign(300, 200, '#f3e7c6', [('NO SHOUTING', 'AlfaSlabOne', '#8e1c1a', .3, .16), ('before the coffee', 'PlayfairDisplay', '#2a2018', .62, .12)], border='#8e1c1a'); wallpic(R, im, 5.3, 1.98, ZB - .16, .42, .28, PI); camera(R, 'cam0', -5.2, 2.72, ZB - .16, PI + .5)
    for n_, x, z, q in (('outside', 0, -2.4, 0), ('door', 0, .5, 0), ('clerk', 3.9, 4.1, PI), ('counter', 3.4, 2.05, 0), ('till', 4.35, 4.15, PI), ('tips', 4.0, 2.05, 0), ('juke', X - 1.2, 1.9, PI / 2), ('seat', 1.0, 1.9, 0), ('cook', .1, 4.45, 0), ('s0', -4.05 - .1, .95, PI / 2), ('s1', 2.05 + .1, .95, -PI / 2), ('s2', 4.05 - .1, .95, PI / 2)): R.point(n_, x, 0, z, q)
    return R
