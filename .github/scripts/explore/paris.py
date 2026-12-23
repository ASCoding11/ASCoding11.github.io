# paris.py : step 4 for the Eiffel Tower, in place of rasters.py and survey.py. No laser survey of Paris could be had when this was
# made, so the ground comes from known levels (the tower stands at 33.5 m, the Seine is held at 26.7 m) and the open spots of the
# Copernicus 30 m height model; the buildings from the map: their heights where it gives them, or their floors; the trees from the
# city's own list, which the map carries: where each one stands, how high it is and how thick. Writes the same three files as
# survey.py: ei_ras.npz, ei_b.pkl, ei_trees.json.
import sys,json,math,pickle,numpy as np
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely import STRtree
import shapely
from skimage.draw import polygon as skpoly
from common import *
import table_ei as T
X0,X1,Y0,Y1=T.WORLD; M=24; bx0,bx1,by0,by1=X0-M,X1+M,Y0-M,Y1+M; cs=0.5; Wb=box(X0,Y0,X1,Y1)
W1,H1=bx1-bx0,by1-by0; xs=bx0+np.arange(W1)+.5; ys=by1-np.arange(H1)-.5; gx,gy=np.meshgrid(xs,ys)
# ---- the ground, in metres above the foot of the tower
river=unary_union([p for x in load('ei','water') if x['class']=='river' for p in getattr(x['g'],'geoms',[x['g']]) if p.geom_type=='Polygon']); pts=shapely.points(gx,gy)
def poly(P): a=np.array(P,float); return lambda x:np.interp(x,a[:,0],a[:,1])
lw,rw=poly(T.LEFT),poly(T.RIGHT)      # the walls that hold the streets up above the quays, on either bank
hill=T.HILL; q=np.array([(x,y) for x,y,_ in hill],float); z=np.array([v for *_,v in hill],float)
f=LinearNDInterpolator(q,z); n=NearestNDInterpolator(q,z); R=f(gx,gy); R=np.where(np.isnan(R),n(gx,gy),R); R=nd.gaussian_filter(R,9)
L=np.interp(gy,[-1040,-900,-560,-300,-70,60,140,200],[1.6,1.4,1.0,0.6,0.0,0.0,0.15,0.15])
north=gy>250; up=np.where(north,R,L); wall=np.where(north,gy>rw(gx),gy<lw(gx)); dem=np.where(wall,up,T.QUAY)
for ring,how in T.LAY:      # terraces and the like, laid by hand on top
    m=shapely.contains(Polygon(ring),pts); dem[m]=how(gx[m],gy[m],dem[m]) if callable(how) else how
bed=shapely.contains(river.buffer(1.4),pts); dem[bed]=T.WL-2.4      # the bed of the river, dropped behind the face of the quay wall (around.js builds that, with a coping over the gap)
for x,y,r,h in T.MOUNDS: d=np.hypot(gx-x,gy-y)/r; dem+=np.where(d<1,h*(0.5+0.5*np.cos(np.minimum(d,1)*np.pi)),0)
def ground(x,y): return nd.map_coordinates(dem,[(by1-np.atleast_1d(y))-0.5,(np.atleast_1d(x)-bx0)-0.5],order=1,mode='nearest')
print('ground at the tower',ground(0,0),'Champ de Mars',ground(0,-600),'Place du Trocadéro',ground(0,745),'fountain',ground(60,450))
# ---- the buildings
cop=np.load('cop.npy'); q=PLACE['ei']; Lc=Loc(q['lon'],q['lat'],q['up'])
def dsm30(x,y): lon,lat=Lc.back(np.atleast_1d(x),np.atleast_1d(y)); return nd.map_coordinates(cop,[(49-lat)*3600,(lon-2)*3600],order=1)-33.5
B=[]
for x in load('ei','building'):
    if x.get('is_underground'): continue
    for g in getattr(x['g'],'geoms',[x['g']]):
        if g.geom_type!='Polygon' or not Wb.contains(g.centroid) or g.area<14: continue
        g=g.buffer(0).simplify(0.3)
        if g.geom_type=='Polygon' and not g.is_empty: B.append(dict(n=nm(x),g=g,oh=x['height'],nf=x['num_floors'],cls=x['class'],sub=x['subtype']))
B.sort(key=lambda b:-b['g'].area); keep=[]; tree=None
for b in B:
    if any(k['g'].intersects(b['g']) and k['g'].intersection(b['g']).area>0.6*b['g'].area for k in keep): continue
    keep.append(b)
B=keep; c=np.array([b['g'].centroid.coords[0] for b in B]); nf=np.array([b['nf'] or 0 for b in B]); A=np.array([b['g'].area for b in B])
for i,b in enumerate(B):
    r=np.array(b['g'].exterior.coords); gz=ground(r[:,0],r[:,1]); b['g0'],b['g1']=float(gz.min()),float(gz.max()); b['new']=False; b['flat']=1.0; b['slope']=0.0; b['inr']=5.0
    if b['oh']: h=b['oh']
    elif b['nf']: h=b['nf']*3.35+2.6
    else:      # its neighbours' floors, or else what the height model sees there
        d=np.hypot(c[:,0]-c[i,0],c[:,1]-c[i,1]); k=[j for j in np.argsort(d) if nf[j]>3 and A[j]>90 and d[j]<70][:5]; s=float(dsm30(*c[i])[0]-b['g0'])
        h=np.median(nf[k])*3.35+2.6 if len(k)>1 and b['g'].area>90 else max(3.2,min(28,s))
        if b['g'].area<60: h=min(h,4.2 if len(k)<2 else 16)
        if len(k)>1 and s<h*0.55: h=max(4,s*1.15)
    b['H']=b['med']=b['eave']=b['p95']=b['max']=float(h)
print('buildings',len(B),'heights',np.percentile([b['H'] for b in B if b['g'].area>90],[5,25,50,75,95]).round(1))
pickle.dump(dict(B=B,world=T.WORLD),open('ei_b.pkl','wb'))
# ---- how high things stand above the ground, for the light the sky lets in: the buildings and the crowns
H,W=int(H1/cs),int(W1/cs); dsm=np.zeros((H,W),np.float32)
def rc(x,y): return (by1-np.asarray(y))/cs,(np.asarray(x)-bx0)/cs
TR=[]
for x in load('ei','land'):
    if x['class']!='tree' or x['g'].geom_type!='Point' or not Wb.contains(x['g']): continue
    t={k:v for k,v in (x.get('source_tags') or [])}; ge=(t.get('genus') or t.get('species') or t.get('taxon') or '').split(' ')[0]; x_,y_=x['g'].x,x['g'].y
    try: h=float(str(t.get('height') or x.get('height') or 0).replace(' m',''))
    except ValueError: h=0
    try: cf=float(str(t.get('circumference') or 0).replace(' m',''))
    except ValueError: cf=0
    if cf>8: cf/=100
    r=((int(x_*10)*7919+int(y_*10)*104729)%1000)/1000; k=T.GENUS.get(ge); h=h if 2<h<36 else (4+8.5*cf if cf else 11); h*=0.92+0.16*r; h=min(h,30)
    wide={'Platanus':0.27,'Aesculus':0.30,'Tilia':0.25,'Ulmus':0.24,'Acer':0.27,'Quercus':0.29,'Prunus':0.42,'Taxus':0.3,'Pinus':0.25,'Cedrus':0.36,'Celtis':0.28,'Paulownia':0.34,'Sophora':0.3,'Styphnolobium':0.3}.get(ge,0.27); rad=max(1.6,min(7.5,h*wide*(0.9+0.2*r)+(cf*0.5 if cf else 0.3)))
    TR.append((round(x_,1),round(y_,1),round(h,1),round(rad,1),ge))
print('trees',len(TR),'heights',np.percentile([t[2] for t in TR],[10,50,90])); import collections; print(collections.Counter(t[4] for t in TR).most_common(24))
yy,xx=np.mgrid[-15:16,-15:16]*cs
for x,y,h,rad,_ in TR:
    i,j=rc(y=y,x=x); i,j=int(i),int(j); m=np.hypot(xx,yy)<rad
    if 15<i<H-16 and 15<j<W-16: s=dsm[i-15:i+16,j-15:j+16]; s[m]=np.maximum(s[m],h*0.9)
for b in B:
    for k,ringv in enumerate([b['g'].exterior,*b['g'].interiors]):
        a=np.array(ringv.coords); i,j=rc(a[:,0],a[:,1]); rr,cc=skpoly(i,j,dsm.shape); dsm[rr,cc]=0 if k else np.maximum(dsm[rr,cc],b['H'])
np.savez_compressed('ei_ras.npz',b=np.array([bx0,bx1,by0,by1,cs]),dem=dem.astype(np.float32),dsm=dsm,mult=np.zeros((H,W),np.float32)); json.dump([t[:4] for t in TR],open('ei_trees.json','w')); json.dump({f'{t[0]:.1f} {t[1]:.1f}':t[4] for t in TR},open('ei_genus.json','w'))
