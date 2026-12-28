"""Makes Longspur's people from Microsoft Rocketbox avatars (MIT License, Copyright (c) 2020 Microsoft). It began as a copy of
Agent 00X's tools/chars/people.py; what is different here:

  Parts. An avatar is cut in two at the base of the neck and each half is its own file: a BODY (clothes and hands) and a HEAD
  (face, neck, hair). All the men stand on one skeleton and all the women on another, so the game puts any head on any body
  of the same build and nobody in town has a twin.

  Skeleton. Longspur's own (../../js/people.js): the seventeen joints the game already posed its people by (hips spine chest
  neck head, sh el ha, th kn ft; arms HANGING at rest, every joint's axes the world's: x to the figure's left, y up, z
  forward), then toes and fifteen finger joints a hand. The avatars are modelled with the arms 45 degrees out, and the mesh
  is never re-posed: each joint is bound turned the way it stands in that pose (an upper arm: y back along the bone, x the
  elbow's hinge), so a joint left unturned in the game hangs straight down. Fingers and toes rest as they were modelled.

  Cloth that takes a colour. `a` and `b` in cast.py say which cloth of a body the game may dye: two garments a body, its
  own choice of which (a shirt and a waistcoat, a shirt and trousers, a coat). There the picture is bleached to pale cloth
  that keeps every fold, button and check, and a mask a garment says where.

  Pictures. colour.webp: RGB the cloth and skin, A the first dye's mask (on hair cards: how solid). normal.webp: R G the
  surface's tilt, B its gloss (from the avatar's specular map), A the second dye's mask; half the size.
  _mat (per vertex, 0..1): x skin, z eyeball; y and w spare.

  The throat. The skin inside a body's collar belongs to the avatar's head, and every avatar's head picture is laid out
  the same way. So the body keeps that skin's shape (`Collar`) and the game draws it from the picture of whichever head is
  on it: the open neck of a shirt is always that person's own skin.

    python -I people.py <kind> <Rocketbox Avatars folder> <out folder>        then: node pack.mjs <out folder>/<kind> <glb folder>
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
if os.environ.get('CAST_DIR'): sys.path.insert(0, os.environ['CAST_DIR'])             # another game's cast.py (../../../peoplekit/tools)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import fbx
from cast import CAST

# ---------------------------------------------------------------- the skeleton
MAIN = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR']
FING = ['t', 'i', 'm', 'r', 'p']
NAMES = MAIN + ['toL', 'toR'] + [f + str(k) + S for S in 'LR' for f in FING for k in (1, 2, 3)]
IDX = {n: i for i, n in enumerate(NAMES)}
UP = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
BIP = {'hips': 'Pelvis', 'spine': 'Spine', 'chest': 'Spine1', 'neck': 'Neck', 'head': 'Head'}
for S in 'LR':
    UP.update({'sh' + S: 'chest', 'el' + S: 'sh' + S, 'ha' + S: 'el' + S, 'th' + S: 'hips', 'kn' + S: 'th' + S, 'ft' + S: 'kn' + S, 'to' + S: 'ft' + S})
    BIP.update({'sh' + S: S + ' UpperArm', 'el' + S: S + ' Forearm', 'ha' + S: S + ' Hand', 'th' + S: S + ' Thigh', 'kn' + S: S + ' Calf', 'ft' + S: S + ' Foot', 'to' + S: S + ' Toe0'})
    for n, f in enumerate(FING):
        for k in (1, 2, 3): UP[f + str(k) + S] = 'ha' + S if k == 1 else f + str(k - 1) + S; BIP[f + str(k) + S] = '%s Finger%d%s' % (S, n, '' if k == 1 else str(k - 1))
PAR = [IDX[UP[n]] if n in UP else -1 for n in NAMES]
TO_GAME = {v: k for k, v in BIP.items()}; TO_GAME.update({'Spine2': 'chest', 'L Clavicle': 'chest', 'R Clavicle': 'chest'})
REST_AS_BOUND = set(n for n in NAMES if n[0] in FING and n[1] in '123')      # fingers: at rest as they were modelled

def unit(v): return v / max(1e-12, np.linalg.norm(v))
def unit_rows(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=1, keepdims=True))
def frame_yx(y, x):
    """axes as columns: y given, x as near as it can be"""
    y = unit(y); x = unit(x - y * np.dot(x, y)); return np.stack([x, y, np.cross(x, y)], 1)
def frame_yz(y, z):
    y = unit(y); z = unit(z - y * np.dot(z, y)); return np.stack([np.cross(y, z), y, z], 1)
def bare(b): return b.replace('Bip01', '').strip()
def game_name(b):
    n = bare(b)
    return TO_GAME.get(n) or ('hips' if n in ('', 'Footsteps', 'Root') else 'head')   # the face's bones ride on the head
def base(n): return n[:-1] if n[-1] in 'LR' else n

def load(folder):
    name = os.path.basename(folder); sc = fbx.Scene(os.path.join(folder, 'Export', name + '.fbx'))
    hi = [i for i in sc.models() if sc.obj[i].props[2] == 'Mesh' and 'hipoly' in sc.name(i)][0]; me = sc.mesh(hi)
    any_b = next(iter(me['W'].values())); M = any_b['link'] @ any_b['tr']; U = np.diag([0.01, 0.01, 0.01, 1.0])
    link = {bare(b): U @ w['link'] for b, w in me['W'].items()}
    memo = {}                                                   # bones no vertex is weighted to: from the node tree
    def world(i):
        if i == 0: return np.eye(4)
        if i not in memo: memo[i] = world(sc.parent(i)) @ sc.local(i)
        return memo[i]
    for i in sc.models():
        n = sc.name(i)
        if n.startswith('Bip01') and bare(n) not in link: link[bare(n)] = U @ world(i)
    V = (U @ M @ np.c_[me['V'], np.ones(len(me['V']))].T).T[:, :3]; NM = np.linalg.inv((U @ M)[:3, :3]).T
    lo = V[:, 1].min(); V[:, 1] -= lo
    N = (NM @ me['N'].T).T; N /= np.linalg.norm(N, axis=1, keepdims=True)
    pos = lambda b: link[b][:3, 3] - np.array([0, lo, 0])
    rot = lambda b: link[b][:3, :3] / np.linalg.norm(link[b][:3, :3], axis=0)
    me['L'] = (U @ M)[:3, :3]                                    # what turns a move in the file's own space into metres here
    return name, me, V, N, pos, rot

# ---------------------------------------------------------------- the face's moves
# Four shapes a head can make, mixed from the avatars' own blend shapes (their ..._facial.fbx), and a fifth, `effort` (a man running flat
# out or lifting: eyes narrowed, cheeks up, mouth drawn wide). A game adds each to the face at rest, as far as it likes. The left and the right are together: nobody winks.
SHAPES = {'blink': {'AK_09_EyeBlinkLeft': 1, 'AK_10_EyeBlinkRight': 1}, 'jaw': {'AK_25_JawOpen': 1}, 'smile': {'AK_44_MouthSmileLeft': 1, 'AK_45_MouthSmileRight': 1, 'AK_07_CheekSquintLeft': 0.35, 'AK_08_CheekSquintRight': 0.35},
          'brow': {'AK_03_BrowInnerUp': 0.7, 'AK_04_BrowOuterUpLeft': 0.8, 'AK_05_BrowOuterUpRight': 0.8},
          'effort': {'AK_07_CheekSquintLeft': 0.7, 'AK_08_CheekSquintRight': 0.7, 'AK_50_NoseSneerLeft': 0.6, 'AK_51_NoseSneerRight': 0.6, 'AK_01_BrowDownLeft': 0.9, 'AK_02_BrowDownRight': 0.9, 'AK_46_MouthStretchLeft': 0.4, 'AK_47_MouthStretchRight': 0.4, 'AK_19_EyeSquintLeft': 0.9, 'AK_20_EyeSquintRight': 0.9}}
def moves(folder, name, me):
    """how far each vertex moves for each of SHAPES, in metres (nothing for an avatar with no such file, or whose file is another mesh)"""
    f = os.path.join(folder, 'Export', name + '_facial.fbx')
    if not os.path.exists(f): return None
    sc = fbx.Scene(f); hi = [i for i in sc.models() if sc.obj[i].props[2] == 'Mesh' and 'hipoly' in sc.name(i)][0]; V2 = np.asarray(sc.obj[sc.kids(hi, 'Geometry')[0]].get('Vertices').props[0]).reshape(-1, 3)
    if V2.shape != me['V'].shape or np.abs(V2 - me['V']).max() > 0.01: print('  (the facial file is another mesh: no moving face)'); return None
    sh = sc.shapes({n for q in SHAPES.values() for n in q}); out = {}
    for k, q in SHAPES.items():
        d = np.zeros((len(V2), 3))
        for n, w in q.items():
            if n in sh: np.add.at(d, sh[n][0], sh[n][1] * w)
        out[k] = d @ me['L'].T
    return out

def iris(f):
    """the colour of his eyes, from the ring round the pupil (every avatar's head picture has the eye in the same place)"""
    c = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); n = len(c); y, x = np.mgrid[int(n * .90):int(n * .965), int(n * .23):int(n * .295)]; q = c[y, x]; L = lum(q); cy, cx = [float(np.median(k[L < 45])) for k in (y, x)]
    r = np.hypot(y - cy, x - cx) / n; ring = q[(r > .0085) & (r < .013)]; return [round(float(v)) for v in np.median(ring, 0)]

def even(a, p):
    """takes some of the photographer's lamps off the skin (the dark under the chin, the bright forehead): the game brings its own light, and lit twice a face looks waxy"""
    rgb = a[..., :3]; L = lum(rgb) + 1e-3; face = np.median(rgb[int(len(a) * .33):int(len(a) * .37), int(len(a) * .42):int(len(a) * .58)].reshape(-1, 3), 0); Lf = float(lum(face[None])[0]); k = len(a) / 2048
    w = (np.clip(1.6 - np.abs(rgb / rgb.sum(-1, keepdims=True).clip(1) - face / face.sum()).sum(-1) / 0.07, 0, 1) * np.clip((L / Lf - 0.22) / 0.2, 0, 1)).astype(np.float32); w[p['v'] > 0.8] = 0; w = ndimage.gaussian_filter(w, 6 * k)
    B = ndimage.gaussian_filter(L * w, 70 * k) / (ndimage.gaussian_filter(w, 70 * k) + 1e-3); g = np.clip(Lf / np.maximum(B, 8), 0.7, 1.9) ** 0.5
    a[..., :3] = rgb * (1 + (g - 1) * w)[..., None]; return a

def bind(pos, rot, V, dom):
    """where every joint is in the modelled pose (P) and how it is turned there (W, axes as columns)"""
    P = np.zeros((len(NAMES), 3)); W = np.stack([np.eye(3)] * len(NAMES)); note = {}
    for j, b in BIP.items(): P[IDX[j]] = pos(b)
    for j in ('hips', 'spine', 'chest', 'neck', 'head'): P[IDX[j]][0] = 0
    for S in 'LR':
        sh, el, ha = P[IDX['sh' + S]], P[IDX['el' + S]], P[IDX['ha' + S]]; u = unit(el - sh); v = unit(ha - el); c = -np.cross(u, v)
        hinge = unit(c) if np.linalg.norm(c) > 0.05 else frame_yx(-u, np.array([1.0, 0, 0]))[:, 0]
        W[IDX['sh' + S]] = frame_yx(-u, hinge); W[IDX['el' + S]] = frame_yx(-v, hinge)
        # the hand: fingers along -y, the thumb's side of the palm toward +z (so a hanging hand's palm faces the leg)
        mid, ix, pk = P[IDX['m1' + S]], P[IDX['i1' + S]], P[IDX['p1' + S]]; f = unit(mid - ha); W[IDX['ha' + S]] = frame_yz(-f, ix - pk)
        Wh = W[IDX['ha' + S]]; palm = Wh[:, 0] * (1 if S == 'R' else -1); across = Wh[:, 2]
        for f_ in FING:
            for k in (1, 2, 3):
                j = IDX[f_ + str(k) + S]; b = BIP[f_ + str(k) + S]
                d = unit(P[IDX[f_ + str(k + 1) + S]] - P[j]) if k < 3 else unit(rot(b)[:, 0] * np.sign(np.dot(rot(b)[:, 0], P[j] - P[PAR[j]])))
                curl = palm if f_ != 't' else unit(palm * 0.55 - across * 0.85)       # where the tip goes when the finger closes
                W[j] = frame_yz(-d, -curl)
        th, kn, ft, to = P[IDX['th' + S]], P[IDX['kn' + S]], P[IDX['ft' + S]], P[IDX['to' + S]]; u = unit(kn - th); v = unit(ft - kn); c = np.cross(u, v)
        fw = to - ft; yaw = np.arctan2(fw[0], fw[2]); cy, sy = np.cos(yaw), np.sin(yaw); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        hinge = unit(c) if np.linalg.norm(c) > 0.05 and c[0] > 0 else Ry[:, 0]
        W[IDX['th' + S]] = frame_yx(-u, hinge); W[IDX['kn' + S]] = frame_yx(-v, hinge); W[IDX['ft' + S]] = Ry; W[IDX['to' + S]] = Ry
        note[S] = {'elbow': round(float(np.degrees(np.arcsin(min(1, np.linalg.norm(np.cross(unit(el - sh), unit(ha - el))))))), 1), 'toeOut': round(float(np.degrees(yaw)), 1), 'kneeYaw': round(float(np.degrees(np.arctan2(-hinge[2], hinge[0]))), 1)}
    return P, W, note

def weights(me, n):
    ji = np.zeros((n, len(NAMES)))
    for b, w in me['W'].items(): np.add.at(ji[:, IDX[game_name(b)]], w['ix'], w['w'])
    ji[ji.sum(1) <= 0, IDX['head']] = 1                         # a few stray hair vertices carry no weight
    top = np.argsort(-ji, 1)[:, :4]; w = np.take_along_axis(ji, top, 1); w[w < 0.004] = 0; w /= w.sum(1, keepdims=True)
    return np.where(w > 0, top, 0), w

def bleed(im):
    """the nearest opaque texel's colour under every transparent one, so filtered card edges do not fringe"""
    a = np.asarray(im).copy(); ix = ndimage.distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True)
    a[..., :3] = a[..., :3][ix[0], ix[1]]; return Image.fromarray(a)

def cover(shape, uv):
    w, h = shape[1], shape[0]; m = Image.new('L', (w, h)); d = ImageDraw.Draw(m)
    for t in uv: d.polygon([(float(u) * w, (1 - float(v)) * h) for u, v in t], fill=255, outline=255)
    return np.asarray(m) > 0
def pad(a, used):
    """the cloth's and skin's own colours carried on past the edges of their pieces, so the small sizes of the picture
    (far away, and on Low) do not pick up the background as a thin line along every seam"""
    ix = ndimage.distance_transform_edt(~used, return_distances=False, return_indices=True); return a[ix[0], ix[1]]

def lum(a): return a[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)

def quat(m):
    from math import sqrt
    t = m[0, 0] + m[1, 1] + m[2, 2]
    if t > 0: s = sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]: s = sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; q = [s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]: s = sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; q = [(m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else: s = sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4, (m[1, 0] - m[0, 1]) / s]
    return (np.array(q) / np.linalg.norm(q)).tolist()

def place(uv, vt, V, dom, S):
    """for every texel of a square picture: where it is on the figure (m), and which joint it follows. At 512, then grown"""
    N = 512; P = np.zeros((N, N, 3), np.float32); J = np.full((N, N), -1); q = np.stack([uv[..., 0], 1 - uv[..., 1]], -1) * N
    for t, v in zip(q, vt):
        a, b, c = t; lo = np.maximum(np.floor(t.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(t.max(0)).astype(int) + 1, N)
        if (hi <= lo).any(): continue
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5)
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; w = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; r = 1 - u - w
        ok = (u > -.1) & (w > -.1) & (r > -.1); s = np.s_[lo[1]:hi[1], lo[0]:hi[0]]
        P[s][ok] = (u[..., None] * V[v[0]] + w[..., None] * V[v[1]] + r[..., None] * V[v[2]])[ok]; J[s][ok] = dom[v[0]]
    ix = ndimage.distance_transform_edt(J < 0, return_distances=False, return_indices=True); P = P[ix[0], ix[1]]; J = J[ix[0], ix[1]]
    k = S / N; P = np.stack([ndimage.zoom(P[..., i], k, order=1) for i in range(3)], -1); J = np.kron(J, np.ones((int(k), int(k)), int))
    return where(P[..., 0], P[..., 1], P[..., 2], J)

BASES = np.array([base(n) for n in NAMES])
def where(x, y, z, J, rgb=None):
    """what a rule in cast.py is asked about: a place on the figure (x to its left, y up, z forward, metres, as modelled: arms
    45 degrees out), the joint it follows (on('sh', 'el')), and for pictures its colour"""
    p = {'x': x, 'y': y, 'z': z, 'J': J, 'on': lambda *n: np.isin(BASES[J], n)}
    if rgb is not None: p['rgb'] = rgb
    return p

def bleach(a, w, level=206.0, keep=0.0):
    """cloth made pale, every fold and check kept: the game multiplies its dye in. keep: how much of the cloth's own colour stays"""
    L = lum(a); m = float((L * w).sum() / max(1.0, w.sum())); g = np.clip(L * (level / max(8.0, m)), 0, 255)[..., None]; c = a[..., :3] * (level / max(8.0, m))
    t = g * (1 - keep) + np.clip(c, 0, 255) * keep; a[..., :3] = a[..., :3] * (1 - w[..., None]) + t * w[..., None]; return a

def isles(used, pl):
    """the picture's separate pieces of cloth, and what each is mostly on: 'arm' 'hand' 'leg' 'foot' 'trunk'"""
    lab, n = ndimage.label(ndimage.binary_dilation(used, iterations=2)); lab = lab * used
    grp = np.full(len(NAMES), 4)
    for j, nme in enumerate(NAMES):
        b = base(nme); grp[j] = 0 if b in ('sh', 'el') else 1 if b == 'ha' or nme[0] in FING and nme[1] in '123' else 2 if b in ('th', 'kn') else 3 if b in ('ft', 'to') else 4
    g = grp[pl['J']]; cnt = np.zeros((n + 1, 5)); np.add.at(cnt, (lab.reshape(-1), g.reshape(-1)), 1); cnt[:, 1] *= 0.6      # (a sleeve with its hand on the end is a sleeve)
    kind = np.array(['arm', 'hand', 'leg', 'foot', 'trunk'])[cnt.argmax(1)]; kind[0] = 'none'
    return lab, kind

def helper():
    """(peoplekit) ../../../peoplekit/tools/sculpt.py"""
    import importlib.util; at = importlib.util.spec_from_file_location('sculpt', os.path.join(os.environ.get('CAST_DIR', HERE), 'sculpt.py')); m = importlib.util.module_from_spec(at); at.loader.exec_module(m); return m

def build(kind, root, outdir, over=None):
    spec = dict(CAST[kind]); spec.update(over or {}); folder = os.path.join(root, spec['src']); out = os.path.join(outdir, kind); os.makedirs(out, exist_ok=True)
    name, me, V, N, pos, rot = load(folder); jid, wgt = weights(me, len(V)); dom = jid[np.arange(len(jid)), wgt.argmax(1)]
    P, W, note = bind(pos, rot, V, dom)
    eye = np.zeros(len(V))
    for b, w in me['W'].items():
        if bare(b) in ('LEye', 'REye'): np.add.at(eye, w['ix'], w['w'])
    td = os.path.join(folder, 'Textures'); files = {f.lower(): os.path.join(td, f) for f in os.listdir(td)}
    def find(m, what):                                         # m015_body -> m015_body_color.tga; f110_A_head -> f110_head_color_a.tga
        pre, p = m.lower().split('_')[0], m.lower().split('_')[-1]
        c = sorted((f for f in files if f.split('_')[0] == pre and '_%s_%s' % (p, what) in f), key=len); return files[c[0]] if c else None
    part = lambda m: m.split('_')[-1].lower()
    mats = [(i, m, part(m)) for i, m in enumerate(me['mats'])]; tri = me['tris']; tm = me['tmat']
    by = {p: (i, m) for i, m, p in mats}
    size = {'body': 1024, 'head': 1024, 'opacity': 512}; size.update(spec.get('size', {}))
    neck_y = P[IDX['neck']][1] + spec.get('neck', 0.012)                         # the cut between the two parts
    # ---- the head's material is several separate pieces: the skin (face, ears, neck, down to the collar bones) and things
    # that sit on it (eyes, lashes, a cap of hair, hair lying on the shoulders). Only the SKIN is cut at the neck.
    hcor = tri[tm == by['head'][0]]; wv = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1); weld = wv[me['vert']]; e3 = weld[hcor]
    comp = connected_components(coo_matrix((np.ones(len(e3) * 2), (np.r_[e3[:, 0], e3[:, 1]], np.r_[e3[:, 1], e3[:, 2]])), shape=(wv.max() + 1,) * 2), directed=False)[1]
    eyes_y = float(V[eye > 0.5][:, 1].mean()); hvv = np.unique(me['vert'][hcor]); nose = hvv[(np.abs(V[hvv, 0]) < 0.015) & (np.abs(V[hvv, 1] - eyes_y + 0.04) < 0.025)]; nose = nose[V[nose, 2].argmax()]
    is_skin = lambda cor: comp[weld[cor[:, 0]]] == comp[wv[nose]]
    # ---- the face's colour: what counts as skin on the body, and the tone the game matches hands to
    hc = np.asarray(Image.open(find(by['head'][1], 'color')).convert('RGB')).astype(np.float32); Hh = hc.shape[0]
    face = np.median(hc[int(Hh * .33):int(Hh * .37), int(Hh * .42):int(Hh * .58)].reshape(-1, 3), 0); fc = face / face.sum()
    # The skin piece of a long-haired avatar carries on into a sheet of hair down the back. A triangle is skin only if
    # the avatar's own picture is skin-coloured there; the rest of the piece is hair and stays with the head.
    hb = ndimage.gaussian_filter(hc, (2, 2, 0)); uvh = me['UV'][hcor]; pts = np.concatenate([uvh, uvh.mean(1, keepdims=True)], 1)
    smp = hb[np.clip(((1 - pts[..., 1]) * Hh).astype(int), 0, Hh - 1), np.clip((pts[..., 0] * hb.shape[1]).astype(int), 0, hb.shape[1] - 1)]; Ls = smp.sum(-1) + 1e-3
    sk1 = (np.clip(1 - (np.abs(smp / Ls[..., None] - fc).sum(-1) - 0.05) / 0.06, 0, 1) * np.clip((Ls / face.sum() - 0.3) / 0.15, 0, 1)).mean(1) > 0.45
    sk1 |= V[me['vert'][hcor]][:, :, 2].mean(1) > P[IDX['neck']][2] - 0.02          # (only behind the neck: in front, dark skin is skin in shadow)
    flesh_at = np.zeros(int(tri.max()) + 1, bool); flesh_at[hcor[:, 0]] = sk1; flesh = lambda cor: flesh_at[cor[:, 0]]
    mv = moves(folder, name, me) if spec.get('only') != 'body' else None; EC = [pos('LEye'), pos('REye')]
    made = []
    for which in ('body', 'head'):
        if spec.get('only', which) != which: continue
        i, m = by[which]; S = size[which]; t = tri[tm == i]; uv = me['UV'][t]; vt = me['vert'][t]
        a = np.asarray(Image.open(find(m, 'color')).convert('RGB')).astype(np.float32); A = a.shape[0]
        used = cover(a.shape, uv)
        pl = place(uv, vt, V, dom, A); pl['rgb'] = a.copy(); pl['u'], pl['v'] = np.meshgrid((np.arange(A) + .5) / A, (np.arange(A) + .5) / A)
        lab, ik = isles(used, pl); pl['isle'] = lambda *k: np.isin(ik[lab], k); pl['lab'] = lab; pl['bone'] = lambda n_: P[IDX[n_]]
        pl['normal'] = lambda m=m: np.asarray(Image.open(find(m, 'normal')).convert('RGB').resize((A, A))).astype(np.float32) / 127.5 - 1      # the surface's tilt, for a rule that wants its folds
        for op in spec.get('ops', {}).get(which, []) + ([even] if which == 'head' else []): a = op(a, pl)
        wa = wb = np.zeros((A, A), np.float32); sc = None
        if which == 'head' and spec.get('sculpt') is not None:         # (peoplekit) the features are given real height and the light is taken out of the skin: ../../../peoplekit/tools/sculpt.py
            sc = helper()
            pn = place(uv, t, N, dom[me['vert']], A); H = sc.Head(np.stack([pl[k] for k in 'xyz'], -1), np.stack([pn[k] for k in 'xyz'], -1), used, EC, sum(map(ord, kind)), 'Female' in name, cover(a.shape, uv[~flesh(t) & (eye[vt].max(1) < 0.5) & is_skin(t)]) & ~cover(a.shape, uv[flesh(t)]))
            tilt = np.asarray(Image.open(find(m, 'normal')).convert('RGB')).astype(np.float32); hgt = sc.relief(H, tilt); sky = sc.ao(H, hgt); Zs = sc.zones(H, sc.fit(a), np.asarray(face, np.float32)); a = sc.delight(H, hgt, sky, a, face, Zs, spec['sculpt'])
            wa = np.asarray(Image.fromarray(sky).resize((A, A), Image.BILINEAR))      # (a head has no cloth to dye: its picture's alpha says how much sky each point sees)
        if which == 'body':
            pl['rgb'] = a.copy(); za = spec.get('a'); zb = spec.get('b')
            if za: wa = ndimage.gaussian_filter((za(pl) & used).astype(np.float32), 1.2); a = bleach(a, wa, spec.get('pale', 206.0), spec.get('keep', 0.0))
            if zb: wb = ndimage.gaussian_filter((zb(pl) & used).astype(np.float32), 1.2) * (1 - wa); a = bleach(a, wb, spec.get('paleB', spec.get('pale', 206.0)), spec.get('keepB', spec.get('keep', 0.0)))
            for op in spec.get('after', {}).get(which, []): a = op(a, pl)
            if spec.get('aw'): wa = wa * spec['aw'](pl)                  # parts of the first mask marked less strongly (peoplekit: a vest's trim)
            if spec.get('bw'): wb = wb * spec['bw'](pl)                  # how strongly each part of the second mask is marked (peoplekit tells socks from boots by it)
            if spec.get('debug', True):
                d = np.clip(a, 0, 255).copy(); d[~used] *= 0.25; d[..., 0] = d[..., 0] * (1 - 0.55 * wb); d[..., 1] = d[..., 1] * (1 - 0.5 * wa) * (1 - 0.3 * wb); d[..., 2] = d[..., 2] * (1 - 0.6 * wa)
                Image.fromarray(d.astype(np.uint8)).resize((768, 768), Image.BILINEAR).save(os.path.join(out, 'zones.jpg'), quality=85)
        col = pad(np.clip(a, 0, 255), used)
        shrink = (lambda q, n: Image.fromarray(np.clip(sc.stretch(np.asarray(q), n) + 0.5, 0, 255).astype(np.uint8))) if sc else (lambda q, n: Image.fromarray(np.asarray(q).astype(np.uint8)).resize((n, n), Image.LANCZOS))
        im = shrink(col, S).filter(ImageFilter.UnsharpMask(0.8, 40 if which == 'body' else 20, 0))
        mk = shrink(pad(wa, used) * 255, S)
        mk2 = shrink(pad(wb, used) * 255, S // 2)
        f = find(m, 'normal'); nm = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) if f else np.full((A, A, 3), (128, 128, 255), np.float32)
        f = find(m, 'specular'); sp = lum(np.asarray(Image.open(f).convert('RGB').resize((A, A), Image.BOX)).astype(np.float32)) if f else np.zeros((A, A), np.float32)
        for op in spec.get('gloss', {}).get(which, []): sp = op(sp, pl)
        nm = np.dstack([nm[..., 0], nm[..., 1], np.clip(sp * 1.6, 0, 255)]); Sn = S if sc else S // 2
        if sc: nm = sc.surface(H, nm, Zs, sky)
        nim = shrink(pad(nm, used), Sn)
        hair = by.get('opacity') if which == 'head' and 'opacity' not in spec.get('skip', []) else None
        if hair:
            So = size['opacity']; ho = Image.open(find(hair[1], 'color')).convert('RGBA'); oa = np.asarray(ho).astype(np.float32)
            for op in spec.get('ops', {}).get('opacity', []): oa = op(oa, None)
            ho = bleed(Image.fromarray(np.clip(oa, 0, 255).astype(np.uint8))).resize((So, So), Image.LANCZOS)
            atlas = np.zeros((S, S + So, 4), np.uint8); atlas[..., 3] = 255; atlas[:, :S, :3] = np.asarray(im); atlas[:, :S, 3] = np.asarray(mk); atlas[:So, S:] = np.asarray(ho)
            na = np.zeros((Sn, (S + So) * Sn // S, 4), np.uint8); na[...] = (128, 128, 40, 0); na[:, :Sn, :3] = np.asarray(nim)
        else:
            atlas = np.dstack([np.asarray(im), np.asarray(mk)]); na = np.dstack([np.asarray(nim), np.asarray(mk2.resize((Sn, Sn)))]); So = 0
        AW, AH = atlas.shape[1], atlas.shape[0]
        # ---- triangles: which mesh each goes in
        groups = {}
        cy = V[vt][:, :, 1]
        if which == 'head':
            if spec.get('shut') or not mv:                      # teeth, gums and tongue, for a mouth that never opens
                c = uv.mean(1); keep = ~((c[:, 0] < 0.26) & (c[:, 1] < 0.42) & (c[:, 1] > 0.0) & (eye[vt].max(1) < 0.5)); t = t[keep]; uv = uv[keep]; vt = vt[keep]; cy = cy[keep]
            cut = (spec.get('cut') or {}).get('head')
            if cut: k2 = ~cut(where(V[vt][:, :, 0].mean(1), cy.mean(1), V[vt][:, :, 2].mean(1), dom[vt[:, 0]]), uv.mean(1)); t = t[k2]; uv = uv[k2]; vt = vt[k2]; cy = cy[k2]
            sk_ = is_skin(t) & flesh(t); groups['Head'] = [(t[~sk_ | (cy > neck_y - 0.004).any(1)], 0, 0, S)]      # (a little of the neck is in both parts, so no head leaves a gap on any body)
            fr = sk_ & (cy.max(1) < neck_y + 0.045) & (V[vt][:, :, 2].min(1) > P[IDX['neck']][2] + 0.015); px_ = a[np.clip(((1 - uv[fr][:, :, 1]) * A).astype(int), 0, A - 1), np.clip((uv[fr][:, :, 0] * A).astype(int), 0, A - 1), :3].reshape(-1, 3)
            throat = np.median(px_, 0) if len(px_) > 30 else face
            if hair: groups['Hair'] = [(tri[tm == hair[0]], S, 0, So)]
        else:
            cut = (spec.get('cut') or {}).get('body')
            if cut: k2 = ~cut(where(V[vt][:, :, 0].mean(1), cy.mean(1), V[vt][:, :, 2].mean(1), dom[vt[:, 0]]), uv.mean(1)); t = t[k2]
            groups['Body'] = [(t, 0, 0, S)]
            # the skin inside this body's collar: drawn with whichever head is on it, from that head's picture (every
            # avatar's head is laid out the same way), so the throat and the open neck of a shirt are that person's
            # own skin. Not so at the back of the neck, where one head's picture has skin and another's has hair: there
            # the game uses the head's plain skin colour instead (_mat.y says how much).
            hy = V[me['vert'][hcor]][:, :, 1]; cl = hcor[is_skin(hcor) & flesh(hcor) & (hy < neck_y + 0.010).any(1)]
            # (of that, only what joins on to the front of the throat: a few skin-coloured scraps of the hair's sheet are left lying about)
            if len(cl):
                e4 = weld[cl]; c2 = connected_components(coo_matrix((np.ones(len(e4) * 2), (np.r_[e4[:, 0], e4[:, 1]], np.r_[e4[:, 1], e4[:, 2]])), shape=(wv.max() + 1,) * 2), directed=False)[1]
                cv = me['vert'][cl]; front = cv[np.abs(V[cv][:, :, 0]) < 0.03]; cl = cl[c2[weld[cl[:, 0]]] == c2[wv[front[V[front, 2].argmax()]]]]
            groups['Collar'] = [(cl, 0, 0, 1)]
        meshes = []
        for gname, parts in groups.items():
            cols = []
            for tt, ox, oy, sz in parts:
                if not len(tt): continue
                c = tt.reshape(-1); vv = me['vert'][c]; u2 = me['UV'][c].copy(); u2[:, 1] = 1 - u2[:, 1]
                au = np.c_[(ox + np.clip(u2[:, 0], 0.5 / sz, 1 - 0.5 / sz) * sz) / AW, (oy + np.clip(u2[:, 1], 0.5 / sz, 1 - 0.5 / sz) * sz) / AH] if gname != 'Collar' else np.clip(helper().warp(u2) if spec.get('warp') else u2, 0.002, 0.998)
                mt = np.zeros((len(vv), 4), np.float32)
                if gname == 'Collar': mt[:, 0] = 1; mt[:, 1] = np.clip((P[IDX['neck']][2] - 0.005 - V[vv][:, 2]) / 0.03, 0, 1)
                elif gname in ('Body', 'Head'):
                    px = np.clip((u2[:, 0] * A).astype(int), 2, A - 3); py = np.clip((u2[:, 1] * A).astype(int), 2, A - 3)
                    near = np.mean([a[py + dy, px + dx, :3] for dx in (-2, 0, 2) for dy in (-2, 0, 2)], 0); L = near.sum(1) + 1e-3
                    d = np.abs(near / L[:, None] - fc).sum(1); bright = L / face.sum(); skin = np.clip(1 - (d - 0.05) / 0.06, 0, 1) * np.clip((bright - 0.3) / 0.15, 0, 1)
                    hw = np.isin(BASES[dom[vv]], ('ha', 'el', 'neck', 'head') + tuple(f + k for f in FING for k in '123') + (('kn', 'th', 'sh', 'chest', 'ft') if spec.get('bare') else ()))
                    if sc: skin = np.where(sc.look(H.skin, u2) > 0.5, 1 - np.clip(sc.look(np.maximum(Zs['scalp'], Zs['beard']), u2), 0, 1), skin)
                    skin = skin * hw; sk = spec.get('skin')
                    if sk is not None: skin = skin * sk(where(V[vv][:, 0], V[vv][:, 1], V[vv][:, 2], dom[vv], near))
                    mt[:, 0] = skin; mt[:, 2] = (eye[vv] > 0.5) * 1.0
                    if spec.get('zone') and gname == 'Body': mt[:, 3] = spec['zone'](u2[:, 0], u2[:, 1])         # which garment (peoplekit)
                cols.append((vv, au, mt, N[c]))
            if not cols: continue
            vv = np.concatenate([c[0] for c in cols]); u3 = np.concatenate([c[1] for c in cols]); mt = np.concatenate([c[2] for c in cols]); nn = np.concatenate([c[3] for c in cols])
            if gname == 'Hair':                                         # lit as one head of hair, not as a pile of flat cards facing every way: mostly the
                o = unit_rows(V[vv] - (P[IDX['head']] + [0, 0.07, 0.01]))   # way out from the middle of the skull, with a little of each card's own tilt
                nn = unit_rows(o + 0.4 * nn * np.where((nn * o).sum(1, keepdims=True) < 0, -1, 1))
            key = np.c_[vv, np.round(u3 * 32768).astype(np.int64), np.round(nn * 128).astype(np.int64)]
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            made_ = {'name': gname, 'pos': V[vv[first]], 'nrm': nn[first], 'uv': u3[first], 'mat': mt[first], 'jnt': jid[vv[first]], 'wgt': wgt[vv[first]], 'idx': inv.reshape(-1), 'mv': {k_: d_[vv[first]] for k_, d_ in mv.items()} if mv and gname == 'Head' else None}
            if sc and gname == 'Head': made_['uv'] = made_['uv'] * [AW / S, AH / S]; made_ = sc.shape(H, hgt, made_, EC, float(neck_y), scalp=Zs["scalp"]); made_['uv'] = sc.warp(made_['uv']) * [S / AW, S / AH]
            meshes.append(made_)
        # ---- joints
        J = []
        for j, n in enumerate(NAMES):
            p = PAR[j]; t3 = P[j] if p < 0 else W[p].T @ (P[j] - P[p]); R = W[j] if p < 0 else W[p].T @ W[j]; M = np.eye(4); M[:3, :3] = W[j]; M[:3, 3] = P[j]
            J.append({'name': n, 'parent': p, 't': np.round(t3, 6).tolist(), 'q': np.round(quat(R), 7).tolist() if n in REST_AS_BOUND else [0, 0, 0, 1], 'ibm': np.linalg.inv(M).T.reshape(-1).astype('f4').tolist()})
        thigh = float(np.linalg.norm(P[IDX['knL']] - P[IDX['thL']])); shin = float(np.linalg.norm(P[IDX['ftL']] - P[IDX['knL']])); ankle = float(P[IDX['ftL']][1])
        man = {'kind': kind, 'part': which, 'src': name, 'woman': bool(spec.get('woman', 'Female' in name)), 'h': round(float(V[:, 1].max()), 4), 'tone': [round(float(c)) for c in face], 'joints': J,
               'hipY': round(ankle + shin + thigh + float(P[IDX['hips']][1] - P[IDX['thL']][1]), 4), 'thigh': round(thigh, 4), 'shin': round(shin, 4), 'ankle': round(ankle, 4), 'neckY': round(float(neck_y), 4), 'meshes': []}
        if sc: man['sculpt'] = 1
        if which == 'head':
            e0 = V[eye > 0.5]; hd = P[IDX['head']]; el, er = e0[e0[:, 0] > 0].mean(0) - hd, e0[e0[:, 0] < 0].mean(0) - hd
            man['eyes'] = [round(float((el[0] - er[0]) / 2), 4), round(float((el[1] + er[1]) / 2), 4), round(float((el[2] + er[2]) / 2), 4)]; man['uS'] = round(S / AW, 4); man['iris'] = iris(find(m, 'color')); man['ball'] = [[round(float(c), 4) for c in e_] for e_ in EC]; man['throat'] = [round(float(c)) for c in throat]
            hv = np.unique(me['vert'][groups['Head'][0][0].reshape(-1)]); HV = V[hv] - hd; br = man['eyes'][1] + 0.035      # the skull, from the brow up: what a hat has to fit
            ring = HV[(HV[:, 1] > br) & (HV[:, 1] < br + 0.03)]
            man['skull'] = {'top': round(float(HV[:, 1].max()), 4), 'brow': round(float(br), 4), 'x': round(float(np.abs(ring[:, 0]).max()), 4), 'zf': round(float(ring[:, 2].max()), 4), 'zb': round(float(ring[:, 2].min()), 4),
                            'ear': round(float(np.abs(HV[(HV[:, 1] > man['eyes'][1] - 0.03) & (HV[:, 1] < br)][:, 0]).max()), 4), 'chin': round(float(HV[HV[:, 2] > 0.03][:, 1].min()), 4)}
            for m_ in meshes:                                     # the moves as numbers from -1 to 1, and how many metres 1 is
                if m_['mv']: man['moves'] = {k_: round(float(np.abs(d_).max()) + 1e-6, 5) for k_, d_ in m_['mv'].items()}; m_['mv'] = np.stack([np.c_[m_['mv'][k_] / man['moves'][k_], (m_['mv']['effort'][:, c_] / man['moves']['effort'] if c_ < 3 else np.zeros(len(m_['pos'])))] for c_, k_ in enumerate(('blink', 'jaw', 'smile', 'brow'))], 1)
        with open(os.path.join(out, which + '.bin'), 'wb') as f:
            for m_ in meshes:
                e = {'name': m_['name'], 'n': len(m_['pos']), 'tris': len(m_['idx']) // 3, 'at': {}}
                for k2, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4'), ('idx', 'u4')): e['at'][k2] = f.tell(); f.write(np.ascontiguousarray(m_[k2]).astype(ty).tobytes())
                if m_['mv'] is not None: e['at']['mv'] = f.tell(); f.write(np.ascontiguousarray(m_['mv']).astype('f4').tobytes())       # n x 4 shapes x 4
                man['meshes'].append(e)
        Image.fromarray(atlas).save(os.path.join(out, which + '_color.webp'), quality=spec.get('q', 80), method=6, alpha_quality=80, exact=True)
        Image.fromarray(na).save(os.path.join(out, which + '_normal.webp'), quality=86 if sc else 82, method=6, alpha_quality=70, exact=True); json.dump(man, open(os.path.join(out, which + '.json'), 'w'))
        # the same two pictures at half size, for phones and slow computers (colour and mask are halved apart: an image
        # library that halves them together throws away the colour wherever the mask is nought)
        half = lambda x: np.dstack([np.asarray(Image.fromarray(np.ascontiguousarray(x[..., :3])).resize((x.shape[1] // 2, x.shape[0] // 2), Image.LANCZOS)), np.asarray(Image.fromarray(np.ascontiguousarray(x[..., 3])).resize((x.shape[1] // 2, x.shape[0] // 2), Image.LANCZOS))])
        Image.fromarray(half(atlas)).save(os.path.join(out, which + '_color_s.webp'), quality=spec.get('q', 80), method=6, alpha_quality=80, exact=True)
        Image.fromarray(half(na)).save(os.path.join(out, which + '_normal_s.webp'), quality=82, method=6, alpha_quality=70, exact=True)
        made.append('%s %dx%d %s dye %.2f %.2f webp %d+%d KB' % (which, AW, AH, [(m_['name'], m_['n'], m_['tris']) for m_ in man['meshes']], float(wa.mean()), float(wb.mean()), os.path.getsize(os.path.join(out, which + '_color.webp')) // 1024, os.path.getsize(os.path.join(out, which + '_normal.webp')) // 1024))
    print(kind, name, 'h %.3f hips %.3f neck %.3f' % (float(V[:, 1].max()), P[IDX['hips']][1], neck_y), 'skin %d of %d head triangles' % (int((is_skin(hcor) & flesh(hcor)).sum()), len(hcor)), note['L'], 'tone', [round(float(c)) for c in face], *made)

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4]) if len(sys.argv) > 4 else None)
