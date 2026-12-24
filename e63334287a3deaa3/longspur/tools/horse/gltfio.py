"""Small glTF 2.0 reader and writer for the horse tool: enough for one skinned, textured mesh. numpy only."""
import json, os, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Gltf:
    def __init__(self, path):
        self.dir = os.path.dirname(path); self.j = json.load(open(path)); self.bufs = [open(os.path.join(self.dir, b['uri']), 'rb').read() for b in self.j['buffers']]

    def acc(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride') or dt.itemsize * n
        raw = np.frombuffer(self.bufs[v['buffer']], dtype=np.uint8, count=stride * (a['count'] - 1) + dt.itemsize * n, offset=off)
        if stride == dt.itemsize * n: out = raw.view(dt).reshape(a['count'], n)
        else: out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], dt.itemsize * n), strides=(stride, 1)).copy().view(dt).reshape(a['count'], n)
        out = out.astype(np.float64) if dt == np.float32 else out.copy()
        if a.get('normalized'): out = out / float(np.iinfo(dt).max)
        return out

    def local(self, n):
        n = self.j['nodes'][n]
        if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
        t = n.get('translation', [0, 0, 0]); q = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); x, y, z, w = q
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M

    def worlds(self):
        par = {}
        for i, n in enumerate(self.j['nodes']):
            for c in n.get('children', []): par[c] = i
        W = {}
        def w(i):
            if i not in W: W[i] = (w(par[i]) if i in par else np.eye(4)) @ self.local(i)
            return W[i]
        for i in range(len(self.j['nodes'])): w(i)
        return W, par

    def skinned(self, node):
        """A mesh node's vertices where its own skin puts them at rest: positions, normals, uv, triangles, joints, weights."""
        n = self.j['nodes'][node]; m = self.j['meshes'][n['mesh']]; W, _ = self.worlds(); out = []
        for p in m['primitives']:
            A = p['attributes']; pos = self.acc(A['POSITION']); nrm = self.acc(A['NORMAL']); uv = self.acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None; idx = self.acc(p['indices']).reshape(-1, 3).astype(np.int64)
            if 'skin' in n and 'JOINTS_0' in A:
                sk = self.j['skins'][n['skin']]; ibm = self.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); J = self.acc(A['JOINTS_0']).astype(int); Wt = self.acc(A['WEIGHTS_0'])
                Wt = Wt / Wt.sum(1, keepdims=True); M = np.array([W[j] @ ibm[k] for k, j in enumerate(sk['joints'])])
                Mv = np.einsum('vk,vkij->vij', Wt, M[J]); P = np.einsum('vij,vj->vi', Mv[:, :3, :3], pos) + Mv[:, :3, 3]; N = np.einsum('vij,vj->vi', Mv[:, :3, :3], nrm)
                names = [self.j['nodes'][j].get('name') for j in sk['joints']]; heads = np.array([W[j][:3, 3] for j in sk['joints']])
            else:
                M = W[node]; P = pos @ M[:3, :3].T + M[:3, 3]; N = nrm @ M[:3, :3].T; J = Wt = names = heads = None
            N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
            out.append(dict(pos=P, nrm=N, uv=uv, idx=idx, joints=J, weights=Wt, names=names, heads=heads, material=p.get('material')))
        return out


def write_glb(path, meshes, images=None, extras=None):
    """meshes: [{name, pos, nrm, uv?, col?, idx, image?: index into images, rough?, double?}], images: [png or jpg file paths]. Plain, uncompressed: for looking at."""
    bin_ = bytearray(); views = []; accs = []; gm = []; nodes = []; mats = []; imgs = []; texs = []
    def view(b, target=None):
        while len(bin_) % 4: bin_.append(0)
        v = {'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(b)}
        if target: v['target'] = target
        bin_.extend(b); views.append(v); return len(views) - 1
    def acc(a, typ, ct, target=None, mm=False):
        a = np.ascontiguousarray(a); d = {'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': typ}
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        accs.append(d); return len(accs) - 1
    for p in images or []:
        b = open(p, 'rb').read(); imgs.append({'bufferView': view(b), 'mimeType': 'image/png' if p.endswith('.png') else 'image/webp' if p.endswith('.webp') else 'image/jpeg'}); texs.append({'source': len(imgs) - 1})
    for m in meshes:
        at = {'POSITION': acc(m['pos'].astype(np.float32), 'VEC3', 5126, 34962, True), 'NORMAL': acc(m['nrm'].astype(np.float32), 'VEC3', 5126, 34962)}
        if m.get('uv') is not None: at['TEXCOORD_0'] = acc(m['uv'].astype(np.float32), 'VEC2', 5126, 34962)
        if m.get('col') is not None: at['COLOR_0'] = acc(m['col'].astype(np.float32), 'VEC3' if m['col'].shape[1] == 3 else 'VEC4', 5126, 34962)
        mat = {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': m.get('rough', 0.8)}, 'doubleSided': bool(m.get('double'))}
        if m.get('image') is not None: mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': m['image']}
        if m.get('normal') is not None: mat['normalTexture'] = {'index': m['normal']}
        if m.get('alpha'): mat['alphaMode'] = 'MASK'; mat['alphaCutoff'] = m['alpha']
        mats.append(mat); gm.append({'name': m['name'], 'primitives': [{'attributes': at, 'indices': acc(m['idx'].astype(np.uint32).reshape(-1), 'SCALAR', 5125, 34963), 'material': len(mats) - 1}]}); nodes.append({'name': m['name'], 'mesh': len(gm) - 1})
    g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': gm, 'materials': mats, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    if imgs: g['images'] = imgs; g['textures'] = texs
    if extras: g['extras'] = extras
    js = json.dumps(g).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    while len(bin_) % 4: bin_.append(0)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_))); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js); f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)
