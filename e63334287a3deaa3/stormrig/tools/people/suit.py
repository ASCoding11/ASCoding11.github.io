"""Kit in the flight undersuit: Kit's own head on the base body, with the body's cloth painted from where each texel sits on
the figure: ribs round the joints and waist, quilted panels between them.   python suit.py <raw folder>"""
import json, sys, os
import numpy as np
from PIL import Image
RAW = sys.argv[1]
def load(k):
    r = json.load(open(f'{RAW}/{k}/raw.json')); b = open(f'{RAW}/{k}/raw.bin', 'rb').read(); m = r['meshes'][0]; n = m['n']; a = m['at']; f = lambda q, w, t='f4': np.frombuffer(b, t, n * w, a[q]).reshape(-1, w).copy()
    return r, dict(pos=f('pos', 3), nrm=f('nrm', 3), uv=f('uv', 2), mat=f('mat', 4), jnt=f('jnt', 4, 'u4'), wgt=f('wgt', 4)), np.frombuffer(b, 'u4', m['tris'] * 3, a['idx']).reshape(-1, 3).astype(int)
rk, K, tk = load('kit'); ru, U, tu = load('under'); names = [j['name'] for j in ru['joints']]; J = {j['name']: np.linalg.inv(np.array(j['ibm']).reshape(4, 4).T)[:3, 3] for j in ru['joints']}
imk = Image.open(f'{RAW}/kit/color.webp').convert('RGB'); nmk = Image.open(f'{RAW}/kit/normal.webp').convert('RGB'); W, H = imk.size; split = 2 / 3
head = tk[(K['uv'][tk][:, :, 0] > split).all(1)]; body = tu[(U['uv'][tu][:, :, 0] < split).all(1)]
main = U['jnt'][np.arange(len(U['pos'])), U['wgt'].argmax(1)]; foot = np.isin(main, [names.index(x) for x in names if x.startswith(('ball', 'foot'))]) & (U['pos'][:, 1] < .10); feet = body[foot[body].all(1)]; body = body[~foot[body].all(1)]
neck = tu[(U['uv'][tu][:, :, 0] > split).all(1) & (U['pos'][tu][:, :, 1] < 1.56).all(1)] # the bare chest above the base body's shirt: closed in with plain cloth
hv = K['uv'][np.unique(head)]; v0, v1 = np.floor(hv[:, 1].min() * 2 + .02) / 2, np.ceil(hv[:, 1].max() * 2 - .02) / 2; print('head', len(head), 'body', len(body), 'atlas', W, H, 'head tile', v0, v1)
B, HT = 512, int(round(W * (1 - split)))                # new atlas: a small body tile, the head as sharp as Kit's own
# the feet are a mesh of their own, seen only until the boots go on: a snug sock instead of the base body's shoe, joined to the shin at the ankle
fv = np.unique(feet); p = U['pos'][fv]; k = np.clip((.098 - p[:, 1]) / .035, 0, 1); k = k * k * (3 - 2 * k); s = np.sign(p[:, 0]); cx = .115 + np.clip(p[:, 2], -.06, .2) * .26; cx = cx * s
sock = np.column_stack([cx + (p[:, 0] - cx) * .80, np.maximum(p[:, 1] * .90 - .004, 0), -.02 + (p[:, 2] + .02) * .93]); U['pos'][fv] = p + (sock - p) * k[:, None]
# ---- paint: texel -> place on the body
def places(uv, pos, tris, N):                             # for each texel of a tile N wide: where it is on the body, the first corner of its triangle, whether it is on it at all
    done = np.zeros((N, N), bool); P = np.zeros((N, N, 3)); V = np.zeros((N, N), int)
    for t in tris:
        a, b, c = uv[t]; lo = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; hi = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1; lo = np.maximum(lo, 0); hi = np.minimum(hi, [N, N])
        if (hi <= lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w = 1 - u - v; ok = (u > -.12) & (v > -.12) & (w > -.12)
        q = u[..., None] * pos[t[0]] + v[..., None] * pos[t[1]] + w[..., None] * pos[t[2]]; s = np.s_[lo[1]:hi[1], lo[0]:hi[0]]; new = ok & ~done[s]; P[s][new] = q[new]; done[s] |= ok; V[s][new] = t[0]
    return P, V, done
P, JW, done = places(U['uv'] * [B / split, B], U['pos'], np.vstack([body, feet]), B); JW = main[JW]
x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; arm = np.isin(JW, [names.index(n) for n in names if any(k in n for k in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))])
def seg(a, b): a, b = J[a], J[b]; d = b - a; L = np.linalg.norm(d); d = d / L; q = np.dstack([x, y, z]) - a; return (q @ d), L
ta, La = seg('upperarm_l', 'lowerarm_l'); tb, Lb = seg('lowerarm_l', 'hand_l'); along = np.where(arm, np.where(ta < La, ta, La + tb), 1.6 - y)
g = lambda d, w: np.exp(-.5 * (d / w) ** 2); joint = np.where(arm, np.maximum(np.maximum(g(ta - La, .05), g(ta - .02, .05)), g(tb - Lb, .03)), np.maximum.reduce([g(y - .50, .06), g(y - 1.10, .055), g(y - 1.53, .05), g(y - .90, .05) * (x > .03), g(y - .10, .04)]))
rib = .5 + .5 * np.cos(along * 2 * np.pi / .0125); k = np.clip((joint - .35) / .3, 0, 1); ang = np.arctan2(z, np.where(arm, y, P[..., 0])); quilt = np.maximum(np.exp(-((along * 28) % 1 - .5) ** 2 * 90), 0) * .5
h = rib * k + (1 - k) * (.75 - quilt * .5); base = np.array([20, 25, 34.]); hi_ = np.array([34, 41, 54.]); C = base + (hi_ - base) * (.25 + .55 * h)[..., None]
glove = np.isin(JW, [names.index(n) for n in names if any(q in n for q in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))]) & arm; C[glove] = [22, 24, 28]
piping = arm & (np.abs(tb - Lb + .012) < .004); C[piping] = [200, 78, 28]
sole = ~arm & done & (P[..., 1] < .012) & np.isin(JW, [names.index(n) for n in names if n.startswith(('foot', 'ball'))]); C[sole] = [15, 16, 18]; C[~done] = base; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5; s = 1.1; nn = np.dstack([-gx * s, gy * s, np.ones_like(h)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); nn[~done] = [0, 0, 1]
AW, AH = B + HT, max(B, HT); im = np.zeros((AH, AW, 3), 'u1') + 24; nm = np.zeros((AH, AW, 3), 'u1') + 128; nm[..., 2] = 255
box = (int(W * split), int(H * v0), W, int(H * v1)); im[:HT, B:] = np.asarray(imk.crop(box).resize((HT, HT), Image.LANCZOS)); w2, h2 = nmk.size; nm[:HT, B:] = np.asarray(nmk.crop((int(w2 * split), int(h2 * v0), w2, int(h2 * v1))).resize((HT, HT), Image.LANCZOS))
# a neck seal, as a dry suit has: ribbed cloth from the collar up to under the jaw, with a rolled edge. Painted on Kit's own neck, which is made a little thicker there and goes well down into the collar; what the base body has of a neck draws back inside it
edge = lambda p: 1.552 + (.065 - p[..., 2]) * .38 - p[..., 1]; sm = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
Q, _, on = places(np.column_stack([(K['uv'][:, 0] - split) / (1 - split) * HT, (K['uv'][:, 1] - v0) / (v1 - v0) * HT]), K['pos'], head, HT); e = edge(Q); m = (np.clip(e / .0012, 0, 1) * on)[..., None]; roll = np.clip(1 - np.abs(e - .0035) / .0035, 0, 1); rb = np.where(e < .0075, roll, .5 + .5 * np.cos((e - .0075) * 2 * np.pi / .0085 + np.pi))
col = np.array([20, 25, 34.]) + np.array([14, 16, 20.]) * (.25 + .55 * rb)[..., None] + np.array([16, 17, 18.]) * (roll * (e < .0075))[..., None]; im[:HT, B:] = np.clip(im[:HT, B:] * (1 - m) + col * m, 0, 255)
gx = (np.roll(rb, -1, 1) - np.roll(rb, 1, 1)) * .5; gy = (np.roll(rb, -1, 0) - np.roll(rb, 1, 0)) * .5; n2 = np.dstack([-gx * .9, gy * .9, np.ones_like(rb)]); n2 /= np.linalg.norm(n2, axis=2, keepdims=True); nm[:HT, B:] = np.clip(nm[:HT, B:] * (1 - m) + (n2 * 127.5 + 127.5) * m, 0, 255)
hv = np.unique(head); hv = hv[edge(K['pos'][hv]) > 0]; e = edge(K['pos'][hv]); K['pos'][hv] += K['nrm'][hv] * (.0035 * sm(e / .006))[:, None]; K['pos'][hv, 1] -= .034 * sm((e - .022) / .028); K['mat'][hv] = [0, .22, 0, 0]; nv = np.unique(neck); U['pos'][nv] -= U['nrm'][nv] * (.014 * sm((U['pos'][nv][:, 1] - 1.47) / .03))[:, None]
im[:B, :B] = np.clip(C, 0, 255); nm[:B, :B] = np.clip(nn * 127.5 + 127.5, 0, 255); nm = np.array(Image.fromarray(nm).resize((AW // 2, AH // 2), Image.LANCZOS))
U['uv'] = U['uv'] * [B / split / AW, B / AH]; U['uv'][np.unique(neck)] = [2.5 / AW, 2.5 / AH]; im[:6, :6] = [27, 33, 44]; nm[:3, :3] = [128, 128, 255]; body = np.vstack([body, neck]); K['uv'] = np.column_stack([(B + (K['uv'][:, 0] - split) / (1 - split) * HT) / AW, (K['uv'][:, 1] - v0) / (v1 - v0) * HT / AH])
out = f'{RAW}/kitsuit'; os.makedirs(out, exist_ok=True); Image.fromarray(im).save(out + '/color.webp', quality=86, method=6); Image.fromarray(nm).save(out + '/normal.webp', quality=88, method=6)
# ---- one mesh, and the feet
blob = b''
def mesh(name, pieces):
    global blob; parts = []; off = 0; idx = []; at = {}
    for A, t in pieces:
        use = np.unique(t); m = np.full(len(A['pos']), -1); m[use] = np.arange(len(use)) + off; idx.append(m[t]); q = {k: v[use] for k, v in A.items()}
        if A is U: q['mat'][:] = [0, .22, 0, 0]
        parts.append(q); off += len(use)
    for k, ty in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4')): at[k] = len(blob); blob += np.concatenate([p[k] for p in parts]).astype(ty).tobytes()
    at['idx'] = len(blob); I = np.concatenate(idx); blob += I.astype('u4').tobytes(); print('kitsuit', name, off, len(I)); return dict(rk['meshes'][0], name=name, n=off, tris=len(I), at=at)
r = dict(rk); r['kind'] = 'kitsuit'; r['meshes'] = [mesh('Body', ((U, body), (K, head))), mesh('Feet', ((U, feet),))]; open(out + '/raw.bin', 'wb').write(blob); json.dump(r, open(out + '/raw.json', 'w'))
