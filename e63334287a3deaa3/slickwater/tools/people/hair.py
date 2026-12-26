"""Clothes for the MakeHuman head: hair, lashes, teeth and eyes that are fitted to the base mesh (.mhclo), and a small renderer that
knows about cut-out textures, for looking at them.
  load(path)          the piece: how each vertex hangs on the base mesh, faces, map, texture
  fit(piece, V)       its vertices on a head V"""
import os, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from numba import njit
import mh
XA = mh.MH + '/x/'

def load(path):
    p = path if path.endswith('.mhclo') else sorted(glob.glob(path + '/*.mhclo'))[0]; d = os.path.dirname(p); o = dict(name=os.path.basename(p)[:-6], sc={}); ref, wt, off = [], [], []; on = False; mat = None; obj = None
    for l in open(p, errors='replace'):
        a = l.split()
        if not a: continue
        if on:
            if a[0].lstrip('-').isdigit():
                if len(a) == 1: ref.append([int(a[0])] * 3); wt.append([1, 0, 0]); off.append([0, 0, 0])
                elif len(a) >= 6: ref.append([int(x) for x in a[:3]]); wt.append([float(x) for x in a[3:6]]); off.append([float(x) for x in a[6:9]] if len(a) >= 9 else [0, 0, 0])
                continue
            on = False
        if a[0] == 'verts': on = True
        elif a[0] in ('x_scale', 'y_scale', 'z_scale'): o['sc'][a[0][0]] = (int(a[1]), int(a[2]), float(a[3]))
        elif a[0] == 'obj_file': obj = a[1]
        elif a[0] == 'material': mat = a[1]
    V, UV, F, FT = [], [], [], []
    for l in open(os.path.join(d, obj)):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('f '):
            q = [c.split('/') for c in l.split()[1:]]
            for k in range(1, len(q) - 1): F.append([int(q[i][0]) - 1 for i in (0, k, k + 1)]); FT.append([int(q[i][1]) - 1 for i in (0, k, k + 1)])
    o.update(ref=np.array(ref), wt=np.array(wt), off=np.array(off), F=np.array(F), FT=np.array(FT), UV=np.array(UV), n=len(V)); tex = None
    if mat and os.path.exists(os.path.join(d, mat)):
        for l in open(os.path.join(d, mat), errors='replace'):
            a = l.split()
            if len(a) > 1 and a[0] == 'diffuseTexture': tex = os.path.join(d, a[1])
    o['tex'] = tex; return o
def fit(o, V):
    s = np.array([abs(V[o['sc'][k][0]][i] - V[o['sc'][k][1]][i]) / o['sc'][k][2] if k in o['sc'] else .1 for i, k in enumerate('xyz')]); return (V[o['ref']] * o['wt'][..., None]).sum(1) + o['off'] * s

@njit(cache=True)
def _rt(P, uv, shade, T, tex, W, H, zb, out, cut, tint):
    th, tw = tex.shape[:2]
    for t in range(len(T)):
        i, j, k = T[t]; ax, ay, az = P[i]; bx, by, bz = P[j]; cx, cy, cz = P[k]; d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(min(ay, by, cy) - .5)), min(H - 1, int(max(ay, by, cy) + .5)) + 1):
            for x in range(max(0, int(min(ax, bx, cx) - .5)), min(W - 1, int(max(ax, bx, cx) + .5)) + 1):
                px = x + .5; py = y + .5; w1 = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / d; w2 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / d; w0 = 1 - w1 - w2
                if w0 < 0 or w1 < 0 or w2 < 0: continue
                z = w0 * az + w1 * bz + w2 * cz
                if z >= zb[y, x]: continue
                u = (w0 * uv[i, 0] + w1 * uv[j, 0] + w2 * uv[k, 0]) % 1.0; v = (w0 * uv[i, 1] + w1 * uv[j, 1] + w2 * uv[k, 1]) % 1.0
                q = tex[min(th - 1, int(v * th)), min(tw - 1, int(u * tw))]
                if q[3] < cut: continue
                zb[y, x] = z; s = w0 * shade[i] + w1 * shade[j] + w2 * shade[k]
                for c in range(3): out[y, x, c] = q[c] * s * tint[c]
def view(parts, yaw, W=420, k=4.0, c=(0, .735, .03), dist=1.2, bg=.55, ss=2):
    """parts: (vertices, triangles, uv per vertex (v down), texture linear RGBA, normals, tint)"""
    S = W * ss; an = np.radians(yaw); R = np.array([[np.cos(an), 0, np.sin(an)], [0, 1, 0], [-np.sin(an), 0, np.cos(an)]]); zb = np.full((S, S), 1e9); out = np.full((S, S, 3), bg); L = np.array([.4, .45, .8]); L /= np.linalg.norm(L)
    for V, T, uv, tex, N, tint in parts:
        X = (V - np.array(c)) @ R.T; z = dist - X[:, 2]; P = np.c_[S / 2 + X[:, 0] / z * S / W * W * k * (S / S), S / 2 - X[:, 1] / z * S * k, z]; P[:, 0] = S / 2 + X[:, 0] / z * S * k
        n = N @ R.T; _rt(P, np.ascontiguousarray(uv, float), .42 + .75 * np.clip(n @ L, 0, 1), np.ascontiguousarray(T, np.int64), np.ascontiguousarray(tex, float), S, S, zb, out, .45, np.array(tint, float))
    return out.reshape(W, ss, W, ss, 3).mean((1, 3))
def lin(a): a = np.asarray(a, float) / 255; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return (255 * np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)).astype(np.uint8)
def tex(path): a = np.asarray(Image.open(path).convert('RGBA')).astype(float); return np.concatenate([lin(a[..., :3]), a[..., 3:] / 255], -1)
def corners(o, X):
    """one vertex per corner of the piece's map"""
    k, inv = np.unique(np.c_[o['F'].reshape(-1), o['FT'].reshape(-1)], axis=0, return_inverse=True); uv = o['UV'][k[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]; return X[k[:, 0]], inv.reshape(-1, 3), uv
