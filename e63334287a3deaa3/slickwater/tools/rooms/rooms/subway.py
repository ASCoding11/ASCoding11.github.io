"""A subway station, the one behind every way down in the streets (js/rooms/subway.js puts it under the entrance you take and hangs up that stop's name): the stairs from the sidewalk, a mezzanine with
the agent's booth and the turnstiles, an island platform between two tracks, and a train of our own. Under the mezzanine a car stands in a black tube: that is the ride, and the trains are copies of it.
Heights: platform 0, tracks LOW, mezzanine M, sidewalk TOP."""
from kit import *; from stuff import *; from grand import *
from shapely.geometry import Polygon, box as bx
from rooms.daisys import poster
PI = math.pi; LOW, M, RI, RU, N = -1.1, 3.15, .175, .29, 18; TOP = 2 * M; PX, WX, TX, HC = 4.3, 7.5, 5.75, 4.0; ZM, ZP, Z1, MW, MC = 6.6, 19.0, 69.0, 6.0, 6.05; TUN = 16.0
CRE, WHT, GRN, BAND, GRY = '#d8d3c4', '#e4e1d6', '#28463a', '#2d5f6e', '#8b8780'; CARZ, CL = 9.6, 15.0; DS = (-4.9, 0, 4.9); DW = 1.3
def fq(R, a, b, c, d, eye, *w, **k):   # a flat face whose front is the side the point eye is on
    a, b, c, d, eye = [np.asarray(v, float) for v in (a, b, c, d, eye)]
    if np.dot(np.cross(b - a, d - a), eye - (a + b + c + d) / 4) < 0: a, b, c, d = b, a, d, c
    return R.quad(a, b, c, d, *w, **k)
def flight(R, z0, y0, w):   # N steps down from height y0 at z0, going +z
    for i in range(N):
        y = y0 - (i + 1) * RI; z = z0 + i * RU; fq(R, (w, y, z), (-w, y, z), (-w, y + RI, z), (w, y + RI, z), (0, y, z + 9), 'granite', '#8a857a')
        if i < N - 1: R.poly([(-w, z), (w, z), (w, z + RU), (-w, z + RU)], y, 'granite', '#a19b8d'); R.box(0, y - .004, z + RU - .03, 2 * w - .02, .008, .05, 'paint', '#c8a43a', bevel=0, skip='b'); R.solid(0, y - .6, z + RU / 2, 2 * w, .6, RU, 0, 'stone')
    L = N * RU; [(R.tube([(s * (w - .08), y0 + .92, z0 - .5), (s * (w - .08), y0 + .92, z0 - .05), (s * (w - .08), y0 - M + .92, z0 + L - .3), (s * (w - .08), y0 - M + .92, z0 + L + .25)], .024, 'steel', '#c3c6c6', n=8), [R.tube([(s * w, y0 + .84 - q * M, z0 + q * L), (s * (w - .08), y0 + .9 - q * M, z0 + q * L)], .01, 'steel', '#c3c6c6', n=5) for q in (.1, .5, .9)]) for s in (-1, 1)]
def tilewall(R, a, b, y0, y1, band=True, **k):   # white tile, a dark foot, two lines of colour at the top
    R.wall(a, b, 'whitetiles', CRE, y=y0, h=y1 - y0, th=.2, skirt=(.3, '#3b4642'), **k)
    if not band: return
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); yaw = math.atan2(b[0] - a[0], b[1] - a[1]) + PI / 2; m = (a + b) / 2
    with R.frame(m[0], 0, m[1], yaw): R.box(0, y0 + 2.36, .006, L, .3, .012, 'subway', BAND, bevel=0); [R.box(0, y0 + y, .008, L, .05, .016, 'subway', c, bevel=0) for y, c in ((2.3, '#c9a24a'), (2.67, '#c9a24a'))]
def tube_lamp(R, x, y, z, L, E=9, yaw=0, g='A', I=3.0):   # a bare tube in a tray
    with R.frame(x, y, z, yaw): R.box(0, .02, 0, .16, .07, L, 'paint', '#d9dad6', bevel=.008); R.lamp((-.045, 0, -L / 2 + .04), (.045, 0, -L / 2 + .04), (.045, 0, L / 2 - .04), (-.045, 0, L / 2 - .04), E, '#f2f6ec', group=g); R.spot((0, -.07, 0), (0, -1, 0), I, '#f4f3e2', 172, .85, .3, group=g)
def column(R, x, z, y1):   # riveted steel under forty coats of paint
    c = GRN; R.box(x, 0, z, .32, .34, .32, 'paint', '#22392f', bevel=.012); [R.box(x + s * .125, .34, z, .022, y1 - .34, .26, 'paint', c, bevel=.004) for s in (-1, 1)]; R.box(x, .34, z, .23, y1 - .34, .02, 'paint', c, bevel=0); [R.box(x + s * .14, .5 + i * .42, z + q * .09, .01, .026, .026, 'paint', '#345a4b', bevel=.004) for s in (-1, 1) for q in (-1, 1) for i in range(int((y1 - .8) / .42))]; R.box(x, y1 - .3, z, .46, .3, .4, 'paint', c, bevel=.015); R.solid(x, 0, z, .3, y1, .3, 0, 'metal', cover=True)
def bench_(R, x, z, yaw):
    with R.frame(x, 0, z, yaw):
        [R.box(0, .42, -.17 + i * .115, 2.3, .035, .1, 'oak', '#8a5f35', bevel=.008) for i in range(4)]; [R.box(0, .58 + i * .13, -.25 - i * .02, 2.3, .1, .03, 'oak', '#8a5f35', bevel=.008, tilt=-.12) for i in range(3)]
        for i in range(5): u = -1.13 + i * .565; R.box(u, 0, -.02, .045, .42, .4, 'oak', '#6b4726', bevel=.006); R.box(u, .455, -.02, .045, .17, .4, 'oak', '#7a5230', bevel=.01); R.box(u, .42, -.26, .045, .52, .05, 'oak', '#6b4726', bevel=.006)
        R.solid(0, 0, -.05, 2.32, .9, .5, 0, 'wood', cover=True)
def bin_(R, x, z, y=0): R.lathe([(.23, 0), (.26, .05), (.26, .82), (.28, .84), (.28, .88), (.22, .88), (.2, .5), (0, .5)], x, y, z, 'paint', '#3d4a44', 18); R.solid(x, y, z, .5, .88, .5, 0, 'metal', cover=True)
def fittedwall(R, x, z, k, yaw, y=0):   # a poster in a steel frame
    picture(R, poster(k), x, y + 1.36, z, 1.18, 1.64, yaw, frame='#8d9294', mat=0, surf='steel', size=(250, 348), key=f'poster{k % 6}')
def tracks(R):
    for s in (-1, 1):
        a, b = ZP - TUN, Z1 + TUN; x0, x1 = sorted((s * PX, s * WX)); X = s * TX; R.poly([(x0, a), (x1, a), (x1, b), (x0, b)], LOW, 'concrete', '#4b4742'); R.solid(X, LOW - .3, (a + b) / 2, WX - PX, .3, b - a, 0, 'stone')
        for i in range(int((b - a) / .72)): z = a + .4 + i * .72; R.box(X, LOW, z, 2.3, .09, .22, 'oldplanks', ('#4b3b2c', '#3f3226', '#574434')[i % 3], bevel=0, skip='b')
        for q in (-.72, .72): R.box(X + q, LOW + .09, (a + b) / 2, .07, .14, b - a, 'steel', '#8f8c86', bevel=0, skip='b')
        R.box(X + s * 1.42, LOW + .32, (a + b) / 2, .24, .04, b - a, 'oldplanks', '#8a7038', bevel=0); R.box(X + s * 1.42, LOW + .16, (a + b) / 2, .07, .1, b - a, 'steel', '#8d8a84', bevel=0)
        fq(R, (s * PX, LOW, ZP), (s * PX, LOW, Z1), (s * PX, -.12, Z1), (s * PX, -.12, ZP), (s * 9, 0, 40), 'oldbrick', '#5a4a3c'); R.solid(s * (PX - .1), LOW, (ZP + Z1) / 2, .3, -LOW, Z1 - ZP, 0, 'stone')
        # the wall across the track, and the two ends: a square hole with nothing in it but a blue lamp
        A, B = ((s * WX, ZP), (s * WX, Z1)) if s < 0 else ((s * WX, Z1), (s * WX, ZP)); fq(R, (s * WX, LOW, ZP), (s * WX, LOW, Z1), (s * WX, 0, Z1), (s * WX, 0, ZP), (0, 0, 40), 'oldbrick', '#6b5a48'); tilewall(R, A, B, 0, HC)
        for z, o in ((ZP, 1), (Z1, -1)):
            e = z - o * TUN; m = (z + e) / 2; hi = 3.1; xs = (s * (PX + .08), s * (WX - .12)); I = (X, 1, m)
            [fq(R, (x, LOW, z), (x, LOW, e), (x, hi, e), (x, hi, z), I, 'concrete', '#3d3a36') for x in xs]; fq(R, (xs[0], hi, z), (xs[1], hi, z), (xs[1], hi, e), (xs[0], hi, e), I, 'concrete', '#33312e'); fq(R, (xs[0], LOW, e), (xs[1], LOW, e), (xs[1], hi, e), (xs[0], hi, e), I, 'rubber', '#020202'); R.solid(X, LOW, e - o * .1, 3, 5, .2, 0, 'stone'); [R.solid(x + q * .1, LOW, m, .2, 5, TUN, 0, 'stone') for x, q in ((xs[0], -s), (xs[1], s))]
            fq(R, (s * PX, hi, z), (s * WX, hi, z), (s * WX, HC, z), (s * PX, HC, z), (X, 3, 40), 'concrete', '#8d897f'); [fq(R, (p, LOW, z), (q, LOW, z), (q, hi, z), (p, hi, z), (X, 1, 40), 'concrete', '#8d897f') for p, q in ((s * PX, xs[0]), (xs[1], s * WX))]
            [R.box(s * (WX - .16), 1.5, z - o * (3 + 5 * i), .06, .14, .1, 'paint', '#6f9bff' if i else '#ffd9a0', glow=3, bevel=.01) for i in range(3)]
def shell(R):
    # ---- from the sidewalk down
    w = 1.25; z0 = 1.35; L = N * RU; zb = z0 + L; H = 9.0; I = (0, 7, 3)
    R.poly([(-w, .2), (w, .2), (w, z0), (-w, z0)], TOP, 'granite', '#a19b8d'); R.solid(0, TOP - .4, .7, 2 * w, .4, 1.4, 0, 'stone'); flight(R, z0, TOP, w)
    for s in (-1, 1): fq(R, (s * w, M, .2), (s * w, M, zb), (s * w, H, zb), (s * w, H, .2), I, 'whitetiles', CRE); R.solid(s * (w + .12), M, zb / 2, .24, H - M, zb, 0, 'stone'); [R.box(s * (w - .008), TOP + 1.5, (.2 + zb) / 2, .016, .12, zb - .2, 'subway', BAND, bevel=0)]
    fq(R, (-w, TOP, .2), (w, TOP, .2), (w, H, .2), (-w, H, .2), I, 'granite', '#8f8b82'); R.solid(0, TOP, .1, 2 * w, 3, .2, 0, 'stone')
    fq(R, (-w, MC, zb), (w, MC, zb), (w, H, zb), (-w, H, zb), I, 'whitetiles', CRE); fq(R, (-w, H, 4.2), (w, H, 4.2), (w, H, zb), (-w, H, zb), I, 'plaster', '#9a978e')
    for n_, c, g in (('sky.day', '#cfe2f5', 1.5), ('sky.dark', '#1a2238', .5)):
        with R.part(n_, (0, H, 2), kind='free'): fq(R, (-w, H, .2), (w, H, .2), (w, H, 4.2), (-w, H, 4.2), I, 'paint', c, glow=g)
    R.spot((0, H - .1, 2.2), (0, -1, .35), 9, '#dce9ff', 150, .8, .4, 'B'); tube_lamp(R, 0, H - .1, 5.4, 1.2, 7)
    # ---- the mezzanine
    R.poly([(-MW, zb - RU), (MW, zb - RU), (MW, ZP), (-MW, ZP)], M, 'terrazzo', '#a7a196'); R.solid(0, M - .4, (zb + ZP) / 2, 2 * MW, .4, ZP - zb + .4, 0, 'stone'); R.poly([(-MW, zb), (MW, zb), (MW, 22.6), (-MW, 22.6)], MC, 'plaster', '#c9c5b8', up=False)
    tilewall(R, (MW, ZP), (MW, zb), M, MC); tilewall(R, (-MW, zb), (-MW, ZP), M, MC); [tilewall(R, a, b, M, MC) for a, b in (((MW, zb), (w, zb)), ((-w, zb), (-MW, zb)))]; [tilewall(R, a, b, M, MC) for a, b in (((-MW, ZP), (-1.7, ZP)), ((1.7, ZP), (MW, ZP)))]
    for x in (-3.6, 3.6): [R.box(x, MC - .22, (zb + ZP) / 2, .3, .22, ZP - zb, 'paint', '#c2beb0', bevel=.01)]; [tube_lamp(R, x, MC - .3, z, 1.2, 9) for z in (8.2, 11.2, 14.4, 17.2)]
    [tube_lamp(R, 0, MC - .09, z, 1.2, 8) for z in (9.6, 15.6)]
    # ---- and down again to the platform, in a well of its own
    W2 = 1.7; flight(R, ZP, M, W2); zf = ZP + L
    for s in (-1, 1):
        I2 = (0, 3, 21)
        fq(R, (s * W2, 0, ZP), (s * W2, 0, 22.6), (s * W2, MC, 22.6), (s * W2, MC, ZP), I2, 'whitetiles', CRE); fq(R, (s * W2, 0, 22.6), (s * W2, 0, zf), (s * W2, 1.0, zf), (s * W2, 1.0 + (zf - 22.6) / RU * RI, 22.6), I2, 'whitetiles', CRE)
        o = s * (W2 + .16); O = (s * 9, 2, 21); fq(R, (o, 0, ZP), (o, 0, 22.6), (o, HC, 22.6), (o, HC, ZP), O, 'whitetiles', CRE); fq(R, (o, 0, 22.6), (o, 0, zf), (o, 1.0, zf), (o, 1.0 + (zf - 22.6) / RU * RI, 22.6), O, 'whitetiles', CRE)
        fq(R, (s * W2, 1.0, zf), (o, 1.0, zf), (o, 1.0 + (zf - 22.6) / RU * RI, 22.6), (s * W2, 1.0 + (zf - 22.6) / RU * RI, 22.6), (0, 99, 22), 'granite', '#a19b8d'); fq(R, (s * W2, 0, zf), (o, 0, zf), (o, 1.0, zf), (s * W2, 1.0, zf), (0, 0, 99), 'granite', '#a19b8d'); fq(R, (s * W2, 1.0, 22.6), (o, 1.0, 22.6), (o, HC, 22.6), (s * W2, HC, 22.6), (0, 2, 99), 'granite', '#a19b8d')
        R.solid(s * (W2 + .08), 0, (ZP + 22.6) / 2, .16, MC, 22.6 - ZP, 0, 'stone'); R.solid(s * (W2 + .08), 0, (22.6 + zf) / 2, .16, 1.9, zf - 22.6, 0, 'stone')
    fq(R, (-W2, HC, 22.6), (W2, HC, 22.6), (W2, MC, 22.6), (-W2, MC, 22.6), (0, 5, 0), 'whitetiles', CRE); R.box(0, HC - .02, 22.62, 2 * W2 + .3, .3, .06, 'paint', GRN, bevel=.01); R.solid(0, HC, 22.7, 3.6, 2, .2, 0, 'stone')
    # ---- the platform
    hole = bx(-W2, ZP - 1, W2, 22.6); R.poly([(-PX + .6, ZP), (PX - .6, ZP), (PX - .6, Z1), (-PX + .6, Z1)], 0, 'concrete', '#8e8a80'); R.solid(0, -.4, (ZP + Z1) / 2, 2 * PX, .4, Z1 - ZP, 0, 'stone')
    for s in (-1, 1): x0, x1 = sorted((s * (PX - .6), s * PX)); R.poly([(x0, ZP), (x1, ZP), (x1, Z1), (x0, Z1)], .004, 'rubber', '#d2a62a'); fq(R, (s * PX, -.12, ZP), (s * PX, -.12, Z1), (s * PX, .004, Z1), (s * PX, .004, ZP), (s * 9, 0, 40), 'granite', '#8a857a'); [R.box(s * (PX - .3), .004, ZP + .15 + i * .3, .5, .008, .05, 'rubber', '#b98f1f', bevel=0, skip='b') for i in range(int((Z1 - ZP) / .3))]
    R.poly([(-WX, ZP), (WX, ZP), (WX, Z1), (-WX, Z1)], HC, 'plaster', '#b9b5a8', up=False, cut=hole)
    [tilewall(R, a, b, 0, HC) for a, b in (((-PX, Z1), (PX, Z1)), ((PX, ZP), (W2 + .16, ZP)), ((-W2 - .16, ZP), (-PX, ZP)))]
    for i in range(10):
        z = 26.6 + i * 4.5; [column(R, s * 2.7, z, HC - .3) for s in (-1, 1)]; R.box(0, HC - .3, z, 2 * WX, .3, .26, 'paint', '#3a5a4c', bevel=.01)
        for s in (-1, 1): tube_lamp(R, s * 3.7, HC - .42, z + 2.25, 1.5, 10); (i % 2 == 0 and tube_lamp(R, 0, HC - .12, z + 2.25, 1.2, 7, PI / 2)); (i % 2 and R.spot((s * (WX - .4), HC - .3, z), (s * .3, -1, 0), 2.2, '#e8f0e4', 120, .7, .1))
    for s in (-1, 1): tube_lamp(R, s * 3.2, HC - .1, 21.4, 1.2, 8); [R.tube([(s * (WX - .12), 3.3 + .1 * j, ZP), (s * (WX - .12), 3.3 + .1 * j, Z1)], .03, 'paint', ('#4b5250', '#6b4a3a', '#4b5250')[j], n=6) for j in range(3)]
def gates(R):   # the turnstiles: steel cabinets, three arms each; bars to the walls; the booth
    z = 13.4
    with R.frame(0, M, 0):
        for i in range(5): x = -2.0 + i; R.box(x, 0, z, .26, .98, 1.1, 'steel', '#b9bdbd', bevel=.03, solid='metal'); R.box(x, .98, z, .2, .03, 1.0, 'steel', '#8d9292', bevel=.01); R.box(x, .86, z - .552, .16, .06, .012, 'paint', '#4fd07a', glow=1.2, bevel=0); R.box(x + .06, 1.01, z - .3, .05, .05, .22, 'paint', '#24313a', bevel=.006)
        for i in range(4):
            x = -1.5 + i
            with R.part(f'arm{i}', (x + .37, .86, z), kind='free'): [R.tube([(x + .37, .86, z), (x - .3, .86, z)] if k == 0 else [(x + .37, .86, z), (x + .06, .5, z + (.38 if k == 1 else -.38))], .02, 'chrome', '#d4d8d8', n=8) for k in range(3)]
        for a, b in ((-MW, -2.13), (2.13, 3.3), (4.4, MW)): bars(R, a, b, .06, 2.1, z, .12, .012, '#2f4a40', mid=(1.05,)); R.solid((a + b) / 2, 0, z, b - a, 2.2, .1, 0, 'metal')
        with R.frame(3.85, 0, z): bars(R, -.52, .52, .06, 2.0, 0, .12, .014, '#8e2a22', mid=(1.0,)); im = sign(420, 150, '#8e2a22', [('EMERGENCY EXIT', 'Oswald', '#f6efe0', .32, .3), ('alarm will sound. it is quite loud', 'Oswald', '#f6efe0', .72, .17)]); [wallpic(R, im, 0, 1.24, -.03, .9, .32, PI)]; R.solid(0, 0, 0, 1.1, 2.2, .1, 0, 'metal')
        # the agent's booth, a glass box in old bronze paint
        with R.frame(-4.3, 0, 10.2, PI / 2):
            bw, bd = 2.6, 1.9; R.box(0, 0, 0, bw, 1.0, bd, 'paint', '#4a5a54', bevel=.012); R.box(0, 1.0, bd / 2 - .02, bw + .1, .05, .26, 'steel', '#c3c6c6', bevel=.01); R.box(0, 2.3, 0, bw + .1, .3, bd + .1, 'paint', '#3a4843', bevel=.012); R.solid(0, 0, 0, bw, 2.6, bd, 0, 'metal', cover=True)
            [R.box(sx * (bw / 2 - .03), 1.0, sz * (bd / 2 - .03), .06, 1.3, .06, 'paint', '#4a5a54', bevel=0) for sx in (-1, 0, 1) for sz in (-1, 1)]; [R.glass((-bw / 2, 1.05, q), (bw / 2, 1.05, q), (bw / 2, 2.3, q), (-bw / 2, 2.3, q)) for q in (-bd / 2, bd / 2)]; [R.glass((q, 1.05, -bd / 2), (q, 1.05, bd / 2), (q, 2.3, bd / 2), (q, 2.3, -bd / 2)) for q in (-bw / 2, bw / 2)]
            im = Image.new('RGB', (900, 100), '#22302b'); text(ImageDraw.Draw(im), (450, 50), 'STATION AGENT', font('Oswald', 60), '#f4e6c0'); wallpic(R, im, 0, 2.45, bd / 2 + .055, 1.9, .21, 0, glow=.8); R.lamp((-.8, 2.28, -.3), (.8, 2.28, -.3), (.8, 2.28, .1), (-.8, 2.28, .1), 6, '#f6f2e0')
            R.box(.7, 1.0, .1, .42, .34, .3, 'plastic', '#2a2f33', bevel=.02); mug(R, -.2, 1.0, .3, '#b3402f'); im = sign(300, 200, '#f4efe0', [('Ask me', 'SpecialElite', '#2a2420', .24, .2), ('anything', 'SpecialElite', '#2a2420', .5, .2), ('but directions', 'SpecialElite', '#8e2a22', .78, .16)]); wallpic(R, im, -.75, 1.28, bd / 2 + .008, .44, .29, 0)
        # two machines that sell fares, a big map nobody can fold, a payphone's empty shell
        for k, zz in enumerate((9.2, 10.5)):
            with R.frame(MW, 0, zz, -PI / 2): R.box(0, 0, .3, .95, 1.9, .6, 'steel', '#b4b9ba', bevel=.02); R.box(0, .62, .605, .8, 1.16, .02, 'paint', ('#2b5f6e', '#8a5a1f')[k], bevel=.008); im = sign(300, 220, '#0f2a3a', [('ONE RIDE', 'Oswald', '#9fe3ff', .28, .22), ('$3', 'Oswald', '#ffd36a', .66, .4)]); wallpic(R, im, 0, 1.45, .617, .52, .38, 0, glow=1.4); R.box(.24, .82, .62, .16, .24, .02, 'steel', '#8d9292', bevel=.004); R.box(-.16, .72, .62, .34, .12, .03, 'rubber', '#15181a', bevel=.01); R.solid(0, 0, .3, .95, 1.9, .6, 0, 'metal')
        bin_(R, 5.6, 12.4); bin_(R, -5.6, 16.2)
        for x, zz, k, yw in ((-MW, 15.4, 0, PI / 2), (-MW, 17.4, 4, PI / 2), (MW, 15.2, 3, -PI / 2)): fittedwall(R, x, zz, k, yw)
    [camera(R, f'cam{i}', x, y, z, a) for i, (x, y, z, a) in enumerate(((MW - .1, M + 2.55, 7.2, -PI / 2 - .5), (-2.0, 3.4, 26.2, .4)))]
def train(R):
    hx, hz, H = CL / 2, 1.35, 2.5; ST, DK, SEAT = '#a6adb0', '#2a2d30', '#c2571f'; g = .06
    with R.frame(0, 0, CARZ), R.part('car', (0, 0, 0), kind='free'), R.frame(0, 0, 0, PI / 2):
        hl = []; e = -hx
        for d in DS + (None,):
            a = e + (.5 if e == -hx else .25); b = (d - DW / 2 - .25) if d is not None else hx - .5; n = max(1, round((b - a) / 1.5)); w = (b - a) / n; hl += [(a + i * w + .06, a + (i + 1) * w - .06, .95, 1.9, 'win') for i in range(n)]
            if d is not None: hl.append((d - DW / 2, d + DW / 2, 0, 2.02)); e = d + DW / 2
        for s in (1, -1):
            A, B = ((-hx, hz - .08), (hx, hz - .08)) if s < 0 else ((hx, -hz + .08), (-hx, -hz + .08)); hu = [((q[0] + hx) if s < 0 else (hx - q[1]), (q[1] + hx) if s < 0 else (hx - q[0])) + tuple(q[2:]) for q in hl]; Z = -s * hz; zi = -s * (hz - .08)
            R.wall(A, B, 'paint', '#d9d8cf', h=H - .28, th=.08, back=('paint', ST), holes=hu, jamb=('steel', '#8d9294'), solid=False)
            [R.glass((q[0], q[2], -s * (hz - .04)), (q[1], q[2], -s * (hz - .04)), (q[1], q[3], -s * (hz - .04)), (q[0], q[3], -s * (hz - .04))) for q in hl if len(q) > 4]
            es = [-hx] + [v for d in DS for v in (d - DW / 2, d + DW / 2)] + [hx]
            for a, b in zip(es[::2], es[1::2]):
                m, L = (a + b) / 2, b - a; [R.box(m, .12 + i * .13, Z - s * .006, L - .04, .05, .014, 'steel', '#c4c9ca', bevel=.004) for i in range(5)]; R.box(m, .8, Z - s * .006, L, .09, .01, 'paint', '#2b5f8a', bevel=0)
                R.box(m, .4, zi + s * .24, L - .1, .06, .46, 'plastic', SEAT, bevel=.02); R.box(m, .5, zi + s * .04, L - .1, .4, .05, 'plastic', SEAT, bevel=.02); R.box(m, .0, zi + s * .2, L - .16, .4, .3, 'steel', '#7d8284', bevel=0); [R.box(a + .05 + (i + 1) * (L - .1) / (round(L / .5)), .455, zi + s * .24, .02, .012, .44, 'plastic', '#8a3a12', bevel=0) for i in range(round(L / .5) - 1)]
                R.tube([(a + .06, .42, zi + s * .46), (a + .06, 2.2, zi + s * .46)], .017, 'chrome', '#d4d8d8', n=8); R.tube([(b - .06, .42, zi + s * .46), (b - .06, 2.2, zi + s * .46)], .017, 'chrome', '#d4d8d8', n=8); q = min(L - .5, 1.5)
                ad = Image.new('RGB', (520, 110), ('#e8c25a', '#2f5d4c', '#b3262c', '#1f3f5c')[int(m + 9 + s) % 4]); text(ImageDraw.Draw(ad), (260, 55), ('LAWYERS. TWO OF THEM.', 'SLEEP. ASK YOUR DOCTOR.', 'IF YOU SEE A PIGEON, SAY HELLO', 'LEARN TO TYPE BY TUESDAY')[int(m + 9 + s) % 4], font('Oswald', 32), '#fbf6ea'); wallpic(R, ad, m, 2.08, zi + s * .012, q, q * .15 + .02, 0 if s > 0 else PI, glow=.25)
            [R.box(d, 2.03, Z - s * .01, DW + .16, .1, .02, 'steel', '#8d9294', bevel=0) for d in DS]; R.box(0, -.14, -s * (hz - .02), CL, .14, .05, 'steel', '#6d6f70', bevel=0); R.tube([(-hx, 2.12, -s * .8), (hx, 2.12, -s * .8)], .015, 'chrome', '#d4d8d8', n=6)
        for d in DS[1:]: R.tube([(d - 2.45, 0, 0), (d - 2.45, H - .05, 0)], .019, 'chrome', '#d4d8d8', n=8)
        roof = [(-hz * math.cos(a), H - .28 + .36 * math.sin(a)) for a in np.linspace(0, PI, 13)]; m = SURF['paint'][0]
        for off, sg, c in ((0, 1, '#7f8587'), (-.05, -1, '#dcdbd2')):
            P = np.array([[(x, y + off, z) for x in (-hx, hx)] for z, y in roof]); Q = np.array([[(0, math.sin(a) * sg, -math.cos(a) * sg)] * 2 for a in np.linspace(0, PI, 13)])
            if (np.cross(P[0, 1] - P[0, 0], P[1, 0] - P[0, 0]) * Q[0, 0]).sum() < 0: P, Q = P[:, ::-1], Q[:, ::-1]
            R.grid(P, Q, P[..., [0, 2]] / m, 'paint', c)
        [R.lamp((x - 1.1, H - .02, z - .07), (x + 1.1, H - .02, z - .07), (x + 1.1, H - .02, z + .07), (x - 1.1, H - .02, z + .07), 5, '#f4f6ea') for x in (-6, -3.4, -.9, 1.6, 4.1, 6.4) for z in (-.42, .42)]
        R.poly([(-hx, -hz + .08), (hx, -hz + .08), (hx, hz - .08), (-hx, hz - .08)], 0, 'lino', '#5f6264'); R.box(0, -.2, 0, CL, .19, 2 * hz - .06, 'iron', DK, bevel=0)
        for s in (-1, 1):
            with R.frame(s * hx, 0, 0, PI / 2 * s):
                f_ = [(-hz, 0), (hz, 0)] + [(-a, b) for a, b in roof]; hole = bx(-.32, 1.0, .32, 1.9).union(bx(-1.12, 1.05, -.52, 1.85)).union(bx(.52, 1.05, 1.12, 1.85))
                with R.upright(0, back=True): R.poly([(-a, b) for a, b in f_][::-1], 0, 'paint', ST, cut=hole)
                with R.upright(-.06): R.poly(f_, 0, 'paint', '#d9d8cf', cut=hole)
                [R.glass((a, 1.0, -.03), (b, 1.0, -.03), (b, 1.9, -.03), (a, 1.9, -.03)) for a, b in ((-.32, .32), (-1.12, -.52), (.52, 1.12))]; [R.box(q, .02, .008, .02, 2.0, .012, 'rubber', '#141414', bevel=0) for q in (-.4, .4)]; R.box(0, .66, .008, 2 * hz - .06, .16, .012, 'paint', '#2b5f8a', bevel=0)
                for q in (-1, 1): R.box(q * .95, .32, .02, .26, .16, .05, 'steel', '#8d8f90', bevel=.01); R.box(q * .95 - .05, .35, .048, .08, .09, .012, 'paint', '#fff2d0', glow=5, bevel=.004); R.box(q * .95 + .06, .35, .048, .08, .09, .012, 'paint', '#ff3a22', glow=3, bevel=.004)
                R.box(0, -.42, .1, .3, .2, .4, 'iron', '#1d1f20', bevel=.01)
        for x in (-5, 5): R.box(x, -.8, 0, 2.5, .28, 1.9, 'iron', '#1f2122', bevel=.01); [R.tube([(x + o, -.67, s * .66), (x + o, -.67, s * .8)], .33, 'iron', '#4a4b4c', n=14) for o in (-.85, .85) for s in (-1, 1)]
        R.box(0, -.75, 0, 5.5, .5, 1.7, 'iron', '#1a1c1d', bevel=.02)
    for n_, o in (('dl', -1), ('dr', 1)):   # its doors on the +x side, one part for all the left leaves and one for the right; the other side's stay shut
        with R.frame(0, 0, CARZ), R.part(n_, (0, 0, 0), kind='free'):
            for d in DS:
                z = d + o * DW / 4; x = 1.35 - .035; R.box(x, 0, z, .035, .95, DW / 2 - .01, 'paint', '#b3b8ba', bevel=.004); R.box(x, 1.8, z, .035, .22, DW / 2 - .01, 'paint', '#b3b8ba', bevel=.004); [R.box(x, .95, z + q * (DW / 4 - .06), .035, .85, .1, 'paint', '#b3b8ba', bevel=0) for q in (-1, 1)]; R.box(x, .95, z, .012, .85, .42, 'chrome', '#26323a', bevel=0); R.box(x, 0, z - o * (DW / 4 - .01), .045, 2.02, .02, 'rubber', '#141414', bevel=0)
    with R.frame(0, 0, CARZ), R.part('shut', (0, 0, 0), kind='free'):
        for d in DS:
            for o in (-1, 1): z = d + o * DW / 4; x = -1.35 + .035; R.box(x, 0, z, .035, .95, DW / 2 - .01, 'paint', '#b3b8ba', bevel=.004); R.box(x, 1.8, z, .035, .22, DW / 2 - .01, 'paint', '#b3b8ba', bevel=.004); [R.box(x, .95, z + q * (DW / 4 - .06), .035, .85, .1, 'paint', '#b3b8ba', bevel=0) for q in (-1, 1)]; R.box(x, .95, z, .012, .85, .42, 'chrome', '#26323a', bevel=0); R.box(x, 0, z - o * (DW / 4 - .01), .045, 2.02, .02, 'rubber', '#141414', bevel=0)
    # the tube it stands in, and what goes by outside
    a, b = .4, 18.8; I = (0, 1, CARZ); [fq(R, (s * 2.2, -1.1, a), (s * 2.2, -1.1, b), (s * 2.2, 2.95, b), (s * 2.2, 2.95, a), I, 'rubber', '#0b0b0b') for s in (-1, 1)]; fq(R, (-2.2, 2.95, a), (2.2, 2.95, a), (2.2, 2.95, b), (-2.2, 2.95, b), I, 'rubber', '#0b0b0b'); R.poly([(-2.2, a), (2.2, a), (2.2, b), (-2.2, b)], -1.1, 'rubber', '#0b0b0b'); [fq(R, (-2.2, -1.1, z), (2.2, -1.1, z), (2.2, 2.95, z), (-2.2, 2.95, z), I, 'rubber', '#020202') for z in (a, b)]
    for i in range(7):   # the station's light on its outside: the copies take it with them
        for s in (-1, 1): R.spot((s * 2.1, 2.8, a + .5 + i * 2.9), (-s * .75, -.65, 0), 3.2, '#eef2e4', 170, .9, .1); R.spot((s * 2.1, .2, a + .5 + i * 2.9), (-s, 0, 0), .7, '#eef2e4', 170, .9, .1)
    R.solid(0, -.4, CARZ, 2.7, .4, CL, 0, 'metal'); [R.solid(s * 1.2, 0, CARZ, .3, 2.7, CL, 0, 'metal', see=True) for s in (-1, 1)]; [R.solid(0, 0, CARZ + s * (hx - .05), 2.7, 2.7, .2, 0, 'metal') for s in (-1, 1)]; [R.solid(s * .9, 0, CARZ + m, .5, .5, L, 0, 'plastic') for s in (-1, 1) for m, L in ((-2.45, 3.4), (2.45, 3.4), (-6.5, 1.8), (6.5, 1.8))]
    with R.part('blur', (0, 0, CARZ), kind='free'):
        for s in (-1, 1): [(R.box(s * 2.12, 1.55, a + .6 + i * 5.0, .05, .1, .7, 'paint', '#ffe2ae', glow=4, bevel=0), R.box(s * 2.1, -1.0, a + 2.6 + i * 5.0, .14, 3.9, .24, 'concrete', '#5a5650', bevel=0)) for i in range(3)]
    for i, (x, z, y) in enumerate(((-.95, 6.6, PI / 2), (.95, 7.9, -PI / 2), (-.95, 12.6, PI / 2), (.95, 12.0, -PI / 2))): R.point(f'seat{i}', x, 0, z, y, kind='sit')
    R.point('ride', .1, 0, 9.4, 0)
def make():
    R = Room('subway', at=(0, 0, 0), props=['home'], h=9.0, name='Subway'); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-WX + .05, LOW + .05, .3]), np.array([WX - .05, 8.9, Z1 - .1])); R.probe = (0, 1.9, 40.0)
    shell(R); tracks(R); gates(R); train(R)
    for z, s, k in ((26.0, -1, 0), (35.0, 1, 1), (44.0, -1, 2), (53.0, 1, 3), (62.0, -1, 4), (31.0, 1, 5), (49.0, -1, 5), (58.0, 1, 0)): fittedwall(R, s * WX, z, k, -s * PI / 2)
    bench_(R, 0, 31.0, 0); bench_(R, 0, 40.2, PI); bench_(R, 0, 49.4, 0); bench_(R, 0, 58.4, PI); [bin_(R, x, z) for x, z in ((0, 28.9), (.4, 44.5), (-.3, 62.0))]
    # what the signs hang on (their pictures are drawn in js/rooms/subway.js, with the stop's own name)
    for x, y, z, w, h, top in [(s * 3.45, 2.85, z, .8, .1, HC) for s in (-1, 1) for z in (30.5, 46.0, 61.6)] + [(0, 5.71, 19.0, 1.1, .3, MC), (0, 5.86, 6.72, 1.1, .1, MC), (0, 3.7, 22.65, 1.5, .14, HC)]: R.box(x, y - h - .015, z, 2 * w + .03, 2 * h + .03, .03, 'steel', '#2a2d30', bevel=0); [R.tube([(x + s * w * .8, y + h, z), (x + s * w * .8, top, z)], .012, 'steel', '#8d9294', n=6) for s in (-1, 1)]
    for n, x, y, z, a in (('up', 0, TOP, .95, 0), ('front', 0, TOP, 1.0, 0), ('mezz', 0, M, 8.4, 0), ('gate', 0, M, 12.3, 0), ('gatein', 0, M, 14.7, PI), ('booth', -2.9, M, 10.2, -PI / 2), ('agent', -4.45, M, 10.2, PI / 2), ('platform', 0, 0, 25.4, 0), ('left', -3.5, 0, 43.8, -PI / 2), ('right', 3.5, 0, 43.8, PI / 2), ('end', 0, 0, 67, PI), ('w0', 1.3, 0, 33.6, 1.0), ('w1', -1.5, 0, 38.3, -1.2), ('w2', 1.6, 0, 47.2, 1.4), ('w3', -1.2, 0, 54.8, -2), ('w4', 3.3, M, 16.4, 2.6), ('s0', .55, 0, 31.05, 0), ('s1', -.5, 0, 49.45, 0)): R.point(n, x, y, z, a)
    return R
