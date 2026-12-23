"""Shapes grown from fields, for clay.py and serpent.py: soft blobs joined, dented and cut on a grid, skinned, and thinned to a budget."""
import numpy as np, math
from scipy.spatial import cKDTree
from bits import *
import geo
class Field:
    """f(p) > 0 inside. lo, hi: the box in metres."""
    def __init__(s, lo, hi, cell): s.lo = np.array(lo, float); s.cell = cell; n = np.ceil((np.array(hi, float) - s.lo) / cell).astype(int) + 1; s.n = n; s.P = np.stack(np.meshgrid(*[s.lo[i] + np.arange(n[i]) * cell for i in range(3)], indexing='ij'), -1).reshape(-1, 3); s.D = np.full(len(s.P), -9.)
    def add(s, d, k=.15): h = np.maximum(k - np.abs(s.D - d), 0) / max(k, 1e-6); s.D = np.maximum(s.D, d) + h * h * k * .25
    def cut(s, d, k=.08): h = np.maximum(k - np.abs(s.D + d), 0) / max(k, 1e-6); s.D = np.minimum(s.D, -d) - h * h * k * .25
    def skin(s): return nets(s.D.reshape(s.n), s.lo, s.cell)
def cap(P, a, b, ra, rb=None, sq=None):
    """a round bar from a to b (depth inside, + in); sq squashes x, y, z"""
    rb = ra if rb is None else rb; a = np.asarray(a, float); b = np.asarray(b, float); q = np.ones(3) if sq is None else np.asarray(sq, float); d = (b - a) * q; p = (P - a) * q; t = np.clip((p @ d) / max(1e-9, d @ d), 0, 1); return ra + (rb - ra) * t - np.linalg.norm(p - t[:, None] * d, axis=1)
def egg(P, c, r, R=None): q = P - np.asarray(c, float); q = q @ R if R is not None else q; r = np.asarray(r, float); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1); return -k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def thin(v, t, n):
    import fast_simplification as fs
    if len(t) <= n: return v, t
    a, b = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_reduction=1 - n / len(t), agg=4); return a.astype(float), b.astype(int)
def round_(v, t, it=2, k=.5):
    import scipy.sparse as sp
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr(); A.data[:] = 1; d = np.maximum(1, np.asarray(A.sum(1)).ravel()); return A, d
def hollow(v, n, t, it=3):
    """how much a corner lies in a dent (+) or on a ridge (-), metres"""
    A, d = round_(v, t); w = v
    for _ in range(it): w = (A @ w) / d[:, None]
    return ((w - v) * n).sum(1)
def normals(v, t): fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v); [np.add.at(n, t[:, i], fn) for i in range(3)]; return unit(n)
def boxuv(v, n, t, tile):
    """a flat map from the side each triangle faces: -> corner to copy, uv, triangles"""
    fn = np.abs(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])); ax = fn.argmax(1); key = t * 3 + ax[:, None]; u, inv = np.unique(key, return_inverse=True); src = u // 3; a = u % 3; p = v[src]; s = np.sign(n[src, a]) + (n[src, a] == 0); uv = np.where((a == 1)[:, None], p[:, [0, 2]], np.where((a == 0)[:, None], np.column_stack([p[:, 2] * s, p[:, 1]]), np.column_stack([p[:, 0] * s, p[:, 1]]))) / tile + 9; return src, uv, inv.reshape(t.shape)
