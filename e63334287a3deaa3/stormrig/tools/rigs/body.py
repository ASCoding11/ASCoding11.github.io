"""Kit's bind pose and base body, which the rigs are measured on. Reads the raw files tools/people writes."""
import json, os
import numpy as np
RAW = os.environ.get('PEOPLE_RAW', 'people/raw')
def load(kind='under'):
    r = json.load(open(f'{RAW}/{kind}/raw.json')); b = open(f'{RAW}/{kind}/raw.bin', 'rb').read(); m = r['meshes'][0]; n = m['n']; a = m['at']
    f = lambda k, w, t='f4': np.frombuffer(b, t, n * w, a[k]).reshape(-1, w)
    return dict(pos=f('pos', 3).astype(float), nrm=f('nrm', 3).astype(float), jnt=f('jnt', 4, 'u4'), wgt=f('wgt', 4), idx=np.frombuffer(b, 'u4', m['tris'] * 3, a['idx']).reshape(-1, 3).astype(int), names=[j['name'] for j in r['joints']], joints={j['name']: np.linalg.inv(np.array(j['ibm']).reshape(4, 4).T) for j in r['joints']})
J = {k: M[:3, 3] for k, M in load()['joints'].items()}
