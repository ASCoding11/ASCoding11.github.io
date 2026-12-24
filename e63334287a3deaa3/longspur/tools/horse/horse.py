"""Builds Longspur's horse from the source model: python3 -I -B horse.py <source folder> <raw folder>, then pack.mjs.
The source folder holds the Sketchfab download (scene.gltf, scene.bin, textures/): see README.md for where it is from.
Writes <raw>/horse.json and horse.bin (meshes Body and Hair, the skeleton, measurements) and the pictures as WebP,
each again at half size (_s) for phones and the Low setting."""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shape, paint, hair

SIZE = 2048
LID_UP, LID_LO = 1.5, 0.5          # the most an upper and a lower eyelid's point can turn, in radians (stored as 0..1 of these)


def top4(W):
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < 0.02] = 0; w /= w.sum(1, keepdims=True); o[w == 0] = 0; return o, w


def main(src, raw):
    os.makedirs(raw, exist_ok=True); b = shape.build(os.path.join(src, 'scene.gltf')); pic = paint.paint(b, os.path.join(src, 'textures'), SIZE); h = hair.build(b); names = b['names']; nb = len(names); J = b['joints']
    # ---- the body: skin, eyes, dock in one mesh
    pos, nrm, uv, wt, idx = [b['pos']], [b['nrm']], [b['uv']], [b['wt']], [b['idx']]; n = len(b['pos']); ex, ey, es = pic['eye']; dx, dy, ds = pic['dock']; one = lambda name, k: np.tile(np.eye(nb)[names.index(name)], (k, 1))
    for P, N, T, D, c in b['eyes']:
        pos.append(P); nrm.append(N); uv.append(np.array([ex + es / 2, ey + es / 2]) + D * es / 2 * 0.94); wt.append(one('head', len(P))); idx.append(T + n); n += len(P)
    P, N, T, U = b['dock']; segs = len(P) // 7; rows = [(0, -0.25), (0, 0.15), (0, 0.6), (0, 1.0), (1, 0.4), (1, 0.8), (1, 1.02)]; W = np.zeros((len(P), nb)); ir, i1, i2, i3 = (names.index(k) for k in ('root', 'tail1', 'tail2', 'tail3')); duv = []
    for r, (sg, t) in enumerate(rows):
        for j in range(segs):
            k = r * segs + j; duv.append([dx + ds * (0.08 + 0.84 * j / segs), dy + ds * (0.08 + 0.84 * r / 6)])
            if sg == 0 and t < 0.3: W[k, ir] = 0.6 - t; W[k, i1] = 0.4 + t
            elif sg == 0: f = max(0.0, (t - 0.5) / 0.5) * 0.5; W[k, i1] = 1 - f; W[k, i2] = f
            else: f = max(0.0, (t - 0.5) / 0.5) * 0.5; W[k, i2] = 1 - f; W[k, i3] = f
    pos.append(P); nrm.append(N); uv.append(np.array(duv)); wt.append(W); idx.append(T + n)
    pos, nrm, uv, wt, idx = np.concatenate(pos), np.concatenate(nrm), np.concatenate(uv), np.concatenate(wt), np.concatenate(idx)
    # ---- measurements the game fits the tack and the rider to (metres; z forward, x the horse's left)
    # the corner of the mouth on the near side: the hindmost point where the lips' edge meets the inside of the mouth
    seam = (b['island'] == b['island'][b['inside']][0]) & ~b['inside'] & (b['pos'][:, 0] > 0.02); sp = b['pos'][seam]; corner = [float(v) for v in sp[np.argmin(sp[:, 2])]]
    mid = abs(b['pos'][:, 0]) < 0.03; P0 = b['pos']; top = lambda z: float(P0[mid & (abs(P0[:, 2] - z) < 0.03), 1].max()); zs = np.round(np.arange(-0.95, 0.31, 0.05), 3)
    half = lambda z, y: float(P0[(abs(P0[:, 2] - z) < 0.04) & (abs(P0[:, 1] - y) < 0.04), 0].max(initial=0.0))
    belly = lambda z: float(P0[mid & (abs(P0[:, 2] - z) < 0.03) & (P0[:, 1] > 0.6), 1].min()); gz = float(J[names.index('radL')][2]) - 0.14
    info = dict(withers=shape.WITHERS, height=float(P0[:, 1].max()), length=[float(P0[:, 2].min()), float(P0[:, 2].max())], width=float(P0[:, 0].max()),
                topline=[[float(z), round(top(z), 4)] for z in zs], girth=dict(z=gz, top=top(gz), belly=belly(gz), half=max(half(gz, y) for y in np.arange(0.9, 1.5, 0.08))),
                barrel=[[float(z), round(max(half(z, y) for y in np.arange(0.95, 1.5, 0.08)), 4)] for z in zs], eyes=[c.tolist() for *_, c in b['eyes']],
                muzzle=[float(v) for v in P0[np.argmax(P0 @ np.array([0, -0.55, 0.83]) - 9 * (P0[:, 1] < 1.2))]], mouth=corner, mane=int(h['mane']), coat=pic['coat'])
    # the middle of the forehead: where the line between the eyes meets the face (which slopes about 45 degrees)
    ey, ez = info['eyes'][0][1], info['eyes'][0][2]; mz = info['muzzle']
    ax = np.array([mz[1] - top(ez - 0.18), mz[2] - (ez - 0.18)]); ax /= np.linalg.norm(ax); zz = np.arange(ez - 0.05, ez + 0.12, 0.004)
    along = np.array([(top(z) - ey) * ax[0] + (z - ez) * ax[1] for z in zz]); bz = float(zz[np.argmin(abs(along + 0.005))]); info['brow'] = [0.0, top(bz), bz]
    # the back as rings: for each z along the saddle, points round the barrel from the spine down each side, for laying a blanket and girth on
    from scipy.spatial import cKDTree
    tree = cKDTree(P0); rings = []
    for z in np.round(np.arange(-0.62, 0.22, 0.04), 3):
        sl = P0[(abs(P0[:, 2] - z) < 0.035) & (P0[:, 1] > 0.75) & (P0[:, 0] >= -0.01)]; cy = float(sl[:, 1].min() * 0.45 + sl[:, 1].max() * 0.55); ring = []
        for a in np.linspace(0, np.pi, 19):                       # 0 the spine, pi the belly line
            d = np.array([np.sin(a), np.cos(a)]); q = sl[:, :2] - [0, cy]; along = q @ d; off = abs(q @ np.array([d[1], -d[0]])); m = off < 0.05; r = float(along[m].max()) if m.any() else 0.2; ring.append([round(r * d[0], 4), round(cy + r * d[1], 4)])
        rings.append(dict(z=float(z), pts=ring))
    info['rings'] = rings
    # the eyelids: how far each point turns when the eye shuts goes with the body's points (x upper lids, of LID_UP
    # radians; y lower lids, of LID_LO), and the game is told the line each eye's lids turn about
    lid = np.zeros((len(pos), 4)); k = len(b['pos']); lid[:k, 0] = np.clip(b['blink'][:, 0] / LID_UP, 0, 1); lid[:k, 1] = np.clip(b['blink'][:, 1] / LID_LO, 0, 1)
    info['lids'] = [dict(c=[float(v) for v in e['c']], axis=[float(v) for v in e['axis']]) for e in b['balls']]; info['lid'] = [LID_UP, LID_LO]
    # ---- write
    blob = bytearray(); meshes = []
    def put(a, dt): o = len(blob); blob.extend(np.ascontiguousarray(a, dt).tobytes()); return o
    def mesh(name, pos, nrm, uv, mat, wt, idx):
        o, w = top4(wt); meshes.append(dict(name=name, n=len(pos), tris=len(idx), at=dict(pos=put(pos, np.float32), nrm=put(nrm, np.float32), uv=put(uv, np.float32), mat=put(mat, np.float32), jnt=put(o, np.uint32), wgt=put(w, np.float32), idx=put(idx, np.uint32))))
    mesh('Body', pos, nrm, uv, lid, wt, idx); mesh('Hair', h['pos'], h['nrm'], h['uv'], h['mat'], h['wt'], h['idx'])
    joints = []
    for i, nme in enumerate(names):
        p = b['parent'][i]; t = J[i] - (J[p] if p >= 0 else 0); ibm = np.eye(4); ibm[:3, 3] = -J[i]; joints.append(dict(name=nme, parent=int(p), t=[float(v) for v in t], q=[0, 0, 0, 1], ibm=[float(v) for v in ibm.T.reshape(-1)], end=[float(v) for v in b['bones'][i][1]]))
    man = dict(joints=joints, meshes=meshes); man.update(info); json.dump(man, open(os.path.join(raw, 'horse.json'), 'w')); open(os.path.join(raw, 'horse.bin'), 'wb').write(blob)
    half_ = lambda a: np.asarray(Image.fromarray(a).resize((a.shape[1] // 2, a.shape[0] // 2), Image.LANCZOS)); strands = hair.strands()
    for nme, a, q in (('detail', pic['detail'], 86), ('masks', half_(pic['masks']), 84), ('normal', pic['normal'], 84), ('hair', strands, 90)):
        Image.fromarray(a).save(os.path.join(raw, nme + '.webp'), quality=q, method=6, alpha_quality=92, exact=True); Image.fromarray(half_(a)).save(os.path.join(raw, nme + '_s.webp'), quality=q, method=6, alpha_quality=92, exact=True)
    print('body %d points %d triangles, hair %d points %d triangles, %d bones' % (len(pos), len(idx), len(h['pos']), len(h['idx']), nb)); print({k: (round(v, 3) if isinstance(v, float) else v) for k, v in info.items() if k in ('height', 'length', 'width', 'girth', 'muzzle', 'eyes')})


if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
