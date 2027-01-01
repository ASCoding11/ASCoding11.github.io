"""What fetch.sh brought, in the game's metres:  python3 -B -I tools/parks/load.py <that folder>   writes osm.pkl there: P points (x, z, tags, id), W ways (outline, tags, id), R relations (outer rings, inner rings, tags, id)"""
import json, os, pickle, sys, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city'))
from common import wll
D = os.path.join(sys.argv[1], '')
def load():
    N=[e for e in json.load(open(D+'nodes.json'))['elements']]
    lon=np.array([e['lon'] for e in N]);lat=np.array([e['lat'] for e in N]);x,z=wll(lon,lat)
    P=[(float(a),float(b),e.get('tags',{}),e['id']) for a,b,e in zip(x,z,N)]
    W=[];seen=set()
    for f in ('ways','paths'):
        for e in json.load(open(D+f+'.json'))['elements']:
            if e['id'] in seen or 'geometry' not in e: continue
            seen.add(e['id']); g=e['geometry']; x,z=wll([p['lon'] for p in g],[p['lat'] for p in g]); W.append((np.column_stack([x,z]),e.get('tags',{}),e['id']))
    R=[]
    for e in json.load(open(D+'rels.json'))['elements']:
        o=[];i=[]
        for m in e['members']:
            if m.get('geometry'):
                g=[p for p in m['geometry'] if p]
                if len(g)<2: continue
                x,z=wll([p['lon'] for p in g],[p['lat'] for p in g]);(i if m['role']=='inner' else o).append(np.column_stack([x,z]))
        R.append((o,i,e.get('tags',{}),e['id']))
    return P,W,R
if __name__ == '__main__': pickle.dump(load(), open(D + 'osm.pkl', 'wb'))
