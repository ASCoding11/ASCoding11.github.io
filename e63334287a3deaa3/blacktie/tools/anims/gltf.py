"""Minimal GLB reader (JSON + float accessors) with node hierarchy and animation sampling (numpy)."""
import json, struct, numpy as np
CT = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32, 5122: np.int16, 5120: np.int8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def qmat(q):  # (...,4) xyzw -> (...,3,3)
    x, y, z, w = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def matq(m):  # (...,3,3) -> (...,4) xyzw, robust
    m = np.asarray(m, dtype=np.float64); sh = m.shape[:-2]; m = m.reshape(-1, 3, 3); out = np.zeros((m.shape[0], 4))
    for i, a in enumerate(m):
        t = a[0, 0] + a[1, 1] + a[2, 2]
        if t > 0:
            s = np.sqrt(t + 1) * 2; out[i] = [(a[2, 1] - a[1, 2]) / s, (a[0, 2] - a[2, 0]) / s, (a[1, 0] - a[0, 1]) / s, 0.25 * s]
        elif a[0, 0] > a[1, 1] and a[0, 0] > a[2, 2]:
            s = np.sqrt(1 + a[0, 0] - a[1, 1] - a[2, 2]) * 2; out[i] = [0.25 * s, (a[0, 1] + a[1, 0]) / s, (a[0, 2] + a[2, 0]) / s, (a[2, 1] - a[1, 2]) / s]
        elif a[1, 1] > a[2, 2]:
            s = np.sqrt(1 + a[1, 1] - a[0, 0] - a[2, 2]) * 2; out[i] = [(a[0, 1] + a[1, 0]) / s, 0.25 * s, (a[1, 2] + a[2, 1]) / s, (a[0, 2] - a[2, 0]) / s]
        else:
            s = np.sqrt(1 + a[2, 2] - a[0, 0] - a[1, 1]) * 2; out[i] = [(a[0, 2] + a[2, 0]) / s, (a[1, 2] + a[2, 1]) / s, 0.25 * s, (a[1, 0] - a[0, 1]) / s]
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    return out.reshape(sh + (4,))
class GLB:
    def __init__(self, path):
        d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
        self.j = json.loads(d[20:20 + n]); o = 20 + n; self.bin = d[o + 8:o + 8 + struct.unpack('<I', d[o:o + 4])[0]] if o < len(d) else b''
        self.nodes = self.j['nodes']; self.names = [nd.get('name', f'n{i}') for i, nd in enumerate(self.nodes)]
        self.parent = [-1] * len(self.nodes)
        for i, nd in enumerate(self.nodes):
            for c in nd.get('children', []): self.parent[c] = i
    def acc(self, i):
        a = self.j['accessors'][i]; bv = self.j['bufferViews'][a['bufferView']]; dt = CT[a['componentType']]; nc = NC[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); cnt = a['count']; isz = np.dtype(dt).itemsize
        if st and st != nc * isz:
            raw = np.frombuffer(self.bin, dtype=np.uint8, count=st * (cnt - 1) + nc * isz, offset=off)
            arr = np.stack([np.frombuffer(raw[k * st:k * st + nc * isz].tobytes(), dtype=dt) for k in range(cnt)])
        else: arr = np.frombuffer(self.bin, dtype=dt, count=cnt * nc, offset=off).reshape(cnt, nc)
        arr = arr.astype(np.float64)
        if a.get('normalized'):
            arr = {np.int16: lambda x: np.maximum(x / 32767, -1), np.int8: lambda x: np.maximum(x / 127, -1), np.uint16: lambda x: x / 65535, np.uint8: lambda x: x / 255}[dt](arr)
        return arr
    def rest(self):
        T = np.zeros((len(self.nodes), 3)); Q = np.tile([0, 0, 0, 1.0], (len(self.nodes), 1)); S = np.ones((len(self.nodes), 3))
        for i, nd in enumerate(self.nodes):
            if 'translation' in nd: T[i] = nd['translation']
            if 'rotation' in nd: Q[i] = nd['rotation']
            if 'scale' in nd: S[i] = nd['scale']
        return T, Q, S
    def anims(self): return [a['name'] for a in self.j.get('animations', [])]
    def sample(self, name, times):
        """local T,Q per node at times (F,N,3),(F,N,4): rest where not animated"""
        a = [x for x in self.j['animations'] if x['name'] == name][0]; T0, Q0, S0 = self.rest(); F = len(times)
        T = np.tile(T0, (F, 1, 1)); Q = np.tile(Q0, (F, 1, 1)); dur = 0
        for ch in a['channels']:
            s = a['samplers'][ch['sampler']]; t = self.acc(s['input'])[:, 0]; v = self.acc(s['output']); dur = max(dur, t[-1])
            nd = ch['target'].get('node'); p = ch['target']['path']
            if nd is None or p not in ('translation', 'rotation'): continue
            k = np.clip(np.searchsorted(t, times, side='right') - 1, 0, len(t) - 1); k1 = np.minimum(k + 1, len(t) - 1)
            u = np.where(k1 > k, (times - t[k]) / np.maximum(t[k1] - t[k], 1e-9), 0)[:, None]
            if s.get('interpolation') == 'STEP': u = u * 0
            if p == 'translation': T[:, nd] = v[k] * (1 - u) + v[k1] * u
            else:
                a0, a1 = v[k], v[k1].copy(); a1[(a0 * a1).sum(1) < 0] *= -1; q = a0 * (1 - u) + a1 * u
                Q[:, nd] = q / np.linalg.norm(q, axis=1, keepdims=True)
        return T, Q
    def duration(self, name):
        a = [x for x in self.j['animations'] if x['name'] == name][0]
        return max(self.acc(a['samplers'][c['sampler']]['input'])[-1, 0] for c in a['channels'])
    def fk(self, T, Q, S=None):
        """world rotation (F,N,3,3) and position (F,N,3); nodes are assumed parent-before-child or resolved recursively"""
        F, N = T.shape[:2]; R = qmat(Q); W = np.zeros((F, N, 3, 3)); P = np.zeros((F, N, 3)); done = [False] * N
        if S is None: S = self.rest()[2]
        def go(i):
            if done[i]: return
            p = self.parent[i]
            if p < 0: W[:, i] = R[:, i] * S[i][None, None, :]; P[:, i] = T[:, i]
            else:
                go(p); W[:, i] = W[:, p] @ (R[:, i] * S[i][None, None, :]); P[:, i] = P[:, p] + np.einsum('fij,fj->fi', W[:, p], T[:, i])
            done[i] = True
        for i in range(N): go(i)
        return W, P


def load_glb(path, clip=None, fps=60.0, t0=None, t1=None):
    g = GLB(path); name = clip or g.anims()[0]; dur = g.duration(name)
    a = 0 if t0 is None else t0; b = dur if t1 is None else min(dur, t1)
    times = np.arange(a, b + 1e-6, 1 / fps); T, Q = g.sample(name, times); S = g.rest()[2]
    W, P = g.fk(T, Q, S)
    T0, Q0, S0 = g.rest(); Wr, Pr = g.fk(T0[None], Q0[None], S0)
    return dict(names=g.names, parents=g.parent, W=W, P=P, fps=fps, Wr=Wr[0], Pr=Pr[0], dur=dur, T=T, Q=Q, g=g)
