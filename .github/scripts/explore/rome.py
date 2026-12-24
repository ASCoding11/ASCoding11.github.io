# rome.py : step 4 for the Colosseum, in place of rasters.py and survey.py. No laser survey of Rome could be had when this was made, so
# the ground comes from known levels round the monuments (table_ro.py) and, further off, from the low points of the Copernicus 30 m
# height model; the houses from the map, with their heights or floors where it gives them and what the height model sees where it does
# not; the trees from the map, from its parks and woods, and from the rows along the avenues. Writes ro_ras.npz, ro_b.pkl
# and ro_trees.json.
import json,math,pickle,numpy as np
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
import shapely
from skimage.draw import polygon as skpoly
from common import *
import table_ro as T
X0,X1,Y0,Y1=T.WORLD; M=24; bx0,bx1,by0,by1=X0-M,X1+M,Y0-M,Y1+M; cs=0.5; Wb=box(X0,Y0,X1,Y1)
W1,H1=bx1-bx0,by1-by0; xs=bx0+np.arange(W1)+.5; ys=by1-np.arange(H1)-.5; gx,gy=np.meshgrid(xs,ys); pts=shapely.points(gx,gy)
# ---- the ground, in metres above the old paving
cop=np.load('rcop.npy'); q=PLACE['ro']; Lc=Loc(q['lon'],q['lat'],q['up'])
def dsm30(x,y): lon,lat=Lc.back(np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(y,float))); return nd.map_coordinates(cop,[(42-lat)*3600-.5,(lon-12)*3600-.5],order=1)-T.ASL
XX,YY=np.meshgrid(np.arange(-800,640,10.),np.arange(620,-620,-10.)); low=nd.gaussian_filter(nd.percentile_filter(dsm30(XX,YY),12,size=9),2); inh=lambda x,y,m=0:any(a-m<x<b+m and c-m<y<d+m for a,b,c,d in T.HAND)
pt=list(T.HILL)+[(float(XX[i,j]),float(YY[i,j]),float(low[i,j])) for i in range(0,XX.shape[0],3) for j in range(0,XX.shape[1],3) if bx0-40<XX[i,j]<bx1+40 and by0-40<YY[i,j]<by1+40 and not inh(XX[i,j],YY[i,j]) and all(math.hypot(XX[i,j]-x,YY[i,j]-y)>26 for x,y,_ in T.HILL)]
P=np.array(pt); f=LinearNDInterpolator(P[:,:2],P[:,2]); n=NearestNDInterpolator(P[:,:2],P[:,2]); dem=f(gx,gy); dem=np.where(np.isnan(dem),n(gx,gy),dem); dem=nd.gaussian_filter(dem,4)
for ring,how in T.LAY: m=shapely.contains(Polygon(ring),pts); dem[m]=how(gx[m],gy[m],dem[m]) if callable(how) else how
def ground(x,y): return nd.map_coordinates(dem,[(by1-np.atleast_1d(y))-0.5,(np.atleast_1d(x)-bx0)-0.5],order=1,mode='nearest')
for k,x,y in [('arena',0,0),('south',0,-88),('north road',0,103),('Agnesi',0,128),('square',-120,0),('Titus',-305,-62),('temple',-200,0),('Maxentius',-360,50),('Celio',80,-200),('Palatine',-260,-160),('Oppio',200,220),('Labicana',220,96)]: print(k,round(float(ground(x,y)[0]),1),end='; ')
print()
# ---- the houses
B=[]
for x in load('ro','building'):
    if x.get('is_underground'): continue
    for g in getattr(x['g'],'geoms',[x['g']]):
        if g.geom_type!='Polygon' or not Wb.contains(g.centroid) or g.area<12: continue
        g=g.buffer(0).simplify(0.3)
        if g.geom_type=='Polygon' and not g.is_empty: B.append(dict(n=nm(x),g=g,oh=x['height'],nf=x['num_floors'],cls=x['class'],sub=x['subtype']))
B.sort(key=lambda b:-b['g'].area); keep=[]
for b in B:
    if T.hand(b) or not any(k['g'].intersects(b['g']) and k['g'].intersection(b['g']).area>0.6*b['g'].area for k in keep if not T.hand(k)): keep.append(b)
B=[b for b in keep if not T.hand(b) and not T.ruin(b)]; c=np.array([b['g'].centroid.coords[0] for b in B])
for i,b in enumerate(B):
    r=np.array(b['g'].exterior.coords); gz=ground(r[:,0],r[:,1]); b['g0'],b['g1']=float(gz.min()),float(gz.max()); b.update(new=False,flat=1.0,slope=0.0,inr=5.0); a=b['g'].area; s=float(dsm30(*c[i])[0]-np.median(gz)); u=T.rnd(b,5)
    h=b['oh'] if b['oh'] and b['oh']>2 else b['nf']*3.7+1.6 if b['nf'] else 3.2+1.2*u if a<60 else min(max(s*1.12,8.5+5*u if a<160 else 13.5+4.5*u),23.5)      # three to six floors
    b['H']=b['med']=b['eave']=b['p95']=b['max']=float(h)
print('houses',len(B),'heights',np.percentile([b['H'] for b in B if b['g'].area>90],[5,25,50,75,95]).round(1)); pickle.dump(dict(B=B,world=T.WORLD),open('ro_b.pkl','wb'))
# ---- the trees
rng=np.random.default_rng(5); TR=[]; grid={}; size={0:(12,19,0.41),1:(9,16,0.11),2:(7,12,0.33),3:(12,19,0.27)}      # how high, and how wide for its height: place.js tells the kinds apart by that
solid=unary_union([b['g'].buffer(1.8) for b in B]+[Polygon(T.oval(-19))]+[x['g'].buffer(1.5) for x in load('ro','building') if x['g'].intersects(Wb)]); shapely.prepare(solid)
road=unary_union([x['g'].buffer(5.5) for x in load('ro','segment') if x['class'] in('primary','secondary','tertiary','residential','unclassified','living_street') and x['g'].intersects(Wb) and not any((f.get('values') or [''])[0]=='is_tunnel' for f in (x['road_flags'] or []))]); shapely.prepare(road)
def put(x,y,k,gap,h=None,onroad=False):
    i,j=int(x//12),int(y//12); p=Point(x,y)
    if not Wb.contains(p) or solid.contains(p) or not onroad and road.contains(p) or any((x-a)**2+(y-b_)**2<gap*gap for u in (-1,0,1) for v in (-1,0,1) for a,b_ in grid.get((i+u,j+v),[])): return
    a,b_,w=size[k]; h=h or rng.uniform(a,b_); grid.setdefault((i,j),[]).append((x,y)); TR.append((round(float(x),1),round(float(y),1),round(float(h),1),round(float(h*w*rng.uniform(0.94,1.06)),2),k))
for a,b,step,k in T.ROWS:
    l=LineString([a,b])
    for s in np.arange(step/2,l.length,step): p=l.interpolate(s+rng.uniform(-1.4,1.4)); put(p.x,p.y,k,5,onroad=False)
GEN={'Pinus':0,'Cupressus':1,'Quercus':2,'Platanus':3,'Laurus':2,'Olea':2}
for x in load('ro','land'):
    if x['class']=='tree' and x['g'].geom_type=='Point':
        t={a:b for a,b in (x.get('source_tags') or [])}; g=(t.get('genus') or t.get('species') or t.get('taxon') or '').split(' ')[0]; u=rng.random(); put(x['g'].x,x['g'].y,GEN.get(g,0 if u<0.4 else 1 if u<0.55 else 2),3.2)
woods=[x['g'].buffer(0) for x in load('ro','land') if x['class'] in('forest','wood','scrub') and x['g'].geom_type in('Polygon','MultiPolygon') and x['g'].intersects(Wb)]; parks=[x['g'].buffer(0) for t in('land_use',) for x in load('ro',t) if x['class'] in('park','garden','grass','vineyard') and x['g'].geom_type in('Polygon','MultiPolygon') and x['g'].intersects(Wb)]
wd,pk=unary_union(woods),unary_union(parks); shapely.prepare(wd); shapely.prepare(pk); C=np.stack([rng.uniform(X0,X1,5200),rng.uniform(Y0,Y1,5200)],1); pp=shapely.points(C); iw,ip=shapely.contains(wd,pp),shapely.contains(pk,pp)
for (x,y),w,p in zip(C,iw,ip):
    hill=x<-150 and y<-95 or y>130 and x>95 or y<-130 and x>-10; u,v=rng.random(),rng.random(); k=0 if v<0.42 else 1 if v<0.56 else 2
    if w and u<0.62 or p and u<(0.17 if hill else 0.05) or hill and u<0.05: put(x,y,k,5.2 if k==1 else 7.5)
TR=[t for t in TR if T.trees([t])]; print('trees',len(TR),{k:sum(t[4]==k for t in TR) for k in range(4)})
# ---- how high things stand above the ground, for the light the sky lets in
H,W=int(H1/cs),int(W1/cs); dsm=np.zeros((H,W),np.float32); rc=lambda x,y:((by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs); yy,xx=np.mgrid[-15:16,-15:16]*cs
for x,y,h,rad,_ in TR:
    i,j=rc(x,y); i,j=int(i),int(j)
    if 15<i<H-16 and 15<j<W-16: s=dsm[i-15:i+16,j-15:j+16]; m=np.hypot(xx,yy)<rad; s[m]=np.maximum(s[m],h*0.9)
def fill(ring,h): a=np.array(ring); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,dsm.shape); dsm[rr,cc]=h if h==0 else np.maximum(dsm[rr,cc],h)
for b in B:
    for k,r in enumerate([b['g'].exterior,*b['g'].interiors]): fill(r.coords,0 if k else b['H'])
# the Colosseum: tall behind the wall that still stands, lower to the south, open in the middle
for d,h in ((0,30),(12,22),(28,12),(46,4)): fill(T.oval(d),h)
xc,yc=bx0+(np.arange(W)+.5)*cs,by1-(np.arange(H)+.5)*cs; Xc,Yc=np.meshgrid(xc,yc); e=np.hypot(Xc/T.A,Yc/T.B_); e2=np.hypot(Xc/(T.A-12),Yc/(T.B_-12)); i2=np.hypot(Xc/(T.A-52),Yc/(T.B_-52)); dsm[(e<1)&(e2>1)&(Yc>4)]=46; dsm[(e<1)&(e2>1)&(Yc<=4)]=0; dsm[i2<1]=0
fill(T._r(-405,-313,62,100),24); fill(T._r(-129,-95,-105,-90),18)
np.savez_compressed('ro_ras.npz',b=np.array([bx0,bx1,by0,by1,cs]),dem=dem.astype(np.float32),dsm=dsm,mult=np.zeros((H,W),np.float32)); json.dump([t[:4] for t in TR],open('ro_trees.json','w'))
