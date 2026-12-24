# rasters.py PLACE x0 x1 y0 y1 : step 3. PLACE_lidar.npz -> PLACE_ras.npz: bare ground in 1 m cells, and the height of whatever
# stands on it in 0.5 m cells (row 0 is north). The box is in metres from the place's centre. Add the word water at the end where the
# survey marks open water (kind 9), so that a shore meets the sea at the right height.
import numpy as np,sys
from scipy import ndimage as nd
name,x0,x1,y0,y1=sys.argv[1],*[float(v) for v in sys.argv[2:6]]
d=np.load(f'{name}_lidar.npz'); p=d['p']; c=d['c']; rn=d['rn']; nr=d['nr']; I=d['i']
cs=0.5; W=int((x1-x0)/cs); H=int((y1-y0)/cs)
def cell(P): return ((y1-P[:,1])/cs).astype(int).clip(0,H-1),((P[:,0]-x0)/cs).astype(int).clip(0,W-1)
g=p[(c==2)|((c==9)&('water' in sys.argv[6:]))]; g=g[(g[:,2]>-20)&(g[:,2]<400)]
# ground: mean per 1 m cell then fill
W2,H2=W//2,H//2; gi=((y1-g[:,1])/1).astype(int).clip(0,H2-1); gj=((g[:,0]-x0)/1).astype(int).clip(0,W2-1)
s=np.bincount(gi*W2+gj,g[:,2],W2*H2).reshape(H2,W2); n=np.bincount(gi*W2+gj,minlength=W2*H2).reshape(H2,W2)
z=np.where(n>0,s/np.maximum(n,1),0.0)
def fill(z,w,sig):
    out=np.zeros_like(z); done=np.zeros(z.shape,bool)
    for sg in sig:
        a=nd.gaussian_filter(z*w,sg); b=nd.gaussian_filter(w,sg); ok=(b>1e-3)&~done; out[ok]=a[ok]/b[ok]; done|=ok
    return out
w=(n>0).astype(float); dem=fill(z,w,[0.7,2,5,12,30,80])
m=(np.abs(p[:,2])<400)&(c!=7); q=p[m]; i,j=cell(q)
zz=nd.zoom(dem,2,order=1)[:H,:W]
h=q[:,2]-zz[i,j]
ok=(h<90)&(h>-3)
i,j,h,q=i[ok],j[ok],h[ok],q[ok]; rn=rn[m][ok]; nr=nr[m][ok]; I=I[m][ok]
dsm=np.full((H,W),np.nan,np.float32); o=np.argsort(h); dsm[i[o],j[o]]=h[o]
lo=np.full((H,W),np.nan,np.float32); lo[i[o[::-1]],j[o[::-1]]]=h[o[::-1]]
mult=np.bincount(i*W+j,(nr>1).astype(float),W*H).reshape(H,W)/np.maximum(1,np.bincount(i*W+j,minlength=W*H).reshape(H,W))
# some surveys sort the points into kinds (5 is tall plants) instead of keeping every return: then that says where the leaves are
if (c==5).mean()>0.05: mult=np.bincount(i*W+j,(c[m][ok]==5).astype(float),W*H).reshape(H,W)/np.maximum(1,np.bincount(i*W+j,minlength=W*H).reshape(H,W))
inten=np.bincount(i*W+j,I.astype(float),W*H).reshape(H,W)/np.maximum(1,np.bincount(i*W+j,minlength=W*H).reshape(H,W))
np.savez(f'{name}_ras.npz',dem=dem.astype(np.float32),dsm=dsm,lo=lo,mult=mult.astype(np.float32),inten=inten.astype(np.float32),b=np.array([x0,x1,y0,y1,cs]))
print(dem.min(),dem.max(),np.isnan(dsm).mean(),np.nanpercentile(dsm,[50,90,99,99.9]))
