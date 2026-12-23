"""Pike's on 47th Street: a long shop of glass cases, a private room, a vault, and over them the workshop, which has its own door and stairs beside the
shop, as they all do in that street. Ways in: the shop door, the big window, the upstairs door (its back door to the shop, or down through the boards)."""
from kit import *; from stuff import *; from gems import *
PI = math.pi; W0 = 3.2; H = 5.45; C = 4.2; UP = 3.0; TOP = 5.4; ZS = 12.0; ZB = 21.0; P0, P1 = 3.5, 5.7; WD = '#5a3420'; CRM = '#e6dcc4'; GRN = '#17382c'; BRICK = '#cfcabb'
def make():
    R = Room('jewel', at=(475.935, -156.55, 0), props=['garage', 'home', 'food'], h=C, name="Pike's"); r = R.rng
    R.hole = dict(w=6.55, h=H); R.side(4.605, 0, 0, 2.4, H); R.inside = (np.array([-W0 + .05, .05, .35]), np.array([P1 - .05, TOP - .05, ZB - .05])); R.probe = (.2, 1.6, 5.0)
    win = (-2.95, .75); dr = (1.45, 2.75); wy = (.62, 3.0); ob = ('out:granite', '#26272a'); sd = (4.05, 5.15); jam = ('brass', None)
    # ---- the front: black granite and brass
    R.wall((W0, .3), (-W0, .3), 'paint', CRM, th=.3, back=ob, jamb=jam, holes=[(W0 - dr[1], W0 - dr[0], 0, 3.0), (W0 - win[1], W0 - win[0], *wy, 'open')], dado=None); xd = sum(dr) / 2
    R.wall((P1 + .1, .3), (P0 - .1, .3), 'paintbrick', BRICK, th=.3, h=TOP, back=ob, jamb=('steel', None), holes=[(P1 + .1 - sd[1], P1 + .1 - sd[0], 0, 2.25)])
    def slab(x0, x1, y0, y1, s='out:granite', t='#26272a', z=-.02, d=.05, b=.006): R.box((x0 + x1) / 2, y0, z, x1 - x0 - .006, y1 - y0 - .006, d, s, t, bevel=b)
    for q in ((-3.27, win[0]), (win[1], dr[0]), (dr[1], 3.27)): slab(*q, .0, 1.5); slab(*q, 1.5, 3.05)
    slab(*win, 0, wy[0]); slab(-3.27, 3.27, 3.05, 3.3); slab(-3.27, 3.27, 4.3, 5.42)
    for a, b, c, d in ((win[0], win[1], *wy), (dr[0], dr[1], 0, 3.0)):   # brass round both
        for x in (a + .02, b - .02): R.box(x, c, -.03, .045, d - c, .1, 'out:brass', bevel=.006)
        R.box((a + b) / 2, d - .03, -.03, b - a, .045, .1, 'out:brass', bevel=.006)
    R.box(sum(win) / 2, wy[0] - .02, -.05, win[1] - win[0] + .1, .04, .16, 'out:brass', bevel=.008)
    R.box(0, 3.3, -.06, 6.54, 1.0, .14, 'out:enamel', '#0f1f1a', bevel=.01); [R.box(0, y, -.135, 6.54, .03, .02, 'out:brass', bevel=.003) for y in (3.3, 4.27)]
    def lettering(im, xc, yc, w, h, z=-.133): f = R.decal(im, (xc + w / 2, yc - h / 2, z), (xc - w / 2, yc - h / 2, z), (xc - w / 2, yc + h / 2, z), (xc + w / 2, yc + h / 2, z), size=(int(w * 110), int(h * 110))); f.out = True
    G_ = '#e9b953'; DK = '#0f1f1a'; lettering(sign(1000, 190, DK, [("PIKE'S", 'PlayfairDisplay', G_, .5, .95)]), .0, 3.86, 3.0, .57); lettering(sign(900, 80, DK, [('DIAMONDS  ·  WATCHES  ·  SINCERITY SINCE 1951', 'Oswald', G_, .5, .8)]), 0, 3.44, 3.9, .19)
    for x in (-2.35, 2.35): lettering(sign(260, 260, DK, [('47', 'Limelight', G_, .48, .7)]), x, 3.79, .75, .75)
    for x in (-2.6, -.87, .87, 2.6): signlamp(R, x, 4.62, z=-.05, out=.55, col='#1c1d1c', E=.75, light='#ffe0b0')
    neon(R, 'DIAMONDS', -1.1, 2.62, .24, PI, .2, '#7fe3ff', off=0, light=0); neon(R, 'OPEN', .15, 2.2, .24, PI, .12, '#ff5a3a', off=0, light=0)
    # the upstairs door: a plain steel one, a board of names, bells
    for q in ((3.41, sd[0]), (sd[1], 5.8)): slab(*q, 0, 3.05, 'out:brickwall', '#8a5a48', b=.004)
    slab(*sd, 2.25, 3.05, 'out:brickwall', '#8a5a48'); slab(3.41, 5.8, 3.05, H - .02, 'out:brickwall', '#8a5a48'); R.box(4.6, 3.05, -.06, 2.38, .14, .18, 'out:concrete', '#b9b4a8', bevel=.01); door(R, 'upstairs', sum(sd) / 2, .15, PI, 1.06, 2.2, 'steel', '#5a3b32', side=1, swing=-1.5); R.box(sum(sd) / 2, -.02, .15, 1.1, .028, .32, 'steel', bevel=.004)
    lettering(sign(420, 150, '#efe9d8', [('UPSTAIRS', 'AlfaSlabOne', '#8e1c1a', .3, .42), ('REPAIRS · WE BUY GOLD', 'Oswald', '#222222', .74, .3)], '#8e1c1a'), 4.6, 2.65, 1.5, .52, -.05)
    im = sign(200, 300, '#d9d4c6', [('47½', 'AlfaSlabOne', '#222', .12, .15), ('4  M. LASK, SETTER', 'CourierPrime', '#222', .32, .075), ('3  ROSE & ROSE', 'CourierPrime', '#222', .45, .075), ('2  WORKSHOP', 'CourierPrime', '#222', .58, .075), ('1  BAKERY (KNOCK)', 'CourierPrime', '#222', .71, .075), ('NO SOLICITING', 'Oswald', '#8e1c1a', .88, .09)]); lettering(im, 5.47, 1.5, .34, .5, -.05); [R.cyl(5.26, 1.36 + i * .07, -.05, .012, .01, 'out:brass', n=8) for i in range(4)]
    signlamp(R, 4.6, 3.35, z=-.05, out=.4, E=.5)
    # ---- the window: steps of velvet, and glass that holds until a truck comes
    with R.part('window', (sum(win) / 2, wy[0], .14), kind='break', what='glass'): R.glass((win[1], wy[0], .14), (win[0], wy[0], .14), (win[0], wy[1], .14), (win[1], wy[1], .14)); R.solid(sum(win) / 2, wy[0], .14, win[1] - win[0], wy[1] - wy[0], .06, 0, 'glass', see=True)
    R.window((win[0], wy[0], .02), (win[1], wy[0], .02), (win[1], wy[1], .02), (win[0], wy[1], .02)); wx, ww = sum(win) / 2, win[1] - win[0]; rw = np.random.default_rng(5)
    R.box(wx, 0, .72, ww + .1, .62, .84, 'walnut', WD, bevel=.006, solid='wood', cover=True)
    for i, (y, z, d) in enumerate(((.62, .5, .36), (.76, .78, .24), (.92, .98, .18))):
        R.box(wx, .62, z, ww - .06, y - .62 + .02, d, 'velvet', ('#2a0f1a', '#331320', '#3c1626')[i], bevel=.01)
        n = (0, 9, 7)[i]; [bust(R, wx + (j - (n - 1) / 2) * ww * .92 / n, y + .02, z, PI + (rw.random() - .5) * .2, rw, (1.05, 1.0, 1.25)[i], (CREAMV, GREEN)[j % 2]) for j in range(n)]
    for j in range(6): (tray(R, wx + (j - 2.5) * .6, .641, .48, PI, .46, .24, rw, (CREAMV, GREEN)[j % 2]) if j % 3 != 2 else [watch(R, wx + (j - 2.5) * .6 + s * .11, .641, .48, PI, GOLD, None) for s in (-1, 0, 1)])
    R.lamp((win[0] + .1, 3.05, .36), (win[1] - .1, 3.05, .36), (win[1] - .1, 3.05, .44), (win[0] + .1, 3.05, .44), 12, '#fff0d6')
    door(R, 'street', xd, .15, PI, dr[1] - dr[0] - .06, 2.35, 'street', '#caa25a', 'brass', side=1, swing=-1.5); R.box(xd, 2.35, .15, 1.26, .05, .1, 'brass', bevel=.004); R.glass((dr[1], 2.4, .15), (dr[0], 2.4, .15), (dr[0], 3.0, .15), (dr[1], 3.0, .15)); R.window((dr[0], .1, .02), (dr[1], .1, .02), (dr[1], 3.0, .02), (dr[0], 3.0, .02)); R.box(xd, -.02, .15, 1.28, .028, .32, 'brass', bevel=.004)
    f = R.decal(sign(300, 120, '#101513', [("PIKE'S", 'PlayfairDisplay', G_, .36, .55), ('PLEASE RING. PLEASE.', 'Oswald', G_, .8, .22)]), (xd + .22, 2.55, .143), (xd - .22, 2.55, .143), (xd - .22, 2.73, .143), (xd + .22, 2.73, .143), size=(110, 44)); f.out = True
    # ---- the shop
    dd = (.95, 'walnut', WD, '#7a4a2c'); cr = (.16, '#d9c48e'); sk = (.12, '#3a2216'); wl = dict(dado=dd, crown=cr, skirt=sk)
    R.wall((-W0, .3), (-W0, ZS), 'paint', '#4f6b5c', **wl); R.wall((W0, ZS), (W0, .3), 'paint', '#4f6b5c', th=.3, back=('paintbrick', BRICK), **wl)
    pv = (.0, 1.0); hl = (1.75, 2.75); R.wall((-W0, ZS), (W0, ZS), 'paint', '#4f6b5c', th=.15, back=None, holes=[(W0 + pv[0], W0 + pv[1], 0, 2.2), (W0 + hl[0], W0 + hl[1], 0, 2.15)], jamb=('walnut', WD), **wl)
    R.poly([(-W0, .02), (W0, .02), (W0, ZS + .15), (-W0, ZS + .15)], 0, 'marble', '#d8d2c4', holes=[(-1.35, 2.2, 1.95, 10.8)]); R.poly([(-1.35, 2.2), (1.95, 2.2), (1.95, 10.8), (-1.35, 10.8)], .0, 'carpet', '#472a2b')
    for a, b in (((-1.35, 2.2), (1.95, 2.2)), ((1.95, 2.2), (1.95, 10.8)), ((1.95, 10.8), (-1.35, 10.8)), ((-1.35, 10.8), (-1.35, 2.2))): R.tube([(a[0], .002, a[1]), (b[0], .002, b[1])], .008, 'brass', n=5)
    R.poly([(-W0, .3), (W0, .3), (W0, ZS), (-W0, ZS)], C, 'paint', '#efe8d6', up=False)
    for z in (3.4, 6.4, 9.4):   # a coffered ceiling: beams, and a ring of light in each bay
        R.box(0, C - .16, z + 1.5, 2 * W0, .16, .22, 'paint', '#e6dcc4', bevel=.01) if z < 9 else None
        with R.frame(.3, C - .62, z): R.tube([(.62 * math.cos(t), 0, .62 * math.sin(t)) for t in [2 * PI * i / 28 for i in range(29)]], .022, 'brass', n=8, caps=False); R.tube([(.62 * math.cos(t), -.03, .62 * math.sin(t)) for t in [2 * PI * i / 28 for i in range(29)]], .016, 'paint', '#ffe9c8', n=6, caps=False, glow=6, lamp='A'); [R.tube([(.62 * math.cos(t), .02, .62 * math.sin(t)), (0, .62, 0)], .003, 'brass', n=4) for t in (0, PI / 2, PI, PI * 1.5)]
        for t in range(6): R.spot((.3 + .62 * math.cos(t * PI / 3), C - .67, z + .62 * math.sin(t * PI / 3)), (0, -1, 0), .85, '#ffe6c2', 86, .6, .06)
        [downlight(R, x, C, z + dz, 1.5, '#fff0d8', angle=38) for x in (-2.05, 2.65) for dz in (-.8, .8)]
    downlight(R, xd, C, 1.2, 1.2); [downlight(R, x, C, 1.35, .25, '#ffdca8', 'B') for x in (-1, 2)]
    k1 = 2.92; showcase(R, -2.05, 3.05, PI / 2, 2.3, 'rbw', 11); showcase(R, -2.05, 5.55, PI / 2, 2.6, 'brrgbr', 12, 'case.c'); showcase(R, -2.05, 8.05, PI / 2, 2.3, 'wrb', 13); showcase(R, -2.05, 10.35, PI / 2, 2.2, 'rbr', 14)
    showcase(R, k1, 2.75, -PI / 2, 1.9, 'brw', 15, 'case.a'); showcase(R, k1, 4.95, -PI / 2, 2.4, 'wrbr', 16); showcase(R, k1, 7.35, -PI / 2, 2.3, 'rbrg', 17, 'case.d'); showcase(R, k1, 9.75, -PI / 2, 2.4, 'rwbr', 18)
    for i, (z, n) in enumerate(((4.6, 'case.b'), (8.7, 'case.e'))): showcase(R, .3, z, PI, 1.35, 'brb' if i else 'rbr', 21 + i, n, d=.85, deck=.6); R.box(.3, 1.022, z, .5, .012, .3, 'leather', '#1d3a30', yaw=.1, bevel=.003)
    for i, z in enumerate((3.05, 5.55, 8.05, 10.35)): vitrine(R, -W0, z, PI / 2, 2.0, 31 + i)
    for i, z in enumerate((3.4, 6.1, 8.9)): im = pictures(i); picture(R, im, W0, 2.05, z, 1.25, .85, -PI / 2, frame='#8a6a2c', surf='brass', size=(210, 143), key=f'pic{i}')
    R.prop('CashRegister_01', -2.05, 1.03, 2.2, PI / 2, s=.6); R.box(-2.03, 1.024, 5.0, .34, .008, .3, 'velvet', '#1d2b45', bevel=.002); desk_lamp(R, -2.13, 1.03, 6.5, 1.3); mirror(R, -2.0, 1.026, 4.6, PI / 2 + .3)
    [stool(R, x, z, '#1d3a30', .72) for x, z in ((-1.35, 7.35), (-1.3, 8.35), (-1.33, 9.2))]
    R.prop('potted_plant_01', 2.85, 0, 11.45, .6, s=1.0); R.prop('ArmChair_01', 1.2, 0, 1.35 + .1, -2.2, s=.0001) if False else None
    camera(R, 'cam0', -W0, 3.3, 11.2, PI / 2 + .75); camera(R, 'cam1', W0, 3.3, 1.3, -PI / 2 + .7); exitsign(R, xd, 3.35, .3, 0)
    im, d = pic(300, 300, '#f2ead6'); d.ellipse([8, 8, 292, 292], outline='#6a4a20', width=9); [d.line([150 + 128 * math.sin(k * PI / 6), 150 - 128 * math.cos(k * PI / 6), 150 + 108 * math.sin(k * PI / 6), 150 - 108 * math.cos(k * PI / 6)], fill='#222', width=7) for k in range(12)]; d.line([150, 150, 150 + 66, 150 - 34], fill='#222', width=11); d.line([150, 150, 150 - 24, 150 - 100], fill='#222', width=7); text(d, (150, 205), "PIKE'S", font('PlayfairDisplay', 28), '#6a4a20')
    R.tube([(1.37, 3.15, ZS), (1.37, 3.15, ZS - .06)], .37, 'brass', n=28); wallpic(R, im, 1.37, 3.15, ZS - .062, .64, .64, PI, size=(130, 130))
    lab = lambda s, w=260: sign(w, 60, '#2c1a10', [(s, 'PlayfairDisplay', G_, .5, .7)]); wallpic(R, lab('Private'), .5, 2.36, ZS, .5, .12, PI, size=(120, 28)); im = sign(260, 60, '#ffffff', [('STAFF ONLY', 'Oswald', '#8e1c1a', .5, .7)], '#8e1c1a'); wallpic(R, im, 2.25, 2.3, ZS, .4, .1, PI, size=(110, 28))
    door(R, 'private', .5, ZS + .075, 0, .96, 2.16, 'panel', WD, 'walnut', side=1, swing=1.5); door(R, 'staff', 2.25, ZS + .075, 0, .96, 2.12, 'panel', WD, 'walnut', side=-1, swing=1.5)
    # ---- the private room
    V = 16.6; vx = 1.35; z0 = ZS + .15; hb = 2.8; pw = ('paper', '#6d3a37'); kw = dict(h=hb, dado=(1.05, 'walnut', WD, '#7a4a2c'), skirt=(.12, '#2a1810'), crown=(.12, '#d9c48e'))
    R.wall((-W0, z0), (-W0, V), *pw, **kw); R.wall((-W0, V), (vx, V), *pw, th=.4, holes=[(W0 - 1.75, W0 - .55, 0, 2.15)], back=('steel', '#8f9596'), jamb=('steel', None), **kw); R.wall((vx, V + .4), (vx, z0), *pw, th=.15, back=('paintbrick', BRICK), h=hb); R.wall((vx, z0), (-W0, z0), *pw, solid=None, th=.001, holes=[(vx - pv[1], vx - pv[0], 0, 2.2, 'nojamb')], **kw)
    R.poly([(-W0, z0), (vx, z0), (vx, V), (-W0, V)], 0, 'herring', '#9a6a40'); R.box(-1.0, .0, 14.3, 2.9, .012, 2.5, 'rug', '#5a1f2a', bevel=.004); [R.box(-1.0, .004, 14.3, 2.9 - q, .0095 + q * .012, 2.5 - q, 'rug', c, bevel=0) for q, c in ((.22, '#b9995e'), (.34, '#4a2026'))]
    hx, hz, hs = -1.0, 14.3, .5   # the boards: right over the table
    ceil = lambda x0, x1, za, zb, y, s, t: R.poly([(x0, za), (x1, za), (x1, zb), (x0, zb)], y, s, t, up=False, holes=[(hx - hs, hz - hs, hx + hs, hz + hs)])
    ceil(-W0, vx, z0, V, hb, 'plaster', '#e8dcc0'); table(R, hx, hz, 0, 1.5, .85, .76, 'walnut', '#6a4028', 'walnut', '#4a2a1a'); R.box(hx, .761, hz, .9, .006, .5, 'leather', '#1d3a30', bevel=.002); desk_lamp(R, hx + .55, .765, hz - .2, 1.7); tray(R, hx - .1, .768, hz + .05, .1, .36, .22, r)
    R.prop('ArmChair_01', hx - .1, 0, hz - 1.0, .15, s=.92); R.prop('ArmChair_01', hx - .1, 0, hz + 1.0, PI - .1, s=.92); [downlight(R, x, hb, z, 2.0, '#ffe2bb', angle=68) for x in (-2.4, -.9, .7) for z in (12.95, 15.7)]; downlight(R, hx + .85, hb, hz, 1.3, '#ffe2b4')
    showcase(R, -2.88, 14.3, PI / 2, 2.2, 'bgb', 41, 'case.f', d=.58); showcase(R, 1.02, 14.7, -PI / 2, 1.9, 'brb', 42, 'case.g', d=.56); picture(R, pictures(3), -W0, 1.9, 14.3, 1.5, .9, PI / 2, frame='#8a6a2c', surf='brass', size=(250, 150), key='pic3')
    # ---- the vault: a round-cornered steel door with a wheel, boxes from floor to ceiling
    vd = -1.75 + 0; vc = (-1.75 - .55) / 2 - 0; vc = -1.15; vz = V + .2; S_ = '#9aa1a3'
    with R.part('safe', (vc - .6, 0, V - .02), kind='door', w=1.2, h=2.15, side=-1, swing=-1.85, auto=False, lock=True, mat='metal'):
        R.box(vc, .02, V - .02, 1.3, 2.2, .1, 'paint', '#8d989b', bevel=.02); [R.box(vc + a, b, V - .075, c_, d_, .02, 'steel', '#c9cfcf', bevel=.004) for a, b, c_, d_ in ((0, .1, 1.1, .05), (0, 2.05, 1.1, .05), (-.53, .1, .05, 2.0), (.53, .1, .05, 2.0))]; wallpic(R, sign(240, 60, '#1c2224', [('HOLLIS & SONS  No. 3', 'Oswald', '#d9b45a', .5, .55)]), vc, 1.86, V - .07, .34, .085, PI, off=.003, size=(120, 30)); R.box(vc, .1, V + .08, 1.1, 2.0, .16, 'paint', '#6f7a7d', bevel=.01); [R.tube([(vc + s * .5, y, V + .1), (vc + s * .62, y, V + .1)], .03, 'chrome', n=10) for s in (1,) for y in (.4, .8, 1.2, 1.6)]
        with R.frame(vc + .12, 1.12, V - .1, PI): R.tube([(.2 * math.cos(t), .2 * math.sin(t), .07) for t in [2 * PI * i / 20 for i in range(21)]], .014, 'chrome', n=6, caps=False); R.tube([(0, 0, 0), (0, 0, .09)], .04, 'chrome', n=12); [R.tube([(.2 * math.cos(t), .2 * math.sin(t), .07), (-.2 * math.cos(t), -.2 * math.sin(t), .07)], .01, 'chrome', n=5) for t in (.3, 1.35, 2.4)]
        for s in (.3, 1.9): R.box(vc - .57, s, V - .09, .1, .16, .06, 'steel', '#7e8587', bevel=.01)
    with R.part('dial', (vc + .12, 1.55, V - .075), kind='dial'):
        im, d = pic(200, 200, '#16181a'); d.ellipse([4, 4, 196, 196], fill='#e9e6dc'); d.ellipse([52, 52, 148, 148], fill='#26292b')
        for k in range(50): a = k * 2 * PI / 50; q = 92; p = 78 if k % 5 == 0 else 85; d.line([100 + q * math.sin(a), 100 - q * math.cos(a), 100 + p * math.sin(a), 100 - p * math.cos(a)], fill='#111111', width=3)
        R.tube([(vc + .12, 1.55, V - .07), (vc + .12, 1.55, V - .1)], .085, 'chrome', n=20); R.decal(im, (vc + .195, 1.475, V - .102), (vc + .045, 1.475, V - .102), (vc + .045, 1.625, V - .102), (vc + .195, 1.625, V - .102), size=(100, 100))
    zv = V + .4; q_ = ('paint', '#a9b1b2'); kv = dict(h=2.55); R.wall((-W0, zv), (-W0, ZB), *q_, **kv); R.wall((-W0, ZB), (.7, ZB), *q_, **kv); R.wall((.7, ZB), (.7, zv), *q_, th=.4, **kv); R.poly([(-W0, zv - .4), (.7, zv - .4), (.7, ZB), (-W0, ZB)], 0, 'greytiles', '#b8b4a8'); R.poly([(-W0, zv), (.7, zv), (.7, ZB), (-W0, ZB)], 2.55, 'paint', '#c4c9c8', up=False)
    boxes(R, -W0, 18.95, PI / 2, 3.6, 2.2, 51); boxes(R, .7, 18.95, -PI / 2, 3.6, 2.2, 52); showcase(R, -1.25, 20.35, PI, 1.9, 'bgbg', 43, 'case.h', d=.6); strip(R, -1.25, 2.55, 18.2, 0, 1.2, 9, '#e8f2f6'); strip(R, -1.25, 2.55, 20.0, 0, 1.2, 9, '#e8f2f6')
    with R.part('cash', (-1.25, 0, 18.4), kind='loot'): table(R, -1.25, 18.4, 0, .9, .5, .8, 'steel', None, 'steel', '#8a9090') if False else None; [R.box(-1.45 + (i % 4) * .13, .8 + (i // 4) * .028, 18.4 + (i % 2) * .02, .11, .026, .2, 'paper', '#7d9a78', yaw=.04 * i, bevel=.002) for i in range(12)]
    table(R, -1.25, 18.4, 0, 1.1, .55, .8, 'laminate2', '#8f9a9a', 'paint', '#4a5254')
    # ---- the back hall: lockers, the sink, the alarm behind the fern
    hw = ('paintbrick', BRICK); hx0 = vx + .15; R.wall((hx0, z0), (hx0, ZB), *hw, h=hb, solid=None, th=.001); R.wall((hx0, ZB), (W0, ZB), *hw, h=hb); bk = (13.0, 14.0); R.wall((W0, ZB), (W0, ZS), *hw, h=hb, th=.3, back=hw, jamb=('paint', '#4d5a50'), holes=[(ZB - bk[1], ZB - bk[0], 0, 2.15)]); R.wall((W0, z0), (hx0, z0), *hw, h=hb, solid=None, th=.001, holes=[(W0 - hl[1], W0 - hl[0], 0, 2.15, 'nojamb')])
    R.poly([(hx0, z0), (W0, z0), (W0, ZB), (hx0, ZB)], 0, 'oldtiles', '#8b8a78'); R.poly([(hx0, z0), (W0, z0), (W0, ZB), (hx0, ZB)], hb, 'plaster', '#b9b6aa', up=False); strip(R, 2.35, hb, 13.6, PI / 2, 1.2, 6); strip(R, 2.35, hb, 18.2, PI / 2, 1.2, 6); lockers(R, W0, 16.4, -PI / 2, 5); R.prop('metal_office_desk', 2.3, 0, 20.55, PI, solid=None); R.solid(2.3, 0, 20.6, 1.5, .76, .7, 0, 'metal', cover=True); R.prop('television_02', 2.6, .76, 20.6, PI - .2, s=.8); [cardbox(R, 1.75, i * .34, 17.8 + (i % 2) * .04, .42, .33, .5, .06 * i) for i in range(3)]; R.solid(1.75, 0, 17.8, .45, 1.0, .5, 0, 'wood', cover=True)
    door(R, 'back', W0 + .15, 13.5, PI / 2, .96, 2.12, 'steel', '#4d5a50', side=1, swing=1.5); frame(R, W0 + .15, 13.5, PI / 2, .98, 2.14, .3, '#4d5a50')
    R.prop('power_box_01', 2.98 + .22, 1.35, 11.0, -PI / 2, foot=False)
    # ---- next door: the hall and the stairs up
    R.wall((P1, 13.9), (P1, .3), *hw, h=TOP, solid='plaster', th=.1); R.wall((P0, .3), (P0, ZS), *hw, h=TOP, solid=None, th=.001); R.wall((P0, ZS), (P0, 14.4), *hw, h=2.85, solid=None, th=.001, holes=[(bk[0] - ZS, bk[1] - ZS, 0, 2.15, 'nojamb')]); R.wall((P0, 14.4), (P1, 14.4), *hw, h=2.85)
    R.poly([(P0, .02), (P1, .02), (P1, 14.4), (P0, 14.4)], 0, 'oldtiles', '#8b8a78'); n = 17; ru, ri = .285, UP / 17; s0 = 3.1; sx, sw = 5.17, 1.06
    for i in range(n):
        z = s0 + i * ru; R.box(sx, (i + 1) * ri - .04, z + ru / 2 - .01, sw, .04, ru + .03, 'oldplanks', '#7a5a3c', bevel=.004); R.box(sx, i * ri, z + .012, sw, ri - .04, .02, 'paint', '#6d2a24', bevel=0); R.solid(sx, max(0, (i + 1) * ri - .6), z + ru / 2, sw, min((i + 1) * ri, .6), ru, 0, 'wood')
    L = n * ru; g = lambda t: (UP * t, s0 + L * t); xs = sx - sw / 2 - .02
    R.quad((xs, 0, s0), (xs, 0, s0 + L), (xs, UP, s0 + L), (xs, .0001, s0), 'paint', '#5a2620', two=True) if False else None
    for i in range(n): R.box(xs, 0, s0 + (i + .5) * ru, .03, (i + 1) * ri + .02, ru, 'paint', '#5a2620', bevel=0); R.box(xs, (i + 1) * ri, s0 + (i + .5) * ru, .025, .88, .025, 'paint', '#5a2620', bevel=0)
    R.tube([(xs, .95, s0 + .05), (xs, UP + .95, s0 + L)], .028, 'walnut', WD, n=8); R.solid(xs, 0, s0 + L / 2, .06, UP - .2, L, 0, 'wood')
    e = s0 + L; [R.box(P0 + .08 + i * .15, UP, e - .02, .025, .88, .025, 'paint', '#5a2620', bevel=0) for i in range(8)]; R.tube([(P0, UP + .92, e - .02), (xs, UP + .92, e - .02)], .028, 'walnut', WD, n=8); R.solid((P0 + xs) / 2, UP, e - .02, xs - P0, 1.0, .06, 0, 'wood', see=True)
    R.box((P0 + xs) / 2, UP - .16, e + .02, xs - P0, .16, .06, 'paint', '#5a2620', bevel=.004)
    # what the upper floor stands on: slabs round the hole
    def slabs(x0, x1, za, zb): R.solid((x0 + x1) / 2, UP - .15, (za + zb) / 2, x1 - x0, .15, zb - za, 0, 'wood')
    slabs(P0, P1, e, ZS); slabs(-W0, hx - hs, ZS, ZB); slabs(hx + hs, P1, ZS, ZB); slabs(hx - hs, hx + hs, ZS, hz - hs); slabs(hx - hs, hx + hs, hz + hs, ZB)
    R.poly([(P0, e), (P1, e), (P1, ZS + .1), (P0, ZS + .1)], UP, 'oldplanks', '#6d5a46'); R.poly([(P0, e), (P1, e), (P1, 14.4), (P0, 14.4)], 2.85, 'plaster', '#b9b6aa', up=False); R.poly([(P0, .3), (P1, .3), (P1, ZS), (P0, ZS)], TOP, 'plaster', '#b9b6aa', up=False)
    pendant(R, 4.05, TOP, 2.2, 1.6, .17, E=1.2); pendant(R, 4.1, TOP, 6.0, 1.4, .17, E=1.2); pendant(R, 4.6, TOP, 9.9, .7, .17, E=1.2); strip(R, 4.1, 2.85, 11.4, PI / 2, 1.2, 5); R.prop('metal_trash_can', 3.9, 0, 1.2, .4); [cardbox(R, 3.8, 0, 12 + i * .55, .4, .3 + .08 * i, .45, .1 * i) for i in range(1)]
    # ---- the workshop
    with R.frame(0, UP, 0):
        hu = TOP - UP; ww_ = ('oldplaster', '#c9bfa6'); dw = (4.1, 5.05); R.wall((-W0, ZS + .1), (-W0, ZB), 'paintbrick', '#c9c2b0', h=hu); R.wall((-W0, ZB), (P1, ZB), 'paintbrick', '#c9c2b0', h=hu); R.wall((P1, ZB), (P1, ZS + .1), *ww_, h=hu); R.wall((P1, ZS + .1), (P0, ZS + .1), *ww_, h=hu, th=.1, back=hw, holes=[(P1 - dw[1], P1 - dw[0], 0, 2.1)], jamb=('paint', '#4d5a50')); R.wall((P0, ZS + .1), (-W0, ZS + .1), *ww_, h=hu, th=.09)
        R.poly([(-W0, ZS + .1), (P1, ZS + .1), (P1, ZB), (-W0, ZB)], 0, 'oldplanks', '#6d5c4a', holes=[(hx - hs, hz - hs, hx + hs, hz + hs)]); R.poly([(-W0, ZS + .1), (P1, ZS + .1), (P1, ZB), (-W0, ZB)], hu, 'plaster', '#c4bfae', up=False); door(R, 'workshop', sum(dw) / 2, ZS + .05, 0, .92, 2.08, 'wired', '#4d5a50', side=1, swing=1.5)
        for s in (-1, 1): R.box(hx + s * (hs + .001), -.2, hz, .02, .199, 2 * hs, 'oldplanks', '#4a3626', bevel=0); R.box(hx, -.2, hz + s * (hs + .001), 2 * hs, .199, .02, 'oldplanks', '#4a3626', bevel=0)
        with R.part('boards', (hx, 0, hz), kind='boards'):
            [R.box(hx + (i - 2) * .2, -.05, hz, .19, .056, 2 * hs - .01, 'oldplanks', '#8f6f4c', bevel=.004) for i in range(5)]; R.quad((hx - hs, -.2, hz - hs), (hx + hs, -.2, hz - hs), (hx + hs, -.2, hz + hs), (hx - hs, -.2, hz + hs), 'plaster', '#e8dcc0'); R.solid(hx, -.15, hz, 2 * hs, .15, 2 * hs, 0, 'wood')
        for i, x in enumerate((-2.0, .4, 2.8)): jbench(R, x, ZB - .45, PI, i)
        bench(R, 5.3, 17.3, -PI / 2, 2.6, .7); R.prop('drill_press_01', 5.35, .92, 18.2, -PI / 2, s=.8) if False else None; R.prop('brass_blowtorch', 5.3, .92, 16.6, .4); R.prop('bench_vice_01', 5.2, .92, 17.6, -PI / 2); R.prop('metal_tool_chest', -2.85, 0, 13.0, PI / 2); R.solid(-2.85, 0, 13.0, .5, 1.0, .7, 0, 'metal', cover=True); ys = rack(R, 1.6, ZS + .38, 0, 1.8, .45, 1.9, 4); [cardbox(R, .95 + i * .42, ys[j], ZS + .4, .32, .22 + .03 * i, .34, .05 * i) for j in (0, 1, 2) for i in range(4) if (i + j) % 3]
        [pendant(R, x, hu, z, .75, .19, '#2f4a3c', 1.6) for x, z in ((-2.0, 19.6), (.4, 19.6), (2.8, 19.6), (1.4, 16.4))]; [strip(R, x, hu, z, 0, 1.2, 8, '#f0f3ee') for x, z in ((-1.0, 13.4), (3.2, 13.6), (-1.6, 17.4), (3.9, 17.6))]; [beam(R, (-W0, z), (P1, z), hu, .14, .2, '#6a5548') for z in (15.1, 18.4)]; bench(R, 1.6, 16.3, 0, 2.4, 1.0, .9); [tray(R, .8 + i * .5, .905, 16.3 + (i % 2) * .2, .1 * i, .32, .22, r) for i in range(3)]; desk_lamp(R, 2.55, .9, 16.05, 1.6); [R.lathe([(0, 0), (.06, 0), (.065, .05), (.06, .05), (.055, .008)], 1.0 + i * .22, .9, 16.6, ('steel', 'plastic')[i % 2], None, 12) for i in range(3)]; stool(R, 1.0, 15.45, '#4a2f22', .62); stool(R, 2.1, 17.2, '#4a2f22', .62); pigeon(R, -W0, 17.6, PI / 2, 2.6); polisher(R, 4.95, 14.6, hu); R.prop('metal_trash_can', 4.0, 0, 20.4, .3); R.prop('ladder_sectioned_01', 5.45, 0, 19.9, -PI / 2 - .1) if False else None; [cardbox(R, 3.95 + (i % 2) * .5, (i // 2) * .32, 19.9 + (i % 2) * .1, .42, .31, .42, .1 * i) for i in range(3)]; R.prop('old_tyre', 9, 0, 9, 0) if False else None; R.prop('wall_clock', 0, 1.8, ZB - .02, PI, foot=False); im = sign(300, 200, '#f4efdf', [('IF IT SHINES', 'AlfaSlabOne', '#222', .3, .2), ('SWEEP IT UP', 'AlfaSlabOne', '#8e1c1a', .62, .24)]); wallpic(R, im, P1, 1.6, 14.2, .7, .46, -PI / 2, size=(150, 100)); stain(R, blob(220, 220, 4, .4), .6, 16.4, 1.6, 1.4); outlet(R, -W0, .35, 17.0, PI / 2)
    stain(R, tracks(256, 512, 4, .3), 4.2, 2.6, 1.2, 3.4); stain(R, blob(200, 200, 6, .35), 2.4, 15.2, 1.1, 1.1); switch(R, 3.06, 1.3, .3, 0)
    # ---- places. Those with a story name are asked for by story/m09.js as jewel.<name>
    for n_, x, z, q, k in (('counter', -1.35, 3.6, -PI / 2, 'stand'), ('counter2', -1.35, 4.45, -PI / 2, 'stand'), ('counter3', -1.35, 2.85, -PI / 2, 'stand'), ('pike', -2.75, 3.6, PI / 2, 'stand'), ('clerk', -2.75, 3.6, PI / 2, 'stand'), ('till', -2.75, 2.25, PI / 2, 'till'), ('door', xd, .9, 0, 'stand'), ('in', xd, 1.9, 0, 'stand'), ('outside', xd - 1.0, -1.6, 0, 'street'), ('out', xd, -1.4, PI, 'street'), ('window', wx, -1.2, 0, 'street'), ('alarm', 2.3, 11.0, PI / 2, 'stand'), ('cases', -1.3, 6.9, -PI / 2, 'stand'), ('stairs', 4.05, 12.6, 0, 'far'), ('dov', .3, 6.4, 0, 'stand'), ('safe', vc + .1, 15.75, 0, 'safe'), ('vault', vc + .1, 15.75, 0, 'stand'), ('loot', -1.25, 17.75, 0, 'safe'),
        ('case.a', 2.3, 2.75, PI / 2, 'stand'), ('case.b', .3, 3.85, 0, 'stand'), ('case.c', -1.45, 5.55, -PI / 2, 'stand'), ('case.d', 2.3, 7.35, PI / 2, 'stand'), ('case.e', .3, 7.95, 0, 'stand'), ('case.f', -2.3, 13.0, -PI / 2, 'case'), ('case.g', .45, 15.6, PI / 2, 'case'), ('case.h', -1.25, 19.6, 0, 'stand'), ('street0', -4.5, -3, 0, 'street'), ('street1', 5.5, -3, 0, 'street')): R.point(n_, x, 0, z, q, kind=k)
    R.point('fuse', 2.95, 1.35, 11.0, PI / 2, kind='switch'); R.point('light', 3.06, 1.2, .5, PI, kind='switch'); R.point('workshop', hx + .9, UP, hz, -PI / 2, kind='far'); R.point('stairtop', 4.3, UP, 9.2, 0, kind='far')
    return R
def desk_lamp(R, x, y, z, E): R.cyl(x, y, z, .075, .018, 'brass', n=14); R.tube([(x, y, z), (x, y + .3, z)], .008, 'brass', n=6); R.lathe([(.11, .26), (.1, .3), (.05, .345), (.012, .355)], x, y, z, 'enamel', '#1f6b4a', 16); R.lathe([(.108, .262), (.098, .3), (.05, .34)], x, y, z, 'paint', '#fff4dc', 16, inside=True, glow=2.5, lamp='A'); R.spot((x, y + .3, z), (0, -1, 0), E * .35, '#ffe2b0', 62, .5, .03)
def mirror(R, x, y, z, yaw):
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .16, .012, .1, 'brass', bevel=.004); R.tube([(0, 0, 0), (0, .1, 0)], .006, 'brass', n=6); R.box(0, .1, 0, .2, .26, .014, 'brass', bevel=.005); R.quad((-.088, .112, .0075), (.088, .112, .0075), (.088, .348, .0075), (-.088, .348, .0075), 'chrome', '#ffffff')
def boxes(R, x, z, yaw, w, h, seed):   # a wall of deposit boxes
    r = np.random.default_rng(seed)
    with R.frame(x, 0, z, yaw):
        R.box(0, .1, .12, w, h, .24, 'paint', '#6f787a', bevel=.004); n = 12; m = 9; u, v = (w - .04) / n, (h - .04) / m
        for i in range(n):
            for j in range(m): X = (i - (n - 1) / 2) * u; Y = .12 + j * v; R.box(X, Y + .006, .243, u - .012, v - .012, .012, 'paint', ('#b4bcbc', '#a7b0b0', '#bec5c4')[int(r.integers(3))], bevel=0, skip='nb'); R.box(X + u * .3, Y + v * .45, .25, .014, .014, .008, 'brass', bevel=0)
        R.solid(0, 0, .12, w, h + .1, .26, 0, 'metal')
def pigeon(R, x, z, yaw, w):   # a wall of small drawers with labels
    r = np.random.default_rng(9)
    with R.frame(x, 0, z, yaw):
        n, m = 9, 7; u = w / n; R.box(0, 0, .17, w + .04, 1.72, .34, 'oak', '#8a6238', bevel=.006); R.solid(0, 0, .17, w, 1.72, .34, 0, 'wood', True)
        for i in range(n):
            for j in range(m): X = (i - (n - 1) / 2) * u; Y = .1 + j * .225; o = .06 if r.random() < .06 else 0; R.box(X, Y, .345 + o / 2, u - .014, .205, .012 + o, 'oak', '#a87b4a', bevel=.003); R.box(X, Y + .12, .354 + o, u * .5, .035, .002, 'paper', '#efe6cc', bevel=0); R.box(X, Y + .06, .36 + o, .03, .014, .016, 'brass', bevel=0)
        [cardbox(R, -w * .35 + i * .5, 1.72, .17, .36, .2 + .05 * (i % 2), .26, .08 * i) for i in range(5)]
def polisher(R, x, z, top):   # a hood over two wheels, its duct to the ceiling
    R.box(x, 0, z, .95, .85, .62, 'paint', '#4f6a62', bevel=.012, solid='metal', cover=True)
    with R.frame(x, .85, z, -PI / 2 * 0):
        for s in (-1, 1): R.box(s * .27, 0, -.1, .4, .42, .36, 'paint', '#4f6a62', bevel=.02); R.tube([(s * .27 - .03, .2, .16), (s * .27 + .03, .2, .16)], .13, 'rug', '#d9cfb4', n=16)
        R.tube([(-.42, .2, .16), (.42, .2, .16)], .014, 'steel', n=8); R.box(0, .08, .16, .16, .22, .2, 'paint', '#33403c', bevel=.02); R.tube([(0, .4, -.1), (0, top - .86, -.1)], .11, 'steel', '#a8adad', n=14); [R.tube([(0, y, -.1), (0, y + .03, -.1)], .118, 'steel', '#8f9596', n=14) for y in (.7, 1.2)]
def lockers(R, x, z, yaw, n):
    with R.frame(x, 0, z, yaw):
        for i in range(n):
            X = (i - (n - 1) / 2) * .36; R.box(X, .06, .22, .35, 1.8, .44, 'paint', '#5d7370', bevel=.004); R.box(X, .09, .443, .32, 1.74, .012, 'paint', '#68807c', bevel=.004); [R.box(X, 1.62 + k * .03, .451, .16, .008, .004, 'rubber', '#1a1c1c', bevel=0) for k in range(4)]; R.box(X + .11, .95, .455, .02, .09, .012, 'chrome', bevel=.003)
        R.solid(0, 0, .22, n * .36, 1.86, .46, 0, 'metal')
def jbench(R, x, z, yaw, i):   # a goldsmith's bench: a bite out of the top, a leather skin under it, tools, a lamp on an arm
    r = np.random.default_rng(60 + i)
    with R.frame(x, 0, z, yaw):
        for s in (-1, 1): R.box(s * .62, .84, .0, .56, .06, .74, 'oak', '#a87b4a', bevel=.008); R.box(s * .8, 0, 0, .1, .84, .62, 'oak', '#8a6238', bevel=.006); [R.box(s * .52, .3 + k * .17, -.02, .42, .15, .5, 'oak', '#9a6f42', bevel=.006) for k in range(3)]; [R.cyl(s * .52, .37 + k * .17, .235, .012, .02, 'brass', n=8) for k in range(3)]
        R.box(0, .84, -.2, .7, .06, .34, 'oak', '#a87b4a', bevel=.008); R.box(0, .3, -.3, 1.8, .54, .04, 'oak', '#8a6238', bevel=0); R.poly([(-.32, -.03), (.32, -.03), (.26, .34), (-.26, .34)], .55, 'leather', '#8a5a34'); R.box(0, .82, .03, .07, .03, .16, 'oak', '#c79a63', bevel=.006); R.solid(0, 0, -.02, 1.8, .92, .72, 0, 'wood', True)
        for k in range(9): a = -.75 + k * .07 + r.random() * .02; R.tube([(a, .9, -.28), (a + (r.random() - .5) * .03, .9 + .1 + r.random() * .06, -.29)], .006, 'oak', ('#b5651d', '#8a2f22', '#caa25a')[k % 3], n=5)
        R.box(-.47, .9, -.28, .66, .05, .08, 'oak', '#8a6238', bevel=.004); [R.lathe([(0, 0), (.04, 0), (.045, .03), (.04, .03), (.036, .006)], .4 + k * .13, .9, -.1 + .12 * (k % 2), 'steel', None, 12) for k in range(3)]; tray(R, .62, .9, .18, .2, .24, .14, r); desk_lamp(R, .72, .9, -.22, 1.6); R.box(-.6, .9, .1, .16, .012, .12, 'steel', bevel=.002)
        stool(R, .05, .62, '#4a2f22', .5)
def pictures(i):   # hung in the shop: stones drawn as planes, one each
    bg, c = (('#e9dfc8', '#2f7f9a'), ('#e4d8bd', '#a62a3a'), ('#dfe0cc', '#1f7a52'), ('#d9ceb0', '#c98a2c'))[i]; im, d = pic(600, 410 if i < 3 else 360, bg); cx, cy, s = 300, im.size[1] / 2 - 14, 105 if i < 3 else 95; b = np.array([int(c[j:j + 2], 16) for j in (1, 3, 5)]); r = np.random.default_rng(i)
    n = 8; o = [(cx + s * 1.25 * math.cos(2 * PI * (k + .5) / n), cy + s * math.sin(2 * PI * (k + .5) / n)) for k in range(n)]; q = [(cx + s * .66 * math.cos(2 * PI * (k + .5) / n), cy + s * .52 * math.sin(2 * PI * (k + .5) / n)) for k in range(n)]; f = lambda k: tuple(int(v) for v in np.clip(b * k + (k - 1) * 60 * (k > 1), 0, 255))
    for k in range(n): m = (k + 1) % n; d.polygon([o[k], o[m], q[m], q[k]], fill=f(.6 + r.random() * .9), outline='#f8f2e2')
    d.polygon(q, fill=f(1.25), outline='#f8f2e2'); text(d, (cx, im.size[1] - 34), ('No. 9, before the tax', 'The Sincere One', 'Study of a large green', 'Portrait of my first loan')[i], font('Caveat', 34), '#4a3a28'); return im
