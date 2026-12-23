"""Puts source motion onto the rig every person in the game shares (../chars/rig.json: the agent's own joints).

Rocketbox's clips are made on the very skeleton the bodies come from, so from_biped() only turns each bone's frame into
the game joint's: they play exactly as they were captured. Everything else goes through retarget():
  - the torso copies how far each joint has turned from standing upright (lining the bones up by direction instead, as
    this did at first, stood everybody 10 to 17 degrees back on their heels: two skeletons draw their spines differently
    through the same upright back);
  - arms and legs copy the direction of each bone, and turn about their own length so that elbow and knee really bend
    about their hinge;
  - the collarbones follow the arms (shoulders()), because markers on a collarbone hardly record it."""
import json, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gltf import qmat, matq
class Rig:
    def __init__(self, path=os.path.join(HERE, '..', 'chars', 'rig.json')):
        r = json.load(open(path)); self.names = r['names']; self.parents = r['parents']; self.idx = {n: k for k, n in enumerate(self.names)}
        self.T, self.Q, self.W, self.P = [np.array(r[k], float) for k in 'TQWP']; self.bones, self.hips = r['bones'], r['hips']
        self.turn = {s: {j: np.array(m, float) for j, m in t.items()} for s, t in r['turn'].items()}
        self.armW, self.armP = np.eye(3), np.zeros(3); self.order = list(range(len(self.names)))      # parents come first
        self.R0 = self.W[self.idx['root']]; self.hip = float(self.P[self.idx['pelvis']][1]); self.clav = None
    def fk(self, Ql, Ppel=None):
        """Ql (F,N,4) local quats; Ppel (F,3) pelvis local pos. -> world rot (F,N,3,3), pos (F,N,3)"""
        F = Ql.shape[0]; R = qmat(Ql); W = np.zeros((F, len(self.names), 3, 3)); P = np.zeros((F, len(self.names), 3)); pel = self.idx['pelvis']
        for k in self.order:
            p = self.parents[k]; t = np.tile(self.T[k], (F, 1)) if not (k == pel and Ppel is not None) else Ppel
            if p < 0: W[:, k] = R[:, k]; P[:, k] = t
            else: W[:, k] = W[:, p] @ R[:, k]; P[:, k] = P[:, p] + np.einsum('fij,fj->fi', W[:, p], t)
        return W, P
    def local(self, W, have=None):
        """world rotations -> local quats; joints not in `have` keep their rest turn on their parent"""
        F = W.shape[0]; Ql = np.tile(self.Q, (F, 1, 1)); Wf = W.copy()
        for k in self.order:
            p = self.parents[k]; Wp = np.eye(3)[None] if p < 0 else Wf[:, p]
            if have is None or have[k]: Ql[:, k] = matq(np.einsum('fji,fjk->fik', np.broadcast_to(Wp, (F, 3, 3)), W[:, k]))
            else: Wf[:, k] = Wp @ qmat(Ql[:, k])
        return Ql
    def pel(self, P): return np.einsum('ij,fj->fi', self.R0.T, P)                  # a world hip position in the root's frame
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def minrot(a, b):
    """3x3 rotation taking unit vector a to unit vector b"""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if c < -0.9999:
        ax = np.cross(a, [1, 0, 0])
        if np.linalg.norm(ax) < 1e-6: ax = np.cross(a, [0, 1, 0])
        ax /= np.linalg.norm(ax); return 2 * np.outer(ax, ax) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)
def axrot(ax, ang):
    """rotation matrices about (F,3) or (3,) axes by (F,) angles"""
    ang = np.asarray(ang, float); ax = np.broadcast_to(unit(np.asarray(ax, float)), ang.shape + (3,)); x, y, z = np.moveaxis(ax, -1, 0); c, s = np.cos(ang), np.sin(ang); t = 1 - c
    return np.stack([np.stack([t * x * x + c, t * x * y - s * z, t * x * z + s * y], -1), np.stack([t * x * y + s * z, t * y * y + c, t * y * z - s * x], -1), np.stack([t * x * z - s * y, t * y * z + s * x, t * z * z + c], -1)], -2)

def from_biped(rig, s, sex='m'):
    """a Rocketbox clip (rocket.py) -> local quats, pelvis local position, world rotations and positions"""
    I = {n: i for i, n in enumerate(s['names'])}; F = len(s['W']); N = len(rig.names); W = np.zeros((F, N, 3, 3)); W[:] = np.eye(3); have = np.zeros(N, bool)
    for j, b in rig.bones.items(): k = rig.idx[j]; W[:, k] = s['W'][:, I[b]] @ rig.turn[sex][j]; have[k] = True
    Q = rig.local(W, have); pos = rig.pel(s['P'][:, I['Pelvis']] / rig.hips[sex]); W, P = rig.fk(Q, pos)
    return Q, pos, W, P

# joint -> (child used for its direction)
TDIR = {'hand_l': 'middle_01_l', 'hand_r': 'middle_01_r', 'foot_l': 'ball_l', 'foot_r': 'ball_r'}
for _s in 'lr': TDIR.update({'upperarm_' + _s: 'lowerarm_' + _s, 'lowerarm_' + _s: 'hand_' + _s, 'thigh_' + _s: 'calf_' + _s, 'calf_' + _s: 'foot_' + _s})
CMU = {'pelvis': ('root', None), 'spine_01': ('lowerback', None), 'spine_02': ('upperback', None), 'spine_03': ('thorax', None), 'neck_01': ('lowerneck', None), 'Head': ('head', None),
       'upperarm_l': ('lhumerus', 'lradius'), 'lowerarm_l': ('lradius', 'lwrist'), 'hand_l': ('lhand', 'lfingers'), 'upperarm_r': ('rhumerus', 'rradius'), 'lowerarm_r': ('rradius', 'rwrist'), 'hand_r': ('rhand', 'rfingers'),
       'thigh_l': ('lfemur', 'ltibia'), 'calf_l': ('ltibia', 'lfoot'), 'foot_l': ('lfoot', 'ltoes'), 'ball_l': ('ltoes', None), 'thigh_r': ('rfemur', 'rtibia'), 'calf_r': ('rtibia', 'rfoot'), 'foot_r': ('rfoot', 'rtoes'), 'ball_r': ('rtoes', None)}
STYLE = {'pelvis': ('Hips', None), 'spine_01': ('Chest', None), 'spine_02': ('Chest2', None), 'spine_03': ('Chest4', None), 'neck_01': ('Neck', None), 'Head': ('Head', None)}
for _s, _S in (('l', 'Left'), ('r', 'Right')):
    STYLE.update({'upperarm_' + _s: (_S + 'Shoulder', _S + 'Elbow'), 'lowerarm_' + _s: (_S + 'Elbow', _S + 'Wrist'), 'hand_' + _s: (_S + 'Wrist', None),
                  'thigh_' + _s: (_S + 'Hip', _S + 'Knee'), 'calf_' + _s: (_S + 'Knee', _S + 'Ankle'), 'foot_' + _s: (_S + 'Ankle', _S + 'Toe'), 'ball_' + _s: (_S + 'Toe', None)})
def _ual1():
    m = {'pelvis': ('DEF-hips', None), 'spine_01': ('DEF-spine.001', None), 'spine_02': ('DEF-spine.002', None), 'spine_03': ('DEF-spine.003', None), 'neck_01': ('DEF-neck', None), 'Head': ('DEF-head', None)}
    for s, S in (('l', 'L'), ('r', 'R')):
        m.update({f'upperarm_{s}': (f'DEF-upper_arm.{S}', f'DEF-forearm.{S}'), f'lowerarm_{s}': (f'DEF-forearm.{S}', f'DEF-hand.{S}'), f'hand_{s}': (f'DEF-hand.{S}', f'DEF-f_middle.01.{S}'),
                  f'thigh_{s}': (f'DEF-thigh.{S}', f'DEF-shin.{S}'), f'calf_{s}': (f'DEF-shin.{S}', f'DEF-foot.{S}'), f'foot_{s}': (f'DEF-foot.{S}', f'DEF-toe.{S}'), f'ball_{s}': (f'DEF-toe.{S}', None)})
        for f, g in (('index', 'f_index'), ('middle', 'f_middle'), ('ring', 'f_ring'), ('pinky', 'f_pinky'), ('thumb', 'thumb')):
            for k in (1, 2, 3): m[f'{f}_0{k}_{s}'] = (f'DEF-{g}.0{k}.{S}', None)
    return m
UAL1 = _ual1(); UAL2 = {b: (b, TDIR.get(b)) for b in UAL1}
FINGER = ('index', 'middle', 'ring', 'pinky', 'thumb')
LEGS = {'cmu': ('lfemur', 'ltibia', 'lfoot'), 'style': ('LeftHip', 'LeftKnee', 'LeftAnkle'), 'ual1': ('DEF-thigh.L', 'DEF-shin.L', 'DEF-foot.L'), 'ual2': ('thigh_l', 'calf_l', 'foot_l')}
MAPS = {'cmu': CMU, 'style': STYLE, 'ual1': UAL1, 'ual2': UAL2}

def retarget(rig, src, kind):
    """src: loader dict (names, W, P: world, Wr, Pr: the source's own rest pose, standing, arms out)"""
    mp, legs = MAPS[kind], LEGS[kind]; si = {n: i for i, n in enumerate(src['names'])}; F = src['W'].shape[0]; N = len(rig.names); Wt = np.zeros((F, N, 3, 3)); Wt[:] = np.eye(3); have = np.zeros(N, bool)
    for b, (sj, sc) in mp.items():
        if b.startswith(FINGER): continue
        k = rig.idx[b]; s = si[sj]; A = np.eye(3)
        if sc is not None and b in TDIR: A = minrot(rig.P[rig.idx[TDIR[b]]] - rig.P[k], src['Pr'][si[sc]] - src['Pr'][s])
        elif b.startswith('hand') and kind == 'style': e = si[mp['lowerarm' + b[4:]][0]]; A = minrot(rig.P[rig.idx[TDIR[b]]] - rig.P[k], src['Pr'][s] - src['Pr'][e])     # (no finger to take the direction from)
        Wt[:, k] = src['W'][:, s] @ src['Wr'][s].T @ A @ rig.W[k]; have[k] = True
    # elbows and knees bend about their own hinge: the limb's roll comes from the plane it is bent in; nearly straight,
    # from the same limb's usual roll against the source bone's
    for a, b in (('upperarm', 'lowerarm'), ('thigh', 'calf')):
        for s in 'lr':
            ka, kb = rig.idx[f'{a}_{s}'], rig.idx[f'{b}_{s}']; d1, d2 = unit(Wt[:, ka, :, 1]), unit(Wt[:, kb, :, 1]); h = np.cross(d1, d2); sn = np.linalg.norm(h, axis=1); h = unit(h)
            x0 = unit(Wt[:, ka, :, 0]); z0 = np.cross(x0, d1); ph = np.arctan2(-(h * z0).sum(1), (h * x0).sum(1)); w = smooth((sn - 0.17) / 0.4)
            m = np.angle((np.exp(1j * ph) * sn ** 2).sum()) if sn.max() > 0.17 else 0.0; dp = np.angle(np.exp(1j * (ph - m))) * w; ph = m + dp
            x = x0 * np.cos(ph)[:, None] - z0 * np.sin(ph)[:, None]
            Wt[:, ka] = np.stack([x, d1, np.cross(x, d1)], -1); xb = unit(x - d2 * (x * d2).sum(1, keepdims=True)); Wt[:, kb] = np.stack([xb, d2, np.cross(xb, d2)], -1)
    Wt[:, rig.idx['root']] = rig.R0; have[rig.idx['root']] = True
    shoulders(rig, Wt); have[rig.idx['clavicle_l']] = have[rig.idx['clavicle_r']] = True
    Ql = rig.local(Wt, have)
    if kind in ('ual1', 'ual2'):                               # fingers: each joint's own bend from the source's rest
        for b, (sj, _) in mp.items():
            if not b.startswith(FINGER): continue
            k = rig.idx[b]; h = 'hand' + b[-2:]; hs = si[mp[h][0]]; ht = rig.idx[h]; G = np.einsum('fji,fjk->fik', src['W'][:, hs] @ src['Wr'][hs].T, src['W'][:, si[sj]] @ src['Wr'][si[sj]].T)
            A = minrot(rig.P[rig.idx[TDIR[h]]] - rig.P[ht], src['Pr'][si[mp[h][1]]] - src['Pr'][hs]); Wt[:, k] = Wt[:, ht] @ rig.W[ht].T @ A.T @ G @ A @ rig.W[k]; have[k] = True
        Ql = rig.local(Wt, have)
    seg = lambda P, a, b, c: np.linalg.norm(P[a] - P[b]) + np.linalg.norm(P[b] - P[c]); sc = seg(rig.P, *[rig.idx[n] for n in ('thigh_l', 'calf_l', 'foot_l')]) / seg(src['Pr'], *[si[n] for n in legs])
    # the hips: the source's hip joints over the ground, scaled to these legs
    hj = [mp['thigh_l'][0], mp['thigh_r'][0]]; mid = (src['P'][:, si[hj[0]]] + src['P'][:, si[hj[1]]]) / 2 * sc
    own = (rig.P[rig.idx['thigh_l']] + rig.P[rig.idx['thigh_r']]) / 2 - rig.P[rig.idx['pelvis']]; mid = mid - np.einsum('fij,j->fi', Wt[:, rig.idx['pelvis']] @ rig.W[rig.idx['pelvis']].T, own)
    pos = rig.pel(mid); W, P = rig.fk(Ql, pos); return Ql, pos, W, P

def shoulders(rig, W, n=5):
    """each collarbone from where its upper arm points (against the chest): level with the arm hanging, up to 7 degrees
    higher with the arm out level and 26 with it overhead, and forward with a reach; from the relaxed idle's own turn"""
    c = W[:, rig.idx['spine_03']]
    for s, sg in (('l', 1.0), ('r', -1.0)):
        a = np.einsum('fji,fj->fi', c @ rig.W[rig.idx['spine_03']].T, unit(W[:, rig.idx['upperarm_' + s], :, 1])); el = np.degrees(np.arcsin(np.clip(a[:, 1], -1, 1)))
        up = 7 * smooth((el + 75) / 75) + 19 * smooth(el / 85); fw = np.clip(a[:, 2], -0.6, 1) * smooth((el + 85) / 60) * 13
        if n > 1 and len(up) > n: k = np.ones(n) / n; up, fw = [np.convolve(np.pad(v, n // 2, mode='edge'), k, 'valid') for v in (up, fw)]
        R = axrot([0, 0, 1.0], np.radians(up) * sg) @ axrot([0, 1.0, 0], -np.radians(fw) * sg); base = rig.clav[s] if rig.clav else rig.W[rig.idx['spine_03']].T @ rig.W[rig.idx['clavicle_' + s]]
        W[:, rig.idx['clavicle_' + s]] = c @ rig.W[rig.idx['spine_03']].T @ R @ rig.W[rig.idx['spine_03']] @ base
    return W
