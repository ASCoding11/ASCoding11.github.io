"""The forty-eighth floor of Hale Meridian: where the buildings are bought and the letters are written. Elevators, a front desk against the skyline, two rows of desks, a coffee corner, a
meeting room with the plan for Canal Street on the table, and the corner office over the park, a safe on the cabinet between two pictures of the skyline. js/rooms/office.js."""
from kit import *; from stuff import *; from grand import *; from art import hang; from homes import *
X, D, H = 9.1, 21.9, 3.2; CX, C0, C1 = 3.0, 7.4, 12.9; ZN = 14.5; XM = .7   # half its width, its depth, its height; the core; the glass wall; between the corner office and the meeting room
GR = '#33373b'; WH = '#e4e3dd'; BZ = '#7a6440'; OAK = '#b08a5a'; T = .06
def achair(R, x, z, yaw, tint='#23272b'):   # a desk chair on five feet: it faces yaw
    with R.frame(x, 0, z, yaw):
        for i in range(5): a = i * 2 * PI / 5 + .3; R.tube([(0, .1, 0), (math.sin(a) * .29, .06, math.cos(a) * .29)], .016, 'plastic', '#1a1c1e', n=5); R.box(math.sin(a) * .29, 0, math.cos(a) * .29, .05, .055, .035, 'plastic', '#101112', yaw=a, bevel=0)
        R.cyl(0, .1, 0, .025, .32, 'chrome', n=8); R.box(0, .42, 0, .48, .07, .46, 'wool', tint, bevel=.025); R.box(0, .42, -.27, .06, .3, .025, 'plastic', '#1a1c1e', bevel=.005); R.box(0, .58, -.25, .44, .52, .05, 'wool', tint, bevel=.024, tilt=-.08)
        for s in (-1, 1): R.box(s * .27, .62, .02, .05, .025, .26, 'plastic', '#1a1c1e', bevel=.006); R.box(s * .27, .44, .0, .03, .18, .05, 'plastic', '#1a1c1e', bevel=0)
        R.solid(0, 0, 0, .46, 1.05, .46, 0, 'cloth', cover=True)
def screen(R, x, y, z, yaw, seed, w=.56, h=.33):   # on a foot; what is on it: a sheet of numbers, a plan, a letter
    r = np.random.default_rng(seed); im, d = pic(224, 132, '#e9edf0' if seed % 3 else '#141a20'); k = seed % 4
    if k == 0: [d.rectangle([12 + i * 20, 120 - int(v), 26 + i * 20, 120], fill='#d9a040') for i, v in enumerate(20 + 8 * np.arange(10) + r.random(10) * 14)]; d.line([10, 122, 214, 122], fill='#8f98a0', width=2)
    elif k == 1: d.rectangle([0, 0, 224, 12], fill='#2f5a45'); [d.rectangle([4 + a * 44, 18 + b * 11, 4 + a * 44 + int(12 + r.integers(26)), 23 + b * 11], fill='#58646c' if r.random() > .12 else '#b03a2a') for a in range(5) for b in range(10)]
    elif k == 2: d.rectangle([0, 0, 224, 12], fill='#33465a'); d.rectangle([60, 18, 164, 130], fill='#ffffff'); [d.rectangle([70, 28 + b * 9, 70 + int(50 + r.integers(35)), 31 + b * 9], fill='#6a7278') for b in range(11) if b != 2]
    else: [d.rectangle([20 + int(a), 16 + int(b), 44 + int(a), 34 + int(b)], outline='#33465a', width=2) for a, b in zip(r.integers(0, 170, 9), r.integers(0, 90, 9))]
    with R.frame(x, y, z, yaw): R.box(0, 0, 0, .2, .012, .16, 'plastic', '#22262a', bevel=.003); R.box(0, 0, -.03, .04, .2, .02, 'plastic', '#22262a', bevel=0); R.box(0, .12, 0, w, h, .025, 'plastic', '#181b1e', bevel=.006); R.decal(im, (-w / 2 + .012, .135, .0135), (w / 2 - .012, .135, .0135), (w / 2 - .012, .105 + h, .0135), (-w / 2 + .012, .105 + h, .0135), size=(112, 66), glow=1.5, key=f'scr{seed}')
def island(R, x, z, seed):   # four desks back to back, two and two, their middle at x, z; people sit at z -/+
    r = np.random.default_rng(seed); W = 3.2
    with R.frame(x, 0, z):
        R.box(0, .71, 0, W, .028, 1.56, 'laminate2', '#d6d2c6', bevel=.005); [R.box(a, 0, b, .05, .71, .05, 'paint', '#d8d8d4', bevel=.003) for a in (-W / 2 + .06, 0, W / 2 - .06) for b in (-.72, .72)]; [R.box(0, .64, b, W - .1, .06, .03, 'paint', '#d8d8d4', bevel=0) for b in (-.72, .72)]; R.box(0, .74, 0, W - .06, .36, .03, 'wool', '#5d6f6a', bevel=.008); R.solid(0, 0, 0, W, .76, 1.56, 0, 'wood', cover=True)
        for i, (a, s) in enumerate(((-W / 4, -1), (W / 4, -1), (-W / 4, 1), (W / 4, 1))):
            with R.frame(a, 0, s * .4, PI if s < 0 else 0):
                k = seed * 4 + i; screen(R, -.12, .738, -.2, r.uniform(-.12, .12), k); R.box(-.1, .738, .1, .42, .016, .13, 'plastic', '#d8d9d6' if i % 2 else '#2a2d30', yaw=r.uniform(-.05, .05), bevel=.004); R.box(.2, .738, .12, .055, .025, .09, 'plastic', '#2a2d30', bevel=.01)
                [R.box(.5 + r.random() * .05, .738 + j * .014, -.05 + r.random() * .05, .215, .013, .29, 'paper', ('#efe9da', '#d9c08a', '#c9d3d6')[int(r.integers(3))], yaw=r.uniform(-.15, .15), bevel=0) for j in range(int(r.integers(2, 9)))]
                if i % 2: mug(R, .32, .738, -.12, ('#8e2a22', '#ece6d8', '#24465a')[k % 3])
                elif k % 3 == 0: R.prop('potted_plant_04', -.58, .738, -.2, k, s=.42)
                else: R.box(-.58, .738, -.2, .16, .2, .012, 'walnut', '#3a2a1e', yaw=.3, bevel=.003); R.box(-.578, .753, -.193, .13, .17, .002, 'paper', ('#b9c9d0', '#d8b894')[k % 2], yaw=.3, bevel=0)
                R.box(-.52, .06, .06, .38, .56, .5, 'paint', '#c9cac6', bevel=.006); [R.box(-.52, .1 + j * .18, .315, .34, .165, .01, 'paint', '#d8d9d4', bevel=.003) for j in range(3)]; achair(R, r.uniform(-.1, .1), .72 + r.random() * .22, PI + r.uniform(-.6, .6), ('#23272b', '#3d5148')[seed % 2])
def tower(R, x, y, z, w, d, h, c, n=0): R.box(x, y, z, w, h, d, 'paint', c, bevel=.002); [R.box(x, y + (i + 1) * h / (n + 1), z, w + .004, .003, d + .004, 'paint', '#9a978c', bevel=0) for i in range(n)]
def make():
    R = Room('office', at=(210.6, -1010.75, PI), props=['home', 'food', 'garage'], h=H, name=''); R.hole = dict(w=.02, h=.02); R.inside = (np.array([-X + .05, .05, .25]), np.array([X - .05, H - .05, D - .25])); R.probe = (0, 1.6, 5.6); R.glassy = 6   # (more looks at the windows: they are most of what lights it)
    kw = dict(h=H, th=T, skirt=(.1, GR)); PL = ('paint', '#dcdad2')
    R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], 0, 'wool', '#5b615f'); R.poly([(-CX - .3, 0), (CX + .3, 0), (CX + .3, C0), (-CX - .3, C0)], .004, 'marble', '#c9c2b2'); R.poly([(-X, 0), (X, 0), (X, D), (-X, D)], H, 'paint', '#e9e8e2', up=False); R.solid(0, -.3, D / 2, 2 * X + 1, .3, D + 1, 0, 'stone'); R.solid(0, H, D / 2, 2 * X + 1, .3, D + 1, 0, 'stone')
    # ---- the two glass ends: floor to ceiling, a bronze mullion every metre and a half
    for z, s in ((.1, 1), (D - .1, -1)):
        n = 12; w = 2 * X / n
        for i in range(n + 1): R.box(-X + i * w, 0, z, .07, H, .12, 'paint', BZ, bevel=.004)
        for y, hh in ((0, .1), (H - .12, .12)): R.box(0, y, z, 2 * X, hh, .14, 'paint', BZ, bevel=.004)
        R.solid(0, 0, z, 2 * X, H, .14, 0, 'glass')
        for i in range(n):
            a, b = -X + i * w + .035, -X + (i + 1) * w - .035
            if s < 0: a, b = b, a
            R.glass((b, .1, z), (a, .1, z), (a, H - .12, z), (b, H - .12, z)); R.window((a, .1, z), (b, .1, z), (b, H - .12, z), (a, H - .12, z), sky=.8)
        R.box(0, H - .16, z + s * .16, 2 * X - .1, .1, .12, 'paint', '#c9c8c0', bevel=.004); R.box(0, H - .16 - .32, z + s * .16, 2 * X - .16, .32, .008, 'wool', '#cfcabb', bevel=0)   # blinds, drawn up
    # ---- the long sides: the tower's piers with a tall window between each two
    for s in (1, -1):
        hs = [];
        for i in range(10): m = 2.0 + i * 1.99; hs.append((m - .56, m + .56))
        L = [(a, b, .3, 2.95, 'win') for a, b in hs]
        if s > 0: R.wall((X, D), (X, 0), *PL, **kw, holes=[(D - b, D - a, *q) for a, b, *q in L], jamb=('paint', BZ), solid='stone')
        else: R.wall((-X, 0), (-X, D), *PL, **kw, holes=L, jamb=('paint', BZ), solid='stone')
        for a, b in hs:
            m = (a + b) / 2; g = s * (X + .05); R.box(g, .3, m, .03, 2.65, .04, 'paint', BZ, bevel=0); R.box(s * (X - .04), .27, m, .2, .03, 1.24, 'marble', '#d8d2c4', bevel=.004); R.solid(g, .3, m, .08, 2.65, 1.1, 0, 'glass'); p, q = (a, b) if s > 0 else (b, a)
            R.glass((g, .3, p), (g, .3, q), (g, 2.95, q), (g, 2.95, p)); R.window((s * X, .3, q), (s * X, .3, p), (s * X, 2.95, p), (s * X, 2.95, q), sky=.7)
    # ---- the core: elevators to the south, the machine room to the north
    dv = 1.45; R.wall((-CX, C0), (CX, C0), 'marble', '#8a8272', h=H, th=T); R.wall((-CX, C1), (-CX, C0), 'walnut', '#8a6545', h=H, th=T); R.wall((CX, C0), (CX, C1), 'walnut', '#8a6545', h=H, th=T); du = 1.6; R.wall((CX, C1), (-CX, C1), *PL, **kw, holes=[(CX + du - .46, CX + du + .46, 0, 2.12, 'nojamb')]); frame(R, -du, C1 - .03, 0, .92, 2.12, .14, GR, arch=.06); door(R, 'machines', -du, C1 - .03, 0, .9, 2.08, 'steel', '#8f9694', 'paint', side=1, swing=1.5)
    for s in (-1, 1): [R.box(s * dv + q * .27, .01, C0 - .03, .53, 2.3, .04, 'paint', '#a58c62', bevel=.004) for q in (-1, 1)]; [R.box(s * dv + q * .62, 0, C0 - .035, .16, 2.4, .07, 'marble', '#3a352e', bevel=.006) for q in (-1, 1)]; R.box(s * dv, 2.31, C0 - .035, 1.4, .17, .07, 'marble', '#3a352e', bevel=.006); R.solid(s * dv, 0, C0 - .04, 1.4, 2.4, .08, 0, 'metal')
    R.box(0, 1.05, C0 - .01, .1, .22, .02, 'brass', bevel=.004); R.box(0, 1.17, C0 - .024, .035, .035, .01, 'paint', '#fff0c8', glow=2, bevel=0)
    im, d = pic(560, 90, '#3a352e'); text(d, (280, 46), 'H A L E   M E R I D I A N', font('RobotoCondensed', 40, 500), '#d8b878'); R.box(0, 2.62, C0 - .02, 2.9, .4, .03, 'paint', '#3a352e', bevel=.004); wallpic(R, im, 0, 2.82, C0 - .036, 2.5, .36, PI, off=.002); im, d = pic(70, 70, '#3a352e'); text(d, (35, 35), '48', font('RobotoCondensed', 46, 600), '#d8b878'); wallpic(R, im, 0, 1.62, C0 - .002, .3, .3, PI)
    for x, z0, z1, s in ((CX, C0, C1, 1), (-CX, C0, C1, -1), (XM, ZN + .1, D - .25, -1), (XM + T, ZN + .1, D - .25, 1)):   # the joints of the panels
        n = round((z1 - z0) / .9); [R.box(x + s * .002, .1, z0 + (z1 - z0) * i / n, .006, H - .1, .012, 'paint', '#2a1c12', bevel=0) for i in range(1, n)]; [R.box(x + s * .002, y, (z0 + z1) / 2, .006, .012, z1 - z0, 'paint', '#2a1c12', bevel=0) for y in (1.05, 2.45)]
    # ---- the front desk, with all of downtown behind it
    R.box(0, 0, 2.7, 3.0, 1.06, .1, 'marble', '#4a443a', bevel=.008); R.box(0, 1.06, 2.62, 3.1, .04, .36, 'marble', '#d8d2c4', bevel=.008); [R.box(s * 1.45, 0, 2.3, .1, 1.06, .8, 'marble', '#4a443a', bevel=.008) for s in (-1, 1)]; R.box(0, .72, 2.28, 2.8, .03, .72, 'walnut', OAK, bevel=.004); R.box(0, .1, 2.756, 2.9, .02, .012, 'paint', '#ffe2b0', glow=3, bevel=0); R.solid(0, 0, 2.4, 3.1, 1.1, .9, 0, 'stone', cover=True)
    screen(R, .55, .75, 2.4, PI + .25, 41); R.box(.5, .75, 2.12, .42, .016, .13, 'plastic', '#2a2d30', bevel=.004); achair(R, .1, 1.45, .1); R.box(-.5, .75, 2.25, .2, .05, .22, 'plastic', '#22262a', bevel=.01); R.box(-.56, .8, 2.25, .06, .04, .21, 'plastic', '#22262a', bevel=.012)
    R.lathe([(0, 0), (.07, 0), (.1, .12), (.07, .26), (.055, .3)], -1.15, 1.1, 2.6, 'enamel', '#e9e6dc', 18); rr = np.random.default_rng(5)
    for i in range(9): a = i * 2.4; q = .1 + .05 * (i % 3); p = (-1.15 + math.cos(a) * q, 1.62 + .1 * (i % 3), 2.6 + math.sin(a) * q); R.tube([(-1.15, 1.36, 2.6), p], .004, 'paint', '#4d6b3a', n=4); R.lathe([(0, -.03), (.04, 0), (.05, .035), (.02, .05)], *p, 'paint', '#f4f1ea' if i % 4 else '#c98a94', 9)
    with R.frame(.0, 1.1, 2.6), R.part('loot.parcel', (0, 0, 0), kind='thing'): R.box(1.05, 0, 0, .3, .1, .22, 'paper', '#e9e2cf', yaw=.2, bevel=.003); R.box(1.05, .0, 0, .306, .101, .03, 'paint', '#7c2f2a', yaw=.2, bevel=0)
    for s in (-1, 1): R.box(s * 2.55, 0, 4.9, .5, .4, 1.7, 'leather', '#2b2420', bevel=.05); R.solid(s * 2.55, 0, 4.9, .5, .42, 1.7, 0, 'cloth')
    # ---- the desks
    for i, (x, z) in enumerate(((6.4, 2.3), (6.4, 6.0), (6.4, 9.7), (-6.4, 2.3), (-6.4, 6.0))): island(R, x, z, i + 1)
    for s in (-1, 1): R.box(s * 3.55, 0, 2.0, .3, 1.15, 2.2, 'walnut', '#6d4f37', bevel=.006); R.solid(s * 3.55, 0, 2.0, .3, 1.15, 2.2, 0, 'wood', cover=True); [R.prop('potted_plant_04', s * 3.55, 1.12, z, z * 3, s=.75) for z in (1.2, 2.0, 2.8)]
    # ---- the coffee corner: a counter along the core, a tall table
    q = -CX - .32; R.box(q, 0, 10.6, .6, .9, 3.2, 'paint', '#33493d', bevel=.006); [R.box(q - .305, .08, 9.2 + i * .8, .014, .76, .76, 'paint', '#3d5648', bevel=.006) for i in range(4)]; R.box(q, .9, 10.6, .64, .04, 3.24, 'marble', '#ece8de', bevel=.006); R.solid(q, 0, 10.6, .64, .95, 3.24, 0, 'wood', cover=True); [R.box(q + .15, y, 10.6, .28, .035, 3.0, 'walnut', OAK, bevel=.004) for y in (1.5, 1.95)]
    [mug(R, q + .12, 1.535, 9.3 + i * .16, ('#ece6d8', '#24465a', '#b98f45', '#7c2f2a')[i % 4], False) for i in range(16)]; [R.box(q + .12, 1.985, 9.4 + i * .3, .2, .26, .2, 'paper', ('#b98f45', '#5a6a5c', '#7c2f2a')[i % 3], bevel=.008) for i in range(8)]
    R.box(q + .05, .94, 9.7, .42, .42, .5, 'paint', '#23272b', bevel=.02); R.box(q - .12, 1.0, 9.7, .16, .02, .4, 'steel', bevel=0); [R.tube([(q - .12, 1.2, z), (q - .12, 1.13, z)], .02, 'chrome', n=8) for z in (9.6, 9.8)]; R.prop('vintage_microwave', q + .02, .94, 11.7, -PI / 2, s=.9); R.prop('croissant', q - .1, .955, 10.7, .4); R.prop('carrot_cake', q, .94, 10.35, 1); plate(R, q - .1, .94, 10.7)
    R.cyl(-6.4, 0, 9.9, .26, .02, 'paint', '#23272b', n=20); R.cyl(-6.4, .02, 9.9, .035, 1.0, 'chrome', n=10); R.cyl(-6.4, 1.02, 9.9, .48, .035, 'walnut', OAK, n=28); R.solid(-6.4, 0, 9.9, .7, 1.05, .7, 0, 'wood', cover=True); [stool(R, -6.4 + math.cos(a) * .85, 9.9 + math.sin(a) * .85, '#33493d') for a in (.6, 2.6, 4.7)]; mug(R, -6.25, 1.055, 9.85, '#ece6d8'); R.box(-6.55, 1.055, 9.95, .3, .004, .4, 'paper', '#e6e2d4', yaw=.3, bevel=0)
    R.prop('potted_plant_01', -8.5, 0, 12.2, .5, s=1.1); R.prop('potted_plant_01', 8.5, 0, 12.6, 2.5, s=1.1); cabinet(R, 3.02 + .02, 9.6, PI / 2, 5, '#8d9591', 1.1); R.box(3.35, 1.1, 9.6, .62, .03, 2.4, 'walnut', OAK, bevel=.004)
    # the printer, and what came out of it
    R.box(3.4, 0, 12.0, .62, .95, .7, 'paint', '#c9cac6', bevel=.015); R.box(3.4, .95, 12.0, .66, .13, .74, 'plastic', '#33373b', bevel=.015); R.box(3.82, .72, 12.0, .24, .02, .36, 'plastic', '#33373b', bevel=0); R.box(3.82, .74, 12.0, .2, .03, .29, 'paper', '#f2eee2', yaw=.06, bevel=0); R.solid(3.45, 0, 12.0, .72, 1.1, .74, 0, 'metal', cover=True)
    # ---- pictures on the core: buildings that were, with the dates they went
    [hang(R, k, CX, 1.75, z, .8, 1.0, PI / 2, i + 3, 'black', label=False) for i, (k, z) in enumerate((('blocks', 8.9), ('stripes', 10.1)))]; hang(R, 'city', -CX, 1.75, 8.3, 1.2, .9, -PI / 2, 21, 'black', label=False)
    # ---- the machine room: shut off behind steel, the fuses, a rack that hums, what the cleaners keep
    MZ = C0 + 1.9; W2 = ('paint', '#b9bdb8')
    R.poly([(-CX + T, MZ), (CX - T, MZ), (CX - T, C1 - T), (-CX + T, C1 - T)], .005, 'lino', '#8d9290')
    # its four walls, seen from within (inside on the left)
    R.wall((CX - T, MZ), (-CX + T, MZ), *W2, h=H, th=T); R.wall((-CX + T, MZ), (-CX + T, C1 - T), *W2, h=H, th=.02); R.wall((CX - T, C1 - T), (CX - T, MZ), *W2, h=H, th=.02); R.wall((-CX + T, C1 - T), (CX - T, C1 - T), *W2, h=H, th=.005, holes=[(CX - T - du - .46, CX - T - du + .46, 0, 2.12, 'nojamb')])
    for i in range(3):
        x = 2.55 - i * .62; R.box(x, 0, MZ + .5, .6, 2.05, .9, 'paint', '#1d2022', bevel=.008); R.solid(x, 0, MZ + .5, .6, 2.05, .9, 0, 'metal')
        for j in range(12): R.box(x, .12 + j * .155, MZ + .955, .5, .13, .012, 'paint', '#2f3438', bevel=.002); [R.box(x - .2 + k * .03, .17 + j * .155, MZ + .963, .012, .012, .004, 'paint', ('#5fe08a', '#f0b43c', '#5fb0f0')[(i + j * 3 + k) % 3], glow=3, bevel=0) for k in range(4)]
    R.prop('power_box_01', CX - T - .02, 1.4, 12.0, -PI / 2); rack(R, -CX + T + .3, 10.5, PI / 2, 1.7, .45, 2.0, 4); [cardbox(R, -CX + .36, y, 9.95 + i * .5, .34, .26, .4, .05 * i, label='') for i in range(3) for y in (.16, .78)]; R.prop('all_purpose_cleaner', -CX + .35, 1.42, 10.1, .3); R.point('fuse', CX - T - .1, 1.4, 12.0, -PI / 2, kind='switch')
    # ---- the glass wall across the north end: bronze posts, two glass doors, a stripe so that nobody walks into it
    dA, dB = -1.6, 3.2
    for x0, x1 in ((-X, dA - .48), (dA + .48, XM - .05), (XM + .05, dB - .48), (dB + .48, X)):
        n = max(1, round((x1 - x0) / 1.5)); w = (x1 - x0) / n; [R.box(x0 + i * w, 0, ZN, .05, H, .08, 'paint', BZ, bevel=.003) for i in range(n + 1)]; m = (x0 + x1) / 2; R.box(m, 0, ZN, x1 - x0, .08, .08, 'paint', BZ, bevel=0); R.solid(m, 0, ZN, x1 - x0, H, .08, 0, 'glass', see=True)
        for i in range(n): a, b = x0 + i * w + .025, x0 + (i + 1) * w - .025; R.glass((a, .08, ZN), (b, .08, ZN), (b, H - .1, ZN), (a, H - .1, ZN)); R.box((a + b) / 2, 1.05, ZN, b - a, .035, .004, 'paper', '#e9e6dc', bevel=0); R.box((a + b) / 2, 1.13, ZN, b - a, .012, .004, 'paper', '#e9e6dc', bevel=0)
    R.box(0, H - .1, ZN, 2 * X, .1, .1, 'paint', BZ, bevel=.003); [R.box(x, 2.2, ZN, .96, .05, .07, 'paint', BZ, bevel=0) for x in (dA, dB)]; [R.glass((x - .46, 2.25, ZN), (x + .46, 2.25, ZN), (x + .46, H - .1, ZN), (x - .46, H - .1, ZN)) for x in (dA, dB)]; [R.solid(x, 2.2, ZN, .96, 1, .07, 0, 'glass', see=True) for x in (dA, dB)]
    door(R, 'corner', dA, ZN, 0, .92, 2.16, 'panel', '#3a2a1e', 'walnut', side=1, swing=1.5, lock='Mr. Hale’s office. Locked'); door(R, 'meeting', dB, ZN, 0, .92, 2.16, 'panel', '#3a2a1e', 'walnut', side=-1, swing=1.5)
    im, d = pic(300, 70, '#3a352e'); text(d, (150, 36), 'V. HALE', font('RobotoCondensed', 34, 500), '#d8b878'); wallpic(R, im, dA + .74, 1.6, ZN - .042, .36, .084, PI, off=.004)
    # between the two rooms
    R.wall((XM + T, ZN + .05), (XM + T, D - .2), 'walnut', '#8a6545', h=H, th=T); R.wall((XM, D - .2), (XM, ZN + .05), 'walnut', '#8a6545', h=H, th=T, solid=None)
    # ---- the meeting room: a table for ten, and on it Canal Street as it is going to be
    MX = (XM + X) / 2 + .1; MM = 18.0; R.box(MX, .7, MM, 1.5, .05, 5.0, 'walnut', '#4a3526', bevel=.012); [R.box(MX, 0, MM + o, .7, .7, .12, 'paint', '#23272b', bevel=.008) for o in (-1.7, 1.7)]; R.solid(MX, 0, MM, 1.5, .76, 5.0, 0, 'wood', cover=True); [achair(R, MX + s * 1.05, MM - 1.8 + i * .9, -s * PI / 2 + .12 * ((i * 7) % 3 - 1), '#2b2420') for s in (-1, 1) for i in range(5)]
    R.box(MX, .75, MM + .2, 1.2, .03, 2.0, 'paint', '#efece2', bevel=.004); rr = np.random.default_rng(11)
    for i in range(5):
        for j in range(8):
            x, z = MX - .5 + i * .25, MM - .68 + j * .25
            if i in (1, 2, 3) and j in (3, 4): continue
            for a in (-.045, .045): tower(R, x + a, .78, z, .082, .2, .06 + .1 * rr.random(), '#f4f2ea')
    for x, z, h in ((-.12, .2, .62), (.12, .26, .86), (.02, .12, .4)): tower(R, MX + x, .78, MM + z, .13, .13, h, '#23272b', 9)
    [R.lathe([(0, 0), (.02, .015), (.022, .035), (0, .05)], MX - .45 + i * .11, .78, MM + .2, 'paint', '#7c9a5c', 6) for i in range(9)]; im, d = pic(420, 60, '#23272b'); text(d, (210, 31), 'CANAL STREET CENTER', font('RobotoCondensed', 30, 500), '#d8b878'); q0 = MM - .82; R.decal(im, (MX + .42, .7815, q0), (MX - .42, .7815, q0), (MX - .42, .7815, q0 + .12), (MX + .42, .7815, q0 + .12))
    im, d = pic(480, 270, '#10161c'); text(d, (240, 48), 'PHASE ONE', font('RobotoCondensed', 34, 600), '#e9d9b0'); [d.rectangle([60 + i * 64, 230 - v, 104 + i * 64, 230], fill='#d9a040' if i < 5 else '#7a828a') for i, v in enumerate((40, 62, 90, 118, 150, 165))]; d.line([50, 232, 440, 232], fill='#7a828a', width=2); R.box(XM + T + .03, 1.0, MM, .05, 1.25, 2.15, 'plastic', '#101214', bevel=.01); wallpic(R, im, XM + T + .056, 1.625, MM, 2.08, 1.17, PI / 2, off=.002, glow=1.6)
    # ---- the corner office
    R.box(-4.6, .006, 18.2, 5.2, .012, 4.4, 'rug', '#39433f', bevel=.004); R.box(-4.6, .017, 18.2, 4.6, .006, 3.8, 'rug', '#8b8063', bevel=0); R.box(-4.6, .022, 18.2, 4.3, .005, 3.5, 'rug', '#39433f', bevel=0)
    with R.frame(-4.6, 0, 19.4, PI):
        R.box(0, .7, 0, 2.5, .06, 1.1, 'walnut', '#4a3022', bevel=.012); [R.box(s * .92, 0, 0, .5, .7, .95, 'walnut', '#4a3022', bevel=.008) for s in (-1, 1)]; R.box(0, .12, .38, 1.4, .58, .04, 'walnut', '#573826', bevel=.004); [R.box(s * .92, .06 + j * .21, -.485, .42, .19, .012, 'walnut', '#5d3d2a', bevel=.005) for s in (-1, 1) for j in range(3)]; R.box(0, .761, .02, 1.3, .004, .7, 'leather', '#24382f', bevel=0); R.solid(0, 0, 0, 2.5, .78, 1.1, 0, 'wood', cover=True); desk_lamp(R, -.95, .76, .1, 2.6)
        with R.frame(.35, .766, -.1), R.part('loot.laptop', (0, 0, 0), kind='thing'): R.prop('classic_laptop', 0, 0, 0, 0, s=.75)
        with R.frame(.95, .762, .15), R.part('loot.pens', (0, 0, 0), kind='thing'): R.box(0, 0, 0, .3, .03, .12, 'marble', '#23272b', bevel=.004); [R.tube([(s * .08, .03, 0), (s * .11, .17, -.05)], .007, 'brass', '#d8b060', n=8) for s in (-1, 1)]; R.lathe([(0, .03), (.03, .03), (.028, .06), (0, .07)], 0, 0, 0, 'brass', '#d8b060', 12)
        [R.box(-.35 + i * .02, .766 + i * .003, .05, .215, .003, .29, 'paper', '#f2eee2', yaw=.2 - .1 * i, bevel=0) for i in range(4)]
    achair(R, -4.6, 20.45, PI, '#3a2418'); [R.prop('modern_arm_chair_01', -4.6 + s * 1.0, 0, 17.4, s * -.25, solid='cloth', cover=True) for s in (-1, 1)]
    # against the panelled wall: a low cabinet, the picture on its hinge and the safe behind it, two lamps on it
    CXW = XM - T - .28; R.box(CXW, 0, 17.6, .5, .72, 3.0, 'walnut', '#4a3022', bevel=.008); [R.box(CXW - .256, .06, 16.48 + i * .75, .012, .6, .7, 'walnut', '#5d3d2a', bevel=.006) for i in range(4)]; R.solid(CXW, 0, 17.6, .5, .74, 3.0, 0, 'wood', cover=True); safebox(R, XM - T, 17.6, -PI / 2, .72); hang(R, 'night', XM - T, 1.75, 16.5, .9, .7, -PI / 2, 9, 'black', label=False); hang(R, 'city', XM - T, 1.75, 18.75, .9, .7, -PI / 2, 31, 'black', label=False)
    R.prop('wine_bottles_01', CXW, .72, 18.8, 0); R.lathe([(0, 0), (.04, 0), (.05, .1), (.03, .17), (.018, .2), (.03, .24)], CXW, .72, 16.45, 'enamel', '#c9a06a', 14); R.prop('potted_plant_01', .1, 0, 20.9, 1.3, s=1.15)
    # a strip of green with a hole in it: what an afternoon at the top is for
    R.box(-8.0, .004, 18.3, .5, .016, 3.6, 'wool', '#31533a', bevel=.003); R.cyl(-8.0, .02, 19.8, .055, .002, 'paint', '#0d0f10', n=16); [R.lathe([(0, 0), (.015, .006), (.0213, .0213), (.015, .036), (0, .0426)], -8.0 + a, .02, 16.9 + b, 'paint', '#f6f4ee', 10) for a, b in ((0, 0), (.1, .1), (-.09, .16))]; R.tube([(-8.45, .02, 17.2), (-8.98, .9, 17.25)], .008, 'chrome', None, n=6); R.box(-8.42, .02, 17.2, .1, .03, .035, 'steel', '#c9a060', yaw=.2, bevel=.004)
    # ---- light: long lines of it over the desks, points at the front, warm in the corner office
    for x, z0, z1 in ((6.4, .9, 12.6), (-6.4, .9, 12.6), (0, 13.1, 14.2)):
        if x: [(R.box(x, H - .5, z, .1, .05, 3.3, 'paint', '#d8d8d2', bevel=.004), R.lamp((x - .04, H - .502, z - 1.6), (x + .04, H - .502, z - 1.6), (x + .04, H - .502, z + 1.6), (x - .04, H - .502, z + 1.6), 16, '#fff1dc', glow=3), [R.tube([(x, H, z + o), (x, H - .45, z + o)], .003, 'steel', n=4) for o in (-1.3, 1.3)]) for z in (2.3, 6.0, 9.7)]
        else: [downlight(R, a, H, 13.7, 3.4) for a in (-7.4, -4.6, -1.6, 1.0, 3.2, 6.0, 8.2)]
    [downlight(R, x, H, z, 4.2) for x in (-2.2, 0, 2.2) for z in (1.4, 4.0, 6.3)]; [downlight(R, a, H, 1.2, 2.2) for a in (-4.4, 4.4)]; pendant(R, -6.4, H, 9.9, 1.0, .15, '#33493d', 1.8); [R.spot((q - .1, 1.48, z), (.05, -1, 0), 1.5, '#ffe2b4', 130, .8, r=.1) for z in (9.6, 11.4)]
    strip(R, 0, H, 11.1, PI / 2, 1.2, 7); [downlight(R, MX + s * .5, H, z, 4.0) for s in (-1, 1) for z in (15.8, 17.6, 19.4)]; [downlight(R, x, H, z, 4.2, '#ffd8a4') for x in (-7.6, -4.6, -1.6) for z in (15.9, 18.2, 20.4)]; [R.spot((XM - 1.1, H - .06, z), (.6, -.75, 0), 5, '#fff0d6', 38, .5, r=.05) for z in (16.5, 18.75)]
    # after hours: every third lamp, the desk lamp, the city
    for x, z in ((6.4, 6.0), (-6.4, 2.3), (0, 5.2), (0, 13.7), (MX, 17.6)): R.spot((x, H - .1, z), (0, -1, 0), 1.7, '#ffe6c0', 150, .8, r=.15, group='B')
    R.spot((-3.65, 1.1, 19.3), (0, -1, 0), 2.6, '#ffd9a0', 130, .8, r=.08, group='B'); R.spot((-4.6, H - .1, 18.0), (0, -1, 0), 1.3, '#ffd8a4', 150, .8, r=.15, group='B')
    camera(R, 'cam', .4, 2.75, C0 - .06, PI, .3); exitsign(R, -du, 2.5, C1 + .02, 0)
    for n, x, z, yw in (('step', 0, 6.2, PI), ('lift', -dv, 6.75, 0), ('lift2', dv, 6.75, 0), ('clerk', .1, 1.75, 0), ('parcel', 1.0, 3.3, PI), ('laptop', -5.0, 20.5, PI), ('pens', -5.75, 20.4, PI), ('safe', XM - .95, 17.6, PI / 2), ('cornerdoor', dA, ZN - .65, 0), ('cornerin', dA, ZN + .75, PI), ('plan', MX - 1.0, 15.0, .6), ('meetdoor', dB, ZN - .7, 0), ('copier', 4.3, 12.0, -PI / 2), ('coffee', -4.15, 10.4, PI / 2), ('guard', -4.6, 13.7, PI / 2), ('window', 4.4, 13.7, 0), ('park', -2.4, 21.2, 0), ('machines', -du, 13.7, PI)): R.point(n, x, 0, z, yw, kind='stand')
    return R
