"""The takedown from behind: two people in one move, fitted to each other.

No capture of a hold like this comes with a licence the game can use, so it is put together. The man who is taken is
capture where it shows: he is pulled off balance (Quaternius's shield break) and laid on his back (their get-up, run
backwards and slowed), one blended into the other over feet that stay on the ground. The man behind him is posed from
him, frame by frame: his chest behind the other's back, the right arm round the neck with the elbow under the chin, the
left hand locking it, then both hands under the shoulders on the way down, stepping back as he goes. Both are in world
space here (the one who is taken stands at the origin and faces +Z), so hands, necks and feet meet by construction; what
the game must add is only where the attacker's root is, `path`: [time (s), metres behind the other man's root]."""
import numpy as np
import build as B
from build import tg, I
from retarget import axrot, unit, smooth, shoulders
from quat import qslerp, qcont
from loops import smooth1
FPS, T = 30, 2.2
GO, SAT, LAID = 0.74, 1.3, 1.72                                                      # he goes limp, sits, lies (s)
PATH = [(0, -0.66), (0.22, -0.60), (GO, -0.60), (1.6, -1.22), (T, -1.22)]
X, Y, Z = np.eye(3)

def key(t, *ks):
    """numbers eased from one key to the next: key(t, (time, value), ...)"""
    ks = sorted(ks, key=lambda k: k[0]); out = np.repeat(np.atleast_1d(np.asarray(ks[0][1], float))[None], len(t), 0)
    for (a, _), (b, v) in zip(ks[:-1], ks[1:]): u = smooth((t - a) / (b - a))[:, None]; out = out * (1 - u) + np.atleast_1d(np.asarray(v, float)) * u
    return out if out.shape[1] > 1 else out[:, 0]
def at(clip, s):
    """a baked clip sampled at times s"""
    n = len(clip['Q']); x = np.clip(s / clip['T'] * (n - 1), 0, n - 1); i = np.floor(x).astype(int); j = np.minimum(i + 1, n - 1); u = x - i
    return np.stack([qslerp(clip['Q'][i, k], clip['Q'][j, k], u) for k in range(clip['Q'].shape[1])], 1), clip['pos'][i] * (1 - u)[:, None] + clip['pos'][j] * u[:, None]
def limb(W, a, b, c, root, end, pole):
    """the two bones a, b laid from `root` so that joint c lands on `end`, bent towards the point `pole`; both turned about
    their own length so the elbow or knee bends about its hinge"""
    la, lb = np.linalg.norm(tg.T[I[b]]), np.linalg.norm(tg.T[I[c]]); u = end - root; d = np.linalg.norm(u, axis=1); u = unit(u); d = np.clip(d, 0.12, (la + lb) * 0.995)
    x = (la * la - lb * lb + d * d) / (2 * d); h = np.sqrt(np.maximum(0, la * la - x * x)); v = pole - root; v = unit(v - u * (v * u).sum(1, keepdims=True))
    k = root + u * x[:, None] + v * h[:, None]; d1, d2 = unit(k - root), unit(root + u * d[:, None] - k); hx = unit(np.cross(d1, d2) + 1e-6 * X)
    for j, q in ((a, d1), (b, d2)): W[:, I[j]] = np.stack([hx, q, np.cross(hx, q)], -1)
def carry(W, j, onto):
    """joint j keeps its rest turn on `onto` (a straight wrist)"""
    W[:, I[j]] = W[:, I[onto]] @ (tg.W[I[onto]].T @ tg.W[I[j]])
def torso(n, pitch, roll, yaw, share):
    """world turns for hips, spine, neck and head from one lean each: `share` is how much of it each joint takes"""
    W = np.zeros((n, len(tg.names), 3, 3)); W[:] = tg.W
    for j, s in share.items(): W[:, I[j]] = axrot(Y, np.radians(yaw * s)) @ axrot(X, np.radians(pitch * s)) @ axrot(Z, np.radians(roll * s)) @ tg.W[I[j]]
    return W
def lay(Q, W, joints):
    """local turns for `joints` from their world ones"""
    from gltf import matq
    Q = Q.copy()
    for j in joints: Q[:, I[j]] = matq(np.einsum('fji,fjk->fik', W[:, tg.parents[I[j]]], W[:, I[j]]))
    return Q
ARM = lambda s: ['clavicle_' + s, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s]

def taken(t, lib):
    """the man who is taken: pulled back, a struggle, then limp and down on his back"""
    st, up = lib['stagger'], lib['getUpB']; n = len(t)
    q1, p1 = at(st, key(t, (0, 0.0), (0.26, 0.27), (GO + 0.1, 0.40)))
    q2, p2 = at(up, key(t, (GO, 0.66), (SAT, 0.42), (LAID, 0.0)))
    w = smooth((t - GO) / (SAT - GO)); Q = qcont(np.stack([qslerp(q1[:, k], q2[:, k], w) for k in range(q1.shape[1])], 1))
    # the feet stay: the hips go where the planted feet put them, and the two takes are laid over each other at the feet
    feet = lambda q: tg.fk(q, np.zeros((len(q), 3)))[1][:, [I['foot_l'], I['foot_r'], I['ball_l'], I['ball_r']]].mean(1)
    f1, f2 = feet(q1) + p1 @ tg.R0.T, feet(q2) + p2 @ tg.R0.T; k = int(np.argmin(np.abs(t - GO - 0.15)))
    slide = key(t, (GO + 0.1, 0.0), (LAID, 0.3))[:, None] * Z                                    # his heels slide a little as he is let down
    plan = f1 * (1 - w)[:, None] + (f2 - f2[k] + f1[k]) * w[:, None] + slide; pos = plan - feet(Q); pos[:, 1] = 0; pos = tg.pel(pos)
    # what he stands or lies on is the lowest part of him
    W, P = tg.fk(Q, pos); low = np.min(np.stack([P[:, I[j], 1] - r for j, r in B.BODY_PTS], 1), 1); pos = pos - B.UPL[None] * smooth1(low, 5)[:, None]
    return Q, pos
def arms_of_taken(t, Q, pos, grip):
    """his hands go up to the arm at his throat, pull at it, and drop when he does"""
    W, P = tg.fk(Q, pos); lie = Q[-1:]
    for s, g in zip('lr', grip):
        W2 = W.copy(); sh = P[:, I['upperarm_' + s]]; out = X * (1 if s == 'l' else -1); limb(W2, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, sh, g, sh + out * 0.35 - Y * 0.6 + Z * 0.15)
        carry(W2, 'hand_' + s, 'lowerarm_' + s); shoulders(tg, W2); Qi = lay(Q, W2, ARM(s)); a = smooth((t - 0.1) / 0.22) * (1 - smooth((t - GO) / 0.3)); b = smooth((t - GO) / 0.6)
        for j in ARM(s) + [n for n in tg.names if n.endswith('_' + s) and n.startswith(('index', 'middle', 'ring', 'pinky', 'thumb'))]:
            k = I[j]; base = qslerp(Q[:, k], np.repeat(lie[:, k], len(Q), 0), b); Q[:, k] = qslerp(base, Qi[:, k], a) if j in ARM(s) else base
        for _ in range(2):                                                                  # a hand that would hang through the floor lies on it
            W, P = tg.fk(Q, pos); h, e = P[:, I['hand_' + s]], P[:, I['lowerarm_' + s]]; tip = P[:, I['middle_03_' + s]]; up = np.maximum(0, 0.03 - np.minimum(h[:, 1], tip[:, 1])) + 0; k = smooth(up / 0.02)
            if up.max() <= 0: break
            W2 = W.copy(); limb(W2, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, P[:, I['upperarm_' + s]], h + Y * up[:, None], e + Y * 0.4 + out * 0.1); W2[:, I['hand_' + s]] = W[:, I['hand_' + s]]; Qi = lay(Q, W2, ARM(s)[1:])
            for j in ARM(s)[1:]: Q[:, I[j]] = qslerp(Q[:, I[j]], Qi[:, I[j]], k)
            W, P = tg.fk(Q, pos)
    return qcont(Q)
def body_frame(P):
    """neck, and left, up and forward for a trunk that leans that way but does not twist"""
    nk = P[:, I['neck_01']]; u = unit(nk - P[:, I['pelvis']]); l = unit(X - u * (u @ X)[:, None]); return nk, l, u, np.cross(l, u)

def attacker(t, V, fist):
    n = len(t); Wv, Pv = V; nk, l, u, f = body_frame(Pv); hold = smooth(t / 0.2) * (1 - smooth((t - GO) / 0.35)); down = smooth((t - GO) / 0.85); free = smooth((t - 1.68) / 0.35)
    pitch = key(t, (0, 14), (0.25, -7), (GO, -9), (1.6, 50), (1.75, 46), (T, 24)); roll = key(t, (0, 0), (0.25, -7), (GO, -7), (SAT, 0)); yaw = key(t, (0, 0), (0.25, -8), (GO, -8), (SAT, 0))
    W = torso(n, pitch, roll, yaw, {'pelvis': 0.55, 'spine_01': 0.7, 'spine_02': 0.85, 'spine_03': 1.0, 'neck_01': 0.8, 'Head': 0.45}); Q0 = np.repeat(tg.Q[None], n, 0)
    # where his neck goes: behind and beside the other's while he holds him, over him on the way down
    wn = np.array([0.02, 1.38, -0.46])                                                      # (stepping in, before the two are one)
    near = nk + l * 0.10 + u * 0.03 - f * 0.225; over = nk + Y * 0.50 - Z * 0.30; rise = np.array([0.0, 1.12, PATH[-1][1] + 0.17])
    N = near * (1 - down)[:, None] + over * down[:, None]; N = N * (1 - free)[:, None] + rise * free[:, None]; a = smooth(t / 0.2)[:, None]; N = wn * (1 - a) + N * a
    _, P0 = tg.fk(tg.local(W), np.zeros((n, 3))); hip = N - P0[:, I['neck_01']]; hip[:, 1] = np.maximum(hip[:, 1], 0.36); hip = np.stack([smooth1(hip[:, k], 5) for k in range(3)], 1)
    pos = tg.pel(hip); _, P = tg.fk(tg.local(W), pos)
    # the feet: planted, and moved one at a time
    def foot(ks, lift):
        q = key(t, *ks); y = np.zeros(n)
        for a, b in lift: s = np.clip((t - a) / (b - a), 0, 1); y += np.sin(np.pi * s) * 0.09
        return q[:, 0], y, q[:, 1]
    L = foot([(0.05, [.13, -.52]), (0.24, [.19, -.38]), (GO + .02, [.19, -.38]), (1.04, [.27, -.98]), (1.36, [.27, -.98]), (1.6, [.29, -1.12])], [(0.05, 0.24), (GO + .02, 1.04), (1.36, 1.6)])
    R = foot([(0, [-.13, -.80]), (1.02, [-.15, -.84]), (1.34, [-.24, -1.42])], [(1.02, 1.34)])
    fp = tg.P[I['foot_l'], 1]
    for s, sg, q in (('l', 1, L), ('r', -1, R)):
        tgt = np.stack([q[0], fp + q[1], q[2]], 1); hipj = P[:, I['thigh_' + s]]; lift = np.clip((np.linalg.norm(tgt - hipj, axis=1) - 0.78) / 0.12, 0, 1); toe = 34 * lift       # a heel comes up when the leg runs out
        limb(W, 'thigh_' + s, 'calf_' + s, 'foot_' + s, hipj, tgt + Y * (0.07 * lift)[:, None], hipj + Z * 1.0 + X * sg * 0.22)
        yo = axrot(Y, np.full(n, np.radians(14.0 * sg))); W[:, I['foot_' + s]] = yo @ axrot(X, np.radians(toe + 30 * q[1] / 0.09)) @ tg.W[I['foot_' + s]]; W[:, I['ball_' + s]] = yo @ axrot(X, np.radians(6 * q[1] / 0.09)) @ tg.W[I['ball_' + s]]
    # the arms: round the neck and locked; then under the shoulders; then let go
    sh = {s: P[:, I['upperarm_' + s]] for s in 'lr'}
    choke = {'r': nk + f * 0.085 + l * 0.115 + u * 0.035, 'l': nk + l * 0.10 - f * 0.055 + u * 0.10}; pits = {'r': nk - l * 0.15 - u * 0.07 - f * 0.10, 'l': nk + l * 0.15 - u * 0.07 - f * 0.10}
    rest = {'r': P[:, I['pelvis']] + X * -0.20 + Z * 0.38 + Y * 0.10, 'l': P[:, I['pelvis']] + X * 0.20 + Z * 0.38 + Y * 0.10}
    pole = {'r': (nk + f * 0.22 - l * 0.20 - u * 0.02, sh['r'] - Y * 0.5 - X * 0.4), 'l': (sh['l'] + l * 0.45 - u * 0.25 + f * 0.1, sh['l'] - Y * 0.5 + X * 0.4)}
    h = hold[:, None]; e = free[:, None]
    for s in 'rl':
        g = choke[s] * h + pits[s] * (1 - h); g = g * (1 - e) + rest[s] * e; pl = pole[s][0] * h + pole[s][1] * (1 - h); limb(W, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, sh[s], g, pl); carry(W, 'hand_' + s, 'lowerarm_' + s)
    shoulders(tg, W); _, P = tg.fk(tg.local(W), pos)                                        # (the collarbones have moved the shoulders: once more from there)
    for s in 'rl':
        sh_ = P[:, I['upperarm_' + s]]; g = choke[s] * h + pits[s] * (1 - h); g = g * (1 - e) + rest[s] * e; pl = pole[s][0] * h + pole[s][1] * (1 - h); limb(W, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, sh_, g, pl); carry(W, 'hand_' + s, 'lowerarm_' + s)
    have = np.array([not (n.startswith(('index', 'middle', 'ring', 'pinky', 'thumb', 'weapon')) or 'leaf' in n) for n in tg.names]); Q = tg.local(W, have); Q[:, B.FING] = fist
    W, P = tg.fk(Q, pos); return qcont(Q), pos, W, P

_memo = {}
def build(lib):
    if _memo: return _memo
    t = np.arange(int(round(T * FPS)) + 1) / FPS; Q, pos = taken(t, lib)
    # the struggle: rocked from side to side together, dying away, the chin forced up and then the head gone loose
    k = smooth((t - 0.2) / 0.15) * (1 - smooth((t - GO + 0.1) / 0.25)); rock = np.sin(2 * np.pi * 2.3 * (t - 0.2)) * k
    W, P = tg.fk(Q, pos); W2 = W.copy(); have = np.ones(len(tg.names), bool)
    legs = [j for j, n in enumerate(tg.names) if n.startswith(('thigh', 'calf', 'foot', 'ball', 'root'))]; body = [j for j in range(len(tg.names)) if j not in legs]
    R = axrot(Z, np.radians(3.5 * rock)) @ axrot(Y, np.radians(6 * rock)) 
    for j in body: W2[:, j] = R @ W2[:, j]
    hd = [j for j in body if B._under(j, I['neck_01'])]; Rh = axrot(X, np.radians(-14 * k + 10 * smooth((t - GO) / 0.3) * (1 - smooth((t - 1.45) / 0.3)))) @ axrot(Z, np.radians(16 * smooth((t - GO) / 0.3) * (1 - smooth((t - 1.45) / 0.3))))
    for j in hd: W2[:, j] = Rh @ W2[:, j]
    Q = qcont(tg.local(W2)); W, P = tg.fk(Q, pos); fist = lib['guard']['Q'][0, B.FING]
    Qa, pa, Wa, Pa = attacker(t, (W, P), fist)
    fore = lambda s: Pa[:, I['lowerarm_r']] * (1 - s) + Pa[:, I['hand_r']] * s; nk, l, u, f = body_frame(P)
    Q = arms_of_taken(t, Q, pos, (fore(0.75) + f * 0.05 + u * 0.01, fore(0.25) + f * 0.05 - u * 0.01)); W, P = tg.fk(Q, pos)
    path = key(t, *PATH); pa = pa - tg.pel(path[:, None] * Z)
    _memo['takedown'] = dict(Q=Qa, pos=pa, T=T, loop=False, meta=dict(src='pair', path=[list(p) for p in PATH])); _memo['takedownVictim'] = dict(Q=Q, pos=pos, T=T, loop=False, meta=dict(src='pair')); _memo['world'] = (t, Pa, P)
    return _memo
