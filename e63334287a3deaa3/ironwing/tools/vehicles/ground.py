# Ironwing ground models: airfield and base structures (each with a wrecked version), trees, and munitions.
# Blender frame as lib.py (forward -Y, up +Z). Footprints match the gameplay boxes in js/units.js (BOX).
# Node layout (glTF, game frame):
#   <kind>            root, origin on the ground at the centre
#     <kind>_live     intact       <kind>_dead   wrecked, hidden until destroyed
#     <kind>_lod1, <kind>_deadlod1   plainer copies of the two, which the game merges into one far mesh each
#     aa/flak: <kind>_turret0 (yaw pivot) > <kind>_gun0 (pitch pivot, barrels along -Y = game +Z)
#     radar: <kind>_antenna (spins about the vertical)
#   palm0, palm1, tree0..2, bush0     vegetation (bark, leaf)      mun_bomb, mun_rocket, mun_torpedo     munitions
# The shapes are collected by kit.py; all ten structures share one texture set, tex_ground (groundpaint.py).
import math, os, random, time
import bpy
from mathutils import Matrix, Vector
import lib
from lib import lathe, cyl, sweep, plate, rot, join, part, empty, decimate
from kit import Kit, rrect, grow
from ships import sailor, lerp

OLIVE, OLIVE2, GREY, DARK, CONC, WOOD, BAG, EARTH, GLASS, STEEL = '#6b6f52', '#575c44', '#8d9094', '#33363a', '#a7a397', '#7d6b52', '#b3a077', '#7f7355', '#1d252c', '#6f7376'
KINDS = ['hangar', 'fuel', 'aa', 'flak', 'radar', 'tower', 'barracks', 'bunker', 'depot', 'raft']
STEP = 80                      # metres between the structures while they are baked (groundpaint.py reads places by it)

# ------------------------------------------------------------------ parts
def soldier(k, x, y, z, rz=0, lean=0): sailor(k, x, y, z, rz, lean, vest=k.rnd.choice(['#7c7350', '#6d6a48', '#8a8058']), trousers='#5d5a40', sleeve='#7c7350', hat='#565b44')

def bag(k, x, y, z, rz, l=0.74, w=0.4, h=0.26):
    """One sandbag: a six-sided pillow, pinched at the ends."""
    V, F = [], []; j = k.rnd.uniform(-0.03, 0.03)
    for u, f in ((-0.5, 0.62), (-0.36, 1.0), (0.36, 1.0), (0.5, 0.62)):
        for a in range(6): t = math.pi / 3 * a; V.append((u * l, math.cos(t) * w / 2 * f, math.sin(t) * h * 0.62 * f + j))
    for i in range(3):
        for a in range(6): b = (a + 1) % 6; F.append([i * 6 + a, i * 6 + b, i * 6 + 6 + b, i * 6 + 6 + a])
    F += [[0, 5, 4, 3, 2, 1], [18, 19, 20, 21, 22, 23]]
    with k.at(x, y, z, rz=rz + k.rnd.uniform(-5, 5), ry=k.rnd.uniform(-3, 3)): k.put(V, F, 'bag', k.rnd.choice([BAG, '#a89469', '#bba97f']))

def bagwall(k, pts, h=1.0, closed=False, gap=None):
    """Courses of sandbags along a path of points, each course laid over the joints of the one below."""
    P = [Vector((*p, 0)) for p in pts]; P = P + [P[0]] if closed else P; rows = max(1, round(h / 0.25)); segs = [(a, b, (b - a).length) for a, b in zip(P, P[1:])]; total = sum(s[2] for s in segs)
    n = max(1, round(total / 0.7))
    for r in range(rows):
        for i in range(n):
            d = total * ((i + 0.5 * (r % 2) + 0.25) / n) % total
            if gap and gap[0] < d / total < gap[1]: continue
            for a, b, l in segs:
                if d <= l or (a, b, l) == segs[-1]: break
                d -= l
            p = a.lerp(b, min(1, d / l)); bag(k, p.x, p.y, 0.13 + r * 0.235, math.degrees(math.atan2(b.y - a.y, b.x - a.x)), total / n * 1.04)

def bagring(k, R, h, gap=None, n=20):
    pts = [(math.cos(2 * math.pi * i / n) * R, math.sin(2 * math.pi * i / n) * R) for i in range(n)]; bagwall(k, pts, h, True, gap)
    with k.big(): k.put(*ring_solid(R - 0.17, R + 0.17, h * 0.96, 16, gap), 'bag', '#a08d64')

def ring_solid(r0, r1, h, n, gap=None):
    V, F = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, z in ((r0, 0), (r1, 0), (r1, h), (r0, h)): V.append((math.cos(a) * r, math.sin(a) * r, z))
    for i in range(n):
        if gap and gap[0] <= (i + 0.5) / n <= gap[1]: continue
        j = (i + 1) % n
        for q in range(4): p = (q + 1) % 4; F.append([i * 4 + q, j * 4 + q, j * 4 + p, i * 4 + p])
    return V, F

def mound(k, prof, n=20, col=EARTH, zone='earth', sx=1, sy=1, rough=0.18, seed=3):
    """A bank of earth: a turned profile with its surface pushed about."""
    rnd = random.Random(seed); V, F = [], []; m = len(prof)
    for i in range(n):
        a = 2 * math.pi * i / n
        for j, (r, z) in enumerate(prof): q = rnd.uniform(-rough, rough) * (0 < z); V.append((math.cos(a) * r * sx * (1 + q * 0.12), math.sin(a) * r * sy * (1 + q * 0.12), max(0, z + q)))
    for i in range(n):
        for j in range(m - 1): b = (i + 1) % n; F.append([i * m + j, b * m + j, b * m + j + 1, i * m + j + 1])
    if prof[-1][0] > 0.01: F.append([i * m + m - 1 for i in range(n)])
    with k.big(): k.put(V, F, zone, col)

def rubble(k, hx, hy, h=1.0, n=None, col=('#5c564d', '#4a4641', '#6d665a'), big=1.0):
    """What is left: a scorched patch, a low heap, broken blocks and charred beams."""
    rnd = k.rnd; R = max(hx, hy)
    mound(k, [(R * 1.25, 0.0), (R * 1.0, 0.05), (R * 0.55, h * 0.22), (R * 0.2, h * 0.34)], 18, '#1f1c19', 'char', hx / R, hy / R, 0.25, rnd.randint(1, 99))
    for i in range(n or int(12 + hx * hy * 0.12)):
        s = rnd.uniform(0.35, 1.3) * big; a, b, c = s, s * rnd.uniform(0.5, 1.4), s * rnd.uniform(0.25, 0.7); x, y = rnd.uniform(-1, 1) * hx * 0.95, rnd.uniform(-1, 1) * hy * 0.95
        V = [(p * a / 2 * rnd.uniform(0.7, 1.1), q * b / 2 * rnd.uniform(0.7, 1.1), r * c / 2 * rnd.uniform(0.7, 1.1)) for r in (-1, 1) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        with k.big(s > 0.9 * big), k.at(x, y, c * 0.3 + h * 0.2 * (1 - (x / hx) ** 2) * (1 - (y / hy) ** 2), rz=rnd.uniform(0, 360), rx=rnd.uniform(-30, 30), ry=rnd.uniform(-25, 25)):
            k.put(V, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'conc' if rnd.random() < 0.7 else 'char', rnd.choice(col))
    for i in range(6):
        l = rnd.uniform(1.6, max(2.4, R * 0.7))
        with k.at(rnd.uniform(-0.8, 0.8) * hx, rnd.uniform(-0.8, 0.8) * hy, 0.35, rz=rnd.uniform(0, 360), rx=rnd.uniform(4, 34)): k.box((0, 0, 0), (0.2, l, 0.24), 'char', '#231f1c')

def window(k, x, y, z, w, h, face, sill=True, frame='#c9c4b4', panes=2):
    """A glazed window with a frame, glazing bars and a sill, standing on a wall that looks along `face`."""
    with k.at(x, y, z, rz={'y': 180, '-y': 0, 'x': 90, '-x': -90}[face]):
        k.box((0, -0.02, h / 2), (w, 0.06, h), 'glass', GLASS)
        for q in (1, -1): k.box((q * w / 2, -0.05, h / 2), (0.1, 0.12, h + 0.1), 'wood', frame)
        k.box((0, -0.05, h), (w + 0.1, 0.12, 0.1), 'wood', frame); k.box((0, -0.05, h / 2), (w, 0.08, 0.05), 'wood', frame)
        for i in range(1, panes): k.box((-w / 2 + w * i / panes, -0.05, h / 2), (0.05, 0.08, h), 'wood', frame)
        if sill: k.box((0, -0.12, -0.05), (w + 0.3, 0.28, 0.1), 'conc', '#bcb7a8')

def doorway(k, x, y, z, w, h, face, col='#5d5240'):
    with k.at(x, y, z, rz={'y': 180, '-y': 0, 'x': 90, '-x': -90}[face]):
        k.box((0, -0.03, h / 2), (w, 0.08, h), 'wood', col)
        for q in (1, -1): k.box((q * (w / 2 + 0.05), -0.06, h / 2), (0.12, 0.14, h + 0.1), 'wood', '#c9c4b4')
        k.box((0, -0.06, h + 0.05), (w + 0.24, 0.14, 0.12), 'wood', '#c9c4b4'); k.box((w * 0.34, -0.12, h * 0.48), (0.06, 0.08, 0.16), 'dark', DARK)

def drum(k, x, y, z=0, col='#4a5240', lying=None):
    with k.at(x, y, z, rz=lying or 0, rx=90 if lying is not None else 0): k.lathe([(0.29, 0), (0.29, 0.29), (0.31, 0.3), (0.29, 0.31), (0.29, 0.58), (0.31, 0.59), (0.29, 0.6), (0.29, 0.88)], 10, 'paint', col)

def crate(k, x, y, z, w=1.0, l=0.8, h=0.7, rz=0, col='#8a7550'):
    with k.at(x, y, z, rz=rz):
        k.box((0, 0, h / 2), (w - 0.06, l - 0.06, h - 0.06), 'plank', col)
        for q in (1, -1):
            for r in (0.06, h - 0.06): k.box((0, q * l / 2, r), (w, 0.05, 0.12), 'plank', '#75623f'); k.box((q * w / 2, 0, r), (0.05, l, 0.12), 'plank', '#75623f')
            for s in (1, -1): k.box((s * (w / 2 - 0.06), q * l / 2, h / 2), (0.12, 0.06, h), 'plank', '#75623f')

def netting(k, plan, z, sag=0.5, poles=True):
    """A camouflage net on poles, with rags of cloth tied in it."""
    cx, cy = sum(p[0] for p in plan) / len(plan), sum(p[1] for p in plan) / len(plan); n = len(plan)
    for i in range(n):
        a, b = plan[i], plan[(i + 1) % n]; k.net((*a, z), (*b, z), (cx, cy, z + sag), (cx, cy, z + sag))
        if poles: k.cyl((a[0], a[1], 0), (a[0] * 0.98 + cx * 0.02, a[1] * 0.98 + cy * 0.02, z + 0.1), 0.05, 0.04, 5, 'wood', WOOD)
    for i in range(int(n * 9)):
        t, u = k.rnd.random(), k.rnd.random() ** 0.6; j = k.rnd.randrange(n); a, b = plan[j], plan[(j + 1) % n]; x, y = lerp(a[0], b[0], t), lerp(a[1], b[1], t); x, y = lerp(cx, x, u), lerp(cy, y, u); zz = z + sag * (1 - u) + 0.03; r = k.rnd.uniform(0.25, 0.7)
        with k.at(x, y, zz, rz=k.rnd.uniform(0, 360), rx=k.rnd.uniform(-14, 14)), k.big(i % 2 == 0): k.put([(-r, -r * 0.4, 0), (r * 0.8, -r * 0.5, 0), (r, r * 0.5, 0.04), (-r * 0.7, r * 0.6, 0.02), (-r, -r * 0.4, -0.02), (r * 0.8, -r * 0.5, -0.02), (r, r * 0.5, 0.02), (-r * 0.7, r * 0.6, 0)], [[0, 1, 2, 3], [7, 6, 5, 4]], 'canvas', k.rnd.choice(['#5a6240', '#6d6a48', '#4a5536', '#7d7450']))

def shell_row(k, x, y, n, r=0.05, l=0.55, dx=0.13, col='#9c8142'):
    for i in range(n): k.cyl((x + i * dx, y, 0.02), (x + i * dx, y, l * 0.68), r, r * 0.95, 6, 'gun', col); k.cyl((x + i * dx, y, l * 0.68), (x + i * dx, y, l), r * 0.95, r * 0.25, 6, 'gun', '#5a5e50')

# ------------------------------------------------------------------ the guns: (turret kit, gun kit, height of the pitch pivot)
def twin_gun(tur, gun):
    """A twin light gun: a pedestal on three legs, the layer in his seat, a small shield, barrels with cooling rings."""
    for a in (90, 210, 330):
        with tur.at(rz=a): tur.box((0.55, 0, 0.1), (1.1, 0.22, 0.14), 'paint', OLIVE2); tur.cyl((1.05, 0, 0), (1.05, 0, 0.16), 0.2, n=8, zone='paint', col=OLIVE2)
    with tur.big(): tur.lathe([(0.42, 0), (0.38, 0.18), (0.2, 0.34), (0.17, 0.95)], 10, 'paint', OLIVE)
    for q in (1, -1): tur.box((q * 0.42, 0.02, 1.12), (0.1, 0.5, 0.5), 'paint', OLIVE); tur.cyl((q * 0.36, 0, 1.25), (q * 0.52, 0, 1.25), 0.16, n=8, zone='dark', col=DARK)
    tur.box((0, 0.1, 0.94), (0.95, 0.55, 0.1), 'paint', OLIVE)
    tur.tube([(0.2, 0.3, 0.9), (0.55, 0.85, 0.62)], 0.05, 5, 'dark', DARK); tur.box((0.55, 0.92, 0.62), (0.4, 0.36, 0.07), 'dark', '#5a4632'); tur.box((0.55, 1.1, 0.86), (0.4, 0.06, 0.36), 'dark', '#5a4632')
    with tur.big():
        for q in (1, -1): tur.prism([(q * 0.62 - 0.42, -0.62), (q * 0.62 + 0.42, -0.62), (q * 0.62 + 0.42, -0.58), (q * 0.62 - 0.42, -0.58)], 0.62, 1.7, 'paint', OLIVE)
    seated(tur, 0.55, 0.86, 0.66); tur.cyl((0.34, 0.42, 1.0), (0.34, 0.42, 1.34), 0.16, 0.16, 8, 'dark', DARK)
    for x in (-0.24, 0.24):
        gun.box((x, 0.22, 0.0), (0.2, 1.05, 0.26), 'gun', '#3b4045'); gun.box((x, 0.14, 0.32), (0.13, 0.26, 0.46), 'gun', '#4b5055')
        with gun.big(): gun.cyl((x, -0.3, 0), (x, -2.5, 0), 0.055, 0.045, 7, 'gun', '#2f3438')
        for i in range(9): gun.cyl((x, -0.42 - i * 0.12, 0), (x, -0.46 - i * 0.12, 0), 0.085, n=7, zone='gun', col='#2f3438')
        gun.cyl((x, -2.42, 0), (x, -2.8, 0), 0.05, 0.12, 8, 'gun', '#2f3438')
    gun.box((0, 0.3, 0), (0.5, 0.3, 0.2), 'paint', OLIVE); gun.tube([(0.1, 0.5, 0.1), (0.3, 0.55, 0.42)], 0.025, 4); ring = [(0.3 + math.cos(i * math.pi / 5) * 0.16, -0.1, 0.46 + math.sin(i * math.pi / 5) * 0.16) for i in range(10)]; gun.tube(ring, 0.014, 3, closed=True); gun.tube([(0.3, 0.55, 0.42), (0.3, -0.1, 0.3)], 0.02, 4)
    return 1.25

def heavy_gun(tur, gun):
    """A heavy anti-aircraft gun: a cruciform base on jacks, a tall cradle with springs, a sloped shield, a stepped barrel."""
    for a in (0, 90, 180, 270):
        with tur.at(rz=a):
            with tur.big(): tur.box((1.75, 0, 0.3), (2.9, 0.42, 0.3), 'paint', OLIVE2)
            tur.cyl((3.0, 0, 0.0), (3.0, 0, 0.62), 0.09, n=6, zone='dark', col=DARK); tur.cyl((3.0, 0, 0), (3.0, 0, 0.08), 0.34, n=9, zone='paint', col=OLIVE2)
    with tur.big(): tur.lathe([(0.85, 0.2), (0.8, 0.55), (0.5, 0.7), (0.46, 0.95)], 14, 'paint', OLIVE)
    for q in (1, -1):
        with tur.big(): tur.prism([(q * 0.52 - 0.09, -0.75), (q * 0.52 + 0.09, -0.75), (q * 0.52 + 0.09, 0.8), (q * 0.52 - 0.09, 0.8)], 0.85, 1.85, 'paint', OLIVE, plan1=[(q * 0.52 - 0.07, -0.35), (q * 0.52 + 0.07, -0.35), (q * 0.52 + 0.07, 0.45), (q * 0.52 - 0.07, 0.45)])
        tur.cyl((q * 0.44, 0, 1.55), (q * 0.68, 0, 1.55), 0.22, n=10, zone='dark', col=DARK); tur.cyl((q * 0.72, -0.6, 0.95), (q * 0.72, 0.05, 1.95), 0.1, n=7, zone='paint', col=OLIVE)
        hand = [(q * 0.92, 0.55 + math.cos(i * math.pi / 5) * 0.26, 1.35 + math.sin(i * math.pi / 5) * 0.26) for i in range(10)]; tur.tube(hand, 0.025, 4, closed=True); tur.tube([(q * 0.6, 0.55, 1.35), (q * 0.92, 0.55, 1.35)], 0.03, 5)
        tur.box((q * 1.05, 0.95, 0.85), (0.42, 0.4, 0.07), 'dark', '#5a4632'); tur.tube([(q * 0.6, 0.6, 0.75), (q * 1.05, 0.95, 0.8)], 0.05, 5); seated(tur, q * 1.05, 0.9, 0.88, 0)
    with tur.big():      # the shield: two wings and a brow, leaning back
        for q in (1, -1): tur.put([(q * 0.3, -1.15, 0.6), (q * 1.55, -0.95, 0.6), (q * 1.6, -0.7, 2.1), (q * 0.3, -0.9, 2.35), (q * 0.3, -1.1, 0.6), (q * 1.55, -0.9, 0.6), (q * 1.6, -0.65, 2.1), (q * 0.3, -0.85, 2.35)], [f if q > 0 else f[::-1] for f in ([0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0])], 'paint', OLIVE)
        tur.box((0, -0.86, 2.24), (0.64, 0.05, 0.3), 'paint', OLIVE)
    with gun.big(): gun.cyl((0, 0.5, 0), (0, -1.8, 0), 0.17, 0.15, 10, 'gun', '#3b4045'); gun.cyl((0, -1.8, 0), (0, -5.9, 0), 0.11, 0.09, 9, 'gun', '#33383c')
    gun.box((0, 0.65, 0), (0.42, 0.6, 0.46), 'gun', '#4b5055'); gun.box((0, 0.98, -0.12), (0.3, 0.3, 0.14), 'gun', '#4b5055'); gun.cyl((0, -3.6, 0), (0, -3.75, 0), 0.13, n=9, zone='gun', col='#33383c')
    gun.cyl((0, -5.8, 0), (0, -6.0, 0), 0.1, 0.17, 9, 'gun', '#33383c'); gun.cyl((0, -6.0, 0), (0, -6.35, 0), 0.17, 0.14, 9, 'gun', '#33383c'); gun.box((0, 0.5, -0.3), (0.3, 1.9, 0.16), 'paint', OLIVE)
    for z, r in ((0.27, 0.1), (-0.27, 0.12)): gun.cyl((0, 0.35, z), (0, -1.75, z), r, r * 0.9, 8, 'paint', OLIVE)
    return 1.55

def seated(k, x, y, z, rz=0):
    """A gunner in his seat."""
    c, t, h = '#7c7350', '#5d5a40', '#565b44'
    with k.at(x, y, z, rz=rz):
        k.prism([(0.19, 0.14), (-0.19, 0.14), (-0.19, -0.1), (0.19, -0.1)], 0.02, 0.62, 'crew', c, plan1=[(0.22, 0.1), (-0.22, 0.1), (-0.22, -0.12), (0.22, -0.12)])
        for q in (1, -1): k.tube([(q * 0.1, 0, 0.1), (q * 0.12, -0.46, 0.14), (q * 0.12, -0.5, -0.36)], 0.085, 5, 'crew', t); k.tube([(q * 0.25, 0, 0.55), (q * 0.3, -0.18, 0.3), (q * 0.2, -0.46, 0.42)], 0.055, 4, 'crew', c)
        k.ball((0, -0.03, 0.78), 0.12, 6, 5, 'crew', '#b58a6c'); k.lathe([(0.18, 0.79), (0.165, 0.87), (0.1, 0.96), (0.01, 0.98)], 7, 'crew', h)

# ------------------------------------------------------------------ the buildings
def arch(k, R, y0, y1, a0=0, a1=180, n=20, t=0.14, zone='corr', col='#7b7d70', inner='#4b4d45'):
    """A piece of half-round corrugated shell, inside and out."""
    V, F, C = [], [], []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        for r in (R, R - t):
            for y in (y0, y1): V.append((math.cos(a) * r, y, max(0, math.sin(a) * r)))
    for i in range(n): b = i * 4; F.append([b, b + 4, b + 5, b + 1]); C.append(col); F.append([b + 2, b + 3, b + 7, b + 6]); C.append(inner); F.append([b, b + 2, b + 6, b + 4]); C.append(col); F.append([b + 1, b + 5, b + 7, b + 3]); C.append(col)
    F += [[0, 1, 3, 2], [n * 4, n * 4 + 2, n * 4 + 3, n * 4 + 1]]; C += [col, col]
    k.put(V, F, zone, col, C)

def rib(k, R, y, a0=0, a1=180, n=20, r=0.11, zone='dark', col='#5d6058', bend=0):
    k.tube([(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * R, y + bend * (i / n) ** 2, max(0.02, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * R)) for i in range(n + 1)], r, 5, zone, col)

def parked(k, x, y, z, rz, burnt=False):
    """A fighter under repair at the back of the hangar: a few hundred triangles, only ever seen through the doors."""
    G, D = ('#54603f', '#8b9088') if not burnt else ('#26221f', '#26221f'); zn = 'paint' if not burnt else 'char'
    with k.at(x, y, z, rz=rz, rx=-7):
        with k.at(z=1.7, rx=-90): k.lathe([(0.1, -4.4), (0.42, -4.1), (0.66, -3.3), (0.7, -1.5), (0.62, 0.5), (0.36, 3.0), (0.12, 4.6)], 10, zn, G, 0.92, 1.1)
        for q in ((1, -1) if not burnt else (1,)): k.prism([(q * 0.4, -1.9), (q * 4.9, -1.3), (q * 5.3, -0.7), (q * 4.8, -0.2), (q * 0.4, 0.3)][::q], 1.28, 1.44, zn, G)
        k.prism([(1.9, 3.7), (1.9, 4.2), (-1.9, 4.2), (-1.9, 3.7)], 1.82, 1.9, zn, G); k.prism([(0.05, 3.2), (0.05, 4.5), (-0.05, 4.5), (-0.05, 3.2)], 1.9, 3.1, zn, G, plan1=[(0.03, 3.9), (0.03, 4.4), (-0.03, 4.4), (-0.03, 3.9)])
        if burnt: return
        k.prism(rrect(0.7, 2.0, 0.25, 0.2, 2, 0, -0.4), 2.3, 2.85, 'glass', GLASS, plan1=rrect(0.35, 1.5, 0.15, 0.1, 2, 0, -0.35))
        for q in (1, -1): k.cyl((q * 1.6, -1.4, 1.3), (q * 1.7, -1.5, 0.4), 0.07, n=5); k.cyl((q * 1.62, -1.5, 0.32), (q * 1.78, -1.5, 0.32), 0.33, n=9, zone='dark', col='#1c1c1c')
        for a in (10, 130, 250):
            with k.at(0, -4.5, 1.7, ry=a): k.box((0, 0, 0.85), (0.2, 0.06, 1.6), 'dark', '#222')

def hangar(k, d):
    L, R = 43.6, 13
    with k.big(): arch(k, R, -L / 2, L / 2, col='#8a8c7c')
    for i in range(11): y = -L / 2 + 0.2 + i * (L - 0.4) / 10; rib(k, R + 0.07, y, n=18, r=0.12)
    for i in range(10): rib(k, R - 0.35, -L / 2 + 2 + i * 4.4, n=12, r=0.1, col='#6a6d64')
    for a in (30, 60, 90, 120, 150): c, s = math.cos(math.radians(a)) * (R + 0.12), math.sin(math.radians(a)) * (R + 0.12); k.tube([(c, -L / 2, s), (c, L / 2, s)], 0.07, 4)
    for q in (1, -1): k.box((q * (R - 0.05), 0, 0.3), (0.7, L, 0.6), 'conc', CONC)
    for i in range(4):
        y = -15 + i * 10; k.box((0, y, R + 0.3), (1.5, 2.6, 0.7), 'corr', '#7f8174'); k.prism([(1.1, y + 1.6), (-1.1, y + 1.6), (-1.1, y - 1.6), (1.1, y - 1.6)], R + 0.66, R + 0.98, 'corr', '#6d6f64', plan1=[(0.1, y + 1.6), (-0.1, y + 1.6), (-0.1, y - 1.6), (0.1, y - 1.6)])
    for q in (1, -1):         # dormer windows down both sides
        for i in range(6):
            y = -17 + i * 6.8; a = math.radians(27); k.box((q * math.cos(a) * R * 0.985, y, math.sin(a) * R), (1.0, 2.6, 1.5), 'paint', '#7f8174'); k.box((q * (math.cos(a) * R * 0.985 + 0.5), y, math.sin(a) * R), (0.06, 2.2, 1.0), 'glass', GLASS)
            for u in (-0.55, 0.55): k.box((q * (math.cos(a) * R * 0.985 + 0.53), y + u, math.sin(a) * R), (0.06, 0.07, 1.1), 'wood', '#c9c4b4')
    # end walls: the front with its doors run back, the rear shut
    def wall(y, sg, hole, top):
        xs = [-R * math.cos(math.pi * i / 26) for i in range(27)]; V, F = [], []
        for x in xs: z = math.sqrt(max(0, R * R - x * x)) - 0.05; b = top if abs(x) < hole else 0; V += [(x, y, min(b, max(0, z))), (x, y, max(0, z)), (x, y - sg * 0.16, min(b, max(0, z))), (x, y - sg * 0.16, max(0, z))]
        for i in range(26): b = i * 4; f = [[b, b + 4, b + 5, b + 1], [b + 2, b + 3, b + 7, b + 6], [b, b + 2, b + 6, b + 4]]; F += [g if sg < 0 else g[::-1] for g in f]
        with k.big(): k.put(V, F, 'corr', '#77796b')
    wall(-L / 2, -1, 9.2, 8.8); wall(L / 2, 1, 0, 0)
    for q in (1, -1):
        k.box((q * 9.3, -L / 2 - 0.1, 4.45), (0.5, 0.5, 8.9), 'dark', '#4d5048')
        for i, (x, y) in enumerate(((7.3, -0.35), (8.0, -0.62))):
            with k.big(): k.box((q * x, -L / 2 + y, 4.35), (4.3, 0.18, 8.5), 'corr', '#62655a' if i else '#6b6e62')
            for z in (0.4, 3.0, 5.8, 8.4): k.box((q * x, -L / 2 + y - 0.12, z), (4.3, 0.08, 0.18), 'dark', '#4d5048')
            for u in (-2.05, 2.05): k.box((q * x + u, -L / 2 + y - 0.12, 4.35), (0.16, 0.08, 8.5), 'dark', '#4d5048')
            k.box((q * x, -L / 2 + y - 0.1, 5.0), (2.6, 0.05, 1.0), 'glass', GLASS)
    k.box((0, -L / 2 - 0.45, 8.95), (21, 0.7, 0.3), 'dark', '#4d5048'); k.box((0, -L / 2 - 0.45, 0.05), (21, 0.8, 0.1), 'dark', '#4d5048')
    with k.big(): k.box((0, L / 2 + 0.12, 4.2), (13, 0.2, 8.2), 'corr', '#62655a')
    for i in range(5): k.box((-6.5 + i * 3.25, L / 2 + 0.26, 4.2), (0.18, 0.1, 8.2), 'dark', '#4d5048')
    for z in (2.6, 6.2): k.box((0, L / 2 + 0.26, z), (13, 0.1, 0.18), 'dark', '#4d5048')
    doorway(k, 9.4, L / 2 + 0.02, 0, 1.1, 2.1, 'y'); window(k, -9.4, L / 2 + 0.02, 1.2, 1.6, 1.1, 'y')
    # inside: floor, benches, lamps, a fighter being mended; outside: the apron, drums, sandbags at the corners
    with k.big(): k.box((0, 0, 0.03), (R * 2 - 0.8, L, 0.06), 'conc', '#8b877c'); k.box((0, -L / 2 - 5.2, 0.04), (23, 10, 0.08), 'conc', CONC)
    parked(k, -2.6, -10.5, 0.06, 14); parked(k, 3.4, 7, 0.06, -20)
    for i in range(4): k.box((-9.4, -14 + i * 5, 0.95), (1.1, 3.4, 0.1), 'plank', WOOD); k.box((-9.4, -14 + i * 5, 0.45), (0.9, 3.0, 0.9), 'plank', '#6b5a42'); k.cyl((0, -14 + i * 9, R - 0.8), (0, -14 + i * 9, R - 1.4), 0.1, 0.42, 9, 'dark', '#5a5d50')
    for x, y in ((9.2, -16), (9.8, -15.4), (9.1, -15.2), (10.2, -23.4), (10.8, -23.0), (10.4, -22.6)): drum(k, x, y, 0.06, k.rnd.choice(['#4a5240', '#7a3a30', '#3f4a52']))
    crate(k, 9.2, -10, 0.06, 1.6, 1.2, 1.0, 8); crate(k, 9.4, -7.8, 0.06, 1.2, 1.0, 0.8, -6); crate(k, -10.6, -24.2, 0.08, 1.3, 1.0, 0.9, 20)
    for q in (1, -1): bagwall(k, [(q * 9.6, -L / 2 - 1.2), (q * 12.6, -L / 2 - 1.2), (q * 12.6, -L / 2 + 0.4)], 1.2)
    for x, y, r in ((4.6, -23.5, 30), (-3.4, -15.6, 160), (-5.8, -9.5, 100), (6.4, -25.6, -120)): soldier(k, x, y, 0.08, r)
    # the wreck: bent ribs, scraps of shell, the burnt fighter
    rubble(d, 11.5, 20.5, 2.2, 60, ('#4a4641', '#3c3834', '#5c564d'), 1.4)
    for i, (a0, a1, b) in enumerate(((0, 180, 1.2), (0, 74, 2.5), (110, 180, -2), (0, 180, -1.6), (0, 48, 1), (96, 180, 2.4), (0, 180, 0.6))):
        with d.big(i % 3 == 0): rib(d, R - (0.4 if i % 2 else 1.6), -18 + i * 6, a0, a1, 12, 0.16, 'char', '#2b2826', b)
    for (y0, y1, a0, a1) in ((-21, -13, 0, 42), (-9, -2, 142, 180), (4, 13, 0, 30), (12, 21, 128, 180), (-20, -15, 150, 180)):
        with d.big(): arch(d, R - 0.3, y0, y1, a0, a1, 6, 0.12, 'corr', '#4c483f', '#2a2724')
    for i in range(12):
        with d.big(i % 2 == 0), d.at(d.rnd.uniform(-10, 10), d.rnd.uniform(-20, 20), d.rnd.uniform(0.4, 1.6), rz=d.rnd.uniform(0, 360), rx=d.rnd.uniform(-28, 28), ry=d.rnd.uniform(-20, 20)): d.box((0, 0, 0), (d.rnd.uniform(2.4, 5), d.rnd.uniform(2, 4), 0.07), 'corr', d.rnd.choice(['#4c483f', '#5d584c', '#35312d']))
    parked(d, -2.6, -8, -0.4, 24, True)

def fuel(k, d):
    mound(k, [(11.2, 0), (10.4, 1.2), (9.8, 1.55), (9.2, 1.45), (8.4, 0.1)], 30, EARTH, 'earth', rough=0.12)
    with k.big():
        k.lathe([(7.25, 0), (7.25, 0.22), (7.0, 0.24), (7.0, 8.2), (7.12, 8.22), (7.12, 8.42), (7.0, 8.44), (3.6, 9.35), (0.05, 9.75)], 36, 'tank', '#c9c7bc', cols=[CONC, CONC] + ['#c9c7bc'] * 3 + ['#aeb0a8'] * 3, zones=['conc', 'conc'] + ['tank'] * 6)
    for z in (2.9, 5.6): k.lathe([(7.0, z - 0.06), (7.06, z - 0.05), (7.06, z + 0.05), (7.0, z + 0.06)], 36, 'tank', '#b7b6ac', cap0=False, cap1=False)
    # a stair winding up the side with its handrail, and a rail round the roof
    n = 38; pts = []
    for i in range(n):
        a = math.radians(-80 + i * 3.5); z = 0.35 + i * 0.215; c, s = math.cos(a), math.sin(a); pts.append((c * 7.85, s * 7.85, z))
        with k.at(c * 7.45, s * 7.45, z, rz=math.degrees(a)): k.box((0, 0, 0), (0.86, 0.34, 0.05), 'dark', STEEL)
    k.strip(pts, 1.0); k.tube(pts, 0.06, 4, 'dark', STEEL); k.strip([(math.cos(2 * math.pi * i / 30) * 6.85, math.sin(2 * math.pi * i / 30) * 6.85, 8.45) for i in range(30)], 1.0, closed=True)
    for (x, y) in ((2.0, 1.2), (-2.4, 0.6), (0.4, -2.6)): z = 9.75 - math.hypot(x, y) * 0.115 - 0.05; k.cyl((x, y, z), (x, y, z + 0.6), 0.16, n=8, zone='tank', col='#aeb0a8'); k.cyl((x, y, z + 0.6), (x, y, z + 0.78), 0.34, 0.1, 9, 'tank', '#aeb0a8')
    k.cyl((-4.2, 2.2, 8.9), (-4.2, 2.2, 9.35), 0.55, n=12, zone='tank', col='#aeb0a8')
    # pipes through the bank to a valve stand and a pump shed
    for x, r in ((-0.8, 0.24), (0.7, 0.18)):
        k.tube([(x, -6.9, 0.7), (x, -8.6, 0.7), (x, -9.2, 1.75), (x, -10.6, 1.75), (x, -11.4, 0.6), (x, -13.0, 0.5)], r, 8, 'pipe', '#8a8d86' if r > 0.2 else '#8a3f34')
        for y in (-7.4, -12.2): k.cyl((x, y - 0.06, 0.7 if y > -9 else 0.55), (x, y + 0.06, 0.7 if y > -9 else 0.55), r * 1.55, n=10, zone='pipe', col='#6d6f69')
        k.cyl((x, -12.6, 0.6), (x, -12.6, 1.3), 0.07, n=6); wheel = [(x + math.cos(i * math.pi / 6) * 0.3, -12.6 + math.sin(i * math.pi / 6) * 0.3, 1.3) for i in range(12)]; k.tube(wheel, 0.035, 4, 'pipe', '#a33a2a', closed=True); k.box((x, -12.6, 1.3), (0.56, 0.05, 0.05), 'pipe', '#a33a2a')
    with k.at(4.6, -12.0, 0, rz=8):
        with k.big(): k.box((0, 0, 1.2), (3.2, 2.6, 2.4), 'corr', '#7f8174'); k.box((0, 0, 2.5), (3.8, 3.2, 0.14), 'corr', '#62655a')
        doorway(k, -0.6, -1.3, 0, 1.0, 2.0, '-y'); window(k, 1.0, -1.3, 1.1, 0.9, 0.8, '-y')
    for x, y in ((-4.0, -12.6), (-4.7, -12.4), (-4.3, -11.9), (-5.2, -11.8)): drum(k, x, y, 0, k.rnd.choice(['#7a3a30', '#4a5240']))
    drum(k, -3.0, -12.8, 0.3, '#7a3a30', 40); soldier(k, 2.2, -13.6, 0, 200); soldier(k, -2.0, -13.2, 0, 60)
    # the wreck: a torn stump of tank, its roof fallen in
    mound(d, [(11.2, 0), (10.4, 1.2), (9.8, 1.5), (9.2, 1.3), (8.4, 0.1)], 24, '#3b352c', 'char', rough=0.25); n = 30; V, F = [], []; hs = [1.6 + 2.6 * abs(math.sin(i * 0.9)) + d.rnd.uniform(0, 1.6) for i in range(n)]
    for i in range(n):
        a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); r = 7 + d.rnd.uniform(-0.1, 0.1); cu = d.rnd.uniform(-0.9, 1.2)
        for rr, z in ((r, 0), (r + 0.25, hs[i] * 0.6), (r + cu, hs[i]), (r - 0.14 + cu, hs[i]), (r + 0.1, hs[i] * 0.6), (r - 0.14, 0)): V.append((c * rr, s * rr, z))
    for i in range(n):
        j = (i + 1) % n
        for q in range(5): F.append([i * 6 + q, j * 6 + q, j * 6 + q + 1, i * 6 + q + 1])
    with d.big():
        d.put(V, F, 'char', '#2f2a26')
        with d.at(0.8, -0.6, 1.3, rx=17, ry=-11): d.lathe([(6.2, 0), (6.2, 0.08), (3.0, 0.5), (0.05, 0.6)], 22, 'char', '#3a332d')
    rubble(d, 6.4, 6.4, 1.2, 14); d.tube([(-0.8, -7, 0.7), (-1.0, -9, 1.6), (-2.2, -11.6, 0.4)], 0.24, 7, 'char', '#2b2826')

def gunpit(k, d, kind):
    big = kind == 'flak'; R = 4.1 if big else 2.95; h = 1.25 if big else 0.98
    mound(k, [(R + 1.35, 0), (R + 0.7, 0.42), (R + 0.2, 0.62), (R + 0.1, 0.1)], 22, EARTH, 'earth', rough=0.1); bagring(k, R, h, (0.7, 0.79))
    with k.big(): k.cyl((0, 0, 0), (0, 0, 0.1), R - 0.15, n=22, zone='plank' if big else 'earth', col='#8a7a58')
    for i in range(3 if big else 2):
        a = math.radians(20 + i * 34); crate(k, math.cos(a) * (R - 0.8), math.sin(a) * (R - 0.8), 0.1, 1.0, 0.55, 0.42, 20 + i * 34 + 90, OLIVE)
    if big:
        for i in range(2): shell_row(k, -2.9 + i * 0.1, 1.35 + i * 0.24, 7, 0.06, 0.95, 0.17)
        soldier(k, -1.2, 2.5, 0.1, 160); soldier(k, 1.7, 2.7, 0.1, 200, 8); soldier(k, -2.7, -0.6, 0.1, -60); k.tube([(-1.0, 2.1, 1.1), (-0.5, 2.0, 1.2)], 0.06, 6, 'gun', '#9c8142')
    else: soldier(k, -0.95, 1.35, 0.1, 160, 6); soldier(k, 1.6, -0.9, 0.1, 60); shell_row(k, -1.9, 0.4, 4, 0.04, 0.4, 0.12)
    rubble(d, R * 0.75, R * 0.75, 0.9, 12, big=0.6); mound(d, [(R + 1.35, 0), (R + 0.6, 0.3), (R + 0.1, 0.35), (R - 0.4, 0.05)], 18, '#4c4436', 'char', rough=0.3)
    for i in range(26 if big else 18): a = d.rnd.uniform(0, 6.28); r = R + d.rnd.uniform(-0.7, 1.2); bag(d, math.cos(a) * r, math.sin(a) * r, 0.15 + (0.2 if i % 3 == 0 else 0), d.rnd.uniform(0, 360))
    with d.big(), d.at(0.3, 0, 0.6, rz=40, rx=14, ry=22): d.cyl((0, 0.8, 0), (0, -(4.6 if big else 2.2), 0), 0.14 if big else 0.09, 0.1 if big else 0.06, 8, 'char', '#2b2826'); d.box((0.2, 0.6, -0.1), (0.9, 1.0, 0.6), 'char', '#302b27')

def radar(k, d):
    def f(z): return lerp(2.3, 0.85, z / 26)
    C = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    with k.big():
        for a, b in C: k.tube([(a * f(0), b * f(0), 0), (a * f(26), b * f(26), 26)], 0.13, 5, 'dark', STEEL)
    for i in range(7):
        z0, z1 = i * 26 / 7, (i + 1) * 26 / 7
        for j in range(4):
            a, b = C[j], C[(j + 1) % 4]; p = lambda q, z: (q[0] * f(z), q[1] * f(z), z)
            for u, v in ((p(a, z0), p(b, z1)), (p(b, z0), p(a, z1)), (p(a, z1), p(b, z1))):
                with k.big(i % 2 == 0 and u[2] != v[2]): k.tube([u, v], 0.055, 4, 'dark', STEEL)
    for a, b in C: k.box((a * f(0), b * f(0), 0.2), (1.1, 1.1, 0.5), 'conc', CONC)
    k.strips.append(([k.M @ Vector(p) for p in ((-0.25, -f(0) - 0.05, 0), (-0.25, -f(26) - 0.05, 26), (0.25, -f(26) - 0.05, 26), (0.25, -f(0) - 0.05, 0))], [0, 22], 2))
    with k.big(): k.box((0, 0, 26.1), (4.4, 4.4, 0.2), 'plank', '#6b6252'); k.box((0, 0.3, 27.3), (2.6, 2.4, 2.3), 'paint', OLIVE); k.box((0, 0.3, 28.52), (3.0, 2.8, 0.14), 'paint', OLIVE2)
    k.strip([(2.1, 2.1, 26.2), (-2.1, 2.1, 26.2), (-2.1, -2.1, 26.2), (2.1, -2.1, 26.2)], 1.05, closed=True); doorway(k, 0.5, -0.92, 26.2, 0.8, 1.9, '-y', OLIVE2); window(k, 1.32, 0.3, 27.2, 0.9, 0.6, 'x', False); soldier(k, -1.4, -1.5, 26.2, 30)
    for a, b in C: k.tube([(a * 1.0, b * 1.0, 22), (a * 6.4, b * 6.4, 0)], 0.03, 3)
    # at the foot: the operators' hut, a generator on its trailer, cable drums
    with k.at(0.2, 0.2, 0):
        with k.big(): k.box((0, 0, 1.25), (3.0, 2.6, 2.3), 'plank', '#6d6a4e'); k.prism([(1.8, 1.6), (-1.8, 1.6), (-1.8, -1.6), (1.8, -1.6)], 2.4, 2.95, 'corr', '#5d5f52', plan1=[(1.8, 0.05), (-1.8, 0.05), (-1.8, -0.05), (1.8, -0.05)])
        doorway(k, -0.7, -1.3, 0.1, 0.9, 1.9, '-y'); window(k, 0.8, -1.3, 1.0, 0.8, 0.7, '-y'); window(k, 1.5, 0, 1.0, 0.9, 0.7, 'x')
    with k.at(-4.4, -1.6, 0, rz=30): k.box((0, 0, 0.95), (1.3, 2.3, 1.1), 'paint', OLIVE); k.cyl((0.3, 0.6, 1.5), (0.3, 0.6, 2.2), 0.07, n=6); [k.cyl((q * 0.7 - 0.08, 0, 0.36), (q * 0.7 + 0.08, 0, 0.36), 0.36, n=10, zone='dark', col='#1c1c1c') for q in (1, -1)]; k.box((0, -1.6, 0.5), (0.1, 1.3, 0.1), 'dark', DARK)
    k.tube([(-3.6, -1.2, 0.2), (-2.6, -0.4, 0.08), (-1.4, 0, 0.1)], 0.05, 4, 'dark', '#1c1c1c'); bagwall(k, [(-2.6, -3.4), (0, -4.0), (2.6, -3.4)], 0.95); soldier(k, 2.8, -2.6, 0, 40)
    ant = Kit(5)
    with ant.big(): ant.cyl((0, 0, -0.9), (0, 0, 0.2), 0.22, n=8, zone='dark', col=STEEL)
    with ant.big():
        for z in (-1.35, 0, 1.35): ant.tube([(-4.8, 0, z), (4.8, 0, z)], 0.08, 5, 'dark', '#7d8082')
        for i in range(7): x = -4.8 + i * 1.6; ant.tube([(x, 0, -1.35), (x, 0, 1.35)], 0.06, 4, 'dark', '#7d8082')
    ant.panel((-4.8, 0.02, -1.35), (4.8, 0.02, -1.35), (4.8, 0.02, 1.35), (-4.8, 0.02, 1.35), 'net', 1.2)
    for q in (1, -1): ant.tube([(q * 1.6, 0, 1.35), (q * 0.6, 0.9, 0), (q * 1.6, 0, -1.35)], 0.06, 4, 'dark', '#7d8082'); ant.tube([(0, 0.1, 0), (q * 0.6, 0.9, 0)], 0.06, 4, 'dark', '#7d8082')
    for i in range(6):
        for z in (-0.68, 0.68): x = -4.0 + i * 1.6; ant.tube([(x, 0, z), (x, -0.55, z)], 0.035, 4, 'dark', '#9a9da0'); ant.tube([(x - 0.55, -0.55, z), (x + 0.55, -0.55, z)], 0.04, 4, 'dark', '#b5b8ba')
    rubble(d, 4.2, 4.2, 1.4, 22)
    for i, (a, b) in enumerate(C):
        with d.big(): d.tube([(a * 2.2, b * 2.2, 0), (a * 1.9, b * 1.9, 3.0), (a * 1.6 + 2.0, b * 1.5 + 1.2, 4.4 + i * 0.5)], 0.14, 5, 'char', '#2b2826')
    with d.at(4.2, 3.0, 1.0, rz=36, rx=-6):
        for a, b in C:
            with d.big(): d.tube([(a * 0.9, b * 0.9 - 5.5, 0), (a * 1.2, b * 1.2 + 5.5, 0.2)], 0.11, 5, 'char', '#2b2826')
        for i in range(6): d.tube([(-1, -5 + i * 1.9, -0.9), (1, -4 + i * 1.9, 0.9)], 0.05, 4, 'char', '#2b2826'); d.tube([(1, -5 + i * 1.9, -0.9), (-1, -4 + i * 1.9, 0.9)], 0.05, 4, 'char', '#2b2826')
    return ant

def tower(k, d):
    W = '#d0ccbe'
    with k.big(): k.box((0, 0, 4.4), (7, 7, 8.8), 'conc', W); k.box((0, 0, 0.3), (7.4, 7.4, 0.6), 'conc', '#8f8b80'); k.box((0, 0, 4.5), (7.16, 7.16, 0.22), 'conc', '#b5b1a4')
    for F, dx, dy in (('-y', 0, -1), ('y', 0, 1), ('x', 1, 0), ('-x', -1, 0)):
        for z in (1.7, 5.5):
            for u in (-2.0, 0.0, 2.0):
                if (F == 'x') or (F == '-y' and z < 2 and u == 0): continue
                window(k, dx * 3.5 + (u if dy else 0), dy * 3.5 + (u if dx else 0), z, 1.2, 1.5, F)
    doorway(k, 0, -3.5, 0.3, 1.3, 2.3, '-y'); k.box((0, -4.2, 2.9), (2.6, 1.5, 0.14), 'conc', '#b5b1a4'); k.box((0, -4.0, 0.15), (2.4, 1.2, 0.3), 'conc', '#8f8b80')
    # the balcony and the glass cab
    with k.big(): k.box((0, 0, 8.92), (10.0, 10.0, 0.24), 'conc', W); k.box((0, 0, 9.6), (7.0, 7.0, 1.1), 'paint', '#7f8a78'); k.box((0, 0, 11.0), (6.9, 6.9, 1.9), 'glass', GLASS); k.box((0, 0, 12.14), (8.8, 8.8, 0.26), 'conc', '#9b978a')
    for q in (1, -1):
        for i in range(6): u = -3.45 + i * 1.38; k.box((u, q * 3.47, 11.0), (0.13, 0.14, 1.9), 'wood', '#dcd8ca'); k.box((q * 3.47, u, 11.0), (0.14, 0.13, 1.9), 'wood', '#dcd8ca')
        k.box((0, q * 3.5, 11.45), (7.0, 0.1, 0.09), 'wood', '#dcd8ca'); k.box((q * 3.5, 0, 11.45), (0.1, 7.0, 0.09), 'wood', '#dcd8ca')
        for i in range(3): k.box((-3 + i * 3, q * 4.2, 8.6), (0.24, 1.5, 0.5), 'conc', W)
    k.strip([(4.9, 4.9, 9.04), (-4.9, 4.9, 9.04), (-4.9, -4.9, 9.04), (4.9, -4.9, 9.04)], 1.1, closed=True)
    # an outside stair up the +X side in two flights, aerials, a signal lamp, a wind sock's pole
    for fl, (y0, y1, z0, z1) in enumerate(((-3.2, 2.2, 0.3, 4.6), (2.2, -3.2, 4.6, 8.9))):
        x = 4.15 if fl == 0 else 5.0
        n = 16
        for i in range(n): k.box((x, lerp(y0, y1, (i + 0.5) / n), lerp(z0, z1, (i + 1) / n)), (0.8, 0.34, 0.06), 'dark', STEEL)
        for q in (0.42, -0.42): k.tube([(x + q, y0, z0), (x + q, y1, z1)], 0.07, 4, 'dark', STEEL)
        k.strip([(x + 0.42, y0, z0), (x + 0.42, y1, z1)], 1.0)
    k.box((4.6, 2.9, 4.55), (1.9, 1.4, 0.12), 'dark', STEEL); [k.tube([(x, 3.4, 0), (x, 3.4, 4.5)], 0.08, 5, 'dark', STEEL) for x in (3.8, 5.4)]
    for x, y, h in ((2.8, 2.8, 5.0), (-2.6, 3.0, 3.6), (-3.2, -2.8, 2.6)): k.cyl((x, y, 12.2), (x, y, 12.2 + h), 0.07, 0.03, 6, 'dark', DARK); k.tube([(x - 0.8, y, 12.2 + h * 0.8), (x + 0.8, y, 12.2 + h * 0.8)], 0.03, 4)
    k.tube([(2.8, 2.8, 16.8), (-2.6, 3.0, 15.4), (-3.2, -2.8, 14.6)], 0.02, 3); k.box((0, -1.6, 12.6), (1.6, 1.2, 0.7), 'paint', '#7f8a78')
    with k.at(3.6, -3.9, 12.25): k.cyl((0, 0, 0), (0, 0, 0.6), 0.12, n=7); k.cyl((0, 0.3, 0.85), (0, -0.35, 1.0), 0.28, 0.36, 10, 'paint', '#7d858c'); k.cyl((0, -0.35, 1.0), (0, -0.37, 1.0), 0.32, n=10, zone='glass', col='#c8d0d4')
    k.tube([(-3.9, -3.9, 12.2), (-3.9, -3.9, 15.4)], 0.05, 5); k.cyl((-3.9, -3.9, 15.2), (-5.9, -4.5, 14.9), 0.32, 0.14, 8, 'canvas', '#c4602c')
    for x, y, r in ((4.2, -4.4, 120), (-1.4, -4.3, 10), (-4.4, 1.0, -90)): soldier(k, x, y, 9.04, r)
    bagwall(k, [(-3.6, -4.6), (-1.6, -5.4)], 1.1); bagwall(k, [(1.6, -5.4), (3.6, -4.6)], 1.1); soldier(k, 1.3, -5.0, 0, -20)
    rubble(d, 5.4, 5.4, 2.0, 40, ('#8a8477', '#6d675c', '#5c564d'), 1.2)
    with d.big():
        d.prism([(3.5, 3.5), (-3.5, 3.5), (-3.5, 3.2), (3.5, 3.2)], 0, 3.4, 'conc', '#7d776a', plan1=[(3.5, 3.5), (-0.6, 3.5), (-0.6, 3.2), (3.5, 3.2)]); d.prism([(3.5, 3.5), (3.2, 3.5), (3.2, -3.5), (3.5, -3.5)], 0, 4.4, 'conc', '#7d776a', plan1=[(3.5, 3.5), (3.2, 3.5), (3.2, 0.4), (3.5, 0.4)]); d.prism([(-3.2, 3.4), (-3.5, 3.4), (-3.5, -3.5), (-3.2, -3.5)], 0, 2.2, 'conc', '#6a6459', plan1=[(-3.2, 3.0), (-3.5, 3.0), (-3.5, -1.0), (-3.2, -1.0)])
        with d.at(-1.6, -1.4, 1.8, rx=24, ry=-18, rz=20): d.box((0, 0, 0), (7.2, 6.0, 0.28), 'conc', '#7a7467')
        with d.at(1.8, -2.8, 2.3, rx=-30, ry=12, rz=-10): d.box((0, 0, 0), (4.6, 3.4, 0.24), 'conc', '#6a6459')

def barracks(k, d):
    P = '#8b7f66'
    with k.big(): k.box((0, 0, 2.35), (9.4, 25.4, 3.5), 'plank', P); k.box((0, 0, 0.55), (9.8, 25.8, 0.2), 'plank', '#6b5f4a')
    for x in (-4.3, 0, 4.3):
        for i in range(6): k.box((x, -12 + i * 4.8, 0.24), (0.45, 0.45, 0.48), 'conc', CONC)
    with k.big():        # the roof: two slopes of corrugated iron with thickness, gables boarded in under it
        for q in (1, -1):
            v = [(q * 5.7, -13.5, 3.95), (q * 5.7, 13.5, 3.95), (0, 13.5, 6.65), (0, -13.5, 6.65), (q * 5.7, -13.5, 3.82), (q * 5.7, 13.5, 3.82), (0, 13.5, 6.5), (0, -13.5, 6.5)]
            k.put(v, [f if q > 0 else f[::-1] for f in ([0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [0, 3, 7, 4], [1, 5, 6, 2])], 'corr', '#6b665a')
        for y, s in ((-12.7, -1), (12.7, 1)): k.put([(-4.7, y, 4.1), (4.7, y, 4.1), (0, y, 6.3)], [[0, 1, 2] if s < 0 else [2, 1, 0]], 'plank', P)
    k.box((0, 0, 6.68), (0.5, 27.1, 0.12), 'corr', '#59544a')
    for q in (1, -1):
        for i in range(9):
            y = -10.6 + i * 2.65; window(k, q * 4.7, y, 2.0, 1.1, 1.2, 'x' if q > 0 else '-x', False)
            for s in (1, -1): k.box((q * 4.76, y + s * 0.86, 2.6), (0.05, 0.5, 1.3), 'plank', '#5d6a52')
        for i in range(10): k.box((q * 5.3, -13 + i * 2.9, 3.86), (1.1, 0.1, 0.12), 'plank', '#6b5f4a')
        for y in (-13.0, 13.0): k.box((q * 4.72, y * 0.977, 2.3), (0.16, 0.16, 3.4), 'plank', '#6b5f4a')
        k.tube([(q * 5.75, -13.4, 3.8), (q * 5.75, 13.4, 3.8)], 0.08, 5, 'dark', '#5b5e60'); k.tube([(q * 5.7, 13.2, 3.8), (q * 4.9, 13.0, 3.3), (q * 4.9, 13.0, 0.2)], 0.06, 5, 'dark', '#5b5e60')
    for y, F in ((-12.7, '-y'), (12.7, 'y')):
        s = -1 if y < 0 else 1; doorway(k, 0, y, 0.65, 1.2, 2.2, F); window(k, -2.8, y, 1.9, 1.1, 1.2, F, False); window(k, 2.8, y, 1.9, 1.1, 1.2, F, False); k.box((0, y + s * 0.03, 5.2), (1.1, 0.08, 0.7), 'plank', '#5d6a52')
        for i in range(3): k.box((0, y + s * (0.35 + i * 0.32), 0.5 - i * 0.17), (1.8, 0.34, 0.1), 'plank', '#75684f')
        with k.at(0, y + s * 0.75, 3.05, rx=-s * 14): k.box((0, 0, 0), (2.4, 1.5, 0.08), 'corr', '#6b665a')
        for q in (1, -1): k.cyl((q * 1.1, y + s * 1.35, 0), (q * 1.1, y + s * 1.35, 2.95), 0.06, n=5, zone='plank', col='#6b5f4a')
    for y in (-6, 5): k.cyl((1.6, y, 5.6), (1.6, y, 7.6), 0.14, n=8, zone='dark', col='#4b4e50'); k.cyl((1.6, y, 7.6), (1.6, y, 7.78), 0.26, 0.05, 8, 'dark', '#4b4e50')
    for x, y in ((5.2, -9.0), (5.2, 3.0), (-5.2, 8)): drum(k, x, y, 0, '#5a6a78')
    for i in range(3): crate(k, -5.3, -6 + i * 1.3, 0, 0.9, 1.1, 0.7, k.rnd.uniform(-8, 8))
    for x, y, r in ((1.9, -14.4, 30), (-1.6, -14.0, -150), (5.8, 0.4, 90)): soldier(k, x, y, 0, r)
    rubble(d, 4.8, 12.4, 1.4, 46, ('#4b4234', '#3a3128', '#5c564d'), 1.0)
    for i in range(10):
        with d.big(i % 2 == 0), d.at(d.rnd.uniform(-3.6, 3.6), -11 + i * 2.4, d.rnd.uniform(0.5, 1.4), rz=d.rnd.uniform(-30, 30), rx=d.rnd.uniform(-22, 22), ry=d.rnd.uniform(-35, 35)): d.box((0, 0, 0), (d.rnd.uniform(2.5, 4.4), d.rnd.uniform(1.6, 3), 0.06), 'corr', d.rnd.choice(['#4c483f', '#35312d', '#5d584c']))
    for q in (1, -1):
        for i in range(7):
            h = d.rnd.uniform(0.6, 3.4)
            with d.big(h > 2): d.box((q * 4.6, -12 + i * 4, h / 2), (0.2, 0.2, h), 'char', '#231f1c')
        with d.big(): d.prism([(q * 4.6 - 0.06, -12.4), (q * 4.6 + 0.06, -12.4), (q * 4.6 + 0.06, -5), (q * 4.6 - 0.06, -5)], 0.4, 2.6, 'char', '#332b23', plan1=[(q * 4.6 - 0.06, -12.4), (q * 4.6 + 0.06, -12.4), (q * 4.6 + 0.06, -9), (q * 4.6 - 0.06, -9)])

def bunker(k, d):
    P = [(5.8, 4.2), (-5.8, 4.2), (-5.8, -2.6), (-4.2, -4.3), (4.2, -4.3), (5.8, -2.6)]; T = [(x * 0.95, y * 0.95) for x, y in P]
    with k.big():
        k.prism(P, 0, 2.05, 'conc', CONC, plan1=[(x * 0.985, y * 0.985) for x, y in P]); k.prism([(x * 0.95, y * 0.95) for x, y in P], 2.05, 2.75, 'dark', '#15171a'); k.prism([(x * 1.0, y * 1.0) for x, y in P], 2.72, 3.25, 'conc', CONC, plan1=[(x * 1.03, y * 1.03) for x, y in P]); k.prism([(x * 1.03, y * 1.03) for x, y in P], 3.25, 3.95, 'conc', '#b0ac9f', plan1=[(x * 0.86, y * 0.86) for x, y in P])
        for x, y, w in ((-5.4, 1.2, 1.8), (5.4, 1.2, 1.8), (-2.0, -4.1, 1.5), (2.0, -4.1, 1.5), (0, 4.0, 11.0), (-4.9, -3.3, 1.4), (4.9, -3.3, 1.4)): k.box((x, y, 2.4), (w, 0.7 if abs(y) > 2 else 6.0, 0.74), 'conc', '#9d998d')
    for x, r in ((-3.4, 6), (0, 0), (3.4, -8)):
        with k.at(x, -3.7, 2.42, rz=r, rx=-3): k.cyl((0, 0.4, 0), (0, -1.3, 0), 0.09, 0.06, 7, 'gun', '#2f3438'); k.cyl((0, -1.25, 0), (0, -1.5, 0), 0.09, 0.11, 7, 'gun', '#2f3438')
    # the earth banked against it, sandbags, a net thrown over the front, vents and a periscope on the roof
    mound(k, [(9.4, 0), (8.0, 0.9), (6.9, 1.7), (6.0, 1.75)], 26, EARTH, 'earth', 1, 0.8, 0.22, 5); bagwall(k, [(-4.4, -4.75), (4.4, -4.75)], 0.75)
    for x, y in ((-2.2, 1.0), (1.4, 1.8), (3.2, -0.6)): k.cyl((x, y, 3.9), (x, y, 4.5), 0.14, n=8, zone='dark', col='#5b5e60'); k.cyl((x, y, 4.5), (x, y, 4.68), 0.28, 0.08, 9, 'dark', '#5b5e60')
    k.cyl((0, -1.4, 3.9), (0, -1.4, 4.9), 0.07, n=6); k.box((0, -1.46, 4.9), (0.2, 0.26, 0.18), 'dark', DARK); k.tube([(-4.4, 2.6, 3.9), (-4.4, 2.6, 8.2)], 0.045, 5)
    for q in (1, -1):
        k.net((q * 5.2, -3.6, 3.95), (q * 1.6, -4.0, 3.95), (q * 2.0, -8.0, 0.25), (q * 7.4, -7.2, 0.25))
        for i in range(16):
            u, v = k.rnd.random(), k.rnd.random(); a = Vector((q * 5.2, -3.6, 4.0)).lerp(Vector((q * 1.6, -4.0, 4.0)), u); b = Vector((q * 7.4, -7.2, 0.3)).lerp(Vector((q * 2.0, -8.0, 0.3)), u); p = a.lerp(b, v)
            with k.at(*p, rx=43, rz=k.rnd.uniform(-20, 20)): r = k.rnd.uniform(0.3, 0.7); k.box((0, 0, 0), (r * 2, r, 0.03), 'canvas', k.rnd.choice(['#5a6240', '#6d6a48', '#4a5536']))
    bagwall(k, [(-1.6, 5.0), (-1.6, 6.4)], 1.3); bagwall(k, [(1.6, 5.0), (1.6, 6.4)], 1.3); doorway(k, 0, 4.22, 0.0, 1.2, 1.9, 'y', '#4b5046'); soldier(k, 2.6, 5.6, 0, 160); soldier(k, -3.0, 0.4, 3.95, 20)
    mound(d, [(9.4, 0), (8.0, 0.8), (6.6, 1.2), (5.4, 0.5)], 22, '#4c4436', 'char', 1, 0.8, 0.4, 6); rubble(d, 5.6, 4.6, 1.8, 40, ('#7d776a', '#6a6459', '#55514a'), 1.3)
    with d.big():
        d.prism([(5.8, 4.2), (-5.8, 4.2), (-5.8, 3.4), (5.8, 3.4)], 0, 2.7, 'conc', '#6a6459', plan1=[(5.8, 4.2), (-2.0, 4.2), (-2.0, 3.4), (5.8, 3.4)]); d.prism([(-5.0, 4.0), (-5.8, 4.0), (-5.8, -2.6), (-5.0, -2.6)], 0, 1.9, 'conc', '#6a6459')
        with d.at(0.8, -0.8, 1.6, rx=16, ry=-13): d.prism([(x * 0.8, y * 0.8) for x, y in P], -0.4, 0.5, 'conc', '#7a7467')
    for i in range(9): x = d.rnd.uniform(-5, 5); d.tube([(x, 3.8 if i % 2 else -2, 1.6), (x + d.rnd.uniform(-0.8, 0.8), (3.8 if i % 2 else -2) + d.rnd.uniform(-1, 1), 3.2)], 0.03, 4, 'char', '#4a2f22')

def depot(k, d):
    for i in range(3):
        for j in range(3): drum(k, -2.7 + i * 0.64, -2.7 + j * 0.64, 0, k.rnd.choice(['#4a5240', '#6b5a3c', '#3f4a52', '#7a3a30']))
    for i in range(2): drum(k, -2.38 + i * 0.64, -2.4 + i * 0.3, 0.89, '#4a5240')
    for x, y, z, r in ((1.0, -2.4, 0, 4), (2.4, -2.3, 0, -5), (1.6, -2.4, 0.7, 12), (1.1, -1.2, 0, -3), (2.5, -1.0, 0, 6), (2.4, -1.1, 0.7, -10), (2.6, 0.4, 0, 2)):
        with k.big(z == 0): crate(k, x, y, z, 1.2, 0.95, 0.7, r)
    # bombs on their trestles, and a sheeted stack
    for z in (0.3,): [k.box((x, 1.9, 0.12), (0.16, 2.6, 0.24), 'plank', WOOD) for x in (-0.6, 0.9)]
    for i in range(4):
        y = 0.95 + i * 0.62
        with k.at(0.15, y, 0.5, rz=90, rx=90), k.big(i % 2 == 0): k.lathe([(0.05, -1.0), (0.17, -0.88), (0.25, -0.5), (0.25, 0.4), (0.1, 0.85), (0.24, 0.9), (0.24, 1.15), (0.2, 1.15)], 10, 'paint', '#565c44')
    with k.big(): k.prism(rrect(2.6, 2.4, 0.4, 0.4, 3, -2.1, 2.1), 0, 1.25, 'canvas', '#5a5d44', plan1=rrect(1.9, 1.7, 0.4, 0.4, 3, -2.1, 2.1))
    for q in (1, -1): k.tube([(-2.1 + q * 0.5, 0.8, 0.02), (-2.1 + q * 0.45, 1.3, 1.27), (-2.1 + q * 0.45, 2.9, 1.27), (-2.1 + q * 0.5, 3.4, 0.02)], 0.03, 4, 'rope', '#a08d64')
    netting(k, [(3.3, 3.3), (-3.3, 3.3), (-3.4, 0), (-3.3, -3.3), (3.3, -3.3), (3.4, 0)], 2.35, 0.55); soldier(k, 0.2, -0.6, 0, 40); soldier(k, -0.6, -3.2, 0, 150)
    rubble(d, 3.4, 3.4, 0.9, 18, ('#4b4234', '#3a3128', '#2f2a26'), 0.8)
    for i in range(7): drum(d, d.rnd.uniform(-3.2, 3.2), d.rnd.uniform(-3.2, 3.2), 0.25, '#2f2a26', d.rnd.uniform(0, 360))
    for x, y in ((3.3, 3.3), (-3.3, -3.3), (3.3, -3.3)): d.cyl((x, y, 0), (x * 0.9, y * 0.92, 1.6), 0.05, n=5, zone='char', col='#231f1c')

def raft(k, d):
    with k.big(): k.box((0, 0, 0.32), (26, 26, 0.7), 'target', '#8a7a60')
    for q in (1, -1): k.box((q * 12.9, 0, 0.5), (0.5, 26.4, 0.8), 'plank', '#5d5040'); k.box((0, q * 12.9, 0.5), (26.4, 0.5, 0.8), 'plank', '#5d5040')
    for x in (-12, 12):
        for y in (-12, 12):
            with k.at(x * 0.99, y * 0.99, 0), k.big(): k.lathe([(1.0, -0.5), (1.25, 0.2), (1.25, 1.1), (0.7, 1.9), (0.12, 2.4), (0.1, 3.4)], 14, 'paint', '#c8582c', cols=['#c8582c', '#c8582c', '#d8d6cc', '#c8582c', '#33363a'])
            k.ball((x * 0.99, y * 0.99, 3.5), 0.22, 7, 5, 'glass', '#d8b25a')
    for i in range(10):
        for q in (1, -1): k.cyl((-11.2 + i * 2.5, q * 13.3, -0.1), (-9.4 + i * 2.5, q * 13.3, -0.1), 0.42, n=8, zone='paint', col='#6d7a62'); k.cyl((q * 13.3, -11.2 + i * 2.5, -0.1), (q * 13.3, -9.4 + i * 2.5, -0.1), 0.42, n=8, zone='paint', col='#6d7a62')
    for x, y in ((0, 12.6), (0, -12.6), (12.6, 0), (-12.6, 0)): k.tube([(x, y, 0.6), (x, y, 5.2)], 0.07, 5, 'paint', '#d8d6cc'); k.box((x + 0.75, y, 4.7), (1.5, 0.04, 0.9), 'canvas', '#c8582c')
    rubble(d, 9, 9, 0.8, 24, ('#5d5040', '#4b4234', '#3a3128'), 1.0)
    for i in range(9):
        with d.big(i % 2 == 0), d.at(d.rnd.uniform(-9, 9), d.rnd.uniform(-9, 9), 0.4, rz=d.rnd.uniform(0, 360), rx=d.rnd.uniform(-10, 10)): d.box((0, 0, 0), (d.rnd.uniform(2, 6), d.rnd.uniform(2, 5), 0.4), 'plank', '#6b5f4a')

BUILD = dict(hangar=hangar, fuel=fuel, radar=radar, tower=tower, barracks=barracks, bunker=bunker, depot=depot, raft=raft)
# share of the texture for each: small things you strafe up close get more than a hangar's length of roof
SHARE = dict(hangar=0.62, fuel=0.85, aa=2.2, flak=1.9, radar=1.2, tower=1.0, barracks=0.9, bunker=1.0, depot=1.7, raft=0.55)
PIVOT = dict(aa=1.25, flak=1.55)      # height of the guns' pitch pivot over the turret's
FAR = dict(hangar=1500, fuel=900, aa=420, flak=560, radar=700, tower=700, barracks=600, bunker=700, depot=500, raft=300)

def structure(kind, i):
    """Everything of one kind, built at x = i * STEP so that all can be baked at once."""
    root = empty(kind, (i * STEP, 0, 0)); k, d = Kit(10 + i), Kit(40 + i); moving = {}; X = (i * STEP, 0, 0)
    if kind in ('aa', 'flak'):
        gunpit(k, d, kind); t, g = Kit(3), Kit(4); h = (heavy_gun if kind == 'flak' else twin_gun)(t, g)
        tp = empty(kind + '_turret0', (0, 0, 0.12), root); gp = empty(kind + '_gun0', (0, 0, h), tp); moving = {'_turret0_mesh': (t, tp), '_gun0_mesh': (g, gp)}
    else:
        ant = BUILD[kind](k, d)
        if ant: moving = {'_antenna': (ant, root)}
    def made(kit, name, parent, at=None):
        o = kit.mesh(name, smooth=52 if kind in ('aa', 'flak') else 40); r = kit.rails(name + '_wires') if kit.strips else None; o.parent = parent
        if at: o.location = at
        return o, r
    live, wires = made(k, kind + '_live', root); dead, dw = made(d, kind + '_dead', root); objs = [live, dead]; rails = {live: wires, dead: dw}; far = []
    for n, (kit, par) in moving.items(): o, r = made(kit, kind + n, par, (0, 0, 29.6) if n == '_antenna' else None); objs.append(o); rails[o] = r
    lo = k.mesh(kind + '_lod1', far=True); lo.parent = root; bits = [lo]
    for n, (kit, par) in moving.items():
        m = kit.mesh(kind + n + '_far', far=True); off = {'_antenna': 29.6, '_turret0_mesh': 0.12, '_gun0_mesh': 0.12 + PIVOT.get(kind, 0)}[n]; m.data.transform(Matrix.Translation((0, 0, off))); m.parent = root; bits.append(m)
    lo = join(bits, kind + '_lod1') if len(bits) > 1 else lo; lo.parent = root; dl = d.mesh(kind + '_deadlod1', far=True); dl.parent = root
    for o, q in ((lo, 1.0), (dl, 0.8)):
        lib.ao([o], [o], dist=4.0, rays=20, strength=0.65, ground=0.0)
        if lib.tris(o) > FAR[kind] * q: decimate(o, FAR[kind] * q / lib.tris(o)); o.data.validate()
    return root, objs, rails, [lo, dl]

# ------------------------------------------------------------------ vegetation
def leaves(name, quads):
    """Cards with a picture of leaves: (four corners, normals' centre, colour, (u0, u1)); lit as one round crown, not as flat cards."""
    V, F, UV, N, C = [], [], [], [], []
    for (q, ctr, col, (u0, u1), vs) in quads:
        o = len(V); V += [tuple(p) for p in q]; F.append([o, o + 1, o + 2, o + 3]); UV += [(u0, vs[0]), (u1, vs[0]), (u1, vs[1]), (u0, vs[1])]; N += [((p - ctr).normalized() if ctr else Vector((0, 0, 1))) for p in q]; C.append(col)
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [c for q in UV for c in q]); me.materials.append(lib.mat('leaf')); me.update()
    ob = lib.link(bpy.data.objects.new(name, me)); i = iter(C); part(ob, lambda c, n: next(i), 'leaf'); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.normals_split_custom_set([tuple(n) for n in N]); return ob

def palm(name, seed, H=11):
    rnd = random.Random(seed); lean = rnd.uniform(0.7, 1.7); pts = [(lean * u * u * 1.6, 0, H * u) for u in [i / 7 for i in range(8)]]
    tr = sweep(name + '_trunk', pts, [dict(w=(0.7 if i == 0 else 0.5) - 0.18 * (i / 7), h=(0.7 if i == 0 else 0.5) - 0.18 * (i / 7), e=2) for i in range(8)], n=7); part(tr, lambda c, n_: '#77684f' if int(c.z * 2.2) % 2 else '#655642', 'bark'); top = Vector(pts[-1]); out = [tr]; quads = []
    for k in range(15):
        ring = k % 3; a = 2 * math.pi * k / 15 + rnd.uniform(-0.15, 0.15); L = rnd.uniform(4.4, 5.6) * (0.85 if ring == 0 else 1); up = (1.9, 1.0, 0.1)[ring]; droop = (1.9, 2.6, 3.2)[ring] * rnd.uniform(0.85, 1.15); col = rnd.choice(['#5f8a3c', '#55803a', '#6b9443', '#4b7433'] if ring < 2 else ['#6d7a3a', '#4b7433', '#7d7a42'])
        sp = [top + Vector((math.cos(a) * L * u, math.sin(a) * L * u, up * u * 1.6 - droop * u * u)) for u in (0.04, 0.35, 0.68, 1.0)]; side = Vector((-math.sin(a), math.cos(a), 0)); ctr = top + Vector((0, 0, -3.5))
        for j in range(3):
            for s in (1, -1):
                w = 1.15; dz = Vector((0, 0, -0.45)); p, q = sp[j], sp[j + 1]; u0, u1 = 0.5 + 0.5 * j / 3, 0.5 + 0.5 * (j + 1) / 3; f = [p, q, q + side * s * w + dz, p + side * s * w + dz]; quads.append((f, ctr, col, (u0, u1), (0.02, 0.98)))
    for k in range(4): c_ = lib.sphere(name + '_nut', 0.2, c=(top.x + math.cos(k * 1.6) * 0.34, top.y + math.sin(k * 1.6) * 0.34, top.z - 0.3), n=5, m=3); part(c_, '#6b5532', 'bark'); out.append(c_)
    return out + [leaves(name + '_fronds', quads)]

def cards(rnd, blobs, n, size, cols, base):
    """Leaf cards all over a group of round crowns, darker inside and below."""
    out = []; tot = sum(r * r for _, r in blobs); lo, hi = min(c.z - r for c, r in blobs), max(c.z + r for c, r in blobs)
    for c, r in blobs:
        for i in range(max(3, round(n * r * r / tot))):
            z = rnd.uniform(-0.55, 1.0); a = rnd.uniform(0, 6.283); s = math.sqrt(max(0, 1 - z * z)); d = Vector((s * math.cos(a), s * math.sin(a), z)); p = c + Vector((d.x, d.y, d.z * 0.8)) * r * rnd.uniform(0.72, 0.98)
            t = d.cross(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))).normalized(); b = d.cross(t); tilt = rnd.uniform(-0.5, 0.5); b = (b * math.cos(tilt) + d * math.sin(tilt)).normalized(); h = size * rnd.uniform(0.8, 1.2)
            k = (p.z - lo) / (hi - lo); col = cols[min(len(cols) - 1, int(k * len(cols) * 0.999 + rnd.uniform(-0.4, 0.4)) if k > 0 else 0)]; u = 0.25 * rnd.randint(0, 1); out.append(([p - t * h - b * h, p + t * h - b * h, p + t * h + b * h, p - t * h + b * h], base, col, (u + 0.004, u + 0.246), (0.02, 0.98)))
    return out

def tree(name, seed, H=12):
    rnd = random.Random(seed); bend = [(0, 0, 0), (rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), H * 0.45), (rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), H * 0.72)]
    tr = sweep(name + '_trunk', bend, [dict(w=0.95, h=0.95, e=2), dict(w=0.55, h=0.55, e=2), dict(w=0.3, h=0.3, e=2)], n=7); part(tr, '#6a5a48', 'bark'); out = [tr]; blobs = []
    for k in range(8):
        a = 6.283 * k / 7 + rnd.uniform(-0.4, 0.4); d = rnd.uniform(2.2, 3.9) if k else 0.2; r = rnd.uniform(1.9, 2.9); c = Vector((math.cos(a) * d, math.sin(a) * d, H * 0.64 + rnd.uniform(-2.0, 1.6) + (2.4 if not k else 0))); blobs.append((c, r))
        if k: br = sweep(name + '_br', [Vector(bend[1]) + Vector((0, 0, -0.6)), Vector(bend[1]).lerp(c, 0.5) + Vector((0, 0, -0.5)), c], dict(w=0.22, h=0.22, e=2), n=4); part(br, '#6a5a48', 'bark'); out.append(br)
    ctr = Vector((0, 0, H * 0.55)); core = lib.sphere(name + '_core', 1, c=(0, 0, H * 0.68), n=8, m=5, sx=3.3, sy=3.3, sz=2.2); part(core, '#2a401f', 'bark'); out.append(core)
    return out + [leaves(name + '_leaves', cards(rnd, blobs, 96, 1.3, ['#3a5528', '#496931', '#587b3a', '#688f45', '#7ba354'], ctr))]

def bush(name, seed):
    rnd = random.Random(seed); blobs = [(Vector((math.cos(k * 1.7) * 0.9, math.sin(k * 1.7) * 0.9, rnd.uniform(0.6, 1.0))), rnd.uniform(0.9, 1.4)) for k in range(4)]; core = lib.sphere(name + '_core', 1, c=(0, 0, 0.7), n=7, m=4, sx=1.4, sy=1.4, sz=0.8); part(core, '#22351a', 'bark')
    return [core, leaves(name + '_leaves', cards(rnd, blobs, 30, 0.75, ['#435f30', '#587b3a', '#71974c'], Vector((0, 0, -0.4))))]

# ------------------------------------------------------------------ munitions (along -Y = game +Z)
def attach_root(name, mesh):
    r = empty(name); mesh.parent = r; return r

def munitions():
    out = []
    b = lathe('bomb_b', [(0.02, -0.95), (0.08, -0.93), (0.15, -0.84), (0.2, -0.66), (0.215, -0.42), (0.215, 0.38), (0.17, 0.6), (0.09, 0.85), (0.05, 0.95)], n=18, axis='Y', cap0=True, cap1=True); part(b, lambda c, n_: '#c8b04a' if -0.36 < c.y < -0.26 else '#4b5040', 'paint')
    fins = [part(plate('bomb_f', [(0.6, 0.06), (1.0, 0.04), (1.0, 0.3), (0.78, 0.3)], -0.012, 0.012, bev=0.0, axis='X'), '#4b5040', 'paint') for _ in range(4)]
    for k, f in enumerate(fins): rot(f, 45 + 90 * k, 'Y')
    ring = lathe('bomb_ring', [(0.3, 0.8), (0.31, 0.8), (0.31, 1.0), (0.3, 1.0)], n=18, axis='Y', closed=True); part(ring, '#4b5040', 'paint'); fz = cyl('bomb_fuze', 0.035, -1.04, -0.92, axis='Y', n=8); part(fz, '#8a7a52', 'dark'); lug = [part(lib.box('bomb_lug', (0, y, 0.22), (0.03, 0.08, 0.06), bev=0), '#33363a', 'dark') for y in (-0.2, 0.2)]
    out.append(attach_root('mun_bomb', join([b, ring, fz] + fins + lug, 'bomb_mesh')))
    r = lathe('rocket_b', [(0.01, -0.88), (0.05, -0.8), (0.075, -0.68), (0.075, -0.4), (0.055, -0.36), (0.055, 0.78), (0.045, 0.8)], n=12, axis='Y', cap0=True, cap1=True); part(r, lambda c, n_: '#5a5f45' if c.y < -0.38 else '#83878a', 'paint')
    rf = [part(plate('rocket_f', [(0.55, 0.05), (0.8, 0.05), (0.8, 0.24), (0.62, 0.24)], -0.008, 0.008, bev=0.0, axis='X'), '#6a6e70', 'paint') for _ in range(4)]
    for k, f in enumerate(rf): rot(f, 45 + 90 * k, 'Y')
    bd = [part(cyl('rocket_c', 0.066, y - 0.02, y + 0.02, axis='Y', n=12), '#6a6e70', 'paint') for y in (-0.2, 0.35)]
    out.append(attach_root('mun_rocket', join([r] + rf + bd, 'rocket_mesh')))
    t = lathe('torp_b', [(0.02, -2.25), (0.13, -2.22), (0.22, -2.08), (0.265, -1.8), (0.27, -1.0), (0.27, 1.45), (0.2, 1.95), (0.09, 2.2)], n=18, axis='Y', cap0=True, cap1=True); part(t, lambda c, n_: '#8a7a52' if c.y < -1.9 else '#6f7678' if c.y < -1.0 else '#474c4e', 'paint')
    tf = [part(plate('torp_f', [(1.75, 0.1), (2.15, 0.05), (2.15, 0.34), (1.95, 0.34)], -0.01, 0.01, bev=0.0, axis='X'), '#3b3f40', 'paint') for _ in range(4)]
    for k, f in enumerate(tf): rot(f, 90 * k, 'Y')
    pr = []
    for k in range(4): p = lib.box('torp_p', (0, 2.26, 0.13), (0.1, 0.02, 0.2), bev=0); rot(p, 90 * k + 45, 'Y'); pr.append(part(p, '#a08a55', 'dark'))
    out.append(attach_root('mun_torpedo', join([t] + tf + pr, 'torpedo_mesh')))
    return out

def build_all(out, tex=0, texdir=None):
    lib.reset(); t = time.time(); roots, objs, rails, fars = [], [], {}, []
    for i, kd in enumerate(KINDS):
        r, o, w, f = structure(kd, i); roots.append(r); objs += o; rails.update(w); fars += f
    bpy.context.view_layer.update(); lib.finish(fars, uv=2.0)
    if tex:
        import texbake; from groundpaint import ground_painter
        texbake.keep_base(objs); sc = {o.name: SHARE[o.name.split('_')[0]] * (0.55 if o.name.endswith('_dead') else 1.0) for o in objs}
        texbake.bake('ground', objs, tex, texdir, hide=fars + [r for r in rails.values() if r], edge_r=0.05, ao_near=0.35, ao_far=5.0, strength=1.0, painter=ground_painter(KINDS, STEP), scales=sc, apart=[o for o in objs if '_dead' in o.name])
    else:
        lib.ao(objs, objs, dist=3.0, rays=12, strength=0.65, ground=0.0)
        lib.finish(objs, uv=2.0)
    for o, w in rails.items():       # the wires hang on the solid they belong to, so they vanish with it
        if w: w.parent = o; w.location = (0, 0, 0)
    for i, (nm, fn) in enumerate([('palm0', lambda: palm('palm0_mesh', 1)), ('palm1', lambda: palm('palm1_mesh', 2, 13)), ('tree0', lambda: tree('tree0_mesh', 3)), ('tree1', lambda: tree('tree1_mesh', 4, 14)), ('tree2', lambda: tree('tree2_mesh', 5, 10)), ('bush0', lambda: bush('bush0_mesh', 6))]):
        ms = fn(); lf = ms[-1]; bark = join(ms[:-1], nm + '_mesh'); lib.ao([bark], [bark], dist=2.5, rays=16, strength=0.6, ground=0.0); lib.finish([bark], uv=2.0); r = empty(nm); bark.parent = r; lf.parent = r; lf.name = nm + '_leaves'; roots.append(r)
    ms = munitions(); roots += ms
    for r in ms: lib.finish(list(r.children), uv=2.0); lib.ao(list(r.children), list(r.children), dist=0.3, rays=12, strength=0.5)
    for r in roots: r.location = (0, 0, 0)     # every root sits at the origin in the file; the game places them
    lib.export(roots, os.path.join(out, 'ground.glb'))
    print('built ground', lib.stats(roots), '%.1fs' % (time.time() - t), flush=True)
