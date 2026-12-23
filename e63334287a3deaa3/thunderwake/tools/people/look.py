"""A quick look at people from people.py or dress.py without a browser: front, three-quarter, side, back and the face, lit by a sky and a
sun.    python look.py <raw folder> <out.png> kind [kind ...]"""
import json, sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../world'))
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
def load(d):
    r = json.load(open(d + '/raw.json')); b = open(d + '/raw.bin', 'rb').read(); V, N, U, T, off = [], [], [], [], 0
    for m in r['meshes']:
        n = m['n']; a = m['at']; f = lambda q, w, t='f4': np.frombuffer(b, t, n * w, a[q]).reshape(-1, w)
        V.append(f('pos', 3)); N.append(f('nrm', 3)); U.append(f('uv', 2)); T.append(np.frombuffer(b, 'u4', m['tris'] * 3, a['idx']).reshape(-1, 3).astype(int) + off); off += n
    im = Image.open(d + '/color.webp').convert('RGBA'); nm = Image.open(d + '/normal.webp').convert('RGB').resize(im.size)
    return np.vstack(V), np.vstack(N), np.vstack(U), np.vstack(T), np.asarray(im).astype('f4') / 255, np.asarray(nm).astype('f4') / 127.5 - 1, r['height']
def shot(A, yaw, cy, h, W, H, bg=(.32, .35, .38)):
    V, N, U, T, tex, nm, _ = A; sc = rs.EmbreeScene(); TriangleMesh(sc, V[T].astype('f4')); s = h / H; x, y = np.meshgrid((np.arange(W) + .5 - W / 2) * s, cy - (np.arange(H) + .5 - H / 2) * s); c, q = np.cos(yaw), np.sin(yaw)
    d = np.array([-q, 0, -c]); rt = np.array([c, 0, -q]); o = (rt[None] * x.reshape(-1, 1) + np.array([0, 1, 0])[None] * y.reshape(-1, 1) - d * 5).astype('f4'); D = np.tile(d.astype('f4'), (len(o), 1)); out = np.tile(np.array(bg), (len(o), 1)); live = np.arange(len(o))
    for _ in range(5):
        r = sc.run(o[live], D[live], output=1); g = r['primID']; ok = g >= 0; live = live[ok]; g = g[ok]
        if not len(g): break
        u, v, t = r['u'][ok], r['v'][ok], r['tfar'][ok]; w = np.column_stack([1 - u - v, u, v]); t3 = T[g]; uv = (U[t3] * w[..., None]).sum(1); n = (N[t3] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; h_, w_ = tex.shape[:2]; px = np.clip((uv[:, 0] * w_).astype(int), 0, w_ - 1); py = np.clip((uv[:, 1] * h_).astype(int), 0, h_ - 1); col = tex[py, px]; b = nm[py, px]
        e1 = V[t3[:, 1]] - V[t3[:, 0]]; e2 = V[t3[:, 2]] - V[t3[:, 0]]; du = U[t3[:, 1]] - U[t3[:, 0]]; dv = U[t3[:, 2]] - U[t3[:, 0]]; det = du[:, 0] * dv[:, 1] - dv[:, 0] * du[:, 1]; det = np.where(abs(det) < 1e-12, 1e-12, det)[:, None]; Tn = (e1 * dv[:, 1:2] - e2 * du[:, 1:2]) / det; Bn = (e2 * du[:, 0:1] - e1 * dv[:, 0:1]) / det; Tn /= np.linalg.norm(Tn, axis=1, keepdims=True) + 1e-9; Bn /= np.linalg.norm(Bn, axis=1, keepdims=True) + 1e-9
        n2 = n + Tn * b[:, 0:1] - Bn * b[:, 1:2]; n2 /= np.linalg.norm(n2, axis=1, keepdims=True); back = (n2 @ d) > 0; n2[back] *= -1; P = o[live] + D[live] * (t[:, None] - 1e-4) + n * .003; sun = np.array([.55, .6, .58]) @ np.eye(3); sun = rt * .5 + np.array([0, .62, 0]) - d * .6; sun /= np.linalg.norm(sun)
        sh = sc.run(P.astype('f4'), np.tile(sun.astype('f4'), (len(P), 1))) < 0; L = np.clip(n2 @ sun, 0, 1) * sh; sky = .5 + .5 * n2[:, 1]; a = col[:, :3] ** 2.2; c_ = a * (L[:, None] * np.array([1.7, 1.52, 1.3]) + sky[:, None] * np.array([.5, .58, .7]) + .12); c_ = (c_ / (1 + c_ * .35)) ** (1 / 2.2); solid = col[:, 3] > .4; out[live[solid]] = c_[solid]; o[live[~solid]] += D[live[~solid]] * (t[~solid, None] + 1e-4); live = live[~solid]
        if not len(live): break
    return Image.fromarray((np.clip(out, 0, 1).reshape(H, W, 3) * 255).astype('u1'))
if __name__ == '__main__':
    root, out, kinds = sys.argv[1], sys.argv[2], sys.argv[3:]; rows = []
    for k in kinds:
        A = load(root + '/' + k); h = A[-1]; s = [shot(A, a, h * .5, h * 1.08, 440, 720) for a in (0, .7, 1.57, 3.14)] + [shot(A, .45, h - .16 * h / 1.8, .42 * h / 1.8, 520, 720)]; W = sum(i.size[0] for i in s); S = Image.new('RGB', (W, 720)); x = 0
        for i in s: S.paste(i, (x, 0)); x += i.size[0]
        rows.append(S)
    S = Image.new('RGB', (rows[0].size[0], 720 * len(rows))); [S.paste(r, (0, i * 720)) for i, r in enumerate(rows)]; S.save(out)
