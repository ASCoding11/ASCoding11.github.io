# flat strips across a line: python ramphgt.py <name> <step> x,z x,z ...   (offsets: metres to the right of the line's direction; heights over the sea)
import sys, math, numpy as np
sys.path.insert(0,'/tmp/claude-0/s/401782281153/scratchpad/dbg'); args=sys.argv[1:]; sys.argv=sys.argv[:1]
from fdrscan import raw
S='/tmp/claude-0/s/401782281153/scratchpad/'
name,step=args[0],float(args[1]); C=np.array([[float(v) for v in a.split(',')] for a in args[2:]]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))]; t=np.arange(0,s[-1],step); X=np.c_[np.interp(t,s,C[:,0]),np.interp(t,s,C[:,1])]
T=np.gradient(X,axis=0); k=np.array([1,2,3,2,1.])/9; T=np.c_[np.convolve(np.pad(T[:,0],2,mode='edge'),k,'valid'),np.convolve(np.pad(T[:,1],2,mode='edge'),k,'valid')]; T/=np.hypot(*T.T)[:,None]; W=18; rows=[]
for i in range(0,len(t),16):
    c=X[i:i+16]; x0,z0=c.min(0)-W-3; x1,z1=c.max(0)+W+3; P=raw(x0,z0,x1,z1)
    for j in range(i,min(i+16,len(t))):
        d=P[:,[0,2]]-X[j]; u=d@T[j]; v=d@np.array([-T[j,1],T[j,0]]); m=(abs(u)<=min(2.0,step/2))&(abs(v)<W); q=np.c_[v[m],P[m,1]]; w=.5; I=np.floor((q[:,0]+W)/w).astype(int); n=int(2*W/w); H=np.full(n,np.nan)
        for b in range(n):
            z=q[I==b,1]
            if len(z)>=2: H[b]=np.percentile(z,60)
        off=(np.arange(n)+.5)*w-W; runs=[]; b=0
        while b<n:
            if np.isnan(H[b]): b+=1; continue
            e=b
            while e+1<n and not np.isnan(H[e+1]) and abs(H[e+1]-H[e])<.3: e+=1
            if (e-b+1)*w>=2: runs.append((off[b]-w/2,off[e]+w/2,float(np.median(H[b:e+1]))))
            b=e+1
        rows.append((t[j],X[j,0],X[j,1],runs)); print('%5d (%.0f,%.0f) '%(t[j],X[j,0],X[j,1])+'  '.join('[%.1f..%.1f %.1f]'%r for r in runs),flush=True)
