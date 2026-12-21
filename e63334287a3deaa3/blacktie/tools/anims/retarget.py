"""Retarget source motion (world joint rotations) onto the game skeleton (agent.glb joints)."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from gltf import GLB, qmat, matq
AGENT = os.path.join(HERE, '..', '..', 'assets', 'agent.glb')   # every person in the game shares this skeleton
class Target:
    def __init__(self, path=AGENT):
        g = GLB(path); sk = g.j['skins'][0]; js = list(sk['joints'])
        # include weapon_r if it is a bone child of hand_r but not in the joint list
        T0, Q0, S0 = g.rest(); W, P = g.fk(T0[None], Q0[None], S0)
        self.names = [g.names[i] for i in js]; self.idx = {n: k for k, n in enumerate(self.names)}
        self.parents = [self.idx.get(g.names[g.parent[i]], -1) if g.parent[i] >= 0 else -1 for i in js]
        self.T = T0[js]; self.Q = Q0[js]; self.W = W[0][js]; self.P = P[0][js]
        # armature (parent of root) world transform
        r = js[self.names.index('root')]; pa = g.parent[r]
        self.armW = W[0][pa] if pa >= 0 else np.eye(3); self.armP = P[0][pa] if pa >= 0 else np.zeros(3)
        self.order = []; seen = set()
        def go(k):
            if k in seen: return
            if self.parents[k] >= 0: go(self.parents[k])
            seen.add(k); self.order.append(k)
        for k in range(len(self.names)): go(k)
    def fk(self, Ql, Ppel=None):
        """Ql (F,N,4) local quats; Ppel (F,3) pelvis local pos. -> world rot (F,N,3,3), pos (F,N,3) in armature space"""
        F = Ql.shape[0]; R = qmat(Ql); W = np.zeros((F, len(self.names), 3, 3)); P = np.zeros((F, len(self.names), 3))
        pel = self.idx['pelvis']
        for k in self.order:
            p = self.parents[k]; t = np.tile(self.T[k], (F, 1)) if not (k == pel and Ppel is not None) else Ppel
            if p < 0: W[:, k] = R[:, k]; P[:, k] = t
            else: W[:, k] = W[:, p] @ R[:, k]; P[:, k] = P[:, p] + np.einsum('fij,fj->fi', W[:, p], t)
        return W, P
def minrot(a, b):
    """3x3 rotation taking unit vector a to unit vector b"""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if c < -0.9999:
        ax = np.cross(a, [1, 0, 0]);
        if np.linalg.norm(ax) < 1e-6: ax = np.cross(a, [0, 1, 0])
        ax /= np.linalg.norm(ax); return 2 * np.outer(ax, ax) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)
# target bone -> (child used for its direction)
TDIR = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head',
        'clavicle_l': 'upperarm_l', 'upperarm_l': 'lowerarm_l', 'lowerarm_l': 'hand_l', 'hand_l': 'middle_01_l',
        'clavicle_r': 'upperarm_r', 'upperarm_r': 'lowerarm_r', 'lowerarm_r': 'hand_r', 'hand_r': 'middle_01_r',
        'thigh_l': 'calf_l', 'calf_l': 'foot_l', 'foot_l': 'ball_l', 'thigh_r': 'calf_r', 'calf_r': 'foot_r', 'foot_r': 'ball_r'}
CMU = {'pelvis': ('root', 'upperback'), 'spine_01': ('lowerback', 'upperback'), 'spine_02': ('upperback', 'thorax'), 'spine_03': ('thorax', 'lowerneck'),
       'neck_01': ('lowerneck', 'head'), 'Head': ('head', None),
       'clavicle_l': ('lclavicle', 'lhumerus'), 'upperarm_l': ('lhumerus', 'lradius'), 'lowerarm_l': ('lradius', 'lwrist'), 'hand_l': ('lhand', 'lfingers'),
       'clavicle_r': ('rclavicle', 'rhumerus'), 'upperarm_r': ('rhumerus', 'rradius'), 'lowerarm_r': ('rradius', 'rwrist'), 'hand_r': ('rhand', 'rfingers'),
       'thigh_l': ('lfemur', 'ltibia'), 'calf_l': ('ltibia', 'lfoot'), 'foot_l': ('lfoot', 'ltoes'), 'ball_l': ('ltoes', None),
       'thigh_r': ('rfemur', 'rtibia'), 'calf_r': ('rtibia', 'rfoot'), 'foot_r': ('rfoot', 'rtoes'), 'ball_r': ('rtoes', None)}
def retarget(tg, src, mp, legs):
    """src: loader dict; mp: target joint -> (source joint, source child that gives its direction); legs: the source's
    left thigh, shin and foot joints, whose length against the target's scales the hip motion.
    Every mapped joint takes the source joint's world rotation, offset so the two rest poses line up bone for bone
    (directions matched where a child is given); unmapped joints keep the target's rest pose.
    Returns local quats (F,N,4), pelvis local position (F,3), world rotations and positions (W,P), the scale."""
    si = {n: i for i, n in enumerate(src['names'])}; F = src['W'].shape[0]; N = len(tg.names)
    Wt = np.zeros((F, N, 3, 3)); have = np.zeros(N, bool)
    for b, (sj, sc) in mp.items():
        k = tg.idx[b]; s = si[sj]; Srest = src['Wr'][s]
        A = np.eye(3)
        if sc is not None and b in TDIR:
            dt = tg.P[tg.idx[TDIR[b]]] - tg.P[k]; ds = src['Pr'][si[sc]] - src['Pr'][s]
            A = minrot(dt, ds)
        off = Srest.T @ A @ tg.W[k]          # S_rest^-1 * A * T_rest
        Wt[:, k] = src['W'][:, s] @ off; have[k] = True
    # locals
    Ql = np.tile(tg.Q, (F, 1, 1)); Wf = np.zeros_like(Wt)
    Rrest = qmat(tg.Q)
    for k in tg.order:
        p = tg.parents[k]
        Wp = (tg.armW[None] if p < 0 else Wf[:, p])
        if have[k]:
            L = np.einsum('fji,fjk->fik', Wp, Wt[:, k]); Ql[:, k] = matq(L); Wf[:, k] = Wt[:, k]
        else:
            Wf[:, k] = Wp @ qmat(Ql[:, k])
    # pelvis translation: scale by leg length ratio
    lt = np.linalg.norm(tg.P[tg.idx['thigh_l']] - tg.P[tg.idx['calf_l']]) + np.linalg.norm(tg.P[tg.idx['calf_l']] - tg.P[tg.idx['foot_l']])
    th, sh, ft = legs
    ls = np.linalg.norm(src['Pr'][si[th]] - src['Pr'][si[sh]]) + np.linalg.norm(src['Pr'][si[sh]] - src['Pr'][si[ft]])
    sc = lt / ls
    rp = src['P'][:, si[mp['pelvis'][0]]] * sc
    root = tg.idx['root']; rootP = tg.armP + tg.armW @ tg.T[root]
    Ppel = np.einsum('ij,fj->fi', (tg.armW @ qmat(tg.Q[root])).T, rp - rootP)
    W, P = tg.fk(Ql, Ppel)
    return Ql, Ppel, W, P, sc
def _ual1():
    m = {'pelvis': ('DEF-hips', 'DEF-spine.001'), 'spine_01': ('DEF-spine.001', 'DEF-spine.002'), 'spine_02': ('DEF-spine.002', 'DEF-spine.003'),
         'spine_03': ('DEF-spine.003', 'DEF-neck'), 'neck_01': ('DEF-neck', 'DEF-head'), 'Head': ('DEF-head', None)}
    for s, S in (('l', 'L'), ('r', 'R')):
        m.update({f'clavicle_{s}': (f'DEF-shoulder.{S}', f'DEF-upper_arm.{S}'), f'upperarm_{s}': (f'DEF-upper_arm.{S}', f'DEF-forearm.{S}'),
                  f'lowerarm_{s}': (f'DEF-forearm.{S}', f'DEF-hand.{S}'), f'hand_{s}': (f'DEF-hand.{S}', f'DEF-f_middle.01.{S}'),
                  f'thigh_{s}': (f'DEF-thigh.{S}', f'DEF-shin.{S}'), f'calf_{s}': (f'DEF-shin.{S}', f'DEF-foot.{S}'), f'foot_{s}': (f'DEF-foot.{S}', f'DEF-toe.{S}'), f'ball_{s}': (f'DEF-toe.{S}', None)})
        for f in ('index', 'middle', 'ring', 'pinky'):
            for k in (1, 2, 3): m[f'{f}_0{k}_{s}'] = (f'DEF-f_{f}.0{k}.{S}', None)
        for k in (1, 2, 3): m[f'thumb_0{k}_{s}'] = (f'DEF-thumb.0{k}.{S}', None)
    return m
UAL1 = _ual1()
def _ual2():
    m = {}
    for b, (s, c) in UAL1.items():
        m[b] = (b, None)
    for b in TDIR: m[b] = (b, TDIR[b])
    return m
UAL2 = _ual2()
