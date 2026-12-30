"""Thrift & Harbor Savings, on Pine Street, round the corner from Federal Hall: a banking hall of 1926. Columns, a coffered ceiling with lit glass, a run of tellers' cages, a harbour painted
over the back wall, and under it the way to a round vault door. Ways in: the front; the staff door on the side street, which leads by the manager's office
to the vault without crossing the hall; the tellers' side, through the counting room. The fuse box is by the staff door."""
from kit import *; from stuff import *; from grand import *
W0 = 9.1; WX = 9.41; H = 5.45; C = 7.2; ZS = 18.0; ZI = 18.15; V = 22.6; LW = 3.2; HB = 3.4; ZV = V + .75; ZE = 29.4; XC = 9.25; SA = -1.5116; WAL = '#6a4326'; PLA = '#d2c9b4'; MAR = '#8f8672'
def make():
    R = Room('bank', at=(903.532, 5882.332, 2.97865), props=['garage', 'home', 'food'], h=C, name='Thrift & Harbor Savings'); r = R.rng
    R.hole = dict(w=18.82, h=H); R.side(13.80, 22.5, SA, 6.4, H); R.inside = (np.array([-W0 + .05, .05, .35]), np.array([13.55, C - .05, ZE - .05])); R.probe = (0, 2.0, 9.0)
    ob = ('out:granite', '#b8ad98'); jam = ('brass', BRONZE); wy = (1.05, 4.2); dr = (-1.15, 1.15); wins = [(2.35, 4.75), (5.75, 8.15), (-4.75, -2.35), (-8.15, -5.75)]
    # ---- the front: pale stone, bronze windows, a frieze with the name
    R.wall((W0, .3), (-W0, .3), 'plaster', PLA, th=.3, back=ob, jamb=('marble', MAR), holes=[(W0 - dr[1], W0 - dr[0], 0, 4.2)] + [(W0 - b, W0 - a, *wy, 'win') for a, b in wins], dado=(1.05, 'marble', MAR, '#c9b88f'), crown=(.2, GILT))
    def slab(x0, x1, y0, y1, t='#b8ad98', z=-.03, d=.06, b=.01): R.box((x0 + x1) / 2, y0, z, x1 - x0 - .008, y1 - y0 - .008, d, 'out:granite', t, bevel=b, skip='s')
    ed = None; gaps = []; x = -WX
    for a, b in sorted(wins + [dr]): gaps.append((x, a)); x = b
    gaps.append((x, WX))
    for a, b in gaps: [slab(a, b, y, y + .525, ('#b8ad98', '#b1a68f', '#bdb39f')[int(r.integers(3))]) for y in np.arange(1.05, 4.2, .525)]
    for a, b in wins: slab(a, b, .1, .95, '#a89d88'); R.box((a + b) / 2, .95, -.05, b - a + .2, .1, .16, 'out:granite', '#cabfa9', bevel=.012)
    for a, b in ((-WX, dr[0] - .0), (dr[1], WX)): slab(a, b, 0, .1, '#6b6559', -.07, .14); slab(a, b, .1, 1.05, '#9d927e', -.02, .04) if False else None
    for a, b in gaps: slab(a, b, .1, 1.05, '#a89d88')
    slab(-WX, WX, 4.2, H - .02, '#bdb39f', -.03, .06); R.box(0, 4.24, -.07, 2 * WX, .1, .16, 'out:granite', '#cabfa9', bevel=.012); R.box(0, 5.2, -.12, 2 * WX, .22, .26, 'out:granite', '#cabfa9', bevel=.02)
    for x in (-8.78, -5.25, -1.72, 1.72, 5.25, 8.78):
        w = .72 if abs(x) < 6 else .9; w = min(w, 2 * (WX - abs(x))); R.box(x, .1, -.1, w + .1, .95, .2, 'out:granite', '#a89d88', bevel=.015); R.box(x, 1.05, -.1, w, 2.95, .16, 'out:granite', '#c2b8a3', bevel=.012); R.box(x, 4.0, -.12, w + .12, .24, .22, 'out:granite', '#cabfa9', bevel=.02)
        [R.box(x + s * w * .25, 1.2, -.182, w * .13, 2.6, .012, 'out:granite', '#8f8672', bevel=0, skip='s') for s in (-1, 0, 1)]
    im = Image.new('RGB', (1500, 96), '#b7ad99'); d = ImageDraw.Draw(im); text(d, (752, 52), 'THRIFT  &  HARBOR  SAVINGS', fit(d, 'THRIFT  &  HARBOR  SAVINGS', 'PlayfairDisplay', 1460, 84), '#3a2c14'); text(d, (750, 48), 'THRIFT  &  HARBOR  SAVINGS', fit(d, 'THRIFT  &  HARBOR  SAVINGS', 'PlayfairDisplay', 1460, 84), '#6a4a18')
    f = R.decal(im, (4.4, 4.46, -.064), (-4.4, 4.46, -.064), (-4.4, 5.02, -.064), (4.4, 5.02, -.064), size=(1100, 70)); f.out = True
    for a, b in wins:
        w = b - a; m = (a + b) / 2; n = 4
        for i in range(n + 1): x = a + w * i / n; R.box(x, wy[0], .15, .055, wy[1] - wy[0], .08, 'brass', BRONZE, bevel=.004); R.box(x, wy[0], .1, .055, wy[1] - wy[0], .014, 'out:brass', '#5d4a2c', bevel=.002)
        for y in (wy[0], 2.0, 3.1, wy[1] - .055): R.box(m, y, .15, w, .055, .08, 'brass', BRONZE, bevel=.004); R.box(m, y, .1, w, .055, .014, 'out:brass', '#5d4a2c', bevel=.002)
        R.glass((b, wy[0], .15), (a, wy[0], .15), (a, wy[1], .15), (b, wy[1], .15)); R.window((a, wy[0], .02), (b, wy[0], .02), (b, wy[1], .02), (a, wy[1], .02), bars=(4, 3))
    for nm, x, s in (('street', -.56, -1), ('street2', .56, 1)): door(R, nm, x, .15, PI, 1.08, 2.7, 'street', BRONZE, 'brass', side=-s, swing=-1.5 * (-s) * -1 if False else (-1.5 if s < 0 else 1.5))
    R.box(0, 2.7, .15, 2.3, .16, .14, 'brass', BRONZE, bevel=.006); [R.box(x, 2.86, .15, .05, 1.34, .07, 'brass', BRONZE, bevel=.004) for x in (-1.12, -.56, 0, .56, 1.12)]; R.box(0, 4.15, .15, 2.3, .05, .07, 'brass', BRONZE, bevel=.004); R.glass((1.15, 2.86, .15), (-1.15, 2.86, .15), (-1.15, 4.15, .15), (1.15, 4.15, .15)); R.window((-1.15, .1, .02), (1.15, .1, .02), (1.15, 4.15, .02), (-1.15, 4.15, .02), bars=(2, 1)); R.box(0, -.02, .15, 2.3, .028, .34, 'brass', BRONZE, bevel=.004)
    for x in (-1.72, 1.72): R.box(x, 2.9, -.24, .12, .5, .1, 'out:brass', '#5d4a2c', bevel=.01); R.lathe([(.05, 0), (.13, .06), (.15, .3), (.06, .44), (0, .46)], x, 2.92, -.38, 'out:paint', '#ffe6b8', 12, glow=1.6)
    # ---- the hall
    hall = dict(dado=(1.45, 'marble', MAR, '#c9b88f'), crown=(.28, GILT), skirt=(.16, '#3a3730')); op = (-1.75, 1.75); cg = (-8.6, -7.65); mg = (6.0, 6.95); oh = 3.2
    R.wall((-W0, .3), (-W0, ZS), 'plaster', PLA, **hall); R.wall((W0, ZS), (W0, .3), 'plaster', PLA, **hall)
    R.wall((-W0, ZS), (W0, ZS), 'plaster', PLA, holes=[(W0 + cg[0], W0 + cg[1], 0, 2.2), (W0 + op[0], W0 + op[1], 0, oh), (W0 + mg[0], W0 + mg[1], 0, 2.2)], jamb=('marble', MAR), **hall)
    for a, b in (((-W0, .3), (-W0, ZS)), ((W0, ZS), (W0, .3)), ((-W0, ZS), (-6.9, ZS)), ((5.0, ZS), (W0, ZS))): courses(R, a, b, 2.55, 6.4)
    cx, cz = 5.0, (4.2, 8.6, 13.0); [column(R, s * cx, z, C - .42) for s in (-1, 1) for z in cz]
    for s in (-1, 1): [pilaster(R, s * W0, z, -s * PI / 2, C - .42) for z in cz]
    for x in (-5.0, -2.6, 2.6, 5.0): pilaster(R, x, ZS, PI, 4.3 if abs(x) < 4 else C - .42)
    zs = [.3, 2.0, 6.4, 10.8, 15.2, ZS]; coffers(R, [-W0, -cx, cx, W0], zs, C, lit=[(1, 1), (1, 2), (1, 3)]); R.poly([(-W0, .3), (W0, .3), (W0, ZS), (-W0, ZS)], C, 'plaster', '#e2d3ae', up=False)
    for z in cz: chandelier(R, 0, C, z, 2.5, 1.05, 10, 11)
    for s in (-1, 1): [pendant(R, s * 7.1, C, z, 3.0, .2, E=1.7, light='#ffeccb', shape='globe') for z in (4.2, 8.6, 13.0)]
    # the floor: a field of pale marble, a dark band with brass lines, darker aisles
    fx, f0, f1 = 3.7, 2.4, 15.8; P = lambda x, a, b: [(-x, a), (x, a), (x, b), (-x, b)]; R.poly(P(W0, .02, ZI), 0, 'marble', '#a89a80', holes=[(-fx, f0, fx, f1)]); R.poly(P(fx, f0, f1), 0, 'marble', '#3c3a34', holes=[(-fx + .34, f0 + .34, fx - .34, f1 - .34)]); R.poly(P(fx - .34, f0 + .34, f1 - .34), 0, 'marble', '#ddd2bb', holes=[(-1.6, 7.0, 1.6, 10.2)])
    for q in (0, .34): e = [(-fx + q, f0 + q), (fx - q, f0 + q), (fx - q, f1 - q), (-fx + q, f1 - q)]; [R.tube([(e[i][0], .001, e[i][1]), (e[(i + 1) % 4][0], .001, e[(i + 1) % 4][1])], .009, 'brass', GILT, n=5) for i in range(4)]
    im = Image.new('RGB', (520, 520), '#ddd2bb'); d = ImageDraw.Draw(im); d.ellipse([6, 6, 514, 514], fill='#3c3a34'); d.ellipse([18, 18, 502, 502], fill='#b98f45'); d.ellipse([26, 26, 494, 494], fill='#e6dcc6'); d.ellipse([92, 92, 428, 428], fill='#b98f45'); d.ellipse([98, 98, 422, 422], fill='#3f5a58')
    for i in range(16): a = i * PI / 8; q = 158 if i % 4 == 0 else 128 if i % 2 == 0 else 92; g = PI / (9 if i % 2 == 0 else 14); [d.polygon([(260, 260), (260 + q * math.sin(a), 260 - q * math.cos(a)), (260 + 34 * math.sin(a + s * g), 260 - 34 * math.cos(a + s * g))], fill=c) for s, c in ((1, '#e6dcc6'), (-1, '#b98f45'))]
    for i, ch in enumerate('PRUDENCE · PATIENCE · INTEREST · '):
        a = i * 2 * PI / 32; t = Image.new('L', (60, 60), 0); dd = ImageDraw.Draw(t); dd.text((30, 30), ch, font=font('PlayfairDisplay', 40), fill=255, anchor='mm'); t = t.rotate(-math.degrees(a)); im.paste('#3c3a34', (int(260 + 201 * math.sin(a)) - 30, int(260 - 201 * math.cos(a)) - 30), t)
    R.poly(P(1.6, 7.0, 10.2), 0, 'marble', '#ddd2bb'); R.decal(im, (1.55, .003, 7.05), (-1.55, .003, 7.05), (-1.55, .003, 10.15), (1.55, .003, 10.15), size=(420, 420))
    # tellers on the right, the clerk at number three
    tx, t0, t1 = -6.45, 3.3, 15.0; tellers(R, tx, (t0 + t1) / 2, PI / 2, t1 - t0, 6, names=('PAYING', 'PAYING', 'RECEIVING', 'RECEIVING', 'NEW ACCOUNTS', 'CLOSED')); xm = (tx - W0) / 2
    for z, nm in ((t0, None), (t1, 'cage')):
        L = tx - .3 + W0
        if nm is None: R.box(xm - .15, 0, z, L, 1.06, .3, 'marble', '#8b7a5c', bevel=.008); R.box(xm - .15, 1.06, z, L + .04, .045, .4, 'marble', '#3a3730', bevel=.01); R.solid(xm - .15, 0, z, L, 1.1, .3, 0, 'stone', cover=True); R.solid(xm - .15, 1.1, z, L, 1.35, .07, 0, 'metal', see=True); [bars(q, -L / 2, L / 2, 1.1, 2.3, mid=(1.55, 2.02)) for q in [R] if q.M.append(q.M[-1] @ _tr(xm - .15, z)) is None]; R.M.pop(); R.box(xm - .15, 2.28, z, L, .3, .16, 'brass', BRONZE, bevel=.01)
        else:
            a = -W0; w = 1.15; R.box((a + w + tx - .3) / 2, 0, z, tx - .3 - a - w, 2.3, .1, 'walnut', WAL, bevel=.006); R.solid((a + w + tx - .3) / 2, 0, z, tx - .3 - a - w, 2.3, .1, 0, 'wood'); R.box(xm - .15, 2.28, z, L, .3, .16, 'brass', BRONZE, bevel=.01); door(R, 'cage', a + w / 2 + .02, z, PI, w - .04, 2.26, 'panel', WAL, 'walnut', side=1, swing=1.5)
    for i in range(6): R.prop('bar_chair_round_01', tx - .95, 0, t0 + 1.0 + i * 1.95, .5 * i, s=.85) if i in (0, 3, 5) else None
    for z in (5.2, 11.1): R.prop('CashRegister_01', tx - .1, 1.106, z, -PI / 2)
    for i in range(5): z = 4.4 + i * 2.3; R.box(-W0 + .24, 0, z, .44, 1.3, 1.5, 'walnut', WAL, bevel=.01, solid='wood', cover=True); [R.box(-W0 + .465, .1 + j * .3, z + k * .37, .014, .27, .34, 'walnut', '#7d5232', bevel=.003, skip='w') for j in range(4) for k in (-1.5, -.5, .5, 1.5)]; [R.box(-W0 + .25, 1.3, z - .5 + k * .33, .3, .1 + .05 * (k % 2), .24, 'paper', ('#cdb98e', '#8f5f4a', '#6d7f78')[k % 3], yaw=.06 * k, bevel=.003) for k in range(3)]
    # the officers' side: a balustrade, two desks, visitors' chairs
    bx = 6.35; balustrade(R, (bx, 3.3), (bx, 9.9)); balustrade(R, (bx, 11.1), (bx, 14.9)); balustrade(R, (bx, 3.3), (W0, 3.3)); balustrade(R, (bx, 14.9), (W0, 14.9))
    for i, z in enumerate((5.7, 13.0)):
        x = 7.9; table(R, x, z, PI / 2, 1.7, .85, .76, 'walnut', WAL, 'walnut', '#4a2a1a'); R.box(x, .761, z, .5, .006, .9, 'leather', '#1d3a30', bevel=.002); desk_lamp(R, x + .2, .765, z + .6, 2.0); R.prop('ArmChair_01', x + .75, 0, z, -PI / 2, s=.9); R.prop('dining_chair_02', x - .75, 0, z - .2, PI / 2 + .2); R.box(x - .1, .768, z - .1, .3, .02, .22, 'paper', '#efe9da', yaw=.2, bevel=.002); R.prop('book_encyclopedia_set_01', x + .1, .765, z - .6, .4) if i else R.prop('vintage_telephone_wall_clock', x + .15, .765, z - .55, .2) if False else None
        im = sign(220, 50, '#2a1c10', [(('MR. PELL  LOANS', 'MS. ORTEGA  TRUSTS')[i], 'Oswald', '#e8c878', .52, .62)], '#b08a44'); R.box(x - .36, .765, z + .15, .02, .07, .3, 'walnut', '#2a1c10', bevel=.002); R.decal(im, (x - .371, .77, z), (x - .371, .77, z + .3), (x - .371, .83, z + .3), (x - .371, .83, z), size=(110, 24))
    writing(R, 0, 5.4, 0); writing(R, 0, 12.0, 0); ropes(R, [(-4.0, 6.6), (-4.0, 8.2), (-4.0, 9.8), (-4.0, 11.4)])
    for x, z in ((3.95, 1.3), (-3.95, 1.3), (4.0, 17.2), (-4.0, 17.2)): R.lathe([(0, 0), (.24, 0), (.3, .1), (.34, .5), (.38, .55), (.34, .56), (.3, .5), (0, .48)], x, 0, z, 'brass', BRONZE, 16); R.prop('potted_plant_01', x, .3, z, x, s=1.15); R.solid(x, 0, z, .6, .9, .6, 0, 'metal', cover=True)
    # over the back wall: the harbour, and a clock on the gilded band under it
    m = mural(1800, 250); mw = 13.6; R.decal(m, (mw / 2, 4.55, ZS - .03), (-mw / 2, 4.55, ZS - .03), (-mw / 2, 6.44, ZS - .03), (mw / 2, 6.44, ZS - .03), size=(1500, 208)); [R.box(0, y, ZS - .03, mw + .3, .13, .09, 'brass', GILT, bevel=.02, skip='s') for y in (4.42, 6.44)]; [R.box(s * (mw / 2 + .075), 4.55, ZS - .03, .15, 1.89, .09, 'brass', GILT, bevel=.02, skip='s') for s in (-1, 1)]
    for x in (-4.8, -1.6, 1.6, 4.8): R.spot((x, 6.85, ZS - 1.3), (0, -.75, .7), 3.6, '#ffe6b8', 60, .7, .08); R.tube([(x - .4, 6.75, ZS - .7), (x + .4, 6.75, ZS - .7)], .035, 'brass', BRONZE, n=8)
    im, d = pic(256, 256, '#f2ead6'); d.ellipse([3, 3, 253, 253], outline='#3a2c14', width=5); [text(d, (128 + 98 * math.sin(k * PI / 6), 128 - 98 * math.cos(k * PI / 6)), s, font('PlayfairDisplay', 30), '#241a0c') for k, s in zip(range(1, 13), 'I II III IV V VI VII VIII IX X XI XII'.split())]; d.line([128, 128, 128 + 48 * math.sin(5.1), 128 - 48 * math.cos(5.1)], fill='#1a140a', width=9); d.line([128, 128, 128 + 84 * math.sin(.9), 128 - 84 * math.cos(.9)], fill='#1a140a', width=6)
    with R.upright(ZS): R.lathe([(.55, 0), (.55, .1), (.5, .15), (.47, .12)], 0, 0, 3.84, 'brass', GILT, 32)
    q = .468 * .7071; R.decal(im, (q, 3.84 - q, ZS - .09), (-q, 3.84 - q, ZS - .09), (-q, 3.84 + q, ZS - .09), (q, 3.84 + q, ZS - .09), size=(150, 150)) if False else None
    with R.upright(ZS - .1): f = R.poly([(.47 * math.cos(a), 3.84 + .47 * math.sin(a)) for a in np.linspace(0, 2 * PI, 33)[:-1]], 0, 'paper', '#f2ead6')
    for k in range(12): a = k * PI / 6; R.box(.4 * math.sin(a), 3.84 + .4 * math.cos(a) - .02, ZS - .103, .02 if k % 3 else .035, .04 if k % 3 else .06, .004, 'plastic', '#241a0c', bevel=0)
    for a, L, w in ((-1.18, .24, .026), (.9, .37, .018)): R.tube([(0, 3.84, ZS - .108), (-L * math.sin(a), 3.84 + L * math.cos(a), ZS - .108)], w / 2, 'plastic', '#1a140a', n=5)
    door(R, 'manager', sum(mg) / 2, ZS + .075, PI, .93, 2.18, 'glazed', WAL, 'walnut', side=1, swing=-1.5, sign=sign(240, 90, '#2a1c10', [('MANAGER', 'Oswald', '#e8c878', .5, .5)])); frame(R, sum(mg) / 2, ZS + .075, 0, .95, 2.2, .15, WAL, 'walnut'); frame(R, sum(cg) / 2, ZS + .075, 0, .95, 2.2, .15, WAL, 'walnut')
    # the gate to the vault lobby: bronze bars, one leaf that opens
    gz = ZS + .075
    with R.frame(0, 0, gz):
        for a, b in ((-1.75, -.6), (.6, 1.75)): bars(R, a, b, .02, oh - .02, step=.115, r=.011, mid=(1.0, 2.25)); R.solid((a + b) / 2, 0, 0, b - a, oh, .06, 0, 'metal', see=True)
        bars(R, -.6, .6, 2.3, oh - .02, step=.115, r=.011); R.solid(0, 2.3, 0, 1.2, oh - 2.3, .06, 0, 'metal', see=True); [R.box(s * .6, 0, 0, .06, oh, .07, 'brass', BRONZE, bevel=.006) for s in (-1, 1)]
    with R.part('gate', (.56, 0, gz), kind='door', w=1.12, h=2.26, side=1, swing=1.5, mat='metal'):
        with R.frame(0, 0, gz): bars(R, -.56, .56, .02, 2.27, step=.112, r=.011, mid=(1.0, 1.12)); [R.box(s * .545, .02, 0, .03, 2.25, .035, 'brass', BRONZE, bevel=.004) for s in (-1, 1)]; R.box(-.45, .98, 0, .16, .2, .05, 'brass', GILT, bevel=.006); R.solid(0, 0, 0, 1.12, 2.26, .06, 0, 'metal', see=True)
    # ---- the lobby before the vault
    dl = (19.7, 20.65); lob = dict(h=HB, dado=(1.2, 'marble', MAR, '#c9b88f'), skirt=(.12, '#3a3730')); wl = ('walnut', WAL); off = ('plaster', '#c6bfa4'); cnt = ('paint', '#b9c0ae'); brk = ('paintbrick', '#c4c1b4')
    R.wall((-LW, ZI), (-LW, V), 'plaster', PLA, th=.2, back=cnt, holes=[(dl[0] - ZI, dl[1] - ZI, 0, 2.15)], jamb=wl, **lob); R.wall((LW, V), (LW, ZI), 'plaster', PLA, th=.2, back=off, holes=[(V - dl[1], V - dl[0], 0, 2.15)], jamb=wl, **lob); R.wall((-LW, V), (LW, V), 'plaster', PLA, h=HB, holes=[(LW - 1.6, LW + 1.6, 0, 2.9, 'nojamb')], solid=None, th=.05)
    for s in (-1, 1): R.solid(s * 2.4, 0, V + .4, 1.6, HB, .75, 0, 'stone')
    R.wall((LW, ZI), (-LW, ZI), 'plaster', PLA, h=HB, solid=None, th=.001, holes=[(LW - op[1], LW - op[0], 0, oh, 'nojamb')])
    R.poly(P(LW + .1, ZI, ZV), 0, 'marble', '#8d8068'); R.poly(P(LW, ZI, V), HB, 'plaster', '#e2d3ae', up=False); [downlight(R, x, HB, z, 4.2, '#ffe9cd', angle=68) for x in (-1.9, 0, 1.9) for z in (19.2, 21.3)]; vaultdoor(R, 0, V)
    for s, nm in ((-1, 'count'), (1, 'office')): door(R, nm, s * (LW + .1), sum(dl) / 2, s * PI / 2, .93, 2.13, 'panel', WAL, 'walnut', side=1, swing=1.5); frame(R, s * (LW + .1), sum(dl) / 2, PI / 2, .95, 2.15, .2, WAL, 'walnut')
    table(R, 2.55, 21.9, 0, .9, .5, .76, 'walnut', WAL, 'walnut', '#4a2a1a'); desk_lamp(R, 2.7, .76, 21.9, 1.6); R.box(2.4, .762, 21.9, .32, .03, .24, 'leather', '#5a2620', bevel=.004); im = sign(300, 170, '#efe6cf', [('NO ENTRY', 'Oswald', '#8e1c1a', .3, .34), ('WITHOUT AN OFFICER', 'Oswald', '#2a2a2a', .6, .17), ('and two forms of identification', 'CourierPrime', '#444', .82, .1)], '#8e1c1a'); picture(R, im, -2.4, 1.75, V, .6, .34, PI, size=(150, 85))
    # ---- the vault: boxes from floor to ceiling, a table of money, a trolley of gold
    VH = 3.0; vw = ('paint', '#a9b1b2'); R.wall((-LW, ZV), (-LW, ZE), *vw, h=VH); R.wall((-LW, ZE), (LW, ZE), *vw, h=VH); R.wall((LW, ZE), (LW, ZV), *vw, h=VH); R.wall((LW, ZV), (-LW, ZV), *vw, h=VH, solid=None, th=.001, holes=[(LW - 1.6, LW + 1.6, 0, 2.9, 'nojamb')])
    R.poly(P(LW, ZV, ZE), 0, 'greytiles', '#b8b4a8'); R.poly(P(LW, ZV, ZE), VH, 'paint', '#c4c9c8', up=False); [strip(R, 0, VH, z, PI / 2, 1.2, 9, '#e8f2f6') for z in (24.6, 26.5, 28.3)]
    for s in (-1, 1): boxes(R, s * LW, 26.5, -s * PI / 2, 5.3, 2.5, 60 + s)
    boxes(R, 0, ZE, PI, 4.2, 2.5, 63); table(R, 0, 26.2, PI / 2, 2.4, .9, .8, 'laminate2', '#46504e', 'paint', '#4a5254'); R.solid(0, 0, 26.2, .9, .82, 2.4, 0, 'metal', cover=True)
    with R.part('cash', (0, 0, 26.2), kind='loot'):
        for i in range(54): a, b, c = i % 3, i // 3 % 6, i // 18; (c == 2 and (a + b) % 2) or R.box(-.24 + a * .2, .803 + c * .03, 25.45 + b * .13, .17, .028, .085, 'paper', ('#7d9a78', '#88a383')[(a + b) % 2], yaw=.05 * ((i * 7) % 5 - 2), bevel=.002, skip='b')
        for i in range(3): sack(R, -.2 + i * .24, .8, 27.05 - .1 * (i % 2), seed=i, n=12)
        for i in range(14): c = 0 if i < 8 else 1; j = i if i < 8 else i - 8; R.box(1.5 + (j % 2) * .24 + c * .0, .5 + c * .065, 28.1 + (j // 2) * .1 + c * .05, .22, .06, .08, 'brass', '#f0c24e', bevel=.012)
    R.box(1.62, .42, 28.28, .62, .05, .6, 'steel', '#7d8689', bevel=.006); [R.box(1.62 + a * .27, .08, 28.28 + b * .26, .035, .36, .035, 'steel', '#7d8689', bevel=.003) for a in (-1, 1) for b in (-1, 1)]; [R.tube([(1.62 + a * .27 - .015, .05, 28.28 + b * .26), (1.62 + a * .27 + .015, .05, 28.28 + b * .26)], .05, 'rubber', '#1d1d1d', n=10) for a in (-1, 1) for b in (-1, 1)]; R.solid(1.62, 0, 28.28, .62, .65, .6, 0, 'metal', cover=True)
    # ---- the counting room behind the tellers
    R.wall((-3.4, ZI), (-W0, ZI), *cnt, h=HB, solid=None, th=.001, holes=[(-3.4 - cg[1], -3.4 - cg[0], 0, 2.2, 'nojamb')]); R.wall((-W0, ZI), (-W0, V), *cnt, h=HB); R.wall((-W0, V), (-3.4, V), *cnt, h=HB); X = lambda a, b: [(a, ZI), (b, ZI), (b, V), (a, V)]
    R.poly(X(-W0, -3.4), 0, 'lino', '#6f7a68'); R.poly(X(-W0, -3.4), HB, 'ceiling', '#d8d4c6', up=False); [strip(R, x, HB, 20.4, PI / 2, 1.2, 8, '#f0f3ee') for x in (-7.6, -5.0)]; table(R, -6.2, 20.6, 0, 2.6, 1.0, .78, 'oak', '#8a6a44', 'paint', '#3a4038'); R.solid(-6.2, 0, 20.6, 2.6, .8, 1.0, 0, 'wood', cover=True)
    for i in range(7): sack(R, -7.25 + i * .19, .78, 20.85 - .34 * (i % 2), seed=i + 5, n=9)
    for i in range(20): R.cyl(-5.9 + (i % 5) * .1, .78, 20.4 + (i // 5) * .1, .034, .02 + .012 * ((i * 5) % 7), 'paper', ('#c98a4a', '#5f86a8', '#b85a4a')[i % 3], n=8)
    desk_lamp(R, -5.2, .78, 20.8, 2.0); ys = rack(R, -6.6, V - .26, PI, 3.4, .45, 2.0, 4); [cardbox(R, -8.0 + i * .55, ys[j], V - .26, .4, .26, .32, .05 * (i - 2), label=None) for j in (0, 1, 2) for i in range(6) if (i * 3 + j * 5) % 7 > 1]; R.prop('dining_chair_02', -6.4, 0, 19.7, .2); R.prop('metal_trash_can', -3.8, 0, 22.2, .3); R.prop('fire_alarm', -8.99, 1.5, 19.0, PI / 2, foot=False)
    # ---- the manager's office
    R.wall((W0, ZI), (3.4, ZI), *off, h=HB, solid=None, th=.001, holes=[(W0 - mg[1], W0 - mg[0], 0, 2.2, 'nojamb')]); od = (20.5, 21.45); R.wall((W0, V), (W0, ZI), *off, h=HB, dado=(1.1, 'walnut', WAL, '#7a4a2c'), back=brk, holes=[(V - od[1], V - od[0], 0, 2.15)], jamb=wl); R.wall((3.4, V), (W0, V), *off, h=HB, dado=(1.1, 'walnut', WAL, '#7a4a2c'))
    R.poly(X(3.4, W0), 0, 'herring', '#8a5f3a'); R.poly(X(3.4, W0), HB, 'plaster', '#d9d0b8', up=False); [R.box(6.1, 0, 20.3, 3.4 - q, .006 + q * .012, 2.6 - q, 'rug', c, bevel=0) for q, c in ((0, '#4a2026'), (.3, '#b9995e'), (.42, '#5a1f2a'))]
    table(R, 5.6, 20.9, 0, 1.9, .95, .77, 'walnut', WAL, 'walnut', '#3a2014'); R.solid(5.6, 0, 20.9, 1.9, .78, .95, 0, 'wood', cover=True); R.box(5.6, .771, 20.85, .95, .006, .55, 'leather', '#5a2620', bevel=.002); desk_lamp(R, 6.3, .775, 21.0, 2.2); R.prop('ArmChair_01', 5.6, 0, 21.85, PI, s=.95); R.prop('ArmChair_01', 5.1, 0, 19.6, .3, s=.92); R.prop('book_encyclopedia_set_01', 4.95, .775, 21.1, 2.9); pendant(R, 6.1, HB, 20.3, .8, .26, E=2.6, shape='globe'); R.prop('potted_plant_01', 8.6, 0, 22.1, 1.0)
    im, d = pic(300, 380, '#3a2c20'); d.ellipse([60, 300, 240, 560], fill='#1f2426'); d.polygon([(130, 300), (170, 300), (160, 380), (140, 380)], fill='#e9e0cc'); d.ellipse([98, 120, 202, 270], fill='#d2a27c'); d.pieslice([92, 96, 208, 230], 180, 360, fill='#8b8378'); d.ellipse([112, 226, 188, 262], fill='#b9b0a2'); d.rectangle([146, 308, 154, 380], fill='#8e1c1a'); [d.ellipse([a, 180, a + 9, 189], fill='#1a1410') for a in (124, 166)]; picture(R, im, 6.2, 2.15, V, .95, 1.2, PI, frame='#8a6a2c', surf='brass', size=(150, 190)); wallpic(R, sign(260, 50, '#2a1c10', [('OUR FOUNDER, WHO NEVER SPENT A DIME', 'Oswald', '#e8c878', .5, .5)]), 6.2, 1.4, V, .7, .12, PI, size=(150, 26))
    R.box(4.0, 0, V - .3, .8, 1.5, .5, 'walnut', WAL, bevel=.01, solid='wood', cover=True); books(R, 4.0, 1.5, V - .3, PI, .7, 5)
    door(R, 'back', XC - .075, sum(od) / 2, PI / 2, .93, 2.13, 'panel', WAL, 'walnut', side=1, swing=1.5); frame(R, XC - .075, sum(od) / 2, PI / 2, .95, 2.15, .15, WAL, 'walnut')
    # ---- the staff passage and its door on the side street
    z0, z1 = 19.4, 25.6; hp = 3.0; R.wall((XC, V), (XC, z1), *brk, h=hp, th=.1); R.wall((XC, z1), (13.95, z1), *brk, h=hp); R.wall((13.6, z0), (XC, z0), *brk, h=hp); R.poly([(XC - .16, z0), (13.61, z0), (13.98, z1), (XC - .16, z1)], 0, 'oldtiles', '#8b8a78'); R.poly([(XC, z0), (13.36, z0), (13.73, z1), (XC, z1)], hp, 'plaster', '#b9b6aa', up=False)
    with R.frame(13.80, 0, 22.5, SA):
        sd = (-.55, .55); R.wall((3.3, .3), (-3.3, .3), *brk, h=hp, th=.3, back=ob, jamb=('steel', None), holes=[(3.3 - sd[1], 3.3 - sd[0], 0, 2.25)]); S2 = lambda *a, **k: slab(*a, **k)
        for a, b in ((-3.19, sd[0]), (sd[1], 3.19)): slab(a, b, 0, .1, '#6b6559', -.05, .1); slab(a, b, .1, 1.05, '#a89d88'); [slab(a, b, y, min(y + .525, 5.2), ('#b8ad98', '#b1a68f', '#bdb39f')[int(r.integers(3))]) for y in np.arange(1.05, 5.2, .525)]
        slab(*sd, 2.25, 2.625, '#bdb39f'); [slab(*sd, y, min(y + .525, 5.2)) for y in np.arange(2.625, 5.2, .525)]; R.box(0, 5.2, -.1, 6.38, .23, .22, 'out:granite', '#cabfa9', bevel=.02); R.box(0, 2.5, -.1, 1.7, .12, .3, 'out:granite', '#cabfa9', bevel=.012)
        door(R, 'staff', 0, .15, PI, 1.06, 2.2, 'steel', '#3f4a42', side=1, swing=-1.5); R.box(0, -.02, .15, 1.1, .028, .32, 'steel', bevel=.004); signlamp(R, 0, 3.05, z=-.05, out=.42, E=.6); im = sign(220, 130, '#8a6a3a', [('STAFF', 'PlayfairDisplay', '#1c140a', .33, .36), ('DELIVERIES BEFORE 9', 'Oswald', '#1c140a', .72, .2)], '#4a3a1c'); f = R.decal(im, (1.25, 1.45, -.064), (.75, 1.45, -.064), (.75, 1.75, -.064), (1.25, 1.75, -.064), size=(90, 54)); f.out = True
        camera(R, 'camstreet', -1.4, 2.9, -.06, PI, tilt=.5) if False else None
    strip(R, 11.4, hp, 21.2, 0, 1.2, 6); strip(R, 11.4, hp, 24.2, 0, 1.2, 6); R.prop('power_box_01', XC + .02, 1.4, 23.6, PI / 2, foot=False); ys = rack(R, 11.2, z1 - .28, PI, 1.8, .45, 1.9, 4); [cardbox(R, 10.6 + i * .5, ys[j], z1 - .28, .38, .25, .3, .06 * i) for j in (0, 1, 3) for i in range(3)]; R.prop('hand_truck', 12.0, 0, 25.2, 2.9) if False else None; R.prop('metal_trash_can', 9.65, 0, 19.8, .4); R.prop('plastic_broom', 9.45, 0, 25.3, .3); exitsign(R, 13.3, 2.55, 22.5, SA)
    for i in range(6): x = 10.0 + i * .42; R.box(x, .06, z0 + .24, .41, 1.85, .46, 'paint', ('#5f7470', '#5a6f6b')[i % 2], bevel=.006); R.box(x, .12, z0 + .475, .37, 1.73, .01, 'paint', '#6c827d', bevel=.003); [R.box(x, 1.55 + j * .05, z0 + .483, .2, .012, .004, 'paint', '#26302e', bevel=0) for j in range(4)]; R.box(x + .13, 1.0, z0 + .485, .025, .1, .016, 'steel', bevel=.003)
    R.solid(11.05, 0, z0 + .24, 2.55, 1.95, .48, 0, 'metal'); R.box(11.0, .42, z0 + 1.15, 1.9, .04, .32, 'oak', '#8a6a44', bevel=.006); [R.box(11.0 + s * .75, 0, z0 + 1.15, .05, .42, .28, 'paint', '#2f3835', bevel=.004) for s in (-1, 1)]; R.solid(11.0, 0, z0 + 1.15, 1.9, .46, .32, 0, 'wood')
    pipes(R, (XC + .25, hp - .3, z0 + .1), (XC + .25, hp - .3, z1 - .1), .05, 'paint', '#8c4a36'); pipes(R, (XC + .42, hp - .26, z0 + .1), (XC + .42, hp - .26, z1 - .1), .032, 'steel', '#a9adab')
    im, d = pic(420, 300, '#a87a4c'); q = np.random.default_rng(4)
    for i in range(9): x, y, w, h = 14 + (i % 4) * 100 + q.integers(0, 14), 14 + (i // 4) * 94 + q.integers(0, 12), 72 + q.integers(0, 18), 66 + q.integers(0, 16); d.rectangle([x, y, x + w, y + h], fill=('#f3eee0', '#f0d98a', '#cfe0d4', '#efc6b8')[i % 4]); [d.line([x + 8, y + 14 + j * 11, x + w - 8 - 13 * (j % 3), y + 14 + j * 11], fill='#4a4a48', width=2) for j in range(5)]; d.ellipse([x + w // 2 - 4, y - 1, x + w // 2 + 4, y + 7], fill='#b3261c')
    picture(R, im, XC, 1.6, 24.75, 1.1, .78, PI / 2, frame='#6a4a2c', size=(210, 150)); [cardbox(R, 12.7 + (i % 2) * .1, .0 + (i // 2) * .38, 24.6 - (i % 2) * .5, .5, .37, .42, .15 * i, solid='wood', cover=True) for i in range(3)]
    R.prop('korean_fire_extinguisher_01', 9.5, 0, 22.0, .4); switch(R, 13.42, 1.3, 21.6, SA)
    # ---- eyes
    camera(R, 'cam1', W0 - .02, 5.0, 1.2, -PI / 2 - .6, tilt=.45); camera(R, 'cam2', -W0 + .02, 5.0, 16.8, PI / 2 + .7, tilt=.45); camera(R, 'cam3', -2.9, 3.0, ZI + .05, .6, tilt=.4)
    stain(R, tracks(256, 512, 4, .16), 0, 3.0, 2.0, 5.0); stain(R, tracks(256, 512, 9, .3), 11.6, 22.6, 1.4, 3.4, yaw=PI / 2); footdirt(R, (XC, V), (XC, z1)); footdirt(R, (13.6, z0), (XC, z0))
    for n_, x, z, q, k in (('counter', tx + .75, 8.2, -PI / 2, 'stand'), ('clerk', tx - .75, 8.2, PI / 2, 'stand'), ('till', tx - .72, 5.3, PI / 2, 'till'), ('door', 0, 1.0, 0, 'stand'), ('in', 0, 2.2, 0, 'stand'), ('outside', 0, -1.8, 0, 'street'), ('out', 0, -1.4, PI, 'street'), ('gate', 0, 17.2, 0, 'stand'), ('lobby', 0, 20.0, 0, 'stand'), ('safe', .1, V - 1.0, 0, 'stand'), ('loot', 0, 24.75, 0, 'stand'), ('manager', 5.6, 19.4, 0, 'stand'), ('counting', -6.2, 19.7, 0, 'stand'), ('desk', 6.95, 5.7, PI / 2, 'stand'), ('staffin', 12.6, 22.5, SA, 'stand'), ('staff', 14.9, 22.6, SA, 'street')): R.point(n_, x, 0, z, q, kind=k)
    R.point('fuse', XC + .5, 1.4, 23.6, -PI / 2, kind='switch'); R.point('light', 13.0, 1.2, 21.6, SA + PI, kind='switch'); sill(R, 13.85, 22.48, 0.15, 1.1, 'oldtiles', '#8b8a78'); return R
def _tr(x, z): m = np.eye(4); m[0, 3] = x; m[2, 3] = z; return m
