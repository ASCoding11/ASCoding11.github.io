"""What stands in the shop windows: 52 pictures, all modelled here in code and rendered with Blender (Cycles). No outside models, pictures or brands.

  python -I tools/shops/windows.py <work>/win [numbers ...]      one 1024 x 512 PNG each, see-through where nothing stands (about 10 s each)
  python -I tools/shops/windows.py <work>/win pack assets/tex    windows.webp and windows.low.webp: 4 across, see-through where nothing stands

A picture is 3 m wide and 1.5 m high, seen straight on from the street and a little from above; the numbers are the `display` of KINDS in js/city/shopfront.js.
x runs from 0 to 3, y goes back from the glass (0) into the shop, z is up. Needs bpy, numpy, pillow.
"""
import math, os, random, sys

R = random.Random(1); pi = math.pi
def col(h): h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
GAY = ['#c8202a', '#e8a01c', '#1c6fc0', '#2a9a4a', '#e8e4da', '#7a3a9a', '#e05a1c', '#18233c', '#e8c838', '#d85a8a', '#2ab0b0', '#7a4a28']
CLOTH = ['#1c2438', '#8a1f28', '#d8d2c4', '#22201f', '#3a5a86', '#a86a34', '#3a4a34', '#b8a88a', '#5a5a60', '#c84a30', '#e8e2d6', '#54304a']
WOOD, STEEL, DARK, WHITE, GOLD = '#8a5a34', '#b8bcc0', '#1c1c1e', '#eceae4', '#c89a3c'

def scene():
    global bpy, mathutils, MATS
    import bpy, mathutils
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS = {}; s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = 40; c.use_denoising = True; c.max_bounces = 5; c.caustics_reflective = c.caustics_refractive = False
    s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = 1024, 512; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.82, 0.95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    a = math.radians(9); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 3.0; o = bpy.data.objects.new('c', cam); o.location = (1.5, 0.3 - 8 * math.cos(a), 0.75 + 8 * math.sin(a)); o.rotation_euler = (pi / 2 - a, 0, 0); s.collection.objects.link(o); s.camera = o
    for x, y, z, e, sz, cl in [(0.7, -1.4, 2.6, 55, 1.2, (1, 0.93, 0.82)), (2.4, -1.0, 2.7, 45, 0.8, (1, 0.90, 0.76)), (1.5, 1.1, 2.4, 22, 1.5, (1, 0.95, 0.88))]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = sz; l.color = cl; q = bpy.data.objects.new('l', l); q.location = (x, y, z); q.rotation_euler = (mathutils.Vector((1.5, 0.3, 0.5)) - q.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(q)
def mat(c, rough=0.5, metal=0.0, em=0.0, glass=0.0):
    c = c if isinstance(c, str) else '#%02x%02x%02x' % tuple(int(v) for v in c); k = (c, rough, metal, em, glass)
    if k not in MATS:
        m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col(c), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if em: b.inputs['Emission Color'].default_value = (*col(c), 1); b.inputs['Emission Strength'].default_value = em
        if glass: b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Alpha'].default_value = 1 - glass
        MATS[k] = m
    return MATS[k]
def mesh(V, F, m, smooth=False, bevel=0):
    d = bpy.data.meshes.new('o'); d.from_pydata(V, [], F); d.validate(); o = bpy.data.objects.new('o', d); d.materials.append(m); bpy.context.scene.collection.objects.link(o)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); d.update()
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o
def box(x, y, z, w, d, h, c, rough=0.5, metal=0, em=0, bev=0.004, yaw=0, tilt=0):   # by its foot's middle
    V = [(sx * w / 2, sy * d / 2, sz * h) for sz in (0, 1) for sy in (-1, 1) for sx in (-1, 1)]; o = mesh(V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], mat(c, rough, metal, em), bevel=min(bev, w * 0.2, d * 0.2, h * 0.2)); o.location = (x, y, z); o.rotation_euler = (tilt, 0, yaw); return o
def lathe(x, y, z, p, c, rough=0.4, metal=0, em=0, glass=0, n=28, sx=1, sy=1, yaw=0, tilt=(0, 0)):   # p: [(radius, height) ...]
    V = [(r * math.cos(i / n * 2 * pi) * sx, r * math.sin(i / n * 2 * pi) * sy, h) for r, h in p for i in range(n)]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(p) - 1) for i in range(n)]
    F += [tuple(range(n))[::-1], tuple((len(p) - 1) * n + i for i in range(n))]; o = mesh(V, F, mat(c, rough, metal, em, glass), True); o.location = (x, y, z); o.rotation_euler = (tilt[0], tilt[1], yaw)
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = 0.7; return o
def ball(x, y, z, r, c, rough=0.4, s=(1, 1, 1), n=18, metal=0, rot=(0, 0, 0), em=0):
    p = [(max(1e-4, r * math.sin(i / 10 * pi)), -r * math.cos(i / 10 * pi)) for i in range(11)]; o = lathe(x, y, z, p, c, rough, metal, em, n=n); o.modifiers.clear(); o.scale = s; o.rotation_euler = rot; return o
def tube(P, r, c, rough=0.4, metal=0, em=0, cyc=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True; s = cu.splines.new('NURBS' if len(P) > 2 else 'POLY'); s.points.add(len(P) - 1); s.use_endpoint_u = True; s.order_u = 3; s.use_cyclic_u = cyc
    for q, p in zip(s.points, P): q.co = (*p, 1)
    o = bpy.data.objects.new('t', cu); cu.materials.append(mat(c, rough, metal, em)); bpy.context.scene.collection.objects.link(o); return o
def text(s, x, y, z, h, c, em=0, tilt=0):   # its middle; stands facing the street
    t = bpy.data.curves.new('x', 'FONT'); t.body = s; t.size = h * 1.35; t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.extrude = 0.002; t.offset = 0.004 * h / 0.1; o = bpy.data.objects.new('x', t); t.materials.append(mat(c, 0.6, 0, em)); o.location = (x, y, z); o.rotation_euler = (pi / 2 - tilt, 0, 0); bpy.context.scene.collection.objects.link(o); return o
def poster(x, y, z, w, h, c, lines=(), ink=WHITE, em=0):   # by its foot; lines: [(words, how high, colour?)]
    box(x, y, z, w, 0.008, h, c, 0.6, em=em, bev=0); n = len(lines)
    for i, l in enumerate(lines): text(l[0], x, y - 0.008, z + h * (1 - (i + 0.7) / (n + 0.4)), l[1], l[2] if len(l) > 2 else ink, em)
def shelf(z, y=0.35, d=0.4, c=WHITE, x0=0.02, x1=2.98, t=0.02, posts=True, rough=0.4, metal=0):
    box((x0 + x1) / 2, y, z - t, x1 - x0, d, t, c, rough, metal)
def step(z, y, d, c, rough=0.6): box(1.5, y, 0, 2.96, d, z, c, rough)
def rr(a, b): return a + (b - a) * R.random()
def bottle(x, y, z, h, c, label=WHITE, cap=GOLD, fat=1.0, glass=0):
    r = h * 0.125 * fat; lathe(x, y, z, [(r * 0.9, 0), (r, 0.01), (r, h * 0.58), (r * 0.36, h * 0.74), (r * 0.36, h * 0.93)], c, 0.12, glass=glass, n=18); lathe(x, y, z + h * 0.92, [(r * 0.42, 0), (r * 0.42, h * 0.08)], cap, 0.3, 0.4, n=14)
    if label: lathe(x, y, z + h * 0.16, [(r * 1.02, 0), (r * 1.02, h * 0.28)], label, 0.7, n=18)
def plant(x, y, z, h, pot='#c8c2b6', leaf='#2f6a34', n=16):
    lathe(x, y, z, [(h * 0.13, 0), (h * 0.18, h * 0.26), (h * 0.15, h * 0.26)], pot, 0.6)
    for i in range(n):
        a = rr(0, 2 * pi); r = rr(0.12, 0.36) * h; k = rr(0.5, 1.0) * h; g = [int(leaf[j:j + 2], 16) * rr(0.7, 1.35) for j in (1, 3, 5)]; g = [min(255, v) for v in g]
        o = ball(x + math.cos(a) * r, y + math.sin(a) * r * 0.6, z + k, h * 0.16, g, 0.5, (0.42, 0.1, 1.0), 10, rot=(rr(-0.5, 0.5), math.cos(a) * 0.9, a)); tube([(x, y, z + h * 0.24), (x + math.cos(a) * r * 0.4, y, z + k * 0.7), (x + math.cos(a) * r, y + math.sin(a) * r * 0.6, z + k)], 0.004, '#3c5a2a')
def flower(x, y, z, r, c, n=7):
    for i in range(n): a = i / n * 2 * pi; ball(x + math.cos(a) * r * 0.55, y - r * 0.1, z + math.sin(a) * r * 0.55, r * 0.5, c, 0.6, (1, 0.5, 1), 8)
    ball(x, y - r * 0.35, z, r * 0.32, '#e8c040', 0.7, n=8)
def body(x, y, z, H, skin='#e6ddd0', head=True, stand=True, arm=0.0):   # a shop dummy, H to the crown
    k = H / 1.78; e = lambda *p: lathe(x, y, z, [(r * k, h * k) for r, h in p], skin, 0.35, sy=0.62)
    e((0.05, 0.86), (0.17, 0.90), (0.175, 0.98), (0.125, 1.12), (0.155, 1.30), (0.175, 1.40), (0.12, 1.475), (0.055, 1.50), (0.05, 1.58))
    for s in (-1, 1): tube([(x + s * 0.085 * k, y, z + 0.92 * k), (x + s * 0.09 * k, y, z + 0.5 * k), (x + s * 0.095 * k, y, z + 0.06 * k)], 0.06 * k, skin); tube([(x + s * 0.17 * k, y, z + 1.42 * k), (x + s * (0.235 + arm) * k, y - 0.02, z + 1.15 * k), (x + s * (0.22 + arm * 0.4) * k, y - 0.09, z + 0.88 * k)], 0.036 * k, skin); ball(x + s * 0.095 * k, y - 0.05, z + 0.035 * k, 0.05 * k, skin, s=(0.8, 2.0, 0.7))
    if head: ball(x, y, z + 1.68 * k, 0.1 * k, skin, 0.35, (0.78, 0.92, 1.12))
    if stand: lathe(x, y, z - 0.012, [(0.17, 0), (0.17, 0.012)], STEEL, 0.2, 1)
def dressed(x, y, z, H, kind, c, c2, head=True, arm=0.0):
    k = H / 1.78; body(x, y, z, H, R.choice(['#e6ddd0', '#c8b8a2', '#f2f0ea', '#4a4038']), head, True, arm); g = lambda cc, *p, ro=0.85: lathe(x, y, z, [(r * k, h * k) for r, h in p], cc, ro, sy=0.68, n=36)
    def sleeves(cc, to=0.9, r=0.056):
        for s in (-1, 1): ball(x + s * 0.150 * k, y, z + 1.415 * k, r * 1.12 * k, cc, 0.85); tube([(x + s * 0.155 * k, y, z + 1.43 * k), (x + s * (0.235 + arm) * k, y - 0.02, z + 1.15 * k)] + ([(x + s * (0.222 + arm * 0.4) * k, y - 0.085, z + to * k)] if to < 1.1 else []), r * k, cc, 0.85)
    def legs(cc, r=0.082):
        for s in (-1, 1): tube([(x + s * 0.085 * k, y, z + 0.98 * k), (x + s * 0.095 * k, y, z + 0.5 * k), (x + s * 0.1 * k, y, z + 0.08 * k)], r * k, cc, 0.9)
    if kind == 'dress': g(c, (0.27, 0.42), (0.262, 0.44), (0.20, 0.86), (0.186, 0.98), (0.142, 1.12), (0.166, 1.30), (0.16, 1.40), (0.10, 1.45)); g(c2, (0.139, 1.09), (0.139, 1.13))
    elif kind == 'gown': g(c, (0.40, 0.03), (0.30, 0.42), (0.19, 0.88), (0.13, 1.12), (0.165, 1.30), (0.168, 1.36))
    elif kind == 'coat': legs(c2, 0.07); g(c, (0.235, 0.52), (0.225, 0.54), (0.19, 0.98), (0.165, 1.14), (0.19, 1.34), (0.175, 1.43), (0.09, 1.50)); sleeves(c, 0.92, 0.064); box(x, y - 0.142 * k, z + 0.62 * k, 0.012, 0.012, 0.72 * k, DARK); [ball(x + 0.03, y - 0.15 * k, z + (0.8 + i * 0.13) * k, 0.012, DARK) for i in range(4)]
    elif kind == 'suit': legs(c, 0.076); g(c, (0.2, 0.80), (0.192, 0.98), (0.165, 1.14), (0.192, 1.34), (0.18, 1.43), (0.08, 1.50)); sleeves(c, 0.9, 0.06); mesh([(x - 0.055 * k, y - 0.142 * k, z + 1.47 * k), (x + 0.055 * k, y - 0.142 * k, z + 1.47 * k), (x, y - 0.150 * k, z + 1.12 * k)], [(0, 1, 2)], mat(WHITE, 0.8)); mesh([(x - 0.014 * k, y - 0.15 * k, z + 1.46 * k), (x + 0.014 * k, y - 0.15 * k, z + 1.46 * k), (x + 0.02 * k, y - 0.158 * k, z + 1.2 * k), (x, y - 0.158 * k, z + 1.14 * k), (x - 0.02 * k, y - 0.158 * k, z + 1.2 * k)], [(0, 1, 2, 3, 4)], mat(c2, 0.6))
    else: legs(c2); g(c, (0.188, 0.84), (0.185, 0.98), (0.168, 1.14), (0.186, 1.34), (0.17, 1.42), (0.085, 1.475)); sleeves(c, 0.92 if kind == 'top' else 1.2, 0.06)
def shoe(x, y, z, c, sole=WHITE, heel=False, yaw=0.0, s=1.0):
    a = math.cos(yaw); b = math.sin(yaw); P = lambda u, h: (x + u * a * s, y + u * b * s, z + h * s)
    if heel: ball(*P(0.05, 0.03), 0.045 * s, c, 0.2, (1.6, 0.75, 0.62), rot=(0, 0.1, yaw)); ball(*P(-0.075, 0.085), 0.04 * s, c, 0.2, (1.15, 0.8, 1.0), rot=(0, 0.7, yaw)); tube([P(0.02, 0.03), P(-0.05, 0.068)], 0.022 * s, c, 0.2); tube([P(-0.1, 0.07), P(-0.105, 0.0)], 0.008 * s, c, 0.2); return
    Q = [(-0.145, 0.026, 0.070), (-0.135, 0.036, 0.098), (-0.10, 0.041, 0.108), (-0.05, 0.040, 0.098), (0.0, 0.041, 0.088), (0.04, 0.046, 0.070), (0.08, 0.050, 0.055), (0.12, 0.046, 0.047), (0.145, 0.034, 0.038), (0.155, 0.016, 0.026)]; n = 13; V = []   # sections from heel to toe: where, half width, height
    for u, w, h in Q: V += [P(u, 0)[:0] + (x + (u * a - w * math.cos(t) * b) * s, y + (u * b + w * math.cos(t) * a) * s, z + (0.02 + (h - 0.02) * math.sin(t) ** 0.7) * s) for t in [i / (n - 1) * pi for i in range(n)]]
    mesh(V, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(Q) - 1) for i in range(n - 1)] + [tuple(range(n)), tuple(range(len(V) - n, len(V)))], mat(c, 0.5), True)
    lathe(x, y, z, [(0.045 * s, 0), (0.047 * s, 0.024 * s)], sole, 0.6, sx=3.35, yaw=yaw); ball(*P(-0.085, 0.104), 0.032 * s, DARK, 0.8, (1.25, 0.8, 0.25), rot=(0, 0.1, yaw)); st = WHITE if c not in (WHITE, '#e8e4da', '#e8e2d6', '#d8d2c4') else DARK
    for i in range(3): u = 0.005 + i * 0.022; h = 0.092 - i * 0.0095; tube([(x + (u * a + 0.024 * b) * s, y + (u * b - 0.024 * a) * s, z + (h - 0.006) * s), (x + (u * a - 0.024 * b) * s, y + (u * b + 0.024 * a) * s, z + (h - 0.006) * s)], 0.004 * s, st)
    tube([(x + (0.05 * a + 0.045 * b) * s, y + (0.05 * b - 0.045 * a) * s, z + 0.032 * s), (x + (0.0 * a + 0.043 * b) * s, y + (0.0 * b - 0.043 * a) * s, z + 0.045 * s), (x + (-0.07 * a + 0.042 * b) * s, y + (-0.07 * b - 0.042 * a) * s, z + 0.075 * s)], 0.006 * s, st)
def bag(x, y, z, w, h, c, d=0.12, metal=GOLD): box(x, y, z, w, d, h, c, 0.35, bev=0.025); box(x, y - d / 2 - 0.003, z + h * 0.45, w * 0.96, 0.012, h * 0.52, c, 0.35, bev=0.006); box(x, y - d / 2 - 0.012, z + h * 0.42, 0.03, 0.01, 0.03, metal, 0.2, 1); tube([(x - w * 0.3, y, z + h * 0.96), (x - w * 0.24, y, z + h * 1.45), (x + w * 0.24, y, z + h * 1.45), (x + w * 0.3, y, z + h * 0.96)], 0.009, c, 0.35)
def shirt(x, y, z, w, c, words=None, ink=WHITE, long=False):   # hangs flat, by its top
    h = w * 1.3; k = w / 0.5; P = [(-0.10, 0), (-0.17, -0.015), (-0.27, -0.13), (-0.215, -0.20), (-0.165, -0.15), (-0.165, -0.62), (0.165, -0.62), (0.165, -0.15), (0.215, -0.20), (0.27, -0.13), (0.17, -0.015), (0.10, 0), (0.0, -0.05)]
    V = [(x + a * k, y + 0.02 * math.sin(i * 1.7), z + b * k) for i, (a, b) in enumerate(P)]; o = mesh(V, [tuple(range(13))], mat(c, 0.9)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.035; s.offset = 1
    tube([(x - 0.14 * k, y + 0.02, z - 0.005), (x, y + 0.02, z + 0.05 * k), (x + 0.14 * k, y + 0.02, z - 0.005)], 0.005, STEEL, 0.3, 1); tube([(x, y + 0.02, z + 0.04 * k), (x, y + 0.02, z + 0.11 * k)], 0.004, STEEL, 0.3, 1)
    if words: h = min(0.085, 0.40 / max(len(q) for q in words)); [text(q, x, y - 0.06, z - (0.22 + i * h * 1.35) * k, h * k, ink) for i, q in enumerate(words)]
def heap(x, y, z, r, c, nx, ny, nz, s=(1, 1, 1), rough=0.4):   # a pyramid of round things
    for k in range(nz):
        for i in range(nx - k):
            for j in range(max(1, ny - k)): q = rr(0.85, 1.15); ball(x + (i - (nx - k - 1) / 2) * r * 1.95, y + (j - (ny - k - 1) / 2) * r * 1.9 + k * 0.012, z + r + k * r * 1.5, r * rr(0.94, 1.03), [min(255, int(c[a:a + 2], 16) * q) for a in (1, 3, 5)], rough, s, 14)
def stack(x, y, z, w, d, h, n, cs, lab=None):
    for i in range(n): box(x + rr(-0.006, 0.006), y, z + i * h, w, d, h * 0.985, cs[i % len(cs)], 0.55, yaw=rr(-0.05, 0.05)); lab and box(x, y - d / 2 - 0.002, z + i * h + h * 0.25, w * 0.7, 0.006, h * 0.45, lab, 0.6, bev=0)
def can(x, y, z, r, h, c, band=WHITE): lathe(x, y, z, [(r * 0.95, 0), (r, 0.004), (r, h - 0.004), (r * 0.95, h)], STEEL, 0.25, 1, n=16); lathe(x, y, z + h * 0.07, [(r * 1.015, 0), (r * 1.015, h * 0.86)], c, 0.5, n=16); lathe(x, y, z + h * 0.35, [(r * 1.03, 0), (r * 1.03, h * 0.28)], band, 0.6, n=16)
def candle(x, y, z, h=0.1): lathe(x, y, z, [(0.028, 0), (0.034, h)], '#f0c070', 0.3, em=1.2, n=14)
def lampshade(x, y, z, h, base, shade='#f4e6c4'): lathe(x, y, z, [(h * 0.14, 0), (h * 0.14, 0.02), (h * 0.05, 0.04), (h * 0.10, h * 0.25), (h * 0.03, h * 0.5), (h * 0.02, h * 0.62)], base, 0.25); lathe(x, y, z + h * 0.58, [(h * 0.27, 0), (h * 0.19, h * 0.40), (h * 0.185, h * 0.40), (h * 0.262, 0.0)], shade, 0.8, em=1.3)

D = {}
def d(n):
    def f(fn): D[n] = fn; return fn
    return f
@d(1)
def deli():
    step(0.16, 0.45, 0.5, WHITE)
    for i in range(6): [can(0.12 + i * 0.105 + (k % 2) * 0.05, 0.3, 0.16 + k * 0.125, 0.048, 0.12, GAY[i % 3 * 2]) for k in range(4 - abs(i - 2) // 1 if i < 6 else 0)]
    for k in range(5): stack(0.95 + k * 0.17, 0.42, 0.16, 0.15, 0.06, 0.24, 2 + (k % 2), [GAY[(k * 5) % 12]], GAY[(k * 5 + 4) % 12])
    for k in range(3):
        for i in range(4 - k): lathe(2.0 + (i + k / 2) * 0.13, 0.4, 0.16 + k * 0.2, [(0.06, 0), (0.06, 0.195)], WHITE, 0.95, n=18); lathe(2.0 + (i + k / 2) * 0.13, 0.4, 0.18 + k * 0.2, [(0.0615, 0), (0.0615, 0.15)], ['#9cc8ea', '#f0c8d4'][k % 2], 0.6, n=18)
    for i in range(3): bottle(2.62 + i * 0.12, 0.35, 0.16, 0.36, ['#7a3a12', '#2f7a3a', '#c8a03c'][i], GAY[i], WHITE, 1.1)
    poster(0.5, 0.12, 0.86, 0.72, 0.5, '#d8232a', [('HERO', 0.13, '#ffe04a'), ('$8.99', 0.15)]); poster(1.4, 0.12, 0.92, 0.6, 0.44, '#1560b0', [('COLD', 0.11), ('DRINKS', 0.11)]); poster(2.35, 0.12, 0.88, 0.82, 0.5, '#f7d322', [('EGG & CHEESE', 0.075, DARK), ('ON A ROLL', 0.085, '#c8202a'), ('ALL DAY', 0.075, DARK)])
@d(2)
def pizza():
    box(1.5, 0.45, 0, 2.96, 0.7, 0.36, '#b02a20'); [box(0.1 + i * 0.2, 0.095, 0.02, 0.1, 0.012, 0.32, WHITE, bev=0) for i in range(15)]; box(1.5, 0.45, 0.36, 2.98, 0.74, 0.04, STEEL, 0.25, 1)
    for i, (x, z) in enumerate([(0.42, 0.44), (1.14, 0.44), (1.86, 0.44), (2.58, 0.44), (0.78, 0.78), (1.5, 0.78), (2.22, 0.78)]):
        y = 0.25 if z < 0.6 else 0.6; t = 0.30; lathe(x, y, z, [(0.05, 0), (0.05, 0.05)], STEEL, 0.3, 1); lathe(x, y, z + 0.05, [(0.27, 0), (0.29, 0.012)], STEEL, 0.3, 1, tilt=(t, 0)); lathe(x, y, z + 0.065, [(0.255, 0), (0.262, 0.022), (0.24, 0.032), (0.225, 0.02)], '#c8843c', 0.8, tilt=(t, 0)); lathe(x, y, z + 0.075, [(0.228, 0), (0.226, 0.014)], ['#e8b84a', '#e0a838', '#c8301c'][i % 3], 0.45, tilt=(t, 0))
        for k in range(14): a = k * 2.4; r = 0.056 * math.sqrt(k + 0.3); px, py = r * math.cos(a), r * math.sin(a); lathe(x + px, y + py * math.cos(t), z + 0.089 + py * math.sin(t), [(0.026 if i % 3 != 2 else 0.03, 0), (0.024, 0.008)], ['#a82a18', '#3a6a28', WHITE][i % 3], 0.4, n=12, tilt=(t, 0))
    for x in (0.02, 2.98): box(x, 0.1, 0.4, 0.02, 0.02, 0.72, STEEL, 0.2, 1)
    box(1.5, 0.1, 1.12, 2.98, 0.03, 0.03, STEEL, 0.2, 1); stack(0.45, 0.65, 1.02 - 0.0, 0.42, 0.1, 0.045, 8, ['#e8dcc4', '#ddd0b4'], '#c8202a')
    for x in (1.2, 1.8, 2.4): lathe(x, 0.35, 1.28, [(0.13, 0), (0.05, 0.12), (0.01, 0.13)], '#c8202a', 0.3); ball(x, 0.35, 1.28, 0.04, '#ffe0a0', em=6); tube([(x, 0.35, 1.4), (x, 0.35, 1.6)], 0.006, DARK)
@d(3)
def cafe():
    box(1.5, 0.3, 0.62, 2.96, 0.38, 0.05, WOOD, 0.4)
    for i in range(5): x = 0.35 + i * 0.58; lathe(x, 0.02, 0.0, [(0.15, 0.40), (0.155, 0.43), (0.13, 0.44)], '#a06a3c', 0.4); [tube([(x + a * 0.1, 0.02 + b * 0.1, 0.4), (x + a * 0.16, 0.02 + b * 0.16, 0)], 0.01, DARK, 0.4) for a in (-1, 1) for b in (-1, 1)]
    for i in range(6): box(0.25 + i * 0.16, 0.38, 0.67, 0.13, 0.08, 0.24, ['#3a2a20', '#d8c8a8', '#a8402a'][i % 3], 0.7, bev=0.012); box(0.25 + i * 0.16, 0.336, 0.72, 0.09, 0.006, 0.09, WHITE, bev=0)
    for k in range(3): [lathe(1.32 + k * 0.1, 0.3, 0.67 + q * 0.03, [(0.03, 0), (0.042, 0.075), (0.039, 0.075), (0.028, 0.004)], WHITE, 0.5, n=18) for q in range(6 - k)]
    box(1.98, 0.4, 0.67, 0.6, 0.3, 0.3, STEEL, 0.18, 1, bev=0.03); box(1.98, 0.36, 0.97, 0.64, 0.34, 0.05, STEEL, 0.18, 1); [tube([(1.86 + i * 0.24, 0.24, 0.84), (1.86 + i * 0.24, 0.12, 0.81)], 0.014, DARK) for i in range(2)]; [lathe(1.75 + i * 0.09, 0.36, 1.02, [(0.032, 0), (0.038, 0.06)], WHITE, 0.2, n=16) for i in range(6)]
    lathe(2.66, 0.3, 0.67, [(0.08, 0), (0.02, 0.03), (0.02, 0.13), (0.17, 0.14), (0.17, 0.15)], WHITE, 0.2); [ball(2.66 + math.cos(i) * 0.1, 0.3 + math.sin(i) * 0.08, 0.85, 0.045, '#c07a34', 0.5, (1.4, 0.8, 0.75), rot=(0, 0, i)) for i in range(7)]
    for x in (0.5, 1.5, 2.5): lathe(x, 0.3, 1.2, [(0.15, 0), (0.06, 0.13), (0.015, 0.16)], DARK, 0.4); ball(x, 0.3, 1.22, 0.045, '#ffd890', em=7); tube([(x, 0.3, 1.35), (x, 0.3, 1.6)], 0.005, DARK)
@d(4)
def bakery():
    step(0.14, 0.2, 0.36, '#e8dcc4'); step(0.42, 0.56, 0.36, '#e8dcc4')
    for i in range(3):
        x = 0.36 + i * 0.5; lathe(x, 0.22, 0.14, [(0.07, 0), (0.02, 0.02), (0.02, 0.12), (0.19, 0.13), (0.19, 0.14)], WHITE, 0.15); c = ['#f0c8d0', '#f4efe2', '#5a3020'][i]; lathe(x, 0.22, 0.28, [(0.15, 0), (0.15, 0.13), (0.14, 0.14)], c, 0.45); [ball(x + math.cos(a / 9 * 2 * pi) * 0.125, 0.22 + math.sin(a / 9 * 2 * pi) * 0.125, 0.43, 0.02, ['#c8202a', '#e8a01c', WHITE][i], n=10) for a in range(9)]
    for i in range(3): r = 0.19 - i * 0.055; lathe(2.62, 0.5, 0.42 + i * 0.17, [(r, 0), (r, 0.16), (r - 0.01, 0.17)], WHITE, 0.5); [flower(2.62 + math.cos(a / 7 * 2 * pi) * r, 0.5 + math.sin(a / 7 * 2 * pi) * r, 0.45 + i * 0.17, 0.028, '#e88aa0', 5) for a in range(4, 8)]
    for b in range(2):
        x = 0.42 + b * 0.78; box(x, 0.58, 0.42, 0.68, 0.28, 0.12, '#9a6a3a', 0.8); [ball(x - 0.24 + i * 0.12 + rr(-0.01, 0.01), 0.55 + (i % 2) * 0.05, 0.58 + (i % 3) * 0.02, 0.085, ['#b87030', '#c8883c', '#8a4a20'][(i + b) % 3], 0.75, (0.8, 1.2, 0.72), rot=(0, 0, rr(-0.4, 0.4))) for i in range(5)]
    lathe(1.98, 0.62, 0.42, [(0.12, 0), (0.15, 0.3)], '#9a6a3a', 0.8); [tube([(1.98 + rr(-0.05, 0.05), 0.62, 0.5), (1.98 + (i - 3.5) * 0.045, 0.62 + rr(-0.05, 0.05), 1.02 + rr(0, 0.12))], 0.03, '#c48a40', 0.75) for i in range(8)]
    for i in range(8): lathe(1.78 + (i % 4) * 0.13, 0.16 + (i // 4) * 0.13, 0.14, [(0.034, 0), (0.05, 0.05)], '#e8e2d4', 0.8, n=16); ball(1.78 + (i % 4) * 0.13, 0.16 + (i // 4) * 0.13, 0.205, 0.05, ['#f0a8b8', '#f4eee0', '#6a3a24', '#a8d8c0'][i % 4], 0.6, (1, 1, 0.8), 14)
@d(5)
def restaurant():
    tube([(0, 0.05, 0.72), (3, 0.05, 0.72)], 0.012, GOLD, 0.2, 1); V = [(i / 160 * 3, 0.05 + 0.02 * math.sin(i * 0.9), z) for z in (0.0, 0.70) for i in range(161)]; mesh(V, [(i, i + 1, i + 162, i + 161) for i in range(160)], mat('#e8e0d0', 0.95), True); [tube([(i * 0.12 + 0.03, 0.05, 0.70), (i * 0.12 + 0.03, 0.05, 0.735)], 0.008, GOLD, 0.2, 1) for i in range(25)]
    poster(0.42, 0.02, 0.78, 0.3, 0.42, '#f4ead2', [('MENU', 0.055, '#5a1a1a')] + [('· · · · · ·', 0.03, DARK)] * 6); [box(0.42 + s * 0.155, 0.015, 0.77, 0.014, 0.02, 0.44, GOLD, 0.25, 1) for s in (-1, 1)]
    for i in range(5): bottle(1.05 + i * 0.1, 0.42, 0.72, 0.31, ['#16301c', '#3a1016', '#16301c', '#c8b070', '#16301c'][i], '#eee6d0', '#7a1420')
    box(1.8, 0.45, 0.70, 2.3, 0.2, 0.02, WOOD); plant(2.6, 0.45, 0.72, 0.6); [candle(1.75 + i * 0.16, 0.4, 0.72, 0.08 + 0.02 * (i % 2)) for i in range(4)]
@d(6)
def noodle():
    step(0.12, 0.4, 0.5, '#a81c1c')
    F = ['#c86a28', '#8a3a1c', '#d8a848', '#a82a1c', '#5a8a34', '#e0c088']
    for i in range(8):
        x = 0.2 + (i % 4) * 0.36; z = 0.80 + (i // 4) * 0.34; box(x, 0.1, z, 0.33, 0.01, 0.31, '#f4e8c8', bev=0); lathe(x, 0.085, z + 0.18, [(0.115, 0), (0.12, 0.006)], WHITE, 0.3, tilt=(pi / 2, 0)); [ball(x + rr(-0.06, 0.06), 0.07, z + 0.18 + rr(-0.05, 0.05), 0.03, F[(i + k // 3) % 6], 0.4, (1.2, 0.5, 0.8), 8, rot=(0, rr(0, 3), 0)) for k in range(9)]; text(['$7.50', '$8.95', '$9.50', '$12'][i % 4], x, 0.09, z + 0.03, 0.035, '#a81c1c')
    x = 2.1; ball(x, 0.35, 0.34, 0.2, '#e8b030', 0.2, (1, 0.8, 1.05), metal=0.3); ball(x, 0.31, 0.62, 0.15, '#e8b030', 0.2, metal=0.3); [lathe(x + s * 0.09, 0.31, 0.72, [(0.05, 0), (0.001, 0.09)], '#e8b030', 0.2, 0.3) for s in (-1, 1)]; [ball(x + s * 0.055, 0.17, 0.65, 0.018, DARK, n=10) for s in (-1, 1)]; tube([(x + 0.17, 0.3, 0.42), (x + 0.26, 0.26, 0.6), (x + 0.22, 0.24, 0.8)], 0.045, '#e8b030', 0.2, 0.3); ball(x, 0.17, 0.30, 0.08, '#c8202a', s=(1, 0.4, 1.2)); tube([(x - 0.12, 0.2, 0.52), (x, 0.13, 0.48), (x + 0.12, 0.2, 0.52)], 0.018, '#c8202a')
    for s in (0, 1): o = box(1.72 + s * 0.98 - 0.106, 0.15, 1.034, 0.3, 0.008, 0.3, '#d0201c', bev=0); o.rotation_euler = (0, pi / 4, 0); text('福', 1.72 + s * 0.98, 0.13, 1.14, 0.17, '#f0c040')
    plant(2.72, 0.35, 0.12, 0.62, '#b8342a', '#3a7a3a'); [bottle(0.25 + i * 0.13, 0.35, 0.12, 0.26, ['#5a2410', '#a82018', '#d8a838'][i % 3], '#f4e8c8', '#c8202a') for i in range(6)]; [stack(1.2 + i * 0.2, 0.36, 0.12, 0.17, 0.1, 0.07, 5 - i, ['#d8232a', '#f0c040'], WHITE) for i in range(2)]
@d(7)
def roast():
    tube([(0, 0.4, 1.38), (3, 0.4, 1.38)], 0.014, STEEL, 0.2, 1); box(1.5, 0.4, 0, 2.96, 0.6, 0.12, STEEL, 0.3, 1)
    for i in range(9):
        x = 0.2 + i * 0.325; k = i % 3
        if k < 2: q = ['#a03a10', '#8a2c0c', '#b84c18'][i % 3]; tube([(x, 0.4, 1.38), (x, 0.4, 1.24)], 0.005, STEEL, 0.3, 1); tube([(x, 0.4, 1.25), (x + 0.03, 0.36, 1.14), (x, 0.4, 1.04)], 0.027, q, 0.16); ball(x + 0.02, 0.37, 1.23, 0.036, q, 0.16, (0.8, 1.3, 0.9)); ball(x, 0.4, 0.86, 0.13, q, 0.14, (0.82, 0.8, 1.55)); [ball(x + s * 0.11, 0.37, 0.93, 0.05, q, 0.16, (0.5, 0.8, 1.9), rot=(0, s * 0.25, 0)) for s in (-1, 1)]; [tube([(x + s * 0.06, 0.38, 0.72), (x + s * 0.075, 0.37, 0.56)], 0.018, q, 0.18) for s in (-1, 1)]
        else: [(tube([(x + a, 0.4, 1.38), (x + a, 0.4, 1.28)], 0.004, STEEL, 0.3, 1), tube([(x + a, 0.4, 1.28), (x + a + 0.012, 0.38, 1.0), (x + a, 0.4, 0.68 + abs(a))], 0.036, ['#b02c18', '#8a1e14'][j % 2], 0.18)) for j, a in enumerate((-0.09, 0, 0.09))]
    for i in range(4): x = 0.42 + i * 0.72; box(x, 0.32, 0.12, 0.64, 0.42, 0.07, STEEL, 0.25, 1); [ball(x + rr(-0.24, 0.24), 0.3 + rr(-0.13, 0.13), 0.21, 0.055, [['#a83a14', '#c86a28'], ['#4a7a2c', '#e8e0c8'], ['#8a2a14', '#a84a20'], ['#d8a040', '#c88a34']][i][k % 2], 0.25, (1.3, 0.9, 0.7), 10, rot=(0, 0, k)) for k in range(22)]
@d(8)
def fruit():
    step(0.10, 0.18, 0.34, WOOD); step(0.34, 0.55, 0.42, WOOD)
    for i, (c, r) in enumerate([('#e88018', 0.045), ('#c82424', 0.042), ('#e8c828', 0.04), ('#6aa02c', 0.043), ('#e85a28', 0.04)]): heap(0.32 + i * 0.6, 0.2, 0.10, r, c, 6, 3, 3)
    for i, (c, r, s) in enumerate([('#3a7a2c', 0.10, (1.25, 1, 0.95)), ('#e8b028', 0.075, (0.8, 0.8, 1.15)), ('#d86a34', 0.07, (1, 1, 1)), ('#5a2450', 0.05, (0.8, 0.8, 1.4))]): heap(0.38 + i * 0.75, 0.55, 0.34, r, c, [3, 4, 5, 6][i], 2, 2 + (i > 1), s, 0.35)
    [tube([(0.4 + k * 0.7 + a * 0.05, 0.4, 1.3), (0.4 + k * 0.7 + a * 0.12, 0.34, 1.16), (0.4 + k * 0.7 + a * 0.09, 0.36, 1.0)], 0.022, '#e8c428', 0.5) for k in range(4) for a in (-2, -1, 0, 1, 2)]; tube([(0, 0.4, 1.34), (3, 0.4, 1.34)], 0.01, STEEL, 0.3, 1); [(poster(0.32 + i * 0.6, 0.0, 0.03, 0.24, 0.13, '#fff8d8', [(['2 for $1', '99c lb', '$1.50', '3 for $2', '$1.99'][i], 0.05, '#c8202a')])) for i in range(5)]
@d(9)
def fish():
    V = [(0, 0, 0.32), (3, 0, 0.32), (3, 0.8, 0.62), (0, 0.8, 0.62), (0, 0, 0), (3, 0, 0)]; mesh(V, [(0, 1, 2, 3), (4, 5, 1, 0)], mat('#c8d4da', 0.3)); [ball(rr(0, 3), y, 0.33 + y * 0.375, rr(0.015, 0.03), '#e8f2f6', 0.15, n=6) for y in [rr(0.02, 0.76) for _ in range(420)]]
    for j in range(3):
        for i in range(14): x = 0.12 + i * 0.213 + rr(-0.02, 0.02); y = 0.13 + j * 0.25; z = 0.37 + y * 0.375; c = [['#c85a3c', '#d87a5a'], ['#8a9aa8', '#a8b4bc'], ['#4a5a58', '#6a7a70']][(i // 4 + j) % 3][i % 2]; ball(x, y, z, 0.045, c, 0.15, (0.75, 2.3, 0.6), 14, 0.25, (0.36, 0, 0.35)); ball(x - 0.045, y + 0.115, z + 0.045, 0.03, c, 0.2, (1, 0.7, 0.2), 8, 0.2, (0.36, 0, 0.35)); ball(x + 0.045, y - 0.09, z + 0.0, 0.008, DARK, n=8)
    for i in range(5): poster(0.3 + i * 0.6, 0.3, 0.55, 0.2, 0.13, WHITE, [(['SNAPPER', 'PORGY', 'BASS', 'SQUID', 'SOLE'][i], 0.03, '#1560b0'), (['$9.99', '$5.99', '$12.99', '$6.50', '$14'][i], 0.05, '#c8202a')])
    poster(1.5, 0.75, 0.98, 1.7, 0.34, '#1560b0', [('FRESH FROM THE DOCKS', 0.1)])
@d(10)
def butcher():
    tube([(0, 0.4, 1.38), (3, 0.4, 1.38)], 0.016, STEEL, 0.2, 1); box(1.5, 0.3, 0, 2.96, 0.55, 0.14, WHITE, 0.2)
    for i in range(6):
        x = 0.25 + i * 0.5
        if i % 2: tube([(x, 0.4, 1.38), (x, 0.4, 1.22)], 0.007, STEEL, 0.3, 1); ball(x, 0.4, 0.98, 0.12, '#9a4a34', 0.45, (0.95, 0.8, 1.9)); ball(x, 0.4, 1.2, 0.05, '#e8d8b8', 0.6, (0.8, 0.8, 1.3)); [tube([(x - 0.11, 0.3, 0.86 + k * 0.1), (x, 0.28, 0.85 + k * 0.1), (x + 0.11, 0.3, 0.86 + k * 0.1)], 0.004, WHITE) for k in range(4)]
        else:
            for a in range(3): [ball(x + (a - 1) * 0.1 + 0.015 * (-1) ** k, 0.4, 1.31 - k * 0.115, 0.03, ['#a8443a', '#7a2a22', '#b85a48'][a], 0.35, (1, 1, 2.0), 12) for k in range(6 - (a % 2))]
    for i in range(4): x = 0.4 + i * 0.73; box(x, 0.26, 0.14, 0.66, 0.42, 0.03, STEEL, 0.25, 1); [(ball(x + (k % 4 - 1.5) * 0.15, 0.16 + (k // 4) * 0.2, 0.195, 0.07, ['#a8202a', '#c84a44', '#b83034', '#e09a90'][i], 0.25, (1, 1.15, 0.4), rot=(0, 0, k)), tube([(x + (k % 4 - 1.5) * 0.15 - 0.06, 0.12 + (k // 4) * 0.2, 0.205), (x + (k % 4 - 1.5) * 0.15, 0.09 + (k // 4) * 0.2, 0.205), (x + (k % 4 - 1.5) * 0.15 + 0.06, 0.12 + (k // 4) * 0.2, 0.205)], 0.01, '#f0dcc8')) for k in range(8)]; [ball(x + (k - 4) * 0.075, 0.03, 0.17, 0.028, '#2f7a34', 0.7, n=8) for k in range(9)]
@d(11)
def sweets():
    shelf(0.42, 0.45, 0.32, WHITE); shelf(0.86, 0.5, 0.3, WHITE); step(0.05, 0.3, 0.56, '#f0a8c0')
    for j, z in enumerate((0.05, 0.42, 0.86)):
        for i in range(9 if j else 8):
            x = 0.2 + i * (0.325 if j else 0.37); c = GAY[(i * 5 + j * 3) % 12]; y = 0.22 if j == 0 else 0.45; lathe(x, y, z, [(0.115, 0), (0.12, 0.02), (0.12, 0.17)], c, 0.5); [ball(x + 0.112 * math.cos(a), y + 0.112 * math.sin(a), z + rr(0.03, 0.2), 0.02, GAY[(i * 5 + j * 3 + (k % 2) * (i % 2) * 3) % 12], 0.25, n=7) for k, a in enumerate([rr(pi, 2 * pi) for _ in range(34)])]; lathe(x, y, z + 0.22, [(0.125, 0), (0.09, 0.05), (0.02, 0.06), (0.03, 0.09)], '#d8e4e8', 0.1, glass=0.35)
    [(tube([(0.3 + i * 0.35, 0.15, 0.27), (0.3 + i * 0.35, 0.15, 0.36)], 0.006, WHITE)) for i in range(0)]; [lathe(0.3 + i * 0.6, 0.35, 1.26, [(0.10, 0), (0.10, 0.03)], GAY[i * 2], 0.3, tilt=(pi / 2, 0)) for i in range(5)]; [tube([(0.3 + i * 0.6, 0.35, 1.16), (0.3 + i * 0.6, 0.35, 0.95)], 0.01, WHITE) for i in range(5)]
@d(12)
def supermarket():
    P = [('MILK', '$3.49'), ('BANANAS', '49c'), ('ORANGES', '4/$2'), ('CEREAL', '2/$7'), ('CHICKEN', '$1.99')]
    for i, (a, b) in enumerate(P): poster(0.31 + i * 0.595, 0.03, 0.72, 0.56, 0.74, ['#fff4c0', '#fbfbf6'][i % 2], [(a, 0.085, '#1a5a2c'), (b, 0.17, '#d0202a'), ('SALE', 0.06, DARK)])
    for i in range(7): stack(0.22 + i * 0.43, 0.4, 0, 0.36, 0.3, 0.2, [3, 2, 3, 3, 2, 3, 2][i], [GAY[(i * 7) % 12], GAY[(i * 7 + 1) % 12]] if i % 2 else ['#c8a070'], WHITE)
@d(13)
def gourmet():
    step(0.12, 0.2, 0.36, WOOD); step(0.38, 0.55, 0.36, WOOD); tube([(0, 0.5, 1.4), (3, 0.5, 1.4)], 0.012, DARK)
    for i in range(6): x = 0.3 + i * 0.25; lathe(x, 0.2 + (i % 2) * 0.05, 0.12, [(0.13 - 0.01 * (i % 3), 0), (0.135 - 0.01 * (i % 3), 0.02), (0.135 - 0.01 * (i % 3), 0.09), (0.12, 0.10)], ['#e0a83c', '#e8d8a8', '#b8301c', '#f0ead8', '#c88a34', '#d8c07a'][i], 0.6)
    lathe(2.1, 0.2, 0.12, [(0.2, 0), (0.22, 0.06), (0.2, 0.13)], '#d8a850', 0.6); lathe(2.1, 0.2, 0.25, [(0.17, 0), (0.18, 0.05), (0.16, 0.11)], '#b87a34', 0.6); [bottle(0.25 + i * 0.13, 0.55, 0.38, 0.34, ['#6a7a1c', '#a8882c', '#3a1a10'][i % 3], '#f0e6c8', GOLD if i % 2 else DARK, 0.9) for i in range(8)]; [can(1.42 + (i % 5) * 0.125, 0.55, 0.38 + (i // 5) * 0.16, 0.056, 0.15, ['#c8202a', '#e8c040', '#1a5a3a'][i % 3]) for i in range(10)]; heap(2.62, 0.2, 0.12, 0.035, '#3a5a1c', 5, 3, 3)
    [(tube([(0.3 + i * 0.27, 0.5, 1.4), (0.3 + i * 0.27, 0.5, 1.28)], 0.004, WHITE), ball(0.3 + i * 0.27, 0.5, 1.1, 0.05, ['#7a2a20', '#a85a44', '#e8d8b0', '#5a2018'][i % 4], 0.6, (0.9, 0.9, [3.2, 3.6, 1.7, 2.8][i % 4]))) for i in range(10)]; box(2.55, 0.55, 0.38, 0.5, 0.3, 0.2, '#9a6a3a', 0.8); [ball(2.36 + i * 0.13, 0.5, 0.62, 0.08, '#c48a40', 0.75, (0.8, 1.2, 0.7)) for i in range(4)]
@d(14)
def pharmacy():
    for z in (0.10, 0.48, 0.86): shelf(z, 0.4, 0.34, '#dfe8ea', rough=0.15)
    for j, z in enumerate((0.10, 0.48, 0.86)):
        x = 0.08
        while x < 2.86:
            k = R.randrange(4); w = rr(0.07, 0.13); h = rr(0.14, 0.27); c = GAY[R.randrange(12)] if R.random() < 0.6 else WHITE
            for q in range(R.randrange(2, 4)):
                if x > 2.88: break
                if k < 2: box(x + w / 2, 0.36, z, w * 0.94, 0.07, h, c, 0.5); box(x + w / 2, 0.322, z + h * 0.3, w * 0.7, 0.004, h * 0.4, WHITE if c != WHITE else GAY[(int(x * 9)) % 12], bev=0)
                elif k == 2: lathe(x + w / 2, 0.36, z, [(w * 0.42, 0), (w * 0.44, h * 0.7), (w * 0.2, h * 0.8), (w * 0.2, h * 0.95)], c, 0.3, n=16)
                else: lathe(x + w / 2, 0.36, z, [(w * 0.4, 0), (w * 0.4, h * 0.6)], '#c86a1c', 0.2, n=16); lathe(x + w / 2, 0.36, z + h * 0.6, [(w * 0.42, 0), (w * 0.42, h * 0.16)], WHITE, 0.5, n=16)
                x += w
            x += rr(0.02, 0.07)
    poster(0.6, 0.08, 1.14, 1.0, 0.32, '#1a5fae', [('FLU SHOTS TODAY', 0.08)]); poster(2.2, 0.08, 1.14, 1.2, 0.32, '#c8202a', [('PRESCRIPTIONS', 0.1)])
@d(15)
def beauty():
    for i, c in enumerate(['#e8b8b0', '#c8d8d4', '#d8c0e0']):
        x = 0.42 + i * 1.02; box(x, 0.5, 0.36, 0.78, 0.01, 1.08, c, 0.6, bev=0); h = ['#5a2a1c', '#1c1614', '#c8924a'][i]; s = [1, -1, 1][i]; ball(x + 0.02 * s, 0.47, 1.02, 0.17, ['#d8a080', '#8a5a40', '#e8c0a0'][i], 0.6, (0.82, 0.1, 1.15)); ball(x - 0.05 * s, 0.46, 1.10, 0.20, h, 0.5, (1.05, 0.1, 0.95)); [tube([(x - (0.10 + k * 0.03) * s, 0.45, 1.16), (x - (0.22 + k * 0.02 + 0.03 * math.sin(k)) * s, 0.45, 0.85), (x - (0.13 + k * 0.035) * s, 0.45, 0.52 + 0.02 * k)], 0.03, h, 0.45) for k in range(4)]; box(x + 0.01 * s, 0.47, 0.42, 0.12, 0.02, 0.45, ['#d8a080', '#8a5a40', '#e8c0a0'][i], bev=0.01); ball(x + 0.08 * s, 0.445, 0.92, 0.022, '#c03040', 0.3, (1.5, 0.3, 0.7))
    shelf(0.16, 0.22, 0.24, WHITE); [lathe(0.12 + i * 0.112, 0.2, 0.16, [(0.022, 0), (0.024, 0.05), (0.012, 0.06), (0.010, 0.11)], GAY[(i * 5) % 12], 0.12, n=12) for i in range(25)]; plant(0.95, 0.26, 0.16, 0.34, WHITE)
@d(16)
def laundry():
    for i in range(4):
        x = 0.4 + i * 0.735; box(x, 0.5, 0, 0.7, 0.6, 1.0, '#e4e8ea', 0.3, bev=0.02); lathe(x, 0.2, 0.46, [(0.245, 0), (0.25, 0.02), (0.20, 0.05), (0.19, 0.03)], STEEL, 0.15, 1, tilt=(pi / 2, 0)); lathe(x, 0.175, 0.46, [(0.192, 0), (0.17, 0.02)], '#26303a', 0.08, tilt=(pi / 2, 0)); [ball(x + rr(-0.11, 0.11), 0.155, 0.40 + rr(-0.09, 0.05), 0.05, CLOTH[(i * 3 + k) % 12], 0.8, (1.2, 0.3, 0.9), 8, rot=(0, k, 0)) for k in range(7)]; box(x, 0.19, 0.8, 0.62, 0.02, 0.13, '#2a5a9a', 0.4); [lathe(x + a, 0.17, 0.865, [(0.03, 0), (0.028, 0.015)], WHITE, 0.4, tilt=(pi / 2, 0), n=16) for a in (-0.2, -0.1)]; box(x + 0.15, 0.175, 0.83, 0.16, 0.01, 0.06, '#0a2018', em=0); text('28', x + 0.15, 0.165, 0.86, 0.045, '#40ff80', 2)
        x and stack(x, 0.5, 1.0, 0.5, 0.36, 0.1, 1 + i % 3, [CLOTH[i * 2], CLOTH[i * 2 + 1]])
    poster(1.5, 0.05, 1.24, 1.5, 0.22, '#ffe04a', [('WASH · DRY · FOLD', 0.11, '#1c3a8a')])
@d(17)
def cleaner():
    tube([(0, 0.4, 1.4), (3, 0.4, 1.4)], 0.016, STEEL, 0.2, 1)
    for i in range(17): x = 0.12 + i * 0.172; c = CLOTH[(i * 5) % 12]; tube([(x, 0.4, 1.4), (x, 0.4, 1.33)], 0.004, STEEL, 0.3, 1); lathe(x, 0.4, 0, [(0.075, 0.30 + 0.12 * (i % 3)), (0.08, 0.34 + 0.12 * (i % 3)), (0.066, 1.12), (0.05, 1.26), (0.015, 1.31)], c, 0.85, sy=2.4, yaw=0.45); i % 2 or lathe(x, 0.39, 0, [(0.092, 0.24), (0.082, 1.16), (0.02, 1.34)], '#dce8f0', 0.08, glass=0.72, sy=2.4, yaw=0.45); box(x, 0.18, 1.0, 0.05, 0.004, 0.08, ['#f0c8d0', '#fff4a0', '#b8dcf0'][i % 3], bev=0)
    poster(1.5, 0.06, 0.06, 1.2, 0.3, '#1a7a4a', [('IN BY 9 · OUT BY 5', 0.09)])
@d(18)
def tailor():
    step(0.06, 0.4, 0.6, WOOD); dressed(0.42, 0.42, 0.06, 1.4, 'suit', '#26304a', '#8a1f28', False); dressed(1.0, 0.45, 0.06, 1.4, 'suit', '#5a5a60', '#1c2438', False)
    box(1.72, 0.35, 0.52, 0.72, 0.42, 0.04, WOOD); [box(1.72 + s * 0.3, 0.35, 0.06, 0.04, 0.36, 0.46, DARK, 0.4) for s in (-1, 1)]; box(1.74, 0.35, 0.56, 0.4, 0.17, 0.03, DARK, 0.15); box(1.9, 0.35, 0.58, 0.09, 0.11, 0.22, DARK, 0.15, bev=0.02); box(1.75, 0.35, 0.76, 0.38, 0.1, 0.09, DARK, 0.15, bev=0.03); box(1.59, 0.35, 0.62, 0.06, 0.09, 0.2, DARK, 0.15, bev=0.02); lathe(1.96, 0.35, 0.70, [(0.075, 0), (0.075, 0.02)], STEEL, 0.2, 1, tilt=(0, pi / 2)); text('Stitch', 1.75, 0.295, 0.80, 0.045, GOLD)
    for k in range(4): [(lathe(2.28 + i * 0.09, 0.45, 0.3 + k * 0.17, [(0.03, 0), (0.03, 0.008), (0.024, 0.01), (0.024, 0.07), (0.03, 0.072), (0.03, 0.08)], GAY[(i + k * 5) % 12], 0.7, n=12)) for i in range(7)]; shelf(0.3 + k * 0.17, 0.45, 0.12, WOOD, 2.22, 2.9, 0.015)
    tube([(1.45, 0.12, 0.56), (1.5, 0.1, 0.3), (1.75, 0.1, 0.24), (1.9, 0.1, 0.4)], 0.008, '#f0d040')
@d(19)
def florist():
    step(0.32, 0.6, 0.36, WOOD); C = ['#d02040', '#f0ece4', '#f0a020', '#e070a0', '#8a4ab0', '#f0d040', '#f08060', '#c8283c']
    for j in range(2):
        for i in range(8):
            x = 0.2 + i * 0.37 + j * 0.08; y = 0.18 + j * 0.4; z = j * 0.32; lathe(x, y, z, [(0.08, 0), (0.115, 0.27), (0.11, 0.27)], ['#a8acb0', '#4a5a58', '#c8c4b8'][(i + j) % 3], 0.4, 0.5); [ball(x + rr(-0.12, 0.12), y + rr(-0.06, 0.06), z + rr(0.28, 0.42), 0.055, '#%02x%02x%02x' % (int(rr(30, 60)), int(rr(90, 130)), int(rr(30, 50))), 0.6, (0.45, 0.12, 1.3), 8, rot=(rr(-0.4, 0.4), rr(-0.7, 0.7), rr(0, 3))) for _ in range(9)]
            [flower(x + rr(-0.13, 0.13), y - rr(0.0, 0.1), z + rr(0.38, 0.60), rr(0.026, 0.045), C[(i * 3 + j) % 8], 6) for _ in range(13)]
    [plant(0.4 + i * 1.1, 0.6, 1.0 - 0.0, 0.42, '#d8d2c6') for i in range(0)]
@d(20)
def hardware():
    box(1.5, 0.62, 0.42, 2.96, 0.02, 1.06, '#c8a878', 0.8); [ball(0.1 + i * 0.1, 0.608, 0.5 + j * 0.1, 0.006, DARK, n=6) for i in range(29) for j in range(10)]
    def hammer(x, z): box(x, 0.58, z, 0.028, 0.025, 0.30, '#b87a3c', bev=0.008); box(x, 0.58, z + 0.29, 0.14, 0.035, 0.04, '#5a6064', 0.3, 1)
    def wrench(x, z, h): box(x, 0.59, z, 0.026, 0.012, h, STEEL, 0.2, 1); [lathe(x, 0.595, z + q, [(0.035, 0), (0.035, 0.014)], STEEL, 0.2, 1, tilt=(pi / 2, 0), n=6) for q in (0, h)]
    [hammer(0.2 + i * 0.19, 1.05) for i in range(3)]; [wrench(0.8 + i * 0.09, 1.02 + i * 0.02, 0.36 - i * 0.04) for i in range(6)]
    for i in range(3): x = 1.55 + i * 0.12; box(x, 0.58, 1.06, 0.018, 0.018, 0.2, STEEL, 0.2, 1); lathe(x, 0.58, 1.24, [(0.02, 0), (0.024, 0.13)], ['#c8202a', '#e8b01c', '#1c5fb0'][i], 0.3, n=10)
    mesh([(1.98, 0.58, 1.06), (2.45, 0.58, 1.22), (2.45, 0.58, 1.28), (1.98, 0.58, 1.20)], [(0, 1, 2, 3)], mat(STEEL, 0.2, 1)); box(1.94, 0.58, 1.05, 0.13, 0.03, 0.17, '#b87a3c', bev=0.03); [lathe(2.72, 0.58, 1.24, [(0.12 - k * 0.0, 0), (0.12, 0.02)], '#e06a1c', 0.4, tilt=(pi / 2, 0)) for k in range(1)]; lathe(2.72, 0.565, 1.24, [(0.05, 0), (0.05, 0.02)], DARK, tilt=(pi / 2, 0))
    [(can(0.22 + i * 0.24 + (k % 2) * 0.12, 0.3, k * 0.22, 0.1, 0.21, GAY[(i * 3 + k) % 12])) for k in range(3) for i in range(5 - k)]; [lathe(1.62 + i * 0.3, 0.3, 0, [(0.10, 0), (0.135, 0.30), (0.13, 0.30)], [STEEL, '#c8202a', STEEL][i], 0.35, 0.8 * (i != 1)) for i in range(3)]; [tube([(2.5 + i * 0.12, 0.4, 0), (2.46 + i * 0.13, 0.45, 1.0)], 0.013, '#c89a5a') for i in range(4)]; [box(2.5 + i * 0.12, 0.38, 0, 0.1, 0.06, 0.2, ['#e8c040', '#c8202a', '#e8c040', '#1c5fb0'][i], 0.9) for i in range(4)]; lathe(1.8, 0.35, 0.33, [(0.16, 0), (0.17, 0.06)], DARK, 0.4)
@d(21)
def liquor():
    for z in (0.06, 0.52, 0.98): shelf(z, 0.42, 0.34, '#5a3a22')
    for j, z in enumerate((0.06, 0.52, 0.98)):
        for i in range(21): c = ['#1a3a20', '#4a1218', '#c8a050', '#8a4a18', '#e8e4d0', '#2a5a8a', '#1a3a20'][(i // 3 + j * 2) % 7]; bottle(0.12 + i * 0.138, 0.36 + (i % 2) * 0.08, z, rr(0.31, 0.38), c, ['#f0e8d0', '#1c1c1e', '#c8202a', '#f0e8d0'][(i // 3 + j) % 4], [GOLD, '#7a1420', DARK][(i // 3) % 3], [1, 1.25, 0.9][(i // 3 + j) % 3])
    stack(0.5, 0.12, 0, 0.36, 0.2, 0.2, 1, ['#c8a070'], WHITE); poster(2.4, 0.08, 0.03, 0.7, 0.24, '#c8202a', [('WINE 2 FOR $20', 0.075)])
@d(22)
def phones():
    box(1.5, 0.6, 0.35, 2.96, 0.02, 1.1, '#f4f4f2', 0.6)
    for j in range(5):
        for i in range(18): c = GAY[(i * 7 + j * 5) % 12]; box(0.14 + i * 0.16, 0.57, 0.44 + j * 0.2, 0.082, 0.014, 0.16, c, 0.3, bev=0.01); i % 3 == 0 and lathe(0.14 + i * 0.16, 0.56, 0.52 + j * 0.2, [(0.022, 0), (0.022, 0.006)], GAY[(i + j + 3) % 12], tilt=(pi / 2, 0), n=16); lathe(0.165 + i * 0.16, 0.56, 0.578 + j * 0.2, [(0.012, 0), (0.012, 0.004)], DARK, 0.2, tilt=(pi / 2, 0), n=12)
    step(0.10, 0.25, 0.4, WHITE, 0.2)
    for i in range(7): x = 0.25 + i * 0.41; box(x, 0.2, 0.12, 0.10, 0.012, 0.19, DARK, 0.1, bev=0.01, tilt=-0.25); box(x, 0.192, 0.13, 0.088, 0.006, 0.168, ['#3a8ae0', '#e0507a', '#40c0a0', '#e8a030'][i % 4], 0.2, em=1.0, bev=0, tilt=-0.25)
    poster(0.7, 0.1, 1.16, 1.2, 0.28, '#ffe04a', [('WE FIX PHONES', 0.11, '#c8202a')]); poster(2.2, 0.1, 1.16, 1.2, 0.28, '#1560b0', [('UNLOCK · REPAIR', 0.09)])
@d(23)
def clothes():
    step(0.05, 0.4, 0.7, WHITE, 0.3); K = [('top', '#c84a30', '#26304a'), ('dress', '#2a8a7a', '#1c1c1e'), ('top', '#e8c040', '#3a5a86'), ('coat', '#8a5a34', '#22201f'), ('tee', '#e8e2d6', '#54304a')]
    for i, (k, a, b) in enumerate(K): dressed(0.32 + i * 0.59, 0.35 + (i % 2) * 0.15, 0.05, 1.42, k, a, b, True, 0.03 * (i % 3))
    poster(1.2, 0.05, 0.02, 0.0001 + 0.9, 0.2, '#c8202a', [('$19.99 & UP', 0.09)])
@d(24)
def boutique():
    step(0.10, 0.4, 0.66, '#e6e0d4', 0.4); dressed(0.55, 0.4, 0.10, 1.38, 'gown', '#1c1a1c', GOLD, True); dressed(1.35, 0.45, 0.10, 1.38, 'coat', '#c8b89a', '#1c1c1e', True, 0.05); box(2.2, 0.38, 0.10, 0.34, 0.34, 0.62, '#f2eee6', 0.3); bag(2.2, 0.38, 0.72, 0.30, 0.2, '#7a1c24'); box(2.68, 0.38, 0.10, 0.28, 0.28, 0.3, '#f2eee6', 0.3); shoe(2.66, 0.34, 0.40, '#1c1a1c', heel=True, s=1.1); shoe(2.72, 0.44, 0.40, '#1c1a1c', heel=True, s=1.1)
@d(25)
def shoes():
    for z in (0.08, 0.42, 0.76, 1.10): shelf(z, 0.4, 0.3, WHITE, rough=0.2)
    for j, z in enumerate((0.08, 0.42, 0.76, 1.10)):
        for i in range(7): x = 0.24 + i * 0.42; c = [CLOTH, GAY][(i + j) % 2][(i * 5 + j * 3) % 12]; h = j == 2 or j == 0 and i > 3; shoe(x, 0.33, z, c, WHITE if (i + j) % 3 else DARK, h, 0.12, 1.12); shoe(x + 0.06, 0.47, z, c, WHITE if (i + j) % 3 else DARK, h, 0.12, 1.12)
@d(26)
def jewels():
    step(0.12, 0.14, 0.26, '#16233c', 0.9); step(0.34, 0.4, 0.28, '#16233c', 0.9); step(0.56, 0.66, 0.26, '#16233c', 0.9)
    for i in range(8):
        x = 0.22 + i * 0.365; y, z = 0.64, 0.56; lathe(x, y, z, [(0.075, 0), (0.10, 0.10), (0.085, 0.20), (0.035, 0.27), (0.032, 0.36)], ['#ece6da', '#20202a'][i % 2], 0.8, sy=0.6); g = [GOLD, '#d8dce4'][(i // 2) % 2]; P = [(x + 0.078 * math.sin(a), y - 0.055 - 0.012 * math.cos(a), z + 0.215 - 0.105 * (1 + math.cos(a)) / 2 - 0.02) for a in [k / 12 * 2 * pi for k in range(12)]]; [ball(*p, 0.010, g, 0.12, n=8, metal=1) for p in P]; ball(x, y - 0.075, z + 0.075, 0.02, ['#d02040', '#1c60d0', '#20a060', '#f4f8ff'][i % 4], 0.05, n=8)
    for i in range(9): x = 0.2 + i * 0.325; box(x, 0.38, 0.34, 0.27, 0.2, 0.05, '#f0ece2', 0.9, tilt=-0.25); [(lathe(x + (k - 2) * 0.05, 0.32 + r * 0.06, 0.41 + r * 0.018, [(0.014, 0), (0.017, 0.004), (0.014, 0.008)], [GOLD, '#e0e4ea'][i % 2], 0.1, 1, tilt=(1.2, 0), n=12), ball(x + (k - 2) * 0.05, 0.315 + r * 0.06, 0.428 + r * 0.018, 0.008, ['#f8fcff', '#f8fcff', '#60a0ff'][k % 3], 0.02, n=6, em=0.6)) for k in range(5) for r in range(2)]
    for i in range(12): x = 0.16 + i * 0.245; lathe(x, 0.12, 0.12, [(0.045, 0), (0.05, 0.06)], '#ece6da', 0.8, sy=0.7); lathe(x, 0.115, 0.145, [(0.053, 0), (0.053, 0.02)], [GOLD, '#d8dce4'][i % 2], 0.1, 1, sy=0.72); lathe(x, 0.07, 0.158, [(0.024, 0), (0.024, 0.01)], [WHITE, DARK, '#1c3a6a'][i % 3], 0.1, tilt=(pi / 2, 0), n=16)
    text('WE BUY GOLD', 1.5, 0.66, 1.2, 0.13, '#ffcf60', 2.0)
@d(27)
def glasses():
    box(1.5, 0.6, 0.0, 2.96, 0.02, 1.48, '#eef2f2', 0.5); poster(0.45, 0.52, 0.42, 0.62, 0.96, '#fcfcfa', [('E', 0.2, DARK), ('F P', 0.12, DARK), ('T O Z', 0.08, DARK), ('L P E D', 0.055, DARK), ('N Y C T', 0.036, DARK)])
    for j in range(5):
        shelf(0.18 + j * 0.25, 0.48, 0.16, '#cfe0e4', 0.9, 2.95, 0.012, rough=0.1)
        for i in range(8): x = 1.05 + i * 0.25; z = 0.235 + j * 0.25; c = [DARK, '#6a3a1c', GOLD, '#8a1f28', '#1c3a6a', '#8a9094'][(i * 5 + j) % 6]; [tube([(x + s * 0.042 + 0.034 * math.cos(a) * 1.05, 0.42, z + 0.028 * math.sin(a)) for a in [k / 10 * 2 * pi for k in range(10)]], 0.0055, c, 0.2, cyc=True) for s in (-1, 1)]; [lathe(x + s * 0.042, 0.424, z, [(0.031, 0), (0.031, 0.002)], '#2a3a44' if (i + j) % 3 == 0 else '#c8dce4', 0.05, glass=0.0 if (i + j) % 3 == 0 else 0.6, tilt=(pi / 2, 0), n=16) for s in (-1, 1)]; tube([(x - 0.012, 0.42, z + 0.006), (x + 0.012, 0.42, z + 0.006)], 0.004, c); [tube([(x + s * 0.078, 0.42, z + 0.01), (x + s * 0.08, 0.5, z + 0.01)], 0.004, c) for s in (-1, 1)]
@d(28)
def gym():
    for i in range(3): x = 0.5 + i * 1.0; box(x, 0.5, 0.08, 0.56, 0.9, 0.12, '#2a2c30', 0.4, bev=0.03); [tube([(x + s * 0.26, 0.15, 0.2), (x + s * 0.26, 0.1, 0.95), (x + s * 0.24, 0.16, 1.05)], 0.025, STEEL, 0.25, 1) for s in (-1, 1)]; box(x, 0.12, 1.0, 0.56, 0.09, 0.22, '#1c1e22', 0.3, bev=0.03); box(x, 0.18, 1.04, 0.3, 0.02, 0.14, '#2a6ad0', em=0.8)
    [(ball(0.99 + (k // 2) * 1.0 + (k % 2 - 0.5) * 0.17, 0.12, 0.05, 0.05, DARK, 0.6), tube([(0.99 + (k // 2) * 1.0 - 0.08, 0.12, 0.05), (0.99 + (k // 2) * 1.0 + 0.08, 0.12, 0.05)], 0.014, STEEL, 0.2, 1)) for k in range(4)]; poster(1.5, 0.02, 1.22, 2.0, 0.24, '#e8401c', [('FIRST WEEK FREE. THEN IT HURTS', 0.075)])
@d(29)
def books():
    step(0.10, 0.2, 0.36, WOOD); step(0.40, 0.58, 0.34, WOOD); C = CLOTH + GAY
    for j, (y, z, n) in enumerate(((0.18, 0.10, 11), (0.55, 0.40, 10))):
        for i in range(n):
            x = 0.16 + i * 2.7 / (n - 1); c = C[(i * 7 + j * 5) % 24]; h = rr(0.23, 0.29)
            if (i + j) % 4 == 3: q = z; [box(x + rr(-0.012, 0.012), y, z + k * 0.036, 0.23, 0.17, 0.033, C[(i + k * 5) % 24], 0.6, yaw=rr(-0.1, 0.1)) for k in range(R.randrange(4, 8))]; continue
            box(x, y, z + 0.005, 0.19, 0.03, h, c, 0.5, tilt=-0.2); m = R.randrange(3); ink = WHITE if sum(int(c[a:a + 2], 16) for a in (1, 3, 5)) < 420 else DARK; t = R.choice(['THE CROSSTOWN', 'STOOP LIFE', 'RENT DUE', 'LATE TRAIN', 'FERRY MAN', 'NIGHT HERON', 'PIGEONS', 'WALK-UP', 'THE SUPER', 'LAST STOP']); text(t, x, y - 0.03, z + h * 0.80, 0.165 / max(6, len(t)) * 1.3, ink, tilt=0.2); (lathe if m == 1 else box) and (lathe(x, y - 0.012, z + h * 0.42, [(0.05, 0), (0.05, 0.004)], C[(i * 7 + 3) % 24], tilt=(pi / 2 - 0.2, 0), n=20) if m else box(x, y - 0.018, z + h * 0.25, 0.10, 0.006, 0.09, C[(i * 7 + 3) % 24], bev=0, tilt=-0.2))
    x = 0.05; shelf(0.94, 0.62, 0.22, WOOD)
    while x < 2.9: w = rr(0.018, 0.05); h = rr(0.2, 0.3); box(x + w / 2, 0.6, 0.94, w * 0.95, 0.16, h, C[R.randrange(24)], 0.7, bev=0.003); x += w
@d(30)
def toys():
    step(0.08, 0.3, 0.7, '#f0d040')
    def teddy(x, y, z, s, c): ball(x, y, z + 0.17 * s, 0.15 * s, c, 0.95, (1, 0.85, 1.15)); ball(x, y - 0.02 * s, z + 0.42 * s, 0.13 * s, c, 0.95); [ball(x + a * 0.10 * s, y, z + 0.53 * s, 0.045 * s, c, 0.95) for a in (-1, 1)]; [ball(x + a * 0.15 * s, y - 0.05 * s, z + 0.24 * s, 0.055 * s, c, 0.95, (0.8, 0.9, 1.5), rot=(0, a * 0.5, 0)) for a in (-1, 1)]; [ball(x + a * 0.10 * s, y - 0.14 * s, z + 0.05 * s, 0.065 * s, c, 0.95, (0.9, 1.6, 0.9)) for a in (-1, 1)]; ball(x, y - 0.13 * s, z + 0.39 * s, 0.05 * s, '#ecd8b0', 0.95, (1.1, 0.8, 0.8)); [ball(x + a * 0.045 * s, y - 0.125 * s, z + 0.46 * s, 0.013 * s, DARK, 0.1, n=8) for a in (-1, 1)]; ball(x, y - 0.17 * s, z + 0.405 * s, 0.017 * s, DARK, 0.2, n=8)
    teddy(0.45, 0.42, 0.08, 1.7, '#9a6434'); teddy(0.98, 0.25, 0.08, 0.9, '#e0c8a0'); teddy(2.65, 0.4, 0.08, 1.3, '#5a86b8')
    for k, (x, z) in enumerate([(1.4, 0.08), (1.58, 0.08), (1.76, 0.08), (1.49, 0.25), (1.67, 0.25), (1.58, 0.42)]): box(x, 0.3, z, 0.165, 0.165, 0.165, GAY[k * 2], 0.5, bev=0.012, yaw=0.1 * (k % 3 - 1)); text('NYCABC'[k], x, 0.205, z + 0.082, 0.10, WHITE)
    ball(2.1, 0.3, 0.22, 0.14, '#d0202a', 0.3); lathe(2.1, 0.3, 0.19, [(0.142, 0), (0.142, 0.06)], WHITE, 0.3); [(tube([(1.2 + i * 0.35, 0.4, 0.9), (1.2 + i * 0.35 + 0.03, 0.4, 1.1), (1.2 + i * 0.35, 0.4, 1.22)], 0.003, WHITE), ball(1.2 + i * 0.35, 0.4, 1.33, 0.10, GAY[(i * 5) % 12], 0.15, (0.9, 0.9, 1.15))) for i in range(5)]; box(1.25, 0.55, 0.08, 0.3, 0.2, 0.55, '#d8232a'); text('ROBO', 1.25, 0.44, 0.5, 0.08, '#ffe04a'); box(2.2, 0.62, 0.08, 0.5, 0.1, 0.6, '#1c6fc0'); text('PUZZLE', 2.2, 0.56, 0.55, 0.09, WHITE)
@d(31)
def souvenir():
    T = [(['NEW', 'YORK'], '#1c1c1e', WHITE), (['BIG', 'APPLE'], '#c8202a', WHITE), (['MIND', 'THE GAP?', 'WRONG CITY'], '#e8e4da', '#1c3a8a'), (['NYC'], '#1c3a8a', '#ffb030'), (['I WALK', 'FASTER'], '#e8b01c', DARK), (['BROOKLYN', 'ISH'], '#3a7a4a', WHITE)]; tube([(0, 0.4, 1.42), (3, 0.4, 1.42)], 0.012, STEEL, 0.2, 1)
    for i, (w, c, k) in enumerate(T): shirt(0.27 + i * 0.49, 0.38, 1.33, 0.44, c, w, k)
    step(0.10, 0.25, 0.5, '#d0202a')
    for i in range(6): x = 0.16 + i * 0.2; ball(x, 0.2, 0.20, 0.06, '#c8e0f0', 0.03, n=16); lathe(x, 0.2, 0.10, [(0.055, 0), (0.05, 0.05)], GAY[i % 4], 0.4, n=16); [box(x + (k - 1) * 0.02, 0.145, 0.16, 0.014, 0.01, 0.03 + 0.02 * (k == 1), '#4a5a6a', bev=0) for k in range(3)]
    for i in range(5): x = 1.42 + i * 0.13; h = 0.36 - 0.05 * (i % 2); box(x, 0.25, 0.10, 0.075, 0.075, h * 0.6, ['#b8a060', '#8a9094'][i % 2], 0.25, 0.8); box(x, 0.25, 0.10 + h * 0.6, 0.05, 0.05, h * 0.2, ['#b8a060', '#8a9094'][i % 2], 0.25, 0.8); lathe(x, 0.25, 0.10 + h * 0.8, [(0.016, 0), (0.002, h * 0.3)], ['#b8a060', '#8a9094'][i % 2], 0.25, 0.8, n=10)
    for i in range(3): x = 2.25 + i * 0.27; box(x, 0.2, 0.13, 0.22, 0.09, 0.045, '#f0b818', 0.2, bev=0.012); box(x - 0.01, 0.2, 0.17, 0.11, 0.08, 0.04, '#f0b818', 0.2, bev=0.012); [lathe(x + a, 0.145, 0.13, [(0.022, 0), (0.022, 0.012)], DARK, tilt=(pi / 2, 0), n=14) for a in (-0.065, 0.065)]
    [(ball(0.25 + i * 0.5, 0.45, 0.47, 0.085, GAY[(i * 5) % 12], 0.8, (1, 1, 0.75)), ball(0.25 + i * 0.5, 0.36, 0.445, 0.07, GAY[(i * 5) % 12], 0.8, (1, 1.2, 0.12))) for i in range(6)]; shelf(0.40, 0.45, 0.24, WHITE)
@d(32)
def furniture():
    box(1.5, 0.4, 0, 2.98, 0.75, 0.02, '#b8a88a', 0.95); C = '#3a6a6a'; box(1.05, 0.45, 0.16, 1.5, 0.6, 0.2, C, 0.9, bev=0.05); box(1.05, 0.7, 0.3, 1.5, 0.16, 0.46, C, 0.9, bev=0.06); [box(1.05 + s * 0.72, 0.45, 0.14, 0.16, 0.62, 0.42, C, 0.9, bev=0.05) for s in (-1, 1)]; [box(1.05 + s * 0.31, 0.4, 0.34, 0.6, 0.5, 0.13, C, 0.9, bev=0.05) for s in (-1, 1)]; [tube([(1.05 + s * 0.68, 0.25, 0.16), (1.05 + s * 0.7, 0.22, 0.02)], 0.016, WOOD) for s in (-1, 1)]; box(0.62, 0.42, 0.47, 0.34, 0.12, 0.3, '#e0a83c', 0.9, bev=0.05, tilt=0.25); box(1.45, 0.42, 0.47, 0.3, 0.12, 0.28, '#e8e0d0', 0.9, bev=0.05, tilt=0.25)
    lathe(2.12, 0.4, 0.02, [(0.15, 0), (0.15, 0.02), (0.012, 0.03), (0.012, 1.05)], GOLD, 0.25, 1); lathe(2.12, 0.4, 1.05, [(0.2, 0), (0.15, 0.28)], '#f8e8c0', 0.8, em=1.3); lathe(2.12, 0.18, 0.02, [(0.13, 0), (0.02, 0.02), (0.02, 0.4), (0.2, 0.41), (0.2, 0.43)], WHITE, 0.2)
    box(2.65, 0.4, 0.36, 0.5, 0.5, 0.1, '#a84a2a', 0.8, bev=0.04); box(2.65, 0.64, 0.4, 0.5, 0.08, 0.5, '#a84a2a', 0.8, bev=0.04); [tube([(2.65 + s * 0.2, 0.4 + t * 0.2, 0.36), (2.65 + s * 0.26, 0.4 + t * 0.24, 0.02)], 0.014, WOOD) for s in (-1, 1) for t in (-1, 1)]; plant(0.13, 0.3, 0.02, 0.75)
@d(33)
def gallery():
    box(1.5, 0.75, 0, 3.0, 0.02, 1.52, '#f2f1ec', 0.9, bev=0); box(1.05, 0.72, 0.42, 1.2, 0.03, 0.86, '#f8f4e8', 0.8)
    for i in range(16): c = ['#d8402a', '#1c3a6a', '#e8b030', '#1c1c1e', '#7aa8b8', '#e8d8c0'][i % 6]; x = rr(0.55, 1.5); z = rr(0.5, 1.14); o = box(x, 0.703 - i * 0.0005, z, rr(0.08, 0.36), 0.001, rr(0.03, 0.2), c, 0.7, bev=0); o.rotation_euler = (0, rr(-0.35, 0.35), 0); x > 1.4 and setattr(o, 'location', (1.3, o.location[1], z))
    box(2.4, 0.4, 0, 0.34, 0.34, 0.62, WHITE, 0.6); tube([(2.32, 0.4, 0.64), (2.2, 0.38, 0.9), (2.5, 0.42, 1.1), (2.58, 0.4, 0.85), (2.4, 0.38, 0.75)], 0.045, '#2a2a2c', 0.15, 0.6, cyc=True); box(1.76, 0.735, 0.72, 0.06, 0.004, 0.05, WHITE, bev=0)
@d(34)
def office():
    [box(1.5, 0.1, 0.34 + i * 0.042, 2.98, 0.03, 0.004, '#e8e6de', 0.6, bev=0, tilt=0.55) for i in range(28)]; [tube([(x, 0.08, 0.32), (x, 0.08, 1.5)], 0.003, '#d8d4c8') for x in (0.4, 1.5, 2.6)]; plant(0.3, 0.02, 0.0, 0.62, '#d8d2c6', '#2f6a34', 20); plant(2.65, 0.02, 0.0, 0.45, '#4a4a4c')
@d(35)
def fabric():
    step(0.08, 0.3, 0.6, WOOD); C = CLOTH + GAY
    for i in range(20): x = 0.1 + i * 0.147; c = C[(i * 7) % 24]; h = rr(0.95, 1.3); lathe(x, 0.6 - (i % 2) * 0.06, 0.08, [(0.062, 0), (0.062, h)], c, 0.8 if i % 3 else 0.35, n=18); lathe(x, 0.6 - (i % 2) * 0.06, 0.08 + h, [(0.02, 0), (0.02, 0.05)], '#c8b088', n=10)
    for k in range(5): x0 = 0.3 + k * 0.6; c = GAY[(k * 5 + 1) % 12]; V = [(x0 + (u / 12 - 0.5) * (0.26 + 0.24 * (1 - v / 14)) + 0.012 * math.sin(u * 2.3), 0.3 + 0.03 * math.sin(u * 1.9) - 0.16 * (1 - v / 14), 0.08 + 0.68 * v / 14) for v in range(15) for u in range(13)]; mesh(V, [(v * 13 + u, v * 13 + u + 1, v * 13 + u + 14, v * 13 + u + 13) for v in range(14) for u in range(12)], mat(c, 0.35 if k % 2 else 0.8), True); lathe(x0, 0.3, 0.74, [(0.13, 0), (0.13, 0.05)], c, 0.6, sy=0.5)
    poster(1.5, 0.0, 0.10, 0.8, 0.17, '#fff4c0', [('$4.99 A YARD', 0.08, '#c8202a')])
@d(36)
def lighting():
    for i, x in enumerate((0.45, 1.5, 2.55)):
        tube([(x, 0.4, 1.5), (x, 0.4, 1.3)], 0.008, GOLD, 0.2, 1); lathe(x, 0.4, 1.02, [(0.02, 0), (0.06, 0.06), (0.03, 0.14), (0.05, 0.2), (0.015, 0.3)], GOLD, 0.15, 1)
        for k in range(8): a = k / 8 * 2 * pi; X, Y = x + 0.28 * math.cos(a), 0.4 + 0.28 * math.sin(a); tube([(x, 0.4, 1.08), ((x + X) / 2, (0.4 + Y) / 2, 0.98), (X, Y, 1.10)], 0.009, GOLD, 0.15, 1); lathe(X, Y, 1.10, [(0.012, 0), (0.012, 0.07)], WHITE, n=10); ball(X, Y, 1.195, 0.02, '#ffe0a0', em=9, s=(0.8, 0.8, 1.6), n=10); [ball((x * (1 - t) + X * t), (0.4 * (1 - t) + Y * t), 1.0 - 0.05 * math.sin(t * pi), 0.012, '#f0f6ff', 0.03, n=6, em=0.5) for t in (0.3, 0.5, 0.7, 0.9)]
    step(0.10, 0.4, 0.5, WHITE, 0.3); [lampshade(0.3 + i * 0.48, 0.36, 0.10, 0.52 + 0.08 * (i % 2), ['#1c4a7a', WHITE, GOLD, '#8a1f28', '#2a5a4a', DARK][i], ['#f8ecc8', '#f4d8a0'][i % 2]) for i in range(6)]
@d(37)
def supply():
    for z in (0.05, 0.62, 1.08): shelf(z, 0.42, 0.5, STEEL, metal=1, rough=0.25)
    for i in range(5): r = 0.23 - i * 0.03; lathe(0.28 + i * 0.44 - i * i * 0.022, 0.4, 0.05, [(r, 0), (r, 0.5 - i * 0.07), (r + 0.012, 0.5 - i * 0.07)], '#c8ccd0', 0.18, 1); [tube([(0.28 + i * 0.44 - i * i * 0.022 + s * r, 0.36, 0.36 - i * 0.05), (0.28 + i * 0.44 - i * i * 0.022 + s * (r + 0.05), 0.36, 0.38 - i * 0.05), (0.28 + i * 0.44 - i * i * 0.022 + s * r, 0.44, 0.36 - i * 0.05)], 0.008, STEEL, 0.2, 1) for s in (-1, 1)]
    [lathe(2.3 + (k % 2) * 0.36, 0.35, 0.05 + k // 2 * 0.0 + q * 0.018, [(0.09, 0), (0.15, 0.014)], WHITE, 0.15) for k in range(2) for q in range(18)]; [lathe(0.25 + i * 0.33, 0.4, 0.62 + q * 0.05, [(0.10, 0), (0.145, 0.10), (0.15, 0.10)], '#c8ccd0', 0.2, 1) for i in range(4) for q in range(4)]; [lathe(1.62 + i * 0.1, 0.32, 0.62, [(0.03, 0), (0.04, 0.14)], '#d8e8ee', 0.05, glass=0.4, n=16) for i in range(13)]; [lathe(0.3 + i * 0.4, 0.4, 1.08, [(0.14, 0), (0.17, 0.06)], [DARK, '#b86a3a'][i % 2], 0.25, i % 2) for i in range(5)]; [box(2.2 + i * 0.11, 0.35, 1.08, 0.05, 0.012, 0.28, STEEL, 0.15, 1) for i in range(6)]
@d(38)
def news():
    for z in (0.06, 0.42, 0.78, 1.12): shelf(z, 0.4, 0.2, '#5a3a22')
    M = ['CITY', 'HOME', 'AUTO', 'STYLE', 'FOOD', 'PUZZLE', 'SPORT', 'CHESS', 'DOGS', 'TRAINS']
    for j, z in enumerate((0.42, 0.78, 1.12)):
        for i in range(13): x = 0.15 + i * 0.225; c = GAY[(i * 5 + j * 7) % 12]; box(x, 0.33 - 0.01 * (i % 2), z, 0.2, 0.008, 0.27, c, 0.3, bev=0, tilt=-0.12); ink = DARK if c in ('#e8e4da', '#e8c838', '#e8a01c') else WHITE; text(M[(i + j * 3) % 10], x, 0.31, z + 0.235, 0.034, ink); ball(x, 0.325, z + 0.11, 0.06, GAY[(i * 3 + j) % 12], 0.5, (0.9, 0.06, 1.2), 14)
    [stack(0.14 + i * 0.16, 0.36, 0.06, 0.14, 0.1, 0.05, 3 + i % 3, [GAY[(i * 5) % 12]], GAY[(i * 5 + 4) % 12]) for i in range(18)]
@d(39)
def cosmetics():
    step(0.10, 0.2, 0.34, WHITE, 0.15); step(0.34, 0.54, 0.34, WHITE, 0.15); box(0.55, 0.7, 0.62, 0.9, 0.01, 0.84, '#e8a8b0', bev=0); ball(0.55, 0.68, 1.0, 0.16, '#c8203c', 0.2, (1.5, 0.12, 0.55)); ball(0.55, 0.67, 1.03, 0.07, '#e04058', 0.2, (3.0, 0.1, 0.28)); box(2.3, 0.7, 0.62, 1.2, 0.01, 0.84, '#1c1a22', bev=0); lathe(2.3, 0.66, 0.72, [(0.13, 0), (0.17, 0.05), (0.17, 0.3), (0.05, 0.4), (0.05, 0.44)], '#e0b060', 0.05, 0.3, sy=0.2); lathe(2.3, 0.66, 1.16, [(0.075, 0), (0.075, 0.14)], GOLD, 0.15, 1, sy=0.4)
    for i in range(16): x = 0.12 + i * 0.183; lathe(x, 0.12, 0.10, [(0.02, 0), (0.02, 0.05), (0.016, 0.052), (0.016, 0.075)], GOLD, 0.15, 1, n=14); lathe(x, 0.12, 0.175, [(0.013, 0), (0.013, 0.02), (0.003, 0.04)], ['#c8203c', '#e0506a', '#8a1c30', '#e87a5a'][i % 4], 0.3, n=12); lathe(x + 0.09, 0.26, 0.10, [(0.035, 0), (0.035, 0.03)], [WHITE, '#f0c8d0', DARK][i % 3], 0.2, n=18)
    for i in range(12): x = 0.18 + i * 0.24; c = ['#e8c8d0', '#c8dce8', '#e8d8a0', '#d0b8e0'][i % 4]; box(x, 0.5, 0.34, 0.10, 0.05, 0.12 + 0.03 * (i % 3), c, 0.05, bev=0.012); lathe(x, 0.5, 0.46 + 0.03 * (i % 3), [(0.02, 0), (0.02, 0.05)], [GOLD, STEEL][i % 2], 0.15, 1, n=14)
@d(40)
def leather():
    tube([(0, 0.55, 1.42), (3, 0.55, 1.42)], 0.012, DARK)
    for i in range(5): c = ['#2a1810', '#1c1a1a', '#7a3f1c', '#4a2414', '#1c1a1a'][i]; x = 0.32 + i * 0.59; k = 0.98; lathe(x, 0.55, 0, [(0.17 * k, 0.72), (0.175 * k, 0.76), (0.16 * k, 0.95), (0.19 * k, 1.16), (0.17 * k, 1.27), (0.06, 1.33)], c, 0.28, sy=0.55); [tube([(x + s * 0.16, 0.55, 1.25), (x + s * 0.23, 0.52, 1.0), (x + s * 0.21, 0.47, 0.78)], 0.052, c, 0.28) for s in (-1, 1)]; box(x, 0.448, 0.76, 0.01, 0.01, 0.5, STEEL, 0.2, 1, bev=0); [mesh([(x + s * 0.01, 0.43, 1.06), (x + s * 0.10, 0.44, 1.24), (x + s * 0.03, 0.46, 1.31)], [(0, 1, 2) if s > 0 else (2, 1, 0)], mat(c, 0.2)) for s in (-1, 1)]; tube([(x, 0.55, 1.33), (x, 0.55, 1.42)], 0.005, STEEL, 0.2, 1)
    step(0.08, 0.25, 0.44, WOOD); [bag(0.3 + i * 0.6, 0.25, 0.08, 0.34, 0.26, ['#8a4a20', '#1c1a1a', '#c08a4a', '#5a1c1c', '#3a2a20'][i], 0.14) for i in range(5)]
@d(41)
def music():
    def guitar(x, z, c, e): (ball(x, 0.45, z, 0.145, c, 0.12, (1, 0.28, 0.9)), ball(x, 0.45, z + 0.2, 0.11, c, 0.12, (1, 0.35, 0.95))) if e else (ball(x, 0.45, z, 0.18, c, 0.15, (1, 0.35, 0.92)), ball(x, 0.45, z + 0.22, 0.135, c, 0.15, (1, 0.45, 0.95)), lathe(x, 0.40, z + 0.13, [(0.045, 0), (0.045, 0.012)], DARK, tilt=(pi / 2, 0), n=20)); box(x, 0.40, z + 0.2, 0.042, 0.022, 0.62, '#3a2214', 0.4); box(x, 0.41, z + 0.82, 0.07, 0.02, 0.14, c if e else '#6a3a1c', 0.3, bev=0.01); [box(x, 0.386, z + 0.28 + k * 0.055, 0.042, 0.004, 0.004, STEEL, 0.2, 1, bev=0) for k in range(9)]; box(x, 0.39, z - 0.04, 0.07, 0.015, 0.02, DARK)
    for i in range(6): guitar(0.3 + i * 0.4, 0.42 - 0.02 * (i % 2), ['#c8202a', '#c88a3c', '#1c1c1e', '#e8b868', '#2a8a9a', '#8a4a20'][i], i % 2 == 0)
    for k in range(4): x = 2.68; z = 0.2 + k * 0.33; box(x, 0.45, z, 0.3, 0.01, 0.3, GAY[(k * 5 + 2) % 12], 0.5, bev=0); lathe(x + 0.06, 0.44, z + 0.15, [(0.13, 0), (0.13, 0.004)], '#101012', 0.15, tilt=(pi / 2, 0)); lathe(x + 0.06, 0.43, z + 0.15, [(0.045, 0), (0.045, 0.004)], GAY[(k * 5 + 6) % 12], tilt=(pi / 2, 0))
    [lathe(0.4 + i * 0.75, 0.2, 0, [(0.17, 0), (0.17, 0.19)], ['#8a1f28', '#e8e4da', '#1c3a6a'][i], 0.2) for i in range(3)]; [lathe(0.4 + i * 0.75, 0.2, 0.19, [(0.165, 0), (0.165, 0.005)], WHITE, 0.7) for i in range(3)]
@d(42)
def antiques():
    box(1.5, 0.4, 0, 2.98, 0.75, 0.02, '#5a1c22', 0.95); box(0.4, 0.5, 0.02, 0.4, 0.25, 1.36, '#4a2614', 0.25, bev=0.02); lathe(0.4, 0.365, 1.12, [(0.14, 0), (0.14, 0.012)], '#f4ecd4', 0.4, tilt=(pi / 2, 0)); [box(0.4, 0.345, 1.12, 0.008, 0.004, l, DARK, bev=0).__setattr__('rotation_euler', (0, a, 0)) for l, a in ((0.11, 0.6), (0.08, -1.2))]; box(0.4, 0.37, 0.3, 0.24, 0.01, 0.62, '#1c100a', 0.05); tube([(0.4, 0.36, 0.9), (0.42, 0.36, 0.5)], 0.006, GOLD, 0.2, 1); lathe(0.42, 0.35, 0.45, [(0.06, 0), (0.06, 0.01)], GOLD, 0.15, 1, tilt=(pi / 2, 0))
    box(1.1, 0.45, 0.4, 0.5, 0.44, 0.08, '#7a2430', 0.9, bev=0.03); ball(1.1, 0.66, 0.85, 0.24, '#7a2430', 0.9, (1, 0.2, 1.15)); [tube([(1.1 + s * 0.22, 0.27, 0.4), (1.1 + s * 0.25, 0.23, 0.2), (1.1 + s * 0.22, 0.25, 0.02)], 0.02, '#5a3018', 0.25) for s in (-1, 1)]; tube([(1.1 + 0.25 * math.cos(a), 0.66, 0.85 + 0.29 * math.sin(a)) for a in [k / 12 * 2 * pi for k in range(12)]], 0.018, GOLD, 0.3, 0.7, cyc=True)
    box(1.95, 0.45, 0.5, 0.8, 0.4, 0.035, '#5a3018', 0.2); [tube([(1.95 + s * 0.36, 0.3, 0.5), (1.95 + s * 0.38, 0.3, 0.02)], 0.022, '#5a3018') for s in (-1, 1)]; lathe(1.72, 0.42, 0.535, [(0.05, 0), (0.11, 0.12), (0.09, 0.26), (0.035, 0.33), (0.055, 0.38)], '#e8ecf0', 0.1); [ball(1.72 + 0.1 * math.cos(a), 0.42 + 0.1 * math.sin(a), 0.68, 0.028, '#1c4a9a', 0.1, (1, 0.5, 1), 8) for a in (3.6, 4.2, 4.7, 5.3, 5.8)]; lampshade(2.12, 0.42, 0.535, 0.62, '#3a6a4a', '#e0a040'); lathe(2.62, 0.4, 0.02, [(0.14, 0), (0.2, 0.2), (0.17, 0.42), (0.08, 0.52), (0.11, 0.6)], '#a8342a', 0.12); poster(2.62, 0.68, 0.76, 0.5, 0.6, GOLD); box(2.62, 0.665, 0.81, 0.4, 0.006, 0.5, '#5a7a8a', 0.1, bev=0); ball(2.6, 0.66, 0.95, 0.13, '#3a5a3a', 0.8, (1.4, 0.02, 0.6)); candle(1.45, 0.2, 0.02, 0.12)
@d(43)
def sports():
    step(0.08, 0.3, 0.6, '#2a2c30'); ball(0.3, 0.25, 0.20, 0.12, '#d8702a', 0.6); [tube([(0.3 + 0.121 * math.cos(a) * (k == 0), 0.25 - 0.121 * abs(math.sin(a)) * 1, 0.20 + 0.121 * (math.cos(a) if k else 0)) for a in [q / 10 * pi for q in range(11)]], 0.003, DARK) for k in (0, 1)]; ball(0.62, 0.25, 0.19, 0.11, WHITE, 0.4); [ball(0.62 + a, 0.155, 0.19 + b, 0.028, DARK, 0.4, (1, 0.4, 1), 6) for a, b in ((0, 0.0), (0.07, 0.05), (-0.07, 0.05), (0.05, -0.06), (-0.05, -0.06))]; ball(0.92, 0.25, 0.15, 0.07, '#7a3a1c', 0.6, (1.6, 1, 1))
    [shoe(1.25 + i * 0.34, 0.25, 0.08, ['#e8401c', '#1c6fc0', '#e8e4da', '#2a9a4a', '#1c1c1e'][i], WHITE, False, 0.1, 1.1) for i in range(5)]
    for i in range(4): shirt(0.35 + i * 0.58, 0.5, 1.36, 0.5, ['#1c3a8a', '#e8e4da', '#c8202a', '#2a7a4a'][i], [['7'], ['23'], ['10'], ['88']][i], ['#f0a020', '#1c3a8a', WHITE, WHITE][i])
    x = 2.62; [tube([(x + s * 0.0, 0.5, 0.72) for s in (0, 1)], 0.001, DARK) for _ in range(0)]; tube([(x + 0.3 * math.cos(a), 0.5, 1.02 + 0.3 * math.sin(a)) for a in [k / 20 * 2 * pi for k in range(20)]], 0.018, DARK, 0.6, cyc=True); [tube([(x, 0.5, 1.02), (x + 0.28 * math.cos(a), 0.5, 1.02 + 0.28 * math.sin(a))], 0.002, STEEL, 0.2, 1) for a in [k / 20 * 2 * pi for k in range(20)]]; tube([(2.88, 0.5, 0.08), (2.8, 0.52, 0.7)], 0.02, '#c89a5a')
@d(44)
def herbs():
    for z in (0.08, 0.52, 0.96): shelf(z, 0.4, 0.34, '#5a2a18')
    for j, z in enumerate((0.08, 0.52, 0.96)):
        for i in range(10): x = 0.18 + i * 0.293; c = ['#a8783c', '#c8a868', '#6a3a1c', '#d8c8a0', '#8a4a28', '#4a5a28', '#c86a34', '#3a241a'][(i * 3 + j) % 8]; lathe(x, 0.4, z, [(0.10, 0), (0.105, 0.24)], c, 0.8); [ball(x + 0.1 * math.cos(a), 0.4 + 0.1 * math.sin(a), z + rr(0.03, 0.22), 0.024, '#%02x%02x%02x' % tuple(min(255, int(int(c[q:q + 2], 16) * rr(0.7, 1.35))) for q in (1, 3, 5)), 0.8, (rr(0.6, 1.8), 0.6, rr(0.5, 1.2)), 6, rot=(0, rr(0, 3), 0)) for a in [rr(pi, 2 * pi) for _ in range(24)]]; lathe(x, 0.4, z + 0.25, [(0.108, 0), (0.108, 0.04)], ['#c8202a', GOLD][(i + j) % 2], 0.4); box(x, 0.285, z + 0.07, 0.09, 0.004, 0.10, '#f4e8c8', bev=0); text('參茸燕菊杞棗'[(i + j) % 6], x, 0.28, z + 0.12, 0.06, '#a81c1c')

@d(45)
def suits():   # 45 and 46 take turns with 24, the dear shops' window; 47 and 48 with 23 (js/city/shopfront.js, S.ALT)
    step(0.12, 0.4, 0.75, '#d8d4ca'); dressed(0.42, 0.45, 0.12, 1.3, 'suit', '#1c2c5a', '#1c2c5a'); dressed(0.98, 0.36, 0.12, 1.24, 'suit', '#5a2a1c', '#5a2a1c', False)
    box(1.72, 0.4, 0.12, 0.62, 0.4, 0.42, '#6a4428', 0.3); [box(1.52 + i * 0.2, 0.33, 0.54 + k * 0.035, 0.17, 0.22, 0.033, ['#e8e4da', '#7a1c2c', '#2a4a6a'][(i + k) % 3], 0.9, bev=0.012) for i in range(3) for k in range(3)]
    [shoe(1.55 + i * 0.34, 0.12, 0.12, ['#5a2c14', '#1c1c1e'][i], DARK, False, 0.15, 0.95) for i in range(2)]; dressed(2.5, 0.45, 0.12, 1.3, 'coat', '#7a1c2c', '#22201f')
@d(46)
def frocks():
    step(0.05, 0.4, 0.75, '#b8a88a'); dressed(0.5, 0.4, 0.05, 1.36, 'dress', '#1c5a4a', '#c89a3c', True, 0.05); lathe(1.22, 0.4, 0.05, [(0.11, 0), (0.11, 0.62)], '#e8e4da', 0.6); bag(1.22, 0.38, 0.67, 0.27, 0.2, '#b8701c')
    lathe(1.62, 0.35, 0.05, [(0.09, 0), (0.09, 0.88)], '#e8e4da', 0.6); ball(1.62, 0.35, 0.95, 0.085, '#8a1f28', 0.8, (1, 1, 0.75)); lathe(1.62, 0.35, 0.93, [(0.17, 0), (0.165, 0.008)], '#8a1f28', 0.8)
    dressed(2.05, 0.5, 0.05, 1.3, 'gown', '#5a2a6a', '#5a2a6a'); dressed(2.62, 0.35, 0.05, 1.34, 'dress', '#a83a1c', '#1c1c1e', False)
@d(47)
def rail():
    step(0.05, 0.4, 0.75, '#c8b898'); tube([(0.15, 0.55, 1.34), (1.75, 0.55, 1.34)], 0.014, DARK, 0.3, 1); [tube([(x, 0.55, 0.05), (x, 0.55, 1.34)], 0.012, DARK, 0.3, 1) for x in (0.15, 1.75)]
    [shirt(0.40 + i * 0.37, 0.52 - 0.02 * (i % 2), 1.24, 0.42, ['#2a6a9a', '#e8e4da', '#c83a2a', '#3a6a3a'][i]) for i in range(4)]
    box(0.95, 0.35, 0.05, 1.3, 0.4, 0.36, '#a87848', 0.6); [box(0.48 + i * 0.24, 0.3, 0.41 + k * 0.04, 0.2, 0.26, 0.038, CLOTH[(i * 3 + k * 5) % 12], 0.9, bev=0.014) for i in range(5) for k in range(4 - i % 2)]
    dressed(2.38, 0.42, 0.05, 1.34, 'top', '#e8a01c', '#2a3a5a', True, 0.04); [shoe(2.02 + i * 0.75, 0.2, 0.05, ['#e8e4da', '#c83a2a'][i], WHITE, False, 0.2, 0.95) for i in range(2)]
@d(48)
def casual():
    step(0.05, 0.4, 0.75, '#5a5a60'); dressed(0.5, 0.35, 0.05, 1.3, 'coat', '#2a6a5a', '#2a3a5a', False); dressed(1.02, 0.55, 0.05, 1.36, 'tee', '#d8402a', '#3a5a86')
    for i, (z, h) in enumerate(((0.35, 0.3), (0.62, 0.55), (0.35, 0.3))): box(1.55 + i * 0.32, 0.4, 0.05, 0.3, 0.34, z, WHITE, 0.6); shoe(1.55 + i * 0.32, 0.3, 0.05 + z, ['#1c6fc0', '#e8a01c', '#2a9a4a'][i], WHITE, False, 0.15, 0.85)
    dressed(2.62, 0.42, 0.05, 1.32, 'dress', '#c8407a', '#1c1c1e'); shirt(1.88, 0.62, 1.38, 0.4, '#e8e4da', ['NYC', 'ISH'], '#c8202a')

def ring(x, y, z, m, stone, r=0.02):   # stands in its slot, the stone up
    tube([(x + r * math.cos(a), y, z + r * math.sin(a)) for a in [k / 8 * 2 * pi for k in range(8)]], r * 0.16, m, 0.12, 1, cyc=True); ball(x, y, z + r * 1.35, r * 0.62, stone, 0.03, n=6, em=0.7)
def chain(x, y, z, w, h, r, c, n=0, drop=None):   # hangs from two points w apart, h deep
    n = n or int((w + 2 * h) / (r * 2.6)); [ball(x + w / 2 * math.sin(a), y - 0.01, z - h * (1 + math.cos(a)) / 2, r, c, 0.13, n=6, metal=1) for a in [(k + 0.5) / n * 2 * pi - pi for k in range(n)]]
    if drop: ball(x, y - 0.02, z - h - r * 2.4, r * 2.4, drop, 0.05, (1, 0.5, 1.1), n=8, em=0.3)
def bust(x, y, z, h, c): lathe(x, y, z, [(h * 0.21, 0), (h * 0.28, h * 0.28), (h * 0.24, h * 0.56), (h * 0.10, h * 0.75), (h * 0.09, h)], c, 0.85, sy=0.55)
@d(49)
def rings():   # a bank of trays from the sill up to the eyes, a ring in every slot
    for j in range(7):
        z, y = 0.03 + j * 0.155, 0.12 + j * 0.10; step(z + 0.02, y + 0.05, 0.13, '#5a1220' if j % 7 == 3 else '#23262e', 0.8)
        for i in range(10):
            x = 0.16 + i * 0.298; m = [GOLD, '#dfe3ea', '#dfe3ea', '#d89a78'][(i * 3 + j) % 4]; box(x, y, z + 0.02, 0.275, 0.08, 0.075, '#f4f0e6' if (i + j) % 5 else '#1c2a4a', 0.9, tilt=-0.35)
            for k in range(6): ring(x + (k - 2.5) * 0.042, y - 0.025, z + 0.10, m, ['#f8fcff', '#f8fcff', '#f8fcff', ['#5a90ff', '#f8fcff', '#e03048', '#2ab070'][(i + j) % 4]][(k + i) % 4])
    for x, w, s, c in [(0.64, 1.10, 'ENGAGEMENT RINGS', '#8a1f28'), (2.36, 0.92, 'WHOLESALE PRICES', '#18233c')]: box(x, 0.92, 1.2, w, 0.02, 0.17, c, 0.5); text(s, x, 0.905, 1.285, 0.075, '#fff0c8', 1.4)
@d(50)
def golds():   # chains by the yard on black velvet
    box(1.5, 0.75, 0, 2.96, 0.03, 1.22, '#17161a', 0.95); step(0.10, 0.22, 0.42, '#17161a', 0.9)
    for i in range(12): x = 0.18 + i * 0.24; chain(x, 0.72, 1.15, 0.15, 0.30 + 0.10 * (i % 3), [0.008, 0.012, 0.017][i * 5 % 3], GOLD if i % 4 else '#dfe3ea', drop=[None, GOLD, '#e8d070', '#d02040'][i % 4])
    for i in range(7): x = 0.28 + i * 0.407; bust(x, 0.42, 0.10, 0.42, ['#ece6da', '#26262c'][i % 2]); chain(x, 0.31, 0.45, 0.13, 0.16, [0.010, 0.014][i % 2], GOLD, drop=['#f0c040', '#e8ecf4', '#d02040'][i % 3]); chain(x, 0.32, 0.44, 0.10, 0.09, 0.006, GOLD)
    for i in range(16): x = 0.13 + i * 0.183; box(x, 0.12, 0.10, 0.16, 0.12, 0.03, '#ece6da', 0.9, tilt=-0.3); [tube([(x + dx + 0.026 * math.cos(a), 0.06, 0.16 + 0.026 * math.sin(a)) for a in [k / 8 * 2 * pi for k in range(8)]], 0.006, GOLD, 0.12, 1, cyc=True) for dx in (-0.04, 0.04)]
@d(51)
def watches():   # watches on cuffs, pearls, a clock
    for j in range(4):
        z, y = 0.05 + j * 0.24, 0.14 + j * 0.17; step(z, y + 0.05, 0.2, '#6a6e78', 0.8)
        for i in range(11):
            x = 0.17 + i * 0.266 + (j % 2) * 0.05; c = ['#dfe3ea', GOLD, '#2a2a2e', '#6a3a20'][(i * 3 + j) % 4]; lathe(x, y, z, [(0.05, 0), (0.055, 0.12)], '#f2eee4', 0.85, sy=0.7); lathe(x, y, z + 0.035, [(0.058, 0), (0.058, 0.04)], c, 0.2, 1 if (i * 3 + j) % 4 < 2 else 0, sy=0.74)
            lathe(x, y - 0.036, z + 0.056, [(0.036, 0), (0.038, 0.010), (0.034, 0.013)], c if (i * 3 + j) % 4 < 2 else '#dfe3ea', 0.15, 1, tilt=(pi / 2, 0), n=20); lathe(x, y - 0.049, z + 0.056, [(0.030, 0), (0.030, 0.002)], [WHITE, '#14161c', '#16305a', '#f2ead2'][(i + j) % 4], 0.2, tilt=(pi / 2, 0), n=20)
            [box(x + math.sin(a) * l / 2, y - 0.053, z + 0.056 + math.cos(a) * l / 2 - 0.002, 0.004 if abs(a) < 1 else l, 0.002, l if abs(a) < 1 else 0.004, GOLD if (i + j) % 4 in (1, 2) else DARK, bev=0) for a, l in ((0.0, 0.024), (1.57, 0.018))]
    for i in range(6): x = 0.3 + i * 0.48; bust(x, 0.86, 0.80, 0.42, '#1c2438'); chain(x, 0.75, 1.14, 0.14, 0.17, 0.011, '#f6f0e4', drop=None if i % 2 else '#a8c8ff'); chain(x, 0.75, 1.13, 0.11, 0.10, 0.009, '#f6f0e4')
@d(52)
def bank():   # machines in the lobby, the rates, a plant
    for x in (0.55, 1.25):
        box(x, 0.62, 0, 0.56, 0.4, 1.30, '#c8ccd0', 0.4, bev=0.02); box(x, 0.415, 1.06, 0.5, 0.03, 0.19, '#1f4a78', 0.5, em=0.6); text('CASH', x, 0.395, 1.155, 0.1, WHITE, 1.4); box(x, 0.41, 0.70, 0.34, 0.03, 0.27, '#15181c', 0.3); box(x, 0.39, 0.725, 0.29, 0.01, 0.22, '#5aa0d8', 0.3, em=0.9); text('INSERT CARD', x, 0.38, 0.84, 0.03, WHITE, 1.5); box(x, 0.38, 0.55, 0.40, 0.14, 0.035, '#9aa0a6', 0.4)
        [box(x - 0.06 + 0.045 * i, 0.33 + 0.03 * j, 0.587, 0.032, 0.02, 0.008, '#e8eaec') for i in range(4) for j in range(3)]; box(x, 0.41, 0.36, 0.28, 0.03, 0.05, '#2a2d31')
    poster(2.02, 0.5, 0.30, 0.52, 0.92, '#f2f0ea', [('SAVINGS', 0.075, '#18233c'), ('4.01%', 0.15, '#2a7a4a'), ('SOME TERMS', 0.035, '#5a5a60'), ('MANY CONDITIONS', 0.035, '#5a5a60')]); poster(2.60, 0.5, 0.30, 0.46, 0.92, '#2a5a7a', [('FREE', 0.13, WHITE), ('PEN', 0.15, '#ffd060'), ('ON A CHAIN', 0.05, WHITE)]); [box(x, 0.52, 0, 0.03, 0.03, 0.32, STEEL, 0.3, 1) for x in (1.9, 2.14, 2.5, 2.7)]; plant(2.84, 0.75, 0, 0.8)
def pack(work, out):
    import numpy as np
    from PIL import Image
    n = 52; W, H = 512, 256
    for low in (False, True):
        w, h = (W // 2, H // 2) if low else (W, H); sheet = np.zeros((h * n // 4, w * 4, 4), 'uint8')
        for i in range(n):
            a = np.asarray(Image.open(os.path.join(work, 'w%02d.png' % (i + 1))).convert('RGBA')).astype(float); f = a.shape[1] // w; a = a.reshape(h, f, w, f, 4); A = a[..., 3:] / 255; s = A.sum((1, 3)); c = (a[..., :3] * A).sum((1, 3)) / np.maximum(s, 1e-3); m = s[..., 0] / (f * f)
            k = (m > 0.02).astype(float)[..., None]; q = c * k   # the colour runs on past the edges, so nothing dark shows round them
            for _ in range(12):
                q1, k1 = np.pad(q, ((1, 1), (1, 1), (0, 0))), np.pad(k, ((1, 1), (1, 1), (0, 0))); b = q1[2:, 1:-1] + q1[:-2, 1:-1] + q1[1:-1, 2:] + q1[1:-1, :-2]; e = k1[2:, 1:-1] + k1[:-2, 1:-1] + k1[1:-1, 2:] + k1[1:-1, :-2]; u = (k < 0.5) & (e > 0); q = np.where(u, b / np.maximum(e, 1), q); k = np.where(u, 1.0, k)
            sheet[i // 4 * h:i // 4 * h + h, i % 4 * w:i % 4 * w + w] = np.concatenate([q.clip(0, 255), m[..., None] * 255], 2).round()
        p = os.path.join(out, 'windows%s.webp' % ('.low' if low else '')); Image.fromarray(sheet).save(p, quality=80, alpha_quality=80, method=6, exact=True); print(p, os.path.getsize(p) // 1024, 'KB')

if __name__ == '__main__':
    work = sys.argv[1]; os.makedirs(work, exist_ok=True)
    if sys.argv[2:3] == ['pack']: pack(work, sys.argv[3])
    else:
        for n in [int(a) for a in sys.argv[2:]] or sorted(D):
            R.seed(n * 17); scene(); D[n]()
            if os.environ.get('DRY'): continue
            bpy.context.scene.render.threads_mode = 'AUTO'; bpy.context.scene.render.filepath = os.path.join(work, 'w%02d.png' % n); bpy.ops.render.render(write_still=True); print('window', n, D[n].__name__, flush=True)
