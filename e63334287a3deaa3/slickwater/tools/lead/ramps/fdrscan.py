# the raised FDR in the scan: points by metres along the middle line between our two roadways, metres to its right (seen going north/uptown), height over the sea
import sys, os, math, numpy as np
sys.path.insert(0,'tools/photos'); sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg'); sys.argv=sys.argv[:1]+sys.argv[1:]
import scan, runpy
from concurrent.futures import ThreadPoolExecutor
S='/tmp/claude-0/s/401782281153/scratchpad/'
src=open(S+'dbg/fdr.py').read().split('for a,b in ((4,5)')[0]; g={}; exec(compile(src.replace('print(','(lambda *a,**k:None)('),'fdr','exec'),g); W=g['W']; dens=g['dens']
def raw(x0,z0,x1,z1):
    import laspy
    K=scan.nodes(x0,z0,x1,z1)
    with ThreadPoolExecutor(12) as ex: F=list(ex.map(lambda k: scan.fetch('ept-data/'+k+'.laz'),K))
    P=[]
    for f in F:
        l=laspy.read(f); x,z=scan.game(np.asarray(l.x),np.asarray(l.y)); m=(x>x0)&(x<x1)&(z>z0)&(z<z1); c=np.asarray(l.classification); m&=(c!=7)&(c!=18)
        P.append(np.stack([x[m],np.asarray(l.z)[m],z[m]],1))
    return np.concatenate(P) if P else np.zeros((0,3))
def axis(a,b,step=4):
    A,_=dens(W[a][1],1); B,_=dens(W[b][1],1); M=[]
    for p in A[::2]:
        j=np.hypot(B[:,0]-p[0],B[:,1]-p[1]).argmin(); d=math.hypot(B[j,0]-p[0],B[j,1]-p[1])
        if d<22: M.append([(p[0]+B[j,0])/2,(p[1]+B[j,1])/2])
    M=np.array(M); k=np.ones(21)/21; pad=np.vstack([np.repeat(M[:1],10,0),M,np.repeat(M[-1:],10,0)]); M=np.c_[np.convolve(pad[:,0],k,'valid'),np.convolve(pad[:,1],k,'valid')]
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(M,axis=0).T))]; t=np.arange(0,s[-1],step); X=np.c_[np.interp(t,s,M[:,0]),np.interp(t,s,M[:,1])]; T=np.gradient(X,axis=0); T/=np.hypot(*T.T)[:,None]; return t,X,T
if __name__=='__main__':
    n=sys.argv[1]; a,b={'s':(4,5),'m':(6,7),'n':(8,9)}[n]; t,X,T=axis(a,b); np.save(S+'fdr_axis_%s.npy'%n,np.c_[t,X,T]); out=[]
    for i in range(0,len(t),15):
        c=X[i:i+15]; x0,z0=c.min(0)-34; x1,z1=c.max(0)+34; P=raw(x0,z0,x1,z1)
        if not len(P): continue
        s=np.full(len(P),np.nan); o=np.zeros(len(P))
        for j in range(i,min(i+15,len(t))):
            d=P[:,[0,2]]-X[j]; u=d@T[j]; v=d@np.array([-T[j,1],T[j,0]]); m=(abs(u)<=2.02)&(abs(v)<32)&np.isnan(s); s[m]=t[j]+u[m]; o[m]=v[m]
        m=~np.isnan(s); out.append(np.stack([s[m],o[m],P[m,1]],1).astype(np.float32)); print(i,len(P),m.sum(),flush=True)
    np.save(S+'fdr_%s.npy'%n,np.concatenate(out)); print('done',n,len(t))
