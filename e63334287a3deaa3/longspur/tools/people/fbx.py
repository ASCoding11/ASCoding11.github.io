"""A small reader for binary FBX files (numpy): the node tree, and from it the skinned meshes, the skeleton's bind pose
and the animation curves. Only what the Rocketbox files need (3ds Max exports, FBX 7.x)."""
import struct, zlib
import numpy as np

class Node:
    __slots__ = ('name', 'props', 'kids')
    def __init__(self, name, props, kids): self.name, self.props, self.kids = name, props, kids
    def get(self, name):
        for k in self.kids:
            if k.name == name: return k
    def all(self, name): return [k for k in self.kids if k.name == name]

ARR = {b'f': np.float32, b'd': np.float64, b'l': np.int64, b'i': np.int32, b'b': np.int8}
def _prop(d, o):
    t = d[o:o + 1]; o += 1
    if t == b'Y': return struct.unpack_from('<h', d, o)[0], o + 2
    if t == b'C': return bool(d[o]), o + 1
    if t == b'I': return struct.unpack_from('<i', d, o)[0], o + 4
    if t == b'F': return struct.unpack_from('<f', d, o)[0], o + 4
    if t == b'D': return struct.unpack_from('<d', d, o)[0], o + 8
    if t == b'L': return struct.unpack_from('<q', d, o)[0], o + 8
    if t in ARR:
        n, enc, ln = struct.unpack_from('<III', d, o); o += 12; raw = d[o:o + ln]
        if enc: raw = zlib.decompress(raw)
        return np.frombuffer(raw, dtype=ARR[t], count=n), o + ln
    if t in (b'S', b'R'):
        n = struct.unpack_from('<I', d, o)[0]; o += 4; v = d[o:o + n]
        return (v.decode('utf8', 'replace') if t == b'S' else v), o + n
    raise ValueError('property type %r at %d' % (t, o))

def load(path):
    d = open(path, 'rb').read()
    assert d[:20] == b'Kaydara FBX Binary  ', path
    ver = struct.unpack_from('<I', d, 23)[0]; big = ver >= 7500
    H = '<QQQ' if big else '<III'; hs = 24 if big else 12
    def node(o):
        end, n, plen = struct.unpack_from(H, d, o); o += hs; ln = d[o]; o += 1
        if end == 0: return None, o
        name = d[o:o + ln].decode('ascii', 'replace'); o += ln; props = []
        for _ in range(n): p, o = _prop(d, o); props.append(p)
        kids = []
        while o < end:
            k, o = node(o)
            if k is None: break
            kids.append(k)
        return Node(name, props, kids), end
    o = 27; root = []
    while o < len(d) - 160:
        k, o = node(o)
        if k is None: break
        root.append(k)
    return ver, Node('', [], root)

def euler(rx, ry, rz):
    """FBX eEulerXYZ, degrees: R = Rz Ry Rx; arrays allowed (...)->(...,3,3)"""
    rx, ry, rz = [np.radians(np.asarray(a, dtype=np.float64)) for a in (rx, ry, rz)]
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    return np.stack([np.stack([cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], -1),
                     np.stack([sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], -1),
                     np.stack([-sy, cy * sx, cy * cx], -1)], -2)

class Scene:
    def __init__(self, path):
        self.ver, self.root = load(path)
        self.obj = {}; self.kind = {}
        for n in self.root.get('Objects').kids: self.obj[n.props[0]] = n; self.kind[n.props[0]] = n.name
        self.up, self.down = {}, {}
        for c in self.root.get('Connections').kids:
            t, a, b = c.props[0], c.props[1], c.props[2]; p = c.props[3] if len(c.props) > 3 else None
            self.up.setdefault(a, []).append((b, p)); self.down.setdefault(b, []).append((a, p))
    def name(self, i): return self.obj[i].props[1].split('\0')[0]
    def props(self, i):
        out = {}; p = self.obj[i].get('Properties70')
        if p:
            for q in p.kids: out[q.props[0]] = q.props[4:]
        return out
    def kids(self, i, kind=None): return [a for a, _ in self.down.get(i, []) if a in self.obj and (kind is None or self.kind[a] == kind)]
    def models(self): return [i for i in self.obj if self.kind[i] == 'Model']
    def parent(self, i):
        for b, p in self.up.get(i, []):
            if b in self.obj and self.kind[b] == 'Model': return b
        return 0
    def globals70(self):
        g = self.root.get('GlobalSettings').get('Properties70'); return {q.props[0]: q.props[4:] for q in g.kids}

    def layer(self, geo, kind, data, index, npv, corner_vert):
        """a layer element's value per corner"""
        le = geo.get(kind)
        if le is None: return None
        m = le.get('MappingInformationType').props[0]; r = le.get('ReferenceInformationType').props[0]
        v = np.asarray(le.get(data).props[0]); w = {'LayerElementNormal': 3, 'LayerElementUV': 2}.get(kind, 1); v = v.reshape(-1, w)
        ix = le.get(index); ix = np.asarray(ix.props[0]) if ix is not None and r != 'Direct' else None
        if m == 'ByPolygonVertex': k = np.arange(len(corner_vert))
        elif m in ('ByVertice', 'ByVertex'): k = corner_vert
        elif m == 'AllSame': k = np.zeros(len(corner_vert), int)
        else: raise ValueError(m)
        return v[ix[k]] if ix is not None else v[k]

    def mesh(self, model):
        """one model's geometry as corner arrays: triangles (T,3) into unique corners, with pos, normal, uv, material per tri, bone ids and weights per vertex"""
        gi = [k for k in self.kids(model, 'Geometry')][0]; geo = self.obj[gi]
        V = np.asarray(geo.get('Vertices').props[0], dtype=np.float64).reshape(-1, 3); pv = np.asarray(geo.get('PolygonVertexIndex').props[0])
        ends = np.nonzero(pv < 0)[0]; vert = np.where(pv < 0, -pv - 1, pv); starts = np.concatenate([[0], ends[:-1] + 1])
        N = self.layer(geo, 'LayerElementNormal', 'Normals', 'NormalsIndex', None, vert)
        UV = self.layer(geo, 'LayerElementUV', 'UV', 'UVIndex', None, vert)
        ml = geo.get('LayerElementMaterial'); mt = np.asarray(ml.get('Materials').props[0]) if ml else np.zeros(len(ends), int)
        if ml is not None and ml.get('MappingInformationType').props[0] == 'AllSame': mt = np.repeat(mt[:1], len(ends))
        tris, tm = [], []
        for f, (a, b) in enumerate(zip(starts, ends)):
            for k in range(a + 1, b): tris.append((a, k, k + 1)); tm.append(mt[f])
        mats = [self.name(k) for k in self.kids(model, 'Material')]
        # skin
        bones, W = [], {}
        for d in self.kids(gi, 'Deformer'):
            for c in self.kids(d, 'Deformer'):
                cn = self.obj[c]; b = self.kids(c, 'Model')
                if not b: continue
                bn = self.name(b[0]); ix = cn.get('Indexes'); wt = cn.get('Weights')
                tl = np.asarray(cn.get('TransformLink').props[0]).reshape(4, 4).T; tr = np.asarray(cn.get('Transform').props[0]).reshape(4, 4).T
                W[bn] = dict(ix=np.asarray(ix.props[0]) if ix else np.zeros(0, int), w=np.asarray(wt.props[0]) if wt else np.zeros(0), link=tl, tr=tr); bones.append(bn)
        return dict(V=V, vert=vert, N=N, UV=UV, tris=np.array(tris), tmat=np.array(tm), mats=mats, bones=bones, W=W)

    def shapes(self, names):
        """blend shapes by name: {name: (vertex indices, how far each moves)}, in the mesh's own space (the ..._facial.fbx files have them)"""
        out = {}
        for i in self.obj:
            if self.kind[i] == 'Geometry' and self.obj[i].props[2] == 'Shape' and self.name(i) in names:
                ix = self.obj[i].get('Indexes'); v = self.obj[i].get('Vertices')
                if ix is not None and len(ix.props[0]): out[self.name(i)] = (np.asarray(ix.props[0]), np.asarray(v.props[0], dtype=np.float64).reshape(-1, 3))
        return out

    def local(self, i, T=None, R=None):
        """a model's local matrix (translation + PreRotation * Lcl Rotation * PostRotation^-1; pivots are not used by these files)"""
        p = self.props(i); t = np.array(p.get('Lcl Translation', [0, 0, 0]), float) if T is None else T; r = p.get('Lcl Rotation', [0, 0, 0]) if R is None else R
        s = np.array(p.get('Lcl Scaling', [1, 1, 1]), float)
        Rm = euler(*r); pre = p.get('PreRotation'); post = p.get('PostRotation')
        if pre is not None: Rm = euler(*pre) @ Rm
        if post is not None: Rm = Rm @ euler(*post).T
        M = np.eye(4); M[:3, :3] = Rm * s; M[:3, 3] = t; return M
