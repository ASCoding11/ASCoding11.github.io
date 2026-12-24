# far.py PLACE OUTDIR : optional step 6. The land beyond the edge of a place, for places you can see a long way from: how the
# ground lies, the buildings, the trees, open water, and a picture of streets and paving. Reads PLACEfar_lidar.npz (fetch_lidar.py
# with a depth) and the NAMEfar map files (fetch_map.py with a wider box); writes far.json and far.webp for world.js.
import sys,json,math,random,numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union
from shapely import prepared,STRtree
import shapely
from common import *
pl,out=sys.argv[1:3]; q=PLACE[pl]
T=__import__('table_'+pl); FX0,FX1,FY0,FY1=T.FAR['box']; WX0,WX1,WY0,WY1=json.load(open(f'{out}/place.json'))['world']; Z0=T.FAR['origin']; WL=T.FAR['water']
PLACE[pl+'far']=dict(q,name=q['name']+'far'); fp=pl+'far'
Wb=box(WX0,WY0,WX1,WY1); Fb=box(FX0,FY0,FX1,FY1); polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and not p.is_empty]
away=lambda x,y: np.hypot(np.maximum(np.maximum(WX0-x,x-WX1),0),np.maximum(np.maximum(WY0-y,y-WY1),0))
# ---- ground
d=np.load(f"{q['name']}far_lidar.npz"); P=d['p']; C=d['c']; ok=(np.abs(P[:,2])<250)&(P[:,0]>FX0)&(P[:,0]<FX1)&(P[:,1]>FY0)&(P[:,1]<FY1); P=P[ok]; C=C[ok]
cs=5.0; CITY=T.FAR.get('city'); W=int((FX1-FX0)/cs); H=int((FY1-FY0)/cs); ij=lambda A:(((FY1-A[:,1])/cs).astype(int).clip(0,H-1),((A[:,0]-FX0)/cs).astype(int).clip(0,W-1))
g=P[(C==2)|(C==18)]; i,j=ij(g); n=np.bincount(i*W+j,minlength=W*H).reshape(H,W).astype(float); s=np.bincount(i*W+j,g[:,2],W*H).reshape(H,W); dem=np.zeros((H,W)); done=np.zeros((H,W),bool)
for sg in (0.6,1.5,4,12,40):
    a,b=nd.gaussian_filter(s,sg),nd.gaussian_filter(n,sg); m=(b>2e-3)&~done; dem[m]=a[m]/b[m]; done|=m
dem-=Z0
if 'land' in T.FAR: jj,ii=np.meshgrid(np.arange(W),np.arange(H)); m=~done; dem[m]=T.FAR['land'](FX0+(jj[m]+.5)*cs,FY1-(ii[m]+.5)*cs)      # where the survey has nothing: roughly how the land lies
# ---- open water
wat=[p for x in load(fp,'water') if x['g'].geom_type in('Polygon','MultiPolygon') and x['subtype'] not in('human_made',) for p in polys(x['g'].buffer(0).intersection(Fb)) if p.area>2500]; water=unary_union(wat); outw=[p.simplify(T.FAR.get('shore',2.5)) for p in polys(water.difference(Wb)) if p.area>2500]
# ---- buildings: outline and height above the ground at its foot
def gz(x,y): return float(dem[min(H-1,max(0,int((FY1-y)/cs))),min(W-1,max(0,int((x-FX0)/cs)))])
if CITY:
    # a whole skyline: far too many buildings to keep them all, so those that fill most of the view from the island. The map has a
    # height for nearly every one, and for the towers their parts: each stage by itself, and the spire or dome on top
    MAT=dict(glass=2,brick=3,concrete=4,stone=1,limestone=1,metal=2,steel=2,granite=1,sandstone=1,marble=1); by={}; L=[]
    for x in load(fp,'building_part'):
        if x['building_id'] and not x.get('is_underground'): by.setdefault(x['building_id'],[]).append(x)
    hi=lambda x:x['height'] or (x['num_floors'] or 0)*3.6; bmask=Image.new('L',(W,H)); bd=ImageDraw.Draw(bmask)
    def enc(p,z0,h,st,tol):
        p=max(polys(p.simplify(tol).buffer(0)),key=lambda q:q.area,default=None)
        return None if p is None or p.area<12 or h<0.6 else [round(z0*2),round(h*2),st]+[round(v*2) for v in np.diff(np.array(p.exterior.coords[:-1]),axis=0,prepend=[[0,0]]).round(1).ravel()]
    for k,x in enumerate(load(fp,'building')):
        if x.get('is_underground'): continue
        for p in polys(x['g'].buffer(0)):
            c=p.centroid
            if not Fb.contains(c) or Wb.intersects(c): continue
            bd.polygon([((u-FX0)/cs,(FY1-v)/cs) for u,v in p.exterior.coords],fill=1)
            if any(math.hypot(c.x-e[0],c.y-e[1])<e[2] for e in T.FAR['skip']): continue
            h=hi(x) or 7.0; d=math.hypot(c.x,c.y); a=p.area
            if a<60 or h<4: continue
            base=gz(c.x,c.y); st=MAT.get(x['facade_material']); st=T.FAR['style'](c.x,c.y,h,a,k) if st is None else st; tol=0.8 if d<1500 else 1.6 if d<4500 else 3; E=[]
            for q in (by.get(x['id'],[]) if x['has_parts'] else []):
                z0=q['min_height'] or (q['min_floor'] or 0)*3.6; top=hi(q); rh=q['roof_height'] or 0; rs={'pyramidal':1,'hipped':1,'dome':2,'onion':2,'round':2,'cone':1}.get(q['roof_shape'],0)
                if top<=z0 or top<h*0.12: continue
                if rs and not rh: rh=min(top-z0,math.sqrt(q['g'].area)*0.5)
                qs=MAT.get(q['facade_material'],st)
                for g_ in polys(q['g'].buffer(0)):
                    if top-(rh if rs else 0)-z0>0.6: E.append(enc(g_,base+z0,top-(rh if rs else 0)-z0,qs,tol*0.7))
                    if rs: E.append(enc(g_,base+top-rh,rh,10+rs,tol*0.5))
            E=[e for e in E if e] or [e for e in [enc(p,base,h,st,tol)] if e]
            if not E: continue
            L.append((max(0,base+h-T.FAR.get('lift',0))*math.sqrt(a)**0.8/(d**1.55),d,E)); break
    L.sort(key=lambda t:-t[0]); B=[]; n=0
    for w,d,E in L:
        if n>=CITY: break
        B+=[(d,e) for e in E]; n+=len(E)
    print('far buildings',len(B),'of',len(L),'how far off they are',np.percentile([d for d,_ in B],[5,25,50,75,95]).round())
    near_b=np.array(bmask)>0; i,j=ij(P); inb=near_b[i,j]
else:
    parts=[]
    for x in load(fp,'building'):
        if x.get('is_underground'): continue
        for p in polys(x['g']):
            if not Fb.contains(p.centroid) or Wb.intersects(p.centroid): continue
            parts.append((p.buffer(0),x))
    tree=STRtree([p for p,_ in parts]); pts=shapely.points(P[:,0],P[:,1]); pi,bi=tree.query(pts,predicate='intersects'); hz=[[] for _ in parts]; ob=np.argsort(bi,kind='stable'); pi=pi[ob]; bi=bi[ob]; cut=np.searchsorted(bi,np.arange(len(parts)+1)); inb=np.zeros(len(P),bool); inb[pi]=True
    B=[]
    for k,(p,x) in enumerate(parts):
        c=p.centroid; dist=float(away(c.x,c.y)); z=P[pi[cut[k]:cut[k+1]],2]-Z0; a=p.area; ring=np.array(p.exterior.coords); gs=[gz(*v) for v in ring[:: max(1,len(ring)//8)]]; base=min(gs); h=float(np.percentile(z,78)-base) if len(z)>4 else (x['height'] or (x['num_floors'] or 2)*3.6)
        if h<3 or a<(60 if dist<250 else 160 if dist<700 else 420 if dist<1500 else 700) or (dist>900 and h<8) or any(math.hypot(c.x-e[0],c.y-e[1])<e[2] for e in T.FAR['skip']): continue
        r=p.simplify(0.8 if dist<500 else 1.8 if dist<1500 else 3); B.append((dist,[round(base*2),round(h*2),T.FAR['style'](c.x,c.y,h,a,k)]+[round(v*2) for v in np.diff(np.array(r.exterior.coords[:-1]),axis=0,prepend=[[0,0]]).round(1).ravel()]))
    B.sort(key=lambda b:b[0]); print('far buildings',len(B))
# ---- trees: what stands over 5 m and is no building, thinned the further off it is
i,j=ij(P); hh=P[:,2]-Z0-dem[i,j]; veg=(hh>5)&(hh<36)&~inb&((C==1)|(C==17)); V=np.c_[P[veg][:,:2],hh[veg]]; ds=away(V[:,0],V[:,1]); near_b=nd.binary_dilation(near_b if CITY else np.bincount(i[inb]*W+j[inb],minlength=W*H).reshape(H,W)>0,iterations=1); vi,vj=ij(V); wm=np.zeros((H,W),bool)
im=Image.new('L',(W,H)); dr=ImageDraw.Draw(im); [dr.polygon([((x-FX0)/cs,(FY1-y)/cs) for x,y in p.exterior.coords],fill=1) for p in polys(water)]; [dr.polygon([((x-FX0)/cs,(FY1-y)/cs) for x,y in r.coords],fill=0) for p in polys(water) for r in p.interiors]; wm=np.array(im)>0
keep=(ds>0)&~near_b[vi,vj]&~wm[vi,vj]; V=V[keep]; ds=ds[keep]; Tr=[]
for lo,hi,gp in ((0,450,9),(450,1000,13),(1000,1900,20),(1900,4500 if CITY else 9e3,34)):
    m=(ds>=lo)&(ds<hi); v=V[m]
    if not len(v): continue
    key=np.floor(v[:,0]/gp).astype(int)*100000+np.floor(v[:,1]/gp).astype(int); o=np.lexsort((-v[:,2],key)); v=v[o]; key=key[o]; first=np.r_[True,key[1:]!=key[:-1]]; cnt=np.diff(np.r_[np.nonzero(first)[0],len(key)]); v=v[first]; dens=cnt/(gp*gp)
    for (x,y,h),e in zip(v[dens>0.035],dens[dens>0.035]): Tr.append((float(away(x,y)),round(float(x)),round(float(y)),round(float(h)),gp))
if 'grove' in T.FAR: Tr+=[(float(away(x,y)),x,y,h,12) for x,y,h in T.FAR['grove'](load,fp,lambda x,y:not done[min(H-1,max(0,int((FY1-y)/cs))),min(W-1,max(0,int((x-FX0)/cs)))],water)]
random.seed(3); Tr=[t for t in Tr if not T.FAR.get('notree',lambda x,y:False)(t[1],t[2])]; Tr.sort(key=lambda t:t[0]); print('far trees',len(Tr))
# ---- a picture of what lies on the ground: red asphalt, green paving, blue water
pm=T.FAR.get('px',4.0); IW,IH=int((FX1-FX0)/pm),int((FY1-FY0)/pm); SS=2; ch=[Image.new('L',(IW*SS,IH*SS)) for _ in range(3)]; D=[ImageDraw.Draw(c) for c in ch]; pt=lambda r:[((x-FX0)/pm*SS,(FY1-y)/pm*SS) for x,y,*_ in r]
WD=dict(motorway=22,motorway_link=9,trunk=18,trunk_link=9,primary=18,secondary=15,tertiary=12,residential=10,unclassified=9,service=5,living_street=6)
for x in load(fp,'land_use'):
    if x['class'] in('commercial','retail','industrial','residential','military') or x['subtype'] in('developed','residential','transportation','education','medical'):
        for p in polys(x['g']): D[1].polygon(pt(p.exterior.coords),fill=150)
green=[p for x in load(fp,'land_use')+load(fp,'land') if x['class'] in('park','cemetery','golf_course','grass','garden','recreation_ground','pitch','forest','wood','meadow','military_other','national_park','plaza_green') or x['subtype'] in('park','cemetery','golf','forest','grass','shrub') for p in polys(x['g'])]
urban=T.FAR.get('urban',[])
for r in urban: D[1].polygon(pt(r),fill=190)
for p in green: D[1].polygon(pt(p.exterior.coords),fill=0)
for r in T.FAR.get('lawn',[]): D[1].polygon(pt(r),fill=0)
for x in load(fp,'segment'):
    if x['subtype']=='rail' and x['g'].geom_type=='LineString': D[1].line(pt(x['g'].coords),fill=170,width=max(1,int(5/pm*SS))); continue
    w=WD.get(x['class'])
    if w and x['g'].geom_type=='LineString' and not any((f or {}).get('values') and 'is_tunnel' in f['values'] for f in (x['road_flags'] or [])): D[0].line(pt(x['g'].coords),fill=255,width=max(1,round(w/pm*SS)),joint='curve')
# roads over open water are bridges, drawn as such (build.js, beyond): how wide, the height of each bank, and the line
rd=[(WD[x['class']],x['g']) for x in load(fp,'segment') if x['class'] in WD and x['g'].geom_type=='LineString' and x['class'] not in('service',) and not any((f or {}).get('values') and 'is_tunnel' in f['values'] for f in (x['road_flags'] or []))]; BR=[]
for w,g in rd:
    if not g.intersects(water): continue
    c=g.intersection(water.buffer(6)).intersection(Fb).difference(Wb.buffer(-20))
    for l in getattr(c,'geoms',[c]):
        if l.geom_type!='LineString' or l.length<40 or T.FAR.get('nobridge',lambda x,y:False)(l.centroid.x,l.centroid.y): continue
        l=l.simplify(2); BR.append([w,round(gz(*l.coords[0]),1),round(gz(*l.coords[-1]),1)]+[round(v) for q in l.coords for v in q[:2]])
print('bridges',len(BR)); [D[0].polygon(pt(p.exterior.coords),fill=0) for p in polys(water)]
for p in polys(water): D[2].polygon(pt(p.exterior.coords),fill=255); [D[2].polygon(pt(r.coords),fill=0) for r in p.interiors]
m=Image.merge('RGB',[c.resize((IW,IH),Image.BOX) for c in ch]); m.save(f'{out}/far.webp',quality=45,method=6)
# ---- the ground, every 50 m or as FAR says, with what lies under water kept just above it (the picture says where to cut it away)
gsx=T.FAR.get('every',50); nx,ny=int((FX1-FX0)/gsx)+1,int((FY1-FY0)/gsx)+1; dd=np.where(wm,np.nan,dem); idx=nd.distance_transform_edt(np.isnan(dd),return_distances=False,return_indices=True); dd=dd[tuple(idx)]; dd=np.maximum(dd,WL+0.6); sm=nd.gaussian_filter(dd,2.2); G=nd.map_coordinates(sm,[np.repeat(np.arange(ny)*gsx/cs-0.5,nx),np.tile(np.arange(nx)*gsx/cs-0.5,ny)],order=1,mode='nearest').reshape(ny,nx); gi=np.round(G*10).astype(int); dl=np.diff(gi,axis=1,prepend=0)
json.dump(dict(box=[FX0,FX1,FY0,FY1],grid=[nx,ny,gsx],ground=dl.ravel().tolist(),b=[b for _,b in B],t=[v for t in Tr for v in t[1:4]],water=[[[[round(x),round(y)] for x,y in r.coords[:-1]] for r in [p.exterior,*p.interiors]] for p in outw],level=WL,br=BR),open(f'{out}/far.json','w'),separators=(',',':'))
import os,gzip; print('far.json',os.path.getsize(f'{out}/far.json')//1024,'KB gz',len(gzip.compress(open(f'{out}/far.json','rb').read()))//1024,'far.webp',os.path.getsize(f'{out}/far.webp')//1024,m.size)
