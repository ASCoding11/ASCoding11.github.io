from common import *
import collections, time
from shapely import STRtree
t=time.time()
VEH={'1','2','3','9','10','13','8'}
def cls(a):
    f,g=a['from_level_code'],a['to_level_code']; n=a['full_street_name'] or ''
    if f=='13' and g=='13': return 'g'
    if ('ROOSEVELT DR' in n or 'TRANSVERSE' in n or 'FDR DR' in n) and not({f,g}-{'13','9','4'}): return 'g'
    try: f,g=int(f or 13),int(g or 13)
    except: return 'g'
    if min(f,g)<13: return 'u'
    return 'd'
if __name__=='__main__':
    ct=[(l,a) for l,a in pickle.load(open('center.w.pkl','rb')) if a['rw_type'] in VEH and l[:,0].max()>-2150 and l[:,0].min()<4750 and l[:,1].max()>-5950 and l[:,1].min()<7150]
    L=[sg.LineString(l) for l,a in ct]; C=[cls(a) for l,a in ct]; print(len(ct),collections.Counter(C))
    rb=[r for r in pickle.load(open('roadbed.w.pkl','rb')) if r[0].bounds[2]>-2150 and r[0].bounds[0]<4750 and r[0].bounds[3]>-5950 and r[0].bounds[1]<7150]
    P=[r[0] for r in rb]; T=STRtree(L); a,b=T.query(P,predicate='intersects'); ln=shapely.length(shapely.intersection(np.array(P,object)[a],np.array(L,object)[b]))
    S=np.zeros((len(P),3)); 
    for i,j,l in zip(a,b,ln): S[i,'gdu'.index(C[j])]+=l
    n=S.sum(1); mix=[(i,S[i].round(),round(P[i].area),round(P[i].centroid.x),round(P[i].centroid.y)) for i in range(len(P)) if (S[i]>25).sum()>1]
    print(len(P),'no line',(n==0).sum(),'mixed',len(mix)); 
    for m in sorted(mix,key=lambda q:-q[2])[:40]: print(m)
    dom=[ 'gdu'[int(np.argmax(s))] if s.sum()>0 else '?' for s in S]; pickle.dump([(P[i],rb[i][2],dom[i],S[i]) for i in range(len(P))],open('rb.lev.pkl','wb'),protocol=5); print(collections.Counter(dom),'%.0fs'%(time.time()-t))
