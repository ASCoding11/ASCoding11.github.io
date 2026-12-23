# Ironwing aircraft, modelled in Blender (see lib.py for the frame: forward -Y, up +Z, right side -X, metres).
# Eight invented types, none a copy of a real aircraft: the Kestrel carrier fighter (ours, radial engine), the Shrike
# fighter (theirs, inline engine), the twin-engine level bomber, the torpedo bomber and the dive bomber; and for the
# later missions the Whistler jet (ours: nose intake, tip tanks, the player flies it), the Wraith jet (theirs: a
# pointed nose and an engine pod under each wing) and the Heron bomber (ours). Sizes match the gameplay hit spheres
# in js/units.js. Jets have no propeller nodes; their main gear and `<kind>_gearN` (the nose leg) fold.
# Node layout (glTF, game frame):
#   <kind>                      root
#     <kind>_body               airframe, crew and engines
#     <kind>_glass              canopy and glazing (material `canopy`)
#     <kind>_prop[0..]          propeller pivots (spin about +Z); child <kind>_prop[i]_mesh
#     <kind>_gearL/_gearR       main gear pivots (fold about Z); <kind>_gearN the jets' nose leg
#     <kind>_aileronL/R, _elevatorL/R, _rudder, _flapsL/R    (the Kestrel and the Whistler: the player's aircraft)
#     <kind>_canopy             the sliding hood with its frames (the same two; slides back along -Z)
#     <kind>_wingOut            the left wing's outer panel (a separate node so it can break off)
#     <kind>_bayL/_bayR         bomb-bay doors (the two bombers: hinged on their outer edges, swing about Z)
#     <kind>_bomb0/1, _rocket0..7   what hangs under the Kestrel's wings (the game hides each as it leaves)
#     <kind>_gunL0.. / _gunR0.. muzzles      <kind>_cockpitEye      <kind>_lod1 (whole aircraft, reduced)
#
# MATERIALS ARE ZONES. While it is built every part is given a material called `z_<zone>` (z_fus, z_wing, z_tyre ...):
# texbake.air_painter reads it to know what each texel belongs to, so the camouflage, bands, chevrons, panel lines and
# wear are painted per texel and not per face. Vertex colours (scheme_fn) are only what the far copy is drawn with.
import math
import bpy
from mathutils import Vector
import lib
from lib import loft_y, lathe, cyl, box, sphere, torus, sweep, mesh_obj, move, rot, scale, mirror_x, join, part, paint, subsurf, flat, empty, pivot, attach, dup, decimate, smooth_by_angle

def z(ob, zone, col, smooth=None):
    """Give a part its zone (material) and its colour."""
    ob.data.materials.clear(); ob.data.materials.append(lib.mat('z_' + zone)); paint(ob, col, 'z_' + zone)
    if smooth: smooth_by_angle(ob, smooth)
    return ob

# ------------------------------------------------------------------ curves
def pchip(xs, ys, x):
    """Monotone cubic through (xs, ys): smooth body lines that never overshoot their stations."""
    n = len(xs); h = [xs[i + 1] - xs[i] for i in range(n - 1)]; d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [d[0]] + [0.0 if d[i - 1] * d[i] <= 0 else (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]) for i in range(1, n - 1)] + [d[-1]]
    if x <= xs[0]: return ys[0]
    if x >= xs[-1]: return ys[-1]
    i = max(k for k in range(n - 1) if xs[k] <= x); t = (x - xs[i]) / h[i]; t2, t3 = t * t, t * t * t
    return ys[i] * (2 * t3 - 3 * t2 + 1) + h[i] * m[i] * (t3 - 2 * t2 + t) + ys[i + 1] * (-2 * t3 + 3 * t2) + h[i] * m[i + 1] * (t3 - t2)

class Body:
    """A fuselage: (y, top, bottom, width, squareness) stations with smooth lines between them."""
    def __init__(self, st):
        self.st = st; self.y = [s[0] for s in st]
    def at(self, y):
        return [pchip(self.y, [s[k] for s in self.st], y) for k in (1, 2, 3, 4)]
    def mesh(self, name, step=0.24, n=36, nose=None, tail=0.35):
        if not HERO: step *= 1.35; n = int(n * 0.72) // 2 * 2
        y0, y1 = self.y[0], self.y[-1]; m = max(12, int((y1 - y0) / step)); ys = [y0 + (y1 - y0) * i / m for i in range(m + 1)]
        st = []
        if nose:      # a rounded nose ahead of the first station
            zt, zb, w, e = self.at(y0); c, h = (zt + zb) / 2, (zt - zb) / 2
            for k in range(6):
                a = math.radians(86 - k * 15); s = math.cos(a); st.append(dict(y=y0 - nose * math.sin(a), zt=c + h * s, zb=c - h * s, w=w * s, e=e))
        for y in ys:
            zt, zb, w, e = self.at(y); st.append(dict(y=y, zt=zt, zb=zb, w=w, e=e))
        if tail:      # and a rounded tail cone behind the last
            zt, zb, w, e = self.at(y1); c, h = (zt + zb) / 2, (zt - zb) / 2
            for k in range(1, 6):
                a = math.radians(k * 17); s = math.cos(a); st.append(dict(y=y1 + tail * math.sin(a), zt=c + h * s, zb=c - h * s, w=w * s, e=e))
        o = loft_y(name, st, n=n); smooth_by_angle(o, 50); return o

# ------------------------------------------------------------------ airfoils and wings
AF = [(1 - math.cos(math.pi * i / 13)) / 2 for i in range(14)]
def _thick(f):
    return 5 * (0.2969 * math.sqrt(max(0.0, f)) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4)

def wing(name, stations, f0=0.0, f1=1.0, camber=0.25, fs=None):
    """stations: list of (x, chord, y_le, z, t). f0..f1: the part of the chord to build (a control surface is the rear of
    the same section, so it closes flush). Sections loop: upper surface leading->trailing, then lower trailing->leading."""
    fs = fs or ([f0 + (f1 - f0) * f for f in AF] if f1 - f0 > 0.5 else [f0 + (f1 - f0) * f for f in (0, 0.12, 0.4, 0.75, 1)])
    verts, faces = [], []
    for (x, c, yle, zc, t) in stations:
        up = [(yle + f * c, zc + t * c * _thick(f) * (1 + camber) * 0.5 + 0.02 * c * math.sin(math.pi * f) * camber) for f in fs]
        lo = [(yle + f * c, zc - t * c * _thick(f) * (1 - camber) * 0.5) for f in fs]
        lo = lo[::-1][:-1] if f0 == 0 else lo[::-1]      # the leading edge is one point; a cut face has two
        for (y, zz) in up + lo:
            verts.append((x, y, zz))
    n = len(verts) // len(stations); m = len(stations)
    for i in range(m - 1):
        for k in range(n):
            a = i * n + k; b = i * n + (k + 1) % n
            faces.append([a, b, b + n, a + n])
    c = len(verts); x, cc, yle, zc, t = stations[-1]
    verts.append((x, yle + cc * (f0 + f1) / 2, zc)); faces += [[c, (m - 1) * n + k, (m - 1) * n + (k + 1) % n] for k in range(n)]
    c0 = len(verts); x, cc, yle, zc, t = stations[0]
    verts.append((x, yle + cc * (f0 + f1) / 2, zc)); faces += [[c0, (k + 1) % n, k] for k in range(n)]
    ob = mesh_obj(name, verts, faces); lib.fix_normals(ob); smooth_by_angle(ob, 40)
    return ob

def planform(x0, x1, c0, c1, le0, le1, z0, dihedral, t0, t1, n=8, tip=0.0, ell=False):
    """Stations for a tapered panel from x0 to x1 (|x|), with optional rounded tip of length tip."""
    st = []
    for i in range(n + 1):
        u = i / n; x = x0 + (x1 - x0) * u
        c = c0 + (c1 - c0) * u; le = le0 + (le1 - le0) * u
        if ell:
            e = math.sqrt(max(0.0, 1 - u ** 2.4 * 0.9)); le += c * (1 - e) * 0.25; c *= e
        st.append((x, c, le, z0 + (x - x0) * math.tan(math.radians(dihedral)), t0 + (t1 - t0) * u))
    if tip > 0:
        x, c, le, zc, t = st[-1]
        for f in (0.2, 0.4, 0.6, 0.77, 0.9, 0.98):
            s = 1 - f
            st.append((x + tip * (math.sin(f * math.pi / 2)), c * (0.25 + 0.75 * math.sqrt(s)), le + c * (1 - math.sqrt(s)) * 0.35, zc + tip * f * math.tan(math.radians(dihedral)), t * (0.5 + 0.5 * s)))
    return st

def at_span(st, x):
    """The section at span x, between two stations."""
    for i in range(len(st) - 1):
        a, b = st[i], st[i + 1]
        if a[0] <= x <= b[0]:
            u = (x - a[0]) / max(1e-6, b[0] - a[0]); return tuple(a[k] + (b[k] - a[k]) * u for k in range(5))
    return st[-1]

def cut(st, xa, xb):
    """The stations between two spans, with a section at each end."""
    return [at_span(st, xa)] + [s for s in st if xa + 1e-4 < s[0] < xb - 1e-4] + [at_span(st, xb)]

def flip(st, s):
    return st if s > 0 else [(-a[0],) + tuple(a[1:]) for a in st][::-1]

def fin(name, stations, f0=0.0, f1=1.0):
    """A vertical surface: stations (z, chord, y_le, x, t) bottom to top, built as a wing turned on its side."""
    ob = wing(name, [(zc, c, yle, -x, t) for (zc, c, yle, x, t) in stations], f0, f1, camber=0.0)
    lib.transform(ob, __import__('mathutils').Matrix.Rotation(math.radians(-90), 4, 'Y'))   # span (x) becomes up (z)
    lib.fix_normals(ob); smooth_by_angle(ob, 40)
    return ob

# ------------------------------------------------------------------ parts
HERO = False      # the two you fly are built finer inside the engine and the cockpit; the rest are never seen so close
def lighter(o, k):
    if not HERO: decimate(o, k)
    return o

def tube(name, path, r, zone, col, n=8):
    return z(sweep(name, path, dict(w=2 * r, h=2 * r, e=2), n=n), zone, col)

def radial(name, y0, R, L, S, rows=1, lip=None, flaps=14):
    """A radial engine in its cowling: rounded lip at y0 (front), length L, radius R; cylinders with fins and pushrods,
    a gear case, cowl flaps standing a little open at the back. Returns the parts."""
    prof = [(R * 0.70, y0 + 0.16), (R * 0.71, y0 + 0.06), (R * 0.75, y0 + 0.005), (R * 0.81, y0 - 0.012), (R * 0.88, y0 + 0.012), (R * 0.945, y0 + 0.07), (R * 0.985, y0 + 0.16), (R * 1.0, y0 + 0.3), (R * 1.015, y0 + L * 0.55), (R * 1.0, y0 + L * 0.86), (R * 0.985, y0 + L * 0.87)]
    cowl = lathe(name + '_cowl', prof, n=40 if HERO else 28, axis='Y'); smooth_by_angle(cowl, 60)
    z(cowl, 'cowl', lambda c, n: (lip or S['top']) if c.y < y0 + 0.2 else S['bot'] if c.z < -R * 0.35 else S['top'])
    out = [cowl, z(cyl(name + '_back', R * 0.97, y0 + L * 0.5, y0 + L * 0.51, n=32), 'soot', '#0c0c0c')]
    for i in range(flaps):
        a = 2 * math.pi * (i + 0.5) / flaps; w = 2 * math.pi * R / flaps * 0.94
        f = box(name + '_cf', (0, y0 + L * 0.955, R * 1.0), (w, L * 0.18, 0.012), bev=0.004 if HERO else 0, seg=1); rot(f, 7, 'X', pivot=(0, y0 + L * 0.865, R)); rot(f, math.degrees(a), 'Y')
        out.append(z(f, 'cowl', S['bot'] if math.cos(a) < -0.35 else S['top']))
    out.append(z(lathe(name + '_case', [(0.001, y0 + 0.02), (R * 0.1, y0 + 0.03), (R * 0.22, y0 + 0.1), (R * 0.3, y0 + 0.2), (R * 0.34, y0 + 0.42)], n=24, axis='Y'), 'case', '#6c7176'))
    for r in range(rows):
        yc = y0 + 0.26 + r * 0.17
        for i in range(9):
            a = 2 * math.pi * (i + 0.5 * r) / 9; pr = [(R * 0.12, R * 0.26)]
            for k in range(8 if HERO else 3 if r == 0 else 0):      # cooling fins: a saw-toothed barrel
                q, g = (R * (0.34 + k * 0.036), R) if HERO else (R * (0.35 + k * 0.095), R * 2.4); pr += [(R * 0.115, q), (R * 0.165, q + g * 0.006), (R * 0.165, q + g * 0.016), (R * 0.115, q + g * 0.022)]
            pr += [(R * 0.13, R * 0.64), (R * 0.12, R * 0.74), (R * 0.001, R * 0.76)]
            c = lathe(name + '_cyl', pr, n=10 if HERO else 7 if r == 0 else 5, axis='X'); smooth_by_angle(c, 30); z(c, 'fins', '#4a4d50')
            hd = [c]
            for s in (-1, 1) if HERO or r == 0 else ():      # rocker boxes and pushrods
                hd.append(z(box(name + '_rk', (R * 0.7, -R * 0.05, s * R * 0.085), (R * 0.09, R * 0.15, R * 0.07), bev=0.008 if HERO else 0, seg=1), 'case', '#6c7176'))
                hd.append(tube(name + '_pr', [(R * 0.27, -R * 0.1, s * R * 0.05), (R * 0.69, -R * 0.1, s * R * 0.09)], R * 0.014, 'steel', '#8d9196', n=5))
            c = join(hd, name + '_cyl'); rot(c, math.degrees(a), 'Y'); move(c, (0, yc, 0)); out.append(c)
    out.append(z(torus(name + '_ign', R * 0.36, R * 0.018, c=(0, y0 + 0.17, 0), axis='Y', n=28 if HERO else 18, m=6 if HERO else 4), 'steel', '#8d9196'))
    return out

def stubs(name, y, zc, x, n, dy=0.16, ang=20, r=0.045, l=0.22, back=35):
    """Exhaust stubs on both sides, swept aft, their mouths open."""
    out = []
    for i in range(n):
        e = lathe(name, [(r, 0), (r, l), (r * 0.8, l), (r * 0.78, l * 0.55)], n=10 if HERO else 7, axis='X', cap1=True); rot(e, back, 'Z'); rot(e, ang, 'Y'); move(e, (x, y + i * dy, zc)); z(e, 'burnt', '#4a3a30'); out.append(e)
        out.append(mirror_x(e))
    return out

def prop(name, R, blades, chord=0.24, spinner=(0.3, 0.75), color='#1c1c1c', tip='#d9b23a', spin='#3a3a3a'):
    """Propeller about the Y axis at y=0 (pivot), blades in the XZ plane, spinner forward (-Y)."""
    obs = []; rs = spinner[0]
    for b in range(blades):
        st = []; N = 11
        for i in range(N):
            u = i / (N - 1); rr = 0.14 + (R - 0.14) * u; k = max(0.0, 1 - ((u - 0.55) / 0.62) ** 2)
            c = chord * (0.42 + 0.72 * k) * (math.sqrt(max(0.04, 1 - ((u - 0.9) / 0.105) ** 2)) if u > 0.9 else 1)
            st.append((rr, c, -c * 0.42, 0, 0.34 - 0.28 * min(1, u * 2.4)))
        bl = wing(name + '_blade', st, camber=0.4)
        for v in bl.data.vertices:      # twist each blade about its span: steep at the root, flat at the tip
            u = min(1, max(0, (v.co.x - 0.14) / (R - 0.14))); a = math.radians(60 - 42 * u ** 0.8)
            yy, zz = v.co.y, v.co.z; v.co.y = yy * math.cos(a) - zz * math.sin(a); v.co.z = yy * math.sin(a) + zz * math.cos(a)
        z(bl, 'prop', lambda c, n: tip if c.x > R - 0.16 else color)
        cuff = z(cyl(name + '_cuff', 0.085, 0.06, rs + 0.06, axis='X', n=12, r1=0.06), 'steel', '#7d8286')
        bl = join([bl, cuff], name + '_blade'); rot(bl, 360 * b / blades, 'Y'); obs.append(bl)
    pr = [(0.0005, -spinner[1])] + [(rs * math.sin(math.radians(a)) ** 0.8, -spinner[1] * math.cos(math.radians(a))) for a in (8, 18, 30, 43, 56, 68, 79)] + [(rs, -0.06), (rs, 0.05), (rs * 0.9, 0.06)]
    sp = lathe(name + '_spinner', pr, n=28, axis='Y', cap1=True); smooth_by_angle(sp, 45); z(sp, 'spin', spin); obs.append(sp)
    return obs

def wheel(name, R, w, x, y, zc, spokes=6):
    """A tyre with a tread groove on a dished hub with lightening holes and a brake drum."""
    pr = [(R * 0.6, -w * 0.36), (R * 0.72, -w * 0.5), (R * 0.88, -w * 0.47), (R * 0.97, -w * 0.3), (R, -w * 0.14), (R, -w * 0.05), (R * 0.985, 0), (R, w * 0.05), (R, w * 0.14), (R * 0.97, w * 0.3), (R * 0.88, w * 0.47), (R * 0.72, w * 0.5), (R * 0.6, w * 0.36)]
    t = z(lathe(name + '_tyre', pr, n=28, axis='X'), 'tyre', '#1b1b1b', 60)
    h = z(lathe(name + '_hub', [(0.001, -w * 0.3), (R * 0.16, -w * 0.3), (R * 0.2, -w * 0.16), (R * 0.5, -w * 0.22), (R * 0.61, -w * 0.38), (R * 0.61, w * 0.38), (R * 0.5, w * 0.22), (R * 0.2, w * 0.16), (R * 0.16, w * 0.3), (0.001, w * 0.3)], n=24, axis='X'), 'steel', '#7f8589', 40)
    ob = [t, h]
    for i in range(spokes):
        a = 2 * math.pi * i / spokes; ob.append(z(cyl(name + '_hole', R * 0.085, -w * 0.21, w * 0.21, axis='X', c=(0, math.cos(a) * R * 0.36, math.sin(a) * R * 0.36), n=8), 'soot', '#141414'))
    o = lighter(join(ob, name), 0.55); move(o, (x, y, zc)); return o

def gear_leg(name, x, y, ztop, zw, R, w, door, col, side=None):
    """A main leg hinged at (x, y, ztop): leg, bright oleo, scissor link, brake line, side stay, wheel and door."""
    s = side or math.copysign(1, x); ob = []; ax = zw; xw = x - s * (w * 0.5 + 0.07); k = R / 0.36
    ob.append(z(cyl(name + '_strut', 0.062 * k, zw + (ztop - zw) * 0.42, ztop, axis='Z', c=(x, y, 0), n=14), 'leg', '#a9b0b3'))
    ob.append(z(cyl(name + '_oleo', 0.042 * k, ax - 0.02, zw + (ztop - zw) * 0.45, axis='Z', c=(x, y, 0), n=12), 'chrome', '#cfd4d6'))
    ob.append(z(cyl(name + '_collar', 0.075 * k, zw + (ztop - zw) * 0.4, zw + (ztop - zw) * 0.44, axis='Z', c=(x, y, 0), n=14), 'steel', '#7f8589'))
    ob.append(z(cyl(name + '_axle', 0.036 * k, min(x, xw - s * w * 0.35), max(x, xw - s * w * 0.35), axis='X', c=(0, y, ax), n=10), 'steel', '#7f8589'))
    ob.append(z(cyl(name + '_foot', 0.06 * k, ax - 0.07 * k, ax + 0.09 * k, axis='Z', c=(x, y, 0), n=12), 'steel', '#7f8589'))
    zm = zw + (ztop - zw) * 0.22; zu = zw + (ztop - zw) * 0.41
    for (a, b) in (((x, y + 0.06 * k, zu), (x, y + 0.2 * k, zm)), ((x, y + 0.2 * k, zm), (x, y + 0.06 * k, ax + 0.04))):
        ob.append(z(sweep(name + '_scis', [a, b], dict(w=0.05 * k, h=0.022, e=3), n=6), 'steel', '#8a8f93'))
    ob.append(tube(name + '_stay', [(x, y, zw + (ztop - zw) * 0.6), (x - s * 0.42 * k, y + 0.05, ztop + 0.02)], 0.026 * k, 'leg', '#a9b0b3'))
    ob.append(tube(name + '_line', [(x + 0.01, y - 0.075 * k, ztop - 0.05), (x + 0.01, y - 0.085 * k, zm + 0.1), (x, y - 0.12 * k, zm), (xw + s * w * 0.4, y - 0.04, ax + 0.06)], 0.009, 'rubber', '#161616', n=5))
    ob.append(wheel(name + '_wheel', R, w, xw, y, zw))
    xd = x + s * 0.085 * k; h = (ztop - zw)      # the door: a curved plate that follows the wing's skin when folded
    dv, df = [], []; prof = [(0.0, 0.42), (0.16, 0.5), (0.55, 0.5), (0.72, 0.56), (0.88, 0.62), (1.0, 0.5)]
    for (u, hw) in prof:
        for q in (-1, -0.5, 0, 0.5, 1): dv.append((xd + s * 0.03 * (1 - q * q), y + q * hw * door, ztop + 0.03 - u * h * 0.98))
    for i in range(len(prof) - 1):
        for j in range(4): a = i * 5 + j; df.append([a, a + 1, a + 6, a + 5])
    d = mesh_obj(name + '_door', dv, df); lib.solidify(d, 0.022); z(d, 'door', col, 40); ob.append(d)
    return join(ob, name)

def crew(name, y, zeye, facing=-1, vest='#a98a2e', hands=0.34, S=1.0, gun=False):
    """A flyer from the waist up: head in a leather helmet with goggles and earpieces, throat mask, life vest, straps,
    arms to the stick (or to a gun). zeye: the height of his eyes; facing -1 looks forward (-Y)."""
    f = facing; ob = []; h = zeye
    ob.append(z(sphere(name + '_face', 0.098, c=(0, 0, 0), n=16, m=12, sx=0.86, sy=1.0, sz=1.16), 'skin', '#b98a68'))
    ob.append(z(sphere(name + '_jaw', 0.07, c=(0, f * 0.022, -0.075), n=12, m=8, sx=0.9, sy=1.0, sz=0.85), 'skin', '#b98a68'))
    ob.append(z(sphere(name + '_nose', 0.02, c=(0, f * 0.103, -0.02), n=8, m=6, sx=0.8, sz=1.5), 'skin', '#b98a68'))
    hm = sphere(name + '_helm', 0.115, c=(0, -f * 0.012, 0.012), n=20, m=14, sx=0.9, sy=1.0, sz=1.12)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(hm.data)      # the helmet is open round the face
    bmesh.ops.delete(bm, geom=[q for q in bm.faces if q.calc_center_median().y * f > 0.045 and q.calc_center_median().z < 0.055], context='FACES'); bm.to_mesh(hm.data); bm.free()
    lib.solidify(hm, 0.008); ob.append(z(hm, 'leather', '#4a3424'))
    for s in (1, -1):
        ob.append(z(cyl(name + '_ear', 0.036, 0.088 * s - 0.012, 0.088 * s + 0.018, axis='X', c=(0, -f * 0.005, -0.012), n=12), 'rubber', '#201c1a'))
        g = sphere(name + '_gog', 0.036, c=(s * 0.041, f * 0.093, 0.012), n=12, m=8, sy=0.55, sz=0.85); ob.append(z(g, 'lens', '#20303a'))
        ob.append(z(torus(name + '_gr', 0.034, 0.007, c=(s * 0.041, f * 0.101, 0.012), axis='Y', n=14, m=5, sy=0.85), 'rubber', '#26211e'))
    ob.append(z(torus(name + '_strap', 0.112, 0.009, c=(0, -f * 0.01, 0.022), axis='Z', n=22, m=5, sx=0.93), 'leather', '#2e221a'))
    ob.append(z(sphere(name + '_mask', 0.045, c=(0, f * 0.092, -0.07), n=12, m=8, sx=1.0, sz=0.9, sy=0.8), 'rubber', '#2b2a28'))
    ob.append(tube(name + '_hose', [(0, f * 0.12, -0.09), (0.02, f * 0.15, -0.2), (0.09, f * 0.13, -0.32)], 0.016, 'rubber', '#23211f', n=7))
    ob.append(z(cyl(name + '_neck', 0.058, -0.17, -0.06, axis='Z', c=(0, -f * 0.015, 0), n=12), 'cloth', '#7a6a4c'))
    tor = loft_y(name + '_torso', [dict(y=-0.66, zt=0.12, zb=-0.12, w=0.34, e=2.4), dict(y=-0.45, zt=0.125, zb=-0.13, w=0.38, e=2.5), dict(y=-0.28, zt=0.12, zb=-0.12, w=0.42, e=2.4), dict(y=-0.19, zt=0.085, zb=-0.085, w=0.34, e=2.2), dict(y=-0.14, zt=0.05, zb=-0.05, w=0.14, e=2)], n=18)
    rot(tor, 90, 'X'); subsurf(tor, 1); ob.append(z(tor, 'cloth', '#5d5a3e'))
    vs = loft_y(name + '_vest', [dict(y=-0.58, zt=0.15, zb=-0.13, w=0.37, e=2.6), dict(y=-0.4, zt=0.16, zb=-0.14, w=0.41, e=2.6), dict(y=-0.24, zt=0.14, zb=-0.11, w=0.38, e=2.4), dict(y=-0.17, zt=0.09, zb=-0.07, w=0.26, e=2.2)], n=16)
    rot(vs, 90, 'X')
    if f > 0: rot(vs, 180, 'Z')
    ob.append(z(vs, 'vest', vest))
    for s in (1, -1):
        ob.append(z(sweep(name + '_belt', [(s * 0.1, f * 0.17, -0.56), (s * 0.095, f * 0.178, -0.38), (s * 0.085, f * 0.14, -0.22), (s * 0.08, f * 0.03, -0.15), (s * 0.08, -f * 0.14, -0.25)], dict(w=0.042, h=0.012, e=4), n=6), 'web', '#8d8462'))
        el = (s * 0.27, f * 0.06, -0.47); hd = (s * (0.05 if gun else 0.06), f * hands, -0.45 if not gun else -0.2)
        ob.append(z(sweep(name + '_arm', [(s * 0.17, 0, -0.22), (s * 0.235, f * 0.01, -0.3), el, (s * 0.2, f * hands * 0.55, -0.47), hd], [dict(w=0.13, h=0.14, e=2), dict(w=0.125, h=0.13, e=2), dict(w=0.105, h=0.11, e=2), dict(w=0.095, h=0.095, e=2), dict(w=0.075, h=0.075, e=2)], n=10), 'cloth', '#5d5a3e'))
        ob.append(z(sphere(name + '_glove', 0.05, c=(hd[0], hd[1] + f * 0.03, hd[2]), n=10, m=8, sy=1.3), 'leather', '#4a3424'))
    o = lighter(join(ob, name), 0.2); scale(o, (S, S, S)); move(o, (0, y, h)); return o

def seat(name, y, zeye):
    ob = [z(box(name + '_pan', (0, y + 0.02, zeye - 0.72), (0.46, 0.44, 0.08), bev=0.02), 'inner', '#3c4238'), z(box(name + '_back', (0, y + 0.2, zeye - 0.42), (0.46, 0.05, 0.66), bev=0.03), 'inner', '#3c4238'), z(box(name + '_plate', (0, y + 0.25, zeye - 0.12), (0.4, 0.03, 0.42), bev=0.05), 'inner', '#454b40'), z(box(name + '_rest', (0, y + 0.19, zeye - 0.0), (0.2, 0.07, 0.17), bev=0.03), 'leather', '#3a2c20')]
    return ob

def panel(name, y, zc, w, h):
    """An instrument panel: a dark board with rows of dials, their rims and white marks, a coaming and a reflector sight."""
    ob = [z(box(name, (0, y, zc), (w, 0.04, h), bev=0.015), 'inner', '#1d1f1f')]
    for j, r in enumerate((0.042, 0.05)):
        for i in range(-2, 3):
            x = i * w * 0.17; zz = zc + h * 0.2 - j * h * 0.42; ob.append(z(cyl(name + '_d', r, y + 0.018, y + 0.034, axis='Y', c=(x, 0, zz), n=14), 'dial', '#101112')); ob.append(z(torus(name + '_r', r, 0.005, c=(x, y + 0.034, zz), axis='Y', n=14, m=4), 'steel', '#5b5f62'))
            ob.append(z(box(name + '_n', (x + 0.008, y + 0.036, zz + 0.012), (0.005, 0.003, r * 1.1), bev=0), 'mark', '#d9d6c6'))
    ob.append(z(box(name + '_coam', (0, y + 0.03, zc + h * 0.56), (w * 1.04, 0.16, 0.03), bev=0.012), 'leather', '#1e1c1a'))
    ob.append(z(box(name + '_sight', (0, y + 0.06, zc + h * 0.56 + 0.05), (0.09, 0.11, 0.08), bev=0.012), 'inner', '#26282a'))
    return [lighter(join(ob, name), 0.3)]

def aim_glass(name, y, zc):
    g = box(name, (0, y, zc), (0.08, 0.006, 0.1), bev=0); rot(g, 40, 'X', pivot=(0, y, zc)); return z(g, 'canopy', '#1c2a36')

def mg(name, x, y, zc, l=1.0, r=0.024, face=1):
    """A free gun: receiver, jacketed barrel with holes, muzzle, spade grip. face 1 points aft (+Y)."""
    f = face; j = lathe(name, [(r * 1.25, 0), (r * 1.25, l * 0.62), (r * 0.8, l * 0.64), (r * 0.8, l * 0.94), (r * 1.15, l * 0.95), (r * 1.15, l), (r * 0.5, l)], n=12 if HERO else 8, axis='Y', cap1=True)
    if f < 0: rot(j, 180, 'Z')
    move(j, (x, y, zc)); z(j, 'gun', '#202224')
    return [j, z(box(name + '_rec', (x, y - f * 0.17, zc - 0.012), (r * 2.4, 0.36, r * 4), bev=0.006, seg=1), 'gun', '#26282a'), z(cyl(name + '_drum', 0.075, zc + 0.03, zc + 0.075, axis='Z', c=(x, y - f * 0.15, 0), n=14), 'gun', '#26282a')]

# ------------------------------------------------------------------ the types
SCHEMES = {
    'blue': {'top': '#4a5d6e', 'bot': '#b9c3c9', 'mark': '#d9b23a', 'spin': '#d9b23a'},
    'red': {'top': '#5d6945', 'top2': '#847a55', 'bot': '#a9b0a6', 'mark': '#efefe6', 'spin': '#8a2f20'},
    'redB': {'top': '#525f43', 'top2': '#76694a', 'bot': '#a0a69c', 'mark': '#efefe6', 'spin': '#4a4a40'},
}

TYPES = {
    'fighter': dict(scheme='blue', fus=[(-4.45, 0.62, -0.62, 1.24, 2.0), (-4.0, 0.72, -0.74, 1.40, 2.0), (-3.0, 0.76, -0.82, 1.42, 2.2), (-2.0, 0.80, -0.86, 1.32, 2.4), (-1.0, 0.82, -0.88, 1.18, 2.4), (0.0, 0.80, -0.84, 1.10, 2.4), (1.0, 0.72, -0.74, 0.98, 2.3), (2.5, 0.56, -0.56, 0.76, 2.2), (4.0, 0.42, -0.30, 0.46, 2.2), (5.15, 0.32, 0.08, 0.12, 2.0)],
                    engine='radial', cowl=(-4.45, 0.72, 1.15), prop=(-4.6, 1.6, 3), wing=dict(x0=0.55, x1=5.3, c0=2.45, c1=1.15, le0=-1.78, le1=-1.2, z=-0.42, di=6, tip=0.55, brk=3.25),
                    tail=dict(x1=1.95, c0=1.25, c1=0.62, le0=3.85, le1=4.3, z=0.12), fin=dict(h=1.75, c0=1.55, c1=0.68, le0=3.65, le1=4.55, z0=0.42),
                    canopy=(-1.25, 0.65, 0.78, 0.62, 0.5), guns=[(2.4, -1.85, -0.38), (2.85, -1.8, -0.36)], gear=(1.7, -1.25, -0.5, -1.95), tailwheel=4.55, racks=True,
                    band=(2.55, 3.0), wingtip=5.25, exhaust=(-3.35, -1.2, -0.25), hero=True),
    'raider': dict(scheme='red', fus=[(-4.6, 0.18, -0.10, 0.30, 2.0), (-4.3, 0.42, -0.40, 0.72, 2.2), (-3.4, 0.58, -0.62, 0.92, 2.5), (-2.2, 0.66, -0.74, 1.00, 2.6), (-1.0, 0.72, -0.76, 1.02, 2.5), (0.0, 0.74, -0.72, 0.98, 2.4), (1.2, 0.62, -0.62, 0.86, 2.3), (2.6, 0.48, -0.48, 0.66, 2.2), (4.0, 0.38, -0.26, 0.42, 2.1), (5.0, 0.32, 0.08, 0.12, 2.0)],
                   engine='inline', prop=(-4.7, 1.5, 3), spinner=(0.3, 0.6), wing=dict(x0=0.5, x1=5.0, c0=2.35, c1=1.25, le0=-1.6, le1=-1.0, z=-0.36, di=5, tip=0.4, ell=True),
                   tail=dict(x1=1.8, c0=1.1, c1=0.55, le0=3.7, le1=4.1, z=0.15), fin=dict(h=1.65, c0=1.4, c1=0.6, le0=3.5, le1=4.35, z0=0.36),
                   canopy=(-1.1, 0.55, 0.72, 0.56, 0.48), guns=[(2.1, -1.65, -0.33), (0.22, -3.35, 0.52)], gear=(1.6, -1.0, -0.45, -1.85), tailwheel=4.4, chev=[(2.4, 0.05, 1.25, 'fus'), (3.6, 1.55, 1.3, 'wing')],
                   exhaust=(-3.9, -1.6, 0.25), scoop=True),
    'bomber': dict(scheme='redB', fus=[(-8.5, 0.6, -0.55, 0.9, 2.0), (-7.6, 1.0, -0.95, 1.7, 2.2), (-6.0, 1.15, -1.15, 2.1, 2.5), (-3.0, 1.25, -1.25, 2.3, 2.6), (0.0, 1.25, -1.2, 2.3, 2.6), (3.0, 1.15, -1.0, 2.0, 2.5), (5.6, 0.95, -0.7, 1.5, 2.4), (7.4, 0.7, -0.3, 0.9, 2.2), (8.5, 0.55, 0.05, 0.45, 2.0)],
                   engine='twin', prop=None, wing=dict(x0=1.0, x1=10.4, c0=4.3, c1=1.7, le0=-2.7, le1=-1.2, z=0.15, di=4, tip=0.7),
                   tail=dict(x1=3.8, c0=2.1, c1=1.0, le0=6.3, le1=7.0, z=0.4), fin=dict(h=3.4, c0=2.6, c1=1.2, le0=5.9, le1=7.4, z0=0.8),
                   canopy=(-6.3, -3.7, 1.14, 1.12, 0.62), nose_glass=True, turret=(1.0, 1.28), tailgun=8.6, nacelles=3.6, guns=[(0.0, -1.5, 1.6), (0.0, 8.8, 0.4)],
                   gear=(3.6, -3.1, -0.6, -2.4), tailwheel=7.6, chev=[(4.4, 0.1, 1.3, 'fus'), (7.5, 3.0, 1.6, 'wing')], bay=(-2.4, 1.0, 0.5, -1.2)),
    'torpedo': dict(scheme='redB', fus=[(-4.75, 0.74, -0.74, 1.48, 2.0), (-4.2, 0.85, -0.86, 1.62, 2.0), (-3.0, 0.92, -0.98, 1.66, 2.3), (-1.0, 0.98, -1.02, 1.52, 2.5), (1.0, 0.92, -0.92, 1.36, 2.5), (3.0, 0.72, -0.66, 1.0, 2.3), (4.8, 0.52, -0.32, 0.56, 2.2), (6.0, 0.4, 0.05, 0.16, 2.0)],
                    engine='radial', cowl=(-4.75, 0.86, 1.2), prop=(-4.9, 1.75, 3), wing=dict(x0=0.75, x1=6.7, c0=2.85, c1=1.25, le0=-1.9, le1=-1.15, z=-0.55, di=6, tip=0.7),
                    tail=dict(x1=2.4, c0=1.45, c1=0.72, le0=4.35, le1=4.95, z=0.15), fin=dict(h=2.1, c0=1.75, c1=0.8, le0=4.1, le1=5.5, z0=0.55),
                    canopy=(-1.4, 2.6, 0.92, 0.62, 0.52), guns=[(0.0, 1.9, 1.15)], gear=(2.0, -1.2, -0.6, -2.0), tailwheel=5.5, torpedo=True, chev=[(3.2, 0.0, 1.35, 'fus'), (4.8, 1.75, 1.5, 'wing')],
                    exhaust=(-3.6, -1.5, -0.2)),
    'dive': dict(scheme='redB', fus=[(-4.45, 0.70, -0.70, 1.40, 2.0), (-4.0, 0.82, -0.84, 1.56, 2.0), (-3.0, 0.88, -0.96, 1.6, 2.3), (-1.0, 0.94, -0.98, 1.46, 2.5), (1.0, 0.88, -0.86, 1.28, 2.5), (3.0, 0.66, -0.6, 0.92, 2.3), (4.6, 0.48, -0.28, 0.5, 2.2), (5.6, 0.38, 0.05, 0.14, 2.0)],
                 engine='radial', cowl=(-4.45, 0.82, 1.1), prop=(-4.6, 1.65, 3), wing=dict(x0=0.7, x1=6.0, c0=2.6, c1=1.2, le0=-1.8, le1=-1.0, z=-0.5, di=7, tip=0.6, ell=True),
                 tail=dict(x1=2.1, c0=1.3, c1=0.65, le0=4.1, le1=4.5, z=0.15), fin=dict(h=1.95, c0=1.6, c1=0.75, le0=3.9, le1=5.0, z0=0.5),
                 canopy=(-1.3, 2.2, 0.88, 0.6, 0.5), guns=[(0.0, 1.6, 1.1)], spats=(1.9, -1.3, -0.5, -1.95), tailwheel=5.0, bomb=True, brakes=True, chev=[(2.9, 0.0, 1.3, 'fus'), (4.3, 1.55, 1.4, 'wing')],
                 exhaust=(-3.3, -1.3, -0.2)),
    # the later missions
    'jet': dict(scheme='blue', fus=[(-5.3, 0.37, -0.37, 0.76, 2.0), (-4.9, 0.5, -0.5, 0.98, 2.0), (-3.6, 0.68, -0.7, 1.16, 2.2), (-2.2, 0.78, -0.8, 1.24, 2.4), (-0.8, 0.8, -0.82, 1.22, 2.4), (0.6, 0.76, -0.78, 1.14, 2.4), (2.0, 0.66, -0.66, 1.0, 2.3), (3.6, 0.52, -0.5, 0.8, 2.2), (5.0, 0.42, -0.36, 0.68, 2.0), (5.6, 0.36, -0.3, 0.62, 2.0)],
                engine='jet', intake=(-5.3, 0.36), pipe=(5.6, 0.31, 0.03), prop=None, wing=dict(x0=0.6, x1=5.0, c0=2.5, c1=1.25, le0=-1.35, le1=0.2, z=-0.3, di=3, tip=0.25, brk=3.15),
                tail=dict(x1=1.9, c0=1.2, c1=0.6, le0=4.0, le1=4.75, z=0.82), fin=dict(h=1.95, c0=1.95, c1=0.75, le0=3.25, le1=4.95, z0=0.38),
                canopy=(-2.7, -0.5, 0.74, 0.62, 0.5), guns=[(0.95, -1.75, -0.3), (1.3, -1.6, -0.3)], gear=(1.6, -0.2, -0.35, -1.7), nosewheel=-3.7, tanks=True,
                band=(2.5, 2.95), wingtip=4.95, hero=True),
    'ejet': dict(scheme='red', fus=[(-5.5, 0.05, -0.05, 0.1, 2.0), (-4.9, 0.34, -0.32, 0.58, 2.2), (-3.7, 0.58, -0.58, 0.94, 2.4), (-2.1, 0.72, -0.7, 1.08, 2.5), (-0.6, 0.76, -0.72, 1.08, 2.5), (0.9, 0.7, -0.64, 1.0, 2.4), (2.5, 0.54, -0.5, 0.76, 2.3), (4.0, 0.4, -0.3, 0.5, 2.1), (5.2, 0.3, 0.05, 0.14, 2.0)],
                 engine='pods', pods=2.05, prop=None, wing=dict(x0=0.55, x1=5.5, c0=2.6, c1=1.1, le0=-1.5, le1=0.7, z=-0.38, di=4, tip=0.35),
                 tail=dict(x1=1.9, c0=1.15, c1=0.55, le0=4.0, le1=4.75, z=1.0), fin=dict(h=1.85, c0=1.75, c1=0.7, le0=3.45, le1=4.85, z0=0.34),
                 canopy=(-1.9, 0.1, 0.7, 0.58, 0.5), guns=[(0.2, -4.7, 0.05), (0.2, -4.7, -0.18)], gear=(2.05, -0.1, -0.5, -1.75), nosewheel=-3.5,
                 chev=[(2.7, 0.05, 1.2, 'fus'), (3.9, 1.7, 1.3, 'wing')]),
    'heron': dict(scheme='blue', heavy=True, fus=[(-7.9, 0.5, -0.5, 0.8, 2.0), (-7.2, 0.9, -0.9, 1.5, 2.2), (-5.6, 1.1, -1.1, 1.95, 2.5), (-3.0, 1.2, -1.2, 2.15, 2.6), (0.0, 1.2, -1.15, 2.15, 2.6), (3.0, 1.05, -0.95, 1.85, 2.5), (5.6, 0.85, -0.6, 1.3, 2.4), (7.4, 0.62, -0.25, 0.8, 2.2), (8.3, 0.5, 0.05, 0.4, 2.0)],
                  engine='twin', prop=None, wing=dict(x0=1.0, x1=11.2, c0=4.0, c1=1.5, le0=-2.5, le1=-1.3, z=0.75, di=3, tip=0.8),
                  tail=dict(x1=4.0, c0=2.0, c1=1.0, le0=6.2, le1=6.8, z=0.5), fin=dict(h=3.0, c0=2.4, c1=1.3, le0=5.9, le1=7.1, z0=0.7),
                  canopy=(-5.9, -3.3, 0.98, 1.12, 0.6), turret=(2.2, 1.2), tailgun=8.4, nacelles=3.8, nacz=0.62, guns=[(0.0, -7.6, 0.2), (0.0, 8.6, 0.4)],
                  gear=(3.8, -2.9, 0.1, -2.4), tailwheel=7.4, band=(4.6, 5.2), wingtip=11.0, bay=(-2.2, 1.0, 0.5, -1.15)),
}

CARRIER = ('fighter', 'raider', 'torpedo', 'dive', 'jet')      # these have a hook

def canopy(kind, T, y0, y1, cz, cw, ch, S, hero=False, crews=1, sills=True):
    """Glass and frames over one cockpit: a sloped windscreen, a clear roof, a fairing down to the spine. Returns
    (glass, frames, hood parts, the hood's pivot y): the hood (hero) is everything behind the windscreen."""
    from geo import section_pts
    L = y1 - y0; N = 15; st = []
    for i in range(N):
        u = i / (N - 1); d = u * L; ws = min(0.62, L * 0.3)      # the windscreen is about 0.6 m deep on every type
        p = 0.06 + 0.9 * min(1, d / ws) ** 0.85 if d < ws else 0.96 + 0.04 * math.sin(math.pi * min(1, (d - ws) / (L * 0.3)) / 2)
        q = max(0.0, (u - 0.66) / 0.34); p *= 1 - 0.62 * q * q * (3 - 2 * q)
        st.append(dict(y=y0 + d, zt=cz + ch * p, zb=cz - 0.25, w=cw * (0.74 + 0.26 * min(1, d / ws)) * (1 - 0.3 * q * q), e=2.3))
    iw = min(range(N), key=lambda i: abs(st[i]['y'] - (y0 + min(0.62, L * 0.3))))
    def shell(name, ss_, k=1.0, dz=0.0):
        ss_ = [dict(s, w=s['w'] * k, zt=s['zt'] + dz) for s in ss_]
        o = loft_y(name, ss_, n=36, cap0=False, cap1=False)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < cz - 0.17], context='FACES'); bm.to_mesh(o.data); bm.free()
        return z(o, 'glass', '#1c2a36', 60)
    def hoop(s, k=1.0, dz=0.0, w=0.045):
        s = dict(s, w=s['w'] * k + 0.012, zt=s['zt'] + dz + 0.006); P = [(x, s['y'], zz) for (x, zz) in section_pts(s, 36 if HERO else 24) if zz > cz - 0.17]
        P = sorted(P, key=lambda p: math.atan2(p[2] - (cz - 0.3), p[0]))
        return z(sweep(kind + '_hoop', P, dict(w=0.02, h=w, e=4), n=6 if HERO else 4, up=Vector((0, 1, 0))), 'frame', S['top'])
    def bar(ss_, a, k=1.0, dz=0.0, w=0.03):      # a lengthwise bar at angle a (degrees from the horizontal) round the section
        P = []
        for s in ss_:
            s = dict(s, w=s['w'] * k + 0.008, zt=s['zt'] + dz + 0.004); pts = section_pts(s, 72); q = min(pts, key=lambda p: abs(math.degrees(math.atan2(p[1] - (cz - 0.12), p[0])) - a)); P.append((q[0], s['y'], q[1]))
        return z(sweep(kind + '_bar', P, dict(w=w, h=0.018, e=4), n=6 if HERO else 4), 'frame', S['top'])
    if hero:
        ws, hd = st[:iw + 1], st[iw:]; k, dz = 1.045, 0.022
        glass = shell(kind + '_glass', ws); fr = [hoop(ws[0]), hoop(ws[-1], w=0.055), bar(ws, 58), bar(ws, 122)]
        hood = [shell(kind + '_hoodglass', hd, k, dz), hoop(hd[0], k, dz, 0.05), hoop(hd[-1], k, dz, 0.05), hoop(hd[4], k, dz, 0.035), bar(hd, 12, k, dz, 0.045), bar(hd, 168, k, dz, 0.045), bar(hd[4:], 90, k, dz, 0.03)]
        return glass, fr, hood, hd[0]['y']
    glass = shell(kind + '_glass', st); gap = max(2, round((N - iw) / (crews * 2 + 1)))
    fr = [hoop(st[0]), hoop(st[iw], w=0.055), bar(st[:iw + 1], 60), bar(st[:iw + 1], 120), bar(st[iw:], 90), hoop(st[-1])] + [hoop(st[i], w=0.035) for i in range(iw + gap, N - 1, gap)]
    if crews > 1 or cw > 1: fr += [bar(st[iw:], 40), bar(st[iw:], 140)]
    fr += [bar(st, 8, w=0.05), bar(st, 172, w=0.05)]
    return glass, fr, None, None

def cockpit(kind, body, y, cz, ch, w, depth=1.25, facing=-1, side=(0,), vest='#a98a2e', dash=True, gun=False, eye=None):
    """Cut a well in the fuselage round y and put a seat, panel, floor and flyer in it."""
    f = facing; zeye = eye if eye is not None else cz + ch - 0.21
    c = box(kind + '_well', (0, y, cz - 0.42), (w, depth, 1.25), bev=0.05); z(c, 'inner', '#39402f')
    m = body.modifiers.new('bool', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
    if hasattr(m, 'material_mode'): m.material_mode = 'TRANSFER'
    lib.apply_mods(body); bpy.data.objects.remove(c); out = []
    for x in side:
        obs = seat(kind + '_seat', 0, zeye) + [crew(kind + '_crew', -0.02, zeye, -1, vest, gun=gun)]
        obs.append(tube(kind + '_stick', [(0, -0.36, zeye - 0.47), (0, -0.4, zeye - 0.95)], 0.014, 'inner', '#22241f')) if not gun else None
        o = join([q for q in obs if q], kind + '_crewset')
        if f > 0: rot(o, 180, 'Z')
        move(o, (x, y + 0.12 * -f, 0)); out.append(o)
    if dash:
        p = join(panel(kind + '_dash', 0, zeye - 0.3, w * 0.98, 0.34), kind + '_dash'); move(p, (0, y - depth / 2 + 0.08, 0)); out.append(p)
        if len(side) == 1: out.append(aim_glass(kind + '_aim', y - depth / 2 + 0.12, zeye - 0.01))
    return out

def build(kind):
    global HERO
    from planepaint import recolour
    T = TYPES[kind]; HERO = bool(T.get('hero')); S = SCHEMES[T['scheme']]; ours = T['scheme'] == 'blue'; vest = '#b08f2c' if ours else '#6a5538'
    root = empty(kind); body = []; glassy = []; F = [tuple(r) for r in T['fus']]; hero = []
    T['zones'] = Z = {}      # what the painter needs besides the numbers above: planform sections, seams, soot
    fb = Body(F); W = T['wing']; wz = lambda x: W['z'] + (x - W['x0']) * math.tan(math.radians(W['di']))   # the wing's chord plane at span x
    # ---- fuselage
    y0 = F[0][0]; eng = T['engine']
    if eng == 'radial':
        cy, R, L = T['cowl']; fb2 = Body([(cy + L * 0.6,) + tuple(fb.at(cy + L * 0.6))] + [r for r in F if r[0] > cy + L * 0.6 + 0.05]); fus = fb2.mesh(kind + '_fus')
    elif eng == 'jet': fus = Body(F).mesh(kind + '_fus', tail=None)
    elif kind == 'bomber':
        yg = -7.75; fus = Body([(yg,) + tuple(fb.at(yg))] + [r for r in F if r[0] > yg + 0.05]).mesh(kind + '_fus', n=40)
    elif kind == 'heron': fus = Body(F).mesh(kind + '_fus', n=40, nose=0.42)
    elif kind == 'ejet': fus = Body(F).mesh(kind + '_fus', nose=0.12)
    else: fus = Body(F).mesh(kind + '_fus')
    z(fus, 'fus', S['top'])
    # ---- cockpits: wells, crew, glass
    c0, c1, cz, cw, ch = T['canopy']; hood = None; long_ = kind in ('torpedo', 'dive')
    if T['engine'] == 'twin':
        body += cockpit(kind, fus, c0 + 1.15, cz, ch, 0.98, 1.35, side=(0.25, -0.25), vest=vest)
    else:
        body += cockpit(kind, fus, c0 + (0.98 if not long_ else 1.0), cz, ch, cw * 0.78, 1.12, vest=vest)
    if long_:
        yb = c1 - 1.02; body += cockpit(kind, fus, yb, cz, ch, cw * 0.78, 1.15, facing=1, vest=vest, dash=False, gun=True, eye=cz + ch - 0.24)
        for s in (0.05, -0.05): body += mg(kind + '_rg', s, yb + 0.62, cz + ch * 0.62, 0.95)
    glass, frames, hood, hy = canopy(kind, T, c0, c1, cz, cw, ch, S, hero=bool(T.get('hero')), crews=2 if long_ else 1)
    body += frames; glassy.append(glass); smooth_by_angle(fus, 40); body.append(fus)
    # ---- engines
    props = []
    if eng == 'radial':
        cy, R, L = T['cowl']
        body += radial(kind, cy - 0.02, R, L, S, rows=1 if kind == 'fighter' else 2, lip=S['spin'] if kind == 'fighter' else '#2c2d2e')
        body += stubs(kind + '_ex', cy + L + 0.02, -0.34, R * 0.8, 4, dy=0.1, ang=28, r=0.042, l=0.2)
        sc = loft_y(kind + '_oil', [dict(y=cy + 0.12, zt=-R * 0.8, zb=-R * 1.2, w=0.46, e=3), dict(y=cy + 0.5, zt=-R * 0.8, zb=-R * 1.24, w=0.5, e=3), dict(y=cy + L, zt=-R * 0.75, zb=-R * 1.16, w=0.46, e=2.8), dict(y=cy + L + 0.5, zt=-R * 0.75, zb=-R * 0.98, w=0.3, e=2.6)], n=20)
        z(sc, 'cowl', S['bot'], 45); body += [sc, z(box(kind + '_oilm', (0, cy + 0.115, -R * 1.01), (0.38, 0.012, 0.24), bev=0), 'soot', '#0e0f0f')]
    elif eng == 'inline':
        body += stubs(kind + '_ex', -3.95, 0.24, 0.36, 6, dy=0.2, ang=12, r=0.045, l=0.2)
        for s in (1, -1): body.append(z(box(kind + '_exf', (s * (0.41 if s else 0), -3.45, 0.24), (0.05, 1.28, 0.16), bev=0.02), 'burnt', '#5a4a3e'))
        it = lathe(kind + '_air', [(0.1, 0), (0.115, 0.02), (0.11, 0.3), (0.05, 0.75)], n=16, axis='Y', cap1=True); move(it, (0.52, -3.2, -0.12)); body += [z(it, 'fus', S['top'], 50), z(cyl(kind + '_airm', 0.1, -3.19, -3.18, c=(0.52, 0, -0.12), n=16), 'soot', '#0c0c0c')]
    elif eng == 'jet':
        iy, ir = T['intake']      # a hollow nose: a rounded lip, the duct, a bullet with its struts and the compressor's blades
        body.append(z(lathe(kind + '_lip', [(ir * 1.06, iy + 0.1), (ir * 1.07, iy + 0.02), (ir * 1.02, iy - 0.05), (ir * 0.94, iy - 0.055), (ir * 0.88, iy - 0.01), (ir * 0.86, iy + 0.1)], n=40, axis='Y'), 'ring', S['mark'], 60))
        body.append(z(lathe(kind + '_duct', [(ir * 0.87, iy + 0.06), (ir * 0.86, iy + 0.9)], n=36, axis='Y', cap1=True), 'inner', '#1d2022'))
        body.append(z(lathe(kind + '_bullet', [(0.001, iy - 0.2), (ir * 0.12, iy - 0.18), (ir * 0.24, iy - 0.08), (ir * 0.33, iy + 0.1), (ir * 0.38, iy + 0.4), (ir * 0.4, iy + 0.86)], n=28, axis='Y'), 'steel', '#9aa0a4', 60))
        for i in range(3): b = box(kind + '_strut', (0, iy + 0.36, ir * 0.62), (0.03, 0.42, ir * 0.56), bev=0.012); rot(b, 90 + 120 * i, 'Y'); body.append(z(b, 'steel', '#7d8387'))
        for i in range(22): b = box(kind + '_bl', (0, iy + 0.84, ir * 0.62), (0.05, 0.012, ir * 0.46), bev=0); rot(b, 35, 'Z', pivot=(0, iy + 0.84, 0)); rot(b, 360 / 22 * i, 'Y'); body.append(z(b, 'steel', '#565b60'))
        py, pr, pz = T['pipe']
        noz = lathe(kind + '_nozzle', [(pr * 1.12, py - 0.34), (pr * 1.05, py + 0.1), (pr * 1.0, py + 0.2), (pr * 0.93, py + 0.2), (pr * 0.9, py + 0.02), (pr * 0.86, py - 0.55)], n=36, axis='Y', cap1=True); move(noz, (0, 0, pz)); body.append(z(noz, 'burnt', '#54473d', 50))
        cn = lathe(kind + '_cone', [(pr * 0.5, py - 0.52), (pr * 0.42, py - 0.3), (0.001, py + 0.04)], n=24, axis='Y'); move(cn, (0, 0, pz)); body.append(z(cn, 'burnt', '#463a32', 60))
        for i in range(16): b = box(kind + '_tb', (0, py - 0.5, pr * 0.68), (0.045, 0.01, pr * 0.36), bev=0); rot(b, 360 / 16 * i, 'Y'); move(b, (0, 0, pz)); body.append(z(b, 'burnt', '#2e2621'))
    elif eng == 'pods':
        for s in (1, -1):
            x = s * T['pods']; zc = wz(T['pods']) - 0.36; Z['pods'] = zc
            pod = Body([(-2.86, 0.33, -0.33, 0.66, 2), (-2.4, 0.4, -0.4, 0.8, 2), (-0.6, 0.42, -0.42, 0.84, 2.05), (1.2, 0.36, -0.36, 0.72, 2), (2.1, 0.27, -0.27, 0.54, 2)]).mesh(kind + '_pod', n=32, tail=None); move(pod, (x, 0, zc)); z(pod, 'pod', S['bot']); q = [pod]
            q.append(z(lathe(kind + '_plip', [(0.335, -2.8), (0.338, -2.87), (0.315, -2.93), (0.285, -2.93), (0.262, -2.88), (0.26, -2.78)], n=36, axis='Y'), 'ring', S['mark'], 60))
            q.append(z(lathe(kind + '_pduct', [(0.262, -2.82), (0.27, -2.1)], n=30, axis='Y', cap1=True), 'inner', '#1b1d1e'))
            q.append(z(lathe(kind + '_pbul', [(0.001, -3.0), (0.05, -2.96), (0.1, -2.8), (0.125, -2.5), (0.13, -2.14)], n=22, axis='Y'), 'steel', '#8f9599', 60))
            for i in range(18): b = box(kind + '_pbl', (0, -2.13, 0.19), (0.05, 0.01, 0.14), bev=0); rot(b, 30, 'Z', pivot=(0, -2.13, 0)); rot(b, 20 * i, 'Y'); q.append(z(b, 'steel', '#565b60'))
            q.append(z(lathe(kind + '_pnoz', [(0.275, 1.9), (0.268, 2.2), (0.255, 2.28), (0.238, 2.28), (0.225, 2.1), (0.22, 1.7)], n=30, axis='Y', cap1=True), 'burnt', '#54473d', 50))
            q.append(z(lathe(kind + '_pcone', [(0.13, 1.72), (0.11, 1.95), (0.001, 2.4)], n=20, axis='Y'), 'burnt', '#463a32', 60))
            for g in q[1:]: move(g, (x, 0, zc))
            body += q; py_ = loft_y(kind + '_pyl', [dict(y=-1.6, zt=zc + 0.5, zb=zc + 0.2, w=0.05, e=2, x=x), dict(y=-0.9, zt=zc + 0.56, zb=zc + 0.2, w=0.24, e=2.4, x=x), dict(y=0.6, zt=zc + 0.5, zb=zc + 0.2, w=0.22, e=2.4, x=x), dict(y=1.5, zt=zc + 0.4, zb=zc + 0.2, w=0.05, e=2, x=x)], n=14); body.append(z(py_, 'pod', S['bot'], 50))
    if T.get('scoop'):
        sc = loft_y(kind + '_scoop', [dict(y=-1.35, zt=-0.6, zb=-1.02, w=0.56, e=3.4), dict(y=-0.9, zt=-0.6, zb=-1.08, w=0.62, e=3.4), dict(y=0.3, zt=-0.6, zb=-1.02, w=0.6, e=3), dict(y=0.95, zt=-0.56, zb=-0.86, w=0.5, e=3)], n=24)
        body += [z(sc, 'fus', S['bot'], 45), z(box(kind + '_scoopmouth', (0, -1.352, -0.82), (0.46, 0.012, 0.3), bev=0.0), 'soot', '#0d0e0e'), z(box(kind + '_scoopout', (0, 0.955, -0.72), (0.4, 0.012, 0.2), bev=0.0), 'soot', '#0d0e0e')]
        for i in range(7): body.append(z(box(kind + '_gr', (-0.18 + i * 0.06, -1.362, -0.82), (0.008, 0.014, 0.3), bev=0), 'steel', '#6b7074'))
    # ---- wings: the root swells into the fuselage; the player's aircraft have their control surfaces cut out of the section
    wst = planform(W['x0'], W['x1'], W['c0'], W['c1'], W['le0'], W['le1'], W['z'], W['di'], 0.15, 0.10, n=9, tip=W.get('tip', 0), ell=W.get('ell', False)); Z['wing'] = wst
    a = wst[0]; b = at_span(wst, W['x0'] + 0.55); blend = []
    for (dx, kc, kt) in ((-0.42, 1.30, 2.3), (-0.2, 1.2, 1.95), (-0.02, 1.12, 1.6), (0.14, 1.06, 1.32), (0.32, 1.02, 1.1)):
        x = W['x0'] + dx; q = at_span(wst, max(x, W['x0'])); blend.append((x, q[1] * kc, q[2] - q[1] * (kc - 1) * 0.35, wz(x) + (kt - 1) * 0.012, q[4] * kt))
    full = blend + [s for s in wst if s[0] > W['x0'] + 0.45]; Z['full'] = full
    xs = W.get('brk', W['x0'] + (W['x1'] - W['x0']) * 0.55); xt = full[-1][0]
    surf = [('flaps', W['x0'] + 0.32, min(xs - 0.05, 3.15), 0.775), ('aileron', xs + 0.05, 5.0, 0.76)] if T.get('hero') else []
    Z['surf'] = [(W['x0'] + 0.35, xs - 0.05, 0.775), (xs + 0.05, W['x1'] - 0.3, 0.76)]
    def panels(s, xa, xb):      # one wing from span xa to xb, with the gaps for whatever is hinged there
        out, x = [], xa
        for (nm, p, q, f) in surf:
            if p > xa - 1e-3 and q < xb + 1e-3:
                if p > x + 1e-3: out.append(wing(kind + '_wg', flip(cut(full, x, p), s)))
                out.append(wing(kind + '_wg', flip(cut(full, p, q), s), 0.0, f - 0.008)); x = q
        out.append(wing(kind + '_wg', flip(cut(full, x, xb) if xb < xt else cut(full, x, xt), s)))
        return z(join(out, kind + '_wing'), 'wing', S['top'], 40)
    body += [panels(-1, full[0][0], xs), panels(-1, xs, xt), panels(1, full[0][0], xs)]; wo = panels(1, xs, xt); mid = at_span(full, xs)
    outer = [wo]
    # ---- wingtips: lamps, or the jet's tanks (the left one goes with the outer panel when the wing breaks)
    tip = full[-1]
    for s in (1, -1):
        dst = outer if s > 0 else body
        if T.get('tanks'):
            xk = W['x1'] + W.get('tip', 0) * 0.75; zk = wz(xk); yk = W['le1'] + W['c1'] * 0.42; Z['tank'] = yk
            tk = lathe(kind + '_tank', [(0.001, -1.5), (0.06, -1.46), (0.13, -1.32), (0.21, -1.02), (0.262, -0.6), (0.28, -0.1), (0.272, 0.4), (0.23, 0.9), (0.15, 1.32), (0.06, 1.58), (0.001, 1.64)], n=28, axis='Y'); move(tk, (s * xk, yk, zk)); dst.append(z(tk, 'tank', S['bot'], 60))
            for r_ in (0, 90): f_ = box(kind + '_tkf', (0, 1.3, 0), (0.62, 0.34, 0.016), bev=0.006, seg=1); rot(f_, r_ + 45, 'Y'); move(f_, (s * xk, yk, zk)); dst.append(z(f_, 'tank', S['bot']))
        else:
            lp = sphere(kind + '_lamp', 0.05, c=(s * (tip[0] - 0.03), tip[2] + tip[1] * 0.3, tip[3]), n=10, m=8, sy=1.9, sz=0.7); dst.append(z(lp, 'lamp', '#b01c14' if s > 0 else '#15803a'))
    q = at_span(full, xs + 0.55); ll = sphere(kind + '_land', 0.075, c=(q[0], q[2] + 0.05, q[3] + 0.004), n=12, m=8, sy=0.85, sz=0.62); outer.append(z(ll, 'lens', '#aeb9bd'))
    wo = join(outer, kind + '_wingOut')
    # ---- tail
    t = T['tail']; f_ = T['fin']; xr = 0.06
    tst = planform(xr, t['x1'], t['c0'] * 1.02, t['c1'], t['le0'], t['le1'], t['z'], 0, 0.12, 0.09, n=5, tip=0.26); Z['tail'] = tst
    twin = T.get('twinfin'); fst = [(f_['z0'] - 0.14, f_['c0'] * 1.34, f_['le0'] - f_['c0'] * 0.34, 0.0, 0.1), (f_['z0'] + 0.02, f_['c0'] * 1.14, f_['le0'] - f_['c0'] * 0.14, 0.0, 0.1)]
    for i in range(1, 7):
        u = i / 6; fst.append((f_['z0'] + f_['h'] * u, f_['c0'] + (f_['c1'] - f_['c0']) * u, f_['le0'] + (f_['le1'] - f_['le0']) * u * 0.9, 0.0, 0.1))
    x_, c_, le_, _, t_ = fst[-1]
    for (dz_, k, b_) in ((0.1, 0.9, 0.05), (0.19, 0.7, 0.16), (0.245, 0.42, 0.32), (0.262, 0.2, 0.45)): fst.append((x_ + dz_, c_ * k, le_ + c_ * b_, 0, t_ * (0.7 + 0.3 * k)))
    Z['fin'] = fst; er = 0.6
    if T.get('hero'):
        ea, eb = 0.24, t['x1'] - 0.12; ra, rb = f_['z0'] + 0.12, f_['z0'] + f_['h'] * 0.96
        for s in (1, -1):
            q = [wing(kind + '_tl', flip(cut(tst, xr, ea), s), camber=0), wing(kind + '_tl', flip(cut(tst, ea, eb), s), 0, er - 0.01, camber=0), wing(kind + '_tl', flip(cut(tst, eb, tst[-1][0]), s), camber=0)]
            body.append(z(join(q, kind + '_tail'), 'tail', S['top'], 40))
        q = [fin(kind + '_f1', cut(fst, fst[0][0], ra)), fin(kind + '_f2', cut(fst, ra, rb), 0, er - 0.01), fin(kind + '_f3', cut(fst, rb, fst[-1][0]))]
        body.append(z(join(q, kind + '_fin'), 'fin', S['top'], 40))
        def cs(name, ob, hinge, zone):
            z(ob, zone, S['top'], 40); pivot(ob, hinge, root); ob.name = kind + name; ob.data.name = ob.name; hero.append(ob)
        for (nm, p, q, f0) in surf:
            for s in (1, -1):
                sec = at_span(full, p); hy_ = sec[2] + sec[1] * f0; c2 = cut(full, p + 0.012, q - 0.012)
                cs('_' + nm + ('L' if s > 0 else 'R'), wing(kind + nm, flip(c2, s), f0, 1.0), (s * p, hy_, sec[3]), 'wing')
        for s in (1, -1):
            sec = at_span(tst, ea); cs('_elevator' + ('L' if s > 0 else 'R'), wing(kind + 'el', flip(cut(tst, ea + 0.01, eb - 0.01), s), er, 1.0, camber=0), (s * ea, sec[2] + sec[1] * er, t['z']), 'tail')
        sec = at_span(fst, ra); cs('_rudder', fin(kind + 'rd', cut(fst, ra + 0.01, rb - 0.01), er, 1.0), (0, sec[2] + sec[1] * er, 0), 'fin')
    else:
        for s in (1, -1): body.append(z(wing(kind + '_tail', flip(tst, s), camber=0), 'tail', S['top'], 40))
        body.append(z(fin(kind + '_fin', fst), 'fin', S['top'], 40))
    # ---- the bombers' nacelles, engines and propellers
    if eng == 'twin':
        nx = T['nacelles']; nz_ = 0.08 + T.get('nacz', 0); Z['nac'] = (nx, nz_)
        for s in (1, -1):
            x = s * nx
            nac = Body([(-3.0, 0.8, -0.78, 1.58, 2.0), (-2.2, 0.86, -0.92, 1.6, 2.2), (-0.6, 0.76, -1.02, 1.48, 2.3), (0.9, 0.5, -0.9, 1.16, 2.3), (2.2, 0.2, -0.5, 0.66, 2.2), (2.9, 0.02, -0.22, 0.2, 2.0)]).mesh(kind + '_nac', n=32, tail=0.12); move(nac, (x, 0, nz_)); body.append(z(nac, 'nac', S['top']))
            for g in radial(kind + '_n', -3.97, 0.82, 1.12, S, rows=2, lip='#2c2d2e' if not ours else S['spin']): move(g, (x, 0, nz_)); body.append(g)
            for g in stubs(kind + '_nex', -2.78, -0.42, 0.72, 3, dy=0.12, ang=30, r=0.06, l=0.22): move(g, (x, 0, nz_)); body.append(g)
            ao = loft_y(kind + '_nsc', [dict(y=-3.5, zt=1.02, zb=0.7, w=0.4, e=3), dict(y=-3.0, zt=1.05, zb=0.7, w=0.44, e=3), dict(y=-2.0, zt=0.92, zb=0.6, w=0.36, e=2.5), dict(y=-1.4, zt=0.78, zb=0.6, w=0.2, e=2.2)], n=18); move(ao, (x, 0, nz_)); body.append(z(ao, 'nac', S['top'], 50))
            g = z(box(kind + '_nsm', (x, -3.505, nz_ + 0.87), (0.32, 0.012, 0.22), bev=0), 'soot', '#0e0f0f'); body.append(g)
            nm = kind + '_prop' + ('0' if s > 0 else '1'); pb = prop(nm, 1.85, 3, chord=0.36, spinner=(0.33, 0.7), tip='#d9b23a' if ours else '#8a2f20', spin=S['spin'])
            props.append((join(pb, nm + '_mesh'), (x, -4.15, nz_)))
    elif T.get('prop'):
        py, R, n = T['prop']
        pb = prop(kind + '_prop0', R, n, chord=0.31, spinner=T.get('spinner', (0.3, 0.7)), tip='#d9b23a' if ours else '#8a2f20', spin=S['spin'])
        props.append((join(pb, kind + '_prop0_mesh'), (0, py, 0)))
    # ---- bomber stations: glazed nose, dorsal and tail turrets, waist windows
    if T.get('nose_glass'):
        zt, zb, w, e = fb.at(-7.75); cc, h = (zt + zb) / 2, (zt - zb) / 2; st = []
        for k in range(10):
            a_ = math.radians(k * 9.6); s = math.cos(a_); st.append(dict(y=-7.75 - 1.2 * math.sin(a_), zt=cc + h * s, zb=cc - h * s, w=w * s, e=e))
        ng = loft_y(kind + '_noseglass', st[::-1], n=36, cap1=False); glassy.append(z(ng, 'glass', '#1c2a36', 60))
        from geo import section_pts
        for i in (0, 2, 4, 6, 8):
            P = [(x * 1.006, st[i]['y'], cc + (zz - cc) * 1.006) for (x, zz) in section_pts(st[i], 24)]; body.append(z(sweep(kind + '_nh', P, dict(w=0.02, h=0.045, e=4), n=4, up=Vector((0, 1, 0)), closed=True), 'frame', S['top']))
        for k in range(8):
            P = [(p[0] * 1.006, q['y'], cc + (p[1] - cc) * 1.006) for q in st for p in [section_pts(q, 8)[k]]]; body.append(z(sweep(kind + '_nl', P, dict(w=0.035, h=0.02, e=4), n=6), 'frame', S['top']))
        body += [crew(kind + '_aimer', -8.02, 0.14, -1, vest), z(box(kind + '_nf', (0, -8.05, -0.55), (0.7, 0.7, 0.03), bev=0), 'inner', '#39402f'), z(box(kind + '_sightb', (0, -8.55, -0.28), (0.14, 0.2, 0.3), bev=0.02), 'inner', '#22241f')]
        body += mg(kind + '_ng', 0.2, -8.72, -0.05, 0.8, face=-1)
    if T.get('turret'):
        ty, tz = T['turret']; tz = fb.at(ty)[0] + 0.02
        dm = sphere(kind + '_dome', 0.6, c=(0, ty, tz), n=24, m=16, sz=0.92); lib.set_active(dm)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(dm.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < tz - 0.05], context='FACES'); bm.to_mesh(dm.data); bm.free(); glassy.append(z(dm, 'glass', '#1c2a36'))
        body.append(z(torus(kind + '_tring', 0.6, 0.05, c=(0, ty, tz - 0.02), axis='Z', n=32, m=8), 'frame', S['top']))
        for a_ in (0, 45, 90, 135):
            P = [(0.607 * math.cos(math.radians(a_)) * math.cos(b_), ty + 0.607 * math.sin(math.radians(a_)) * math.cos(b_), tz + 0.558 * math.sin(b_)) for b_ in [math.pi * i / 16 for i in range(0, 17, 2)]]; body.append(z(sweep(kind + '_trb', P, dict(w=0.03, h=0.016, e=4), n=6), 'frame', S['top']))
        body.append(crew(kind + '_tg', ty - 0.05, tz + 0.24, 1, vest, gun=True)); body.append(z(cyl(kind + '_tfl', 0.56, tz - 0.03, tz - 0.01, axis='Z', c=(0, ty, 0), n=24), 'inner', '#262b22'))
        for s in (0.13, -0.13): body += mg(kind + '_tgun', s, ty + 0.36, tz + 0.2, 1.25, 0.03)
    if T.get('tailgun'):
        yt = T['tailgun']; zt, zb, w, e = fb.at(F[-1][0]); zc_ = (zt + zb) / 2 + 0.06
        tg = sphere(kind + '_tailglass', 0.36, c=(0, F[-1][0] + 0.04, zc_), n=20, m=14, sy=1.3); glassy.append(z(tg, 'glass', '#1c2a36'))
        for a_ in (0, 60, 120): r_ = torus(kind + '_tgr', 0.362, 0.012, c=(0, 0, 0), axis='X', n=20, m=4, sx=1.3); rot(r_, a_, 'Y'); move(r_, (0, F[-1][0] + 0.04, zc_)); body.append(z(r_, 'frame', S['top']))
        for s in (0.07, -0.07): body += mg(kind + '_tgun2', s, F[-1][0] + 0.38, zc_, 0.85, 0.026)
    if eng == 'twin':
        for s in (1, -1):
            for yy in (2.6, 3.3) if kind == 'bomber' else (-1.2, -0.2, 0.8, 3.4):
                zt, zb, w, e = fb.at(yy); wn = sphere(kind + '_wn', 1, c=(0, 0, 0), n=12, m=6); scale(wn, (0.02, 0.2, 0.15)); zz = (zt + zb) / 2 + 0.38; hw = w / 2 * (1 - ((zz - (zt + zb) / 2) / ((zt - zb) / 2)) ** e) ** (1 / e); move(wn, (s * hw, yy, zz)); body.append(z(wn, 'lens', '#1b2830'))
        zt, zb, w, e = fb.at(-2.6); lp = torus(kind + '_loop', 0.16, 0.022, c=(0, -2.6, zt + 0.24), axis='X', n=24, m=8); body += [z(lp, 'steel', '#6d7276'), z(cyl(kind + '_loopf', 0.05, zt - 0.05, zt + 0.1, axis='Z', c=(0, -2.6, 0), n=12), 'steel', '#6d7276')]
    # ---- wing guns, pitot, masts and aerial wires, hook, tail wheel
    T['guns'] = [(gx, gy, wz(gx) - 0.01 if gx > 0.5 else gz) for (gx, gy, gz) in T['guns']]
    for (gx, gy, gz) in T['guns']:
        if gx > 0.5:
            yl = at_span(full, gx)[2]
            for s in (1, -1):
                g = lathe(kind + '_gun', [(0.034, 0.3), (0.034, -0.06), (0.05, -0.07), (0.05, -0.1), (0.028, -0.12), (0.028, -0.36), (0.036, -0.37), (0.036, -0.44), (0.016, -0.44), (0.014, -0.3)], n=12, axis='Y'); move(g, (s * gx, yl, gz)); body.append(z(g, 'gun', '#232527', 40))
        elif kind == 'ejet':
            for s in (gx, -gx): g = cyl(kind + '_gun', 0.028, gy - 0.12, gy + 0.6, axis='Y', c=(s, 0, gz), n=10); body.append(z(g, 'gun', '#232527'))
        elif kind == 'raider': 
            for s in (gx, -gx): g = cyl(kind + '_gun', 0.024, gy - 0.3, gy + 0.3, axis='Y', c=(s, 0, gz - 0.06), n=10); body.append(z(g, 'gun', '#232527'))
    xp = W['x1'] - 0.7; sp = at_span(full, xp); body += [tube(kind + '_pitot', [(-xp, sp[2] + 0.12, sp[3] - 0.05), (-xp, sp[2] + 0.04, sp[3] - 0.17), (-xp, sp[2] - 0.34, sp[3] - 0.18)], 0.014, 'steel', '#8b9094', n=8)]
    ym = c1 + 0.42; zm = fb.at(ym)[0]; mh = 0.62; ft = fst[-4]
    body.append(z(cyl(kind + '_mast', 0.03, zm - 0.06, zm + mh, axis='Z', c=(0, ym, 0), n=10, r1=0.013), 'frame', S['top']))
    body.append(tube(kind + '_wire', [(0, ym, zm + mh - 0.02), (0, (ym + ft[2]) / 2, (zm + mh + ft[0]) / 2 - 0.05), (0, ft[2] + 0.05, ft[0])], 0.006, 'wire', '#26282a', n=4))
    zb1 = fb.at(F[-2][0])[1]
    if kind in CARRIER:
        yh = F[-2][0] - 0.75; hz = fb.at(yh)[1]; body += [tube(kind + '_hook', [(0, yh, hz - 0.02), (0, yh + 0.95, hz + (zb1 - hz) * 0.9 - 0.1)], 0.022, 'mark2', '#c9c4b4'), z(sweep(kind + '_hk', [(0, yh + 0.93, hz + (zb1 - hz) * 0.9 - 0.09), (0, yh + 1.02, hz + (zb1 - hz) * 0.9 - 0.12), (0, yh + 1.02, hz + (zb1 - hz) * 0.9 - 0.05)], dict(w=0.05, h=0.03, e=3), n=8), 'steel', '#5c6165')]
    if T.get('tailwheel'):
        yw = T['tailwheel']; zf = fb.at(yw)[1]; big = eng == 'twin'; Rw, zw = (0.3, zf - 0.42) if big else (0.17, F[-2][2] - 0.25)
        o = wheel(kind + '_tw', Rw, Rw * 0.52, 0, yw, zw, spokes=5); body.append(o)
        for s in (1, -1): body.append(z(box(kind + '_twf', (s * Rw * 0.36, yw - 0.02, zw + Rw * 0.55), (0.02, Rw * 0.4, Rw * 1.4), bev=0.006, seg=1), 'leg', '#a9b0b3'))
        body += [z(cyl(kind + '_twl', 0.035 if not big else 0.06, zw + Rw * 1.15, zf + 0.1, axis='Z', c=(0, yw - 0.02, 0), n=10), 'chrome', '#cfd4d6')]
    # ---- what they carry
    stores = []
    if T.get('torpedo'):
        tz_ = fb.at(0)[1] - 0.27; Z['torp'] = tz_
        tp = lathe(kind + '_torp', [(0.001, -2.42), (0.1, -2.4), (0.19, -2.3), (0.25, -2.1), (0.27, -1.8), (0.27, 1.4), (0.24, 1.75), (0.16, 2.05), (0.07, 2.22), (0.001, 2.24)], n=28, axis='Y'); move(tp, (0, 0.1, tz_)); body.append(z(tp, 'torp', '#5c6163', 60))
        for k in range(4): g = box(kind + '_tfin', (0, 2.0, 0.17), (0.014, 0.36, 0.2), bev=0.005, seg=1); rot(g, 45 + 90 * k, 'Y'); move(g, (0, 0.1, tz_)); body.append(z(g, 'torp', '#5c6163'))
        for s in (0, 90): g = box(kind + '_tpr', (0, 2.38, 0), (0.05, 0.02, 0.36), bev=0.005, seg=1); rot(g, s, 'Y'); move(g, (0, 0.1, tz_)); body.append(z(g, 'steel', '#8a7440'))
        for yy in (-0.9, 0.7):
            body.append(z(torus(kind + '_tband', 0.274, 0.012, c=(0, yy, tz_), axis='Y', n=28, m=5), 'steel', '#4a4f52'))
            for s in (1, -1): body.append(tube(kind + '_crutch', [(s * 0.23, yy, tz_ + 0.14), (s * 0.36, yy, tz_ + 0.42)], 0.02, 'steel', '#4a4f52', n=6))
    def bomb(name, x, y, zc, R=0.2, L=1.7):
        o = [z(lathe(name, [(0.001, -L * 0.5), (R * 0.32, -L * 0.485), (R * 0.72, -L * 0.42), (R * 0.96, -L * 0.3), (R, -L * 0.14), (R, L * 0.1), (R * 0.8, L * 0.26), (R * 0.42, L * 0.42), (R * 0.3, L * 0.5), (0.001, L * 0.5)], n=24, axis='Y'), 'bomb', '#4d5440', 60)]
        for k in range(4): g = box(name + '_f', (0, L * 0.42, R * 0.62), (0.012, L * 0.2, R * 0.8), bev=0.004, seg=1); rot(g, 45 + 90 * k, 'Y'); o.append(z(g, 'bomb', '#4d5440'))
        o.append(z(lathe(name + '_dr', [(R * 0.84, L * 0.38), (R * 0.88, L * 0.38), (R * 0.88, L * 0.5), (R * 0.84, L * 0.5)], n=20, axis='Y', closed=True), 'bomb', '#4d5440'))
        o.append(z(cyl(name + '_fz', R * 0.16, -L * 0.545, -L * 0.48, n=10), 'steel', '#9a8a54')); o = join(o, name); move(o, (x, y, zc)); return o
    if T.get('bomb'):
        bz = fb.at(-0.3)[1] - 0.29; b_ = bomb(kind + '_bomb', 0, -0.3, bz, 0.25, 2.05); body.append(b_)
        for s in (1, -1): body.append(tube(kind + '_fork', [(s * 0.27, -0.35, bz + 0.03), (s * 0.3, 0.5, bz + 0.2), (s * 0.24, 0.95, bz + 0.34)], 0.022, 'steel', '#5a5f62', n=8))
    if T.get('racks'):      # the player's fighter: a bomb and four rockets under each wing
        for s in (1, -1):
            xb = 1.92; q = at_span(full, xb); zb_ = q[3] - q[1] * 0.05; g = loft_y(kind + '_rack', [dict(y=q[2] + 0.35, zt=zb_ + 0.02, zb=zb_ - 0.12, w=0.03, e=2.4, x=s * xb), dict(y=q[2] + 0.55, zt=zb_ + 0.02, zb=zb_ - 0.16, w=0.1, e=2.8, x=s * xb), dict(y=q[2] + 1.2, zt=zb_ + 0.02, zb=zb_ - 0.16, w=0.1, e=2.8, x=s * xb), dict(y=q[2] + 1.45, zt=zb_ + 0.02, zb=zb_ - 0.08, w=0.03, e=2.4, x=s * xb)], n=12); body.append(z(g, 'pod', S['bot'], 50))
            b_ = bomb(kind + '_bomb' + ('0' if s > 0 else '1'), 0, 0, 0, 0.19, 1.62); stores.append((b_, (s * xb, q[2] + 0.82, zb_ - 0.36)))
            for i in range(4):
                xr_ = 3.42 + i * 0.36; q = at_span(full, xr_); zr = q[3] - q[1] * 0.052
                for yy in (0.32, 0.92):
                    g = box(kind + '_stub', (s * xr_, q[2] + yy, zr - 0.05), (0.018, 0.12, 0.12), bev=0.004, seg=1); z(g, 'pod', S['bot'])
                    if s > 0: wo = join([wo, g], kind + '_wingOut')
                    else: body.append(g)
                rk = [z(lathe(kind + '_rk', [(0.001, -0.92), (0.028, -0.86), (0.055, -0.72), (0.062, -0.6), (0.062, -0.42), (0.042, -0.4), (0.042, 0.72), (0.03, 0.74), (0.001, 0.72)], n=14, axis='Y'), 'bomb', '#5b6048', 50)]
                for k in range(4): g = box(kind + '_rkf', (0, 0.6, 0.085), (0.008, 0.22, 0.1), bev=0); rot(g, 45 + 90 * k, 'Y'); rk.append(z(g, 'steel', '#7a7f7a'))
                stores.append((join(rk, kind + '_rocket' + str(i * 2 + (0 if s > 0 else 1))), (s * xr_, q[2] + 0.5, zr - 0.15)))
    if T.get('brakes'):
        for s in (1, -1):
            q = at_span(full, 2.8)
            for zz in (0.0, 0.09, 0.18, 0.27):
                br = box(kind + '_brake', (0, 0, 0), (2.0, 0.014, 0.06), bev=0.004, seg=1); rot(br, W['di'] * -s, 'Y'); move(br, (s * 2.8, q[2] + q[1] * 0.66, q[3] + 0.17 + zz)); body.append(z(br, 'red', '#74402f'))
            for xx in (1.9, 2.5, 3.1, 3.7): q2 = at_span(full, xx); body.append(z(box(kind + '_bkp', (s * xx, q2[2] + q2[1] * 0.66 + 0.02, q2[3] + 0.28), (0.02, 0.02, 0.42), bev=0), 'steel', '#5a5f62'))
    # ---- bomb bay: a dark bay cut into the belly and two doors that close over it
    bays = []
    if T.get('bay'):
        b0, b1, hw, zb_ = T['bay']; dv = []; n_ = 14
        c = box(kind + '_bayc', (0, (b0 + b1) / 2, zb_ + 0.1), (hw * 2, b1 - b0, 0.9), bev=0.02); z(c, 'inner', '#2a2f26')
        fu = next(o for o in body if o.name.startswith(kind + '_fus')); m = fu.modifiers.new('bool', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
        if hasattr(m, 'material_mode'): m.material_mode = 'TRANSFER'
        lib.apply_mods(fu); bpy.data.objects.remove(c); smooth_by_angle(fu, 40)
        for i in range(4):
            g = lathe(kind + '_bayb', [(0.001, -0.62), (0.1, -0.52), (0.15, -0.3), (0.15, 0.15), (0.06, 0.55), (0.001, 0.56)], n=14, axis='Y'); move(g, ((0.2 if i % 2 else -0.2), b0 + 0.8 + (i // 2) * 1.5, zb_ + 0.24)); body.append(z(g, 'bomb', '#4d5440', 50))
        for s, nm in ((1, '_bayL'), (-1, '_bayR')):
            vs, fc = [], []
            for i in range(n_ + 1):
                yy = b0 + (b1 - b0) * i / n_; zt, zb, w, e = fb.at(yy); cc = (zt + zb) / 2
                for j in range(7): x = hw * j / 6; zz = cc - (cc - zb) * (1 - min(0.999, abs(x) / (w / 2)) ** e) ** (1 / e); vs.append((s * x, yy, zz - 0.004))
            for i in range(n_):
                for j in range(6): a_ = i * 7 + j; fc.append([a_, a_ + 1, a_ + 8, a_ + 7])
            d = mesh_obj(kind + nm, vs, fc); lib.fix_normals(d); lib.solidify(d, 0.03); z(d, 'bay', S['bot'], 40); bays.append((d, (s * hw, (b0 + b1) / 2, vs[6][2])))
    # ---- landing gear
    gears = []
    if T.get('gear'):
        gx, gy, gtop, gw = T['gear']; big = eng == 'twin'
        for s in (1, -1):
            zt_ = gtop if T.get('heavy') else (wz(gx) if not big else -0.4)
            g = gear_leg(kind + ('_gearL' if s > 0 else '_gearR'), s * gx, gy, zt_, gw, 0.38 if not big else 0.6, 0.17 if not big else 0.3, 0.62 if not big else 1.1, S['bot']); gears.append((g, (s * gx, gy, gtop)))
    if T.get('spats'):
        gx, gy, gtop, gw = T['spats']
        for s in (1, -1):
            leg = sweep(kind + '_spatleg', [(s * gx, gy + 0.05, W['z'] + 0.2), (s * gx, gy + 0.02, W['z'] - 0.35), (s * gx, gy + 0.02, gw + 0.25)], [dict(w=0.2, h=0.8, e=2.2), dict(w=0.17, h=0.52, e=2.2), dict(w=0.2, h=0.55, e=2.2)], n=20, up=Vector((0, 1, 0)))
            for v in leg.data.vertices: pass
            sp_ = Body([(gy - 0.72, gw + 0.12, gw - 0.06, 0.1, 2), (gy - 0.5, gw + 0.34, gw - 0.26, 0.28, 2.2), (gy - 0.1, gw + 0.42, gw - 0.3, 0.34, 2.4), (gy + 0.35, gw + 0.38, gw - 0.24, 0.32, 2.3), (gy + 0.8, gw + 0.22, gw - 0.04, 0.16, 2.1), (gy + 1.02, gw + 0.12, gw + 0.04, 0.05, 2)]).mesh(kind + '_spat', n=24, step=0.12, tail=0.05); move(sp_, (s * gx, 0, 0))
            body += [z(leg, 'pod', S['bot'], 50), z(sp_, 'pod', S['bot']), wheel(kind + '_spw', 0.37, 0.16, s * gx, gy, gw - 0.06)]
    if T.get('nosewheel'):      # a jet sits level on a nose leg (`<kind>_gearN`: it folds back about the game's X)
        ny = T['nosewheel']; nt = -0.45; zw = T['gear'][3] + 0.1; q = []
        q.append(z(cyl(kind + '_nstrut', 0.055, zw + 0.55, nt, axis='Z', c=(0, ny, 0), n=14), 'leg', '#a9b0b3')); q.append(z(cyl(kind + '_noleo', 0.036, zw + 0.3, zw + 0.6, axis='Z', c=(0, ny, 0), n=12), 'chrome', '#cfd4d6'))
        for s in (1, -1): q.append(z(box(kind + '_nfork', (s * 0.095, ny, zw + 0.15), (0.022, 0.07, 0.36), bev=0.008, seg=1), 'leg', '#a9b0b3')); d_ = box(kind + '_ndoor', (s * 0.2, ny + 0.1, nt - 0.16), (0.02, 0.72, 0.36), bev=0.008, seg=1); q.append(z(d_, 'door', S['bot']))
        q.append(z(box(kind + '_nbr', (0, ny, zw + 0.31), (0.21, 0.08, 0.06), bev=0.012), 'leg', '#a9b0b3')); q.append(z(cyl(kind + '_nax', 0.02, -0.11, 0.11, axis='X', c=(0, ny, zw), n=8), 'steel', '#7f8589'))
        q.append(tube(kind + '_nstay', [(0, ny + 0.02, zw + 0.75), (0, ny + 0.52, nt + 0.02)], 0.024, 'leg', '#a9b0b3')); q.append(wheel(kind + '_nwheel', 0.27, 0.14, 0, ny, zw, spokes=5)); lp = z(lathe(kind + '_taxi', [(0.001, 0.05), (0.05, 0.03), (0.06, -0.02), (0.056, -0.025), (0.001, -0.02)], n=14, axis='Y'), 'lens', '#aeb9bd'); move(lp, (0, ny - 0.09, zw + 0.62)); q.append(lp)
        gears.append((join(q, kind + '_gearN'), (0, ny, nt)))
    # ---- assemble
    if __import__('os').environ.get('PARTS'):      # what each kind of part costs
        q = {}
        for g in body: k = g.name.split('.')[0]; q[k] = q.get(k, 0) + lib.tris(g)
        print(sorted(q.items(), key=lambda a: -a[1])[:22])
    bodyo = join(body, kind + '_body'); attach(bodyo, root); glass = join(glassy, kind + '_glass'); attach(glass, root, kind + '_glass')
    if hood is not None:   # slides back along -Z in the game (aft): the pivot sits at the hood's front frame
        hood = join(hood, kind + '_canopy'); pivot(hood, (0, hy, cz), root); hood.name = kind + '_canopy'; hood.data.name = hood.name
    pivot(wo, (mid[0], mid[2] + mid[1] * 0.4, mid[3]), root); wo.name = kind + '_wingOut'; wo.data.name = wo.name
    for (d, p) in bays: pivot(d, p, root)      # hinged on their outer edges, they swing down and out about the game's Z
    for (o, p) in stores: o.location = p; o.parent = root      # built at the origin already
    for (pm, p) in props:
        pv = empty(pm.name.replace('_mesh', ''), p, root); pm.parent = pv; pm.location = (0, 0, 0)
    for (g, p) in gears: pivot(g, p, root)
    i = 0      # muzzles and the eye
    for (gx, gy, gz) in T['guns']:
        for s in ((1, -1) if gx > 0.5 else (1,)):
            empty(kind + ('_gunL' if s > 0 else '_gunR') + str(i), (s * gx, gy - 0.35, gz), root); i += 1
    empty(kind + '_cockpitEye', (0, (c0 + c1) / 2 if not T.get('hero') else c0 + 0.98, cz + ch - 0.2), root)
    bpy.context.view_layer.update()
    parts = dict(body=bodyo, glass=glass, hero=hero, wing=wo, hood=hood, bays=[d for d, _ in bays], stores=[o for o, _ in stores], props=[pm for pm, _ in props], gears=[g for g, _ in gears])
    recolour(T, S, [o for o in [bodyo, wo, hood] + hero + parts['bays'] + parts['stores'] + parts['props'] + parts['gears'] if o])
    return root, parts

PAINT = ('fus', 'wing', 'tail', 'fin', 'cowl', 'nac', 'pod', 'tank', 'door', 'bay', 'frame', 'spin', 'ring', 'vest', 'cloth', 'skin', 'mark', 'mark2', 'red', 'leg', 'bomb', 'torp')
def plain(o):
    """Turn zones into the game's own material names (paint, dark, canopy) on a model that carries no textures."""
    me = o.data; want = []
    for s in o.material_slots:
        n = s.material.name.split('.')[0].replace('z_', ''); want.append('canopy' if n in ('glass', 'canopy') else 'paint' if n in PAINT else 'dark')
    names = sorted(set(want)); idx = [0] * len(me.polygons); me.polygons.foreach_get('material_index', idx)
    me.materials.clear()
    for n in names: me.materials.append(lib.mat(n))
    me.polygons.foreach_set('material_index', [names.index(want[i]) for i in idx]); me.update()

def lod(kind, root, objs, ratio):
    """A reduced copy of the whole aircraft as one mesh, for distance (copies keep their parents, so join places them)."""
    cps = [dup(o, o.name + '_l') for o in objs if o is not None]
    m = join(cps, kind + '_lod1'); plain(m); decimate(m, ratio); m.data.validate()
    mw = m.matrix_world.copy(); m.parent = root; m.matrix_world = mw
    return m

def glaze(o):
    """After a bake: the panes keep a material of their own (`canopy`), everything else already wears the baked set."""
    me = o.data
    for i, s in enumerate(o.material_slots):
        if s.material and s.material.name.split('.')[0] in ('z_glass', 'z_canopy'): me.materials[i] = lib.mat('canopy')

def island_scale(kind):
    """Texture space by place: the crew, the engine and the cockpit are small and dark, so they need less of the sheet."""
    def f(c, n): return 1.0
    return f
