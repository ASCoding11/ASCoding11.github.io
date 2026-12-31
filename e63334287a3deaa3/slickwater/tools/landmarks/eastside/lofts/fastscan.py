# scan.points with every piece of the scan read once a process
import sys; sys.path[:0]=['tools/photos']; sys.dont_write_bytecode=True
import scan, functools, numpy as np
@functools.lru_cache(48)
def piece(f):
    import laspy; l=laspy.read(f); x,z=scan.game(np.asarray(l.x),np.asarray(l.y)); c=np.asarray(l.classification); m=(c!=7)&(c!=18); return np.stack([x[m],np.asarray(l.z)[m],z[m],c[m],np.asarray(l.number_of_returns)[m]],1)
@functools.lru_cache(4096)
def nodes(*a): return scan.nodes(*a)
def points(x0,z0,x1,z1):
    P=[]
    for k in scan.nodes(x0-25,z0-25,x1+25,z1+25):
        a=piece(scan.fetch('ept-data/'+k+'.laz')); m=(a[:,0]>x0-25)&(a[:,0]<x1+25)&(a[:,2]>z0-25)&(a[:,2]<z1+25); P.append(a[m])
    P=np.concatenate(P); g=P[P[:,3]==2]; P[:,1]-=np.median(g[:,1]) if len(g) else np.percentile(P[:,1],1); return P[(P[:,0]>x0)&(P[:,0]<x1)&(P[:,2]>z0)&(P[:,2]<z1)]
scan.points=points
