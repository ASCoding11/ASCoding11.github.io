import os
# storeys of the low avenue houses, from the laser scan of 2017
import sys,pickle,json,math
G=os.getcwd()+'/'; S=os.environ['WORK']+'/'
sys.path[:0]=[G+'tools/photos',G+'tools/landmarks']; sys.dont_write_bytecode=True
import numpy as np, scan, tile
from concurrent.futures import ProcessPoolExecutor
db=pickle.load(open(S+'n/db.pkl','rb')); 
AV={'1 Av':1,'2 Av':2,'3 Av':3}
def one(r):
    try:
        d,c,W,Y,roofs,bi,bh,k=tile.bld(r['x'],r['z'])[0]
        if d>3: return None
        t=tile.load(k[0],k[1]); at=int(t['bC'][:k[2],0].sum()); f=t['wF'].reshape(-1)[at:at+len(W)]
        X=np.r_[W[:,0],W[:,2]];Z=np.r_[W[:,1],W[:,3]]; P=scan.points(X.min()-6,Z.min()-6,X.max()+6,Z.max()+6)
        s=[w for w,q in zip(W,f) if (q&3) in (1,2)] or list(W); n,L=scan.profile(P,s)
        inn=P[(P[:,0]>X.min()+2)&(P[:,0]<X.max()-2)&(P[:,2]>Z.min()+2)&(P[:,2]<Z.max()-2)&(P[:,1]>2.5)]
        roof=float(np.median(inn[:,1])) if len(inn)>50 else 0
        q=scan.storeys(n,float(bh[0])); 
        return dict(x=float(c[0]),z=float(c[1]),mat=r['mat'],h=float(bh[0]),roof=roof,g=bi[5]/10,s=bi[4]/50+2,n=int(bi[6]),form=int(bi[0]),L=float(L),fl=q[4] if q else [],best=[float(v) for v in q[:4]] if q else None,k=list(map(int,k)),prof=n[:900].astype(int).tolist())
    except Exception as e: return dict(err=repr(e),x=r['x'],z=r['z'])
if __name__=='__main__':
    R=[dict(x=r['x'],z=r['z'],mat=r['mat']) for r in db if not r['by'] and r['E'] and r['H']>=6]
    with ProcessPoolExecutor(3) as ex: O=list(ex.map(one,R,chunksize=4))
    json.dump(O,open(S+'n/floors.json','w')); print(len(R),sum(1 for o in O if o and 'err' in o),'errors',sum(1 for o in O if o is None),'none',[o['err'] for o in O if o and 'err' in o][:3])
