"""Dresses the people from people.py: tunics, trousers, leg wraps, shoes, cloaks, beards and hair, cut on each body.

Every garment is a field of distances round the body (how far a point is from the skin, less how loose the cloth is, cut off by
planes at the hem, cuff and neck, with folds added), meshed by marching cubes, thinned, and bound to the bones the skin under it is
bound to. Then every texel of the cloth is painted from where it sits on the body: weave, woven bands, dirt at the hem, wear.
Only the head and the hands of the original person are kept.          python dress.py <raw folder> <kind>  -> <raw folder>/<kind>_d"""
import json, os, sys, math, warnings
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import fast_simplification, xatlas, trimesh
from skimage import measure
warnings.filterwarnings('ignore'); HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, HERE + '/../world')
from geo import fbm3, noise3, Rays, openness

unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
S01 = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
gauss = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
def hexc(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)
# what the old dyers had
DYE = dict(madder=0x8c3a28, rust=0x9a4a2a, ochre=0x9a7032, weld=0xc7a544, woad=0x2f4a66, deep=0x22344a, green=0x4d5a34, walnut=0x4e3a29, bark=0x6a4d33, undyed=0xa89a80, white=0xc4b698, grey=0x74706a, dark=0x37332f, black=0x24221f,
           leather=0x5a3a22, tan=0x7c5835, bleach=0xd2cbb8, copper=0x7c4222, brownhair=0x3a2718, blond=0xa88650, greyhair=0x827d75, ice=0x8f9ea6, weed=0x32362a, hide=0x4b443c, frosthide=0x5b6468, gold=0xb08a3a, plum=0x4e2c3c)
def clear(B, q, n):
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(); TriangleMesh(sc, B['pos'][B['t']].astype('f4')); r = sc.run((q + n * .0015).astype('f4'), n.astype('f4'), output=1); return (r['primID'] < 0) | (r['tfar'] > .045)
class Body:
    def __init__(s, d, bulk=None):
        r = s.r = json.load(open(d + '/raw.json')); b = open(d + '/raw.bin', 'rb').read(); s.names = [j['name'] for j in r['joints']]; s.ix = {n: i for i, n in enumerate(s.names)}; s.P = np.array(r['P']); s.W = np.array(r['W']); s.M = []
        for m in r['meshes']:
            n = m['n']; a = m['at']; f = lambda q, w, t='f4': np.frombuffer(b, t, n * w, a[q]).reshape(-1, w).copy()
            s.M.append(dict(name=m['name'], pos=f('pos', 3).astype(float), nrm=f('nrm', 3).astype(float), uv=f('uv', 2).astype(float), mat=f('mat', 4), jnt=f('jnt', 4, 'u4').astype(int), wgt=f('wgt', 4).astype(float), t=np.frombuffer(b, 'u4', m['tris'] * 3, a['idx']).reshape(-1, 3).astype(int)))
        s.im = Image.open(d + '/color.webp').convert('RGBA'); s.nm = Image.open(d + '/normal.webp').convert('RGB')
        if bulk: s.bulk(bulk)
        B = s.B = s.M[0]; s.dense = np.zeros((len(B['pos']), 67)); np.add.at(s.dense, (np.arange(len(B['pos']))[:, None], B['jnt']), B['wgt'])
        # points all over the skin, with its normal and its bones
        g = np.random.default_rng(1); v = B['pos'][B['t']]; ar = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1); k = g.choice(len(ar), 70000, p=ar / ar.sum()); u = np.sqrt(g.random(len(k))); w = g.random(len(k)); bc = np.column_stack([1 - u, u * (1 - w), u * w])
        s.q = (v[k] * bc[..., None]).sum(1); s.qn = unit((B['nrm'][B['t'][k]] * bc[..., None]).sum(1)); s.qw = (s.dense[B['t'][k]] * bc[..., None]).sum(1).astype('f4'); tr = Rays(B['pos'], B['t']); far = tr.near(s.q + s.qn * .0015, s.qn, .05) if hasattr(tr, 'near') else clear(B, s.q, s.qn); ok = far | ((s.qw @ np.array([any(q in n for q in ('Head', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')) for n in s.names], 'f4')) > .3); s.q, s.qn, s.qw = s.q[ok], s.qn[ok], s.qw[ok]     # nothing from under a lapel or a pocket
        s.tree = cKDTree(s.q)
        s.H = r['height']; s.k = s.H / 1.8; s.groups()
    def J(s, n): return s.P[s.ix[n]]
    def groups(s):
        G = lambda *p: np.array([any(n.startswith(q) for q in p) for n in s.names], 'f4')
        s.g = dict(head=G('Head', 'neck'), skull=G('Head'), hand=G('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'), armL=np.array([any(n == q + '_l' or n.startswith(q) and n.endswith('_l') for q in ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')) for n in s.names], 'f4'),
                   legL=np.array([n.endswith('_l') and n.split('_')[0] in ('thigh', 'calf', 'foot', 'ball') for n in s.names], 'f4'), leg=G('thigh', 'calf', 'foot', 'ball'), foot=G('foot', 'ball'))
        s.g['armR'] = np.array([n[:-2] + '_l' in s.names and s.g['armL'][s.ix[n[:-2] + '_l']] if n.endswith('_r') else 0 for n in s.names], 'f4'); s.g['arm'] = s.g['armL'] + s.g['armR']
    def bulk(s, b):
        """thicker about its own bones, wider across the shoulders"""
        s.groups(); off = np.zeros((67, 3)); w = b.get('wide', 0)
        for n in s.names:
            for sd, x in (('_l', 1), ('_r', -1)):
                if n.endswith(sd) and n.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'weapon'): off[s.ix[n], 0] = x * w * (.35 if n.startswith('clavicle') else 1)
                if n.endswith(sd) and n.split('_')[0] in ('thigh', 'calf', 'foot', 'ball'): off[s.ix[n], 0] = x * b.get('hips', 0)
        th = {}
        for part, k in b.get('thick', {}).items():
            for n in s.names:
                if n.startswith(part): th[s.ix[n]] = k
        for m in s.M:
            V = m['pos']; O = np.zeros_like(V)
            for c in range(4):
                j, wt = m['jnt'][:, c], m['wgt'][:, c:c + 1]; O += off[j] * wt
                for ji, k in th.items():
                    q = (j == ji) & (wt[:, 0] > 0)
                    if not q.any(): continue
                    a = s.W[ji][:, 1]; d = V[q] - s.P[ji]; rad = d - np.outer(d @ a, a); O[q] += rad * (np.asarray(k) - 1) * wt[q]
            m['pos'] = V + O
        for j in range(67): s.P[j] = s.P[j] + off[j]
        m = s.M[0]; T = trimesh.Trimesh(m['pos'], m['t'], process=False); key = np.unique(np.round(m['pos'], 5), axis=0, return_inverse=True)[1].reshape(-1); fn = np.cross(m['pos'][m['t'][:, 1]] - m['pos'][m['t'][:, 0]], m['pos'][m['t'][:, 2]] - m['pos'][m['t'][:, 0]]); n = np.zeros((key.max() + 1, 3)); [np.add.at(n, key[m['t'][:, i]], fn) for i in range(3)]; nn = unit(n)[key]; m['nrm'] = np.where((nn * m['nrm']).sum(1, keepdims=True) > .2, nn, m['nrm'])

class Q:
    """points in the air round a body, and what the skin nearest to them is"""
    def __init__(s, B, P):
        s.B, s.p = B, P; d, i = B.tree.query(P, k=6, workers=-1); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); q = (B.q[i] * w[..., None]).sum(1); n = unit((B.qn[i] * w[..., None]).sum(1)); e = P - B.q[i[:, 0]]; sg = np.where((e * n).sum(1) > 0, 1, -1); s.d = np.where(d[:, 0] < .012, ((P - q) * n).sum(1), d[:, 0] * sg); s.i = i; s.w = w; s.x, s.y, s.z = P.T
    def grp(s, n): return ((s.B.qw[s.i] @ s.B.g[n]) * s.w).sum(1)
    def arm(s, side):                                     # metres along the arm: 0 at the shoulder, La at the elbow, La + Lb at the wrist, and round it
        a, b, c = (s.B.J(n + side) for n in ('upperarm_', 'lowerarm_', 'hand_')); La, Lb = np.linalg.norm(b - a), np.linalg.norm(c - b); u, v = (b - a) / La, (c - b) / Lb; t1 = (s.p - a) @ u; t2 = (s.p - b) @ v; lo = t2 > 0; t = np.where(lo, La + t2, np.minimum(t1, La)); ax = np.where(lo[:, None], v, u); o = np.where(lo[:, None], b, a); r = s.p - o; r = r - (r * ax).sum(1, keepdims=True) * ax; x = unit(np.cross(ax, [0, 0, 1.])); y = np.cross(ax, x); return t, np.arctan2((r * x).sum(1), (r * y).sum(1)), La, Lb
class Grid:
    def __init__(s, B, lo, hi, c): s.B = B; s.c = c; s.lo = np.array(lo, float); s.n = np.maximum(4, np.ceil((np.array(hi) - s.lo) / c).astype(int)); g = np.stack(np.meshgrid(*[s.lo[i] + np.arange(s.n[i]) * c for i in range(3)], indexing='ij'), -1).reshape(-1, 3); s.q = Q(B, g)
    def soft(s, f, r): return nd.gaussian_filter(f.reshape(s.n), r / s.c).reshape(-1)

class Garment:
    def __init__(s, B, G, f, tris, kind, weights=None, paint=None, mat=(0, .1, 0, 0), cut=None, bump=1., relax=0):
        vol = nd.gaussian_filter(f.reshape(G.n), .6); vol[[0, -1]] = vol[:, [0, -1]] = 1; vol[:, :, [0, -1]] = 1; v, t, _, _ = measure.marching_cubes(vol, 0); v0 = v
        m = trimesh.Trimesh(v * G.c + G.lo, t, process=False); cc = trimesh.graph.connected_components(m.face_adjacency, min_len=30); big = max(len(c) for c in cc); keep = np.concatenate([c for c in cc if len(c) > big * .04]); t = t[keep]; u = np.unique(t); mp = np.full(len(v), -1); mp[u] = np.arange(len(u)); v, t = v[u], mp[t]
        g = np.gradient(vol); nr = lambda p: unit(np.column_stack([nd.map_coordinates(q, p.T, order=1) for q in g]))
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); 
        if (fn * nr(v[t].mean(1))).sum() < 0: t = t[:, ::-1]
        if len(t) > tris: v, t = fast_simplification.simplify(v.astype('f4'), t.astype('i4'), target_count=tris, agg=6); v = np.asarray(v, float); t = np.asarray(t, int)
        for _ in range(2): v -= nr(v) * np.clip(nd.map_coordinates(vol, v.T, order=1)[:, None] / G.c * .9, -.6, .6)       # back onto the true surface
        s.v, s.n, s.t, s.kind, s.paint, s.mat, s.bump = v * G.c + G.lo, nr(v), t, kind, paint, mat, bump
        if cut is not None: s.t = s.t[~cut(s.v[s.t].mean(1), unit(np.cross(s.v[s.t[:, 1]] - s.v[s.t[:, 0]], s.v[s.t[:, 2]] - s.v[s.t[:, 0]])))]; u = np.unique(s.t); mp = np.full(len(s.v), -1); mp[u] = np.arange(len(u)); s.v, s.n, s.t = s.v[u], s.n[u], mp[s.t]; s.tidy()
        s.W = (weights or skinw)(B, s.v)
def _tidy(s):                                             # no scraps left hanging where a piece was cut
    m = trimesh.Trimesh(s.v, s.t, process=False); cc = trimesh.graph.connected_components(m.face_adjacency, min_len=1); big = max(len(c) for c in cc); s.t = s.t[np.concatenate([c for c in cc if len(c) > big * .06])]; u = np.unique(s.t); mp = np.full(len(s.v), -1); mp[u] = np.arange(len(u)); s.v, s.n, s.t = s.v[u], s.n[u], mp[s.t]
Garment.tidy = _tidy
def skinw(B, v, k=24):
    d, i = B.tree.query(v, k=k, workers=-1); w = 1 / (d + .01) ** 2; w /= w.sum(1, keepdims=True); return (B.qw[i] * w[..., None]).sum(1)
def norig(W, B, keep):                                    # nothing but these bones
    m = np.array([any(n.startswith(k) for k in keep) for n in B.names]); W = W * m; return W / np.maximum(1e-6, W.sum(1, keepdims=True))

# ================================================================== the clothes
def tunic(B, o):
    """o: hem (height as a part of the body's), belt, loose, sleeve (0..1 of the forearm that is covered), flare, folds, neck, v (slit)"""
    H = B.H; yb = o.get('belt', .585) * H; yh = o.get('hem', .33) * H; L = o.get('loose', .016) * B.k; sl = o.get('sleeve', .93); fl = o.get('flare', .10) * B.k; nf = o.get('folds', 9); sd = o.get('seed', 1); nk = B.J('neck_01'); hd = B.J('Head'); nu = unit(hd - nk); ny = nk + nu * (o.get('neck', .012)) * B.k
    x1 = max(abs(B.J('hand_l')[0]), .3) + .04; G = Grid(B, (-x1, yh - .03, -.34 * B.k), (x1, nk[1] + .12, .36 * B.k), .0085 * B.k); q = G.q; q.t = [q.arm('l'), q.arm('r')]; arm = np.maximum(q.grp('armL'), q.grp('armR')); up = q.y
    tl = np.where(q.x > 0, q.t[0][0], q.t[1][0]); La, Lb = q.t[0][2:]; cuff = La + Lb * sl if sl >= 0 else La * (1 + sl)
    f1 = fbm3(np.column_stack([q.x * 5, q.y * 2.2, q.z * 5]), sd, 3); wrk = noise3(np.column_stack([q.x * 9 + q.y * 14, q.y * 9 - q.x * 11, q.z * 6]), sd + 3)
    blouse = -.010 * gauss(up, yb, .022) + .016 * gauss(up, yb + .06 * B.k, .045 * B.k); inner = S01(.0, .25, arm)
    slo = o.get('sleeveloose', .010) * (1 - .55 * S01(La * .9, cuff, tl)); push = np.sin(tl * 150 / B.k + 2 * np.where(q.x > 0, q.t[0][1], q.t[1][1])) * .004 * S01(La * .75, La, tl) * S01(cuff, cuff - .10, tl) + np.sin(tl * 95 / B.k) * .003 * gauss(tl, La * .55, .06)
    off = (L + blouse + .006 * f1) * (1 - inner) + (slo + .010 + push + .004 * f1) * inner; d = q.d - off - .0035 * wrk * (1 - .4 * inner); d = G.soft(d, .008)
    # the skirt: a wide cone from the belt to the hem, with folds that deepen on the way down
    ring = np.abs(B.q[:, 1] - yb) < .03; tr = ring & (B.qw @ B.g['arm'] < .2); rx = np.abs(B.q[tr][:, 0]).max(); zc = (B.q[tr][:, 2].max() + B.q[tr][:, 2].min()) / 2; rz = (B.q[tr][:, 2].max() - B.q[tr][:, 2].min()) / 2
    hr = np.abs(B.q[:, 1] - .50 * H) < .06; hr &= B.qw @ B.g['arm'] < .2; hx = np.abs(B.q[hr][:, 0]).max() + .012; u = np.clip((yb - up) / (yb - yh), 0, 1.1); th = np.arctan2(q.x, q.z - zc); ph = noise3(np.column_stack([np.sin(th) * 1.3, np.cos(th) * 1.3, th * 0 + sd]), sd + 9) * 2.2
    amp = (.004 + .026 * u ** 1.2) * o.get('fold', 1.) * B.k; w = (np.sin(th * nf + ph) * .7 + .3 * np.sin(th * (nf * 2 + 1) - ph * 2)) * amp; flr = fl * u ** .85; ax_ = np.maximum(rx + .012 * B.k + (hx - rx) * S01(0, .45, u) + flr * .8, .05) + w + o.get('out', 0) * B.k; az_ = rz + (.014 + o.get('out', 0)) * B.k + .02 * S01(0, .4, u) + flr + w; rr = np.sqrt((q.x / ax_) ** 2 + ((q.z - zc) / az_) ** 2); sk = (rr - 1) * np.minimum(ax_, az_) * .9
    sk = np.maximum(sk, up - yb - .01); inn = (rr - 1 + (.013 * B.k) / np.minimum(ax_, az_)) * np.minimum(ax_, az_); hollow = np.maximum(inn, up - (yh + .085 * B.k)); 
    d = np.where(up < yb - .06, sk, smin(d, sk, .012)); hemw = yh + .008 * np.sin(th * 3 + sd); d = np.maximum(d, hemw - up)
    d = np.where((up < yb - .02) & (up > yb - .06) & (arm > .5), .05, d)
    vsl = o.get('v', .07) * B.k; gap = np.where((q.z > nk[2]) & (np.abs(q.x) < .02), S01(.018, .0, np.abs(q.x)) * vsl, 0); nd_ = (q.p - ny) @ unit(nu + np.array([0, .0, -.18])); d = np.maximum(d, nd_ + gap + .004); armh = arm + q.grp('hand'); d = np.where(armh > .45, np.maximum(d, tl - cuff), d); d = np.maximum(d, np.where((tl > cuff + .01) & (armh > .22) & ((up > yb) | (np.abs(q.x) > hx + .04)), .02, -1))
    if o.get('rag'): g_ = np.where(arm > .45, .6, 1.) * (noise3(q.p * 11, sd + 30) + .5 * noise3(q.p * 27, sd + 31)); low = np.where(arm > .45, S01(cuff - .035, cuff + .01, tl), S01(yh + .26 * B.k, yh, up)); d = np.maximum(d, (g_ + low * o['rag'] * 1.9 - 1.0) * .04)
    def wt(B, v):
        W = skinw(B, v)
        for e in '_l', '_r': own = [i for i, n in enumerate(B.names) if n.endswith(e) and B.g['hand'][i] > 0]; W[:, B.ix['lowerarm' + e]] += W[:, own].sum(1); W[:, own] = 0      # the cuff goes with the forearm, however the hand turns
        sl_ = S01(.3, .6, W @ (B.g['arm'] > 0).astype(float))[:, None]; Wt = norig(W.copy(), B, ('pelvis', 'spine', 'clavicle', 'upperarm', 'lowerarm', 'neck')); u = np.clip((yb - v[:, 1]) / (yb - yh), 0, 1); k = S01(.05, 1, u) * o.get('swing', .72); l = S01(-.07, .07, v[:, 0]); sw = np.zeros((len(v), 67)); long = np.clip((B.J('calf_l')[1] - v[:, 1]) / .3, 0, 1) * .55; sw[:, B.ix['thigh_l']] = k * l * (1 - long); sw[:, B.ix['thigh_r']] = k * (1 - l) * (1 - long); sw[:, B.ix['calf_l']] = k * l * long; sw[:, B.ix['calf_r']] = k * (1 - l) * long; sw[:, B.ix['pelvis']] = 1 - k; a = S01(yb + .02, yb - .05, v[:, 1])[:, None] * (1 - sl_); return Wt * (1 - a) + sw * a
    c = o['col']; bands = o.get('bands', []); info = dict(yb=yb, yh=yh, cuff=cuff, nk=ny, nu=nu, zc=zc, La=La, rx=rx)
    def paint(p, n):
        q = Q(B, p); al = np.where(p[:, 0] > 0, q.arm('l')[0], q.arm('r')[0]); aa = np.where(p[:, 0] > 0, q.arm('l')[1], q.arm('r')[1]); arm = np.maximum(q.grp('armL'), q.grp('armR')) * (al > .03) * (p[:, 1] > yb); th = np.arctan2(p[:, 0], p[:, 2] - zc); u_ = np.where(arm > .5, aa * .05, th * np.where(p[:, 1] > nk[1] - .11 * B.k, .105, .19) * B.k); v_ = np.where(arm > .5, al, p[:, 1])
        C, h, gl = wool(p, u_, v_, hexc(DYE[c]), sd, o.get('weave', 'twill'))
        lo = hexc(DYE[o['skirt']]) if o.get('skirt') else None
        if lo is not None: C2 = wool(p, u_, v_, lo, sd, 'twill')[0]; a = (p[:, 1] < yb)[:, None]; C = np.where(a, C2, C)
        edge = np.minimum.reduce([np.where(p[:, 1] < yb, p[:, 1] - yh, 9), np.where(arm > .5, cuff - al, 9), np.where((arm < .5) & (p[:, 1] > yb), -((p - ny) @ unit(nu + np.array([0, 0, -.18]))) , 9)])
        for a0, wd, ca, cb, pat in bands: C, h = band(C, h, (edge - a0 * B.k) / (wd * B.k), u_ / (wd * B.k), hexc(DYE[ca]), hexc(DYE[cb]), pat)
        ys = np.abs(p[:, 0]) < .004
        dirt = S01(.16, .0, np.where(p[:, 1] < yb, p[:, 1] - yh, 9)) * .5 + S01(.05, 0, np.where(arm > .5, cuff - al, 9)) * .3; C = soil(C, p, dirt * o.get('dirt', 1), sd); return C, h, gl
    M = Garment(B, G, d, int(o.get('tris', 3000)), 'tunic', wt, paint, (0, .06, 0, 0), lambda c_, n_: (n_[:, 1] < -.80) & (c_[:, 1] < yh + .03 * B.k) if not o.get('rag') else (n_[:, 1] < -.90) & (c_[:, 1] < yb - .1) & (np.hypot(c_[:, 0], c_[:, 2] - zc) < rx * .95), 1.); M.info = info; M.field = (G, d); return M
def wool(p, u, v, c, seed=0, weave='twill'):
    """wool: threads you can nearly count, dye that did not take evenly"""
    f = 2 * math.pi / .0068; n = fbm3(p * 9, seed, 3); n2 = noise3(p * 60, seed + 5); n3 = noise3(np.column_stack([u * 420, v * 60, p[:, 0] * 0]), seed + 7)
    if weave == 'twill': k = np.sin((v + u) * f) * .7 + .3 * np.sin(v * f * 1.0)
    elif weave == 'herring': k = np.sin((v + np.abs(((u / .03) % 2) - 1) * .03) * f)
    elif weave == 'check': k = np.sin((v + u) * f) * .6
    else: k = np.sin(v * f) * np.sin(u * f)
    C = c * (1 + .20 * n + .10 * n2 + .10 * n3 + .07 * k)[:, None] + np.array([6, 3, -3.]) * n[:, None]
    if weave == 'check': q = (((u / .075) % 1 < .2) * 1. + ((v / .075) % 1 < .2)) * .16; C = C * (1 - q)[:, None]
    return C, k * .35 + n2 * .35 + n3 * .25, np.full(len(p), .05)
def band(C, h, t, s, ca, cb, pat):
    """a woven band: t 0..1 across it, s along it in band widths"""
    a = (t > 0) & (t < 1); s = s % 1; e = (t < .13) | (t > .87); y = t * 2 - 1; x = s * 2 - 1
    if pat == 'diamond': k = (np.abs(x) + np.abs(y) < .62) ^ (np.abs(x) + np.abs(y) < .26)
    elif pat == 'zig': k = np.abs(np.abs(x) * 1.2 - .6 - y * .7) < .24
    elif pat == 'key': k = ((np.abs(x) < .62) & (np.abs(y) < .5)) & ~((np.abs(x + .1) < .36) & (np.abs(y + .1) < .24))
    elif pat == 'knot': k = (np.abs(np.sin(x * math.pi) * .55 - y) < .2) | (np.abs(np.sin(x * math.pi) * .55 + y) < .2)
    else: k = np.zeros(len(t), bool)
    q = np.where((k | e)[:, None], cb, ca) * (1 + .10 * np.sin(s * 80))[:, None]; g = np.clip(h, -1, 1); return np.where(a[:, None], q * (.95 + .08 * g)[:, None], C), np.where(a, h * .4 + .9 + .5 * k, h)
def soil(C, p, k, seed): n = fbm3(p * 14, seed + 20, 3); m = np.clip(k * (.7 + 1.1 * n) + np.clip(n - .32, 0, 1) * .35, 0, .8)[:, None]; return C * (1 - m) + np.array([52, 42, 32.]) * m
def trousers(B, o):
    """baggy to below the knee, then wound with strips of cloth to the ankle"""
    yb = .60 * B.H; ya = B.J('foot_l')[1] + .012 * B.k; kn = B.J('calf_l')[1] - .06 * B.k; G = Grid(B, (-.30 * B.k, ya - .03, -.24 * B.k), (.30 * B.k, yb, .26 * B.k), .008 * B.k); q = G.q; sd = o.get('seed', 3); bag = o.get('bag', .030) * B.k; wr = o.get('wraps', True); u = (q.y - kn) / (B.J('thigh_l')[1] - kn); sx = np.where(q.x > 0, 1, -1); lx = np.interp(q.y, [ya, B.J('calf_l')[1], B.J('thigh_l')[1]], [B.J('foot_l')[0], B.J('calf_l')[0], B.J('thigh_l')[0]]); th = np.arctan2(q.x * sx - lx, q.z)
    pl = np.sin(th * 7 + 2 * noise3(np.column_stack([q.x * 4, q.y * 3, q.z * 4]), sd)) * .006 * S01(-.1, .2, u) + noise3(np.column_stack([q.x * 12, q.y * 16, q.z * 12]), sd + 1) * .004; sag = gauss(u, .10, .13) * .55 + S01(-.02, .10, u) * S01(1.1, .4, u); off = np.where(q.y > kn, .008 + bag * sag + pl, .008)
    turn = (q.y * 1. + .5 * th / (2 * math.pi) * .055 * B.k * sx) / (.055 * B.k); saw = turn % 1
    if wr: off = np.where(q.y < kn, .007 * B.k + .0045 * saw, off)
    else: off = np.where(q.y < kn, .010 * B.k + pl * .6 + .008 * gauss(q.y, ya + .03, .02), off)
    d = q.d - off; d = np.where(q.y > kn, G.soft(d, .010), d if wr else G.soft(d, .008)); d = np.maximum(d, ya - q.y); d = np.where(q.grp('arm') > .4, .05, d)
    c, cw = hexc(DYE[o['col']]), hexc(DYE[o.get('wrap', 'undyed')])
    def paint(p, n):
        sx = np.where(p[:, 0] > 0, 1, -1); lx = np.interp(p[:, 1], [ya, B.J('calf_l')[1], B.J('thigh_l')[1]], [B.J('foot_l')[0], B.J('calf_l')[0], B.J('thigh_l')[0]]); th = np.arctan2(p[:, 0] * sx - lx, p[:, 2]); C, h, g = wool(p, th * .08, p[:, 1], c, sd, o.get('weave', 'plain'))
        if o.get('stripe'): C = np.where((np.sin(th * 14) > .35)[:, None], C * hexc(DYE[o['stripe']]) / np.maximum(1, c), C)
        if wr: a = p[:, 1] < kn; C2, h2, _ = wool(p, th * .06, p[:, 1], cw, sd + 2, 'herring'); s = ((p[:, 1] + .5 * th / (2 * math.pi) * .055 * B.k * sx) / (.055 * B.k)) % 1; C2 = C2 * (.45 + .55 * S01(.0, .16, s))[:, None]; h2 = h2 - 2 * S01(.10, 0, s); C = np.where(a[:, None], C2, C); h = np.where(a, h2, h)
        return soil(C, p, S01(.45, .05, p[:, 1]) * .6 * o.get('dirt', 1), sd), h, g
    return Garment(B, G, d, o.get('tris', 2200), 'legs', lambda B, v: norig(skinw(B, v), B, ('pelvis', 'spine_01', 'thigh', 'calf', 'foot')), paint, (0, .05, 0, 0), lambda c_, n_: (c_[:, 1] > yb - .02) | (n_[:, 1] < -.9) & (c_[:, 1] < ya + .01))
def shoes(B, o):
    h = B.J('foot_l')[1] + o.get('high', .05) * B.k; bx = B.q[(B.qw @ B.g['foot']) > .5]; lo, hi = bx.min(0) - .035, bx.max(0) + .035; G = Grid(B, (lo[0], -.012, lo[2]), (hi[0], h + .035, hi[2]), .0062 * B.k); q = G.q; fur = o.get('fur'); top = gauss(q.y, h - .006, .012) * .007; ft = B.q[(B.qw @ B.g['foot']) > .5]; d2, _ = cKDTree(ft[:, [0, 2]]).query(q.p[:, [0, 2]], workers=-1); d = np.minimum(q.d - .0075 * B.k, np.maximum(d2 - .006, q.y - (.050 if o.get('flat') else .012) * B.k)) - top - (.012 * np.abs(noise3(q.p * 90, 3)) * S01(h - .05, h - .02, q.y) if fur else 0); d = G.soft(d, .006); d = np.maximum(np.maximum(d, q.y - h), .001 - q.y); d = np.where(np.abs(q.x) < .004, .02, d); c = hexc(DYE[o.get('col', 'leather')])
    def paint(p, n):
        L, hh, g = hide(p, c, 4); a = S01(.014, .008, p[:, 1])[:, None]; L = L * (1 - a) + np.array([34, 26, 20]) * a; lace = np.abs(((p[:, 1] - .3 * p[:, 2]) / .022) % 1 - .5) < .09; L = np.where((lace & (p[:, 1] > .055))[:, None], L * .72, L); return soil(L, p, S01(.12, 0, p[:, 1]) * .6, 5), hh, g
    return Garment(B, G, d, o.get('tris', 900), 'shoes', lambda B, v: norig(skinw(B, v), B, ('calf', 'foot', 'ball')), paint, (0, .30, 0, 0), lambda c_, n_: (n_[:, 1] < -.95) & (c_[:, 1] < .004) & False)
def hide(p, c, seed): n = fbm3(p * 22, seed, 4); cr = np.abs(noise3(p * 55, seed + 1)); return c * (1 + .28 * n - .25 * (cr < .06))[:, None], n * .8 - (cr < .06) * .9, np.full(len(p), .28)
def belt(B, T, o):
    """round the tunic, with a tongue hanging from the ring"""
    yb = T.info['yb']; w = o.get('w', .034) * B.k; G = Grid(B, (-.32 * B.k, yb - .06 * B.k, -.28 * B.k), (.32 * B.k, yb + .06 * B.k, .30 * B.k), .0045 * B.k); g0, f0 = T.field; tq = nd.map_coordinates(f0.reshape(g0.n), ((G.q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); d = np.maximum(tq - .0075 * B.k, np.abs(G.q.y - yb) - w / 2); d = np.maximum(d, -(tq + .006)); d = np.where(G.q.grp('arm') > .5, .05, d); c = hexc(DYE[o.get('col', 'leather')]); zc = T.info['zc']
    def paint(p, n):
        C, h, g = hide(p, c, 8); t = (p[:, 1] - yb) / w; th = np.arctan2(p[:, 0], p[:, 2] - zc); e = np.abs(np.abs(t) - .38) < .05; C = np.where(e[:, None], C * .6, C)
        if o.get('studs'): s = (th * .19 / .034) % 1; k = ((s - .5) ** 2 + (t * w / .034) ** 2) < .06; C = np.where(k[:, None], hexc(DYE['gold']) * (.8 + .5 * (t[:, None] > 0)), C); h = h + k * 2.5
        return C, h, g
    M = Garment(B, G, d, 520, 'belt', lambda B, v: norig(skinw(B, v), B, ('pelvis', 'spine_01', 'spine_02')), paint, (0, .32, 0, 0), None, 1.)
    z = T.v[(np.abs(T.v[:, 1] - yb) < .03) & (np.abs(T.v[:, 0]) < .05)][:, 2].max(); return [M] + buckle(B, yb, z, w, o)
def buckle(B, y, z, w, o):
    k = B.k; r = w * .62; a = np.linspace(0, 2 * math.pi, 19)[:-1]; ring = trimesh.creation.torus(r, .0042 * k, 16, 6); ring.apply_translation([0, y, z + .012 * k]); tongue = trimesh.creation.box((w * .72, .17 * k, .006 * k)).subdivide(); tongue.apply_translation([.012 * k, y - .10 * k, z + .010 * k]); v = tongue.vertices.copy(); v[:, 2] += np.interp(y - v[:, 1], [0, .06 * k, .2 * k], [.004, .012 * k, .030 * k]); tongue.vertices = v; end = trimesh.creation.box((w * .80, .03 * k, .010 * k)); end.apply_translation([.012 * k, y - .19 * k, z + .040 * k])
    cm = hexc(DYE[o.get('metal', 'gold')]); lc = hexc(DYE[o.get('col', 'leather')])
    return [Plain(B, ring, 'metal', cm, 'pelvis'), Plain(B, tongue, 'hide', lc, 'pelvis'), Plain(B, end, 'metal', cm, 'pelvis')]
class Plain:
    """a small hard thing fixed to one bone"""
    def __init__(s, B, m, kind, col, bone):
        fn = m.face_normals; v = m.vertices[m.faces].reshape(-1, 3); vn = m.vertex_normals[m.faces].reshape(-1, 3); f3 = np.repeat(fn, 3, 0); s.v = v; s.n = np.where(((vn * f3).sum(1) > .75)[:, None], vn, f3); s.t = np.arange(len(v)).reshape(-1, 3); s.kind = kind; s.W = np.zeros((len(v), 67)); s.bump = 1.
        if isinstance(bone, str): s.W[:, B.ix[bone]] = 1
        else: s.W = bone(B, v)
        key = np.column_stack([np.round(s.v, 5), np.round(s.n, 2)]); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); s.v, s.n, s.W, s.t = s.v[f], s.n[f], s.W[f], inv.reshape(-1)[s.t]
        s.mat = (0, .75 if kind == 'metal' else .3, 0, 0)
        def paint(p, n):
            if kind == 'metal': q = fbm3(p * 60, 2, 3); return col * (1 + .45 * q + .25 * n[:, 1])[:, None], q, np.full(len(p), .75)
            return hide(p, col, 8)
        s.paint = paint
def brooches(B, T, o):
    """two domed bronze brooches with a string of beads between them"""
    k = B.k; out = []; y = B.J('spine_03')[1] + o.get('up', .09) * k; zs = []
    for s in (-1, 1):
        x = s * .075 * k; a = T.v[(np.abs(T.v[:, 0] - x) < .03) & (np.abs(T.v[:, 1] - y) < .04)]; z = a[:, 2].max(); zs.append(z); m = trimesh.creation.icosphere(2, 1.); m.apply_scale([.021 * k, .030 * k, .013 * k]); m.apply_translation([x, y, z]); out.append(Plain(B, m, 'metal', hexc(DYE['gold']), 'spine_03'))
    cs = [0x9a3324, 0xb58a3a, 0x3d6a86, 0xc9c0a4, 0x4c6b46]
    for i in range(9): t = (i + .5) / 9 * 2 - 1; x = t * .072 * k; y1 = y - (.045 * (1 - t * t) + .01) * k; a = T.v[(np.abs(T.v[:, 0] - x) < .03) & (np.abs(T.v[:, 1] - y1) < .04)]; m = trimesh.creation.icosphere(1, .0065 * k); m.apply_translation([x, y1, a[:, 2].max() + .004]); out.append(Plain(B, m, 'metal', hexc(cs[i % 5]), 'spine_03'))
    return out
def circlet(B, T, o):
    F = face(B); k = B.k; a = np.linspace(0, 2 * math.pi, 41)[:-1]; y = F['ey'] + .062 * k; v = []; c = np.array([0, y, F['hd'][2] + .004 * k])
    for t in a: d = np.array([math.sin(t), 0, math.cos(t)]); q = B.q[(np.abs(B.q[:, 1] - y + .012 * k * math.cos(t) * 0) < .010 * k) & (B.q[:, 1] > F['ey'])]; r = ((q - c) @ d).max() + o.get('out', .020) * k; h = .011 * k * (1 + .9 * math.exp(-(min(t, 2 * math.pi - t) / .18) ** 2)); u = np.array([0, .016 * k * -math.cos(t) * .6, 0]); v += [c + d * r + u + [0, -h, 0], c + d * (r + .004 * k) + u, c + d * r + u + [0, h, 0], c + d * (r - .006) + u]
    n = len(a); f = [(i * 4 + p, ((i + 1) % n) * 4 + p, ((i + 1) % n) * 4 + (p + 1) % 4, i * 4 + (p + 1) % 4) for i in range(n) for p in range(4)]; t = [x for q in f for x in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]; m = trimesh.Trimesh(np.array(v), t, process=False); m.fix_normals(); return Plain(B, m, 'metal', hexc(DYE[o.get('col', 'gold')]), 'Head')
def ropes(B, T, o):
    """wet rope wound round the body"""
    g0, f0 = T.field; yb = T.info['yb']; G = Grid(B, (-.32 * B.k, yb - .1 * B.k, -.28 * B.k), (.32 * B.k, B.J('neck_01')[1] + .02 * B.k, .30 * B.k), .0062 * B.k); q = G.q; t = nd.map_coordinates(f0.reshape(g0.n), ((q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); d = np.full(len(q.p), .05)
    for a, b in o.get('lines', [(.55, .10), (.45, .02), (-.6, .16)]): l = (q.y - yb - b * B.k - a * q.x); d = np.minimum(d, np.hypot(t - .010 * B.k, l / math.sqrt(1 + a * a)) - .0115 * B.k)
    d = np.where(q.grp('arm') > .3, .05, d); c = hexc(DYE[o.get('col', 'bark')]); return Garment(B, G, d, 1000, 'rope', T_weights(T), lambda p, n: (c * (1 + .5 * np.sin((p[:, 0] + p[:, 1] * .6) * 420) + .2 * noise3(p * 40, 3))[:, None], np.sin((p[:, 0] + p[:, 1] * .6) * 420), np.full(len(p), .3)), (0, .3, 0, 0))
def apron(B, T, o):
    yb = T.info['yb']; g0, f0 = T.field; G = Grid(B, (-.22 * B.k, o.get('hem', .30) * B.H, -.02), (.22 * B.k, B.J('spine_03')[1] + .12 * B.k, .34 * B.k), .0065 * B.k); q = G.q; t = nd.map_coordinates(f0.reshape(g0.n), ((q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); wd = np.where(q.y > yb, .115 + .05 * S01(yb + .25, yb, q.y), .19) * B.k; d = np.maximum(np.maximum(t - .010 * B.k, -(t + .003)), np.abs(q.x) - wd); d = np.maximum(d, -(q.z - T.info['zc'] - .02)); d = np.maximum(d, o.get('hem', .30) * B.H + .01 - q.y); c = hexc(DYE[o.get('col', 'tan')])
    return Garment(B, G, d, 900, 'apron', T_weights(T), lambda p, n: (soil(hide(p, c, 12)[0], p, np.full(len(p), .35), 3), hide(p, c, 12)[1], np.full(len(p), .25)), (0, .25, 0, 0))
def T_weights(T):
    tr = cKDTree(T.v)
    def f(B, v): d, i = tr.query(v, k=4); w = 1 / (d + .004); w /= w.sum(1, keepdims=True); return (T.W[i] * w[..., None]).sum(1)
    return f
def cloak(B, T, o):
    """a rectangle of heavy wool round the shoulders, pinned on the right so the sword arm is free"""
    H = B.H; hem = o.get('hem', .33) * H; nk = B.J('neck_01'); top = nk[1] + .035 * B.k; sd = o.get('seed', 5); G = Grid(B, (-.42 * B.k, hem - .02, -.42 * B.k), (.42 * B.k, top + .05, .30 * B.k), .0088 * B.k); q = G.q; u = np.clip((top - q.y) / (top - hem), 0, 1); th = np.arctan2(q.x, -(q.z - nk[2])); g0, f0 = T.field; t = nd.map_coordinates(f0.reshape(g0.n), ((q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); out = ((q.p < g0.lo + .02) | (q.p > g0.lo + g0.n * g0.c - .02)).any(1); t = np.where(out, np.maximum(t, .1), t); shx = abs(B.J('upperarm_l')[0]) + .05 * B.k
    u2 = np.clip(u, 0, 1); rx = np.interp(u2, [0, .10, .2, .5, 1], [.075, .16, shx + .012, shx + .03, shx + .075]) * 1.; rz = np.interp(u2, [0, .10, .2, .5, 1], [.085, .13, .165, .21, .25 + o.get('back', .02)]) * B.k; w = np.sin(th * o.get('folds', 7) + 1.6 * noise3(np.column_stack([np.sin(th) * 1.5, u * 1.2, np.cos(th) * 1.5]), sd)) * (.003 + .030 * u ** 1.1) * B.k; r = np.sqrt((q.x / (rx + w)) ** 2 + ((q.z - nk[2] + .015) / (rz + w)) ** 2); c0 = (r - 1) * np.minimum(rx, rz) * .85; c0 = smin(c0, t - .014 * B.k, .02); arm = q.grp('arm') * (q.d < .08); c0 = np.where(arm > .7, np.minimum(c0, q.d - .03), c0); shell = c0; g_ = nd.gaussian_filter(c0.reshape(G.n), .6)
    ga = o.get('gapat', -2.55); open_ = np.abs((th - ga + math.pi) % (2 * math.pi) - math.pi) - np.interp(u, [0, .07, .2, 1], [.12, .25, .95, 1.35]); shell = np.maximum(shell, -open_ * .25); al = np.where(q.x > 0, q.arm('l')[0], q.arm('r')[0]); shell = np.where((q.grp('arm') > .6) & (al > .13 * B.k) & (q.d < .06) & (q.y > .62 * H), .03, shell); shell = np.maximum(np.maximum(shell, hem - q.y), q.y - top + .02 * np.cos(th)); c = hexc(DYE[o['col']])
    def wt(B, v): W = norig(skinw(B, v, 40), B, ('spine', 'clavicle', 'neck', 'pelvis')); u = np.clip((top - v[:, 1]) / (top - hem), 0, 1); a = np.zeros((len(v), 67)); l = S01(-.12, .12, v[:, 0]); k = S01(.55, 1, u) * .35; a[:, B.ix['spine_01']] = .4 * (1 - k); a[:, B.ix['pelvis']] = .6 * (1 - k); a[:, B.ix['thigh_l']] = k * l; a[:, B.ix['thigh_r']] = k * (1 - l); s = S01(.22, .55, u)[:, None]; return W * (1 - s) + a * s
    def paint(p, n):
        th = np.arctan2(p[:, 0], -(p[:, 2] - nk[2])); C, h, g = wool(p, th * .3, p[:, 1], c, sd, o.get('weave', 'herring')); e = p[:, 1] - hem
        for a0, wd, ca, cb, pat in o.get('bands', []): C, h = band(C, h, (e - a0 * B.k) / (wd * B.k), th * .33 / (wd * B.k), hexc(DYE[ca]), hexc(DYE[cb]), pat)
        return soil(C, p, S01(.18, 0, e) * .6, sd), h, g
    out = [Garment(B, G, shell, o.get('tris', 2200), 'cloak', wt, paint, (0, .05, 0, 0), lambda c_, n_: (nd.map_coordinates(g_, ((c_ - G.lo) / G.c).T, order=1) < -.011 * B.k) | (np.abs(n_[:, 1]) > .8) & (c_[:, 1] < hem + .03) | (n_[:, 1] > .75) & (np.hypot(c_[:, 0], c_[:, 2] - nk[2]) < .07 * B.k))]
    if o.get('pin', True): t_ = trimesh.creation.torus(.030 * B.k, .0045 * B.k, 20, 6); g1 = out[0]; a = ga - np.sign(ga) * .42; a = np.array([math.sin(a), 0, -math.cos(a)]); c1 = g1.v[(g1.v[:, 1] > nk[1] - .10 * B.k) & (g1.v[:, 1] < nk[1] - .05 * B.k)]; j = (unit(c1 - nk) @ a).argmax(); t_.apply_transform(trimesh.geometry.align_vectors([0, 0, 1], a)); t_.apply_translation(c1[j] + a * .006); out.append(Plain(B, t_, 'metal', hexc(DYE['gold']), 'spine_03'))
    return out
def fleece(B, T, o):
    """a sheepskin over one shoulder, curls and all, held by a strap"""
    g0, f0 = T.field; nk = B.J('neck_01'); sh = B.J('upperarm_l') * np.array([1 if o.get('side', 1) > 0 else -1, 1, 1]); G = Grid(B, (-.30 * B.k, .55 * B.H, -.24 * B.k), (.40 * B.k, nk[1] + .11 * B.k, .27 * B.k), .0062 * B.k); q = G.q; t = nd.map_coordinates(f0.reshape(g0.n), ((q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); sx = q.x * o.get('side', 1); al = q.arm('l' if o.get('side', 1) > 0 else 'r')[0]
    a = q.p / B.k; cr = np.abs(noise3(a * 30, 2)) * .6 + np.abs(noise3(a * 62, 3)) * .4; thick = (.015 + .026 * cr) * B.k; ln = (sx + .035 * B.k) - (nk[1] + .02 * B.k - q.y) * .30; edge = -np.minimum(ln, .07 * B.k - (al - .06 * B.k)) + .018 * noise3(a * 13, 5); low = (nk[1] - .30 * B.k + .05 * noise3(a * 9, 6)) - q.y; d = np.maximum(t - thick, -(t + .004)); e = np.maximum(edge * .8, low * .8); d = smax(d, e, .02); d = np.maximum(d, (q.p - nk - np.array([0, .035 * B.k, 0])) @ unit(np.array([-.25 * o.get('side', 1), 1, -.1]))); c = hexc(DYE[o.get('col', 'white')])
    def paint(p, n): a = p / B.k; f = np.abs(noise3(a * 30, 2)) * .6 + np.abs(noise3(a * 62, 3)) * .4; k = noise3(a * 150, 4); C = c * (.70 + .85 * f + .14 * k)[:, None]; return soil(C, p, np.full(len(p), .12), 9), f * 5 + k * 1.2, np.full(len(p), .03)
    return Garment(B, G, d, o.get('tris', 1900), 'fleece', lambda B, v: norig(skinw(B, v), B, ('spine', 'clavicle', 'upperarm', 'neck')), paint, (0, .02, 0, 0))
def scarf(B, T, o):
    nk = B.J('neck_01'); hd = B.J('Head'); G = Grid(B, (-.17 * B.k, nk[1] - .09 * B.k, -.17 * B.k), (.17 * B.k, nk[1] + .12 * B.k, .19 * B.k), .0055 * B.k); q = G.q; y = (q.y - nk[1]) / B.k; r = np.hypot(q.x, q.z - nk[2] - .012); th = np.arctan2(q.x, q.z - nk[2]); tl = y + .02 * np.cos(th); R = (.082 + .5 * np.clip(-tl, 0, .1)) * B.k; d = r - R - .012 * np.sin(tl * 150 + th * 2) * .5 - .012 * noise3(q.p * 16, 3); d = np.minimum(np.maximum(d, np.abs(tl - .012) * B.k - .045 * B.k), np.maximum(q.d - .022, np.abs(tl) * B.k - .05 * B.k)); d = np.maximum(d, -(r - .050 * B.k)); c = hexc(DYE[o['col']])
    return Garment(B, G, d, 900, 'scarf', lambda B, v: norig(skinw(B, v), B, ('spine_03', 'clavicle', 'neck')), lambda p, n: wool(p, np.arctan2(p[:, 0], p[:, 2]) * .1, p[:, 1], c, 5, 'plain'), (0, .05, 0, 0))
def hood(B, o, T):
    """a hood with a short cape, pushed back or up"""
    nk, hd = B.J('neck_01'), B.J('Head'); e = B.r['eyes']; ey = hd[1] + e[1]; ez = hd[2] + e[2]; k = B.k; ch = hd + np.array([0, .075, .005]) * k; G = Grid(B, (-.24 * k, nk[1] - .15 * k, -.24 * k), (.24 * k, ch[1] + .20 * k, .22 * k), .0066 * k); q = G.q; g0, f0 = T.field; t_ = nd.map_coordinates(f0.reshape(g0.n), ((q.p - g0.lo) / g0.c).T, order=1, mode='nearest'); d = G.soft(np.minimum(q.d - .020 * k, np.where(q.y < nk[1] + .05 * k, t_ - .012 * k, 9)) - .004 * noise3(q.p * 14, 2), .008); hdq = q.y > nk[1] + .03 * k; sp = np.sqrt((q.x / 1.0) ** 2 + ((q.y - ch[1] - .012 * k) / 1.18) ** 2 + ((q.z - ch[2] + .025 * k) / 1.12) ** 2) - .112 * k; d = np.where(q.y > nk[1], np.minimum(d, sp), d); fx = np.sqrt((q.x / (.069 * k)) ** 2 + ((q.y - ey + .025 * k) / (.105 * k)) ** 2); d = np.maximum(d, np.where(q.z > ez - .055 * k, (1 - fx) * .05, -.05)); cut = nk[1] - .10 * k + .02 * k * np.cos(np.arctan2(q.x, q.z) * 2); d = np.maximum(d, cut - q.y); inner = np.minimum(np.minimum(q.d - .006, sp + .014 * k), np.where(q.y < nk[1] + .05 * k, t_ - .001 * k, 9)); d = np.maximum(d, -inner); al = np.where(q.x > 0, q.arm('l')[0], q.arm('r')[0]); d = np.maximum(d, al - .08 * k); c = hexc(DYE[o['col']])
    def wt(B, v): W = norig(skinw(B, v), B, ('spine_03', 'clavicle', 'neck', 'Head')); return W
    return Garment(B, G, d, o.get('tris', 1500), 'hood', wt, lambda p, n: wool(p, np.arctan2(p[:, 0], p[:, 2]) * .1, p[:, 1], c, 6, 'twill'), (0, .05, 0, 0))

# ================================================================== hair
def strands(p, seed, f, pole=None, axis=None):
    """fine lines that run down the hair, or in towards the knot it is tied in (pole, and which way that knot faces)"""
    w = noise3(p * 26, seed + 4)
    if pole is None: a, b, l = (p[:, 0] + .006 * w) * f, (p[:, 2] + .006 * noise3(p * 26, seed + 5)) * f, p[:, 1] * 9
    else: d = p - pole; z = unit(np.asarray(axis, float)); x = unit(np.cross(z, [0, 0, 1.] if abs(z[2]) < .9 else [0, 1., 0])); y = np.cross(z, x); th = np.arctan2(d @ y, d @ x) + .10 * w; a, b, l = np.cos(th) * f * .085, np.sin(th) * f * .085, np.linalg.norm(d, axis=1) * 9
    return noise3(np.column_stack([a, b, l]), seed) * (.30 if f > 170 else .6) + noise3(np.column_stack([a * 2.3, b * 2.3, l * 1.4]), seed + 1) * .32 + noise3(np.column_stack([a * 5.6, b * 5.6, l * 1.8]), seed + 2) * (.38 if f > 170 else 0)
def hairpaint(c, st, seed):
    c = np.asarray(c, float)
    def paint(p, n): s = st(p); l = noise3(p * 24, seed + 6); return c * np.clip(1 + .42 * s + .20 * l, .35, 1.7)[:, None] + np.clip(s, 0, 1)[:, None] * .035, s * 1.15, np.full(len(p), .30)
    return paint
def face(B):
    """where the features are: eyes, nose, chin, from the shape of the head"""
    hd = B.J('Head'); e = B.r['eyes']; ey, ez = hd[1] + e[1], hd[2] + e[2]; m = (np.abs(B.q[:, 0]) < .012 * B.k) & (B.q[:, 1] > hd[1] - .06 * B.k) & (B.q[:, 1] < ey) & (B.q[:, 2] > hd[2] + .04 * B.k); f = B.q[m]; nose = f[f[:, 2].argmax()]; low = f[f[:, 2] > nose[2] - .045 * B.k]; chin = low[low[:, 1] < nose[1] - .035 * B.k]; cy = chin[:, 1].min(); return dict(ey=ey, ez=ez, ny=nose[1], nz=nose[2], cy=cy, cz=np.median(chin[chin[:, 1] < cy + .02][:, 2]), ex=e[0], hd=hd)
def beard(B, o):
    F = face(B); k = B.k; L = o.get('long', .02) * k; T_ = o.get('thick', .013) * k; hd = F['hd']; D = F['ey'] - F['cy']; G = Grid(B, (-.115 * k, F['cy'] - .05 * k - L * 1.25, hd[2] - .05 * k), (.115 * k, F['ey'] + .02 * k, F['nz'] + .05 * k), .0036 * k); q = G.q; a = (q.y - F['cy']) / D; az = np.abs(np.arctan2(q.x, q.z - hd[2] - .012 * k)); w = np.abs(q.x) / (.030 * k)
    top = np.interp(az, [0, .16, .36, .6, .95, 1.35, 1.6, 1.9], [.455, .45, .34, .33, .47, .95, 1.02, .8]) + .035 * noise3(q.p * 40, 3); m = S01(0, .10, top - a) * S01(1.78, 1.50, az); lip = S01(1.0, .72, np.sqrt((q.x / (.0265 * k)) ** 2 + ((a - .335) / .062) ** 2)); m = m * (1 - lip); m *= S01(-.95, -.55, a)
    st = strands(q.p, 7, 120. / k); moust = gauss(a - .10 * np.clip(.02 * k - np.abs(q.x), 0, 1) / k, .425 - 1.6 * np.abs(q.x) / k * (np.abs(q.x) > .012 * k) * .8, .055) * S01(.040 * k, .024 * k, np.abs(q.x)) * .0085 * k; fr = S01(1.15, .15, az); th = T_ * (.40 + .60 * fr) * m + moust + .0042 * st * m; d = np.where(m > .02, G.soft(q.d, .0035) - th + .003 * (1 - m), .02); d = np.where(q.grp('head') < .5, .03, d)
    cx, cyy, czz = 0, F['cy'] + .012 * k, F['cz'] - .012 * k; t = np.clip((cyy - q.y) / max(L, 1e-4), 0, 1.3); br = o.get('braids', 0)
    if br:
        for s_ in ([0] if br == 1 else [-.021, .021] if br == 2 else [-.04, 0, .04]):
            r = (.017 - .006 * t + .0035 * np.abs(np.sin((q.y) * 95 / k))) * k * (1.15 if br == 1 else 1); e = np.hypot(q.x - s_ * k * (1 + .35 * t), q.z - czz - .010 * k * np.sin(t * 2.2) - .004) - r + .0016 * np.sin(q.y * 190 / k + np.sign(q.x - s_ * k) * 1.6); e = np.maximum(np.maximum(e, cyy - L - q.y), q.y - cyy); d = smin(d, e, .008 * k)
        r = np.sqrt((q.x / (.052 * k)) ** 2 + ((q.y - cyy) / (.045 * k)) ** 2 + ((q.z - czz + .012 * k) / (.034 * k)) ** 2) - 1; d = smin(d, r * .034 * k - .002 * st, .010 * k)
    elif L > .004:
        wd = np.interp(t, [0, .4, 1, 1.3], [.050, .043, .014, .004]) * k * o.get('wide', 1); dp = np.interp(t, [0, .5, 1, 1.3], [.032, .026, .009, .003]) * k; e = (np.sqrt((q.x / wd) ** 2 + ((q.z - czz + .010 * k - .012 * k * t) / dp) ** 2) - 1) * dp * .8 - .0050 * st; e = np.maximum(np.maximum(e, cyy - L * 1.05 - q.y + .010 * strands(q.p, 9, 60 / k)), q.y - cyy - .012 * k); d = smin(d, e, .014 * k)
    c = hexc(DYE[o['col']]); return Garment(B, G, d, o.get('tris', 1300), 'beard', lambda B, v: norig(np.eye(67)[np.full(len(v), B.ix['Head'])], B, ('Head',)), hairpaint(c, lambda p: strands(p, 7, 210 / k), 7), (0, .22, 0, 0), None, 1.)
def hair(B, o):
    """style: knot (tied up on the crown, shaved low), swept (combed back in heavy locks to a tie at the nape: the braid from there on is js/braid.js, and swings), tail (tied at the neck), loose (to the collar), weed (wet, hanging)"""
    F = face(B); k = B.k; hd = F['hd']; st = o['style']; c0 = np.array([0, F['ey'] + .030 * k, hd[2] - .006 * k]); lo = -.30 if st in ('loose', 'weed') else -.13; G = Grid(B, (-.15 * k, F['ey'] + lo * k, hd[2] - .19 * k), (.15 * k, F['ey'] + .24 * k, F['nz'] + .02 * k), .0046 * k); q = G.q; r = q.p - c0; el = np.arctan2(r[:, 1], np.hypot(r[:, 0], r[:, 2])); az = np.abs(np.arctan2(r[:, 0], r[:, 2])); line = np.interp(az, [0, .35, .7, 1.0, 1.25, 1.5, 1.75, 2.1, 3.15], o.get('line', [.70, .68, .58, .34, .16, .05, -.12, -.42, -.70])) + .03 * noise3(q.p * 34, 2); m = S01(-.02, .30, el - line)
    kn = np.array([0, F['ey'] + .118 * k, hd[2] - .092 * k]) if st == 'knot' else np.array([0, F['ey'] - .03 * k, hd[2] - .096 * k]); tied = st in ('knot', 'tail', 'swept'); ax = kn - c0 if tied else None
    if st == 'swept': kn = np.array([0, F['ey'] - .074 * k, hd[2] - .083 * k]); ax = kn - c0
    ss = strands(q.p, 11, 150 / k, kn if tied else None, ax); th = o.get('thick', .012) * k * m + .0034 * ss * m; d = np.where(m > .02, G.soft(q.d, .004) - th + .004 * (1 - m), .02); d = np.where(q.grp('skull') < .4, .03, d)
    if st == 'swept':        # locks: broad ridges that all run to the tie, higher over the crown, thin at the temples; a few have come loose over the ears
        lk = strands(q.p, 31, 34 / k, kn, ax); l2 = strands(q.p, 37, 80 / k, kn, ax); top = S01(-.05, .10, r[:, 1] / k) * S01(-.35, .5, el); near = np.linalg.norm(q.p - kn, axis=1) / k; dome = S01(.02, .10, near)
        d = np.where(m > .02, G.soft(q.d, .004) - (o.get('thick', .012) * (.55 + .65 * top) * dome * k + .0075 * lk * dome * k + .0040 * l2 * k + .0026 * ss) * m + .004 * (1 - m), .02); d = np.where(q.grp('skull') < .4, .03, d); e = np.sqrt((q.x / (.024 * k)) ** 2 + ((q.y - kn[1]) / (.021 * k)) ** 2 + ((q.z - kn[2] + .004 * k) / (.024 * k)) ** 2) - 1; d = smin(d, e * .022 * k - .002 * ss, .012 * k)
        for sx, y0_, dl, ph in ((1, .006, .098, 0.), (-1, .010, .074, 1.4), (1, -.012, .070, 2.3)):
            t = np.clip((F['ey'] + (y0_ + .035) * k - q.y) / (dl * k), 0, 1); cx = sx * (.0755 + .010 * np.sin(t * 2.6)) * k; cz = hd[2] + (.030 + .010 * np.sin(t * 5 + ph) - .006 * ph) * k; e = np.hypot((q.x - cx) * 1.25, q.z - cz) - (.0075 * (1 - t) ** .6 + .0012) * k - .0012 * ss; e = np.maximum(e, np.abs(q.y - (F['ey'] + (y0_ + .035 - dl * .5) * k)) - dl * .5 * k); d = smin(d, e, .007 * k)
    if st == 'knot': e = np.sqrt((q.x / 1.0) ** 2 + ((q.y - kn[1]) * 1.05) ** 2 + (q.z - kn[2]) ** 2); tw = np.arctan2(q.y - kn[1], q.x); d = smin(d, e - .029 * k - .0035 * np.sin(tw * 2 + e * 200) * k - .002 * ss, .008 * k); tie = np.maximum(np.abs(((q.p - kn) @ unit(kn - c0)) + .030 * k) - .006 * k, e - .044 * k); d = np.minimum(d, np.maximum(tie, e - .05 * k))
    if st == 'tail':
        t = np.clip((kn[1] - q.y) / (.20 * k), -.2, 1.2); e = np.hypot(q.x, q.z - kn[2] + .02 * k * np.sin(t * 2)) - (.021 - .010 * np.clip(t, 0, 1)) * k - .003 * np.abs(np.sin(q.y * 95 / k)); G2 = e; d = smin(d, np.maximum(np.maximum(e, q.y - kn[1] - .01), kn[1] - .10 * k - q.y), .012 * k)
    if st in ('loose', 'weed'):
        y0 = F['ey'] - .01 * k; ln = o.get('len', .17) * k; t = (y0 - q.y) / ln; R = np.hypot(q.x / 1.02, (q.z - hd[2] + .020 * k) / 1.12); lk = .006 * np.sin(np.arctan2(q.x, q.z) * (13 if st == 'weed' else 9) + 3 * noise3(q.p * 9, 4)); sh = np.abs(R - (.081 + .020 * np.clip(t, 0, 1)) * k + lk * (1 + t)) - (.013 - .006 * np.clip(t, 0, 1)) * k - .003 * ss; e = np.maximum(np.maximum(sh, t * ln - ln * (.82 + .25 * noise3(np.column_stack([q.x * 38, q.z * 38, q.z * 0]), 6)) ), -t * ln - .05 * k); e = np.maximum(e, (1.36 - az) * .06 * k); d = smin(d, e, .016 * k)
    c = hexc(DYE[o['col']]); sp = lambda p: strands(p, 11, 200 / k, kn if tied else None, ax)
    hw = lambda B, v: (lambda a: np.eye(67)[B.ix['Head']] * (1 - a) + norig(skinw(B, v, 60), B, ('spine_03', 'neck', 'Head')) * a)(S01(F['cy'] + .02 * k, F['cy'] - .05 * k, v[:, 1])[:, None])
    pt = hairpaint(c, sp, 11)
    if st == 'swept':
        p0 = pt
        def pt(p, n): C, h, g = p0(p, n); a = strands(p, 31, 34 / k, kn, ax); b = strands(p, 37, 80 / k, kn, ax); u = S01(.12, .02, np.linalg.norm(p - kn, axis=1) / k); return C * np.clip(1 + .38 * a + .26 * b - .25 * u, .38, 1.6)[:, None] + np.clip(a + b, 0, 1)[:, None] * np.array([.05, .028, .008]), h * 1.2 + b * .8, g
    return Garment(B, G, d, o.get('tris', 1500), 'hair', hw, pt, (0, .22, 0, 0))

# ================================================================== put together
def raster(uv, t, W, H, cb, pad=1.2):
    """every texel's triangle and place in it"""
    tri = np.full((H, W), -1, int); bar = np.zeros((H, W, 3), 'f4'); best = np.full((H, W), -9.); p = uv * [W, H]
    for i, (a, b, c) in enumerate(p[t]):
        lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 2, 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, [W, H]); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9 or (hi <= lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; v = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w = 1 - u - v; e = np.minimum(np.minimum(u, v), w); s = np.s_[lo[1]:hi[1], lo[0]:hi[0]]; ok = (e > np.maximum(best[s], -.6)); 
        if not ok.any(): continue
        best[s][ok] = e[ok]; tri[s][ok] = i; q = np.clip(np.stack([u, v, w], -1), 0, 1); q /= q.sum(-1, keepdims=True); bar[s][ok] = q[ok]
    return tri, bar, best
def build(root, kind, spec):
    B = Body(f'{root}/{kind}', spec.get('bulk')); parts = []; T = tunic(B, spec['tunic']); parts.append(T); parts.append(trousers(B, spec.get('trousers', {'col': 'walnut'}))); parts.append(shoes(B, spec.get('shoes', {})))
    if 'over' in spec: T = tunic(B, spec['over']); parts.append(T)
    if spec.get('belt', True) is not None: parts += belt(B, T, spec.get('belt') if isinstance(spec.get('belt'), dict) else {})
    for n, f in (('apron', apron), ('fleece', fleece), ('scarf', scarf), ('cloak', cloak), ('brooches', brooches), ('circlet', circlet), ('ropes', ropes)):
        if n in spec: g = f(B, T, spec[n]); parts += g if isinstance(g, list) else [g]
    for n, f in (('hood', hood), ('beard', beard), ('hair', hair)):
        if n in spec: parts.append(f(B, spec[n], T) if f is hood else f(B, spec[n]))
    for f in spec.get('extra', []): g = f(B, T); parts += g if isinstance(g, list) else [g]
    # what is left of the person: the head, and the hands past the cuffs
    b = B.B; AW = B.im.size[0]; bodyw = spec.get('bodytile', 512) / AW; hd = (b['uv'][:, 0] > bodyw); arm = B.dense @ B.g['arm']; hand = B.dense @ B.g['hand']; q = Q(B, b['pos']); al = np.where(b['pos'][:, 0] > 0, q.arm('l')[0], q.arm('r')[0]); cuff = T.info['cuff']; vis = hd | (arm > .5) & ((b['mat'][:, 0] > .5) | (hand > .5)) & (al > cuff - .035) ; nk = B.J('neck_01'); 
    skinneck = (b['mat'][:, 0] > .5) & (b['pos'][:, 1] > nk[1] - .10 * B.k) & (arm < .3); vis = vis | skinneck; tk = b['t'][vis[b['t']].all(1)]
    if 'hood' in spec: pass
    # ---- atlas: cloth, then the head, then the hands
    res = spec.get('res', 1.0); C = int(1024 * res); HT = int(spec.get('head', 768) * res); HT -= HT % 8; HD = C - HT if C - HT >= 128 * res else int(256 * res)
    hu = b['uv'][np.unique(tk)]; isb = hu[:, 0] <= bodyw; box_h = (bodyw, 0, bodyw + 768 / AW, 1.0)
    im = Image.new('RGBA', (C + HT, C)); nm = Image.new('RGB', (C + HT, C), (128, 128, 255)); AT = np.array([C + HT, C], float); src = np.array(B.im.size, float); 
    crop = lambda I, bx, w, h: I.crop((round(bx[0] * I.size[0]), round(bx[1] * I.size[1]), round(bx[2] * I.size[0]), round(bx[3] * I.size[1]))).resize((w, h), Image.LANCZOS)
    im.paste(crop(B.im, box_h, HT, HT), (C, 0)); nm.paste(crop(B.nm, box_h, HT, HT), (C, 0)); nu = b['uv'].copy(); on = b['uv'][:, 0] > bodyw; nu[on] = np.column_stack([C + (b['uv'][on][:, 0] - box_h[0]) / (box_h[2] - box_h[0]) * HT, b['uv'][on][:, 1] * HT]) / AT
    if spec.get('hair') or spec.get('beard') or spec.get('haircol'):
        F = face(B); hc = hexc(DYE[spec.get('haircol') or (spec.get('hair') or spec['beard'])['col']]); th_ = tk[on[tk].all(1)]; tr_, br_, _b = raster((nu * AT - [C, 0]) / HT, th_, HT, HT, None); ok = tr_ >= 0; pp = (b['pos'][th_[tr_[ok]]] * br_[ok][..., None]).sum(1); A = np.asarray(im).astype('f4').copy(); T0 = A[:HT, C:C + HT, :3]; px = T0[ok]; L_ = px @ [.3, .59, .11]; ref = np.percentile(L_, 70); r_ = pp - np.array([0, F['ey'] + .030 * B.k, F['hd'][2]]); el_ = np.arctan2(r_[:, 1], np.hypot(r_[:, 0], r_[:, 2])); az_ = np.abs(np.arctan2(r_[:, 0], r_[:, 2])); up_ = S01(-.10, .05, el_ - np.interp(az_, [0, .7, 1.1, 1.5, 1.8, 2.2, 3.15], [.52, .42, .05, -.25, -.45, -.75, -.95])); lowf = S01(.62, .48, (pp[:, 1] - F['cy']) / (F['ey'] - F['cy'])) * (pp[:, 2] > F['hd'][2]) * (1 if 'beard' in spec else 0); brow = gauss(pp[:, 1], F['ey'] + .020 * B.k, .010 * B.k) * (pp[:, 2] > F['ez'] - .02) * .8; m_ = np.clip(np.maximum(np.maximum(up_, lowf), brow) * S01(ref * .98, ref * .62, L_) + up_ * .45 * ('hair' in spec) + (pp[:, 2] < F['hd'][2] - .055 * B.k) * bool(spec.get('tie')), 0, 1)[:, None]; px = px * (1 - m_) + hc * (1 + .5 * strands(pp, 21, 170 / B.k, F['hd'] + np.array([0, .10, -.10]) * B.k, [0, .5, -1.]))[:, None] * (.35 + .75 * (L_[:, None] / ref) ** 1.4) * m_; T0[ok] = px; A[:HT, C:C + HT, :3] = T0; im = Image.fromarray(np.clip(A, 0, 255).astype('u1'))
    ub = [i for i in np.unique(tk) if not on[i]]
    if ub:                                               # clusters of the skin's own texture that are still seen, packed in a strip
        P_ = b['uv'][ub] * src; from scipy.cluster.hierarchy import fcluster, linkage
        cl = fcluster(linkage(P_, 'single'), 26, 'distance'); n = cl.max(); bx = [(P_[cl == i].min(0) - 3, P_[cl == i].max(0) + 3) for i in range(1, n + 1)]; hs = [x[1][1] - x[0][1] for x in bx]; ws = [x[1][0] - x[0][0] for x in bx]; k = min(HD / max(hs), HT / sum(ws), 1.6); x = 0
        for i in range(n): lo, hi = bx[i]; w_, h_ = max(2, int((hi[0] - lo[0]) * k)), max(2, int((hi[1] - lo[1]) * k)); r = (lo[0] / src[0], lo[1] / src[1], hi[0] / src[0], hi[1] / src[1]); im.paste(crop(B.im, r, w_, h_), (C + x, HT)); nm.paste(crop(B.nm, r, w_, h_), (C + x, HT)); ii = np.array(ub)[cl == i + 1]; nu[ii] = (np.array([C + x, HT]) + (b['uv'][ii] * src - lo) / (hi - lo) * [w_, h_]) / AT; x += w_
    # ---- cloth: charts
    V = np.concatenate([p.v for p in parts]); N = np.concatenate([p.n for p in parts]); W_ = np.concatenate([p.W for p in parts]); off = np.cumsum([0] + [len(p.v) for p in parts]); F_ = np.concatenate([p.t + o for p, o in zip(parts, off)]); part = np.concatenate([np.full(len(p.t), i) for i, p in enumerate(parts)])
    at = xatlas.Atlas(); fine = np.concatenate([np.full(len(p.v), {'beard': 2.3, 'hair': 2.0, 'metal': 1.4}.get(p.kind, 1.)) for p in parts])[:, None]; VF = V * fine; at.add_mesh(VF.astype('f4'), F_.astype('u4'), N.astype('f4')); co = xatlas.ChartOptions(); co.max_iterations = 2; co.max_cost = 4.; po = xatlas.PackOptions(); po.resolution = C; po.padding = 3; po.bilinear = True; po.bruteForce = False
    ar = np.linalg.norm(np.cross(VF[F_[:, 1]] - VF[F_[:, 0]], VF[F_[:, 2]] - VF[F_[:, 0]]), axis=1).sum() / 2; tpu = C / math.sqrt(ar) * .80
    for _ in range(12):
        po.texels_per_unit = tpu; at.generate(co, po); ok = at.atlas_count == 1 and at.width <= C and at.height <= C
        if ok: break
        tpu *= .95
    vm, fi, uv = at[0]; uv = uv * [at.width, at.height] / C; fi = fi.astype(int); tri, bar, best = raster(uv, fi, C, C, None); has = tri >= 0; ty, tx = np.where(has); tt = tri[has]; w = bar[has][..., None]; Vv, Nv = V[vm], N[vm]; P = (Vv[fi[tt]] * w).sum(1); Nn = unit((Nv[fi[tt]] * w).sum(1))
    col = np.zeros((C, C, 3)); hh = np.zeros((C, C)); gl = np.zeros((C, C)); pt = part[tt] if len(fi) == len(F_) else None; bumpk = np.ones((C, C))
    for i, p in enumerate(parts):
        a = pt == i
        if a.any(): c_, h_, g_ = p.paint(P[a], Nn[a]); col[ty[a], tx[a]] = c_; hh[ty[a], tx[a]] = h_; gl[ty[a], tx[a]] = g_
    # ---- openness, from every piece at once, painted in
    R = Rays(np.vstack([V, b['pos']]), np.vstack([F_, tk + len(V)])); ao = openness(R, V, N, 40, .22 * B.k, .004); aot = (ao[vm][fi[tt]] * bar[has]).sum(1); k = np.zeros((C, C)); k[ty, tx] = .38 + .62 * np.clip(aot * 1.25, 0, 1); col *= k[..., None]
    ix = nd.distance_transform_edt(~has, return_distances=False, return_indices=True); col = col[ix[0], ix[1]]; hh = hh[ix[0], ix[1]]
    mm = 1000 / tpu; hs = nd.gaussian_filter(hh, .55); gx = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) * .5; gy = (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) * .5; s = .75; e = has & nd.binary_erosion(has, iterations=2); gx *= e; gy *= e; nn = np.dstack([-gx * s, gy * s, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    im.paste(Image.fromarray(np.clip(np.dstack([col, np.full((C, C), 255.)]), 0, 255).astype('u1')), (0, 0)); nm.paste(Image.fromarray(np.clip(nn * 127.5 + 127.5, 0, 255).astype('u1')), (0, 0))
    # ---- meshes out
    aoh = np.ones(len(b['pos'])); out = []; u = np.unique(tk); mp = np.full(len(b['pos']), -1); mp[u] = np.arange(len(u)) + len(vm); mats = np.concatenate([np.tile(np.array(p.mat, 'f4'), (len(p.v), 1)) for p in parts])[vm]
    top = np.argsort(-W_, 1)[:, :4]; wg = np.take_along_axis(W_, top, 1); wg[wg < .01] = 0; wg /= wg.sum(1, keepdims=True); top = np.where(wg > 0, top, 0)
    out.append(dict(name='Body', pos=np.vstack([Vv, b['pos'][u]]), nrm=np.vstack([Nv, b['nrm'][u]]), uv=np.vstack([uv * [C / AT[0], C / AT[1]], nu[u]]), mat=np.vstack([mats, b['mat'][u] * [1, 1, 1, 0]]), jnt=np.vstack([top[vm], b['jnt'][u]]), wgt=np.vstack([wg[vm], b['wgt'][u]]), idx=np.concatenate([fi.reshape(-1), mp[tk].reshape(-1)])))
    if spec.get('cards') and len(B.M) > 1:               # their own hair, cut from cards: its texture on the end
        h = B.M[1]; o = 512; im2 = Image.new('RGBA', (im.size[0] + int(512 * res), im.size[1])); im2.paste(im, (0, 0)); nm2 = Image.new('RGB', im2.size, (128, 128, 255)); nm2.paste(nm, (0, 0)); bx = ((512 + 768) / AW, 0, 1, 512 / B.im.size[1]); hp = crop(B.im, bx, int(512 * res), int(512 * res))
        if spec.get('haircol'): A = np.asarray(hp).astype('f4').copy(); L_ = A[..., :3] @ [.3, .59, .11]; ref = max(20, np.percentile(L_[A[..., 3] > 100], 75)); A[..., :3] = hexc(DYE[spec['haircol']]) * (.30 + .75 * (L_[..., None] / ref)); hp = Image.fromarray(np.clip(A, 0, 255).astype('u1'))
        im2.paste(hp, (im.size[0], 0)); f = im.size[0] / im2.size[0]; out[0]['uv'][:, 0] *= f
        hv = h['uv'].copy(); hv = np.column_stack([(im.size[0] + (hv[:, 0] - bx[0]) / (1 - bx[0]) * 512 * res) / im2.size[0], hv[:, 1] / bx[3] * 512 * res / im2.size[1]]); out.append(dict(name='Hair', pos=h['pos'], nrm=h['nrm'], uv=hv, mat=h['mat'], jnt=h['jnt'], wgt=h['wgt'], idx=h['t'].reshape(-1))); im, nm = im2, nm2
    r = dict(B.r); r['kind'] = kind; r['P'] = np.round(B.P, 6).tolist(); PAR = [j['parent'] for j in r['joints']]
    for j, q in enumerate(r['joints']): p = PAR[j]; t = B.P[j] if p < 0 else B.W[p].T @ (B.P[j] - B.P[p]); M = np.eye(4); M[:3, :3] = B.W[j]; M[:3, 3] = B.P[j]; q['t'] = np.round(t, 6).tolist(); q['ibm'] = np.linalg.inv(M).T.reshape(-1).tolist()
    r['meshes'] = []; d = f'{root}/{kind}_d'; os.makedirs(d, exist_ok=True); r['height'] = round(float(b['pos'][:, 1].max()), 4)
    with open(d + '/raw.bin', 'wb') as f:
        for m in out:
            e = dict(name=m['name'], n=len(m['pos']), tris=len(m['idx']) // 3, at={})
            for k2, ty_ in (('pos', 'f4'), ('nrm', 'f4'), ('uv', 'f4'), ('mat', 'f4'), ('jnt', 'u4'), ('wgt', 'f4'), ('idx', 'u4')): e['at'][k2] = f.tell(); f.write(np.ascontiguousarray(m[k2]).astype(ty_).tobytes())
            r['meshes'].append(e)
    a = any(m['name'] == 'Hair' for m in out); (im if a else im.convert('RGB')).save(d + '/color.webp', quality=spec.get('q', 82), method=6, **({'alpha_quality': 60, 'exact': True} if a else {})); nm.resize((nm.size[0] * 3 // 4, nm.size[1] * 3 // 4), Image.LANCZOS).save(d + '/normal.webp', quality=78, method=6); json.dump(r, open(d + '/raw.json', 'w'))
    print(kind, 'atlas', im.size, '%.1f mm a texel' % mm, [(p.kind, len(p.t)) for p in parts], 'skin', len(tk), 'webp', os.path.getsize(d + '/color.webp') // 1024, os.path.getsize(d + '/normal.webp') // 1024)
if __name__ == '__main__':
    from wardrobe import WEAR
    for k in sys.argv[2:]: build(sys.argv[1], k, WEAR[k])
