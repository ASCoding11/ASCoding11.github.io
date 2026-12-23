"""Gait cycles, foot contacts, seamless in-place loops, mirroring and resampling on the target skeleton."""
import numpy as np
from quat import qmul, qinv, qnorm, qaxis, qslerp, qrot, qcont, qlog
from gltf import qmat, matq
UP = np.array([0, 1.0, 0])
def heading(tg, P):
    I = tg.idx; L = (P[:, I['thigh_l']] - P[:, I['thigh_r']]) + (P[:, I['upperarm_l']] - P[:, I['upperarm_r']])
    L[:, 1] = 0; L /= np.linalg.norm(L, axis=1, keepdims=True); f = np.cross(L, UP)
    return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
def smooth1(x, n):
    n = max(1, int(n)); k = np.ones(n) / n; return np.convolve(np.pad(x, (n // 2, n - 1 - n // 2), mode='edge'), k, 'valid')
def contacts(tg, P, fps, side, vmax=None):
    I = tg.idx; ball = P[:, I['ball_' + side]]; foot = P[:, I['foot_' + side]]
    o = 'r' if side == 'l' else 'l'
    if vmax is None:
        pv = np.gradient(P[:, I['pelvis'], ::2], axis=0) * fps; vmax = max(0.45, 0.28 * float(np.median(np.linalg.norm(pv, axis=1))))
    def rmin(y, w):
        y = np.asarray(y); n = len(y); out = np.empty(n)
        for i in range(n): out[i] = y[max(0, i - w):i + w + 1].min()
        return smooth1(out, w)
    w = int(0.7 * fps)
    gb = rmin(np.minimum(ball[:, 1], P[:, I['ball_' + o], 1]), w); gf = rmin(np.minimum(foot[:, 1], P[:, I['foot_' + o], 1]), w)
    def hs(p): v = np.gradient(p[:, [0, 2]], axis=0) * fps; return smooth1(np.linalg.norm(v, axis=1), 3)
    c = ((ball[:, 1] - gb < 0.03) & (hs(ball) < vmax)) | ((foot[:, 1] - gf < 0.03) & (hs(foot) < vmax))
    c = c.astype(int)
    # close short gaps, drop short islands
    for val, mn in ((0, 4), (1, 4)):
        i = 0
        while i < len(c):
            if c[i] == val:
                j = i
                while j < len(c) and c[j] == val: j += 1
                if j - i < mn and i > 0 and j < len(c): c[i:j] = 1 - val
                i = j
            else: i += 1
    return c.astype(bool)
def strikes(c): return [i for i in range(1, len(c)) if c[i] and not c[i - 1]]
def rest_up(tg):
    """vertical axis in the root bone's local frame (pelvis positions/rotations live there)"""
    return tg.R0.T @ UP
def cycle_cost(tg, Ql, Ppel, P, psi, a, b, fps, want_dir, want_speed):
    T = (b - a) / fps; d = P[b, tg.idx['pelvis']] - P[a, tg.idx['pelvis']]; d[1] = 0
    h = (psi[a] + psi[b]) / 2; fwd = np.array([np.sin(h), 0, np.cos(h)]); left = np.cross(UP, fwd)
    ang = np.degrees(np.arctan2(d @ left, d @ fwd)); sp = np.linalg.norm(d) / T
    dpsi = abs(np.degrees(psi[b] - psi[a]))
    mis = 0
    for k, nm in enumerate(tg.names):
        if nm in ('root', 'pelvis') or 'leaf' in nm or nm.startswith(('index', 'middle', 'ring', 'pinky', 'thumb', 'weapon')): continue
        q0, q1 = Ql[a, k], Ql[b, k]; mis += 2 * np.degrees(np.arccos(min(1, abs((q0 * q1).sum()))))
    da = abs((ang - want_dir + 180) % 360 - 180) if want_dir is not None else 0
    cost = dpsi * 1.0 + da * 1.0 + mis * 0.15 + (abs(sp - want_speed) / want_speed * 40 if want_speed else 0) + abs(Ppel[b, 1] - Ppel[a, 1]) * 200
    return cost, dict(T=T, ang=ang, speed=sp, dpsi=dpsi, mis=mis)
def find_cycle(tg, Ql, Ppel, P, fps, want_dir=0, want_speed=None, side='l', cycles=1, window=None):
    psi = heading(tg, P); cl = contacts(tg, P, fps, 'l'); cr = contacts(tg, P, fps, 'r'); best = None
    for c in (cl, cr):
        st = strikes(c)
        if window: st = [s for s in st if window[0] * fps <= s <= window[1] * fps]
        for i in range(len(st) - cycles):
            a, b = st[i], st[i + cycles]
            if not (0.4 * cycles <= (b - a) / fps <= 2.2 * cycles): continue
            cost, info = cycle_cost(tg, Ql, Ppel, P, psi, a, b, fps, want_dir, want_speed)
            if best is None or cost < best[0]:
                sl = [x for x in strikes(cl) if a <= x < b] if c is cr else [a]
                info['lstrike'] = (sl[0] - a) if sl else 0
                best = (cost, a, b, info)
    return best, psi
def resample(Q, pos, n_out):
    """Q (F,N,4), pos (F,3) -> evenly resampled to n_out frames over the same span"""
    F = Q.shape[0]; x = np.linspace(0, F - 1, n_out); i0 = np.floor(x).astype(int); i1 = np.minimum(i0 + 1, F - 1); u = (x - i0)
    Qo = np.zeros((n_out,) + Q.shape[1:]); 
    for k in range(Q.shape[1]): Qo[:, k] = qslerp(Q[i0, k], Q[i1, k], u)
    po = pos[i0] * (1 - u)[:, None] + pos[i1] * u[:, None]
    return qnorm(Qo), po
def make_loop(tg, Ql, Ppel, P, psi, a, b, fps, fps_out=30, close=True, start=0):
    up = rest_up(tg); pel = tg.idx['pelvis']
    Q = qcont(Ql[a:b + 1].copy()); pos = Ppel[a:b + 1].copy(); n = b - a; u = np.linspace(0, 1, n + 1)
    # heading in the root frame: world heading psi (armature==world here)
    lin = psi[a] + (psi[b] - psi[a]) * u
    rq = qaxis(up, -lin)                        # (n+1,4)
    Q[:, pel] = qmul(rq, Q[:, pel])
    # the ground covered, step by step in the body's own frame (so a cycle walked on a curve comes out straight)
    h = pos @ up; dp = qrot(qnorm(rq[:-1] + rq[1:]), np.diff(pos, axis=0)); pos = qrot(rq[:1], pos[:1]) + np.concatenate([np.zeros((1, 3)), np.cumsum(dp, 0)])
    stride = pos[-1] - pos[0]; vert = (stride @ up) * up; stride = stride - vert
    trend = pos[0] + np.outer(u, stride + vert)
    pos = pos - trend + pos[0]
    m = pos.mean(0); m = m - (m @ up) * up; pos = pos - m      # pelvis centred over the root on the ground plane
    if close:
        d = qmul(Q[-1], qinv(Q[0]))                    # end vs start per bone
        for i in range(n + 1): Q[i] = qmul(qslerp(np.tile([0, 0, 0, 1.0], (Q.shape[1], 1)), qinv(d), np.full(Q.shape[1], u[i])), Q[i])
        Q[-1] = Q[0]; pos[-1] = pos[0]
    if start:
        Q = np.concatenate([Q[start:-1], Q[:start + 1]]); pos = np.concatenate([pos[start:-1], pos[:start + 1]]); Q = qcont(Q)
    T = n / fps; n_out = max(2, int(round(T * fps_out))) + 1
    Qo, po = resample(Q, pos, n_out)
    return Qo, po, T, stride
def mirror_clip(tg, Q, pos):
    """mirror across the character's YZ plane (left<->right)"""
    F = Q.shape[0]; Wf, Pf = tg.fk(Q, pos); M = np.diag([-1.0, 1, 1]); N = len(tg.names)
    Rr = tg.W  # rest world rotations
    Wm = np.zeros_like(Wf)
    for k, nm in enumerate(tg.names):
        o = nm[:-2] + ('_r' if nm.endswith('_l') else '_l') if nm.endswith(('_l', '_r')) else nm
        j = tg.idx.get(o, k)
        # W'_j = M W_k M (M R_k M)^-1 R_j
        C = np.linalg.inv(M @ Rr[k] @ M) @ Rr[j]
        Wm[:, j] = M @ Wf[:, k] @ M @ C
    Qm = np.zeros_like(Q)
    for k in tg.order:
        p = tg.parents[k]; Qm[:, k] = matq(Wm[:, k] if p < 0 else np.einsum('fji,fjk->fik', Wm[:, p], Wm[:, k]))
    pw = np.einsum('ij,fj->fi', tg.R0, pos); pw[:, 0] *= -1                     # the hips' place, mirrored in the world
    return qcont(Qm), tg.pel(pw)
