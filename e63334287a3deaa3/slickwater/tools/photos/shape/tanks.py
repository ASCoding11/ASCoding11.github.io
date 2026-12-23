# 1. the water tanks on the roofs: round, 3 to 6.5 m wide, a pointed lid, standing free above the roof -> lidar/tanks.npy (x, z, the roof there, its top, radius, slope of the lid, how well it fits, how round)
#    Finds nearly all of those that stand free; about half where they stand behind walls of their own (the Garment District)
import os, sys; WORK = os.environ.get('WORK', '/tmp/scan') + '/'; CITY = os.environ.get('CITY', '/tmp/nyc') + '/'; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
import numpy as np,math,json; from numba import njit; from scipy.ndimage import maximum_filter,minimum_filter,grey_opening,label,find_objects
D=WORK+'lidar/'; R=.5; X0,X1,Z0,Z1=-1500,2900,-1300,7200; W,H=int((X1-X0)/R),int((Z1-Z0)/R)
KG=np.fromfile(WORK+'gcache/ground.bin',np.uint8).reshape(12544,6656)
yy,xx=np.mgrid[-9:10,-9:10]; DISK=(xx*xx+yy*yy)<=49   # 3.5 m
def run(j0,j1):
    top=np.asarray(np.load(D+'top.npy',mmap_mode='r')[j0:j1]).astype(np.float32)/50; n=np.asarray(np.load(D+'n.npy',mmap_mode='r')[j0:j1]); low=np.asarray(np.load(D+'low.npy',mmap_mode='r')[j0:j1]).astype(np.float32)/50; t=np.where(n>0,top,0)
    # holes of a cell or two take the lowest neighbour
    t=np.where(n>0,t,np.minimum(maximum_filter(t,3),200)); base=grey_opening(t,footprint=DISK); r=t-base; L,k=label((r>3.2)&(t>14)); out=[]
    for i,s in enumerate(find_objects(L),1):
        if s is None: continue
        h,w=s[0].stop-s[0].start,s[1].stop-s[1].start
        if not(4<=h<=16 and 4<=w<=16): continue
        m=L[s]==i; a=m.sum()*R*R
        if not 5<=a<=42: continue
        j,q=np.nonzero(m); v=t[s][m]; cz,cx=j.mean(),q.mean(); hi=v.max()
        # the lid: the cells within 1.6 m of the highest level
        k2=v>np.percentile(v,55)-1.8; jj,qq,vv=j[k2],q[k2],v[k2]
        if len(vv)<14: continue
        cz,cx=jj.mean(),qq.mean(); rr=np.hypot(jj-cz,qq-cx)*R; rad=math.sqrt(len(vv)*R*R/math.pi); o=rr<rad*1.02
        if o.sum()<12: continue
        A=np.stack([np.ones(o.sum()),-rr[o]],1); c,res,_,_=np.linalg.lstsq(A,vv[o],rcond=None); e=vv[o]-A@c; sst=((vv[o]-vv[o].mean())**2).sum(); r2=1-(e**2).sum()/max(sst,1e-6); round_=np.mean(rr<rad*1.12); z=(j0+s[0].start+cz+.5)*R+Z0; x=(s[1].start+cx+.5)*R+X0; b=np.median(base[s][m]); lo=np.where(n[s][m]>0,low[s][m],99).min()
        out.append([x,z,b,hi,rad,c[1],r2,round_,lo-b,a])
    return out
if __name__=='__main__':
    A=[]; B=2000; pad=20
    for j in range(0,H,B):
        q=run(max(0,j-pad),min(H,j+B+pad)); z0,z1=Z0+j*R,Z0+(j+B)*R; A+=[p for p in q if z0<=p[1]<z1]
    A=np.array(A); print(len(A),'blobs'); m=(A[:,4]>1.4)&(A[:,4]<3.5)&(A[:,5]>.18)&(A[:,5]<1.3)&(A[:,6]>.45)&(A[:,7]>.86); print(m.sum(),'tanks'); np.save(D+'blobs.npy',A); np.save(D+'tanks.npy',A[m]); print('radius',np.percentile(A[m,4],[5,50,95]).round(2),'top above roof',np.percentile(A[m,3]-A[m,2],[5,50,95]).round(1),'lid slope',np.percentile(A[m,5],[5,50,95]).round(2),'roof height',np.percentile(A[m,2],[5,50,95]).round(0))
