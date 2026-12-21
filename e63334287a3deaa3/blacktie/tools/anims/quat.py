import numpy as np
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def qinv(q): r = q.copy(); r[..., :3] *= -1; return r
def qnorm(q): return q / np.linalg.norm(q, axis=-1, keepdims=True)
def qaxis(ax, ang):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); ang = np.asarray(ang, float)[..., None]
    return np.concatenate([ax * np.sin(ang / 2), np.cos(ang / 2)], -1)
def qlog(q):
    q = qnorm(q).copy(); q[q[..., 3] < 0] *= -1; v = q[..., :3]; s = np.linalg.norm(v, axis=-1, keepdims=True)
    a = 2 * np.arctan2(s, q[..., 3:4]); return np.where(s > 1e-9, v / np.maximum(s, 1e-12) * a, 2 * v)
def qexp(r):
    a = np.linalg.norm(r, axis=-1, keepdims=True); ax = np.where(a > 1e-12, r / np.maximum(a, 1e-12), 0)
    return np.concatenate([ax * np.sin(a / 2), np.cos(a / 2)], -1)
def qslerp(a, b, u):
    """a,b (...,4); u (...) or scalar"""
    b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); d = qmul(qinv(a), b)
    return qmul(a, qexp(qlog(d) * np.asarray(u)[..., None] if np.ndim(u) else qlog(d) * u))
def qrot(q, v):
    """rotate vectors v (...,3) by q (...,4)"""
    u = q[..., :3]; w = q[..., 3:4]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def qcont(Q):
    """make a (F,...,4) track sign-continuous over frames"""
    Q = Q.copy()
    for f in range(1, Q.shape[0]):
        s = (Q[f] * Q[f - 1]).sum(-1) < 0; Q[f][s] *= -1
    return Q
