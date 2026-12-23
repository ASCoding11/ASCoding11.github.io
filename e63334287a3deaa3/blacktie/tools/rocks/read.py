"""Step 1 of 2 (see pack.mjs): reads scanned rocks (Poly Haven, CC0, glTF at 1k) and writes plain arrays for pack.mjs.

    python3 -I read.py <folder with <id>/<id>.gltf> <work folder>

For every rock: its seams are welded, it is turned so the average of its face lies flat (x along the cliff, y up it, z out
of it) and centred there, and every vertex gets two numbers from the photographs: how shaded its hollow is (the scan's
occlusion picture) and how light the stone is there against the rock's average (the colour picture). Colour itself is
left behind: every rock is drawn in the coast's own limestone (js/landmat.js).
"""
import json, os, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
# name in the game: scan, mesh number, kind (face: an open shell set into a slope; stone: a loose rock, all round)
ROCKS = [('faceA', 'namaqualand_cliff_02', 0, 'face'), ('faceB', 'rock_face_01', 0, 'face'), ('faceC', 'rock_face_02', 0, 'face'), ('faceD', 'mountainside', 0, 'face'),
         ('stoneA', 'boulder_01', 0, 'stone'), ('stoneB', 'namaqualand_boulder_05', 0, 'stone'), ('stoneC', 'rock_moss_set_01', 0, 'stone'), ('stoneD', 'rock_moss_set_01', 1, 'stone')]
KIND = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def load(name, mesh):
    d = os.path.join(SRC, name); g = json.load(open(os.path.join(d, name + '.gltf'))); raw = open(os.path.join(d, g['buffers'][0]['uri']), 'rb').read()
    def arr(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = WIDE[a['type']]
        return np.frombuffer(raw, KIND[a['componentType']], a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    p = g['meshes'][mesh]['primitives'][0]; m = g['materials'][p['material']]['pbrMetallicRoughness']
    pic = lambda t: np.asarray(Image.open(os.path.join(d, g['images'][g['textures'][t['index']]['source']]['uri'])).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255
    return arr(p['attributes']['POSITION']).astype(np.float64), arr(p['attributes']['TEXCOORD_0']), arr(p['indices']).reshape(-1, 3).astype(np.int64), pic(m['baseColorTexture']), pic(m['metallicRoughnessTexture'])

def at(pic, uv):
    h, w = pic.shape[:2]; return pic[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)]

os.makedirs(OUT, exist_ok=True); index = []
for name, scan, mesh, kind in ROCKS:
    P, uv, F, col, orm = load(scan, mesh)
    ao = at(orm, uv)[:, 0]; lum = at(col ** 2.2, uv) @ np.array([.3, .59, .11])
    # weld the seams of the scan's unwrapping
    key = np.round(P / (np.ptp(P, 0).max() / 60000)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); n = len(first)
    cnt = np.bincount(inv, minlength=n); P = P[first]; ao = np.bincount(inv, ao, n) / cnt; lum = np.bincount(inv, lum, n) / cnt; F = inv[F]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); area = np.linalg.norm(c, axis=1); mid = P[F].mean(1)
    if kind == 'face':
        z = c.sum(0); z /= np.linalg.norm(z); x = np.cross([0, 1, 0], z); x /= np.linalg.norm(x); y = np.cross(z, x)
        o = (mid * area[:, None]).sum(0) / area.sum(); P = (P - o) @ np.stack([x, y, z], 1)
        b0, b1 = np.percentile(P, 1, 0), np.percentile(P, 99, 0); P[:, :2] -= (b0[:2] + b1[:2]) / 2; s = 10 / max(b1[0] - b0[0], b1[1] - b0[1])   # ten metres along its longer side
    else:
        b0, b1 = P.min(0), P.max(0); P = P - (b0 + b1) / 2; s = 2 / np.sort(b1 - b0)[1]   # two metres through its middle size
    P = P * s; lum = np.clip(lum / np.average(lum), .4, 1.8)
    P.astype(np.float32).tofile(os.path.join(OUT, name + '.pos')); F.astype(np.uint32).tofile(os.path.join(OUT, name + '.idx')); np.stack([ao, lum], 1).astype(np.float32).tofile(os.path.join(OUT, name + '.val'))
    index.append(dict(name=name, kind=kind, verts=len(P), tris=len(F))); print(name.ljust(8), scan.ljust(24), kind, len(P), len(F), 'box', np.round(P.min(0), 1), np.round(P.max(0), 1), 'hollow', round(float(ao.mean()), 2))
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'))
