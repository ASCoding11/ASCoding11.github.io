"""Makes Threeline's people from Microsoft Rocketbox avatars (MIT License, Copyright (c) 2020 Microsoft). A copy of Agent 00X's
tools/chars/people.py that also takes spectacles (a second see-through texture) and masks; the notes below are its own.

Each person is one skinned mesh with one texture atlas, bound to the game's own 67-joint skeleton (skeleton.json) so
that every clip in the motion library (tools/anims) plays on them, plus the hair cards.

  Binding. The mesh stays exactly in the pose it was modelled in (arms 45 degrees down, elbows and knees a touch bent).
  Each game joint takes the place of its Biped bone and is turned the way the game's joint would be turned in that same
  pose: along the bone (Y), and about its own hinge (X, bending positive), both measured on the Biped. Skinning only
  depends on the joint matrices, so nothing is re-posed or resampled. The turn from each Biped bone to its game joint
  is kept with the rig (rig.py), so Rocketbox's own motion clips play on these bodies exactly as they were made.
  Textures. Body, head and gear go into one atlas; `ops` recolours cloth and paints out lettering and flags.
  _mat (per vertex, 0..1): x skin, y gloss (from the specular map), z eyeball, w cloth that may take a tint.

    python -I people.py <kind> <Rocketbox Avatars folder> <out folder>        then: node pack.mjs <out folder>/<kind>
"""
import io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import fbx
from cast import CAST
import gear as gearlib

SK = json.load(open(os.path.join(HERE, 'skeleton.json')))
NAMES = SK['names']; IDX = {n: i for i, n in enumerate(NAMES)}; PAR = SK['parents']; REFW = np.array(SK['W']); REFP = np.array(SK['P'])
B = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'Head': 'Head'}
for s, S in (('l', 'L'), ('r', 'R')):
    B.update({'clavicle_' + s: S + ' Clavicle', 'upperarm_' + s: S + ' UpperArm', 'lowerarm_' + s: S + ' Forearm', 'hand_' + s: S + ' Hand',
              'thigh_' + s: S + ' Thigh', 'calf_' + s: S + ' Calf', 'foot_' + s: S + ' Foot', 'ball_' + s: S + ' Toe0'})
    for f, k in (('thumb', 0), ('index', 1), ('middle', 2), ('ring', 3), ('pinky', 4)):
        for j in range(3): B['%s_0%d_%s' % (f, j + 1, s)] = '%s Finger%d%s' % (S, k, '' if j == 0 else str(j))
TO_GAME = {v: k for k, v in B.items()}

def unit(v): return v / np.linalg.norm(v)
def unit_rows(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=1, keepdims=True))
def frame(y, x):
    y = unit(y); x = unit(x - y * np.dot(x, y)); return np.stack([x, y, np.cross(x, y)], 1)
def bare(b): return b.replace('Bip01', '').replace('Bip02', '').strip()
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
    ref = next(i for i in sc.models() if sc.name(i).startswith(('Bip01', 'Bip02')) and bare(sc.name(i)) == 'Spine' and 'Spine' in link); fit = link['Spine'] @ np.linalg.inv(world(ref))
    for i in sc.models():
        n = sc.name(i)
        if n.startswith(('Bip01', 'Bip02')) and bare(n) not in link: link[bare(n)] = fit @ world(i)
    V = (U @ M @ np.c_[me['V'], np.ones(len(me['V']))].T).T[:, :3]; NM = np.linalg.inv((U @ M)[:3, :3]).T
    feet = np.unique(me['vert'][me['tris']]); lo = V[feet, 1].min(); V[:, 1] -= lo; V[:, 1] = np.maximum(V[:, 1], 0)
    if abs(lo) > .3: lo = 0                                       # one figure's mesh is stored a metre away from its own bones: the bones already stand on the floor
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
    return V, NM, W, P, turn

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
    ji = np.zeros((n, 67))
    for b, w in me['W'].items(): np.add.at(ji[:, IDX[game_name(b)]], w['ix'], w['w'])
    ji[ji.sum(1) <= 0, IDX['Head']] = 1                         # a few stray hair vertices carry no weight
    top = np.argsort(-ji, 1)[:, :4]; w = np.take_along_axis(ji, top, 1); w[w < 0.004] = 0; w /= w.sum(1, keepdims=True)
    return np.where(w > 0, top, 0), w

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

def build(kind, root, outdir, over=None):
    spec = dict(CAST[kind]); spec.update(over or {}); folder = os.path.join(root, spec['src']); name = os.path.basename(folder); out = os.path.join(outdir, kind); os.makedirs(out, exist_ok=True)
    sc = fbx.Scene(os.path.join(folder, 'Export', name + '.fbx'))
    hi = [i for i in sc.models() if sc.obj[i].props[2] == 'Mesh' and 'hipoly' in sc.name(i)][0]; me = sc.mesh(hi)
    V, NM, W, P, turn = bind(sc, me); jid, wgt = weights(me, len(V)); P, W = finish(P, W, V, jid, wgt)
    N = (NM @ me['N'].T).T; N /= np.linalg.norm(N, axis=1, keepdims=True)
    if spec.get('puff'):                                          # stouter or slimmer: skin and cloth pushed along their own normals, joint by joint
        amt = np.zeros(67)
        for key, d in spec['puff'].items():
            for q, nme in enumerate(NAMES): amt[q] = d if nme.startswith(key) else amt[q]
        n2 = np.zeros_like(V); np.add.at(n2, me['vert'][me['tris'].reshape(-1)], N[me['tris'].reshape(-1)]); n2 /= np.maximum(1e-9, np.linalg.norm(n2, axis=1, keepdims=True)); V = V + n2 * (amt[jid] * wgt).sum(1)[:, None]
    eye = np.zeros(len(V))
    for b, w in me['W'].items():
        if bare(b) in ('LEye', 'REye'): np.add.at(eye, w['ix'], w['w'])
    # ---- textures
    td = os.path.join(folder, 'Textures'); files = {f.lower(): os.path.join(td, f) for f in os.listdir(td)}
    def find(m, what):
        c = sorted((f for f in files if f.startswith(m.lower() + '_' + what) or f.startswith(m.lower() + '_opacity_' + what)), key=len); return files[c[0]] if c else None
    part = lambda m: m.split('_', 1)[1].lower().replace('glasses', 'glasses_opacity')   # (the spectacles' own see-through texture)
    size = {'body': 1024, 'head': 512, 'opacity': 512, 'equipment': 512, 'helmet': 512, 'pistol': 256, 'mask': 512, 'tools': 512, 'flashlight': 128, 'stetoskop': 128, 'glasses_opacity': 256}; size.update(spec.get('size', {}))
    skip = spec.get('skip', []); mats = [(i, m, part(m)) for i, m in enumerate(me['mats']) if part(m) not in skip]
    rects = {}; bw = size['body']; x, y, cw = bw, 0, 0
    for i, m, p in sorted(mats, key=lambda t: -size[t[2]]):
        im = Image.open(find(m, 'color')); w = size[p]; h = int(w * im.size[1] / im.size[0])
        if p == 'body': rects[p] = (0, 0, w, h); continue
        if y + h > bw: x += cw; y = 0; cw = 0
        rects[p] = (x, y, w, h); y += h; cw = max(cw, w)
    if spec.get('gear'):
        gs = 256; y2 = y if y + gs <= bw else 0; x2 = x if y + gs <= bw else x + cw; rects['gear'] = (x2, y2, gs, gs)
    AW, AH = max(r[0] + r[2] for r in rects.values()), max(r[1] + r[3] for r in rects.values())
    atlas = np.zeros((AH, AW, 4), np.uint8); atlas[..., 3] = 255; nrm = np.zeros((AH // 2, AW // 2, 3), np.uint8); nrm[...] = (128, 128, 255); full = {}
    for i, m, p in mats:
        x, y, w, h = rects[p]; im = Image.open(find(m, 'color')); a = np.asarray(im.convert('RGBA')).astype(np.float32)
        for op in spec.get('ops', {}).get(p, []): a = op(a)
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); full[p] = np.asarray(im); uv = me['UV'][me['tris'][me['tmat'] == i]]
        if p.endswith('opacity'): im = bleed(im).resize((w, h), Image.LANCZOS); atlas[y:y + h, x:x + w] = np.asarray(im)
        else:
            im = pad(im.convert('RGB'), uv).resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 40, 0)); atlas[y:y + h, x:x + w, :3] = np.asarray(im)
            f = find(m, 'normal')
            if f: nrm[y // 2:(y + h) // 2, x // 2:(x + w) // 2] = np.asarray(pad(Image.open(f).convert('RGB'), uv).resize((w // 2, h // 2), Image.LANCZOS))
    if spec.get('gear'):
        x, y, w, h = rects['gear']; ti, tn = gearlib.tile(w); atlas[y:y + h, x:x + w, :3] = ti; nrm[y // 2:(y + h) // 2, x // 2:(x + w) // 2] = np.asarray(Image.fromarray(tn).resize((w // 2, h // 2), Image.LANCZOS))
    if spec.get('patch'):
        for i, m, p in mats:
            x, y, w, h = rects[p]; t = me['tris'][me['tmat'] == i]; uv = me['UV'][t]; Pm = np.zeros((h, w, 3)); dn = np.zeros((h, w), bool); Vp = V[me['vert'][t]]
            for q in range(len(t)):
                a, b, c = uv[q] * [w, -h] + [0, h]; lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0); hi2 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1, [w, h]); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                if (hi2 <= lo).any() or abs(d) < 1e-9: continue
                X, Y = np.meshgrid(np.arange(lo[0], hi2[0]) + .5, np.arange(lo[1], hi2[1]) + .5); u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w2 = 1 - u - v; ok = (u > -.2) & (v > -.2) & (w2 > -.2); S = np.s_[lo[1]:hi2[1], lo[0]:hi2[0]]; nw = ok & ~dn[S]
                Pm[S][nw] = (u[..., None] * Vp[q][0] + v[..., None] * Vp[q][1] + w2[..., None] * Vp[q][2])[nw]; dn[S] |= ok
            c2, n2 = spec['patch'](Pm, dn); atlas[y:y + h, x:x + w, :3] = c2; nrm[y // 2:(y + h) // 2, x // 2:(x + w) // 2] = np.asarray(Image.fromarray(n2).resize((w // 2, h // 2), Image.LANCZOS)); full[p] = np.dstack([np.asarray(Image.fromarray(c2).resize(full[p].shape[1::-1]))] * 1)
    # ---- per-vertex material: skin from the colour of the face, gloss from the specular map
    hm = [t for t in mats if t[2] == 'head'][0]; hc = full['head'].astype(np.float32); H = hc.shape[0]
    face = hc[int(H * .33):int(H * .37), int(H * .42):int(H * .58), :3].reshape(-1, 3); face = np.median(face, 0); fc = face / face.sum()
    tri = me['tris']; groups = {'Body': [], 'Hair': []}
    for i, m, p in mats:
        t = tri[me['tmat'] == i]; uv = me['UV'][t]                 # (T,3,2), v up
        if p == 'head' and not spec.get('mouth'):                  # teeth, gums and tongue: the mouth never opens
            c = uv.mean(1); t = t[~((c[:, 0] < 0.26) & (c[:, 1] < 0.42) & (c[:, 1] > 0.0) & (eye[me['vert'][t]].max(1) < 0.5))]
        groups['Hair' if p.endswith('opacity') else 'Body'].append((p, m, t))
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
            skin = skin * (hw > 0.4) if p in ('body', 'head') else skin * 0
            f = find(m, 'specular'); gl = np.zeros(len(vv))
            if f: sp = lum(np.asarray(Image.open(f).convert('RGB').resize((256, 256), Image.BOX)).astype(np.float32)); gl = sp[np.clip((uv[:, 1] * 256).astype(int), 0, 255), np.clip((uv[:, 0] * 256).astype(int), 0, 255)] / 255
            cols.append((vv, au, np.c_[skin, np.clip(gl * 1.6, 0, 1), (eye[vv] > 0.5) * 1.0, (skin < 0.5) * (p == 'body')], N[c]))
        if not cols: continue
        vv = np.concatenate([c[0] for c in cols]); uv = np.concatenate([c[1] for c in cols]); mt = np.concatenate([c[2] for c in cols]); nn = np.concatenate([c[3] for c in cols])
        if gname == 'Hair':                                         # lit as one head of hair, not as a pile of flat cards facing every way: mostly the
            o = unit_rows(V[vv] - (P[IDX['Head']] + [0, 0.07, 0.01]))   # way out from the middle of the skull, with a little of each card's own tilt
            nn = unit_rows(o + 0.4 * nn * np.where((nn * o).sum(1, keepdims=True) < 0, -1, 1))
        key = np.c_[vv, np.round(uv * 32768).astype(np.int64), np.round(nn * 128).astype(np.int64)]
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        meshes.append({'name': gname, 'pos': V[vv[first]], 'nrm': nn[first], 'uv': uv[first], 'mat': mt[first], 'jnt': jid[vv[first]], 'wgt': wgt[vv[first]], 'idx': inv.reshape(-1)})
    if spec.get('gear'):
        bodyt = me['vert'][tri[np.isin(me['tmat'], [i for i, m, p in mats if not p.endswith('opacity')])]]; use = np.unique(bodyt); g = gearlib.Gear(V, N[:1], bodyt, P, W, IDX, jid, wgt); gearlib.WEAR[spec['gear']](g); B0 = meshes[0]; x, y, w, h = rects['gear']
        for q in g.parts:
            n0 = len(B0['pos']); m4 = np.zeros((len(q['pos']), 4)); m4[:, 1] = q['gloss']; u2 = np.c_[(x + q['uv'][:, 0] * w) / AW, (y + q['uv'][:, 1] * h) / AH]
            for k2, v2 in (('pos', q['pos']), ('nrm', q['nrm']), ('uv', u2), ('mat', m4), ('jnt', q['jnt']), ('wgt', q['wgt'])): B0[k2] = np.concatenate([B0[k2], v2])
            B0['idx'] = np.concatenate([B0['idx'], q['tri'].reshape(-1) + n0])
        kk = np.c_[np.round(B0['pos'] * 1e5), np.round(B0['uv'] * 32768), np.round(B0['nrm'] * 64), B0['jnt']].astype(np.int64); _, first, inv = np.unique(kk, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); B0['idx'] = inv[B0['idx']]
        for k2 in ('pos', 'nrm', 'uv', 'mat', 'jnt', 'wgt'): B0[k2] = B0[k2][first]
    k = spec.get('scale', 1.0)
    for m in meshes: m['pos'] = m['pos'] * k
    P = P * k
    # ---- out: joints, buffers, images
    J = []
    for j in range(67):
        p = PAR[j]; R, t = (W[j], P[j]) if p < 0 else (W[p].T @ W[j], W[p].T @ (P[j] - P[p])); M = np.eye(4); M[:3, :3] = W[j]; M[:3, 3] = P[j]
        J.append({'name': NAMES[j], 'parent': p, 't': np.round(t, 6).tolist(), 'q': np.round(quat(R), 7).tolist(), 'ibm': np.linalg.inv(M).T.reshape(-1).astype('f4').tolist()})
    e0 = V[eye > 0.5] * k; hd = P[IDX['Head']]; el, er = e0[e0[:, 0] > 0].mean(0) - hd, e0[e0[:, 0] < 0].mean(0) - hd      # the eyes, from the head joint (x left, y up, z forward)
    man = {'eyes': [round(float((el[0] - er[0]) / 2), 4), round(float((el[1] + er[1]) / 2), 4), round(float((el[2] + er[2]) / 2), 4)], 'kind': kind, 'src': name, 'height': round(float(max(m['pos'][:, 1].max() for m in meshes)), 4), 'joints': J, 'turn': {j: np.round(t, 6).tolist() for j, t in turn.items()}, 'W': np.round(W, 6).tolist(), 'P': np.round(P, 6).tolist(), 'meshes': []}
    with open(os.path.join(out, 'raw.bin'), 'wb') as f:
        for m in meshes:
            e = {'name': m['name'], 'n': len(m['pos']), 'tris': len(m['idx']) // 3, 'at': {}}
            for k2, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4'), ('idx', 'u4')): e['at'][k2] = f.tell(); f.write(np.ascontiguousarray(m[k2]).astype(ty).tobytes())
            man['meshes'].append(e)
    has_a = any(q.endswith('opacity') for q in rects); im = Image.fromarray(atlas if has_a else atlas[..., :3]); im.save(os.path.join(out, 'color.webp'), quality=spec.get('q', 80), method=6, **({'alpha_quality': 60, 'exact': True} if has_a else {}))
    Image.fromarray(nrm).save(os.path.join(out, 'normal.webp'), quality=78, method=6); json.dump(man, open(os.path.join(out, 'raw.json'), 'w'))
    print(kind, name, 'h %.3f hips %.3f leg %.3f' % (man['height'], P[IDX['pelvis']][1], np.linalg.norm(P[IDX['thigh_l']] - P[IDX['calf_l']]) + np.linalg.norm(P[IDX['calf_l']] - P[IDX['foot_l']])), 'atlas %dx%d' % (AW, AH), [(m['name'], m['n'], m['tris']) for m in man['meshes']], 'skin', round(float(meshes[0]['mat'][:, 0].mean()), 3), 'webp %d + %d KB' % (os.path.getsize(os.path.join(out, 'color.webp')) // 1024, os.path.getsize(os.path.join(out, 'normal.webp')) // 1024))

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4]) if len(sys.argv) > 4 else None)
