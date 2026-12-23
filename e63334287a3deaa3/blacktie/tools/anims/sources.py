"""Reads the downloaded motion (fetch.sh puts it in $ANIM_WORK; none of it is committed) onto the rig."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'chars')]
import fbx
from gltf import load_glb
from bvh import BVH
from retarget import Rig, retarget, from_biped, FINGER
from quat import qcont
D = os.environ.get('ANIM_WORK', os.path.expanduser('~/animwork')).rstrip('/') + '/'
RB = os.environ.get('ROCKETBOX', D + 'rocketbox') + '/Assets/Animations/'
rig = Rig(); I = rig.idx; FING = [k for k, n in enumerate(rig.names) if n.startswith(FINGER)]
TICK = 46186158000.0
def biped(path):
    """a 3ds Max Biped clip (FBX, a key a frame at 30 a second): names, world rotations and positions (metres, Y up, facing +Z)"""
    sc = fbx.Scene(path); ms = [i for i in sc.models() if sc.name(i).startswith('Bip01')]; curves = {}; t1 = 0
    for i in ms:
        for a, p in sc.down.get(i, []):
            if a in sc.obj and sc.kind[a] == 'AnimationCurveNode' and p in ('Lcl Translation', 'Lcl Rotation'):
                for c, q in sc.down.get(a, []):
                    if c in sc.obj: t = np.asarray(sc.obj[c].get('KeyTime').props[0]) / TICK; curves[(i, p, 'XYZ'.index(q[-1]))] = (t, np.asarray(sc.obj[c].get('KeyValueFloat').props[0], float)); t1 = max(t1, t[-1])
    F = int(round(t1 * 30)) + 1; ts = np.arange(F) / 30.0; done = {}
    def chan(i, p, d):
        out = np.tile(np.array(d, float), (F, 1))
        for k in range(3):
            if (i, p, k) in curves: t, v = curves[(i, p, k)]; out[:, k] = np.interp(ts, t, np.degrees(np.unwrap(np.radians(v))) if p.endswith('Rotation') else v)
        return out
    def go(i):
        if i in done: return done[i]
        pr = sc.props(i); T = chan(i, 'Lcl Translation', pr.get('Lcl Translation', [0, 0, 0])) * 0.01; R = chan(i, 'Lcl Rotation', pr.get('Lcl Rotation', [0, 0, 0])); L = fbx.euler(R[:, 0], R[:, 1], R[:, 2])
        if 'PreRotation' in pr: L = fbx.euler(*pr['PreRotation']) @ L
        if 'PostRotation' in pr: L = L @ fbx.euler(*pr['PostRotation']).T
        pa = sc.parent(i); r = (L, T)
        if pa and sc.name(pa).startswith('Bip01'): w, p = go(pa); r = (w @ L, p + np.einsum('fij,fj->fi', w, T))
        done[i] = r; return r
    out = [go(i) for i in ms]
    return dict(names=[sc.name(i).replace('Bip01', '').strip() or 'Bip01' for i in ms], W=np.stack([o[0] for o in out], 1), P=np.stack([o[1] for o in out], 1), fps=30.0)
def rb_path(name):
    for d in ('static', 'xy', 'xyz'):
        p = f'{RB}all_animations_max_motextr_{d}/{name}.max.fbx'
        if os.path.exists(p): return p
    raise FileNotFoundError(name)
_cache = {}
def source(kind, name, ts=1.0):
    """-> dict(Q local quats, pos the hips in the root's frame, W, P world, fps); ts: how many times slower the capture is than it was performed (some were filmed at 120)"""
    key = (kind, name, ts)
    if key in _cache: return _cache[key]
    if '+' in name:                                         # one take in two files: the second from where the first left the body
        parts = [source(kind, x, ts) for x in name.split('+')]; Q, pos = parts[0]['Q'], parts[0]['pos']
        for p in parts[1:]: d = rig.R0 @ (pos[-1] - p['pos'][0]); d[1] = 0; Q = np.concatenate([Q, p['Q'][1:]]); pos = np.concatenate([pos, p['pos'][1:] + rig.R0.T @ d])
        Q = qcont(Q); W, P = rig.fk(Q, pos); out = dict(Q=Q, pos=pos, W=W, P=P, fps=parts[0]['fps']); _cache[key] = out; return out
    if kind == 'rb': s = biped(rb_path(name)); fps = 30.0; r = from_biped(rig, s, name[0])
    else:
        fps = 60.0
        if kind == 'cmu': s = load_glb(D + 'cmu/' + name + '.glb', fps=60.0)
        elif kind == 'style':
            b = BVH(D + 'style/' + name + '.bvh'); W, P, _, _ = b.fk(); Pr = np.zeros((len(b.names), 3))
            for j, p in enumerate(b.parents): Pr[j] = b.offsets[j] + (Pr[p] if p >= 0 else 0)
            s = dict(names=b.names, W=W, P=P, Wr=np.tile(np.eye(3), (len(b.names), 1, 1)), Pr=Pr)
        else: s = load_glb(D + {'ual1': 'ual1/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb', 'ual2': 'ual2/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb'}[kind], clip=name, fps=60)
        r = retarget(rig, s, kind)
        if kind in ('cmu', 'style'): r[0][:, FING] = relaxed()[None]
    out = dict(Q=qcont(r[0]), pos=r[1], W=r[2], P=r[3], fps=fps / ts); _cache[key] = out; return out
# at ease, from Rocketbox's standing idle: the fingers for captures without hands, and the collarbones shoulders() starts from
_rel = None
def _ease():
    global _rel
    if _rel is None:
        s = source('rb', 'm_idle_neutral_01'); W = s['W']; c = W[:, I['spine_03']]; rig.clav = {}
        for k in 'lr':
            u, _, v = np.linalg.svd(np.einsum('fji,fjk->fik', c, W[:, I['clavicle_' + k]]).mean(0)); rig.clav[k] = u @ v
        _rel = s['Q'][0, FING].copy()
    return _rel
def relaxed(): return _ease()
_ease()
