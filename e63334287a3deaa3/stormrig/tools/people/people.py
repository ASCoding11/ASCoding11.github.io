"""Makes Stormrig's people from Microsoft Rocketbox avatars (MIT License, Copyright (c) 2020 Microsoft). A copy of Agent 00X's
tools/chars/people.py that also takes spectacles (a second see-through texture) and masks; the notes below are its own.

Each person is one skinned mesh with one texture atlas, bound to the game's own 67-joint skeleton (skeleton.json; the face has 14 more) so
that every clip in the motion library (tools/anims) plays on them, plus the hair cards.

  Binding. The mesh stays exactly in the pose it was modelled in (arms 45 degrees down, elbows and knees a touch bent).
  Each game joint takes the place of its Biped bone and is turned the way the game's joint would be turned in that same
  pose: along the bone (Y), and about its own hinge (X, bending positive), both measured on the Biped. Skinning only
  depends on the joint matrices, so nothing is re-posed or resampled. The turn from each Biped bone to its game joint
  is kept with the rig (rig.py), so Rocketbox's own motion clips play on these bodies exactly as they were made.
  Textures. Body, head and gear go into one atlas; `ops` recolours cloth and paints out lettering and flags.
  _mat (per vertex, 0..1): x skin, y gloss (from the specular map), z eyeball (one half: the inside of the mouth), w cloth that may take a tint.
  The face. The avatars come with 28 small bones in the face. FACE gathers them into 14 joints of our own after the 67 (no
  clip knows them; js/face.js moves them): each hangs on the head, stands upright in the bind pose, and turns or slides
  about the place named last. `blink` in the rig says how far an upper lid has to turn until it meets the lower one.

    python -I people.py <kind> <Rocketbox Avatars folder> <out folder>        then: node pack.mjs <out folder>/<kind>
"""
import io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import fbx
from cast import CAST

SK = json.load(open(os.path.join(HERE, 'skeleton.json')))
NAMES = SK['names']; IDX = {n: i for i, n in enumerate(NAMES)}; PAR = SK['parents']; REFW = np.array(SK['W']); REFP = np.array(SK['P'])
B = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'Head': 'Head'}
for s, S in (('l', 'L'), ('r', 'R')):
    B.update({'clavicle_' + s: S + ' Clavicle', 'upperarm_' + s: S + ' UpperArm', 'lowerarm_' + s: S + ' Forearm', 'hand_' + s: S + ' Hand',
              'thigh_' + s: S + ' Thigh', 'calf_' + s: S + ' Calf', 'foot_' + s: S + ' Foot', 'ball_' + s: S + ' Toe0'})
    for f, k in (('thumb', 0), ('index', 1), ('middle', 2), ('ring', 3), ('pinky', 4)):
        for j in range(3): B['%s_0%d_%s' % (f, j + 1, s)] = '%s Finger%d%s' % (S, k, '' if j == 0 else str(j))
TO_GAME = {v: k for k, v in B.items()}
FACE = [('jaw', 'Head', {'MJaw': 1, 'MTongue': 1, 'LMasseter': .5, 'RMasseter': .5}, 'MJaw'),
        ('lip_b', 'jaw', {'MBottomLip': 1, 'LMouthBottom': 1, 'RMouthBottom': 1}, 'MBottomLip'), ('lip_t', 'Head', {'MUpperLip': 1, 'LUpperlip': 1, 'RUpperlip': 1}, 'MUpperLip'),
        ('corner_l', 'Head', {'LMouthCorner': 1}, 'LMouthCorner'), ('corner_r', 'Head', {'RMouthCorner': 1}, 'RMouthCorner'),
        ('eye_l', 'Head', {'LEye': 1}, 'LEye'), ('eye_r', 'Head', {'REye': 1}, 'REye'), ('lid_l', 'Head', {'LEyeBlinkTop': 1}, 'LEye'), ('lid_r', 'Head', {'REyeBlinkTop': 1}, 'REye'),
        ('lidb_l', 'Head', {'LEyeBlinkBottom': 1}, 'LEye'), ('lidb_r', 'Head', {'REyeBlinkBottom': 1}, 'REye'),
        ('brow_m', 'Head', {'MMiddleEyebrow': 1, 'LInnerEyebrow': 1, 'RInnerEyebrow': 1}, 'MMiddleEyebrow'), ('brow_l', 'Head', {'LOuterEyebrow': 1}, 'LOuterEyebrow'), ('brow_r', 'Head', {'ROuterEyebrow': 1}, 'ROuterEyebrow')]
NJ = len(NAMES) + len(FACE); FIX = {f[0]: len(NAMES) + i for i, f in enumerate(FACE)}; FACE_OF = {b: (FIX[f[0]], k) for f in FACE for b, k in f[2].items()}

def unit(v): return v / np.linalg.norm(v)
def unit_rows(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=1, keepdims=True))
def frame(y, x):
    y = unit(y); x = unit(x - y * np.dot(x, y)); return np.stack([x, y, np.cross(x, y)], 1)
def bare(b): return b.replace('Bip01', '').strip()
def game_name(b):
    n = bare(b)
    return TO_GAME.get(n) or ('pelvis' if n in ('', 'Footsteps', 'Root') else 'Head')   # the face's bones ride on the head

def bind(sc, me):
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
    rot = lambda b: link[b][:3, :3] / np.linalg.norm(link[b][:3, :3], axis=0)
    pos = lambda b: link[b][:3, 3] - np.array([0, lo, 0])
    W = REFW.copy(); P = REFP.copy()
    for j, b in B.items(): P[IDX[j]] = pos(b)
    P[IDX['root']] = 0
    for s, S in (('l', 'L'), ('r', 'R')):
        up, fo, ha = pos(S + ' UpperArm'), pos(S + ' Forearm'), pos(S + ' Hand')
        hinge = np.cross(unit(fo - up), unit(ha - fo))
        W[IDX['upperarm_' + s]] = frame(fo - up, hinge); W[IDX['lowerarm_' + s]] = frame(ha - fo, hinge)
        W[IDX['clavicle_' + s]] = frame(up - pos(S + ' Clavicle'), np.array([0, 0, 1.0]))
        def hand(p): return frame(p['m'] - p['h'], np.cross(p['m'] - p['h'], p['i'] - p['p']))
        rp = {'h': REFP[IDX['hand_' + s]], 'm': REFP[IDX['middle_01_' + s]], 'i': REFP[IDX['index_01_' + s]], 'p': REFP[IDX['pinky_01_' + s]]}
        bp = {'h': ha, 'm': pos(S + ' Finger2'), 'i': pos(S + ' Finger1'), 'p': pos(S + ' Finger4')}
        W[IDX['hand_' + s]] = hand(bp) @ hand(rp).T @ REFW[IDX['hand_' + s]]
        for f, n in (('thumb', 0), ('index', 1), ('middle', 2), ('ring', 3), ('pinky', 4)):
            for q in range(3):
                R = rot('%s Finger%d%s' % (S, n, '' if q == 0 else str(q))); W[IDX['%s_0%d_%s' % (f, q + 1, s)]] = frame(R[:, 0], R[:, 2])
        th, ca, fo2 = P[IDX['thigh_' + s]], P[IDX['calf_' + s]], P[IDX['foot_' + s]]
        hinge = np.cross(unit(ca - th), unit(fo2 - ca))
        if hinge[0] < 0.02 or np.linalg.norm(hinge) < 0.02: hinge = np.array([1.0, 0, 0])
        W[IDX['thigh_' + s]] = frame(ca - th, hinge); W[IDX['calf_' + s]] = frame(fo2 - ca, hinge)
        fw = rot(S + ' Foot')[:, 1]; yaw = np.arctan2(fw[0], fw[2]); c, q = np.cos(yaw), np.sin(yaw); Ry = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]])
        W[IDX['foot_' + s]] = Ry @ REFW[IDX['foot_' + s]]; W[IDX['ball_' + s]] = Ry @ REFW[IDX['ball_' + s]]
    turn = {j: rot(b).T @ W[IDX[j]] for j, b in B.items()}          # from the Biped bone's frame to the game joint's
    pivot = np.array([pos(f[3]) for f in FACE])
    return V, NM, W, P, turn, pivot

def finish(P, W, V, jid, wgt):
    dom = jid[np.arange(len(jid)), wgt.argmax(1)]
    for j, n in enumerate(NAMES):
        p = PAR[j]
        if 'leaf' in n:
            d = W[p][:, 1]; m = dom == p; L = ((V[m] - P[p]) @ d).max() if m.any() else 0.025
            P[j] = P[p] + d * L; W[j] = W[p] @ REFW[p].T @ REFW[j]
        elif n.startswith('weapon'): P[j] = P[p] + W[p] @ (REFW[p].T @ (REFP[j] - REFP[p])); W[j] = W[p] @ REFW[p].T @ REFW[j]
    return P, W

def weights(me, n):
    ji = np.zeros((n, NJ))
    for b, w in me['W'].items():
        f, k = FACE_OF.get(bare(b), (0, 0)); np.add.at(ji[:, IDX[game_name(b)]], w['ix'], np.asarray(w['w']) * (1 - k))
        if k: np.add.at(ji[:, f], w['ix'], np.asarray(w['w']) * k)
    ji[ji.sum(1) <= 0, IDX['Head']] = 1                         # a few stray hair vertices carry no weight
    top = np.argsort(-ji, 1)[:, :4]; w = np.take_along_axis(ji, top, 1); w[w < 0.004] = 0; w /= w.sum(1, keepdims=True)
    return np.where(w > 0, top, 0), w

def lids(V, jid, wgt, pivot):
    """how far (radians) the upper lids turn about the eye until their edge meets that of the lower ones, which come up a quarter as far"""
    def w(j): return (wgt * (jid == j)).sum(1)
    def turned(v, k, c, a): d = v - c; y = d[:, 1] * np.cos(a) - d[:, 2] * np.sin(a); z = d[:, 1] * np.sin(a) + d[:, 2] * np.cos(a); return v[:, 1] + k * (y - d[:, 1])
    out = []
    for s in 'lr':
        c = pivot[FIX['eye_' + s] - len(NAMES)]; a, b = w(FIX['lid_' + s]), w(FIX['lidb_' + s]); u, d = np.where((a > .4) & (V[:, 2] > c[2]))[0], np.where((b > .2) & (V[:, 2] > c[2]))[0]
        def gap(t):
            yu, yd = turned(V[u], a[u], c, t), turned(V[d], b[d], c, -t * .25); g = []
            for q in np.linspace(-.007, .007, 5): i, j = np.abs(V[u, 0] - c[0] - q) < .003, np.abs(V[d, 0] - c[0] - q) < .003; g += [yu[i].min() - yd[j].max()] if i.any() and j.any() else []
            return np.mean(g)
        out.append(next((t for t in np.linspace(0, 1.6, 161) if gap(t) < .0003), 1.6))
    return round(float(np.mean(out)), 3)

def strip(uv, w):
    """which triangles join the head to an upper lid: some corners stay (uv: their places in the picture, w: how much each goes with the lid), others go, and those lie lower"""
    lo, hi = w < .15, w > .3; y = uv[..., 1]; return lo.any(1) & hi.any(1) & ((y * lo).sum(1) / np.maximum(lo.sum(1), 1) > (y * hi).sum(1) / np.maximum(hi.sum(1), 1))

def bleed(im):
    """the nearest opaque texel's colour under every transparent one, so filtered card edges do not fringe"""
    a = np.asarray(im).copy(); ix = ndimage.distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True)
    a[..., :3] = a[..., :3][ix[0], ix[1]]; return Image.fromarray(a)

def pad(im, uv):
    """the cloth's and skin's own colours carried on past the edges of their pieces, so the small sizes of the texture
    (far away, and on Low) do not pick up the light background as a thin line along every seam"""
    w, h = im.size; m = Image.new('L', (w, h)); d = ImageDraw.Draw(m)
    for t in uv: d.polygon([(float(u) * w, (1 - float(v)) * h) for u, v in t], fill=255, outline=255)
    ix = ndimage.distance_transform_edt(np.asarray(m) == 0, return_distances=False, return_indices=True)
    return Image.fromarray(np.asarray(im)[ix[0], ix[1]])

def lum(a): return a[..., :3] @ np.array([0.299, 0.587, 0.114])

def quat(m):
    from math import sqrt
    t = m[0, 0] + m[1, 1] + m[2, 2]
    if t > 0: s = sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]: s = sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; q = [s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    elif m[1, 1] > m[2, 2]: s = sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; q = [(m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    else: s = sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; q = [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4, (m[1, 0] - m[0, 1]) / s]
    return (np.array(q) / np.linalg.norm(q)).tolist()

def read(folder):
    """one avatar, bound to the skeleton: mesh, vertices, normals, joints' turns and places, face pivots, weights, which vertices are eyeball, textures"""
    sc = fbx.Scene(os.path.join(folder, 'Export', os.path.basename(folder) + '.fbx'))
    hi = [i for i in sc.models() if sc.obj[i].props[2] == 'Mesh' and 'hipoly' in sc.name(i)][0]; me = sc.mesh(hi)
    V, NM, W, P, turn, pivot = bind(sc, me); jid, wgt = weights(me, len(V)); P, W = finish(P, W, V, jid, wgt); eye = np.zeros(len(V)); td = os.path.join(folder, 'Textures')
    for b, w in me['W'].items():
        if bare(b) in ('LEye', 'REye'): np.add.at(eye, w['ix'], w['w'])
    return me, V, unit_rows((NM @ me['N'].T).T), W, P, turn, pivot, jid, wgt, eye, {f.lower(): os.path.join(td, f) for f in os.listdir(td)}

def graft(a, b):
    """somebody else's head on this body: their face with its joints and its picture, set where this one's head joint is"""
    me, V, N, W, P, turn, _, jid, wgt, eye, files = a; m2, V2, N2, _, P2, _, pv2, j2, w2, e2, f2 = b; d = P[IDX['Head']] - P2[IDX['Head']]
    h, h2 = (next(i for i, m in enumerate(q['mats']) if m.lower().endswith('_head')) for q in (me, m2)); t, u = me['tris'][me['tmat'] != h], m2['tris'][m2['tmat'] == h2]
    n, c = len(V), len(me['vert']); gone = np.setdiff1d(np.arange(n), me['vert'][t]); jid[gone] = IDX['Head']; wgt[gone] = [1, 0, 0, 0]
    me.update(vert=np.r_[me['vert'], m2['vert'] + n], UV=np.r_[me['UV'], m2['UV']], tris=np.r_[t, u + c], tmat=np.r_[me['tmat'][me['tmat'] != h], np.full(len(u), h)], mats=[m2['mats'][h2] if i == h else m for i, m in enumerate(me['mats'])])
    files.update({f: p for f, p in f2.items() if f.startswith(m2['mats'][h2].lower())})
    return me, np.r_[V, V2 + d], np.r_[N, N2], W, P, turn, pv2 + d, np.r_[jid, j2], np.r_[wgt, w2], np.r_[eye * 0, e2], files

def build(kind, root, outdir, over=None):
    spec = dict(CAST[kind]); spec.update(over or {}); folder = os.path.join(root, spec['src']); name = os.path.basename(folder); out = os.path.join(outdir, kind); os.makedirs(out, exist_ok=True)
    got = read(folder)
    if spec.get('head'): got = graft(got, read(os.path.join(root, spec['head']))); name += ' with the head of ' + os.path.basename(spec['head'])
    me, V, N, W, P, turn, pivot, jid, wgt, eye, files = got
    # ---- textures
    def find(m, what):
        c = sorted((f for f in files if f.startswith(m.lower() + '_' + what) or f.startswith(m.lower() + '_opacity_' + what)), key=len); return files[c[0]] if c else None
    part = lambda m: m.split('_', 1)[1].lower().replace('glasses', 'glasses_opacity')   # (the spectacles' own see-through texture)
    size = {'body': 1024, 'head': 512, 'opacity': 512, 'equipment': 512, 'helmet': 512, 'pistol': 256, 'mask': 512, 'tools': 512, 'flashlight': 128, 'glasses_opacity': 256}; size.update(spec.get('size', {}))
    skip = spec.get('skip', []); mats = [(i, m, part(m)) for i, m in enumerate(me['mats']) if part(m) not in skip]
    rects = {}; bw = size['body']; x, y, cw = bw, 0, 0
    for i, m, p in sorted(mats, key=lambda t: -size[t[2]]):
        im = Image.open(find(m, 'color')); w = size[p]; h = int(w * im.size[1] / im.size[0])
        if p == 'body': rects[p] = (0, 0, w, h); continue
        if y + h > bw: x += cw; y = 0; cw = 0
        rects[p] = (x, y, w, h); y += h; cw = max(cw, w)
    AW, AH = max(r[0] + r[2] for r in rects.values()), max(r[1] + r[3] for r in rects.values())
    atlas = np.zeros((AH, AW, 4), np.uint8); atlas[..., 3] = 255; nrm = np.zeros((AH // 2, AW // 2, 3), np.uint8); nrm[...] = (128, 128, 255); full = {}
    for i, m, p in mats:
        x, y, w, h = rects[p]; im = Image.open(find(m, 'color')); a = np.asarray(im.convert('RGBA')).astype(np.float32)
        for op in spec.get('ops', {}).get(p, []): a = op(a)
        if p == 'head':                                            # inside the mouth it is dark red; the teeth (the only pale things there) less dark
            h_, w_ = a.shape[:2]
            for y0, x0, x1 in ((.615, 0, .139), (.82, .139, .2)): r = a[int(h_ * y0):, int(w_ * x0):int(w_ * x1), :3]; k = np.clip((r[..., 2:] - 48) / 46, 0, 1); k = k * k * (3 - 2 * k); r *= np.array([.95, .46, .46]) * (1 - k) + np.array([.80, .76, .72]) * k
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); full[p] = np.asarray(im); uv = me['UV'][me['tris'][me['tmat'] == i]]
        if p.endswith('opacity'): im = bleed(im).resize((w, h), Image.LANCZOS); atlas[y:y + h, x:x + w] = np.asarray(im)
        else:
            im = pad(im.convert('RGB'), uv).resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 40, 0)); atlas[y:y + h, x:x + w, :3] = np.asarray(im)
            f = find(m, 'normal')
            if f: nrm[y // 2:(y + h) // 2, x // 2:(x + w) // 2] = np.asarray(pad(Image.open(f).convert('RGB'), uv).resize((w // 2, h // 2), Image.LANCZOS))
    # ---- the upper lids. A shut lid is the narrow strip between its crease and its lashes, pulled down over the eye. As modelled it faces
    # the floor, and in the picture it is a pixel high and full of lashes: a dark hole. It faces out from the eye instead, and wears the
    # skin just above the crease, mirrored
    hm = next(i for i, m, p in mats if p == 'head')
    for s in 'lr':
        w_ = (wgt * (jid == FIX['lid_' + s])).sum(1); k = np.clip(w_ / .5, 0, 1)[me['vert']][:, None]; N = unit_rows(N * (1 - k) + unit_rows(V[me['vert']] - pivot[FIX['eye_' + s] - len(NAMES)]) * k)
        rows = np.where(me['tmat'] == hm)[0]; rows = rows[strip(me['UV'][me['tris'][rows]], w_[me['vert'][me['tris'][rows]]])]
        for r in rows:
            c = me['tris'][r]; lo = w_[me['vert'][c]] < .15; top = me['UV'][c[lo]][:, 1].mean() + .007
            for j in np.where(~lo)[0]: me['UV'] = np.r_[me['UV'], [[me['UV'][c[j], 0], top]]]; me['vert'] = np.r_[me['vert'], me['vert'][c[j]]]; N = np.r_[N, N[c[j]][None]]; me['tris'][r, j] = len(N) - 1
    # ---- per-vertex material: skin from the colour of the face, gloss from the specular map
    hm = [t for t in mats if t[2] == 'head'][0]; hc = full['head'].astype(np.float32); H = hc.shape[0]
    face = hc[int(H * .33):int(H * .37), int(H * .42):int(H * .58), :3].reshape(-1, 3); face = np.median(face, 0); fc = face / face.sum()
    tri = me['tris']; groups = {'Body': [], 'Hair': []}
    for i, m, p in mats:
        t = tri[me['tmat'] == i]; uv = me['UV'][t]                 # (T,3,2), v up
        if p == 'head':                                            # teeth, gums and tongue: last in the list, only in the full model, and not at all behind a mask
            c = uv.max(1); q = (((c[:, 0] < .139) & (c[:, 1] < .385)) | ((c[:, 0] < .2) & (c[:, 1] < .18))) & (uv.min((1, 2)) > 0) & (eye[me['vert'][t]].max(1) < .5); mouth = t[q]; mp = (p, m, mouth); t = t[~q]
        groups['Hair' if p.endswith('opacity') else 'Body'].append((p, m, t))
    if spec.get('mouth', True): groups['Body'].append(mp)
    else: mouth = mouth[:0]
    meshes = []
    for gname, parts in groups.items():
        cols = [];
        for p, m, t in parts:
            c = t.reshape(-1); vv = me['vert'][c]; uv = me['UV'][c].copy(); uv[:, 1] = 1 - uv[:, 1]; x, y, w, h = rects[p]
            au = np.c_[(x + np.clip(uv[:, 0], 0.5 / w, 1 - 0.5 / w) * w) / AW, (y + np.clip(uv[:, 1], 0.5 / h, 1 - 0.5 / h) * h) / AH]
            col = full[p].astype(np.float32); S = col.shape; px = np.clip((uv[:, 0] * S[1]).astype(int), 2, S[1] - 3); py = np.clip((uv[:, 1] * S[0]).astype(int), 2, S[0] - 3)
            near = np.mean([col[py + dy, px + dx, :3] for dx in (-2, 0, 2) for dy in (-2, 0, 2)], 0); L = near.sum(1) + 1e-3
            d = np.abs(near / L[:, None] - fc).sum(1); bright = L / face.sum(); skin = np.clip(1 - (d - 0.05) / 0.06, 0, 1) * np.clip((bright - 0.3) / 0.15, 0, 1)
            hw = np.zeros(len(vv))
            for b in ('hand', 'lowerarm', 'thumb', 'index', 'middle', 'ring', 'pinky', 'neck', 'Head') + (('calf', 'thigh', 'upperarm', 'spine_03', 'clavicle', 'foot') if spec.get('bare') else ()):
                for j, n in enumerate(NAMES):
                    if n.startswith(b): hw += ((jid[vv] == j) * wgt[vv]).sum(1)
            hw += ((jid[vv] >= len(NAMES)) * wgt[vv]).sum(1); skin = skin * (hw > 0.4) if p in ('body', 'head') else skin * 0
            if t is mouth: skin = skin * 0 + 1                                  # (wet and red, and nothing of the sheen cloth has)
            f = find(m, 'specular'); gl = np.zeros(len(vv))
            if f: sp = lum(np.asarray(Image.open(f).convert('RGB').resize((256, 256), Image.BOX)).astype(np.float32)); gl = sp[np.clip((uv[:, 1] * 256).astype(int), 0, 255), np.clip((uv[:, 0] * 256).astype(int), 0, 255)] / 255
            if p == 'head': gl = gl * (.25 + .75 * skin)                 # hair painted on the skull is no mirror
            cols.append((vv, au, np.c_[skin, np.clip(gl * 1.6, 0, 1), (eye[vv] > 0.5) * 1.0 + .5 * (t is mouth), (skin < 0.5) * (p == 'body')], N[c]))
        if not cols: continue
        vv = np.concatenate([c[0] for c in cols]); uv = np.concatenate([c[1] for c in cols]); mt = np.concatenate([c[2] for c in cols]); nn = np.concatenate([c[3] for c in cols])
        if gname == 'Hair':                                         # lit as one head of hair, not as a pile of flat cards facing every way: mostly the
            o = unit_rows(V[vv] - (P[IDX['Head']] + [0, 0.07, 0.01]))   # way out from the middle of the skull, with a little of each card's own tilt
            nn = unit_rows(o + 0.4 * nn * np.where((nn * o).sum(1, keepdims=True) < 0, -1, 1))
        key = np.c_[vv, np.round(uv * 32768).astype(np.int64), np.round(nn * 128).astype(np.int64)]
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        meshes.append({'name': gname, 'pos': V[vv[first]], 'nrm': nn[first], 'uv': uv[first], 'mat': mt[first], 'jnt': jid[vv[first]], 'wgt': wgt[vv[first]], 'idx': inv.reshape(-1), 'inside': len(mouth) if gname == 'Body' else 0})
    k = spec.get('scale', 1.0)
    for m in meshes: m['pos'] = m['pos'] * k
    P = P * k; pivot = pivot * k
    # ---- out: joints, buffers, images
    J = []
    for j in range(67):
        p = PAR[j]; R, t = (W[j], P[j]) if p < 0 else (W[p].T @ W[j], W[p].T @ (P[j] - P[p])); M = np.eye(4); M[:3, :3] = W[j]; M[:3, 3] = P[j]
        J.append({'name': NAMES[j], 'parent': p, 't': np.round(t, 6).tolist(), 'q': np.round(quat(R), 7).tolist(), 'ibm': np.linalg.inv(M).T.reshape(-1).astype('f4').tolist()})
    for i, (n, par, _, _) in enumerate(FACE):                       # upright in the bind pose, whatever way the head's own axes point
        q = FIX[par] if par in FIX else IDX[par]; Rq, pq = (np.eye(3), pivot[q - len(NAMES)]) if par in FIX else (W[q], P[q]); M = np.eye(4); M[:3, 3] = pivot[i]
        J.append({'name': n, 'parent': q, 't': np.round(Rq.T @ (pivot[i] - pq), 6).tolist(), 'q': np.round(quat(Rq.T), 7).tolist(), 'ibm': np.linalg.inv(M).T.reshape(-1).astype('f4').tolist()})
    e0 = V[eye > 0.5] * k; hd = P[IDX['Head']]; el, er = e0[e0[:, 0] > 0].mean(0) - hd, e0[e0[:, 0] < 0].mean(0) - hd      # the eyes, from the head joint (x left, y up, z forward)
    man = {'eyes': [round(float((el[0] - er[0]) / 2), 4), round(float((el[1] + er[1]) / 2), 4), round(float((el[2] + er[2]) / 2), 4)], 'blink': lids(V * k, jid, wgt, pivot), 'kind': kind, 'src': name, 'height': round(float(max(m['pos'][:, 1].max() for m in meshes)), 4), 'joints': J, 'turn': {j: np.round(t, 6).tolist() for j, t in turn.items()}, 'W': np.round(W, 6).tolist(), 'P': np.round(P, 6).tolist(), 'meshes': []}
    with open(os.path.join(out, 'raw.bin'), 'wb') as f:
        for m in meshes:
            e = {'name': m['name'], 'n': len(m['pos']), 'tris': len(m['idx']) // 3, 'inside': m['inside'], 'at': {}}
            for k2, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4'), ('idx', 'u4')): e['at'][k2] = f.tell(); f.write(np.ascontiguousarray(m[k2]).astype(ty).tobytes())
            man['meshes'].append(e)
    has_a = any(q.endswith('opacity') for q in rects); im = Image.fromarray(atlas if has_a else atlas[..., :3]); im.save(os.path.join(out, 'color.webp'), quality=spec.get('q', 80), method=6, **({'alpha_quality': 60, 'exact': True} if has_a else {}))
    Image.fromarray(nrm).save(os.path.join(out, 'normal.webp'), quality=78, method=6); json.dump(man, open(os.path.join(out, 'raw.json'), 'w'))
    print(kind, name, 'h %.3f hips %.3f leg %.3f' % (man['height'], P[IDX['pelvis']][1], np.linalg.norm(P[IDX['thigh_l']] - P[IDX['calf_l']]) + np.linalg.norm(P[IDX['calf_l']] - P[IDX['foot_l']])), 'atlas %dx%d' % (AW, AH), [(m['name'], m['n'], m['tris'], m['inside']) for m in man['meshes']], 'blink', man['blink'], 'skin', round(float(meshes[0]['mat'][:, 0].mean()), 3), 'webp %d + %d KB' % (os.path.getsize(os.path.join(out, 'color.webp')) // 1024, os.path.getsize(os.path.join(out, 'normal.webp')) // 1024))

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4]) if len(sys.argv) > 4 else None)
