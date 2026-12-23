# survey.py PLACE : step 4. Map outlines + laser heights -> the raw facts a place is built from (building heights, roof slopes,
# trees with their height and spread). Reads PLACE_ras.npz and the map files, writes PLACE_b.pkl and PLACE_trees.json.
import sys,json,math,numpy as np
from scipy import ndimage as nd
from shapely.geometry import Polygon,MultiPolygon,LineString,Point,box
from shapely.ops import unary_union
from shapely import prepared,STRtree
from skimage.draw import polygon as skpoly
from common import *
pl=sys.argv[1]
WORLD={'pr':(-640,840,-1130,330),'ch':(-560,800,-540,740),'ma':(-860,940,-1120,470),'li':(-396,396,-396,396)}[pl]   # x0,x1,y0,y1 (y north)
r=np.load(f'{pl}_ras.npz'); bx0,bx1,by0,by1,cs=r['b']; dem=r['dem']; dsm=r['dsm']; mult=r['mult']; H,W=dsm.shape
def rc(x,y): return (by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs
def ground(x,y):
    return nd.map_coordinates(dem,[(by1-np.asarray(y))/1.0-0.5,(np.asarray(x)-bx0)/1.0-0.5],order=1,mode='nearest')
def mask(g,shape=(H,W)):
    m=np.zeros(shape,bool)
    for p in getattr(g,'geoms',[g]):
        if p.is_empty or p.geom_type!='Polygon': continue
        a=np.array(p.exterior.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,shape); m[rr,cc]=True
        for h in p.interiors:
            a=np.array(h.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,shape); m[rr,cc]=False
    return m
Wb=box(WORLD[0],WORLD[2],WORLD[1],WORLD[3])
B=[]
for q in load(pl,'building'):
    if q.get('is_underground'): continue
    for g in getattr(q['g'],'geoms',[q['g']]):
        if g.geom_type!='Polygon' or not Wb.contains(g.centroid) or g.area<14: continue
        g=g.buffer(0).simplify(0.22)
        if g.geom_type!='Polygon' or g.is_empty: continue
        B.append(dict(n=nm(q),g=g,oh=q['height'],nf=q['num_floors'],cls=q['class']))
# drop outlines mostly covered by another (duplicates from two sources)
B.sort(key=lambda b:-b['g'].area); keep=[]
for b in B:
    if any(k['g'].intersects(b['g']) and k['g'].intersection(b['g']).area>0.6*b['g'].area for k in keep): continue
    keep.append(b)
B=keep; print('buildings',len(B))
allB=unary_union([b['g'].buffer(0.05) for b in B]); bm=mask(allB)
d0=np.where(np.isnan(dsm),np.nan,dsm)
# fill dsm gaps by nearest
idx=nd.distance_transform_edt(np.isnan(d0),return_distances=False,return_indices=True); D=d0[tuple(idx)]
out=[]
for k,b in enumerate(B):
    g=b['g']; x0,y0,x1,y1=g.bounds
    i0,i1=int((by1-y1)/cs)-2,int((by1-y0)/cs)+3; j0,j1=int((x0-bx0)/cs)-2,int((x1-bx0)/cs)+3
    i0=max(i0,0);j0=max(j0,0)
    sub=D[i0:i1,j0:j1]; from shapely.affinity import translate
    m=np.zeros(sub.shape,bool)
    a=np.array(g.exterior.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i-i0,j-j0,sub.shape); m[rr,cc]=True
    for h in g.interiors:
        a=np.array(h.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i-i0,j-j0,sub.shape); m[rr,cc]=False
    dist=nd.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]*cs
    core=m&(dist>0.9)
    if core.sum()<12: core=m
    a=np.array(g.exterior.coords); gz=ground(a[:,0],a[:,1])
    b['g0'],b['g1']=float(gz.min()),float(gz.max())
    # dsm is height above the local (interpolated) ground: turn into absolute
    ii,jj=np.nonzero(core); X=bx0+(jj+j0+.5)*cs; Y=by1-(ii+i0+.5)*cs
    z=sub[core]+ground(X,Y); dd=dist[core]
    mm=mult[i0:i1,j0:j1][core]
    ok=np.ones(len(z),bool)
    med=np.median(z)-b['g0']
    if med<2.2: b['new']=True; b['h']=None
    else:
        b['new']=False
        e=(dd<2.2); ev=np.percentile(z[e],35) if e.sum()>8 else np.percentile(z,20)
        b['med']=med; b['eave']=float(ev-b['g0']); b['p95']=float(np.percentile(z,94)-b['g0']); b['max']=float(np.percentile(z,99.7)-b['g0'])
        # how the height grows with distance from the edge (robust): flat or pitched?
        inr=dd.max(); b['inr']=float(inr)
        lim=min(inr,9); s=(dd>0.8)&(dd<lim)
        bins=np.arange(0.8,lim,0.6); mb=[np.median(z[(dd>=u)&(dd<u+0.6)]) for u in bins if ((dd>=u)&(dd<u+0.6)).sum()>6]
        b['slope']=float(np.polyfit(np.arange(len(mb))*0.6,mb,1)[0]) if len(mb)>3 else 0.0
        b['rough']=float(np.std(z-nd.median_filter(z,5)))
        b['flat']=float(np.mean(np.abs(z-np.median(z))<0.7))
    b['z']=(i0,j0,sub,m,dist)
    out.append(b)
json.dump([dict(n=b['n'],a=round(b['g'].area),new=b['new'],oh=b['oh'],nf=b['nf'],**{k:round(b[k],2) for k in('med','eave','p95','max','inr','slope','flat') if k in b}) for b in out if b['n'] or b['g'].area>500],open(f'{pl}_dbg.json','w'),default=float)
import pickle; pickle.dump(dict(B=[{k:v for k,v in b.items() if k!='z'} for b in out],world=WORLD),open(f'{pl}_b.pkl','wb'))
# ---- trees: canopy height outside buildings, many returns, split by local maxima
chm=np.where(bm,0,np.clip(D,0,45)); near=nd.binary_dilation(bm,iterations=2)
mm=nd.gaussian_filter((mult>0.3).astype(float),2.5)
sm=nd.gaussian_filter(chm,1.4); veg=(sm>3.2)&(mm>0.16)&~bm
mx=np.zeros_like(sm,bool)
for lo,hi,rad in [(3.2,7,2.0),(7,12,2.9),(12,18,3.7),(18,26,4.6),(26,60,5.4)]:
    w=int(rad/cs); fp=np.hypot(*np.mgrid[-w:w+1,-w:w+1])<=w
    f=nd.maximum_filter(sm,footprint=fp); mx|=(sm>=f-1e-6)&(sm>lo)&(sm<=hi)&veg
lab,n=nd.label(mx); c=np.array(nd.center_of_mass(mx,lab,range(1,n+1))); print('tree tops',n)
from skimage.segmentation import watershed
ws=watershed(-sm,lab,mask=veg); ar=np.bincount(ws.ravel(),minlength=n+1)[1:]*cs*cs
T=[]
for t,(i,j) in enumerate(c):
    x=bx0+(j+.5)*cs; y=by1-(i+.5)*cs
    if not(WORLD[0]<x<WORLD[1] and WORLD[2]<y<WORLD[3]): continue
    h=float(chm[max(0,int(i)-1):int(i)+2,max(0,int(j)-1):int(j)+2].max()); rad=math.sqrt(ar[t]/math.pi)
    if ar[t]<5: continue
    T.append((round(x,1),round(y,1),round(h,1),round(min(rad,8.5),1)))
print('trees',len(T),np.percentile([t[2] for t in T],[10,50,90]),np.percentile([t[3] for t in T],[10,50,90]))
json.dump(T,open(f'{pl}_trees.json','w'))
