"""Makes the MakeHuman head into a given invented face (photographs from the Synthetic Identity Faces set).

fit(id, spec): the average head for the person's age, sex and roots, then MakeHuman's own face shapes in the amounts that put the 468
landmarks where the landmark finder sees them in the pictures (from the front, 30 and 45 degrees to the sides, in profile), each
picture with its own camera; what is left over (a millimetre or two) is taken up by a smooth warp. Returns the head's vertices
(all 19,158 of the base mesh, so eyes, teeth and the shapes for faces and clothes still fit) and each picture's camera."""
import json, os, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from scipy.optimize import lsq_linear, least_squares
from scipy.spatial.transform import Rotation
from scipy.interpolate import RBFInterpolator
import mh, marks
FACES = os.environ.get('FACES_DIR', os.path.expanduser('~/faces')); HERE = os.path.dirname(os.path.abspath(__file__))
MK = np.load(HERE + '/marks.npz'); V0, F, FT, UV, G = mh.base()
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
EYES = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 185, 40, 39, 37, 0, 267, 269, 270, 409, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 191, 80, 81, 82, 13, 312, 311, 310, 415]
MID = [10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 11, 12, 15, 16, 17, 18, 200, 199, 175, 152]      # down the middle of the face
SIDE, DEPTH = 0.8, 0.5
RACE = {'West African': (1, 0, 0), 'East African': (1, 0, .3), 'African American': (.9, 0, .2), 'East Asian': (0, 1, 0), 'Southeast Asian': (.1, 1, 0), 'Central Asian': (0, .6, .5), 'South Asian': (.3, .1, .8), 'Middle Eastern': (.1, 0, 1), 'North African': (.3, 0, .8),
        'Northern European': (0, 0, 1), 'Eastern European': (0, .1, 1), 'Southern European': (.05, 0, 1), 'Latino': (.15, .3, .7), 'Pacific Islander': (.3, .7, .2), 'Indigenous South American': (.1, .7, .4)}
IDS = {r['identity']: r for r in map(json.loads, open(FACES + '/ids.jsonl'))}

def shapes():
    """the shapes the fit may use: whole-head and feature shapes, left and right halves of a pair together or apart for the eyes, nose and mouth"""
    out = []
    for d in ('head', 'forehead', 'eyebrows', 'eyes', 'nose', 'mouth', 'chin', 'cheek', 'neck'):
        for f in sorted(glob.glob(mh.D + '/targets/%s/*.target.gz' % d)):
            n = os.path.basename(f)[:-10]
            if n.startswith('r-') or 'measure' in n or n in ('head-age-decr', 'head-trans-up', 'head-trans-down', 'head-trans-in', 'head-trans-out', 'head-trans-forward', 'head-trans-backward', 'head-angle-in', 'head-angle-out') or n.startswith('neck-trans') or 'neck-back' in n: continue
            B = mh.target(d + '/' + n)
            if n.startswith('l-'): B = B + mh.target(d + '/r-' + n[2:])
            out.append((n, B))
    return out
_S = None
def project(cam, X):
    """cam: rotation vector (3), shift (3), log focal length (px); the camera looks down -Z from DIST metres"""
    Y = Rotation.from_rotvec(cam[:3]).apply(X - ORG) + cam[3:6]; z = DIST - Y[:, 2]; f = np.exp(cam[6]); return np.c_[cam[7] + Y[:, 0] / z * f, cam[8] - Y[:, 1] / z * f], Y, z
ORG = np.array([0, 0.74, 0.08]); DIST = 1.9      # how far off the camera stood (m): found by trying, the faces' depths come out best

def skull(V, L):
    """The landmarks stop at the forehead, so the shapes leave the skull small: the eyes stand half way up a head, and it is about as deep as it is high"""
    eye = L[[468, 473], 1].mean() if len(L) > 468 else L[[33, 263], 1].mean(); chin = L[152, 1]; brow = L[[105, 334], 1].mean(); ear = L[[234, 454]].mean(0); h = V[:13380]; hd = h[:, 1] > chin - .02; top = h[:, 1].max(); H = (eye - chin)
    up = np.clip((H * 1.01 - (brow - eye)) / (top - brow), .8, 1.2); back = ear[2] - h[hd & (h[:, 1] > eye - .02), 2].min(); full = L[1, 2] - ear[2] + back; dk = np.clip((H * 1.86 - (L[1, 2] - ear[2])) / back, .95, 1.22)
    s = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); y = V[:, 1].copy(); on = s(y, chin - .03, chin + .05)
    m = y > brow; V[m, 1] = brow + (y[m] - brow) * (1 + (up - 1) * s(y[m], brow, brow + .05)); z = V[:, 2].copy(); b = ear[2] - z; k = b > 0; V[k, 2] = ear[2] - b[k] * (1 + (dk - 1) * on[k] * s(b[k], 0, .04))
    V[:, 0] *= 1 + .035 * s(y, brow - .02, brow + .04) * s(-z, -L[33, 2] + .01, -L[33, 2] + .05)
    return up, dk

def fit(ident, over=None, views=('base', 'v00', 'v01', 'v02'), log=True):
    global _S, ORG
    if _S is None: _S = shapes()
    a = IDS[ident]['attributes']; man = a['gender'] == 'man'; race = next((v for k, v in RACE.items() if k in a['ethnicity']), (.4, .3, .5))
    weight = 0.72 if 'heavier' in a['build'] else 0.35 if 'slim' in a['build'] else 0.5
    V = V0 + mh.macro(1.0 if man else 0.0, a['age'], race, weight, 0.55); mv, mw = MK['v'][int(man)], MK['w'][int(man)]; at = lambda X: (X[mv] * mw[..., None]).sum(1)
    ORG = at(V)[:468].mean(0); NM = [n for n, _ in _S]; B = np.stack([at(b) for _, b in _S], 2)[:468]        # (468,3,K)
    obs = []
    for v in views:
        p = '%s/img/%s_%s.jpg' % (FACES, ident, v)
        if not os.path.exists(p): continue
        im = np.asarray(Image.open(p).convert('RGB')); L = marks.detect(im)
        if L is None: continue
        w = np.ones(468); w[OVAL] = 0.35 if v == 'base' else 0.1; w[EYES] = 2.2 if v == 'base' else .6; w[LIPS] = 1.6 if v == 'base' else .6
        if v != 'base': w[MID] = 5.0 if v != 'v02' else 2.5; w *= SIDE
        obs.append(dict(v=v, im=im, L=L, w=w, S=im.shape[0]))
    X = at(V)[:468]; c = np.zeros(B.shape[2])
    def cam_of(o, X, start=None):
        L = o['L'][:468, :2]; w = np.sqrt(o['w'])[:, None]; best = None
        if start is not None: guesses = [start]
        else:
            guesses = []
            for yaw in (0, 0.5, -0.5, 1.2, -1.2): guesses.append(np.array([0, yaw, 0, 0, 0, 0, np.log(o['S'] * 1.9 * DIST), o['S'] / 2, o['S'] / 2]))
        vis = np.ones(468)
        for g in guesses:
            fx = lambda q: ((project(np.r_[q[:6], q[6], o['S'] / 2, o['S'] / 2], X)[0] - L) * w).ravel() / o['S'] * 100
            r = least_squares(fx, g[:7], loss='soft_l1', f_scale=1.0, max_nfev=40)
            if best is None or r.cost < best.cost: best = r
        return np.r_[best.x, o['S'] / 2, o['S'] / 2], best.cost
    for it in range(6):
        for o in obs:
            o['cam'], o['cost'] = cam_of(o, X, o.get('cam'))
        if it == 0: obs = [o for o in obs if o['v'] == 'base' or o['cost'] < 60 * obs[0]['cost'] + 80]
        rows, rhs = [], []
        X0 = at(V)[:468]
        for o in obs:                                                       # linear in the amounts: P(X0 + B c) = L, weak perspective about the present X
            R = Rotation.from_rotvec(o['cam'][:3]).as_matrix(); _, Y, z = project(o['cam'], X); f = np.exp(o['cam'][6]); L = o['L'][:468, :2]
            RB = np.einsum('ij,njk->nik', R, B); Y0 = (X0 - ORG) @ R.T + o['cam'][3:6]
            facing = 1.0
            for ax, sg in ((0, 1), (1, -1)):
                t = (L[:, ax] - o['S'] / 2) * z / f * sg - Y0[:, ax]; ww = np.sqrt(o['w']) * 1000
                rows.append(RB[:, ax] * ww[:, None]); rhs.append(t * ww)
            if o['v'] == 'base' and DEPTH:                                  # the landmark finder's own idea of the depths, rough but never silly
                zz = -(o['L'][:468, 2]) * DIST / f; pp = np.r_[MID, [33, 263, 133, 362, 61, 291, 50, 280, 205, 425, 98, 327, 115, 344]]; zz = zz - zz[pp].mean(); yy = Y0[:, 2] - Y0[pp, 2].mean(); ww = np.zeros(468); ww[pp] = DEPTH * 1000
                rows.append((RB[:, 2] - RB[pp, 2].mean(0)) * ww[:, None]); rhs.append((zz - yy) * ww)
        A = np.concatenate(rows); b = np.concatenate(rhs); K = A.shape[1]; lam = 7.0 + 3 * np.array([n.startswith(('neck', 'head')) for n in NM])
        r = lsq_linear(np.r_[A, np.diag(lam)], np.r_[b, np.zeros(K)], bounds=(0, 1.0), max_iter=60); c = r.x; X = X0 + B @ c
    V = V + sum(ci * b for ci, (_, b) in zip(c, _S) if ci > 1e-3)
    # what is left, seen from the front, as a smooth warp of the face
    o = obs[0]; o['cam'], _ = cam_of(o, at(V)[:468], o['cam']); X = at(V)[:468]; P, Y, z = project(o['cam'], X); f = np.exp(o['cam'][6]); R = Rotation.from_rotvec(o['cam'][:3]).as_matrix()
    d = o['L'][:468, :2] - P; e0 = np.linalg.norm(d, axis=1); D = np.c_[d[:, 0] * z / f, -d[:, 1] * z / f, np.zeros(468)] @ R
    keep = np.ones(468, bool); keep[OVAL] = False; _, ui = np.unique(np.round(X, 4), axis=0, return_index=True); ui = ui[keep[ui]]
    neck = X[152][1] - 0.03; far = V[np.random.default_rng(1).choice(np.nonzero((V[:, 1] > neck - 0.1) & (V[:, 2] < X[234][2] - 0.02) & (np.arange(len(V)) < 13380))[0], 160, False)]
    rb = RBFInterpolator(np.r_[X[ui], far], np.r_[D[ui], np.zeros((len(far), 3))], kernel='thin_plate_spline', smoothing=2e-6, neighbors=None); hd = V[:, 1] > neck - 0.12
    E = rb(V[hd]); fade = np.clip((V[hd][:, 1] - (neck - 0.06)) / 0.06, 0, 1)[:, None]; V[hd] += np.clip(E, -0.012, 0.012) * fade
    skull(V, at(V))
    P2, _, _ = project(o['cam'], at(V)[:468]); e1 = np.linalg.norm(o['L'][:468, :2] - P2, axis=1); mm = 1000 * z.mean() / f
    for o in obs[1:]: o['cam'], o['cost'] = cam_of(o, at(V)[:468], o['cam'])
    if log: print(ident, a['age'], a['gender'], a['ethnicity'], '| left after the shapes %.2f mm, after the warp %.2f mm' % (np.median(e0) * mm, np.median(e1) * mm), '|', [(o['v'], round(float(np.degrees(o['cam'][1])))) for o in obs], '|', ' '.join('%s %.2f' % (NM[i], c[i]) for i in np.argsort(-c)[:10]))
    return V, obs, a

def cached(ident):
    global ORG
    import pickle; p = FACES + '/fit/%s.pkl' % ident; k = hash_of()
    if os.path.exists(p):
        d = pickle.load(open(p, 'rb'))
        if d[0] == k: ORG = d[2]; return d[1]
    r = fit(ident); os.makedirs(os.path.dirname(p), exist_ok=True); pickle.dump((k, r, ORG), open(p, 'wb')); return r
def hash_of(): import hashlib; return hashlib.md5(open(os.path.join(HERE, 'fit.py'), 'rb').read()).hexdigest()

if __name__ == '__main__':
    X = mh.MH + '/x/makehuman_system_assets_cc0/'; sk = np.asarray(Image.open(X + 'skins/middleage_caucasian_female/middleage_lightskinned_female_diffuse.png').convert('RGB')).astype(float); eye = np.asarray(Image.open(X + 'eyes/materials/brown_eye.png').convert('RGB')).astype(float)
    import time
    for i in sys.argv[1:]:
        t = time.time(); V, obs, a = fit(i); print('%.1f s' % (time.time() - t)); im = [np.asarray(Image.fromarray(o['im']).resize((640, 640))) for o in obs[:4]]
        g = [np.asarray(Image.fromarray(marks.draw(V, F, FT, UV, G, sk, eye, y, 900, 2.6)[0]).resize((640, 640))) for y in (0, 30, -45, 90)][:len(im)]
        Image.fromarray(np.concatenate([np.concatenate(im, 1), np.concatenate(g, 1)])).save('/tmp/shots/fit_%s.jpg' % i, quality=88)
