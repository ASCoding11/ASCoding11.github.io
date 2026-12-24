# taj.py : step 4 for the Taj Mahal, in place of rasters.py and survey.py. No laser survey of Agra could be had, so the ground outside
# the walls is the Copernicus 30 m height model with the houses and the trees taken off it, the river is held at its low-season level,
# and everything inside the walls is laid in from table_ta.py. Writes the same three files as survey.py: ta_ras.npz, ta_b.pkl, ta_trees.json.
import json,math,pickle,numpy as np
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
import shapely
from skimage.draw import polygon as skpoly
from common import *
import table_ta as T
X0,X1,Y0,Y1=T.WORLD; M=24; bx0,bx1,by0,by1=X0-M,X1+M,Y0-M,Y1+M; cs=0.5; Wb=box(X0,Y0,X1,Y1)
W1,H1=bx1-bx0,by1-by0; xs=bx0+np.arange(W1)+.5; ys=by1-np.arange(H1)-.5; gx,gy=np.meshgrid(xs,ys); pts=shapely.points(gx,gy)
cop=np.load('tajdem.npy'); q=PLACE['ta']; L=Loc(q['lon'],q['lat'],q['up'])
lon,lat=L.back(gx[::10,::10],gy[::10,::10]); z=nd.map_coordinates(cop,[(28-lat)*3600-.5,(lon-77)*3600-.5],order=1)-T.ASL
low=nd.gaussian_filter(nd.percentile_filter(z,15,size=13),3.2)-1.2; dem=nd.zoom(low,10,order=1,grid_mode=True,mode="nearest")[:gx.shape[0],:gx.shape[1]]
def dist(g): return shapely.distance(g,pts)
# ---- the river between its banks: a shelf of sand and mud along each side
river=unary_union([p.buffer(0) for x in load('ta','water') if x['class']=='river' for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon']).intersection(box(bx0,by0,bx1,by1)).difference(box(-T.HX-3,-600,T.HX+3,T.TY1+9))
d=dist(river); inn=shapely.contains(river,pts); bank=T.WL+0.35+np.minimum(d*0.10,3.2)+np.clip((d-32)/60,0,1)**1.4*30
dem=np.where(inn,T.WL-np.minimum(shapely.distance(river.boundary,pts)*0.12,2.6),np.minimum(np.maximum(dem,T.WL+1.2),bank))
def noise(sig,seed): n=nd.gaussian_filter(np.random.default_rng(seed).standard_normal(dem.shape),sig); return n/n.std()
wild=np.clip((dist(T.CLEAR)-6)/20,0,1)*~inn; dem=dem+wild*(noise(14,1)*0.22+noise(5,2)*0.09)
# ---- round the walls: level with the gates on three sides, the river bank along the fourth
c=T.CLEAR; dc=dist(c); side=np.interp(gy,[-560,-505,-470,-430,-300,-60,30,60],[2.5,2.5,0.5,0.3,0.2,0.2,-1.5,T.BANK]); k=np.clip(1.25-dc/95,0,1); k=k*k*(3-2*k); dem=np.where(gy<64,dem*(1-k)+side*k,dem)
north=(gy>T.TY1-2.5)&(gy<95)&(np.abs(gx)<T.HX+30); kk=np.clip((T.HX+30-np.abs(gx))/30,0,1); dem=np.where(north&~inn,dem*(1-kk)+np.minimum(dem,T.BANK-np.clip((gy-58)/14,0,1)*1.6)*kk,dem)
for ring,how in T.LAY: m=shapely.contains(Polygon(ring),pts); dem[m]=how(gx[m],gy[m],dem[m]) if callable(how) else how
def ground(x,y): return nd.map_coordinates(dem,[(by1-np.atleast_1d(y))-0.5,(np.atleast_1d(x)-bx0)-0.5],order=1,mode='nearest')
for n,x,y in [('tomb',0,0),('lawn',40,-100),('forecourt',0,-440),('south street',0,-530),('west',-200,-440),('east',200,-440),('bank',0,62),('river',0,150),('far bank',0,300),('Mehtab Bagh',0,450),('north',0,700),('sw',-400,-600)]: print(n,round(float(ground(x,y)[0]),2),end='; ')
print()
# ---- the buildings
B=[]
for x in load('ta','building'):
    if x.get('is_underground'): continue
    for g in getattr(x['g'],'geoms',[x['g']]):
        if g.geom_type!='Polygon' or not Wb.contains(g.centroid) or g.area<8: continue
        g=g.buffer(0).simplify(0.3)
        if g.geom_type=='Polygon' and not g.is_empty: B.append(dict(n='',g=g,oh=None,nf=None,cls=x['class'],sub=x['subtype']))
B.sort(key=lambda b:-b['g'].area); keep=[]; tree=[]
for b in B:
    if not any(k_['g'].intersects(b['g']) and k_['g'].intersection(b['g']).area>0.6*b['g'].area for k_ in keep): keep.append(b)
B=[b for b in keep if not T.hand(b)]
for b in B:
    r=np.array(b['g'].exterior.coords); g_=ground(r[:,0],r[:,1]); b['g0'],b['g1']=float(g_.min()),float(g_.max()); b.update(new=False,flat=1.0,slope=0.0,inr=5.0); b['H']=b['med']=b['eave']=b['p95']=b['max']=float(T.height(b))
pickle.dump(dict(B=B,world=T.WORLD),open('ta_b.pkl','wb')); print('buildings',len(B))
# ---- trees: cypresses beside the water, round trees on the lawns, and the woods and fields the map shows outside the walls
H,W=int(H1/cs),int(W1/cs); dsm=np.zeros((H,W),np.float32); rng=np.random.default_rng(12); TR=[]; grid={}
def rc(x,y): return (by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs
def put(x,y,h,r,gap):
    i,j=int(x//12),int(y//12)
    if any((x-a)**2+(y-b_)**2<gap*gap for u in (-1,0,1) for v in (-1,0,1) for a,b_ in grid.get((i+u,j+v),[])): return False
    grid.setdefault((i,j),[]).append((x,y)); TR.append((round(x,1),round(y,1),round(float(h),1),round(float(r),1))); return True
CELL=4.95; a0,a1=T.TANK+6.2,T.HG[1]-T.EDGE+0.6; n=int((a1-a0)/CELL)
for s in (1,-1):
    for t in (1,-1):
        for i in range(n):
            v=a0+(a1-a0)*(i+.5)/n; h=4.6+0.9*rng.random(); TR.append((s*7.0,round(T.CY+t*v,2),round(h,1),0.8))
b1=T.HG[0]-T.EDGE-8.0; m_=int((b1-a0)/CELL)
for s in (1,-1):
    for t in (1,-1):
        for i in range(m_): v=a0+(b1-a0)*(i+.5)/m_; TR.append((round(s*v,2),T.CY+t*7.0,round(4.4+0.9*rng.random(),1),0.8))
print('cypresses',len(TR))
for g in T.lawns():
    c=g.centroid; x0,y0,x1,y1=g.bounds; near=abs(c.x)<60; q=g.buffer(-4.6)
    for _ in range(420):
        x,y=rng.uniform(x0,x1),rng.uniform(y0,y1); e=abs(x) if near else 99
        if not q.contains(Point(x,y)): continue
        if e<27 and rng.random()<0.75: continue      # the view down the middle stays open
        h=rng.uniform(4.6,7.5) if e<34 else rng.uniform(7.5,14.5); put(x,y,h,h*rng.uniform(0.32,0.42),8.4 if h<8 else 11.6)
for r in T.CLAWN:
    g=Polygon(r); x0,y0,x1,y1=g.bounds
    for x in np.arange(x0+7,x1-5,11.5):
        for y in np.arange(y0+7,y1-5,12.5): put(x+rng.uniform(-1,1),y+rng.uniform(-1,1),rng.uniform(5,8.5),rng.uniform(2.2,3.2),6)
for r in T.FLAWN:
    g=Polygon(r); x0,y0,x1,y1=g.bounds
    for x in np.arange(x0+8,x1-6,14):
        for y in np.arange(y0+8,y1-6,15):
            if rng.random()<0.7: put(x+rng.uniform(-2,2),y+rng.uniform(-2,2),rng.uniform(6,10),rng.uniform(2.4,3.6),7)
solid=unary_union([b['g'].buffer(1.6) for b in B]+[T.CLEAR.buffer(2.5),river.buffer(3)]); shapely.prepare(solid); woods=[]; fields=[]
for t in('land','land_use'):
    for x in load('ta',t):
        g=x['g']
        if g.geom_type not in('Polygon','MultiPolygon') or not g.intersects(Wb): continue
        if x['class'] in('forest','wood','scrub'): woods.append(g.buffer(0))
        elif x['class'] in('park','garden','grass','nature_reserve','recreation_ground','protected','orchard','plant_nursery'): fields.append(g.buffer(0))
for x in load('ta','land'):
    g=x['g']
    if x['class']=='tree' and Wb.contains(g) and not solid.contains(g): put(g.x,g.y,rng.uniform(6,11),rng.uniform(2.4,3.8),3)
    if x['class']=='tree_row':
        for s in np.arange(0,g.length,7):
            p=g.interpolate(s)
            if Wb.contains(p) and not solid.contains(p): put(p.x,p.y,rng.uniform(7,12),rng.uniform(2.6,3.8),4)
wd,pk=unary_union(woods),unary_union(fields); shapely.prepare(wd); shapely.prepare(pk); MB=box(-138,345,142,655)
P_=np.stack([rng.uniform(X0,X1,9000),rng.uniform(Y0,Y1,9000)],1); pp=shapely.points(P_); no=shapely.contains(solid,pp); iw=shapely.contains(wd,pp); ip=shapely.contains(pk,pp); clump=nd.gaussian_filter(rng.standard_normal((200,200)),7); clump/=clump.std()
for (x,y),n_,w_,p_ in zip(P_,no,iw,ip):
    if n_ or MB.contains(Point(x,y)) or y>200 and dem[int(by1-y),int(x-bx0)]<-6.5: continue
    c_=clump[int((y-Y0)/(Y1-Y0)*199),int((x-X0)/(X1-X0)*199)]; k_=0.42 if w_ else 0.17+0.10*c_ if p_ else 0.05 if y<-515 else 0.09+0.06*c_
    if rng.random()<k_: h=rng.uniform(6,14.5) if y>-515 else rng.uniform(5,10); put(x,y,h,h*rng.uniform(0.3,0.42),6.5)
for x in np.arange(-126,132,12.4):      # Mehtab Bagh, the garden across the river: rows of trees round lawns
    for y in np.arange(362,650,12.4):
        if abs(x-2)<9 or abs(y-505)<9 or abs(y-378)<24 and abs(x-2)<34: continue
        if (abs(x-2)<22 or rng.random()<0.72) and not solid.contains(Point(x,y)): put(x+rng.uniform(-.8,.8),y+rng.uniform(-.8,.8),rng.uniform(5,10),rng.uniform(2.2,3.4),6)
print('trees',len(TR))
for b in B: a=np.array(b['g'].exterior.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,dsm.shape); dsm[rr,cc]=np.maximum(dsm[rr,cc],b['H'])
def mass(a,b_,c,d_,h):
    i0,i1=int((by1-d_)/cs),int((by1-c)/cs); j0,j1=int((a-bx0)/cs),int((b_-bx0)/cs); dsm[i0:i1,j0:j1]=np.maximum(dsm[i0:i1,j0:j1],h)
mass(-28,28,-28,28,24); [mass(s*139-12,s*139+12,-28,28,15) for s in (1,-1)]; mass(-20.6,20.6,*T.GATE,21)      # what stands about by hand, for the light the sky lets in beside it
for s in (1,-1):
    for x in (s*T.HX,): mass(x-0.8,x+0.8,T.GY0,T.TY1,6)
    a,b_=sorted((s*20.6,s*T.HX)); mass(a,b_,T.GY0-6,T.GY0,6)
np.savez_compressed('ta_ras.npz',b=np.array([bx0,bx1,by0,by1,cs]),dem=dem.astype(np.float32),dsm=dsm,mult=np.zeros((H,W),np.float32)); json.dump(TR,open('ta_trees.json','w'))
