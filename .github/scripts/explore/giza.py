# giza.py : step 4 for the pyramids of Giza, in place of rasters.py and survey.py. There is no open laser survey of the plateau, so the
# ground is the Copernicus 30 m height model with the pyramids taken out of it, the levels archaeologists give for the pyramids' feet,
# and what was cut into the rock (the pit round the Sphinx, the court round Khafre's pyramid, the boat pits) laid in from table_gi.py.
# The buildings are the map's outlines. Writes the same three files as survey.py: gi_ras.npz, gi_b.pkl, gi_trees.json.
import json,math,pickle,numpy as np
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
from shapely.geometry import Polygon,LineString,Point,box
import shapely
from skimage.draw import polygon as skpoly
from common import *
import table_gi as T
X0,X1,Y0,Y1=T.WORLD; M=24; bx0,bx1,by0,by1=X0-M,X1+M,Y0-M,Y1+M; cs=0.5; Wb=box(X0,Y0,X1,Y1)
W1,H1=bx1-bx0,by1-by0; xs=bx0+np.arange(W1)+.5; ys=by1-np.arange(H1)-.5; gx,gy=np.meshgrid(xs,ys)
cop=np.load('gcop.npy'); q=PLACE['gi']; L=Loc(q['lon'],q['lat'],q.get('up',0))
def cat(x,y): lon,lat=L.back(np.atleast_1d(x),np.atleast_1d(y)); return nd.map_coordinates(cop,[(30-lat)*3600,(lon-31)*3600],order=1)-T.ASL
# ---- open spots of the height model, every 25 m; in the town the lowest thing near by is the street
px,py=np.meshgrid(np.arange(bx0-50,bx1+76,25.0),np.arange(by0-50,by1+76,25.0)); pz=cat(px.ravel(),py.ravel()).reshape(px.shape); low=nd.gaussian_filter(nd.minimum_filter(pz,5),1.2)
town=np.clip((px-410)/50,0,1); pz=pz*(1-town)+np.minimum(low+0.6,pz)*town; keep=np.ones(px.shape,bool)
for x,y,a,b,z,m in T.PYR.values(): keep&=~((np.abs(px-x)<a/2+m)&(np.abs(py-y)<b/2+m))
for a,b,c,d in [(-240,-85,-400,-310),(262,432,-530,-392),(90,152,-676,-612)]: keep&=~((px>a)&(px<b)&(py>c)&(py<d))
Q=[*zip(px[keep],py[keep],pz[keep])]
for x,y,a,b,z,m in T.PYR.values():      # the foot of each pyramid, all round
    for u in (-0.5,-0.25,0,0.25,0.5):
        for v in (-0.5,-0.25,0,0.25,0.5): Q.append((x+u*(a+10),y+v*(b+10),z))
Q+=[(x,y,z) for x,y,z in T.WAY]+[(272,-455,-29.5),(272,-425,-29.2),(273,-400,-28.5),(300,-396,-30.5),(330,-392,-33),(365,-392,-36),(395,-392,-39),(425,-392,-41.5),(330,-478,-33.6),(355,-492,-36),(355,-515,-37.5),(362,-540,-39),(400,-535,-41.6),(440,-530,-41.8),(440,-400,-41.8),(470,-470,-41.6),(470,-540,-41.5),(121,-644,-33.5),(90,-644,-29),(150,-644,-36),(121,-600,-31)]
Q=np.array(Q); f=LinearNDInterpolator(Q[:,:2],Q[:,2]); dem=np.nan_to_num(f(gx,gy),nan=-10.0); dem=nd.gaussian_filter(dem,7)
# ---- the small shape of the ground: humps, hollows and ripples in the sand, none of it where people levelled the rock
def noise(sig,seed): n=nd.gaussian_filter(np.random.default_rng(seed).standard_normal(dem.shape),sig); return n/n.std()
pts=shapely.points(gx,gy); flat=np.ones(dem.shape)
def dist(g): return shapely.distance(pts,g)
for r_,_ in T.LAY: d=dist(Polygon(r_)); flat=np.minimum(flat,np.clip(d/14,0,1))
way=LineString([(x,y) for x,y,_ in T.WAY]); flat=np.minimum(flat,np.clip((dist(way)-5)/10,0,1)); flat*=1-0.8*np.clip((gx-420)/40,0,1)
dem+=flat*(noise(16,1)*0.42+noise(6,2)*0.2+noise(2.4,3)*0.07)
# ---- by hand: the causeway, the levelled courts, the pits
wx,wy,wz=np.array(T.WAY).T; i=(gx>wx[0]-2)&(gx<wx[-1]+2); d=dist(way); z=np.interp(gx,wx,wz); k=np.clip(1-(d-4.6)/7,0,1)*i; dem=dem*(1-k)+z*k
for ring,how in T.LAY:
    m=shapely.contains(Polygon(ring),pts); dem[m]=how(gx[m],gy[m],dem[m]) if callable(how) else how
for x,y,w,l,z in T.PITS:      # shaped like a boat, seen from above
    v=(gy-y)/(l/2); m=(np.abs(v)<1); half=w/2*np.sqrt(np.clip(1-np.abs(v)**2.6,0,1)); dem[m&(np.abs(gx-x)<half+0.4)]=z
def ground(x,y): return nd.map_coordinates(dem,[(by1-np.atleast_1d(y))-0.5,(np.atleast_1d(x)-bx0)-0.5],order=1,mode='nearest')
print('ground: Great Pyramid',ground(0,0),'Khafre',ground(-335,-354),'Menkaure',ground(-573,-741),'Sphinx',ground(325,-433),'town',ground(520,-300),'west',ground(-1000,-525))
# ---- the buildings
B=[]
for x in load('gi','building'):
    if x.get('is_underground'): continue
    for g in getattr(x['g'],'geoms',[x['g']]):
        if g.geom_type!='Polygon' or not Wb.contains(g.centroid) or g.area<6: continue
        g=g.buffer(0).simplify(0.3)
        if g.geom_type=='Polygon' and not g.is_empty: B.append(dict(n='',g=g,oh=None,nf=None,cls=x['class'],sub=x['subtype']))
B.sort(key=lambda b:-b['g'].area); keep=[]
for b in B:
    if not any(k_['g'].intersects(b['g']) and k_['g'].intersection(b['g']).area>0.6*b['g'].area for k_ in keep): keep.append(b)
B=keep
for b in B:
    r=np.array(b['g'].exterior.coords); g_=ground(r[:,0],r[:,1]); b['g0'],b['g1']=float(g_.min()),float(g_.max()); b.update(new=False,flat=1.0,slope=0.0,inr=5.0); b['H']=b['med']=b['eave']=b['p95']=b['max']=float(T.height(b))
pickle.dump(dict(B=B,world=T.WORLD),open('gi_b.pkl','wb')); print('buildings',len(B))
# ---- palms: the ones on the map, its rows of trees, and more in the streets of the town and by the hotels
H,W=int(H1/cs),int(W1/cs); dsm=np.zeros((H,W),np.float32); rng=np.random.default_rng(8); TR=[]
def rc(x,y): return (by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs
def palm(x,y,k=1): h=float(rng.uniform(7,15))*k; TR.append((round(x,1),round(y,1),round(h,1),round(float(rng.uniform(2.6,3.4)),1)))
for x in load('gi','land'):
    if x['class']=='tree' and Wb.contains(x['g']): palm(x['g'].x,x['g'].y)
    if x['class']=='tree_row':
        for s in np.arange(0,x['g'].length,7.5):
            p=x['g'].interpolate(s)
            if Wb.contains(p): palm(p.x,p.y)
solid=shapely.union_all([b['g'].buffer(1.2) for b in B]); shapely.prepare(solid)
for _ in range(1500):
    x,y=rng.uniform(436,556),rng.uniform(-640,326)
    if len(TR)>330 or solid.contains(Point(x,y)) or any(math.hypot(x-a,y-b_)<5 for a,b_,*_ in TR) or nd.gaussian_filter(np.zeros((2,2)),1)[0,0]>1: continue
    if rng.random()<0.34: palm(x,y,0.9)
print('palms',len(TR))
for b in B:
    if T.hand(b) or T.tomb(b): continue
    a=np.array(b['g'].exterior.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,dsm.shape); dsm[rr,cc]=np.maximum(dsm[rr,cc],b['H'])
for t in T.EXTRA(load)['tombs']: a=np.array(t['p']); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,dsm.shape); dsm[rr,cc]=np.maximum(dsm[rr,cc],t['h'])
for x,y,a,b,z,m in T.PYR.values():      # the pyramids' own bulk, for the light the sky lets in beside them
    u=np.maximum(np.abs(bx0+(np.arange(W)+.5)*cs-x)/(a/2),0)[None,:]; v=np.maximum(np.abs(by1-(np.arange(H)+.5)*cs-y)/(b/2),0)[:,None]; dsm=np.maximum(dsm,np.where((u<1)&(v<1),(1-np.maximum(u,v))*a*0.62,0).astype(np.float32))
np.savez_compressed('gi_ras.npz',b=np.array([bx0,bx1,by0,by1,cs]),dem=dem.astype(np.float32),dsm=dsm,mult=np.zeros((H,W),np.float32)); json.dump(TR,open('gi_trees.json','w'))
