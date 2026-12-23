# Ironwing ships, modelled in Blender (frame as lib.py: forward -Y, up +Z, the ship's right (starboard) side is -X).
# Invented classes in real sizes: the carrier (236 m), a destroyer (112 m), a cruiser (172 m) and a fleet oiler
# (the `tanker`, 150 m: it ships in assets/campaign.glb with the later missions' aircraft). Painted in neutral
# greys: the game tints each ship for its side. No hull numbers, flags or ensigns. Node layout (glTF, game frame):
#   <kind>                 root (waterline at y = 0, centre of the hull)
#     <kind>_hull          everything that doesn't move, one mesh with one texture set (tex_<kind>)
#     <kind>_rail          railings, ladders, nets and radar gratings: flat strips, the game's `rail` material
#     <kind>_deck          the carrier's flight deck (material 'tex_deck', UV across 0..1 and along 0..6.8)
#     <kind>_aaL0.. / _aaH0..   light and heavy gun mounts (empties: the AA fires from here; their number is part of the
#                               game's balance, so extra mounts are only drawn)
#     <kind>_funnel0..     funnel smoke origins     <kind>_radar0.. aerials that turn     <kind>_wakeStern     <kind>_bridgeEye     <kind>_lod1
# Sizes match js/units.js (deck heights, lengths, beams, the carrier's island box).
# How they are made: kit.py collects the shapes; what is made inside `with k.big():` is also kept in the far copy.
import math, os, time
from mathutils import Vector
import lib
from lib import empty, join, dup
from kit import Kit, rrect, grow

HULL, HOUSE, DARK, DECK, WOOD, RED, WHITE, CANVAS, GLASS = '#8d969e', '#9aa2a9', '#3d4247', '#565d63', '#7d6c55', '#5a2d26', '#cfcdc2', '#8b8a7e', '#141b22'
GUN, BRASS = '#33383d', '#8a6f3c'

# ================================================================== the hull
def lerp(a, b, t): return a + (b - a) * t
def cl(v, a=0.0, b=1.0): return max(a, min(b, v))

class Hull:
    """Waterlines, not slices: every row of points runs from the raked stem to the stern at one height, fine at the
    waterline and fuller at the deck, so the bow flares and the stem stays a clean edge."""
    def __init__(s, L, B, draft, top, D, rake=6.0, entry=(0.42, 0.24), run=(0.62, 0.86), stern=3.5, tran=0.0, full=1.0):
        s.L, s.B, s.draft, s.top, s.D, s.rake, s.entry, s.run, s.st, s.tran, s.full = L, B, draft, top, D, rake, entry, run, stern, tran, full
    def ends(s, z):
        t = cl(z / s.D, -0.6, 1.5)
        return -s.L / 2 + s.rake * max(0.0, 1 - t) ** 1.25, s.L / 2 - s.st * max(0.0, 1 - t) ** 1.4
    def half(s, y, z):
        """Half the breadth at y, z."""
        a, b = s.ends(z); u = cl((y - a) / (b - a)); t = cl(z / s.D, 0, 1.25)
        e = lerp(s.entry[0], s.entry[1], t ** 0.8); w = math.sin(min(1, u / e) * math.pi / 2) ** lerp(1.2, 0.74, t)
        r = lerp(s.run[0], s.run[1], t); q = cl((u - r) / (1 - r)); w *= s.tran + (1 - s.tran) * max(0.0, 1 - q ** lerp(1.7, 2.5, t)) ** lerp(0.9, 0.52, t)
        if z < 0: w *= max(0.0, 1 - (min(1, -z / s.draft)) ** 5) ** 0.42 * 0.985 + 0.015
        return s.B / 2 * w * s.full + 0.1
    def deck(s, y): return s.half(y, s.top(y))
    def build(s, k, brk=None, zone='steel', col=DECK, n=44, camber=0.14):
        L = s.L; us = [0.5 - 0.5 * math.cos(math.pi * i / n) for i in range(n + 1)]; us = [lerp(u, i / n, 0.45) for i, u in enumerate(us)]
        brks = brk if isinstance(brk, (list, tuple)) else [brk] if brk is not None else []
        ys = [-L / 2 + u * L for u in us]
        for b in brks: ys += [b - 0.001, b + 0.001]
        ys = sorted(ys)
        rows = [('u', 1.0), ('u', 0.86), ('u', 0.5), ('z', -0.75), ('z', 0.95), ('f', 0.3), ('f', 0.62), ('f', 0.86), ('f', 1.0)]
        V, F, C, Z = [], [], [], []
        def P(y0, row, sd):
            zt = s.top(y0); kind, v = row; z = -s.draft * v if kind == 'u' else v if kind == 'z' else 0.95 + (zt - 0.95) * v
            if kind == 'u' and y0 > L * 0.3: z *= 1 - 0.45 * cl((y0 - L * 0.3) / (L * 0.2))       # the keel rises to the screws
            a, b = s.ends(z); u = (y0 + L / 2) / L; y = lerp(a, b, u)
            return (sd * s.half(y, z), y, z)
        m = len(rows); N = len(ys)
        for sd in (1, -1):
            for y in ys:
                for r in rows: V.append(P(y, r, sd))
        def quad(a, b, c, d, col, zone):
            F.append([a, b, c, d]); C.append(col); Z.append(zone)
        for si, sd in enumerate((1, -1)):
            for i in range(N - 1):
                if any(abs(ys[i] - (b - 0.001)) < 1e-6 for b in brks): continue
                for r in range(m - 1):
                    a, b = si * N * m + i * m + r, si * N * m + (i + 1) * m + r
                    c = '#3a2a27' if r < 3 else '#26282b' if r == 3 else HULL
                    f = [a, b, b + 1, a + 1]; quad(*(f if sd > 0 else f[::-1]), c, 'hull')
        for i in range(N - 1):      # keel plate and ends
            a, b = i * m, (i + 1) * m; quad(a, N * m + a, N * m + b, b, '#3a2a27', 'hull')
        for i, fl in ((0, 0), (N - 1, 1)):
            for r in range(m - 1):
                a, b = i * m + r, N * m + i * m + r; f = [a, a + 1, b + 1, b]; quad(*(f[::-1] if fl else f), '#3a2a27' if r < 3 else HULL, 'hull')
        # the deck, with a little camber, and the bulkhead where it steps down
        o = len(V); W = 4
        for y in ys:
            zt = s.top(y); a, b = s.ends(zt); yy = lerp(a, b, (y + L / 2) / L); h = s.half(yy, zt)
            for j in range(W + 1):
                t = j / W * 2 - 1; V.append((-h * t, yy, zt + camber * (1 - t * t)))
        for i in range(N - 1):
            step = any(abs(ys[i] - (b - 0.001)) < 1e-6 for b in brks)
            for j in range(W):
                a = o + i * (W + 1) + j; b = a + W + 1; quad(b, b + 1, a + 1, a, HOUSE if step else col, 'house' if step else zone)
        with k.big(): k.put(V, F, 'hull', HULL, C, Z)
    def edge(s, y0, y1, sd, inset=0.12, n=24, dz=0.0):
        """Points along the deck edge."""
        out = []
        for i in range(n + 1):
            y = lerp(y0, y1, i / n); out.append((sd * max(0.03, s.deck(y) - inset), y, s.top(y) + dz))
        return out

def cable(k, H, y0, y1, dz=-0.9, r=0.11):
    """The degaussing cable: the pipe that ran round every warship's side, a little below the deck edge."""
    for sd in (1, -1):
        pts = []
        for i in range(27):
            y = lerp(y0, y1, i / 26); z = H.top(y) + dz; pts.append((sd * (H.half(y, z) + r * 0.5), y, z))
        k.tube(pts, r, 5, 'hull', HULL)

def anchor(k, H, y, s=1.0):
    for sd in (1, -1):
        z = H.top(y) - 2.4 * s; x = H.half(y, z); slope = (H.half(y, z + 1) - H.half(y, z - 1)) / 2
        with k.at(sd * (x + 0.05), y, z, ry=sd * math.degrees(math.atan(slope)), s=s):
            k.cyl((-sd * 0.4, 0, 1.0), (sd * 0.12, 0, 1.0), 0.55, n=10, zone='hull', col=HULL)
            k.box((sd * 0.16, 0, 0.35), (0.2, 0.26, 1.9)); k.box((sd * 0.2, 0, -0.65), (0.34, 1.7, 0.34), 'dark', DARK)
            for q in (1, -1): k.prism([(sd * 0.05, q * 0.85 - 0.16), (sd * 0.4, q * 0.85 - 0.16), (sd * 0.4, q * 0.85 + 0.16), (sd * 0.05, q * 0.85 + 0.16)][::sd], -0.7, 0.35, 'dark', DARK, plan1=[(sd * 0.1, q * 0.72 - 0.05), (sd * 0.25, q * 0.72 - 0.05), (sd * 0.25, q * 0.72 + 0.05), (sd * 0.1, q * 0.72 + 0.05)][::sd])

def forecastle(k, H, ya, yw, s=1.0, wide=1.3):
    """Two anchor chains from the hawse to the windlass, capstans, bollards and a breakwater behind them."""
    for sd in (1, -1):
        n = int((yw - ya) / (0.62 * s))
        for i in range(n):
            y = ya + (i + 0.5) * (yw - ya) / n; x = sd * lerp(wide * 1.15, wide * 0.55, i / n) * s
            k.box((x, y, H.top(y) + 0.2 * s), (0.34 * s if i % 2 else 0.14 * s, 0.56 * s, 0.14 * s if i % 2 else 0.34 * s), 'dark', DARK)
        with k.at(sd * wide * 0.55 * s, yw + 0.7 * s, H.top(yw) + 0.1, s=s): k.lathe([(0.62, 0), (0.62, 0.25), (0.36, 0.42), (0.34, 0.8), (0.56, 1.0), (0.5, 1.12)], 12, 'house', HOUSE)
        for y in (ya + 2.2 * s, yw - 0.5 * s): bitts(k, sd * (H.deck(y) - 0.9 * s), y, H.top(y), s)
    k.box((0, yw + 1.9 * s, H.top(yw) + 0.4 * s), (3.2 * s, 1.1 * s, 0.8 * s))

def bitts(k, x, y, z, s=1.0):
    with k.at(x, y, z + 0.05, s=s):
        k.box((0, 0, 0.06), (0.44, 1.5, 0.12), 'dark', DARK)
        for q in (1, -1): k.cyl((0, q * 0.45, 0.1), (0, q * 0.45, 0.75), 0.17, 0.2, 8)

def breakwater(k, H, y, h=1.0, back=3.0, frac=0.8):
    for sd in (1, -1):
        a, b = Vector((0, y, H.top(y))), Vector((sd * H.deck(y + back) * frac, y + back, H.top(y + back))); t = Vector((0, 0.12, 0))
        v = [a, b, b + t, a + t]; v += [p + Vector((0, -0.35, h)) for p in v]; f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]
        k.put(v, f if sd > 0 else [q[::-1] for q in f], 'house', HOUSE)
        for u in (0.25, 0.5, 0.75):
            p = a.lerp(b, u); k.box((p.x, p.y + 0.35, p.z + h * 0.4), (0.08, 0.6, h * 0.75))

# ================================================================== the superstructure
def house(k, plan, z0, z1, over=0.22, rail=True, roof=('steel', DECK), col=HOUSE, big=True, slab=0.14, h=1.05, gap=None):
    """Walls, a slightly overhanging roof you could walk on, and a railing round it."""
    with k.big(big):
        k.prism(plan, z0, z1, 'house', col, bottom=False); P = grow(plan, over); k.prism(P, z1, z1 + slab, 'house', col, top=roof)
    if rail: k.strip([(x, y, z1 + slab) for x, y in grow(plan, over - 0.06)], h, closed=True)
    return z1 + slab

def door(k, x, y, z, face, s=1.0):
    """A steel door with dogs and a handle, standing proud of the wall. face: 'x', '-x', 'y', '-y' (the way it looks)."""
    rz = {'y': 180, '-y': 0, 'x': 90, '-x': -90}[face]
    with k.at(x, y, z, rz=rz, s=s):
        k.box((0, -0.03, 1.15), (0.92, 0.07, 1.86), 'house', '#87909a'); k.box((0, -0.08, 1.15), (0.74, 0.05, 1.66), 'house', '#a0a8ae')
        k.box((0.26, -0.13, 1.1), (0.06, 0.06, 0.24), 'dark', DARK)
        for q in (0.5, 1.8): k.box((-0.42, -0.08, q), (0.1, 0.07, 0.14), 'dark', DARK)

def ports(k, p0, p1, n, face, r=0.19):
    """A row of brass-rimmed portholes between two points on a wall."""
    a, b = Vector(p0), Vector(p1); d = {'y': (0, 1, 0), '-y': (0, -1, 0), 'x': (1, 0, 0), '-x': (-1, 0, 0)}[face]; d = Vector(d)
    for i in range(n):
        p = a.lerp(b, i / max(1, n - 1))
        k.cyl(p, p + d * 0.06, r * 1.32, r * 1.2, 8, 'house', HOUSE, cap0=False); k.cyl(p + d * 0.05, p + d * 0.07, r, r, 8, 'glass', GLASS, cap0=False)

def bridge_windows(k, plan, z0, z1, w=1.0, wall=0.16, eyebrow=0.4, skip=None):
    """A wheelhouse front: dark glass all the way round with a pillar between the panes, a sill and a sun visor."""
    P = [Vector(p) for p in plan]; n = len(P)
    with k.big(): k.prism(plan, z0, z1, 'glass', GLASS)
    Q = grow(plan, 0.05)
    k.prism(Q, z0 - 0.1, z0 + 0.08); k.prism(grow(plan, eyebrow), z1 - 0.06, z1 + 0.06)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; l = (b - a).length
        if l < 0.3: continue
        m = max(1, round(l / w)); ang = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
        for j in range(m):
            p = a.lerp(b, j / m)
            with k.at(p.x, p.y, 0, rz=ang): k.box((0, 0, (z0 + z1) / 2), (wall, 0.14, z1 - z0))

def ladder(k, a, b, w=0.5):
    a, b = Vector(a), Vector(b); d = (b - a); s = Vector((0, 0, 1)).cross(d); s = (s if s.length > 1e-3 else Vector((1, 0, 0))).normalized() * w / 2
    k.strips.append(([k.M @ (a - s), k.M @ (b - s), k.M @ (b + s), k.M @ (a + s)], [0, max(1, round(d.length / 1.2))], 2))

def stairs(k, x, y, z0, z1, dy, w=0.8):
    """An inclined ladder with treads and handrails."""
    n = max(4, int((z1 - z0) / 0.42))
    for i in range(1, n): k.box((x, y + dy * i / n, lerp(z0, z1, i / n)), (w, 0.24, 0.05), 'dark', DARK)
    for q in (1, -1):
        k.tube([(x + q * w / 2, y, z0), (x + q * w / 2, y + dy, z1)], 0.05, 4, 'house', HOUSE); k.tube([(x + q * w / 2, y, z0 + 0.9), (x + q * w / 2, y + dy, z1 + 0.9)], 0.025, 3, 'house', HOUSE)

def raft(k, x, y, z, sd, l=2.6, h=1.3, n=1, tilt=12):
    """A cork life float leaning on the superstructure."""
    for i in range(n):
        with k.at(x + sd * i * 0.34, y, z, ry=sd * -tilt):
            pts = []
            for a in range(12):
                t = 2 * math.pi * a / 12; c, q = math.cos(t), math.sin(t); pts.append((0, math.copysign(abs(c) ** 0.55, c) * (l / 2 - 0.16), math.copysign(abs(q) ** 0.55, q) * (h / 2 - 0.16)))
            k.tube(pts, 0.17, 6, 'canvas', '#9a968a', closed=True); k.strips.append(([k.M @ Vector(p) for p in ((0, -l / 2 + 0.2, -h / 2 + 0.2), (0, l / 2 - 0.2, -h / 2 + 0.2), (0, l / 2 - 0.2, h / 2 - 0.2), (0, -l / 2 + 0.2, h / 2 - 0.2))], [0, 3], 3))

def boat(k, x, y, z, l=7.5, w=2.1, davits=True, cover=False, cabin=False, sd=1):
    """A whaleboat or motor launch on its chocks, under a pair of curved davits."""
    st = [(-0.5, 0.05, 0.62, 0.35), (-0.38, 0.58, 0.55, 0.12), (-0.2, 0.92, 0.5, 0.0), (0.05, 1.0, 0.46, 0.0), (0.3, 0.9, 0.48, 0.02), (0.44, 0.7, 0.52, 0.14), (0.5, 0.46, 0.55, 0.24)]
    V, F, C, Z = [], [], [], []
    for (u, b, zt, zb) in st:
        for (f, g) in ((0, 0), (0.62, 0.34), (0.94, 0.72), (1, 1)): V.append((b * w / 2 * f, u * l, lerp(zb, zt, g) * w * 0.55))
        for (f, g) in ((-0.86, 1), ): V.append((0.86 * b * w / 2, u * l, zt * w * 0.55)); V.append((0.7 * b * w / 2, u * l, lerp(zb, zt, 0.4) * w * 0.55)); V.append((0, u * l, lerp(zb, zt, 0.36) * w * 0.55))
    m = 7; faces = []
    for i in range(len(st) - 1):
        for j in range(m - 1): faces.append(([i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1], 'boat' if j < 4 else 'wood', WHITE if j < 3 else '#6b7a86' if j == 3 else WOOD))
    e = (len(st) - 1) * m; faces.append(([e + j for j in range(7)], 'boat', WHITE))
    with k.at(x, y, z):
        for mir in (1, -1):
            with k.at(s=(mir, 1, 1)): k.put(V, [f for f, _, _ in faces], 'boat', WHITE, [c for _, _, c in faces], [q for _, q, _ in faces])
        if cover: k.prism(rrect(w * 0.86, l * 0.8, w * 0.36, w * 0.2, 3), w * 0.27, w * 0.42, 'canvas', CANVAS, plan1=rrect(w * 0.2, l * 0.76, 0.05, 0.05, 3))
        elif cabin:
            k.prism(rrect(w * 0.7, l * 0.34, w * 0.2, 0.05, 3, 0, -l * 0.12), w * 0.2, w * 0.58, 'house', HOUSE); k.prism(rrect(w * 0.62, l * 0.2, 0.1, 0.05, 2, 0, l * 0.12), w * 0.2, w * 0.5, 'canvas', CANVAS)
        else:
            for u in (-0.28, -0.08, 0.12, 0.3): k.box((0, u * l, w * 0.24), (w * 0.8, 0.26, 0.06), 'wood', WOOD)
        for u in (-0.27, 0.27): k.box((0, u * l, -0.1), (w * 0.6, 0.22, 0.5), 'dark', DARK)
        if davits:
            for u in (-0.36, 0.36):
                b = -sd * w * 0.62; pts = [(b, u * l, -1.5), (b, u * l, w * 0.75)] + [(b + sd * (1 - math.cos(t)) * w * 0.52, u * l, w * 0.75 + math.sin(t) * w * 0.55) for t in (0.5, 1.0, 1.5, 2.0)]
                k.tube(pts, 0.1, 6, 'house', HOUSE); k.tube([pts[-1], (0, u * l * 0.92, w * 0.3)], 0.03, 3)

def funnel(k, x, y, z, rx, ry, h, rake=8, pipes=3, cap=1.0, plat=None):
    """An oval stack with a raised black cap over a grating, a rim, steam pipes up the back and a platform round it."""
    sh = math.tan(math.radians(rake))
    old = k.M; from mathutils import Matrix; S = Matrix.Identity(4); S[1][2] = sh; k.M = old @ Matrix.Translation((x, y, z)) @ S
    with k.big():
        k.lathe([(1.1, 0), (1.1, 0.35), (1.0, 0.5), (1.0, h - cap - 0.1), (1.035, h - cap), (1.035, h), (0.96, h), (0.94, h - 1.1)], 24, 'house', HOUSE, rx, ry, cap0=False, cols=[HOUSE] * 4 + ['#2a2d30'] * 3, zones=['house'] * 4 + ['stack'] * 3)
    for q in (0.33, 0.66): k.ring(1.02, 0.03, h * q - 0.05, h * q + 0.05, 24, 'house', HOUSE, rx, ry)
    for q in range(-2, 3): k.box((q * rx * 0.36, 0, h - 0.32), (0.07, ry * 1.8 * math.sqrt(max(0.1, 1 - (q * 0.36) ** 2)), 0.16), 'stack', '#2a2d30')
    for q in range(-2, 3): k.box((0, q * ry * 0.36, h - 0.24), (rx * 1.8 * math.sqrt(max(0.1, 1 - (q * 0.36) ** 2)), 0.07, 0.1), 'stack', '#2a2d30')
    for i in range(pipes):
        a = math.radians(90 + (i - (pipes - 1) / 2) * 24); px, py = math.cos(a) * rx * 1.1, math.sin(a) * ry * 1.07; r = 0.16 if i != 1 else 0.22
        k.tube([(px, py, 0), (px, py, h + 0.3), (px * 1.05, py + 0.35, h + 0.75)], r, 6, 'house', HOUSE)
    for a in (-60, 240): ax, ay = math.cos(math.radians(a)) * rx * 1.02, math.sin(math.radians(a)) * ry * 1.02; ladder(k, (ax, ay, 0.4), (ax, ay, h - 0.2), 0.42)
    k.cyl((0, -ry * 1.02, h * 0.72), (0, -ry * 1.32, h * 0.76), 0.12, 0.26, 8, 'house', BRASS)          # the siren
    if plat:
        with k.at(z=plat): k.lathe([(1.0, 0), (1.0 + 0.95 / rx, 0), (1.0 + 0.95 / rx, 0.1), (1.0, 0.1)], 20, 'house', HOUSE, rx, ry * (1 + 0.95 / ry) / (1 + 0.95 / rx), closed=True)
        k.strip([(math.cos(2 * math.pi * i / 20) * (rx + 0.88), math.sin(2 * math.pi * i / 20) * (ry + 0.88), plat + 0.1) for i in range(20)], 1.05, closed=True)
    k.M = old
    return (x, y + sh * h, z + h + 0.4)

def searchlight(k, x, y, z, rz=0, s=1.0, tilt=20):
    with k.at(x, y, z, rz=rz, s=s):
        k.lathe([(0.34, 0), (0.24, 0.3), (0.2, 0.55)], 8, 'house', HOUSE); k.box((0, 0, 0.62), (1.16, 0.2, 0.1))
        for q in (1, -1): k.box((q * 0.56, 0, 0.98), (0.07, 0.24, 0.8))
        with k.at(z=1.1, rx=90 - tilt): k.lathe([(0.3, -0.42), (0.46, -0.28), (0.5, 0.34), (0.46, 0.36)], 12, 'house', '#7d858c', cols=['#7d858c', '#7d858c', '#d8dde0'], zones=['house', 'house', 'lamp'])

def vent(k, x, y, z, h=1.3, r=0.3, rz=0):
    """A cowl ventilator."""
    with k.at(x, y, z, rz=rz):
        k.cyl((0, 0, 0), (0, 0, h), r, r, 8, 'house', HOUSE, cap1=False)
        k.tube([(0, 0, h - 0.05), (0, -r * 0.35, h + r * 0.7), (0, -r * 1.2, h + r * 1.05)], r, 8, 'house', HOUSE); k.cyl((0, -r * 1.1, h + r * 1.02), (0, -r * 1.45, h + r * 1.12), r * 1.05, r * 1.45, 8, 'house', HOUSE, cap1=False); k.cyl((0, -r * 1.3, h + r * 1.08), (0, -r * 1.34, h + r * 1.09), r * 1.2, r * 1.2, 8, 'dark', '#14171a', cap0=False)

def mushroom(k, x, y, z, r=0.42, h=0.75):
    with k.at(x, y, z): k.lathe([(r * 0.55, 0), (r * 0.55, h * 0.7), (r, h * 0.66), (r * 0.86, h * 0.95), (0.01, h * 1.06)], 9, 'house', HOUSE)

def locker(k, x, y, z, w=1.0, l=2.0, h=0.9):
    k.box((x, y, z + h / 2), (w, l, h)); k.box((x, y, z + h + 0.03), (w + 0.08, l + 0.08, 0.06), 'house', '#7f888f')

def reel(k, x, y, z, w=1.2, r=0.45):
    """A drum of rope or wire."""
    for q in (1, -1): k.cyl((x + q * w / 2, y, z + r + 0.12), (x + q * (w / 2 + 0.06), y, z + r + 0.12), r, r, 10, 'house', HOUSE); k.box((x + q * (w / 2 + 0.09), y, z + r * 0.6), (0.08, 0.3, r * 1.2))
    k.cyl((x - w / 2, y, z + r + 0.12), (x + w / 2, y, z + r + 0.12), r * 0.74, n=10, zone='rope', col='#8e8264')

def sailor(k, x, y, z, rz=0, lean=0, vest=None, trousers='#3f4f68', sleeve='#5b6b84', hat='#5f666c'):
    """One of the crew: about 90 triangles, there for the size of everything round them."""
    vest = vest or k.rnd.choice(['#5b6b84', '#5b6b84', '#7f8a94', '#8a7f5e', '#9a8434'])
    with k.at(x, y, z, rz=rz, rx=lean):
        for q in (1, -1): k.cyl((q * 0.1, 0.02, 0), (q * 0.09, 0, 0.86), 0.08, 0.1, 5, 'crew', trousers)
        k.prism([(0.2, 0.12), (-0.2, 0.12), (-0.2, -0.12), (0.2, -0.12)], 0.84, 1.46, 'crew', vest, plan1=[(0.23, 0.1), (-0.23, 0.1), (-0.23, -0.1), (0.23, -0.1)])
        up = k.rnd.random() < 0.3
        for q in (1, -1): k.tube([(q * 0.26, 0, 1.4), (q * 0.33, -0.08, 1.12), (q * 0.24, -0.36, 1.2 if not up else 1.62)], 0.055, 4, 'crew', sleeve)
        k.ball((0, -0.02, 1.62), 0.125, 6, 5, 'crew', '#b58a6c'); k.lathe([(0.17, 1.62), (0.16, 1.7), (0.1, 1.79), (0.01, 1.81)], 7, 'crew', hat)

# ================================================================== guns
def barrel(k, l, r, bag=None, n=9, flare=False):
    """Along the local -Y from the origin."""
    if bag: k.cyl((0, 0.15, 0), (0, -bag * 0.55, 0), r * 2.5, r * 2.2, n, 'canvas', CANVAS); k.cyl((0, -bag * 0.55, 0), (0, -bag, 0), r * 2.2, r * 1.35, n, 'canvas', CANVAS, cap0=False)
    k.cyl((0, 0, 0), (0, -l * 0.42, 0), r * 1.3, r * 1.2, n, 'gun', GUN, cap0=False); k.cyl((0, -l * 0.42, 0), (0, -l + 0.12, 0), r, r * 0.8, n, 'gun', GUN)
    k.cyl((0, -l + 0.3, 0), (0, -l, 0), r * 0.86, r * (1.25 if flare else 1.02), n, 'gun', GUN)

def turret(k, x, y, z, w, l, h, guns, bl, br, face=1, elev=6, base=0.5, ears=False, train=0, gap=0.3, back=0.16):
    """A closed gunhouse: a chamfered front plate sloping back, a roof with sights and hatches, blast bags at the barrels."""
    with k.at(x, y, z, rz=(0 if face > 0 else 180) + train):
        with k.big():
            k.cyl((0, 0, -0.3), (0, 0, base), w * 0.47, n=20, zone='house', col=HOUSE)
            c = w * 0.2; P = [(w / 2, l / 2 - c * 0.7), (w / 2 - c * 0.7, l / 2), (-w / 2 + c * 0.7, l / 2), (-w / 2, l / 2 - c * 0.7), (-w / 2, -l / 2 + c * 1.6), (-w / 2 + c, -l / 2), (w / 2 - c, -l / 2), (w / 2, -l / 2 + c * 1.6)]
            Q = [(a * 0.93, b if b > 0 else b + (l * back if b < -l * 0.45 else l * back * 0.55)) for a, b in P]
            k.prism(P, base, base + h * 0.42, bottom=True); k.prism(P, base + h * 0.42, base + h, plan1=Q, bottom=False, top=('house', '#8c959c'))
        for i in range(guns):
            gx = (i - (guns - 1) / 2) * w * gap; ez = base + h * 0.5
            k.box((gx, -l / 2 + l * back * 0.34, ez + h * 0.04), (br * 5.4, l * 0.1, h * 0.5), 'dark', '#1b1e21')
            with k.at(gx, -l / 2 + l * back * 0.1, ez, rx=-(elev + (i - 1) * 0.6)):
                with k.big(): k.cyl((0, 0, 0), (0, -bl, 0), br, br * 0.85, 8, 'gun', GUN)
                barrel(k, bl, br * 1.06, bag=bl * 0.13, n=10)
        t = base + h
        for q in (1, -1): k.box((q * w * 0.24, l * 0.12, t + 0.06), (w * 0.15, w * 0.17, 0.1), 'house', '#87909a'); k.box((q * w * 0.3, -l * 0.1, t + 0.16), (0.3, 0.42, 0.32))
        k.strip([(a * 0.95, b * 0.95, t) for a, b in Q[:4]], 0.8); ladder(k, (w * 0.2, l / 2 + 0.06, base), (w * 0.2, l / 2 + 0.06, t), 0.42)
        door(k, -w * 0.18, l / 2, base - 0.1, 'y', s=min(1, h / 2.4))
        if ears:
            for q in (1, -1): k.cyl((q * w * 0.4, l * 0.27, base + h * 0.72), (q * w * 0.66, l * 0.27, base + h * 0.72), h * 0.17, h * 0.15, 10, 'house', HOUSE); k.box((q * w * 0.655, l * 0.27 - h * 0.13, base + h * 0.72), (0.16, 0.1, h * 0.14), 'glass', GLASS)

def tub(k, x, y, z, r=2.0, h=1.05, n=14, floor=True, legs=0.0, flare=1.0):
    """A splinter shield round a gun, with a floor (and a cone under it when it stands out from the side)."""
    with k.at(x, y, z):
        with k.big(): k.lathe([(r - 0.12, 0), (r, 0), (r * flare, h), (r * flare - 0.1, h)], n, 'house', HOUSE, closed=True, cols=[HOUSE] * 3 + ['#7f888f'])
        if floor: k.cyl((0, 0, -0.12), (0, 0, 0.02), r + 0.05, n=n, zone='steel', col=DECK)
        if legs: k.lathe([(r * 0.3, -legs), (r * 0.95, -0.1)], n, 'house', HOUSE)
        for i in range(0, n, 3):
            a = 2 * math.pi * (i + 0.5) / n; k.box((math.cos(a) * (r - 0.3), math.sin(a) * (r - 0.3), 0.3), (0.42, 0.42, 0.5), 'house', '#7f888f')

def mg20(k, x, y, z, rz=0, elev=38, crew=True):
    """A single 20 mm gun on its pedestal, with shield plates, a drum and shoulder rests."""
    with k.at(x, y, z, rz=rz):
        k.lathe([(0.34, 0), (0.2, 0.25), (0.13, 0.95), (0.16, 1.1)], 8, 'house', HOUSE)
        with k.at(z=1.25, rx=-elev):
            k.box((0, 0.1, 0), (0.16, 1.0, 0.2), 'gun', GUN); k.cyl((0, -0.4, 0.02), (0, -1.75, 0.02), 0.05, 0.035, 6, 'gun', GUN); k.cyl((-0.13, 0.1, 0.24), (0.13, 0.1, 0.24), 0.2, n=9, zone='gun', col=GUN)
            for q in (1, -1): k.box((q * 0.34, -0.34, 0.05), (0.5, 0.04, 0.8)); k.tube([(q * 0.12, 0.55, 0), (q * 0.22, 0.95, 0.05)], 0.035, 4, 'gun', GUN)
        if crew: sailor(k, 0, 0.95, 0, 0, vest='#7f8a94')

def bofors(k, x, y, z, rz=0, twin=2, elev=28, crew=1):
    """A twin (or quad, twin=4) 40 mm mount with its long barrels, flash cones, loaders' platform and shields."""
    with k.at(x, y, z, rz=rz):
        w = 0.55 if twin == 2 else 1.0
        k.lathe([(0.95, 0), (0.9, 0.22), (0.5, 0.35), (0.45, 0.6)], 12, 'house', HOUSE); k.box((0, 0.15, 0.68), (w * 2 + 1.3, 2.2, 0.12), 'steel', DECK)
        for q in (1, -1): k.box((q * (w + 0.35), -0.05, 1.12), (0.14, 1.0, 0.8)); k.prism([(q * (w + 0.2) - 0.4, -0.85), (q * (w + 0.2) + 0.4, -0.85), (q * (w + 0.2) + 0.4, -0.8), (q * (w + 0.2) - 0.4, -0.8)], 0.74, 1.75, 'house', HOUSE)
        with k.at(0, 0, 1.35, rx=-elev):
            xs = (-0.24, 0.24) if twin == 2 else (-0.75, -0.42, 0.42, 0.75)
            for b in xs:
                k.box((b, 0.25, 0.02), (0.24, 1.1, 0.4), 'gun', GUN); k.box((b, 0.35, 0.36), (0.14, 0.34, 0.4), 'gun', BRASS)
                k.cyl((b, -0.3, 0), (b, -1.1, 0), 0.11, 0.09, 7, 'gun', GUN); k.cyl((b, -1.1, 0), (b, -2.55, 0), 0.055, 0.045, 6, 'gun', GUN); k.cyl((b, -2.5, 0), (b, -2.85, 0), 0.05, 0.12, 7, 'gun', GUN)
            with k.big(): k.box((0, -1.1, 0), (max(xs) * 2, 2.6, 0.12), 'gun', GUN)
        for i in range(crew): sailor(k, (i - (crew - 1) / 2) * 1.0, 1.2, 0.0, k.rnd.uniform(-25, 25))

def dual(k, x, y, z, rz=0, elev=16, s=1.0):
    """A twin five-inch mount: a rounded gunhouse with two slim barrels that can point almost straight up."""
    with k.at(x, y, z, rz=rz, s=s):
        with k.big():
            k.cyl((0, 0, -0.2), (0, 0, 0.35), 1.7, n=18, zone='house', col=HOUSE)
            P = rrect(3.5, 4.2, 0.9, 0.5, 3); k.prism(P, 0.35, 1.7, bottom=True); k.prism(P, 1.7, 2.7, plan1=[(a * 0.86, b * 0.84 + 0.22) for a, b in P], bottom=False, top=('house', '#8c959c'))
        for q in (1, -1):
            k.box((q * 0.62, -1.78, 1.75), (0.5, 0.7, 1.5), 'dark', '#1b1e21')
            with k.at(q * 0.62, -1.7, 1.6, rx=-elev):
                with k.big(): k.cyl((0, 0, 0), (0, -4.6, 0), 0.13, 0.11, 7, 'gun', GUN)
                barrel(k, 4.6, 0.14, bag=0.7, n=9)
            k.box((q * 1.2, 0.2, 2.74), (0.6, 0.7, 0.1), 'house', '#87909a')
        k.box((0, 0.5, 2.86), (0.6, 0.8, 0.34)); door(k, 1.75, 0.8, 0.3, 'x'); door(k, -1.75, 0.8, 0.3, '-x')

def director(k, x, y, z, s=1.0, rz=0, dish=True):
    """A gun director: a drum, a tall box with rangefinder arms, and a small radar frame on its roof."""
    with k.at(x, y, z, rz=rz, s=s):
        with k.big():
            k.cyl((0, 0, 0), (0, 0, 0.9), 1.15, 1.05, 14, 'house', HOUSE); P = rrect(2.5, 2.7, 0.5, 0.35, 3); k.prism(P, 0.9, 2.5, plan1=[(a * 0.94, b * 0.92) for a, b in P], bottom=True)
        k.cyl((-2.35, 0.45, 1.85), (2.35, 0.45, 1.85), 0.2, n=9, zone='house', col=HOUSE)
        for q in (1, -1): k.cyl((q * 2.0, 0.45, 1.85), (q * 2.36, 0.45, 1.85), 0.28, n=9, zone='house', col=HOUSE); k.box((q * 2.18, 0.2, 1.85), (0.2, 0.12, 0.2), 'glass', GLASS); k.box((q * 0.6, -1.32, 1.9), (0.4, 0.12, 0.3), 'glass', GLASS)
        if dish:
            for q in (1, -1): k.box((q * 0.7, 0.2, 2.75), (0.12, 0.5, 0.6))
            k.panel((-1.1, -0.5, 2.85), (1.1, -0.5, 2.85), (1.1, -0.1, 3.85), (-1.1, -0.1, 3.85), 'net', 0.5); k.tube([(-1.1, -0.5, 2.85), (1.1, -0.5, 2.85), (1.1, -0.1, 3.85), (-1.1, -0.1, 3.85)], 0.05, 4, closed=True); k.tube([(0, 0.2, 3.0), (0, -1.1, 3.4)], 0.04, 4)

def torpedoes(k, x, y, z, n=5, rz=0):
    """A bank of torpedo tubes on its turntable, with the aimer's blast hood."""
    with k.at(x, y, z, rz=rz):
        with k.big():
            k.cyl((0, 0.4, 0), (0, 0.4, 0.42), 1.35, n=16, zone='house', col=HOUSE)
            for i in range(n):
                b = (i - (n - 1) / 2) * 0.66; k.cyl((b, 4.0, 0.86), (b, -4.0, 0.86), 0.31, n=9, zone='house', col='#828b92')
        for i in range(n):
            b = (i - (n - 1) / 2) * 0.66
            for q in (-3.2, -1.2, 1.4, 3.2): k.cyl((b, q - 0.06, 0.86), (b, q + 0.06, 0.86), 0.345, n=9, zone='house', col=HOUSE)
            k.cyl((b, -4.0, 0.86), (b, -4.05, 0.86), 0.25, n=9, zone='dark', col='#1b1e21'); k.box((b, 4.06, 0.86), (0.2, 0.12, 0.2), 'gun', BRASS); k.cyl((b, 1.6, 1.16), (b, 2.5, 1.16), 0.09, n=6, zone='house', col=HOUSE)
        for q in (-2.2, 2.2): k.box((0, q, 0.52), (n * 0.66, 0.24, 0.16))
        k.ball((n * 0.33 - 0.3, 0.4, 1.3), 0.75, 10, 6, 'house', HOUSE, s=(1, 1.1, 0.8))

def depth_charges(k, x, y, z, n=5, rz=0):
    """A stern rack of depth charges, its rails sloping to the edge."""
    with k.at(x, y, z, rz=rz):
        for q in (1, -1):
            for h in (0.25, 0.95): k.tube([(q * 0.55, -n * 0.72 + 0.2, h + 0.3), (q * 0.55, 1.2, h)], 0.05, 4, 'house', HOUSE)
            for i in range(4): yy = lerp(-n * 0.72 + 0.3, 1.0, i / 3); k.box((q * 0.55, yy, 0.55), (0.07, 0.07, 1.1))
        for i in range(n): yy = 0.6 - i * 0.7; k.cyl((-0.44, yy, 0.66 + i * 0.05), (0.44, yy, 0.66 + i * 0.05), 0.31, n=10, zone='dark', col='#4a5054')

def mast(k, x, y, z, h, yard=6.0, r=0.3, legs=(1.7, 2.4), top=2.6, plats=(0.5,), wires=None):
    """A tripod mast: a pole with two raking legs, a lookout top, yards with halyards, and a lighter topmast."""
    with k.big():
        k.cyl((x, y, z), (x, y, z + h * 0.66), r, r * 0.72, 9, 'house', HOUSE); k.cyl((x, y, z + h * 0.64), (x, y, z + h), r * 0.5, r * 0.22, 7, 'house', '#6e767d')
        if legs:
            for q in (1, -1): k.cyl((x + q * legs[0], y + legs[1], z), (x, y, z + h * 0.52), r * 0.62, r * 0.5, 7, 'house', HOUSE)
        k.cyl((x - yard / 2, y + 0.1, z + h * 0.72), (x, y + 0.1, z + h * 0.72), 0.06, 0.12, 6); k.cyl((x + yard / 2, y + 0.1, z + h * 0.72), (x, y + 0.1, z + h * 0.72), 0.06, 0.12, 6)
    for q in (1, -1):
        for f in (0.45, 0.7, 0.95): k.tube([(x + q * yard / 2 * f, y + 0.1, z + h * 0.72), (x + q * (yard / 2 * f * 0.7 + 0.6), y + 0.9, z + 0.4)], 0.022, 3, 'dark', '#4c5257'); k.box((x + q * yard / 2 * f, y + 0.1, z + h * 0.72 + 0.14), (0.12, 0.12, 0.24), 'house', WHITE)
    for f in plats:
        p = f * h; k.cyl((x, y, z + p), (x, y, z + p + 0.1), top / 2, n=12, zone='house', col=HOUSE); k.strip([(x + math.cos(i * math.pi / 6) * top / 2 * 0.95, y + math.sin(i * math.pi / 6) * top / 2 * 0.95, z + p + 0.1) for i in range(12)], 1.0, closed=True)
    ladder(k, (x, y - r * 1.05, z), (x, y - r * 0.8, z + h * 0.62), 0.4)
    k.ball((x, y, z + h), 0.13, 6, 4, 'lamp', '#c9ced2')

def bedspring(k, w, h, name_zone='dark', depth=0.35):
    """A flat air-search aerial round the local origin: a grid of wires in a frame with its struts behind."""
    k.panel((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2), 'net', 1.0)
    k.tube([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], 0.07, 4, 'dark', '#565c62', closed=True)
    for q in (-0.25, 0.25): k.tube([(q * w, 0.02, -h / 2), (q * w, depth, 0), (q * w, 0.02, h / 2)], 0.05, 4, 'dark', '#565c62')
    k.tube([(-w * 0.25, depth, 0), (w * 0.25, depth, 0)], 0.07, 4, 'dark', '#565c62')
    n = max(3, int(w / 0.7))
    for i in range(n):
        for j in range(max(2, int(h / 0.8))): k.box((-w / 2 + (i + 0.5) * w / n, -0.16, -h / 2 + (j + 0.5) * h / max(2, int(h / 0.8))), (w / n * 0.72, 0.03, 0.04), 'dark', '#6d747a')

def dish(k, r, zone='dark'):
    """A round search aerial: a shallow bowl of mesh with ribs and a feed."""
    N = 16; pts = lambda f: [(math.cos(2 * math.pi * i / N) * r * f, -0.32 * r * f * f, math.sin(2 * math.pi * i / N) * r * f) for i in range(N)]
    for f0, f1 in ((0.0, 0.34), (0.34, 0.68), (0.68, 1.0)):
        a, b = pts(f0), pts(f1)
        for i in range(N): j = (i + 1) % N; k.strips.append(([k.M @ Vector(p) for p in (a[i], a[j], b[j], b[i])], [i * 0.5, i * 0.5 + 0.5], 3))
    k.tube(pts(1.0), 0.07, 4, 'dark', '#565c62', closed=True); k.tube(pts(0.55), 0.045, 4, 'dark', '#565c62', closed=True)
    for i in range(0, N, 2): p = pts(1.0)[i]; q = pts(0.5)[i]; k.tube([(0, 0.1, 0), (q[0], q[1] + 0.05, q[2]), p], 0.05, 4, 'dark', '#565c62')
    for i in (2, 6, 10, 14): k.tube([pts(0.8)[i], (0, -r * 0.62, 0)], 0.035, 3, 'dark', '#565c62')
    k.box((0, -r * 0.62, 0), (0.4, 0.3, 0.3)); k.box((0, 0.35, 0), (0.7, 0.6, 0.9))

def floatplane(k, x, y, z, rz=0):
    """The scout on the catapult: one big float, folded nothing, no markings."""
    with k.at(x, y, z, rz=rz):
        G, U = '#6f7d88', '#a9b1b6'
        prof = [(0.05, -4.6), (0.62, -4.3), (0.72, -3.4), (0.7, -2.2), (0.62, 0), (0.42, 2.4), (0.16, 4.6), (0.05, 5.0)]
        with k.at(z=1.9, rx=-90): k.lathe([(r, t) for r, t in prof], 12, 'plane', G, 1.0, 1.12)
        with k.at(z=0.35, rx=-90): k.lathe([(0.05, -4.4), (0.34, -3.9), (0.46, -2.2), (0.46, 0.6), (0.26, 2.8), (0.05, 4.0)], 10, 'plane', U, 1.0, 1.15)
        k.prism([(0.6, -2.6), (5.6, -2.1), (6.1, -1.5), (5.6, -0.95), (0.6, -0.8), (-0.6, -0.8), (-5.6, -0.95), (-6.1, -1.5), (-5.6, -2.1), (-0.6, -2.6)][::-1], 1.55, 1.75, 'plane', G)
        k.prism([(0.2, 3.7), (1.9, 3.95), (1.9, 4.6), (0.2, 4.8), (-0.2, 4.8), (-1.9, 4.6), (-1.9, 3.95), (-0.2, 3.7)][::-1], 1.96, 2.05, 'plane', G)
        with k.at(0, 4.3, 2.0, ry=90): k.prism([(-1.7, 0.55), (-1.7, 0.0), (0, -0.7), (0, 0.6)], -0.05, 0.05, 'plane', G)
        for q in (1, -1): k.tube([(0, -1.8 * q, 0.75), (0, -1.6 * q, 1.4)], 0.09, 5, 'plane', G); k.tube([(q * 0.4, -1.4, 1.3), (q * 3.4, -1.5, 1.55)], 0.05, 4); k.ball((q * 4.6, -1.5, 0.95), 0.3, 7, 5, 'plane', U, s=(0.8, 2.6, 0.8)); k.tube([(q * 4.6, -1.5, 1.1), (q * 4.6, -1.5, 1.6)], 0.05, 4)
        k.prism(rrect(0.8, 3.0, 0.3, 0.3, 2, 0, 0.2), 2.4, 2.95, 'glass', GLASS, plan1=rrect(0.4, 2.5, 0.15, 0.15, 2, 0, 0.3))
        with k.at(0, -4.65, 1.9, ry=25): k.box((0, 0, 0), (0.18, 0.06, 2.9), 'dark', DARK)

def crane(k, x, y, z, h, l, rz=0, up=35):
    """A lattice crane: a post, a jib with its rigging, a hook."""
    with k.at(x, y, z, rz=rz):
        with k.big(): k.cyl((0, 0, 0), (0, 0, h), 0.42, 0.34, 10, 'house', HOUSE)
        a = math.radians(up); e = (0, -math.cos(a) * l, h * 0.3 + math.sin(a) * l); s = (0, 0, h * 0.3)
        for q in (1, -1):
            for d in (0, 0.6): k.tube([(q * 0.35, 0, s[2] + d), (q * 0.12, e[1], e[2])], 0.07, 4, 'house', HOUSE)
            k.strips.append(([k.M @ Vector(p) for p in ((q * 0.35, 0, s[2]), (q * 0.12, e[1], e[2]), (q * 0.12, e[1], e[2] + 0.05), (q * 0.35, 0, s[2] + 0.6))], [0, round(l / 0.8)], 1))
        k.tube([(0, 0, h - 0.1), e], 0.035, 3); k.tube([e, (0, e[1], e[2] - l * 0.3)], 0.03, 3); k.box((0, e[1], e[2] - l * 0.3), (0.24, 0.24, 0.5), 'dark', DARK); k.box((0, 0.6, s[2]), (1.2, 1.3, 1.1))

def wires(k, *runs):
    """Aerials: thin wires between two points, sagging a little."""
    for a, b in runs:
        a, b = Vector(a), Vector(b); k.tube([a, a.lerp(b, 0.5) - Vector((0, 0, (b - a).length * 0.02)), b], 0.024, 3, 'dark', '#4c5257')

def screws(k, H, xs, y, z, r):
    """Shafts, screws and a rudder: seen only when she rolls over."""
    for x in xs:
        k.cyl((x, y - H.L * 0.12, z + 1.1), (x, y, z), 0.16, n=6, zone='hull', col='#3a2a27')
        for i in range(3):
            with k.at(x, y + 0.15, z, ry=i * 120): k.box((0, 0, r * 0.55), (r * 0.5, 0.08, r * 0.95), 'gun', BRASS)
    k.box((0, y + 1.6, z + 0.6), (0.3, 2.2, H.draft * 0.62), 'hull', '#3a2a27')

# ================================================================== the classes
def destroyer(k):
    L, B, D, A = 112, 11.5, 7.0, 4.9
    top = lambda y: D + 3.3 * max(0.0, (-y - 14) / 42) ** 1.7 if y < -3 else A + 0.3 * max(0.0, (y - 30) / 26)
    H = Hull(L, B, 4.2, top, D, rake=7.5, entry=(0.44, 0.27), run=(0.6, 0.84), stern=3.2, tran=0.12); H.build(k, brk=-3)
    cable(k, H, -48, -4); cable(k, H, -2, 50, dz=-0.7); anchor(k, H, -47.5, 0.9); forecastle(k, H, -49.5, -45, 0.8); breakwater(k, H, -44.4, 0.9, 2.4, 0.78); screws(k, H, (1.9, -1.9), 45, -2.6, 1.6)
    for sd in (1, -1): k.strip(H.edge(-54.5, -3.4, sd), 1.05); k.strip(H.edge(-2.6, 54.8, sd), 1.05)
    k.tube([(0, -54.6, top(-54)), (0, -55.2, top(-54) + 3.4)], 0.06, 5, 'house', HOUSE); k.tube([(0, 54.6, A + 0.3), (0, 55.6, A + 4.2)], 0.06, 5, 'house', HOUSE)
    heavy, light, fun = [], [], []
    def main(y, z, f, el): turret(k, 0, y, z, 3.6, 4.6, 2.3, 2, 5.6, 0.14, f, el); heavy.append((0, y, z + 2.5))
    # forward: A gun on deck, B gun on the first deckhouse, the bridge stepped up behind it
    main(-38.6, top(-38.6), 1, 5)
    z1 = house(k, rrect(7.4, 21.6, 2.6, 0.6, 5, 0, -21.4), D, D + 2.7); main(-29.6, z1, 1, 9)
    k.prism(rrect(5.4, 1.6, 0.5, 0.2, 3, 0, -26.0), z1, z1 + 1.0)
    z2 = house(k, rrect(6.8, 11.2, 1.8, 0.4, 5, 0, -18.4), z1, z1 + 2.5, over=0.4)
    P = rrect(6.4, 6.6, 1.9, 0.3, 5, 0, -20.4)
    with k.big(): k.prism(P, z2, z2 + 1.05, bottom=False)
    bridge_windows(k, rrect(6.3, 6.5, 1.85, 0.3, 5, 0, -20.4), z2 + 1.05, z2 + 2.0, 0.85); z3 = house(k, P, z2 + 2.0, z2 + 2.45, over=0.35, rail=False)
    # the open bridge: a wind screen, compass, lookouts, and wings out to the ship's side
    k.prism(rrect(5.9, 5.6, 1.7, 0.2, 5, 0, -20.6), z3, z3 + 0.02); W = rrect(5.9, 5.6, 1.7, 0.2, 5, 0, -20.6); W2 = grow(W, -0.1)
    n = len(W); k.put([(x, y, z3) for x, y in W] + [(x, y, z3 + 1.15) for x, y in grow(W, 0.12)] + [(x, y, z3) for x, y in W2] + [(x, y, z3 + 1.15) for x, y in W2], [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [[2 * n + (i + 1) % n, 2 * n + i, 3 * n + i, 3 * n + (i + 1) % n] for i in range(n)] + [[n + i, n + (i + 1) % n, 3 * n + (i + 1) % n, 3 * n + i] for i in range(n)], 'house', HOUSE)
    with k.at(0, -21.8, z3): k.lathe([(0.3, 0), (0.16, 0.2), (0.16, 0.9), (0.28, 1.05), (0.2, 1.3)], 8, 'gun', BRASS)
    for x, y, r in ((-1.6, -22.3, 20), (1.7, -22.0, -30), (0.6, -20.4, 170), (-1.2, -19.6, 60)): sailor(k, x, y, z3, r)
    for sd in (1, -1):
        with k.big(): k.box((sd * 4.0, -19.2, z2 + 0.04), (2.6, 4.2, 0.16), 'house', HOUSE, top=('steel', DECK))
        k.strip([(sd * 2.9, -21.2, z2 + 0.12), (sd * 5.2, -21.2, z2 + 0.12), (sd * 5.2, -17.2, z2 + 0.12), (sd * 2.9, -17.2, z2 + 0.12)], 1.05); k.tube([(sd * 5.0, -19.2, z2), (sd * 3.6, -19.2, z1 + 0.4)], 0.09, 5, 'house', HOUSE)
        searchlight(k, sd * 4.5, -20.2, z2 + 0.12, sd * -70, 0.55, 5); sailor(k, sd * 4.4, -18.2, z2 + 0.12, sd * 70)
        door(k, sd * 3.4, -16.2, z1, 'x' if sd > 0 else '-x'); door(k, sd * 3.7, -13.4, D, 'x' if sd > 0 else '-x'); ports(k, (sd * 3.7, -26, D + 1.7), (sd * 3.7, -15.4, D + 1.7), 6, 'x' if sd > 0 else '-x'); ports(k, (sd * 3.4, -21.6, z1 + 1.6), (sd * 3.4, -17.6, z1 + 1.6), 3, 'x' if sd > 0 else '-x')
        raft(k, sd * 3.95, -23.2, z1 + 0.95, sd, 2.4, 1.3, 1); raft(k, sd * 3.95, -20.3, z1 + 0.95, sd, 2.4, 1.3, 1); stairs(k, sd * 4.5, -10.6, D, z1 + 0.05, -2.6)
        tub(k, sd * 3.6, -13.2, z1 + 1.6, 1.35, 1.0, 12, legs=1.7); mg20(k, sd * 3.6, -13.2, z1 + 1.6, sd * -40)
    k.prism(rrect(2.6, 3.4, 0.4, 0.4, 3, 0, -15.6), z2, z2 + 3.7); director(k, 0, -15.6, z2 + 3.7, 0.92)
    # the foremast with its search aerial, two stacks, boats and torpedo tubes between them
    mast(k, 0, -11.2, z1 + 0.1, 20.5, 7.4, 0.3, (1.7, 2.6), 2.3, (0.5,)); mz = z1 + 0.1 + 20.5 * 0.9
    Mh = house(k, rrect(5.6, 27.4, 0.5, 0.5, 3, 0, 11.8), A, A + 2.4, h=1.0)
    k.prism(rrect(4.6, 6.6, 1.2, 1.2, 4, 0, -5.6), D - 0.2, z1, 'house', HOUSE)
    fun.append(funnel(k, 0, -5.8, z1 - 0.2, 1.45, 2.35, 7.4, 7, 3, 1.1)); fun.append(funnel(k, 0, 8.4, Mh - 0.1, 1.45, 2.35, 7.7, 7, 3, 1.1, plat=3.6)); searchlight(k, 0, 12.2, Mh + 4.4, 180, 0.8, 8)
    k.box((0, 12.2, Mh + 4.3), (2.4, 2.2, 0.12)); k.tube([(0, 12.6, Mh), (0, 12.2, Mh + 4.3)], 0.14, 6, 'house', HOUSE)
    torpedoes(k, 0, 1.8, Mh, 5, 4); torpedoes(k, 0, 18.9, Mh, 5, -5)
    for sd in (1, -1):
        boat(k, sd * 4.35, -1.4 + 5, A + 2.0, 7.0, 1.9, True, sd < 0, False, sd)
        # the light guns that fire: one pair forward, one amidships
        for y, z in ((-9.0, D), (6.9 + 6.3, A)):
            zz = z + 1.3; tub(k, sd * 4.0, y, zz, 1.55, 1.05, 14, legs=1.4); bofors(k, sd * 4.0, y, zz, sd * -62, 2, 30, 1); light.append((sd * 4.0, y, zz + 1.5))
        door(k, sd * 2.8, 5.0, A, 'x' if sd > 0 else '-x'); door(k, sd * 2.8, 20.2, A, 'x' if sd > 0 else '-x'); ports(k, (sd * 2.8, 8, A + 1.6), (sd * 2.8, 11, A + 1.6), 3, 'x' if sd > 0 else '-x')
        for y in (1.4, 17.4): vent(k, sd * 2.4, y + 4.6, Mh, 1.1, 0.26, sd * -30)
        raft(k, sd * 2.95, 17.6, A + 1.2, sd, 2.2, 1.2, 2); locker(k, sd * 3.6, 9.4, A, 0.9, 1.8, 0.8)
    # aft: another deckhouse with a quad mount and X gun on it, Y gun, depth charges at the stern
    z4 = house(k, rrect(5.6, 14.6, 0.8, 0.8, 3, 0, 33.4), A, A + 2.5); main(35.6, z4, -1, 8); main(45.0, top(45.0), -1, 4)
    k.prism(rrect(3.2, 3.0, 0.4, 0.4, 3, 0, 28.0), z4, z4 + 1.9); tub(k, 0, 28.2, z4 + 1.9, 2.1, 1.05, 16, legs=1.0); bofors(k, 0, 28.2, z4 + 1.9, 172, 4, 26, 2)
    mast(k, 0, 24.6, A, 15.5, 5.0, 0.24, None, 1.8, (0.62,))
    for sd in (1, -1):
        door(k, sd * 2.8, 31.0, A, 'x' if sd > 0 else '-x'); ports(k, (sd * 2.8, 33, A + 1.6), (sd * 2.8, 39, A + 1.6), 4, 'x' if sd > 0 else '-x'); mg20(k, sd * 3.9, 41.0, A, sd * -110, 30); stairs(k, sd * 3.3, 25.0, A, z4, 2.6, 0.7)
        depth_charges(k, sd * 2.0, 53.0, top(52), 6); bitts(k, sd * 4.3, 48.4, top(48)); bitts(k, sd * 4.9, 22.6, A); reel(k, sd * 2.0, 48.4, top(48))
        for y in (38.4, 40.2): k.cyl((sd * 4.4, y, A + 0.1), (sd * 4.9, y, A + 0.9), 0.3, 0.3, 9, 'dark', '#4a5054')
        for i in range(4):  mushroom(k, sd * (H.deck(-34 + i * 2.6) - 1.0), -34 + i * 2.6, top(-34 + i * 2.6), 0.36, 0.6)
    for x, y, r in ((3.2, -40.5, 40), (-2.9, -45.4, 160), (4.3, 1.5 + 23, 80), (-4.2, 30.4, -60), (1.0, 50.4, 10), (3.4, 48.0, 120), (-4.6, 7.0, -90)): sailor(k, x, y, top(y) + 0.1, r)
    wires(k, ((0.6, -11.1, mz - 3), (0.4, 24.6, A + 14.4)), ((-0.6, -11.1, mz - 3), (-0.4, 24.6, A + 14.4)), ((0, -11.1, mz - 5), (0, -54, top(-54) + 1.2)), ((0, 24.6, A + 14), (0, 54.8, A + 2.5)))
    def air(q): bedspring(q, 4.4, 2.3)
    return dict(H=H, L=L, D=D, light=light, heavy=heavy, fun=fun, radars=[((0, -11.2, mz), air)], stacks=[(0, -5.0, 1.45, 2.35, z1 + 7), (0, 9.2, 1.45, 2.35, Mh + 7)], camo=1.0)

def cruiser(k):
    L, B, D, A = 172, 18, 9.0, 6.6
    top = lambda y: D + 4.0 * max(0.0, (-y - 30) / 56) ** 1.7 if y < 30 else A + 0.4 * max(0.0, (y - 50) / 36)
    H = Hull(L, B, 6.5, top, D, rake=10, entry=(0.42, 0.25), run=(0.62, 0.86), stern=4.5, tran=0.1); H.build(k, brk=30, zone='wood', col='#6f675a')
    cable(k, H, -74, 29, -1.1, 0.14); cable(k, H, 31, 78, -0.8, 0.14); anchor(k, H, -73, 1.25); forecastle(k, H, -76, -69, 1.2, 1.5); breakwater(k, H, -68, 1.2, 3.8, 0.78); screws(k, H, (3.2, -3.2, 5.6, -5.6), 68, -4.2, 2.2)
    for sd in (1, -1): k.strip(H.edge(-83.5, 29.6, sd, n=34), 1.05); k.strip(H.edge(30.4, 84.4, sd), 1.05)
    k.tube([(0, -84, top(-84)), (0, -84.8, top(-84) + 4)], 0.07, 5, 'house', HOUSE); k.tube([(0, 84, A + 0.4), (0, 85.4, A + 5)], 0.07, 5, 'house', HOUSE)
    heavy, light, fun = [], [], []
    def main(y, z, f, el, base=0.6): turret(k, 0, y, z, 6.6, 8.4, 2.7, 3, 9.6, 0.24, f, el, base, ears=True, gap=0.27, back=0.2); heavy.append((0, y, z + 3.2))
    main(-58.5, top(-58.5), 1, 4)
    z1 = house(k, rrect(12.2, 37, 4.4, 1.0, 6, 0, -30.5), D, D + 2.8); main(-45.4, z1, 1, 8, 0.8)
    # the bridge: three rounded decks, a conning tower in front of the wheelhouse, open bridge, director tower
    z2 = house(k, rrect(10.6, 21, 3.6, 0.8, 6, 0, -26.5), z1, z1 + 2.6, over=0.5)
    with k.big(): k.cyl((0, -36.2, z1), (0, -36.2, z2 + 2.6), 2.5, 2.4, 18, 'house', HOUSE)
    for i in range(7): a = math.radians(-90 + (i - 3) * 24); k.box((math.cos(a) * 2.42, -36.2 + math.sin(a) * 2.42, z2 + 2.1), (0.5 if abs(i - 3) < 2 else 0.24, 0.24 if abs(i - 3) < 2 else 0.5, 0.16), 'glass', GLASS)
    P = rrect(9.2, 12.0, 3.2, 0.6, 6, 0, -28.4)
    z3 = house(k, P, z2, z2 + 2.5, over=0.6)
    P2 = rrect(8.4, 8.6, 3.0, 0.5, 6, 0, -29.6)
    with k.big(): k.prism(P2, z3, z3 + 1.1, bottom=False)
    bridge_windows(k, grow(P2, -0.06), z3 + 1.1, z3 + 2.15, 1.0); z4 = house(k, P2, z3 + 2.15, z3 + 2.6, over=0.4)
    for sd in (1, -1):
        F = 'x' if sd > 0 else '-x'
        with k.big(): k.box((sd * 6.3, -27.4, z3 + 0.02), (4.6, 5.0, 0.2), 'house', HOUSE, top=('steel', DECK))
        k.strip([(sd * 4.6, -29.8, z3 + 0.12), (sd * 8.5, -29.8, z3 + 0.12), (sd * 8.5, -25, z3 + 0.12), (sd * 4.6, -25, z3 + 0.12)], 1.05); k.tube([(sd * 8.2, -27.4, z3), (sd * 5.4, -27.4, z2 + 0.4)], 0.12, 5, 'house', HOUSE); k.tube([(sd * 8.2, -29.2, z3), (sd * 5.4, -29.2, z2 + 0.4)], 0.12, 5, 'house', HOUSE)
        searchlight(k, sd * 7.6, -28.6, z3 + 0.12, sd * -80, 0.7, 5); sailor(k, sd * 7.4, -26.2, z3 + 0.12, sd * 80); sailor(k, sd * 5.4, -29.0, z3 + 0.12, sd * 30)
        door(k, sd * 4.6, -24.2, z2, F); door(k, sd * 5.3, -20.4, z1, F); door(k, sd * 6.1, -16.4, D, F); ports(k, (sd * 6.1, -40, D + 1.8), (sd * 6.1, -18.6, D + 1.8), 10, F, 0.22); ports(k, (sd * 5.3, -32, z1 + 1.7), (sd * 5.3, -22, z1 + 1.7), 6, F, 0.22)
        raft(k, sd * 5.7, -30.5, z1 + 1.0, sd, 3.0, 1.5, 2); raft(k, sd * 5.7, -26.8, z1 + 1.0, sd, 3.0, 1.5, 2); raft(k, sd * 6.5, -24.5, D + 1.0, sd, 3.0, 1.5, 2); stairs(k, sd * 6.9, -13.0, D, z1, -2.6, 0.9); stairs(k, sd * 5.9, -17.4, z1, z2, -2.4, 0.8)
    for x, y, r in ((-2, -32, 20), (1.8, -32.2, -20), (0.4, -30.4, 180), (2.8, -29.2, -80)): sailor(k, x, y, z4, r)
    with k.big(): k.prism(rrect(5.0, 6.0, 1.4, 0.8, 5, 0, -26.8), z4, z4 + 2.8)
    k.strip([(x, y, z4 + 2.8) for x, y in rrect(5.0, 6.0, 1.4, 0.8, 5, 0, -26.8)], 1.0, closed=True)
    director(k, 0, -28.0, z4 + 2.8, 1.25)
    mast(k, 0, -21.4, z2, 26.5, 10.5, 0.42, (2.6, 3.4), 3.4, (0.4, 0.55)); mz = z2 + 26.5 * 0.9
    # amidships: two stacks, the secondary guns abreast of them, boats, a crane, the light guns
    M = house(k, rrect(10.8, 38, 1.2, 1.2, 4, 0, 8.0), D, D + 2.6)
    for y in (-6.5, 10.5): k.prism(rrect(6.4, 9.0, 2.2, 2.2, 5, 0, y), M, M + 1.6)
    fun.append(funnel(k, 0, -6.8, M + 1.5, 2.1, 3.3, 9.6, 6, 3, 1.6)); fun.append(funnel(k, 0, 10.2, M + 1.5, 2.1, 3.3, 9.2, 6, 3, 1.6, plat=4.4))
    k.prism(rrect(5.6, 5.2, 0.6, 0.6, 3, 0, 1.9), M, M + 5.0); k.strip([(x, y, M + 5.0) for x, y in rrect(5.6, 5.2, 0.6, 0.6, 3, 0, 1.9)], 1.0, closed=True)
    for sd in (1, -1):
        F = 'x' if sd > 0 else '-x'; searchlight(k, sd * 1.7, 1.9, M + 5.0, sd * -90, 1.0, 10)
        for y in (-12.6, 19.0): dual(k, sd * 6.9, y, D + 1.0, sd * -78 if y < 0 else sd * -102, 18, 0.92); k.cyl((sd * 6.9, y, D - 0.4), (sd * 6.9, y, D + 1.0), 1.75, n=16, zone='house', col=HOUSE)
        for y in (-5.6, 3.6, 12.4):       # these are the light guns that fire
            zz = M + 0.5; tub(k, sd * 6.3, y, zz, 1.95, 1.1, 16, legs=2.4); bofors(k, sd * 6.3, y, zz, sd * (-80 if y < 9 else -115), 4 if y == 3.6 else 2, 32, 1); light.append((sd * 6.3, y, zz + 1.6))
        boat(k, sd * 7.2, -1.0, D + 0.9, 8.4, 2.3, False, sd > 0, sd < 0, sd); boat(k, sd * 7.2, 8.2, D + 0.9, 7.4, 2.1, False, sd < 0, False, sd)
        door(k, sd * 5.4, 15.4, D, F); door(k, sd * 5.4, 25.6, D, F); ports(k, (sd * 5.4, 21.6, D + 1.7), (sd * 5.4, 24.4, D + 1.7), 3, F, 0.22); vent(k, sd * 4.2, -2.4, M, 1.5, 0.36, sd * -40); vent(k, sd * 4.2, 15.6, M, 1.5, 0.36, sd * -140)
        for y in (-22, -33, -40): mushroom(k, sd * (H.deck(y) - 1.4), y, top(y), 0.5, 0.8)
        for y in (-52, 27): bitts(k, sd * (H.deck(y) - 0.9), y, top(y), 1.2)
        mg20(k, sd * 6.7, -36.4, D, sd * -60, 34); tub(k, sd * 6.9, -36.6, D + 0.05, 1.5, 1.0, 12, False)
    # aft: director tower, mainmast, two turrets, the catapult with its scout and the stern crane
    z5 = house(k, rrect(9.4, 19, 1.4, 1.2, 4, 0, 37.5), A, A + 5.0); main(41.5, z5, -1, 7, 0.7); main(56.0, top(56.0), -1, 4)
    k.prism(rrect(5.2, 5.4, 0.8, 0.8, 4, 0, 31.2), z5, z5 + 3.4); director(k, 0, 32.0, z5 + 3.4, 1.05, 180); mast(k, 0, 25.4, M, 21, 8.0, 0.36, (2.2, 2.8), 2.8, (0.5,))
    for sd in (1, -1):
        F = 'x' if sd > 0 else '-x'; door(k, sd * 4.7, 32.0, A, F); ports(k, (sd * 4.7, 34, A + 1.8), (sd * 4.7, 45, A + 1.8), 6, F, 0.22); ports(k, (sd * 4.7, 32, A + 4.0), (sd * 4.7, 45, A + 4.0), 7, F, 0.22); stairs(k, sd * 5.6, 30.6, A, D + 0.1, -0.4 + 3, 0.9)
        tub(k, sd * 6.0, 50.5, top(50) + 0.1, 1.9, 1.05, 14); bofors(k, sd * 6.0, 50.5, top(50) + 0.1, sd * -130, 2, 26, 1); bitts(k, sd * 7.0, 63, top(63), 1.2); reel(k, sd * 5.2, 64.8, top(64), 1.5, 0.6); raft(k, sd * 5.05, 38.4, A + 1.3, sd, 3.0, 1.5, 2)
    with k.at(2.7, 73.5, top(73) + 0.1, rz=9):
        with k.big(): k.cyl((0, 1, 0), (0, 1, 0.9), 1.3, n=14, zone='house', col=HOUSE); k.box((0, 0, 1.25), (1.5, 17, 0.7))
        for q in (1, -1): k.box((q * 0.75, 0, 1.7), (0.16, 17, 0.2), 'gun', GUN); k.strip([(q * 0.8, -8.5, 0.92), (q * 0.8, 8.5, 0.92)], 0.66, 'lattice', 1.0)
        floatplane(k, 0, -2.2, 1.9)
    crane(k, -1.6, 82.4, top(82), 6.0, 11, 192 - 20, 28)
    for x, y, r in ((4.4, -62, 30), (-5.2, -55, 100), (-3, -73, 170), (5.8, 47.4, 60), (4.8, 66.4, 200), (3.0, 63.4, 20), (-4.6, 70, -70), (-3.4, 76.5, -120), (6.8, 24, 90), (-7.4, 14, -90), (7.6, -20.6, 80)): sailor(k, x, y, top(y) + 0.12, r)
    wires(k, ((0.8, -21.4, mz - 4), (0.6, 25.4, M + 19)), ((-0.8, -21.4, mz - 4), (-0.6, 25.4, M + 19)), ((0, -21.4, mz - 8), (0, -83, top(-83) + 1.4)), ((0, 25.4, M + 18), (-1.5, 82, A + 6.4)))
    def air(q): bedspring(q, 6.4, 4.2)
    def surf(q): bedspring(q, 2.6, 1.3)
    return dict(H=H, L=L, D=D, light=light, heavy=heavy, fun=fun, radars=[((0, -21.4, mz), air), ((0, 25.4, M + 21.6), surf)], stacks=[(0, -6.2, 2.1, 3.3, M + 11), (0, 10.8, 2.1, 3.3, M + 10.6)], camo=1.0)

def carrier(k):
    L, B, D = 236, 28, 15
    top = lambda y: 9.6 + 2.6 * max(0.0, (-y - 78) / 40) ** 1.5
    H = Hull(L, B, 8.0, top, 10.0, rake=9, entry=(0.36, 0.22), run=(0.68, 0.9), stern=5, tran=0.35); H.build(k, zone='steel', col=DECK, n=52)
    cable(k, H, -104, 104, -1.0, 0.16); anchor(k, H, -104, 1.6); forecastle(k, H, -108, -99, 1.4, 1.6); screws(k, H, (4.5, -4.5, 8.0, -8.0), 98, -5, 2.6)
    FD = D + 1.3                                       # underside of the flight deck box
    # the hangar: walls set in from the side, open bays with roller shutters (some half down), a gallery deck above them
    hz0 = lambda y: top(y); y0, y1 = -88, 92
    with k.big():
        k.box((0, (y0 + y1) / 2, 12.4), (23.0, y1 - y0, 6.0), 'dark', '#1f2326')
        k.prism(rrect(36.6, 197, 3.0, 2.0, 4, 0, -1), 14.35, FD, 'house', HULL)
    n = 20
    for sd in (1, -1):
        for i in range(n):
            y = y0 + (y1 - y0) * (i + 0.5) / n; w = (y1 - y0) / n; isl = sd < 0 and -36 < y < 4
            with k.big(): k.box((sd * 13.4, y - w / 2, 12.0), (1.2, 1.5, 4.9), 'house', HULL)
            sh = 1.0 if isl or i in (0, 1, n - 2, n - 1) else k.rnd.choice([0.12, 0.12, 0.3, 0.55, 1.0]); h = 4.7 * sh
            k.box((sd * 13.0, y, 14.35 - h / 2), (0.16, w - 1.5, h), 'shutter', '#7d858c')
            if sh < 0.5: k.strip([(sd * 13.7, y - w / 2 + 0.8, top(y) + 0.05), (sd * 13.7, y + w / 2 - 0.8, top(y) + 0.05)], 1.05)
            k.tube([(sd * 13.9, y - w / 2, 11.0), (sd * 17.9, y - w / 2, 14.5)], 0.2, 5, 'house', HULL); k.box((sd * 16, y - w / 2, 14.2), (4.4, 0.3, 0.5), 'house', HULL)
            if not isl and i % 2 == 0: raft(k, sd * 14.3, y - w / 2 + 0.2, 10.9, sd, 3.0, 1.4, 2, 6)
    # a stowed aircraft or two and lights inside the bays would be lost in the dark: a few crates and men stand at the rails instead
    for sd in (1, -1):
        for y in (-70, -52, 22, 40, 66): sailor(k, sd * 13.6, y + k.rnd.uniform(-2, 2), top(y), sd * 90)
    # bow: the forecastle under the flight deck's front, its posts, and a gun gallery on the stem
    for sd in (1, -1):
        for y in (-95, -103, -111): k.cyl((sd * lerp(8.5, 5.2, (-95 - y) / 16), y, top(y)), (sd * lerp(12, 9, (-95 - y) / 16), y - 1.2, FD), 0.32, 0.26, 8, 'house', HULL)
        k.strip(H.edge(-116.5, -89, sd, n=16), 1.05); bitts(k, sd * 6.6, -97, top(-97), 1.4)
        k.strip(H.edge(93, 116, sd, n=12), 1.05); bitts(k, sd * 9, 97, top(97), 1.4)
        for y in (98, 107): k.cyl((sd * 9.5, y, top(y)), (sd * 12, y + 0.6, FD), 0.32, 0.26, 8, 'house', HULL)
        boat(k, sd * 7.4, 101.5, top(100) + 0.7, 9, 2.6, False, sd > 0, sd < 0, sd)
    with k.big(): k.box((0, -88.4, 12.4), (22, 1.0, 5.4), 'house', HULL); k.box((0, 92.4, 12.4), (22, 1.0, 5.4), 'house', HULL)
    door(k, 4, -88.9, top(-89), '-y', 1.1); door(k, -4, -88.9, top(-89), '-y', 1.1); door(k, 5, 92.9, top(93), 'y', 1.1)
    for i in range(9): k.cyl((-8 + i * 2, -88.9, 13.4), (-8 + i * 2, -89.0, 13.4), 0.24, n=8, zone='glass', col=GLASS)
    # round-down and ramp ends of the flight deck, the catwalks and the nets along its edge
    for e, sg in ((-116, -1), (116, 1)):
        with k.big():
            k.put([(-17, e, 17.08), (17, e, 17.08), (17, e + sg * 1.6, 16.6), (-17, e + sg * 1.6, 16.6), (17, e + sg * 2.0, 15.7), (-17, e + sg * 2.0, 15.7), (17, e, 15.6), (-17, e, 15.6)], [q if sg > 0 else q[::-1] for q in ([0, 1, 2, 3], [3, 2, 4, 5], [5, 4, 6, 7], [1, 6, 4, 2], [0, 3, 5, 7])], 'steel', '#4b5156')
    for sd in (1, -1): k.box((sd * 17.06, 0, 16.7), (0.12, 232, 0.84), 'house', HULL)      # the steel edge of the wooden deck
    gaps = lambda sd, y: any(abs(y - q) < r for q, r in (((-96, 5), (-60, 5), (60, 5), (96, 5), (-30, 7.5), (20, 7.5)) if sd > 0 else ((-96, 5), (-60, 5), (60, 5), (96, 5), (30, 7.5), (-16, 20))))
    for sd in (1, -1):
        run = None; ys = [q for q in range(-112, 113, 2)]
        for y in ys + [999]:
            ok = y < 900 and not gaps(sd, y)
            if ok and run is None: run = y
            if not ok and run is not None:
                e = min(112, y - 2 if y < 900 else 112)
                if e - run > 3:
                    yc, l = (run + e) / 2, e - run
                    with k.big(): k.box((sd * 18.05, yc, 15.85), (1.9, l, 0.14), 'house', HULL, top=('steel', DECK))
                    k.box((sd * 18.98, yc, 16.25), (0.06, l, 0.75), 'house', HULL); k.strip([(sd * 19.0, run, 16.6), (sd * 19.0, e, 16.6)], 0.62)
                    k.panel((sd * 19.0, run, 16.5), (sd * 19.0, e, 16.5), (sd * 20.6, e, 16.95), (sd * 20.6, run, 16.95), 'net', 1.6)
                    for q in range(int(l / 5) + 1):
                        yy = run + 1 + q * 5
                        if yy > e - 1: break
                        k.tube([(sd * 18.9, yy, 15.8), (sd * 17.2, yy, 14.5)], 0.09, 4, 'house', HULL)
                        if q % 2 == 0: mg20(k, sd * 18.2, yy + 1.0, 15.95, sd * -90, 34, crew=q % 4 == 0)
                        elif q % 3 == 0: sailor(k, sd * 18.0, yy + 0.4, 15.95, sd * -90 + 180)
                        else: locker(k, sd * 18.3, yy, 15.95, 0.7, 1.6, 0.6)
                run = None
    light, heavy, fun = [], [], []
    for y in (96, 60, -60, -96):
        for sd in (1, -1):
            x = sd * 19.6; tub(k, x, y, D + 0.3, 2.5, 1.15, 18, legs=2.6); bofors(k, x, y, D + 0.3, sd * -90 + (12 if y > 0 else -12) * -sd, 4, 26, 2); light.append((sd * 19.2, y, D + 1.9))
            with k.big(): k.box((sd * 17.6, y, D - 0.1), (3.4, 5.6, 0.5), 'house', HULL)
    for (x, y) in ((19, 20), (19, -30), (-19, 30)):
        sg = 1 if x > 0 else -1
        with k.big():
            k.prism(rrect(6.6, 11.5, 1.6, 1.6, 4, x + sg * 0.4, y), D - 1.5, D - 0.9, 'house', HULL, top=('steel', DECK)); k.prism(rrect(3.4, 8.0, 1.0, 1.0, 3, x - sg * 1.0, y), D - 4.6, D - 1.5, 'house', HULL, plan1=rrect(5.8, 10.4, 1.4, 1.4, 3, x + sg * 0.2, y))
        dual(k, x + sg * 0.6, y, D - 0.7, sg * -90, 14, 1.0); heavy.append((x, y, D + 1.8)); k.strip([(a, b, D - 0.9) for a, b in rrect(6.5, 11.4, 1.6, 1.6, 4, x + sg * 0.4, y)], 1.05, closed=True)
        for q in (1, -1): sailor(k, x + sg * 2.6, y + q * 4.6, D - 0.9, q * 60)
    island(k, light, fun)
    # radio masts that fold down beside the deck, and the aircraft crane's post
    for y in (-78, -44, 44, 78): k.tube([(19.4, y, 15.6), (21.5, y - 0.5, 16.0), (30.5, y - 3, 17.8)], 0.09, 5, 'house', HOUSE)
    def srch(q): dish(q, 2.6)
    def surf(q): bedspring(q, 2.6, 1.3)
    return dict(H=H, L=L, D=D, light=light, heavy=heavy, fun=fun, radars=[((-15.5, -23.4, D + 24.4), srch), ((-15.5, -9.4, D + 24.0), surf)], stacks=[(-16.2, -10.6, 2.0, 5.0, D + 19)], camo=0.8, deck=True)

def island(k, light, fun):
    """The carrier's tower, starboard side: it must stay inside x -18.9..-12.1, y -33..1 (units.js collides with that box)."""
    X, FL, D = -15.5, 17.1, 15
    P1 = rrect(5.8, 32.6, 2.4, 1.6, 5, X, -16.2)
    z1 = house(k, P1, 15.0, FL + 3.0, over=0.3)
    P2 = rrect(5.4, 24, 2.3, 1.2, 5, X, -17.6)
    z2 = house(k, P2, z1, z1 + 2.6, over=0.5)
    P3 = rrect(5.0, 12.5, 2.2, 0.8, 5, X, -22.6)
    z3 = house(k, P3, z2, z2 + 2.4, over=0.7)
    with k.big(): k.prism(P3, z3, z3 + 1.05, bottom=False)
    bridge_windows(k, grow(P3, -0.06), z3 + 1.05, z3 + 2.1, 0.95); z4 = house(k, P3, z3 + 2.1, z3 + 2.55, over=0.45)
    # the flag plot windows a deck lower, and the flying-control balcony looking over the deck
    for i in range(6): k.box((X + 2.52, -26 + i * 1.5, z2 + 1.5), (0.08, 1.1, 0.75), 'glass', GLASS); k.box((X + 2.54, -26 + i * 1.5 + 0.75, z2 + 1.5), (0.1, 0.12, 0.95))
    with k.big(): k.box((X + 2.95, -14.4, z2 + 0.05), (1.4, 5.4, 0.18), 'house', HOUSE, top=('steel', DECK))
    k.strip([(X + 2.6, -17.0, z2 + 0.14), (X + 3.6, -17.0, z2 + 0.14), (X + 3.6, -11.8, z2 + 0.14), (X + 2.6, -11.8, z2 + 0.14)], 1.1); sailor(k, X + 3.0, -15.6, z2 + 0.14, 90, vest='#9a8434'); sailor(k, X + 3.0, -13.2, z2 + 0.14, 80)
    for q in (0.7, 2.0): k.cyl((X + 2.75, -10.6 + q, z2 + 1.9), (X + 3.15, -10.6 + q, z2 + 1.8), 0.12, 0.42, 9, 'house', '#7d858c')     # loudspeakers
    # deck level: doors, ports, ladders, rafts, hoses, a tractor and men by the wall
    for sd, F in ((1, 'x'), (-1, '-x')):
        w = 2.9 * sd
        for y in (-27.5, -18.5, -6.5): door(k, X + w, y, FL if sd > 0 else 15.2, F, 1.05)
        ports(k, (X + w, -25.6, FL + 1.9), (X + w, -20.4, FL + 1.9), 4, F, 0.23); ports(k, (X + w, -16, FL + 1.9), (X + w, -9, FL + 1.9), 5, F, 0.23); ports(k, (X + 2.7 * sd, -25, z1 + 1.6), (X + 2.7 * sd, -8, z1 + 1.6), 9, F, 0.23)
        raft(k, X + sd * 3.12, -13.2, z1 - 0.4 + 1.2, sd, 3.0, 1.5, 1); raft(k, X + sd * 3.12, -9.8, z1 - 0.4 + 1.2, sd, 3.0, 1.5, 1); ladder(k, (X + sd * 2.98, -4.4, FL), (X + sd * 2.98, -4.4, z1 + 0.1), 0.5); ladder(k, (X + sd * 2.78, -19.5, z1), (X + sd * 2.78, -19.5, z2 + 0.1), 0.5)
        k.tube([(X + sd * 2.98, -30, FL + 2.4), (X + sd * 2.98, -2, FL + 2.4)], 0.07, 5, 'house', HOUSE); k.box((X + sd * 3.0, -23.2, FL + 0.9), (0.22, 0.9, 0.9), 'house', '#7a3a30'); k.box((X + sd * 3.0, -3.0, FL + 0.9), (0.22, 0.9, 0.9), 'house', '#7a3a30')
    # the big flat stack, raked outboard, with its cap and steam pipes; the forward and after tripods with their aerials
    f = funnel(k, X - 0.7, -11.4, z2, 1.75, 4.6, 9.2, 4, 3, 1.9); fun.append((f[0], f[1], f[2]))
    k.prism(rrect(3.4, 3.2, 0.6, 0.6, 3, X, -26.4), z4, z4 + 2.0); director(k, X, -26.4, z4 + 2.0, 0.95)
    mast(k, X, -21.0, z4, 14.5, 6.6, 0.4, (1.7, 2.0), 3.0, (0.42,)); k.tube([(X, -21.0, z4 + 6.4), (X, -23.0, z4 + 7.6)], 0.22, 6, 'house', HOUSE); k.cyl((X, -23.4, z4 + 5.6), (X, -23.4, D + 21.6), 0.3, 0.2, 7, 'house', HOUSE)
    k.prism(rrect(3.4, 3.4, 0.6, 0.6, 3, X, -3.4), z1, z1 + 2.8); director(k, X, -3.4, z1 + 2.8, 0.85, 180)
    k.cyl((X, -9.4 + 3.1, z2), (X, -9.4 + 3.1, D + 21.4), 0.26, 0.18, 7, 'house', HOUSE); k.tube([(X, -6.3, D + 21.2), (X, -9.4, D + 22.6)], 0.14, 5, 'house', HOUSE)
    for (y, z) in ((-30.6, z1), (-1.6 - 5, z1)):
        yy = y if y < -20 else -7.4
        zz = z if y < -20 else z2
        tub(k, X, yy, zz, 1.9 if y < -20 else 1.7, 1.05, 16); bofors(k, X, yy, zz, 0 if y < -20 else 180, 2, 24, 1); light.append((X, yy, zz + 1.6))
    for x, y, r in ((X + 1.4, -27.6, 60), (X - 1.2, -20.2, 200), (X + 1.6, -18.4, 95), (X - 0.4, -28, 10)): sailor(k, x, y, z4, r)
    for y, r in ((-24.6, 90), (-21.8, 60), (-11.8, 120), (-8.6, 90)): sailor(k, X + 3.5, y, FL, r, vest=['#9a8434', '#7a3f38', '#4c6b8a', '#5f7a4e'][int(-y) % 4])
    wires(k, ((X, -21, z4 + 13.6), (X, -6.3, D + 21)), ((X + 0.4, -21, z4 + 12.6), (X + 0.4, -6.3, D + 20)))

def tanker(k):
    """A fleet oiler, 150 m: a long low well deck with a catwalk and pipe runs over the tanks, the bridge amidships,
    engines, funnel and crew aft, kingposts for the fuelling hoses, and a gun tub at each end."""
    L, B, D = 150, 20, 8.5; W = 6.4
    def top(y): return D + 2.0 + 1.6 * max(0.0, (-y - 52) / 23) ** 1.5 if y < -50 else D + 1.8 if y > 34 else W
    H = Hull(L, B, 8.0, top, D, rake=7, entry=(0.3, 0.18), run=(0.72, 0.9), stern=5.5, tran=0.05); H.build(k, brk=[-50, 34])
    cable(k, H, -66, -51, -1.2, 0.13); cable(k, H, -49, 33, -0.7, 0.13); cable(k, H, 35, 66, -1.2, 0.13); anchor(k, H, -66, 1.3); forecastle(k, H, -68, -61, 1.1, 1.5); screws(k, H, (0,), 66, -5, 2.6)
    for sd in (1, -1):
        for a, b in ((-73, -50.4), (-49.6, 33.6), (34.4, 74)): k.strip(H.edge(a, b, sd), 1.05)
    k.tube([(0, -73.6, top(-73)), (0, -74.2, top(-73) + 3.6)], 0.06, 5, 'house', HOUSE); k.tube([(0, 73, D + 1.8), (0, 74.4, D + 6)], 0.06, 5, 'house', HOUSE)
    light, fun = [], []
    # the bridge amidships
    my = -9.0; P = rrect(17.0, 13, 2.0, 0.8, 5, 0, my); z1 = house(k, P, W, W + 2.7); z2 = house(k, rrect(14.6, 11, 2.2, 0.8, 5, 0, my), z1, z1 + 2.5, over=0.4); P3 = rrect(11.6, 7.4, 2.2, 0.6, 5, 0, my - 1.2)
    with k.big(): k.prism(P3, z2, z2 + 1.1, bottom=False)
    bridge_windows(k, grow(P3, -0.06), z2 + 1.1, z2 + 2.1, 1.0); z3 = house(k, P3, z2 + 2.1, z2 + 2.5, over=0.4)
    for sd in (1, -1):
        F = 'x' if sd > 0 else '-x'
        with k.big(): k.box((sd * 7.8, my - 1.6, z2 + 0.03), (4.4, 3.6, 0.18), 'house', HOUSE, top=('steel', DECK))
        k.strip([(sd * 5.9, my - 3.3, z2 + 0.12), (sd * 9.9, my - 3.3, z2 + 0.12), (sd * 9.9, my + 0.1, z2 + 0.12), (sd * 5.9, my + 0.1, z2 + 0.12)], 1.05); searchlight(k, sd * 9.0, my - 2.4, z2 + 0.12, sd * -80, 0.6, 4); sailor(k, sd * 7.6, my - 1.4, z2 + 0.12, sd * 60)
        ports(k, (sd * 8.5, my - 3.6, W + 1.7), (sd * 8.5, my + 2, W + 1.7), 5, F, 0.22); door(k, sd * 8.5, my + 4.0, W, F); ports(k, (sd * 7.3, my - 2.6, z1 + 1.6), (sd * 7.3, my + 1.6, z1 + 1.6), 4, F, 0.22); door(k, sd * 7.3, my + 3.6, z1, F)
        boat(k, sd * 8.0, my + 2.0, z1 + 1.6, 6.6, 1.9, True, True, False, sd); vent(k, sd * 4.6, my + 4.0, z2, 1.5, 0.34, sd * -30); stairs(k, sd * 6.6, my + 7.0, W, z1, -2.2, 0.8)
    for i in range(7): k.cyl((-6 + i * 2, my - 6.5, W + 1.7), (-6 + i * 2, my - 6.57, W + 1.7), 0.24, n=8, zone='glass', col=GLASS)
    for x, r in ((-2.5, 10), (0.4, -10), (3.0, 40)): sailor(k, x, my - 3.0, z3, r)
    mast(k, 0, my + 1.6, z3, 12.5, 8.4, 0.3, None, 1.9, (0.55,)); searchlight(k, 0, my + 0.2, z3, 0, 0.8)
    # aft: the crew's house, engine casing, the stack
    ay = 53.0; z4 = house(k, rrect(15.6, 31, 1.6, 2.6, 5, 0, ay), D + 1.8, D + 4.6); z5 = house(k, rrect(11.4, 19, 1.4, 1.4, 4, 0, ay - 2), z4, z4 + 2.7, over=0.35); k.prism(rrect(7.4, 9.6, 1.6, 1.6, 4, 0, ay + 1), z5, z5 + 1.8)
    fun.append(funnel(k, 0, ay + 1, z5 + 1.7, 2.1, 3.0, 8.2, 5, 3, 1.6))
    for sd in (1, -1):
        F = 'x' if sd > 0 else '-x'; ports(k, (sd * 7.8, ay - 13, D + 3.6), (sd * 7.8, ay + 10, D + 3.6), 11, F, 0.22); door(k, sd * 7.8, ay - 10.2, D + 1.8, F); ports(k, (sd * 5.7, ay - 9, z4 + 1.6), (sd * 5.7, ay + 5, z4 + 1.6), 7, F, 0.22); door(k, sd * 5.7, ay + 6.2, z4, F)
        boat(k, sd * 6.9, ay + 0.6, z4 + 1.7, 8.0, 2.2, True, sd > 0, False, sd); vent(k, sd * 3.0, ay - 8.6, z5, 1.9, 0.42, sd * -30); vent(k, sd * 4.4, ay + 5.0, z5, 1.9, 0.42, sd * -30); raft(k, sd * 6.1, ay - 6.4, z4 + 1.2, sd, 3.0, 1.5, 2); bitts(k, sd * 7.4, 68, D + 1.8, 1.3); bitts(k, sd * 8.6, 30, W, 1.3); bitts(k, sd * 8.8, -46, W, 1.3)
        stairs(k, sd * 5.4, 34.4 + 0.2, W, D + 1.9, 2.0, 0.9)
    # the tank deck: the raised catwalk, pipe runs with valves and crossovers, tank hatches, hose posts with their booms
    for (y0, y1) in ((-49.6, my - 6.6), (my + 6.6, 34)):
        yc, ln = (y0 + y1) / 2, y1 - y0; cz = W + 2.5
        with k.big(): k.box((0, yc, cz), (1.8, ln, 0.14), 'house', HOUSE, top=('steel', DECK))
        for q in (1, -1): k.strip([(q * 0.88, y0, cz + 0.07), (q * 0.88, y1, cz + 0.07)], 1.05)
        n = max(2, int(ln // 5))
        for i in range(n + 1): y = lerp(y0 + 0.4, y1 - 0.4, i / n); k.tube([(-0.8, y, cz), (-1.3, y, W)], 0.08, 4, 'house', HOUSE); k.tube([(0.8, y, cz), (1.3, y, W)], 0.08, 4, 'house', HOUSE)
        for i, x in enumerate((-3.3, -2.7, -2.1, 2.1, 2.7, 3.3)):
            with k.big(i in (1, 4)): k.cyl((x, y0 + 0.6, W + 0.55), (x, y1 - 0.6, W + 0.55), 0.2, n=7, zone='pipe', col=['#7d858c', '#7a3a30', '#7d858c'][i % 3])
        m = max(2, int(ln // 8))
        for i in range(m):
            y = y0 + ln * (i + 0.5) / m
            for x in (-6.4, 6.4):
                with k.at(x, y, W): k.lathe([(1.15, 0), (1.15, 0.55), (1.28, 0.58), (1.24, 0.72), (0.3, 0.84)], 14, 'house', HOUSE); k.box((0.95, 0, 0.8), (0.3, 0.4, 0.2), 'dark', DARK); mushroom(k, 1.9 if x < 0 else -1.9, 1.4, 0, 0.36, 1.0)
            k.cyl((-8.6, y + 2.6, W + 0.4), (8.6, y + 2.6, W + 0.4), 0.17, n=7, zone='pipe', col='#7d858c')
            for x in (-7.8, -4.4, 4.4, 7.8):
                with k.at(x, y + 2.6, W + 0.4): k.cyl((0, 0, 0), (0, 0, 0.7), 0.1, n=6); k.lathe([(0.24, 0.66), (0.28, 0.7), (0.24, 0.74), (0.2, 0.7)], 9, 'pipe', '#8a3f34', closed=True)
    for y in (-33.0, 13.0, 25.0):
        for sd in (1, -1):
            with k.big(): k.cyl((sd * 6.2, y, W), (sd * 6.2, y, W + 13.5), 0.42, 0.28, 10, 'house', HOUSE)
            e = (sd * 10.6, y + 7.2, W + 9.6); k.tube([(sd * 6.2, y + 0.3, W + 2.2), e], 0.17, 6, 'house', HOUSE); k.tube([(sd * 6.2, y, W + 13.2), e], 0.03, 3); k.tube([(sd * 6.2, y, W + 13.2), (sd * 9.2, y - 5.0, W)], 0.03, 3)
            pts = [Vector(e).lerp(Vector((sd * 7.6, y + 1.6, W + 1.4)), t) - Vector((0, 0, math.sin(t * math.pi) * 2.2)) for t in (0, 0.25, 0.5, 0.75, 1)]; k.tube(pts, 0.13, 6, 'rope', '#2a2c2e'); k.box((sd * 6.2, y + 0.9, W + 0.6), (1.2, 1.2, 1.2)); ladder(k, (sd * 6.2 - sd * 0.44, y, W), (sd * 6.2 - sd * 0.34, y, W + 13), 0.4)
        with k.big(): k.box((0, y, W + 12.8), (12.8, 0.42, 0.5))
        k.strip([(-6.2, y, W + 11.6), (6.2, y, W + 11.6)], 1.0, 'lattice', 1.0)
    # drums on the after well deck, the guns she carries
    for i in range(12): k.cyl((-7.6 + (i % 4) * 0.7, 29.4 + (i // 4) * 0.72, W), (-7.6 + (i % 4) * 0.7, 29.4 + (i // 4) * 0.72, W + 0.95), 0.31, n=9, zone='pipe', col=['#56604e', '#7a3a30', '#4f5a66'][(i * 7) % 3])
    for (x, y, z, rz) in ((0, -58.5, top(-58.5) + 1.8, 0), (0, 66.2, D + 4.0, 180), (5.0, ay - 12.6, z4 + 1.5, -70), (-5.0, ay - 12.6, z4 + 1.5, 70)):
        tub(k, x, y, z, 1.9, 1.05, 14, legs=1.7); bofors(k, x, y, z, rz, 2, 28, 1); light.append((x, y, z + 1.5))
    for x, y, r in ((3.6, -60.5, 30), (-4.5, -63, 150), (5.2, -44, 80), (-4.8, -30, -60), (4.6, 5, 20), (-5.4, 12, 200), (0.3, -40, 0), (0, 22, 180), (4.6, 28, 100), (-6, 72, 10)): sailor(k, x, y, (W + 2.57) if abs(x) < 0.5 else top(y) + 0.1, r)
    wires(k, ((0, my + 1.6, z3 + 11.6), (0, ay + 2, z5 + 10)), ((0, my + 1.6, z3 + 11), (0, -73, top(-73) + 2)))
    return dict(H=H, L=L, D=D, light=light, heavy=[], fun=fun, radars=[], stacks=[(0, ay + 1.7, 2.1, 3.0, z5 + 9)], camo=0.0)

CLASSES = dict(carrier=carrier, destroyer=destroyer, cruiser=cruiser, tanker=tanker)
FAR = dict(carrier=4600, destroyer=2600, cruiser=3400, tanker=2600)      # triangles of the far copies

def plain(o):
    """Zones into the game's own material names, on a copy that carries no textures."""
    me = o.data; want = ['dark' if m.name.split('.')[0][2:] in ('dark', 'gun', 'glass', 'stack', 'lamp') else 'paint' for m in me.materials]; names = sorted(set(want))
    idx = [0] * len(me.polygons); me.polygons.foreach_get('material_index', idx); me.materials.clear()
    for n in names: me.materials.append(lib.mat(n))
    me.polygons.foreach_set('material_index', [names.index(want[i]) for i in idx]); me.update()

def flight_deck(D):
    """The carrier's flight deck: its own material and UVs (the game draws the landing zone over it)."""
    dk = lib.box('carrier_deck', (0, 0, D + 1.7), (34, 232, 0.8), bev=0.0, seg=1); lib.part(dk, '#ffffff', 'deck')
    me = dk.data; uv = me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = ((c.x + 17) / 34, (-c.y + 116) / 232 * 6.8)
    return dk

def build_all(out, tex=0, texdir=None, kinds=('carrier', 'destroyer', 'cruiser')):
    """tex: the size of each ship's baked colour picture (0 = vertex colours only, for a quick look)."""
    import bpy
    for kind in kinds:
        lib.reset(); t = time.time(); k = Kit(seed=len(kind)); S = CLASSES[kind](k); D, L = S['D'], S['L']; root = empty(kind)
        radars, nets = [], []
        for i, (p, make) in enumerate(S['radars']):      # aerials turn about the game's Y axis: a solid part with its gratings as a child
            q = Kit(); make(q); a, b = q.mesh(kind + '_radar%d' % i), q.rails(kind + '_radar%d_net' % i); a.location = p; a.parent = root; b.parent = a; radars.append(a); nets.append(b)
        h = k.mesh(kind + '_hull'); h.parent = root; rl = k.rails(kind + '_rail'); rl.parent = root
        deck = flight_deck(D) if S.get('deck') else None
        if deck: deck.parent = root
        lo = k.mesh(kind + '_lod1', far=True); lo.parent = root
        if tex: import texbake; texbake.keep_base([h] + radars)
        lib.ao([lo], [lo] + ([deck] if deck else []), dist=7.0, rays=24, strength=0.75, ground=-1.0)
        if not tex: lib.ao([h], [h] + ([deck] if deck else []), dist=5.0, rays=16, strength=0.75, ground=-1.0)
        plain(lo)
        if deck: d2 = dup(deck, 'dk'); lo = join([lo, d2], kind + '_lod1'); lo.parent = root
        if lib.tris(lo) > FAR[kind]: lib.decimate(lo, FAR[kind] / lib.tris(lo)); lo.data.validate()
        lib.finish([lo], uv=3.0)
        for n, ps in (('_aaL', S['light']), ('_aaH', S['heavy']), ('_funnel', S['fun'])):
            for i, p in enumerate(ps): empty(kind + n + str(i), p, root)
        empty(kind + '_wakeStern', (0, L / 2, 0), root); empty(kind + '_bridgeEye', (0, -L * (0.06 if kind == 'tanker' else 0.16), D + 8), root)
        if tex:
            from shippaint import ship_painter
            for i, r in enumerate(radars): r.location.z += 0
            texbake.bake(kind, [h] + radars, tex, texdir, crew=('z_crew',), aboard=[h], hide=[lo, rl] + nets, edge_r=0.08, ao_near=0.5, ao_far=8.0, strength=1.0, island_fn=islands(kind, S), painter=ship_painter(kind, S),
                         cut_fn=lambda c: int((c.y + L / 2) // (L / 5)), scales={r.name: 0.5 for r in radars})
            if deck:
                dm = texbake.deck_set(1024, texdir); deck.data.materials.clear(); deck.data.materials.append(dm)
                for a in list(deck.data.color_attributes): deck.data.color_attributes.remove(a)
        else:
            for o in [h] + radars: plain(o)
            lib.finish([h] + radars, uv=3.0)
        lib.export([root], os.path.join(out, 'ship_' + kind + '.glb'))
        print('built', kind, lib.stats([root]), 'hull', lib.tris(h), 'rails', lib.tris(rl), 'far', lib.tris(lo), 'guns', len(S['light']), len(S['heavy']), '%.1fs' % (time.time() - t), flush=True)

def islands(kind, S):
    """Texture space by place: almost none under water, more on the carrier's tower, which stands beside you at take-off."""
    D = S['D']
    def f(c, n):
        if c.z < -1.0: return 0.12
        if kind == 'carrier':
            if abs(c.x) < 17.2 and D - 1.0 < c.z < D + 1.4 and abs(n.z) > 0.7: return 0.06          # under the flight deck: never seen
            if abs(c.x) < 13.0 and c.z < D + 1 and abs(c.y) < 92: return 0.15                          # inside the hangar
            if c.x < -11.5 and c.z > D + 1.0 and abs(c.y + 16) < 19: return 1.9
        return 1.0
    return f
