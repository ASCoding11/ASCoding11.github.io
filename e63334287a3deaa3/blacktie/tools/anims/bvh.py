"""Minimal BVH reader + vectorised forward kinematics (numpy). Units: metres (BVH cm * 0.01)."""
import numpy as np

def _rot(axis, a):
    c, s = np.cos(a), np.sin(a); o, z = np.ones_like(a), np.zeros_like(a)
    if axis == 'X': m = [[o, z, z], [z, c, -s], [z, s, c]]
    elif axis == 'Y': m = [[c, z, s], [z, o, z], [-s, z, c]]
    else: m = [[c, -s, z], [s, c, z], [z, z, o]]
    return np.moveaxis(np.array(m), [0, 1], [-2, -1])

class BVH:
    def __init__(self, path, scale=0.01):
        tok = open(path).read().split()
        i = 0; self.names, self.parents, self.offsets, self.chans, self.ends = [], [], [], [], {}
        stack = []; cur = -1
        while tok[i] != 'MOTION':
            t = tok[i]
            if t in ('ROOT', 'JOINT'):
                self.names.append(tok[i + 1]); self.parents.append(cur); self.offsets.append(None); self.chans.append([])
                cur = len(self.names) - 1; i += 2
            elif t == 'End':
                # End Site { OFFSET x y z }
                self.ends[cur] = np.array([float(tok[i + 4]), float(tok[i + 5]), float(tok[i + 6])]) * scale
                i += 8
            elif t == '{': stack.append(cur); i += 1
            elif t == '}':
                stack.pop(); cur = self.parents[cur] if cur >= 0 and (not stack or stack[-1] != cur) else cur
                # move up only when the brace closes a joint block
                i += 1
            elif t == 'OFFSET':
                self.offsets[cur] = np.array([float(tok[i + 1]), float(tok[i + 2]), float(tok[i + 3])]) * scale; i += 4
            elif t == 'CHANNELS':
                n = int(tok[i + 1]); self.chans[cur] = tok[i + 2:i + 2 + n]; i += 2 + n
            else: i += 1
        nf = int(tok[i + 2]); self.dt = float(tok[i + 5]); vals = np.array(tok[i + 6:], dtype=np.float64)
        nc = sum(len(c) for c in self.chans); self.motion = vals[:nf * nc].reshape(nf, nc)
        self.nf = nf; self.scale = scale
        self.offsets = np.array(self.offsets)
        self.idx = {n: k for k, n in enumerate(self.names)}

    def local(self, frames=None):
        """local rotation matrices (F,J,3,3) and root translation (F,3)"""
        mot = self.motion if frames is None else self.motion[frames]
        F, J = mot.shape[0], len(self.names); R = np.tile(np.eye(3), (F, J, 1, 1)); pos = np.zeros((F, 3)); c = 0
        for j, ch in enumerate(self.chans):
            for name in ch:
                v = mot[:, c]; c += 1
                if name.endswith('position'):
                    pos[:, 'XYZ'.index(name[0])] = v * self.scale
                else:
                    R[:, j] = R[:, j] @ _rot(name[0], np.radians(v))
        return R, pos

    def fk(self, frames=None):
        R, pos = self.local(frames)
        F, J = R.shape[:2]; W = np.zeros_like(R); P = np.zeros((F, J, 3))
        for j in range(J):
            p = self.parents[j]
            if p < 0: W[:, j] = R[:, j]; P[:, j] = pos + self.offsets[j]
            else:
                W[:, j] = W[:, p] @ R[:, j]; P[:, j] = P[:, p] + np.einsum('fij,j->fi', W[:, p], self.offsets[j])
        return W, P, R, pos
