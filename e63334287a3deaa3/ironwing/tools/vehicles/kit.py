# A light mesh maker for the ships and the island buildings, which are made of hundreds of small fittings: every shape is
# written straight into one list of faces and becomes a single Blender mesh at the end (one Blender object per bolt, as
# the aircraft do it, would take minutes). Frame as lib.py: forward -Y, up +Z, starboard -X, metres.
#   k = Kit(); k.box((0, 0, 1), (2, 2, 2), 'house', '#9aa2a9'); ob = k.mesh('name')
# Each face carries a zone (its Blender material is z_<zone>: the painters in shippaint.py go by it), a colour and whether
# the far copy keeps it. `with k.at(x, y, z, rz=90):` moves everything made inside. Railings, ladders and gratings are flat
# strips with a picture of wires (the game's `rail` material): k.strips, made into their own mesh by k.rails(name).
import math, random
from contextlib import contextmanager
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
import lib

ROWS = {'rail': 0, 'lattice': 1, 'ladder': 2, 'net': 3}     # rows of the rail picture, bottom to top (art.js railTex)

def rrect(w, l, fr=0.0, rr=0.0, n=4, x=0.0, y=0.0):
    """A deckhouse seen from above: w across, l long, its front (-Y) corners rounded by fr and its rear ones by rr."""
    out = []
    def corner(cx, cy, r, a0):
        if r <= 0.01: out.append((cx, cy)); return
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    corner(x + w / 2 - rr, y + l / 2 - rr, rr, 0); corner(x - w / 2 + rr, y + l / 2 - rr, rr, 90)
    corner(x - w / 2 + fr, y - l / 2 + fr, fr, 180); corner(x + w / 2 - fr, y - l / 2 + fr, fr, 270)
    return out

def grow(plan, d):
    """The outline moved outwards by d (convex outlines)."""
    n = len(plan); out = []
    for i in range(n):
        a, b, c = Vector(plan[i - 1]), Vector(plan[i]), Vector(plan[(i + 1) % n])
        e0, e1 = (b - a), (c - b)
        if e0.length < 1e-6: e0 = e1
        if e1.length < 1e-6: e1 = e0
        e0.normalize(); e1.normalize(); n0, n1 = Vector((e0.y, -e0.x)), Vector((e1.y, -e1.x))
        m = n0 + n1; m = m / max(0.35, m.dot(n0)) if m.length > 1e-6 else n0
        out.append((b.x + m.x * d, b.y + m.y * d))
    return out

class Kit:
    def __init__(k, seed=1):
        k.V, k.F, k.Z, k.C, k.far = [], [], [], [], []
        k.strips = []; k.M = Matrix.Identity(4); k.keep = False; k.rnd = random.Random(seed)

    # ---------------------------------------------------------------- placing
    @contextmanager
    def at(k, x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1):
        old = k.M
        k.M = old @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ (Matrix.Scale(s, 4) if not isinstance(s, tuple) else Matrix.Diagonal((*s, 1)))
        yield k
        k.M = old

    @contextmanager
    def big(k, on=True):
        """Shapes made inside are kept in the far copy too."""
        old, k.keep = k.keep, on
        yield k
        k.keep = old

    def put(k, verts, faces, zone, col, cols=None, zones=None):
        o = len(k.V); flip = k.M.to_3x3().determinant() < 0
        k.V.extend((k.M @ Vector(v)).to_tuple() for v in verts)
        for i, f in enumerate(faces):
            g = [o + j for j in f]; k.F.append(g[::-1] if flip else g)
            k.Z.append(zones[i] if zones else zone); k.C.append(cols[i] if cols else col); k.far.append(k.keep)

    # ---------------------------------------------------------------- solids (all closed, wound outwards)
    def box(k, c, s, zone='house', col='#9aa2a9', top=None):
        x, y, z = c; a, b, d = s[0] / 2, s[1] / 2, s[2] / 2
        v = [(x - a, y - b, z - d), (x + a, y - b, z - d), (x + a, y + b, z - d), (x - a, y + b, z - d), (x - a, y - b, z + d), (x + a, y - b, z + d), (x + a, y + b, z + d), (x - a, y + b, z + d)]
        f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        k.put(v, f, zone, col, *(([col, top[1]] + [col] * 4, [zone, top[0]] + [zone] * 4) if top else ()))

    def prism(k, plan, z0, z1, zone='house', col='#9aa2a9', top=None, plan1=None, bottom=True):
        """An outline (anticlockwise, seen from above) pulled up from z0 to z1, ending as plan1 if that is given."""
        n = len(plan); P1 = plan1 or plan
        v = [(x, y, z0) for x, y in plan] + [(x, y, z1) for x, y in P1]
        f = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]; zs = [zone] * n; cs = [col] * n
        f.append([n + i for i in range(n)]); zs.append(top[0] if top else zone); cs.append(top[1] if top else col)
        if bottom: f.append(list(range(n))[::-1]); zs.append(zone); cs.append(col)
        k.put(v, f, zone, col, cs, zs)

    def lathe(k, prof, n=12, zone='house', col='#9aa2a9', sx=1.0, sy=1.0, phase=0.0, cap0=True, cap1=True, closed=False, cols=None, zones=None):
        """A (radius, height) profile turned about the local Z axis; give it from the bottom up along the outside."""
        m = len(prof); v = []; f = []; cs = []; zs = []
        for i in range(n):
            a = 2 * math.pi * i / n + phase
            for r, z in prof: v.append((math.cos(a) * r * sx, math.sin(a) * r * sy, z))
        for i in range(n):
            j = (i + 1) % n
            for q in range(m if closed else m - 1):
                p = (q + 1) % m; f.append([i * m + q, j * m + q, j * m + p, i * m + p]); cs.append(cols[q] if cols else col); zs.append(zones[q] if zones else zone)
        if not closed and cap0 and prof[0][0] > 1e-4: f.append([i * m for i in range(n)][::-1]); cs.append(cols[0] if cols else col); zs.append(zones[0] if zones else zone)
        if not closed and cap1 and prof[-1][0] > 1e-4: f.append([i * m + m - 1 for i in range(n)]); cs.append(cols[-1] if cols else col); zs.append(zones[-1] if zones else zone)
        k.put(v, f, zone, col, cs, zs)

    def cyl(k, a, b, r, r1=None, n=8, zone='dark', col='#3d4247', cap0=True, cap1=True):
        a, b = Vector(a), Vector(b); d = b - a; r1 = r if r1 is None else r1
        q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); old = k.M; k.M = old @ Matrix.Translation(a) @ q
        k.lathe([(r, 0), (r1, d.length)], n, zone, col, cap0=cap0, cap1=cap1); k.M = old

    def tube(k, path, r, n=5, zone='dark', col='#3d4247', closed=False):
        P = [Vector(p) for p in path]; m = len(P); v = []; f = []
        for i, p in enumerate(P):
            t = ((P[(i + 1) % m] - P[i - 1]) if closed else (P[min(i + 1, m - 1)] - P[max(i - 1, 0)])).normalized()
            up = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0)); s = up.cross(t).normalized(); u = t.cross(s)
            for j in range(n):
                a = 2 * math.pi * j / n; v.append(p + s * math.cos(a) * r + u * math.sin(a) * r)
        for i in range(m if closed else m - 1):
            for j in range(n): f.append([i * n + j, i * n + (j + 1) % n, (i + 1) % m * n + (j + 1) % n, (i + 1) % m * n + j])
        if not closed: f.append(list(range(n))[::-1]); f.append([(m - 1) * n + j for j in range(n)])
        k.put(v, f, zone, col)

    def ball(k, c, r, n=8, m=5, zone='house', col='#9aa2a9', s=(1, 1, 1)):
        with k.at(*c, s=s): k.lathe([(max(1e-5, r * math.sin(math.pi * i / m)), -r * math.cos(math.pi * i / m)) for i in range(m + 1)], n, zone, col, cap0=False, cap1=False)

    def ring(k, r, w, z0, z1, n=14, zone='house', col='#9aa2a9', sx=1.0, sy=1.0, inner=None):
        """A splinter shield: a round wall of thickness w."""
        k.lathe([(r - w, z0), (r, z0), (r, z1), (r - w, z1)], n, zone, col, sx, sy, closed=True, cols=[col, col, col, inner or col])

    # ---------------------------------------------------------------- wires: railings, ladders, gratings
    def strip(k, path, h, row='rail', per=2.0, closed=False, up=(0, 0, 1)):
        """A strip of the rail picture standing on a path, h tall, one repeat every `per` metres."""
        P = [k.M @ Vector(p) for p in path]; U = (k.M.to_3x3() @ Vector(up)).normalized() * h
        if closed: P.append(P[0])
        u = 0.0
        for a, b in zip(P, P[1:]):
            l = (b - a).length
            if l < 1e-4: continue
            k.strips.append(([a, b, b + U, a + U], [u, u + l / per], ROWS[row])); u += l / per

    def panel(k, a, b, c, d, row='lattice', per=1.0):
        P = [k.M @ Vector(p) for p in (a, b, c, d)]
        k.strips.append((P, [0, max(1, round((P[1] - P[0]).length / per))], ROWS[row]))

    def net(k, a, b, c, d, cell=1.1):
        """A camouflage net between four corners (a-b its lower edge), in rows so that the mesh stays square; the game's `net` material."""
        A, B, C, D = [k.M @ Vector(p) for p in (a, b, c, d)]; n = max(1, round(max((D - A).length, (C - B).length) / cell)); u = max(1, round((B - A).length / cell / 4))
        for i in range(n): f, g = i / n, (i + 1) / n; k.strips.append(([A.lerp(D, f), B.lerp(C, f), B.lerp(C, g), A.lerp(D, g)], [0, u], ROWS['net'], 'net'))

    def rails(k, name):
        V, F, UV, M = [], [], [], []
        for (q, (u0, u1), row, *mt) in k.strips:
            M.append(mt[0] if mt else 'rail')
            o = len(V); V += [p.to_tuple() for p in q]; F.append([o, o + 1, o + 2, o + 3]); v0, v1 = row / 4 + 0.012, (row + 1) / 4 - 0.012
            UV += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [c for q in UV for c in q])
        ms = sorted(set(M)); [me.materials.append(lib.mat(m)) for m in ms]; me.polygons.foreach_set('material_index', [ms.index(m) for m in M]); me.update(); return lib.link(bpy.data.objects.new(name, me))

    # ---------------------------------------------------------------- into Blender
    def mesh(k, name, far=False, smooth=33):
        pick = [i for i in range(len(k.F)) if k.far[i] or not far]
        used = {}; V = []; F = []
        for i in pick:
            g = []
            for j in k.F[i]:
                if j not in used: used[j] = len(V); V.append(k.V[j])
                g.append(used[j])
            F.append(g)
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F)
        zs = sorted(set(k.Z[i] for i in pick))
        for z in zs: me.materials.append(lib.mat('z_' + z))
        me.polygons.foreach_set('material_index', [zs.index(k.Z[i]) for i in pick]); me.polygons.foreach_set('use_smooth', [True] * len(F))
        lut = {}; cols = np.ones((len(me.loops), 4), np.float32); o = 0
        for i, g in zip(pick, F):
            c = k.C[i]
            if c not in lut: lut[c] = lib.lin(c)
            cols[o:o + len(g), :3] = lut[c]; o += len(g)
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', cols.ravel()); me.color_attributes.active_color = a
        me.validate(); me.update(); ob = lib.link(bpy.data.objects.new(name, me))
        lib.smooth_by_angle(ob, smooth); return ob
