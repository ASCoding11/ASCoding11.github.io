# along each bridge: how high its road and its cables are in the scan, against the game's
import sys, json, pickle, os; sys.path.insert(0,'tools/photos'); import scan, numpy as np
S='/tmp/claude-0/s/401782281153/scratchpad/'; B=json.load(open(S+'bridges.json')); n=sys.argv[1]; b=B[n]; A=np.array(b['a']); s0,s1=float(sys.argv[2]),float(sys.argv[3]); step=int(sys.argv[4]) if len(sys.argv)>4 else 5
f=S+'bridge_%s.npy'%n
def raw(x0,z0,x1,z1):   # heights over the sea (NAVD88), not over the ground there
    import laspy
    from concurrent.futures import ThreadPoolExecutor
    K=scan.nodes(x0,z0,x1,z1)
    with ThreadPoolExecutor(12) as ex: F=list(ex.map(lambda k: scan.fetch('ept-data/'+k+'.laz'),K))
    P=[]
    for g in F:
        l=laspy.read(g); x,z=scan.game(np.asarray(l.x),np.asarray(l.y)); m=(x>x0)&(x<x1)&(z>z0)&(z<z1); c=np.asarray(l.classification); m&=(c!=7)&(c!=18)
        P.append(np.stack([x[m],np.asarray(l.z)[m],z[m]],1))
    return np.concatenate(P) if P else np.zeros((0,3))
if not os.path.exists(f):
    out=[]
    for i in range(0,len(A),15):
        k=A[i:i+16]; x0,x1=k[:,1].min()-30,k[:,1].max()+30; z0,z1=k[:,3].min()-30,k[:,3].max()+30
        P=raw(x0,z0,x1,z1)
        if not len(P): continue
        # nearest station
        c=k[:-1] if i+16<len(A) else k; best=np.full(len(P),1e9); s=np.zeros(len(P)); o=np.zeros(len(P))
        for j in range(len(c)):
            t=np.array([np.sin(c[j,4]),np.cos(c[j,4])]); d=P[:,[0,2]]-c[j,[1,3]]; u=d@t; v=d@np.array([-t[1],t[0]]); m=(abs(u)<=2.01)&(abs(v)<27); s[m]=c[j,0]+u[m]; o[m]=v[m]; best[m]=0
        m=best==0; out.append(np.stack([s[m],o[m],P[m,1]],1).astype(np.float32))
    Q=np.concatenate(out); np.save(f,Q)
Q=np.load(f); print(n,'points',len(Q))
import math
for s in np.arange(s0,s1,step):
    q=Q[(Q[:,0]>=s-1.5)&(Q[:,0]<s+1.5)&(Q[:,2]>2)&(Q[:,2]<115)]; i=min(int(round(s/4)),len(A)-1); y=A[i,2]
    if len(q)<20: print('%5d  few'%s); continue
    row='%5d ours %.1f |'%(s,y)
    # flat levels: histogram of heights, 0.4 m bins
    h,e=np.histogram(q[:,2],bins=np.arange(2,115,.5)); top=np.argsort(-h)[:4]; row+=' levels '+' '.join('%.1f(%d)'%(e[t],h[t]) for t in sorted(top) if h[t]>12)
    hi=q[q[:,2]>y+3]; row+=' | highest %.1f'%q[:,2].max()
    w=q[(q[:,2]>y-1.5)&(q[:,2]<y+1.5)]; row+=' | road %.1f, from %.1f to %.1f across'%(np.median(w[:,2]) if len(w) else -1,np.percentile(w[:,1],1) if len(w) else 0,np.percentile(w[:,1],99) if len(w) else 0)
    print(row)
