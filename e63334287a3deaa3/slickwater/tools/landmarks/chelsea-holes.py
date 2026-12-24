#!/usr/bin/env python3
"""
Which buildings does the game not have at all? Lays the laser scan of New York of 2017 (tools/photos/scan.py; public domain) over the game: something flat and high in the scan, where neither
one of the City's houses (assets/city) nor a landmark stands. The City's 3D file simply lacks some: the cinema on 23rd Street, a church on 25th.

  OUT=heights Q=low node tests/play.js tools/landmarks/heights.js                          (once: what stands in the game now -> heights.bin)
  python3 -B tools/landmarks/chelsea-holes.py <heights.bin> <folder for the cells> <x0> <z0> <x1> <z1>      a line each: middle x, z, m2, height, [box]

The scan is of 2017, so a line may as well be a house pulled down since: look at the newest photo first (tools/photos/air.py above <x> <z> 30 out.jpg). Heights over 200 m on the water, long thin
things 5 to 9 m up (the High Line, piers, bridges) are no houses. The other way round, what was built since 2017, comes from the City's tax lots (year built, floors) against the same heights.bin.
Needs numpy, scipy, shapely, pillow, laspy, lazrs. About 10 seconds and 1.3 MB a cell of 256 m; $DEEP (8) says how fine the scan is read.
"""
import gzip,os,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.join(HERE,'..','photos'),HERE]; import scan,tile,laspy
from PIL import Image,ImageDraw
from scipy import ndimage as nd
HEIGHTS,CELLS=sys.argv[1:3]; BX=list(map(float,sys.argv[3:7])); DEEP=int(os.environ.get('DEEP','8'))
def chunk(x0,z0,S=256):
    f=os.path.join(CELLS,'%d_%d.npy'%(x0,z0))
    if os.path.exists(f): return np.load(f)
    K=[k for k in scan.nodes(x0-30,z0-30,x0+S+30,z0+S+30) if int(k.split('-')[0])<=DEEP]
    with ThreadPoolExecutor(10) as ex: F=list(ex.map(lambda k: scan.fetch('ept-data/'+k+'.laz'),K))
    P=[]
    for g in F:
        l=laspy.read(g); x,z=scan.game(np.asarray(l.x),np.asarray(l.y)); m=(x>x0)&(x<x0+S)&(z>z0)&(z<z0+S); c=np.asarray(l.classification); m&=(c!=7)&(c!=18); P.append(np.stack([x[m],np.asarray(l.z)[m],z[m],c[m],np.asarray(l.number_of_returns)[m]],1))
    P=np.concatenate(P); n=S; out=np.zeros((3,n,n),np.float32)
    if len(P)>500:
        i=(P[:,0]-x0).astype(int).clip(0,n-1); j=(P[:,2]-z0).astype(int).clip(0,n-1); g=P[:,3]==2
        G=np.full((n//32,n//32),np.nan)
        for a in range(n//32):
            for b in range(n//32):
                q=P[g&(j//32==a)&(i//32==b),1]
                if len(q)>20: G[a,b]=np.median(q)
        if np.isnan(G).all(): G[:]=np.percentile(P[:,1],2)
        else: ix=nd.distance_transform_edt(np.isnan(G),return_distances=False,return_indices=True); G=G[tuple(ix)]
        gr=np.kron(nd.gaussian_filter(G,1),np.ones((32,32))); k=j*n+i; h=P[:,1]-gr[j,i]; o=np.argsort(h); top=np.full(n*n,np.nan); top[k[o]]=h[o]
        cnt=np.bincount(k,minlength=n*n); mul=np.bincount(k,weights=P[:,4]>1,minlength=n*n); e=np.isnan(top.reshape(n,n)); ix=nd.distance_transform_edt(e,return_distances=False,return_indices=True)
        out[0]=top.reshape(n,n)[tuple(ix)]; out[1]=(mul/np.maximum(cnt,1)).reshape(n,n); out[2]=cnt.reshape(n,n)
    os.makedirs(CELLS,exist_ok=True); np.save(f,out); return out


X0,Z0,W,H=-1500,-1300,4400,8500
raw=np.frombuffer(gzip.open(HEIGHTS).read(),np.uint16)[:W*H].reshape(H,W)/50.
have=Image.new('L',(W,H)); d=ImageDraw.Draw(have)
B=tile.bld(600,2700,5200)
for q in B:
    for y,p in q[4]:
        if len(p)>2 and y>2: d.polygon([(float(a)-X0,float(b)-Z0) for a,b in np.asarray(p)],fill=1)
have=(np.asarray(have)>0)|(raw>2.2); have=nd.binary_dilation(have,iterations=1)
T=np.zeros((H,W),np.float32); M=np.ones((H,W),np.float32); S=np.zeros((H,W),bool)
for a,b in [(i*256,j*256) for j in range(int(BX[1]//256),int(-(-BX[3]//256))) for i in range(int(BX[0]//256),int(-(-BX[2]//256)))]:
    c=chunk(a,b); j,i=b-Z0,a-X0; ys=slice(max(j,0),min(j+256,H)); xs=slice(max(i,0),min(i+256,W))
    if ys.stop<=ys.start or xs.stop<=xs.start: continue
    t=lambda q:q[ys.start-j:ys.stop-j,xs.start-i:xs.stop-i]; T[ys,xs]=t(c[0]); M[ys,xs]=t(c[1]); S[ys,xs]=True
lo=nd.median_filter(T,3); rough=np.abs(T-lo); calm=nd.uniform_filter((rough<.35).astype(np.float32),5)>.55; few=nd.uniform_filter(M,5)<.3
m=(lo>3.5)&calm&few&~have; m=nd.binary_opening(m,iterations=2); L,n=nd.label(m); out=[]
for k,s in enumerate(nd.find_objects(L),1):
    q=L[s]==k; a=int(q.sum())
    if a<45: continue
    j,i=np.nonzero(q); h=float(np.median(lo[s][q])); out.append((round(a*h),round(X0+s[1].start+i.mean(),1),round(Z0+s[0].start+j.mean(),1),a,round(h,1),[X0+s[1].start,Z0+s[0].start,X0+s[1].stop,Z0+s[0].stop]))
out.sort(reverse=True); print('scanned km2 %.2f'%(S.sum()/1e6),len(out),'patches')
for o in out:
    if BX[0]<o[1]<BX[2] and BX[1]<o[2]<BX[3]: print(*o[1:])
